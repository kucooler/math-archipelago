"""Royal wardrobe, ornament, textile painting and secondary movement.
Coordinates are metres in Blender space, with the player facing -Y.
"""
from atelier import *
from portrait import character_materials,interpolate
from stride import smooth
from math import atan2

FABRICS=('blue','violet','plum','brocade','satin','jacquard')

def royal_materials(girl):
    character_materials()
    palette.update(hair='161222',lock='201C2A',glaze='292235',gold='EDAA39',lightgold='FFE69E',
        skin='FFC09B' if girl else 'FFB58A',blue='263BA4',navy='101747',violet='AD71CD',plum='773780',
        brocade='3148A7',jacquard='DCA2E9',satin='EE7296',orange='FF7012',sun='FFC251',teal='006579',
        jade='16DFBE',gossamer='FFCCED',leather='352331',pants='564041',pearl='FFEDE3')
    thin=mat('gossamer')
    bs=thin.node_tree.nodes['Principled BSDF']
    bs.inputs['Alpha'].default_value=.62
    bs.inputs['Roughness'].default_value=.37
    thin.surface_render_method='BLENDED'
    mat('jade').node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.16
    # One four-panel thread atlas shared by the embroidered surfaces.
    silk=bpy.data.images.load(str(Path(__file__).parent/'embroidery.png'))
    silk.pack()
    for name in (('violet','jacquard','satin') if girl else ('blue','brocade')):
        tree=mat(name).node_tree
        node=tree.nodes.new('ShaderNodeTexImage')
        node.image=silk
        node.location=(-420,160)
        bs=tree.nodes['Principled BSDF']
        tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value=.47
        bs.inputs['Sheen Weight'].default_value=.08

SKIRT_RINGS=31
SKIRT_PANELS=140
SASH_ROWS=33

def weave_uvs(obj,girl,hip,shoulder):
    mesh=obj.data
    if not any(mat.name.lower() in FABRICS for mat in mesh.materials):return
    uv=mesh.uv_layers.new(name='Silk panels')
    def sat(x): return min(.998,max(.002,x))
    starts={}
    for face in mesh.polygons:
        part=mesh.materials[face.material_index].name.lower()
        if part not in FABRICS:continue
        start=starts.setdefault(part,face.vertices[0])
        for j in face.loop_indices:
            vertex=mesh.vertices[mesh.loops[j].vertex_index]
            x,y,z=vertex.co
            row=0
            u=.5+x+.6*y
            v=.29+.36*cos(z*14)
            if obj.name.startswith('Goldwork'):
                # The flat pattern is cut before draping. Each corner uses
                # distance on the cloth rather than its projected position.
                width=SKIRT_PANELS+1
                ring,k=divmod(vertex.index-start,width)
                column=(face.vertices[0]-start)%width
                v=ring/(SKIRT_RINGS-1)
                if part=='violet' and column<90:
                    row=1
                    u=k/45 if column<45 else 2-k/45
                elif part=='violet':u=(k-90)/50
                else:
                    # Match motif phase at the seam. The braid occupies
                    # less of each panel than the field of flowers above it.
                    u=(k-column//35*35)/35
                    v=.035+.96*v**.78
            elif obj.name.startswith('Belt'):
                if not girl:
                    row=1
                    a=atan2(x*.67,-y)
                    u=.5+a/2.52
                    v=.015+.88*max(0,(z-hip-.088)/.258)
                    if abs(a)>1.27:
                        row=0;v=.58+z*.23;u=.5+.45*sin(a*2)
                else:
                    u=.5+x/.352;v=.1+.78*(z-hip)/.459
            elif obj.name.startswith('Sleeve'):
                # Map the sleeve along the rest rings. A height projection
                # collapses the top of the puff onto one row of the atlas.
                column=(face.vertices[0]-start)%36
                ring,k=divmod(vertex.index-start,36)
                if column==35 and k==0:k=36
                u=k/18 if column<18 else 2-k/18
                v=.03+.84*max(0,1-ring/(33 if part=='jacquard' else 21))
            elif obj.name.startswith(('Silk','Ribbon')):
                t=(vertex.index//7)/(SASH_ROWS-1)
                u=.12+.68*t
                v=.41+.29*(vertex.index%7)/6
            uv.data[j].uv=(.5*girl+.5*sat(u),.5*row+.5*sat(v))

def jewel(b,p,r,color='jade'):
    with b.at(p):
        b.ball((0,0,0),(r*1.31,r*.49,r*1.31),'gold',16)
        b.ring((0,-.33*r,0),1.05*r,.11*r,'lightgold',True,20,5)
        b.ball((0,-.38*r,0),(r,.65*r,r),color,16)
        b.ball((-.31*r,-.95*r,.39*r),.167*r,'white',7)

def bloom(b,p,r):
    with b.at(p):
        for i in range(5):
            with b.at(rot=(0,i*TAU/5,0)):
                b.ball((0,0,r*.49),(r*.37,r*.18,r*.52),'shell' if i%2 else 'pink',9,5)
                b.curve([(0,-.19*r,0),(0,-.15*r,r*.6)],[r*.1,r*.01],'rose',5,2)
        b.ball((0,-.23*r,0),r*.28,'gold',10)

def plume(b,path,r,shade='gold',line='lightgold'):
    # A single tapered leaf with a raised midrib.
    b.curve(path,[r*sin(pi*(i+.13)/(len(path)-.82))**.7 for i in range(len(path))],shade,7,4)
    b.curve([(x,y-r*sin(pi*i/(len(path)-1)),z) for i,(x,y,z) in enumerate(path)],r*.14,line,4,3)

def crown(b,finish,girl,z0):
    with b.at((0,0,z0),scale=.82 if girl else .907):
        if not girl:
            b.ball((0,.055,.26),(.105,.085,.086),'hair',24)
            for i in range(9):
                a=(i-4)*.022
                peak=.341-.031*(a/.088)**2
                b.curve([(a,.002,.223),(a,-.02,.284),(a,.043,peak),(a,.099,.29),(a,.106,.232)],
                    [.013,.018,.019,.021,.014],'lock' if i%2 else 'glaze')
            for z,r,c in [(.248,.119,'gold'),(.268,.122,'navy'),(.293,.122,'gold')]:
                b.lathe((0,.05,0),[(z-.012,r-.004),(z-.005,r),(z+.012,r)],c,28)
            for i in range(14):
                a=i*TAU/14
                with b.at((.123*sin(a),.05-.123*cos(a),.269),rot=(0,0,a)):
                    b.star((0,0,0),.017,'gold',phase=.1)
                    b.ball((0,-.003,0),.005,'lightgold',7)
            for s in (-1,1):
                plume(b,[(.057*s,-.06,.263),(.089*s,-.059,.286),(.126*s,-.056,.318),(.169*s,-.054,.338)],.013)
                b.curve([(.012*s,-.069,.272),(.048*s,-.067,.303),(.066*s,-.065,.268),(.049*s,-.067,.248)],.005,'gold')
                b.ball((s*.128,.05,.273),.012,'jade',10)
            b.star((0,-.079,.293),.074,'gold',points=8)
            jewel(b,(0,-.081,.294),.033)
            with b.at((0,.178,.278),(0,0,pi)):
                b.star((0,0,0),.05,'gold',points=8)
                jewel(b,(0,-.006,0),.021)
        else:
            # A gilded phoenix with swept remiges and a pearl forehead drop.
            for s in (-1,1):
                b.curve([(0,-.16,.202),(.126*s,-.127,.172),(.2*s,-.06,.121),(.205*s,.052,.097)],.007,'gold')
                for j in range(5):
                    plume(b,[(s*.019,-.158,.2),(s*.077,-.16,.218+.004*j),
                        (s*(.13+.012*j),-.143,.208+.024*j),(s*(.174+.01*j),-.109,.217+.033*j)],
                        .009,'gold' if j!=1 else 'jade')
                for j in range(3):
                    plume(b,[(s*.176,-.089,.153),(s*.226,-.074,.165+j*.01),
                             (s*(.273+.014*j),-.06,.151+.042*j)],.008)
                bloom(b,(s*.181,-.109,.16),.04)
                b.ball((s*.216,-.077,.14),.011,'jade',9)
                b.curve([(0,-.207,.087),(.078*s,-.202,.119),(.171*s,-.149,.15),(.196*s,-.115,.153)],.0029,'gold',6)
            b.curve([(0,-.158,.212),(.02,-.149,.255),(.002,-.136,.293),(-.026,-.127,.284),(-.039,-.134,.264)],
                    [.024,.015,.018,.011,.001],'gold')
            b.ball((-.005,-.154,.294),.004,'eyes',8)
            for j in range(3):
                b.curve([(.01,-.126,.298),(.011*j,-.12,.319),(-.021+.025*j,-.1,.347)],.0035,'gold')
            jewel(b,(0,-.167,.22),.029,'rose')
            b.ball((0,-.21,.077),(.008,.008,.013),'rose',10)
            b.ball((0,-.196,.036),(.004,.004,.009),'rose',9)
    finish('凤冠 • Phoenix' if girl else '龙冠 • Coiled jade','Head')

def tailoring(b,finish,girl,hip,shoulder,z0):
    shade='jacquard' if girl else 'blue'
    accent='satin' if girl else 'navy'
    gem='rose' if girl else 'jade'
    # A narrow neck emerging from a scooped linen underlayer. A fitted
    # bodice spans each shoulder. Diagonal tension lines end at the sash.
    b.lathe((0,0,0),[(shoulder-.041,.066),(shoulder+.008,.054),
        (shoulder+.059,.046),(z0-.099,.059)],'skin',32)
    profile=[(-.046,.136,.092),(.041,.132,.091),(.109,.121,.09),
        (.131,.127,.094),(.156,.134,.096),(.185,.142,.096),
        (.229,.151,.097),(.265,.163,.093),(.297,.158,.084),
        (.313,.122,.072),(.323,.082,.063),(.332,.059,.059)]
    circles=[V(v) for v in profile]
    rows=[]
    for k in range((len(profile)-1)*3+1):
        h,w,d=interpolate(circles,k/3)
        t=h/.332
        # Both torsos meet the same arm opening relative to their own
        # shoulders, despite different distances from sash to clavicle.
        height=h+max(0.,(h-.13)/.202)*(shoulder-hip-.318)
        row=[]
        for j in range(64):
            a=j*TAU/64
            u=sin(a);v=cos(a)
            snug=smooth((h-.102)/.04)*(1-smooth((h-.222)/.069))
            pull=math.exp(-((abs(u)-.72)/.26)**2)
            phase=h*137+3.9*u+1.3*sin(6*a+4*t)
            ripple=(.0064+.0044*pull)*sin(phase)+.0024*sin(2*phase-.9)
            delta=snug*(.003+ripple*(.43+.54*pull))+.0026*sin(14*a+5*t)*smooth(t)
            collar=max(0,v)**4*smooth((t-.76)/.23)
            row.append(((w+delta)*u,-(d+delta)*v,hip+height-.025*collar+.004*pull*cos(a*7)*snug))
        rows.append(row)
    b.grid(rows,shade,cap=True)
    # The facing closes the space between the standing collar and nape.
    # Cut a shallow V into the linen so the lining follows the crossover.
    facing=[]
    for h,w,d in [(-.036,.086,.082),(-.01,.074,.074),(.013,.065,.066),
                  (.026,.065,.061),(.036,.063,.059),(.038,.06,.056),
                  (.037,.057,.054),(.031,.05,.047),(.01,.046,.042)]:
        ring=[]
        for j in range(48):
            a=j*TAU/48
            dip=(.011+.043*smooth((h+.036)/.066))*max(0,cos(a))**3
            ring.append((w*sin(a),-d*cos(a),shoulder+h-dip))
        facing.append(ring)
    b.grid(facing,'ivory',cap=False)
    # A visible bias-cut bib under the crossing, tucked under both lapels.
    bib=[]
    for j in range(9):
        f=j/8
        bib.append([(u*(.033+.009*f),-.065-.03*f+.013*u*u+.002*sin(6*u+f*4),
                     shoulder-.017-.038*f+.03*abs(u)**1.3-.004*u)
                    for u in (i/6 for i in range(-6,7))])
    b.grid(bib[::-1],'pearl',closed=False,cap=False)
    # The left lapel is laid over the right. Sweep a broad, folded strip
    # around the neck, then narrow it as it disappears under the sash.
    for s in (-1,1):
        guides=[(0,.061,.029),(.05,.042,.032),(.067,-.013,.023),(.058,-.066,.009),
                (.032,-.087,-.014),(0,-.101,-.047),(-.041,-.104,-.078),
                (-.085,-.09,-.118),(-.119,-.07,-.158),(-.124,-.033,-.206)]
        if s<0:guides=guides[:6]+[(-.025,-.089,-.068)]
        path=[V(p) for p in guides]
        silk=[];trim=[];inner=[];piping=[]
        steps=5*(len(path)-1)
        for i in range(steps+1):
            q=interpolate(path,i/5)
            front=smooth((i/5-1)/3)
            inset=smooth((i/5-6.7)/2)
            q.y-=.005*s*front
            q.x*=s
            q.z+=shoulder+.012*(1-smooth((i/5-3)/3))
            across=V((-s*.62*front,0,1)).normalized()
            outward=V((s*sin(pi*min(1,i/20)),cos(pi*min(1,i/20)),.02)).normalized()
            width=(.014+.0054*front)*(1-.75*inset)
            def seam(u):
                return q+width*across*u+outward*(.003+.0045*(1-u*u))
            silk.append([seam(j/3-1) for j in range(7)])
            trim.append([seam(u) for u in (1.,1.17,1.33)])
            inner.append([seam(u) for u in (-1.1,-.98)])
            piping.append(seam(.74)+.001*outward)
        for band,tone in ((silk,'C45288' if girl else '182866'),(inner,'gold'),(trim,'ivory')):
            b.grid(band,tone,closed=False,cap=False)
        b.tube(piping,.00125,'lightgold',5)
    if girl:
        # Paired feather fans flank a phoenix on the back yoke.
        with b.at((0,.107,shoulder-.142),(0,0,pi)):
            for sign in (-1,1):
                for j in range(5):
                    plume(b,[(.01*sign,0,.011),(.036*sign,.002,.018+j*.009),
                          (.08*sign,.012,.02+.011*j),((.112-.005*j)*sign,.023,.04+j*.013)],
                          .0065,'gold' if j!=3 else 'rose')
                for j in range(3):
                    plume(b,[(0,0,-.014),(.043*sign,.003,-.026-.017*j),(.072*sign,.009,-.009-.021*j),
                          (.081*sign,.015,.01-.027*j)],.005)
            b.curve([(0,0,-.029),(.0,0,.015),(.012,0,.043),(-.002,0,.059),(-.021,0,.054)],
                    [.003,.015,.008,.01,.001],'gold')
            for j in range(5):
                plume(b,[(0,0,.003),(.008*(j-2),.001,-.043),(.029*(j-2),.006,-.068),
                      (.026*(j-2),.014,-.115+.009*abs(j-2))],.006,'lightgold' if j%2 else 'gold')
            jewel(b,(0,-.009,0),.011,'rose')
            for s in (-1,1):bloom(b,(s*.083,.012,-.074),.022)
        for s in (1,-1):
            bloom(b,(s*.073,-.087,shoulder-.104),.023)
            for j in range(3):
                plume(b,[(s*.065,-.087,shoulder-.112),(s*(.038-.018*j),-.1,shoulder-.145),
                      (s*(.041-.021*j),-.091,shoulder-.21+.015*j)],.005)
    finish('Belt • cotton cross-collar','Spine')
    waist=hip+.075
    b.lathe((0,0,waist),[(-.041,.145,.103),(-.032,.148,.106),(.033,.136,.103),(.042,.13,.099)],accent,36)
    for i in (-1,1):
        b.tube([((.144-i*.006)*sin(a),-.105*cos(a),waist+i*.033) for a in [TAU*j/36 for j in range(36)]],.003,'gold',6,True)
    for j in range(18):
        a=j*TAU/18
        with b.at((.144*sin(a),-.104*cos(a),waist),(0,0,a)):
            b.bevel((0,0,0),(.047,.013,.023),.005,'gold',2)
            b.star((0,-.008,0),.022,'lightgold',phase=.03)
            b.ball((0,-.012,0),.005,gem,8)
    for s in (-1,1):
        for j in range(3):
            plume(b,[(s*.013,-.12,waist),(s*.042,-.117,waist+.012*(j-1)),(s*.08,-.099,waist+.022*(j-1))],.006)
    b.star((0,-.118,waist),.053,'gold',8)
    jewel(b,(0,-.127,waist),.026,gem)
    finish('Sash • twelve jade seals','Hips')
    # Pleated paired front panels taper into a train around the back.
    # The girl's pink underskirt runs from the belt down to the ankles.
    # The side seams turn with the wind. A fold gathers into a narrow
    # valley near the belt, opening into broader flutes beneath the knee.
    for lining in ([True,False] if girl else [False]):
        rows=[]
        length=(.681 if lining else .613) if girl else .324
        for j in range(SKIRT_RINGS):
            t=1-j/(SKIRT_RINGS-1)
            row=[]
            gap=0 if lining else (.005+.285*t if girl else .163*t)
            for k in range(SKIRT_PANELS+1):
                a=gap+(TAU-2*gap)*k/SKIRT_PANELS
                flare=.112*t+.130*t*t if girl else .076*t+.072*t*t
                lift=t**2.35*max(0,sin(a-.49) if girl else -sin(a+.41))**2
                # Bent, unequally spaced flutes. Folds start at pinches
                # under the belt, split at the hips and relax at the hem.
                flow=a+.105*t*sin(a*2+.42)+.051*t*sin(a*5+1.7)
                phase=11*flow+.63*sin(4*a+.4)+.41*cos(3*a-1.65*t)
                trough=(.5-.5*cos(phase))**2.6
                fullness=.67+.33*cos(3*a-1.9*t)**2
                folds=fullness*(.031-.065*trough)+.009*sin(6*a-1.24*t)
                gathers=.011*sin(23*a+2*sin(phase)+3*t)*sin(t*pi)**2
                crease=.006*sin(16*a+7*t)*sin(t*pi)
                fold=smooth(t*5)*(.25+.79*t)*folds+gathers+crease
                if girl:flare+=.024*sin(t*pi)**2
                else:flare+=.008*t
                r=.142+flare+fold-(.014 if lining else 0)
                d=.103+flare+fold-(.014 if lining else 0)
                sweep=lift*((.239 if not lining else .154) if girl else -.114)
                side=a+(.07 if girl else -.059)*t*t*sin(a*.5)
                hem=t*t*(.019*cos(a)+.016*sin(5*a)+.016*trough)
                curl=(.153 if girl else .064)*lift*(.58+.2*sin(7*a)+.11*cos(14*a))
                row.append((r*sin(side)+sweep,-d*cos(side)+.023*t*t+.118*lift,
                            waist-.01-t*length+hem+curl))
            rows.append(row)
        b.grid(rows,'satin' if lining else ('violet' if girl else 'brocade'),closed=False,cap=False)
        for j in (0,1):
            b.tube(rows[j],.003 if j==0 else .0014,'gold' if j==0 else 'lightgold',5)
        for edge in (0,-1):
            b.tube([r[edge] for r in rows],.004,'gold',6)
        for j in range(SKIRT_PANELS//4):
            a=V(rows[1][j*4]);m=V(rows[2][j*4+2]);d=V(rows[1][j*4+4])
            b.curve([a,m,d],[.002,.005,.002],'lightgold' if j%2==0 else 'gold',5,3)
    finish('Goldwork • embroidered silk train','Hips')


def hem_weights(obj,hip,girl):
    """Let the hem and all its piping lag behind each primary panel.
    Keep four influences at most, including through the side transition.
    """
    if not obj.name.startswith('Goldwork'):return
    pairs={g.index:obj.vertex_groups.new(name='Hem'+g.name)
           for g in list(obj.vertex_groups) if g.name.startswith(('Train','Front'))}
    groups=list(obj.vertex_groups)
    for v in obj.data.vertices:
        flex=smooth((hip-v.co.z-(.254 if girl else .101))/(.211 if girl else .104))
        if flex<=0:continue
        weights=[]
        for slot in v.groups:
            if slot.group in pairs:
                weights.append((slot.weight*(1-flex),slot.group))
                weights.append((slot.weight*flex,pairs[slot.group].index))
            else:weights.append((slot.weight,slot.group))
        for _,index in weights:groups[index].remove([v.index])
        keep=sorted(weights,reverse=True)[:4]
        total=sum(w for w,_ in keep)
        for w,index in keep:
            if w>.00001:groups[index].add([v.index],w/total,'REPLACE')


def robe_flex(motion,girl,label,p):
    # A long unbroken underskirt needs a shared envelope around the leading
    # knee and trailing heel. A shorter tunic can part along the front seam.
    for name,s in (('Train',1),('Front',-1)):
        peak=max(motion[name+side][0]*s for side in ('.L','.R'))
        for side in ('.L','.R'):
            x,y,z=motion[name+side]
            flex=peak*(.89 if girl else .53)
            x=s*max(x*s,flex)
            if name=='Train' and label=='Run':
                # Delay the train through heel lift, after thigh extension.
                x=max(x,(.825 if girl else .59)+.148*cos(2*p-.62))
            motion[name+side]=(x,y,z)
            swing={'Run':.089,'Walk':.052,'Cast':.074}.get(label,.023)
            phase=p+(.78 if side=='.L' else -.78)-s*.34
            motion['Hem'+name+side]=(s*swing*(.53+.46*sin(2*phase)),swing*.35*cos(phase),swing*.51*sin(phase))


DIGITS=('Index','Middle','Ring','Little','Thumb')
def sleeves(b,finish,girl,s,end,sh,el,wr,bones):
    def sleeve(profile,color,n=24,fold=.03,open=False):
        rows=[]
        cloth=fold>0 and len(profile)>3
        if cloth:
            rings=[V(p) for p in profile]
            profile=[interpolate(rings,i/3) for i in range((len(rings)-1)*3+1)]
            if not girl or not open or color!='gossamer':n=36
        for t,r in profile:
            p=V(sh).lerp(V(el),t) if t<=1 else V(el).lerp(V(wr),t-1)
            axis=(V(el)-V(sh)).lerp(V(wr)-V(el),max(0,min(1,3*t-2.5))).normalized()
            x=axis.cross(V((0,-1,0))).normalized()
            y=axis.cross(x)
            row=[]
            for j in range(n):
                a=j*TAU/n
                flute=cos(6*a+1.53*t+.72*sin(a*3))+.41*sin(3*a-t)
                # Compression at the bent elbow runs across the arm. The
                # lighter gauze carries longer, winding longitudinal folds.
                pinch=math.exp(-((t-.953-.057*sin(a*2))/.217)**2)
                roll=sin(34*t+2.5*sin(a+.63*t)+s*.47)
                cap=smooth((t+.13)/.29)*(1-smooth((t-.35)/.17))
                load=(.064*cos(14*t+2.3*sin(a*2))+.07*sin(7*a-3*t))*cap
                bunch=(.104*roll+.044*sin(2*34*t+4*sin(a)))*pinch
                radial=r*(1+fold*flute+((load+bunch) if cloth else 0))
                p1=p+(x*cos(a)+y*sin(a))*radial
                if open and girl and t>.68:
                    drape=smooth((t-.68)/1.22)*(.5+.5*sin(a))**1.64
                    wave=sin(9*a-2.2*t+.73*sin(a*3))
                    p1+=V((s*(.016+.026*wave),.186+.026*flute,-.251-.038*wave))*drape
                row.append(p1)
            rows.append(row)
        b.grid(rows,color,cap=not open)
        return rows
    sleeve([(-.27,.013),(-.18,.031),(-.1,.046),(.3,.052),(.6,.058),
        (.93,.059),(.98,.053),(1.04,.061),(1.11,.062),(1.16,.054),(1.24,.041),(1.31,.036)],
        'jacquard' if girl else 'white',fold=.058)
    sleeve([(-.335,.0006),(-.25,.04),(-.17,.055),(.01,.067),(.32,.071),(.5,.077),(.68,.085),(.724,.086)],
           'violet' if girl else 'blue',open=True)
    sleeve([(.68,.086),(.732,.088)],'gold',open=True)
    sleeve([(.47,.079),(.49,.08)],'lightgold',open=True)
    for i in range(8):
        a=TAU*i/8
        b.ball(V(sh).lerp(V(el),.58)+V((.08*sin(a),.08*cos(a),.024*s*sin(a))),.007,'gold',7)
    if girl:
        sleeve([(.68,.05),(1,.051),(1.2,.058),(1.46,.061),(1.67,.061),(1.81,.049),(1.95,.038)],'white',fold=.06)
        rows=sleeve([(.71,.071),(.87,.074),(1,.078),(1.14,.081),(1.29,.088),
                    (1.41,.096),(1.52,.106),(1.65,.117),(1.76,.119),(1.91,.132)],
                    'gossamer',32,.116,True)
        # Thread a scallop and pearls into the sheer outer sleeve.
        for i in range(0,32,2):
            a=V(rows[-1][i])
            m=a.lerp(V(rows[-2][(i+1)%32]),.59)
            d=V(rows[-1][(i+2)%32])
            b.curve([a,m,d],[.001,.0023,.001],'lightgold',6)
            b.ball(m,.005,'pearl' if i%4 else 'rose',7,4)
        for j in range(0,32,4):
            b.tube([row[j] for row in rows],.00105,'FFCCDF',4)
        b.tube(rows[-1],.0027,'gold',6,True)
        b.tube(rows[-2],.0017,'lightgold',5,True)
    else:
        sleeve([(1.163,.057),(1.22,.057),(1.29,.049),(1.33,.045)],'ivory',fold=.06)
    finish('Sleeve'+end,'Arm'+end)
    if not girl:
        sleeve([(1.27,.042),(1.31,.046),(1.4,.045),(1.56,.041),(1.8,.037),(1.98,.036)],'leather',fold=0)
        sleeve([(1.31,.048),(1.37,.048)],'gold',fold=0)
        sleeve([(1.42,.046),(1.438,.046)],'gold',fold=0)
        jewel(b,V(el).lerp(V(wr),.65)+V((s*.017,-.039,.006)),.011)
    else:
        sleeve([(1.8,.037),(1.92,.042),(2.02,.036)],'jacquard')
    sleeve([(1.913,.043),(1.988,.042)],'gold',fold=0)
    finish('Cuff'+end,'Elbow'+end)
    with b.at(wr,(-.173,-s*.307,s*.314)):
        b.ball((0,0,-.006),(.025,.029,.03),'skin',14)
        b.ball((0,0,-.036),(.022,.036,.041),'skin',16)
        b.ball((-.013*s,-.018,-.03),(.013,.016,.022),'skin',10,5)
        finish('Palm'+end,'Hand'+end)
        for i,digit in enumerate(DIGITS):
            y=(i-1.5)*.016
            z=-.057+.004*abs(i-1)
            length=[.049,.057,.052,.04,.044][i]
            pts=[(0,y*.84,z+.012),(.002*s,y*1.12,z-.017),(-.001*s,y*1.28,z-length*.77),
                 (-.008*s,y*1.34,z-length)]
            r=[.0095,.0088,.0075,.0063]
            if digit=='Thumb':
                pts=[(-.011*s,-.011,-.02),(-.018*s,-.032,-.038),(-.022*s,-.045,-.054),(-.024*s,-.046,-.063)]
                r=[.014,.012,.011,.008]
            b.curve(pts,r,'skin',8,3)
            b.ball(pts[-1],r[-1],'skin',8,5)
            a,d,e=[b.matrix@V(pts[j]) for j in (0,1,3)]
            bones[digit+end]=(a,d,'Hand'+end)
            bones[digit+'Tip'+end]=(d,e,digit+end)
            finish('Finger '+digit+end,digit+end)

def trousers(b,finish,girl,s,end,x,hip,knee):
    shade='pearl' if girl else 'leather'
    start=len(b.v)
    leg=[(.11,.033,.04,0,0),(.21,.046,.05,0,-.008),(.219,.056,.057,0,-.015),
        (.221,.069,.07,0,-.013),(.243,.072,.078,0,-.012),(.257,.067,.072,0,-.01),
        (.272,.07,.076,0,-.01),(.296,.065,.069,0,-.012),(.311,.07,.074,0,-.015),
        (knee-.02,.063,.067,0,-.019),(knee,.063,.067,0,-.021),
        (knee+.024,.059,.061,0,-.019),(knee+.083,.056,.058,0,-.014),
        (hip-.061,.048,.058,-.004*s,-.006),(hip-.008,.043,.059,-.017*s,0),
        (hip+.031,.038,.046,-.022*s,.004)]
    if not girl:
        # Add support rings around alternating loaded and slack areas.
        leg=[tuple(a+(b-a)*f for a,b in zip(p,q))
             for p,q in zip(leg,leg[1:]) for f in (0,.333,.667)]+[leg[-1]]
    b.lathe((x,0,0),leg,'jacquard' if girl else 'pants',24 if girl else 32)
    if not girl:
        # Compressed folds at the boot top, fuller fabric over the knee.
        for j in range(start,len(b.v)):
            v=V(b.v[j])
            a=atan2(v.y+.014,v.x-x)
            d=smooth((v.z-.212)/.046)*(1-smooth((v.z-.36)/.167))
            crease=sin(a*3-v.z*52+.3*cos(a*5))
            w=d*(.012+.007*sin(a*7+v.z*25)+.009*crease+.005*sin(103*v.z+2.2*sin(2*a+.3*s)))
            b.v[j]=v+V((w*cos(a),w*sin(a),.014*d*sin(3*a+v.z*19)))
    finish('Leg'+end,'Thigh'+end)
    b.lathe((x,0,0),[(.044,.047,.05),(.061,.054,.06),(.081,.058,.063),(.099,.057,.061,0,-.005),
            (.114,.054,.059,0,-.006),(.145,.057,.061,0,-.007),(.2,.063,.069,0,-.011),
            (.218,.067,.074,0,-.012),(.225,.063,.07,0,-.012)],shade,22)
    for z,r in [(.106,.061),(.194,.069),(.216,.07)]:
        b.lathe((x,-.012,z),[(-.004,r,r+.008),(.004,r,r+.008)],'gold',22,cap=False)
    for q in (-1,1):
        b.curve([(x+.048*q,-.069,.21),(x+.017*q,-.084,.177),(x,-.077,.157)],.0028,'gold',6)
    jewel(b,(x,-.084,.195),.011,'rose' if girl else 'jade')
    finish('Boot shaft'+end,'Shin'+end)
    b.lathe((x,-.042,0),[(.002,.067,.117),(.009,.071,.123),(.024,.072,.125),(.03,.069,.121)],'darksole',28)
    b.lathe((x,-.042,0),[(.024,.073,.126),(.031,.074,.126),(.035,.069,.123)],'gold',28)
    b.lathe((x,0,0),[(.029,.067,.118,0,-.042),(.056,.07,.122,0,-.042),(.078,.066,.117,0,-.041),
                 (.089,.061,.103,0,-.037),(.102,.056,.08,0,-.024),(.119,.052,.062,0,-.009)],shade,26)
    for q in (-1,1):
        b.curve([(x+q*.069,-.041,.049),(x+q*.046,-.114,.078),(x,-.141,.085)],.0022,'gold',6)
    if not girl:
        for i in range(3):
            y=-.102+.014*i
            b.curve([(x+u*.052,y+.012*u*u,.095+.007*i-.016*u*u) for u in (-1,-.5,0,.5,1)],.0032,'DB9139',7)
    if girl:bloom(b,(x,-.137,.083),.022)
    else:b.star((x,-.146,.078),.016,'gold')
    finish('Walking shoe'+end,'Foot'+end)

def streamers(b,finish,girl,hip,shoulder,z0,bones):
    for s,end in [(-1,'.R'),(1,'.L')]:
        for kind in ('Silk','Ribbon','Pendant','Tassel','Temple'):
            if not girl and kind=='Temple':continue
            parent='Hips'
            w=hip+.073
            if kind in ('Silk','Ribbon'):
                # The two warp directions are animated along three links each.
                upper=kind=='Ribbon'
                if upper:
                    start=shoulder-.04 if girl else w
                    path=[(.101,.083,start),(.127,.25,start-.029),(.364,.381,start-.176),
                        (.569,.396,start-.099),(.698,.4,start-.171),(.825,.41,start-.148)]
                    if girl:parent='Spine'
                else:
                    path=[(.101,.092,w),(.121,.256,w-.06),(.281,.382,w-.18),
                        (.485,.375,w-.25),(.677,.41,w-.278),(.773,.432,w-.401)]
                if not girl and s>0:
                    path=[(x*.65,y+.32*i/5,z-.183*i/5) for i,(x,y,z) in enumerate(path)]
                if not girl and s<0:
                    path=[(.101,.092,w),(.134,.219,w-.026),(.277,.315,w-.085),
                          (.396,.341,w-.031),(.552,.265,w-.096),(.636,.111,w-.186)] if upper else [
                          (.101,.092,w),(.164,.261,w-.07),(.248,.324,w-.192),
                          (.452,.303,w-.228),(.638,.285,w-.187),(.743,.203,w-.385)]
                if girl and s>0:
                    path=[(.101,.083,start),(.147,.23,start-.086),(.281,.358,start-.307),
                          (.423,.402,start-.366),(.587,.356,start-.319),(.708,.259,start-.303)] if upper else [
                          (.101,.092,w),(.176,.263,w-.081),(.310,.381,w-.178),
                          (.462,.438,w-.181),(.603,.448,w-.106),(.744,.345,w-.198)]
                rows=[]
                # Smooth samples along each curved tail keep the silhouette
                # smooth through a twist without adding joints.
                for i in range(SASH_ROWS):
                    t=i/(SASH_ROWS-1)
                    x,y,z=interpolate([V(a) for a in path],t*(len(path)-1))
                    row=[]
                    for j in range(7):
                        u=j/3-1
                        width=(.049 if upper else .066)*(.47+.66*t)*u
                        roll=.98*sin(8*t+.52*s+(.66 if upper else 0))
                        curl=.011*u*u+.003*cos(5*u+4*t)
                        bow=.034*sin(3*pi*t+s)*smooth(t*2)
                        sag=(.036 if girl else .032)*sin(t*pi)**2
                        side=width*(.67-.48*t+.25*sin(7*t))
                        row.append((s*(x+side),y+width*sin(roll)+curl,
                            z+width*cos(roll)+bow-sag+.057*t**8*(1-abs(u))))
                    rows.append(row)
                knots=[round(k*(SASH_ROWS-1)/3) for k in range(4)]
                for i in range(3):
                    label=kind+str(i)+end
                    bones[label]=(rows[knots[i]][3],rows[knots[i+1]][3],parent)
                    parent=label
                b.grid(rows,'satin' if girl else ('orange' if upper else 'FF8217'),closed=False,cap=False)
                for k in (0,-1):
                    b.tube([r[k] for r in rows],.0019,'lightgold',5)
                for k in range(20,31,2):
                    for j in (1,5):
                        path=[rows[k-1][j],rows[k][3],rows[k+1][j]]
                        b.curve(path,[.0007,.0024,.0007],'lightgold',5)
                for i in (24,28):
                    b.star(rows[i][3],.017,'lightgold',phase=.25)
                finish(kind+' • woven hemlines'+end,kind+'0'+end)
                continue
            if kind=='Temple':
                parent='Head'
                x=.234*s*.82*.801
                y=-.05
                h=z0+.096
                length=.239 if girl else .103
            else:
                x=s*(.066 if kind=='Tassel' else .12)
                y=-.132 if kind=='Tassel' else -.087
                h=w
                length=.15+(s*.034) if kind=='Tassel' else .103
            a=(x,y,h)
            d=(x+s*.018,y-.027,h-length*.53)
            e=(x+s*.029,y-.042,h-length)
            bones[kind+end]=(a,d,parent)
            bones[kind+'End'+end]=(d,e,kind+end)
            if not girl and kind=='Temple':
                b.curve([a,(x*1.06,y-.028,h-.027),(x*1.058,y-.036,h-.05),d,(x*1.01,y-.012,h-.11)],
                         [.018,.017,.012,.009,.0003],'lock')
            else:
                b.tube([a,d],.0024,'gold',6)
                for i in range(5):
                    b.ball(V(a).lerp(V(d),i/4),.0044,'gold' if i%2 else 'pearl',7,4)
                jewel(b,d,.009,'rose' if girl else 'jade')
                for i in range(6):
                    tail=V(e)+V((.014*sin(TAU*i/6),.014*cos(TAU*i/6),.012*sin(TAU*i/3)))
                    b.curve([d,V(d).lerp(tail,.53),tail],[.003,.004,.003],
                        ('pink' if girl else 'orange') if i%2 else ('rose' if girl else 'sun'),5,3)
            finish('Fringe • '+kind+end,kind+end)

def articulate(obj,label,bones):
    """Project skinned vertices on each articulated centre line; crossfade at joints."""
    kind=label[:-2]
    side=label[-2:]
    if kind in ('Silk0','Ribbon0'):
        chain=[kind[:-1]+str(i)+side for i in range(3)]
    elif kind in DIGITS:
        chain=[label,kind+'Tip'+side]
    elif kind in ('Pendant','Tassel','Temple'):
        chain=[label,kind+'End'+side]
    else:return
    groups=[obj.vertex_groups[label]]+[obj.vertex_groups.new(name=name) for name in chain[1:]]
    links=[(V(bones[name][0]),V(bones[name][1])-V(bones[name][0])) for name in chain]
    for v in obj.data.vertices:
        rest=1.
        for j,(origin,d) in enumerate(links[:-1]):
            t=smooth(((v.co-origin).dot(d)/d.length_squared-.48)/.91)
            groups[j].add([v.index],rest*(1-t),'REPLACE')
            rest*=t
        groups[-1].add([v.index],rest,'REPLACE')

def wind_pose(label,p,girl):
    out={}
    pace={'Walk':.58,'Run':1.,'Jump':.85,'Dance':.7,'Cheer':.68,'Cast':.62}.get(label,.034)
    wave=sin(p*.5)**2
    if label not in ('Walk','Run'):pace*=wave
    for s,end in [(-1,'.R'),(1,'.L')]:
        for j,digit in enumerate(DIGITS):
            curl=(.12+.018*j+.04*sin(p-.22*j))
            if label=='Run':curl+=.42
            elif label in ('Cast','Wave','Dance'):curl-=.245*wave
            elif label=='Think':curl+=(.36 if j>0 else -.24)*wave
            if digit=='Thumb':curl*=.48
            out[digit+end]=(.018*sin(p+s),s*curl,.019*sin(p+.3*j))
            out[digit+'Tip'+end]=(0,s*curl*.84,0)
        for kind in ('Silk','Ribbon'):
            for j in range(3):
                t=p*2-j*1.24+.36*s+(kind=='Silk')*1.38
                gain=.5 if label in ('Walk','Run') else 1.
                out[kind+str(j)+end]=(.16*pace+gain*(.071+pace*.064)*sin(t),
                    gain*.118*s*sin(t+.67),gain*.07*cos(t))
        for kind in ('Pendant','Tassel','Temple'):
            t=p-1.1+.42*s
            for j,suffix in enumerate(('','End')):
                power=.09 if kind=='Temple' else .124
                out[kind+suffix+end]=(power*(.53+pace)*sin(2*t-j)-pace*.071,
                    -s*power*(.9+.59*sin(t-j)),.06*cos(2*t-j))
    return out
