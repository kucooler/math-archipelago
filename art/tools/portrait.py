"""Face topology and tapered strand lofts for the academy uniforms."""
from atelier import *
from math import exp, floor
import random

def character_materials():
    palette.update(skin='FFB184',blush='E87660',lips='933C32',eyes='271117',chestnut='8C4A24',
        hair='2F1B1C',lock='432425',glaze='4B2C25',leather='773C23',honey='AA592E',
        navy='162D68',blue='1E4195',plum='49236E',violet='5E3293',gold='EEAA35',
        darksole='331F20',sole='522D23',piping='FBC366',pants='383249',lining='1B1942',
        orange='EE770A',sun='FFB11F', glass='258AA2',indigo='352060',choir='653695')
    for name,col,rough in [('Apricot','FFFFFF',.55),('Iris enamel','FFFFFF',.28),('Expression','FFFFFF',.52)]:
        palette[name]=col
        m=mat(name)
        nodes=m.node_tree.nodes
        attrib=nodes.new('ShaderNodeVertexColor')
        attrib.layer_name='Dye'
        attrib.location=(-470,180)
        bs=nodes.get('Principled BSDF')
        m.node_tree.links.new(attrib.outputs['Color'],bs.inputs['Base Color'])
        bs.inputs['Roughness'].default_value=rough
        if name=='Apricot':
            bs.inputs['Subsurface Weight'].default_value=.077
            bs.inputs['Subsurface Scale'].default_value=.027
        if name=='Iris enamel':bs.inputs['Specular IOR Level'].default_value=.12
    for key in ('lock','hair','glaze'):
        shader=mat(key).node_tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=.431
        shader.inputs['Specular IOR Level'].default_value=.345
    mat('skin').node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.07
    mat('skin').node_tree.nodes.get('Principled BSDF').inputs['Subsurface Scale'].default_value=.03

def dyed(b,finish,name,material,headcols=()):
    # Paint the variable colors on the mesh. One draw call per animated face part.
    cols=[None]*len(b.v)
    for f,c in zip(b.f,b.colors):
        color=linear(c)
        for i in f:cols[i]=color
    for i,col in enumerate(headcols):cols[i]=col
    b.colors=[material]*len(b.f)
    o=finish(name,'Head')
    mesh=o.data
    dye=mesh.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    mesh.color_attributes.active_color=dye
    for d,col in zip(dye.data,cols):d.color=col or (1,1,1,1)
    return o

def interpolate(values,u):
    i=min(len(values)-2,max(0,floor(u)))
    t=max(0,min(1,u-i))
    a,b,c,d=[values[max(0,min(len(values)-1,j))] for j in (i-1,i,i+1,i+2)]
    return .5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)

def complexion(b,finish,name,girl):
    profile=[(-.197,.016,.018,-.099),(-.19,.05,.073,-.058),(-.174,.089,.114,-.032),
        (-.15,.133,.144,-.018),(-.117,.169,.163,-.011),(-.079,.194,.182,-.003),
        (-.036,.2,.19,.001),(.012,.2,.192,.002),(.061,.196,.191,.004),
        (.108,.181,.179,.006),(.151,.154,.153,.007),(.19,.114,.117,.011),
        (.216,.06,.063,.02),(.224,.006,.007,.021)]
    profile=[V(row) for row in profile]
    def cross(z):
        j=next((i for i,v in enumerate(profile) if v[0]>z),len(profile)-1)
        return interpolate(profile,max(0,j-1)+(z-profile[j-1][0])/(profile[j][0]-profile[j-1][0]))
    def g(x,z,a,b,w,h):
        return exp(-((abs(x)-a)/w)**2-((z-b)/h)**2)
    def model(x,z):
        return (.007*g(x,z,.075,-.038,.055,.041)-.013*g(x,z,.103,-.088,.074,.039)
               -.03*g(x,z,0,-.077,.026,.017)-.011*g(x,z,0,-.05,.021,.043)
               -.005*g(x,z,.018,-.084,.009,.009)-.005*g(x,z,0,-.128,.05,.044)
               +.004*g(x,z,.045,-.112,.011,.013))
    def surf(x,z):
        h,w,d,c=cross(z)
        return c-d*sqrt(max(0,1-(x/w)**2))+model(x,z)
    rings=[interpolate(profile,j/4) for j in range(4*(len(profile)-1)+1)]
    rows=[];colors=[]
    for z,w,d,c in rings:
        row=[]
        for j in range(-56,56):
            a=pi*(j/56)*(.49+.51*abs(j/56))
            x=w*sin(a)
            y=c-d*cos(a)
            warmth=0
            if abs(a)<pi/2:
                y+=model(x,z)
                warmth=(.68*g(x,z,.113,-.089,.061,.032)+.58*g(x,z,0,-.081,.027,.019)
                       +.22*g(x,z,.078,-.026,.062,.045)+.36*g(x,z,0,-.124,.047,.015))
            col=V(linear('skin')).lerp(V(linear('F45E4A')),warmth)
            row.append((x,y,z));colors.append(col)
        rows.append(row)
    b.grid(rows,'skin')
    dyed(b,finish,name+' • sculpted face','Apricot',colors)
    for s in (-1,1):
        with b.at((.192*s,-.018,-.067),(0,.25*s,.57*s)):
            b.ball((0,0,0),(.047,.018,.051),'skin',16)
            b.ball((0,-.014,.003),(.025,.006,.031),'blush',12)
            b.curve([(-.004*s,-.018,-.016),(.017*s,-.023,.009),(.004*s,-.021,.021),(-.012*s,-.014,.009)],
                    [.005,.007,.005,.002],'skin',6,3)
        for i,(x,z) in enumerate([(.071,-.081),(.092,-.089),(.11,-.078),(.126,-.09),(.106,-.098),(.063,-.094)]):
            z+=.003*s*sin(i*5.2)
            b.ball((s*x,surf(x,z)-.0008,z),(.0018+i%3*.0004,.0015,.002),'C06D4A',6,4)
        b.ball((s*.012,surf(.012,-.086)-.0005,-.086),(.0038,.002,.002),'B05A47',8,4)
    dyed(b,finish,'Ears • freckles','Apricot')

    def animated(label,material,draw,keys):
        poses={}
        for key in keys:
            draw(key);poses[key]=b.v[:];b.clear()
        draw('Basis')
        obj=dyed(b,finish,label,material)
        basis=obj.shape_key_add(name='Basis')
        for key,verts in poses.items():
            assert len(verts)==len(basis.data)
            block=obj.shape_key_add(name=key,from_mix=False)
            block.data.foreach_set('co',[component for p in verts for component in p])

    for s,end in [(-1,'R'),(1,'L')]:
        def eye(exp):
            blink=exp.startswith('Blink')
            scale=.022 if blink else {'Wonder':1.1,'Smile':.9,'Think':.92}.get(exp,1)
            center=-.039+(.01 if blink else 0)
            def p(u,v,extra=0):
                x=.077*s+u
                z=center+v*scale+.004*s*u/.049+(.002-.017*(u/.047)**2 if blink else 0)
                depth=.002-.005*blink+(.014 if not blink else 0)*(1-(u/.047)**2-(v/.039)**2)
                return (x,surf(x,z)-depth-extra*scale,z)
            def lid(u,v):
                width=sqrt(max(0,1-u*u))
                return p(u*.045,width*(.034*v if v>0 else .027*v))
            rows=[[lid(sin(j*pi/20),k/4) for j in range(-10,11)] for k in range(-4,5)]
            b.grid(rows,'white',closed=False,cap=False)
            # Copper iris, dark limbal ring and two catchlights on the curved cornea.
            u0=(-.006+.009*(exp=='Think'))*s
            v0=.003+.004*(exp=='Think')
            def disk(u,v,r,extra,c,n=22):
                b.add([p(u,v,extra)]+[p(u+r*cos(TAU*i/n),v+r*1.07*sin(TAU*i/n),extra) for i in range(n)],
                      [(0,j+1,(j+1)%n+1) for j in range(n)],c,True)
            # Concentric rings follow the eye surface instead of cutting through it.
            r=.0245-.003*(exp=='Wonder')
            circles=[[p(u0+r*k*cos(i*TAU/32),v0+r*k*1.07*sin(i*TAU/32),.0014) for i in range(32)] for k in [1,.88,.68,.63,.3,.001]]
            for j,c in enumerate(['eyes','chestnut','chestnut','180E13','180E13']):
                b.grid(circles[j:j+2],c,cap=False)
                if j in (1,2):
                    for i in range(32):b.colors[-32+i]=('45211A' if i<16 else ('A95828' if j==1 else 'E89847'))
            disk(u0-.008,v0+.011,.0058,.0029,'FFFFFF',12)
            disk(u0+.011,v0-.007,.0025,.0028,'FFF6CC',9)
            lash=[lid(s*sin(j*pi/22),1) for j in range(-11,12)]
            lash=[(x,y-.0027,z) for x,y,z in lash]
            b.tube(lash,[.001+.0042*sin(pi*(j+.1)/23)**.53*(.66+j/34) for j in range(23)],'eyes',7)
            if girl:
                for j in (17,19):
                    x,y,z=lash[j]
                    b.curve([(x,y,z),(x+.009*s,y+.001,z+.001),(x+.017*s,y+.003,z+.008)],
                            [.004,.003,.0002],'eyes',6,2)
        animated('Eye.'+end,'Iris enamel',eye,['Blink'+end,'Wonder','Think','Smile'])
        def brow(exp):
            pts=[]
            for j,(x,z) in enumerate([(.037,.018),(.058,.032),(.094,.035),(.124,.017)]):
                z+={'Wonder':.013,'Think':s*(.016-.008*j),'Smile':.005}.get(exp,0)
                pts.append((s*x,surf(x,z)-.003,z))
            b.curve(pts,[.003,.008,.008,.0008],'hair',8,4)
        animated('Brow.'+end,'Expression',brow,['Wonder','Think','Smile'])
    def mouth(exp):
        happy=exp=='Smile';think=exp=='Think';wow=exp=='Wonder'
        w={'Smile':.054,'Think':.022,'Wonder':.019}.get(exp,.046)
        def lip(u,v,depth=0):
            x=u*w+(.009 if think else 0)
            z=-.124+(.019 if happy else .011)*u**2
            if wow:z=-.127
            if think:z=-.125-.004*u*u+.005*u
            z+=v*sqrt(max(0,1-u*u))*(.023 if happy or wow else .002)
            return x,surf(x,z)-.0025-depth,z
        def strip(a,bottom,c,depth):
            rows=[[lip(sin(j*pi/22),v,depth) for j in range(-11,12)] for v in [bottom,(a+bottom)/2,a]]
            b.grid(rows,c,closed=False,cap=False)
        strip(1,-1,'4C1B23',0)
        # All morph targets retain the same vertex colours. Tuck the teeth and
        # tongue into the head when they're hidden instead of changing colour.
        for i in range(6):
            patch=[]
            for j in range(3):
                row=[]
                for k in range(5):
                    u=(i+k/4-3)*.284
                    v=.38+.088*(k/2-1)**2+.15*(i in [0,5])
                    row.append(lip(u,v+(.927-v)*j*.5,.0017 if happy else -.0029))
                patch.append(row)
            b.grid(patch,'FFF5E5',closed=False,cap=False)
        tongue=[[lip(k/12,-.946+.51*v/3*sqrt(max(0,1-(k/10)**2)),.0014 if happy else -.0029) for k in range(-10,11)] for v in range(4)]
        b.grid(tongue,'F27888',closed=False,cap=False)
        b.tube([lip(j/10,-1) for j in range(-10,11)],[.0008+.0016*(1-(j/10)**2) for j in range(-10,11)],'DC7662',6)
    animated('Mouth','Expression',mouth,['Wonder','Think','Smile'])


def coiffe(b,finish,girl):
    rng=random.Random(73)
    def lock(points,widths,col='lock',thin=.83,n=16,k=4):
        # Parallel transported oval sections. Low relief fluting catches glancing light.
        path=[V(p) for p in points]
        vs=[i/k for i in range((len(path)-1)*k+1)]
        samples=[interpolate(path,t) for t in vs]
        rows=[]
        for j,(p,t) in enumerate(zip(samples,vs)):
            tangent=(samples[min(j+1,len(samples)-1)]-samples[max(0,j-1)]).normalized()
            if j==0:
                axis=tangent.orthogonal().normalized()
            else:
                axis=(axis-tangent*axis.dot(tangent)).normalized()
            cross=tangent.cross(axis)
            radius=max(.0008,interpolate(widths,t))
            ring=[]
            for i in range(n):
                a=TAU*i/n
                ripple=1+.067*cos(5*a+.34*t)+.037*cos(3*a-.32*t)
                ring.append(p+(cos(a)*axis+sin(a)*cross*thin)*(radius*ripple))
            rows.append(ring)
        b.grid(rows,col)
        # A few filaments follow the fluting on the lit side of every lock.
        # Sparse warm glints and deep valleys break up the large highlight.
        mid=len(rows)//2
        axis=(V((0,-1,.41)) if samples[mid].y<.075 else V((0,1,.31)))
        index=max(range(n),key=lambda k:(rows[mid][k]-samples[mid]).dot(axis))
        for offset,shade,w in [(0,'6E3C2A',.00117),(-2,'27151A',.0014)]:
            points=[];radii=[]
            for j,row in enumerate(rows):
                if j==0 or j==len(rows)-1:continue
                p=row[(index+offset)%n]
                points.append(p+(p-samples[j]).normalized()*.00021)
                radii.append(w*sin(pi*j/(len(rows)-1))**.67)
            b.tube(points,radii,shade,4)
    # Hairline at the temples follows the cheek and leaves the brow line free.
    b.ball((0,.044,.071),(.219,.208,.184),'hair',24)
    b.ball((0,.088,-.011),(.202,.148,.156),'hair',22)
    if girl:
        for s in [-1,1]:
            for j in range(5):
                start=(s*(.056+.018*j),.115+j*.008,-.166+.01*j)
                mid=(s*(.088+.029*j),.219-.015*j,.021+.006*j)
                upper=(s*(.072+.021*j),.172,.145+.007*j)
                lock([start,mid,upper,(-.078,.16,.21)],[.015,.043,.047,.02],['hair','lock','hair','glaze','lock'][j])
            lock([(s*.061,.006,.192),(s*.174,.001,.137),(s*.207,.013,.021),(s*.164,.12,-.068),(-.02,.211,-.106)],
                    [.056,.056,.039,.034,.013])
        b.ball((0,.112,-.061),(.148,.102,.114),'hair',20)
        # Hair gathers towards the ponytail from the neckline.
        for j in range(6):
            x=(j-2.5)*.042
            lock([(x*.81,.117,-.157+.021*cos(j*2)),(x,.207,-.079),
                  (x-.019,.23,.052),(-.066+x*.49,.193,.188)],
                  [.014,.039,.043,.01],['lock','hair','glaze'][j%3])
        # Asymmetric side part, two face-framing curls, slim twist braid.
        for j in range(4):
            lock([(.065,-.065+.015*j,.206),(.025-.02*j,-.17+.02*j,.158+.015*j),
                  (-.068-.021*j,-.184+.016*j,.097+.026*j),(-.166-.016*j,-.126+.03*j,.066+.016*j),
                  (-.213,-.045+.028*j,.127+.009*j)],
                 [.024,.044,.041,.028,.001],['lock','hair','glaze','lock'][j],.72)
        for j in range(3):
            lock([(.059,-.046+.02*j,.18),(.133,-.117+.044*j,.16+.025*j),(.189,-.097+.028*j,.083+.015*j),
                  (.197,-.042+.017*j,-.016),(.133,.04,-.115)],
                [.025,.053,.04,.016,.001],'hair' if j==0 else 'lock')
        for s in [-1,1]:
            lock([(s*.146,-.105,.115),(s*.179,-.113,.041),(s*.176,-.132,-.031),
                  (s*.197,-.088,-.101),(s*.168,-.11,-.167),(s*.183,-.13,-.185)],
                [.019,.023,.012,.009,.004,.001], 'lock',.65,11,4)
        for side in (-1,1):
            path=[]
            for j in range(16):
                t=j/15
                path.append((-.119-.08*t+.011*side*sin(16*t),-.18+.061*t+.011*side*cos(16*t),.191-.135*t))
            b.tube(path,[.012+.004*sin(i*.4) for i in range(16)],'6E3C2A' if side==1 else 'lock',8)
        finish('Aurora • wavy fringe and braid','Head')
        for j in range(7):
            theta=TAU*j/7
            y=.051*sin(theta)
            r=.054*cos(theta)
            lock([(-.062,.174,.2),(-.163+r,.226+y,.298+r*.44),
                  (-.264+r,.258+y,.208+r),(-.302+r,.283+y,.082+r*.88),
                  (-.425+r,.31+y,.012+r),(-.429+r,.324+y,-.091+r),
                  (-.33+r,.345+y,-.204+r),(-.349+r,.321+y,-.281+r),(-.433+r,.299+y,-.203+r)],
                [.036,.06,.066,.075,.071,.059,.043,.025,.0005],
                ['lock','hair','lock','glaze','hair','lock','glaze'][j],.87,18,5)
        lock([(-.063,.184,.216),(-.205,.178,.313),(-.346,.196,.198),(-.349,.196,.061),(-.277,.223,.103)],
             [.017,.022,.013,.008,.001],'glaze')
        finish('Ponytail • cascading curls','Ponytail')
        with b.at((-.162,.028,.239),(-.031,-.189,-.43),scale=1.16):
            for s in [-1,1]:
                with b.at((0,0,0),(0,s*1.52,0)):
                    b.lathe((0,0,0),[(0,.023,.019),(.049,.052,.029),(.095,.073,.033),(.115,.063,.027),(.121,.041,.015),(.12,.005,.003)],'lilac',16)
                    b.curve([(0,-.021,.011),(.013,-.035,.061),(.01,-.034,.115)],[.007,.009,.003],'silk',5,3)
            b.bevel((0,-.017,0),(.048,.064,.068),.018,'lilac')
            b.tube([(0,-.048,-.021),(0,-.048,.024)],.003,'silk',5)
        # Two soft silk streamers trail from the bow, in front of the curls.
        for s in [-1,1]:
            path=[V((-.161,.041,.221)),V((-.228,.047,.152)),V((-.258+.023*s,.068,.05)),
                  V((-.306+.042*s,.077,-.032)),V((-.311+.048*s,.071,-.127-.054*s))]
            rows=[]
            for j in range(17):
                t=j/16
                p=interpolate(path,4*t)
                row=[]
                for k in range(5):
                    u=k/2-1
                    row.append((p.x+.03*u,p.y+.019*s*u*cos(t*4)+.008*u*u,
                                p.z+.027*t**10*(1-abs(u))-.011*u))
                rows.append(row)
            b.grid(rows[::-1],'lavender' if s==1 else 'lilac',closed=False,cap=False)
            for k in (0,4):b.tube([r[k] for r in rows],.0017,'silk',5)
            with b.at(rows[-3][2],(0,-.14,.029)):
                b.star((0,-.009,0),.013,'piping')
        with b.at((-.148,-.19,.134),(0,-.21,-.29)):
            b.star((0,0,0),.056,'gold',phase=.22)
            b.star((0,-.003,0),.039,'brass',phase=.22+pi/4)
            b.ball((0,-.017,0),.013,'aqua',12)
        finish('Compass barrette • silk ribbon','Head')
    else:
        b.ball((0,.122,-.07),(.143,.1,.111),'hair',20)
        # Loops swept from the crown outward; the silhouette curls up at each tip.
        for s in [-1,1]:
            for j in range(5):
                x=.194+.016*rng.random()
                y=-.051+.026*j;z=.215-.049*j
                extension=.056+.037*rng.random()
                lock([(s*.074,.046,.194),(s*.154,y+.04,z+.01),(s*x,y,z-.036),
                     (s*(x+extension*.61),y-.012,z-.045),(s*(x+extension),y+.021,z+.002)],
                     [.042,.065,.052,.028,.001],['lock','hair','lock','glaze','hair'][j],.83,17,5)
            lock([(s*.13,-.118,.126),(s*.188,-.088,.063),(s*.189,-.066,-.012),(s*.164,-.088,-.069)],
                 [.043,.044,.027,.001],'hair')
            for j in range(4):
                y=.061+j*.041
                x=.168-j*.024
                lock([(s*x*.75,.092,.16),(s*x,y,.056),(s*(x+.027),y+.02,-.048),
                      (s*(x+.014),y+.04,-.109),(s*(x-.015),y+.004,-.157)],
                     [.06,.059,.043,.026,.001],'lock' if j%2 else 'hair')
        for j in range(8):
            x=-.163+.046*j
            a=.109*sin(j*1.4)
            lock([(.01,.037,.204),(x*.55,.17,.201),(x,.217-.038*(x/.162)**2,.132),
                  (x+a*.35,.229-.036*(x/.162)**2,.051),(x+a*.63,.251,.018+.025*sin(j*.85))],
                 [.047,.064,.054,.036,.001],['glaze','lock','hair'][j%3])
        for j in range(6):
            x=-.126+.05*j
            lock([(x,.149,.081),(x*.89+.031,.219,.019),(x+.012,.204,-.079+.017*cos(j)),(x*.87-.033,.157,-.143+.024*sin(j))], [.021,.055,.039,.001], 'hair' if j%2 else 'lock')
        for j in range(5):
            v=(j-2)*.07;s=-1 if j<2 else 1
            lock([(v*.54,.011,.177),(v*.85,.027,.246),(v+.065*s,.02,.278-.017*abs(j-2)),
                  (v+.111*s,.042,.235-.017*abs(j-2)),(v+.105*s,.084,.189)],
                 [.041,.048,.03,.017,.001],'hair' if j%2 else 'lock')
        lock([(-.049,.047,.189),(-.079,-.021,.246),(-.051,-.018,.296),(.012,.014,.33)],
             [.039,.045,.023,.001],'glaze')
        for j in range(5):
            x=(j-2)*.061
            lock([(x-.02,.15,.084),(x-.014,.225,.011),(x+.036,.223,-.043),(x+.075,.207,-.069+.028*sin(j))],
                 [.021,.034,.026,.001],'glaze' if j%2 else 'lock')
        # Leather band sits under the side fringe.
        b.lathe((0,.019,0),[(.087,.239,.217),(.093,.246,.216),(.123,.242,.215),(.134,.236,.214)],'leather',44)
        for z in (.092,.124):
            b.tube([(.245*sin(i*TAU/36),.019-.216*cos(i*TAU/36),z) for i in range(36)],.0025,'honey',5,True)
        for j in range(5):
            lift=.014*j
            lock([(.037,-.101,.191),(.008-lift,-.18,.107+lift),(-.028-lift*1.48,-.204+lift*.68,.074+lift),
                  (-.092-lift*1.65,-.176+lift*.66,.032+lift),(-.151-lift*1.71,-.123,.045+lift)],
                 [.028,.033,.028,.015,.001],'glaze' if j%3==1 else 'lock',.79,12,3)
        lock([(.037,-.126,.151),(.006,-.204,.109),(-.007,-.215,.056),(.001,-.196,.012)],
             [.021,.031,.019,.001],'lock')
        for j in range(3):
            lock([(.037,-.12,.157),(.108+j*.027,-.168+j*.02,.113+j*.02),
                (.163+j*.017,-.142+j*.013,.056+j*.026),(.177+j*.024,-.077,.009+j*.049)],
                [.024,.039,.031,.001],'lock' if not j%2 else 'hair')
        finish('Zephyr • windswept locks','Head')
        b.curve([(-.052,-.204,.17),(0,-.206,.182),(.052,-.204,.17)],.013,'honey')
        b.curve([(-.056,-.219,.175),(0,-.22,.189),(.056,-.219,.175)],.004,'gold')
        for s in [-1,1]:
            with b.at((.087*s,-.172,.169),(-.84,.07*s,s*.39)):
                b.tube([(0,.024,0),(0,-.018,0)],.081,'leather',24)
                b.ring((0,.012,0),.081,.006,'honey',True)
                b.ring((0,-.015,0),.075,.0088,'gold',True)
                b.ring((0,-.024,0),.065,.0029,'lightgold',True)
                b.ball((0,-.02,0),(.067,.019,.067),'glass',20)
                b.curve([(-.049,-.03,.013),(-.035,-.033,.036),(-.009,-.032,.054)],[.0004,.004,.001],'sky')
                b.ball((.021,-.039,-.024),.006,'sky',8)
                for j in range(12):
                    a=TAU*j/12
                    b.ball((.082*cos(a),-.001,.082*sin(a)),.004,'gold',6,4)
            with b.at((s*.196,-.146,.118),(0,.24*s,.92*s)):
                b.bevel((0,0,0),(.07,.025,.055),.008,'brass',2)
                b.bevel((0,-.014,0),(.045,.009,.035),.003,'honey',1)
                for x in [-.023,.023]:b.ball((x,-.019,0),.006,'gold',8)
        b.tube([(.24*sin(t),.271*cos(t),.104-.011*sin(t)) for t in [i*.07 for i in range(-19,20)]],.022,'leather',8)
        b.bevel((.014,.277,.104),(.082,.014,.063),.006,'gold',1)
        b.box((.014,.286,.104),(.058,.01,.043),'leather')
        b.box((.008,.291,.104),(.03,.006,.009),'brass')
        finish('Aviator goggles • bronze rims','Head')
