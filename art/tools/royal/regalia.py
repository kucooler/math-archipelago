"""Royal wardrobe, ornament, textile painting and secondary movement.
Coordinates are metres in Blender space, with the player facing -Y.
"""
from atelier import *
from portrait import character_materials,interpolate
from stride import smooth
import numpy as np

FABRICS=('blue','violet','plum','brocade','satin','jacquard')

def royal_materials(girl):
    character_materials()
    palette.update(hair='161222',lock='201C2A',glaze='292235',gold='EDAA39',lightgold='FFE69E',
        skin='FFC09B' if girl else 'FFB58A',blue='263BA4',navy='101747',violet='AD71CD',plum='773780',
        brocade='3148A7',jacquard='DCA2E9',satin='EE7296',orange='FF7012',sun='FFC251',teal='006579',
        jade='16DFBE',gossamer='F8D8FF',leather='352331',pants='453043',pearl='FFEDE3')
    thin=mat('gossamer')
    bs=thin.node_tree.nodes['Principled BSDF']
    bs.inputs['Alpha'].default_value=.46
    bs.inputs['Roughness'].default_value=.37
    thin.surface_render_method='BLENDED'
    mat('jade').node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.16
    # A repeating silk damask. Two interlaced scales, a rosette and silk twill.
    n=256
    v,u=np.mgrid[0:n,0:n]/n
    a,b=(u+v)*TAU,(v-u)*TAU
    x,y=(u*2)%1-.5,(v*2)%1-.5
    d=np.sqrt(x*x+y*y)
    petal=np.cos(6*np.arctan2(y,x))
    motif=np.exp(-((d-.21-.112*petal)/.024)**2)
    lattice=np.exp(-((np.sin(a)*np.sin(b))/.07)**2)
    twill=np.cos(TAU*54*(u-v))
    intensity=.886+.053*twill+.095*np.cos(3*a)*np.cos(3*b)+.15*motif+.145*lattice
    for name in (('violet','jacquard','satin') if girl else ('blue','brocade')):
        img=bpy.data.images.new(name.title()+' • double weave',width=n,height=n,alpha=False)
        base=np.array([int(palette[name][i:i+2],16)/255 for i in (0,2,4)])
        rgba=np.ones((n,n,4),dtype=np.float32)
        rgba[:,:,:3]=np.clip(base*intensity[:,:,None]+(.143*motif+.055*lattice)[:,:,None],0,1)
        img.pixels.foreach_set(rgba.ravel())
        img.pack()
        tree=mat(name).node_tree
        node=tree.nodes.new('ShaderNodeTexImage')
        node.image=img;node.location=(-420,160)
        bs=tree.nodes['Principled BSDF']
        tree.links.new(node.outputs['Color'],bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value=.48
        bs.inputs['Sheen Weight'].default_value=.09

def weave_uvs(obj):
    m=obj.data
    if not any(mat.name.lower() in FABRICS for mat in m.materials):return
    uv=m.uv_layers.new(name='Warp and weft')
    for l in m.loops:
        x,y,z=m.vertices[l.vertex_index].co
        uv.data[l.index].uv=((x+.71*y)*5.3,z*5.3)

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

def dragon(b,p,back=False):
    # Raised couched threads trace an S-shaped dragon, whiskers and antlers.
    with b.at(p,(0,0,pi if back else 0)):
        def cord(points,r,c='gold',offset=.0):
            b.curve([(x,.0+2.3*x*x+offset,z) for x,z in points],r,c,7,3)
        body=[(.039,-.066),(.071,-.029),(.039,-.026),(-.021,-.049),(-.066,-.024),(-.057,.019),(-.011,.026),(.011,.051)]
        cord(body,[.001,.005,.009,.013,.015,.014,.012,.01])
        cord(body,[.001,.001,.002,.002,.003,.002,.002,.001],'lightgold',-.013)
        # Scalloped scales laid across the body, with swept spines.
        for j in range(25):
            t=1.08+j*.238
            points=[V(a) for a in body]
            x,z=interpolate(points,t)
            dx,dz=(interpolate(points,t+.01)-interpolate(points,t-.01)).normalized()
            r=.006+.006*sin((t-1)*.49)
            cord([(x-dz*r,z+dx*r),(x+dx*.004,z+dz*.004),(x+dz*r,z-dx*r)],.0012,'lightgold',-.0115)
        for j in range(2,7):
            x,z=body[j]
            for k in (-1,1):
                cord([(x,z),(x-.013,z+k*.015),(x-.026,z+k*.016)],[.004,.003,.0002])
        for side in (-1,1):
            cord([(.011,.049),(-.011,.068+side*.005),(-.039,.074+side*.01),(-.052,.086+side*.012)],[.008,.004,.002,.0001])
            cord([(.046,.046),(.058,.047+side*.013),(.087,.055+side*.019)],[.002,.0014,.0004])
        cord([(.0,.053),(.02,.055),(.046,.044),(.064,.051)],[.005,.016,.009,.006])
        b.ball((.025,-.016,.058),.0041,'navy',7)
        b.ball((.071,.005,.023),.009,'jade',9)

def tailoring(b,finish,girl,hip,shoulder,z0):
    shade='jacquard' if girl else 'blue'
    accent='satin' if girl else 'navy'
    gem='rose' if girl else 'jade'
    b.lathe((0,0,0),[(shoulder-.02,.064),(shoulder+.019,.055),(z0-.104,.059)],'skin')
    b.lathe((0,0,0),[(hip-.06,.137,.088),(hip+.02,.127,.078),(hip+.12,.119,.086),
        (shoulder-.135,.131,.092),(shoulder-.072,.15,.094),(shoulder-.032,.159,.085),
        (shoulder-.007,.131,.074),(shoulder+.012,.088,.068),(shoulder+.041,.059,.064)],shade,36)
    b.lathe((0,0,shoulder),[(.005,.078),(.039,.069),(.052,.064)],'white',32)
    b.tube([(.078*sin(t),-.07*cos(t),shoulder+.032) for t in [TAU*i/28 for i in range(28)]],
           .013,accent,8,True)
    # Folded crossing collar, right flap on top.
    for s in (1,-1):
        path=[(s*.069,.043,shoulder+.04),(s*.074,-.033,shoulder+.024),
              (s*.04,-.081,shoulder-.01),(0,-.096+s*.005,shoulder-.046),
              (-s*.08,-.077,shoulder-.084)]
        b.curve(path,[.011,.017,.015,.013,.008],accent)
        for direction in (-1,1):
            b.curve([(x,y-.011,z+.012*direction) for x,y,z in path],
                    .003 if direction>0 else .002,'white' if direction>0 else 'gold',6)
    if not girl:
        for back in (False,True):dragon(b,(0,.102 if back else -.102,shoulder-.148),back)
    else:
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
    for lining in ([True,False] if girl else [False]):
        rows=[]
        length=(.622 if lining else .526) if girl else .307
        for j in range(19):
            t=1-j/18
            row=[]
            gap=(.0 if lining else (.02+.46*t if girl else .13*t))
            for k in range(57):
                a=gap+(TAU-2*gap)*k/56
                flare=.083*t+.113*t*t if girl else .073*t+.062*t*t
                fold=t*(.014*cos(12*a+t)+.007*sin(7*a+t*.8))
                r=.142+flare+fold-.012*lining
                d=.103+flare+fold-.012*lining
                row.append((r*sin(a),-d*cos(a)+.023*t*t,
                    waist-.01-t*length+.025*t*t*(cos(a)+.46*sin(5*a))))
            rows.append(row)
        b.grid(rows,'satin' if lining else ('violet' if girl else 'brocade'),closed=False,cap=False)
        for j in (0,1):
            b.tube(rows[j],.004 if j==0 else .002,'gold' if j==0 else 'lightgold',5)
        for edge in (0,-1):
            b.tube([r[edge] for r in rows],.004,'gold',6)
        for j in range(28):
            a=V(rows[1][j*2]);m=V(rows[2][j*2+1]);d=V(rows[1][j*2+2])
            b.curve([a,m,d],[.002,.005,.002],'lightgold' if j%2==0 else 'gold',5,3)
        if girl and not lining:
            for j in (4,10,20,34,45,52):
                a=(j+.5)*TAU/56
                with b.at(rows[6][j],(.0,.07,a)):
                    for k in range(5):
                        plume(b,[(0,-.003,.063),((k-2)*.019,-.019,.012),
                                 ((k-2)*.016,-.024,-.037),((k-2)*.034,-.035,-.116-.026*sin(k))],
                              .006,'gold' if k!=2 else 'shell')
                    bloom(b,(0,-.016,.062),.024)
    finish('Goldwork • embroidered silk train','Hips')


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


DIGITS=('Index','Middle','Ring','Little','Thumb')
def sleeves(b,finish,girl,s,end,sh,el,wr,bones):
    def sleeve(profile,color,n=24,fold=.03,open=False):
        rows=[]
        for t,r in profile:
            p=V(sh).lerp(V(el),t) if t<=1 else V(el).lerp(V(wr),t-1)
            axis=(V(el)-V(sh)).lerp(V(wr)-V(el),max(0,min(1,3*t-2.5))).normalized()
            x=axis.cross(V((0,-1,0))).normalized()
            y=axis.cross(x)
            row=[]
            for j in range(n):
                a=j*TAU/n
                p1=p+(x*cos(a)+y*sin(a))*r*(1+fold*(cos(6*a+2*t)+.4*sin(3*a-t)))
                # Broad water sleeves fall past the arm along the trailing side.
                if open and girl:
                    p1+=V((s*.012,.078,-.108))*smooth((t-.68)/1.22)*(.5+.5*sin(a))**2
                row.append(p1)
            rows.append(row)
        b.grid(rows,color,cap=not open)
        return rows
    sleeve([(-.32,.016),(-.22,.045),(-.1,.057),(.3,.052),(.6,.058),
        (.93,.059),(.98,.053),(1.04,.061),(1.11,.062),(1.16,.054),(1.24,.041),(1.31,.036)],
        'jacquard' if girl else 'white',fold=.058)
    sleeve([(-.32,.017),(-.25,.041),(-.17,.055),(.01,.067),(.32,.071),(.5,.077),(.68,.085),(.724,.086)],
           'violet' if girl else 'blue',open=True)
    sleeve([(.68,.086),(.732,.088)],'gold',open=True)
    sleeve([(.47,.079),(.49,.08)],'lightgold',open=True)
    for i in range(8):
        a=TAU*i/8
        b.ball(V(sh).lerp(V(el),.58)+V((.08*sin(a),.08*cos(a),.024*s*sin(a))),.007,'gold',7)
    if girl:
        sleeve([(.68,.05),(1,.051),(1.2,.058),(1.46,.061),(1.67,.061),(1.81,.049),(1.95,.038)],'white',fold=.06)
        rows=sleeve([(.71,.071),(1,.072),(1.23,.082),(1.5,.093),(1.72,.106),(1.91,.115)],
                    'gossamer',32,.09,True)
        b.tube(rows[-1],.0037,'gold',6,True)
        b.tube(rows[-2],.0027,'lightgold',5,True)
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
    b.lathe((x,0,0),[(.11,.033,.04),(.21,.046,.05,0,-.008),(.219,.056,.057,0,-.015),
        (.221,.069,.07,0,-.013),(.243,.072,.078,0,-.012),(.257,.067,.072,0,-.01),
        (.274,.066,.073,0,-.01),(knee-.02,.063,.067,0,-.019),(knee,.063,.067,0,-.021),
        (knee+.024,.059,.061,0,-.019),(knee+.083,.056,.058,0,-.014),
        (hip-.061,.048,.058,-.004*s,-.006),(hip-.008,.043,.059,-.017*s,0),
        (hip+.031,.038,.046,-.022*s,.004)],'jacquard' if girl else 'pants',24)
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
    if girl:bloom(b,(x,-.137,.083),.022)
    else:b.star((x,-.146,.078),.016,'gold')
    finish('Walking shoe'+end,'Foot'+end)

def streamers(b,finish,girl,hip,shoulder,z0,bones):
    for s,end in [(-1,'.R'),(1,'.L')]:
        for kind in ('Silk','Ribbon','Pendant','Tassel','Temple'):
            parent='Hips'
            w=hip+.073
            if kind in ('Silk','Ribbon'):
                # The two warp directions are animated along three links each.
                upper=kind=='Ribbon'
                if upper:
                    start=shoulder-.04 if girl else w
                    path=[(.101,.083,start),(.127,.25,start-.029),(.364,.381,start-.176),
                        (.46,.394,start-.208),(.54,.426,start-.169),(.581,.439,start-.179)]
                    if girl:parent='Spine'
                else:
                    path=[(.101,.092,w),(.121,.256,w-.06),(.281,.382,w-.18),
                        (.421,.422,w-.261),(.515,.487,w-.324),(.564,.532,w-.376)]
                rows=[]
                for i in range(25):
                    t=i/24
                    x,y,z=interpolate([V(a) for a in path],t*(len(path)-1))
                    row=[]
                    for j in range(7):
                        u=j/3-1
                        side=(.043 if upper else .052)*(.47+.65*t)*u
                        twist=cos(7*t+.5*s)*.8
                        row.append((s*(x+side*(.73-.58*t+.26*sin(7*t))),y+side*twist+.008*u*u,
                            z+side*(.4+t*.58)+.033*t**9*(1-abs(u))))
                    rows.append(row)
                for i in range(3):
                    label=kind+str(i)+end
                    bones[label]=(rows[8*i][3],rows[8*(i+1)][3],parent)
                    parent=label
                b.grid(rows,'satin' if girl else ('orange' if upper else 'FF8217'),closed=False,cap=False)
                for k in (0,-1):
                    b.tube([r[k] for r in rows],.0019,'lightgold',5)
                for i in (18,21):
                    b.star(rows[i][3],.017,'lightgold',phase=.25)
                finish(kind+' • woven hemlines'+end,kind+'0'+end)
                continue
            if kind=='Temple':
                parent='Head'
                x=(.234 if girl else .201)*s*(.82 if girl else .907)
                y=-.062 if girl else -.081
                h=z0+.122 if girl else z0+.042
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
                out[kind+str(j)+end]=(.16*pace+(.071+pace*.064)*sin(t),.118*s*sin(t+.67),.07*cos(t))
        for kind in ('Pendant','Tassel','Temple'):
            t=p-1.1+.42*s
            for j,suffix in enumerate(('','End')):
                power=.09 if kind=='Temple' else .124
                out[kind+suffix+end]=(power*(.53+pace)*sin(2*t-j)-pace*.071,
                    -s*power*(.9+.59*sin(t-j)),.06*cos(2*t-j))
    return out
