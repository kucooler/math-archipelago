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
    for i,col in enumerate(headcols):
        if col is not None:cols[i]=col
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
    profile=[V((z,w*(1-.055*girl*exp(-((z+.143)/.057)**2)),d,c)) for z,w,d,c in profile]
    def cross(z):
        j=next((i for i,v in enumerate(profile) if v[0]>z),len(profile)-1)
        return interpolate(profile,max(0,j-1)+(z-profile[j-1][0])/(profile[j][0]-profile[j-1][0]))
    def g(x,z,a,b,w,h):
        return exp(-((abs(x)-a)/w)**2-((z-b)/h)**2)
    def model(x,z):
        return (.007*g(x,z,.075,-.038,.055,.041)-(.011 if girl else .016)*g(x,z,.103,-.088,.074,.039)
               -.03*g(x,z,0,-.077,.026,.017)-.011*g(x,z,0,-.05,.021,.043)
               -.005*g(x,z,.018,-.084,.009,.009)-.005*g(x,z,0,-.128,.05,.044)
               +.004*g(x,z,.045,-.112,.011,.013))
    def surf(x,z):
        h,w,d,c=cross(z)
        return c-d*sqrt(max(0,1-(x/w)**2))+model(x,z)
    rings=[interpolate(profile,j/5) for j in range(5*(len(profile)-1)+1)]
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
    # The skin, freckles and lip contour share a displacement field. Keep it
    # local to the lower face so the moving cheeks don't engulf the lashes.
    def muscle(x,z,key):
        jaw=g(x,z,0,-.193,.096,.042)
        cheek=g(x,z,.102,-.096,.048,.027)
        corner=g(x,z,.051,-.114,.016,.015)
        if key=='Smile':
            return (.0025*cheek*(1 if x>0 else -1),-.005*cheek+.003*corner,
                    .006*cheek-.008*jaw)
        if key=='Wonder':return (0,.004*jaw,-.014*jaw)
        if key=='Think':return (0,-.002*g(x,z,0,-.125,.054,.033),.002*jaw)
        return (0,0,0)
    def skin_keys(obj):
        to_local=b.matrix.inverted()
        base=obj.shape_key_add(name='Basis')
        for key in ('Smile','Wonder','Think'):
            block=obj.shape_key_add(name=key,from_mix=False)
            for j,v in enumerate(base.data):
                x,y,z=to_local@v.co
                if z>-.055 or y>-.067:continue
                weight=min(1,(-y-.067)*30,(-z-.055)*80)
                block.data[j].co=b.matrix@(V((x,y,z))+V(muscle(x,z,key))*weight)
    skin_keys(dyed(b,finish,name+' • sculpted face','Apricot',colors))
    for s in (-1,1):
        with b.at((.192*s,-.018,-.067),(0,.25*s,.57*s)):
            b.ball((0,0,0),(.047,.018,.051),'skin',16)
            b.ball((0,-.014,.003),(.025,.006,.031),'blush',12)
            b.curve([(-.004*s,-.018,-.016),(.017*s,-.023,.009),(.004*s,-.021,.021),(-.012*s,-.014,.009)],
                    [.005,.007,.005,.002],'skin',6,3)
        for i,(x,z) in enumerate([(.071,-.081),(.092,-.089),(.11,-.078),(.126,-.09),(.106,-.098),(.063,-.094)][:4 if girl else 6]):
            z+=.003*s*sin(i*5.2)
            b.ball((s*x,surf(x,z)-.0008,z),(.0016+i%3*.0004,.0015,.0018),'CA7650',6,4)
        b.ball((s*.012,surf(.012,-.086)-.0005,-.086),(.0035,.002,.0018),'AD5641',8,4)
    skin_keys(dyed(b,finish,'Ears • freckles','Apricot'))

    def animated(label,material,draw,keys):
        poses={}
        for key in keys:
            draw(key);poses[key]=b.v[:];b.clear()
        paint=draw('Basis')
        obj=dyed(b,finish,label,material,paint or ())
        basis=obj.shape_key_add(name='Basis')
        for key,verts in poses.items():
            assert len(verts)==len(basis.data)
            block=obj.shape_key_add(name=key,from_mix=False)
            block.data.foreach_set('co',[component for p in verts for component in p])

    for s,end in [(-1,'R'),(1,'L')]:
        def eye(key):
            # Fixed domed cornea and iris. The lids slide over them so the
            # pupil stays round right up to the last frame of a blink.
            blink=key.startswith('Blink')
            paint=[]
            width=.046 if girl else .045
            high=.034 if girl else .036
            low=.025 if girl else .029
            def p(u,v,extra=0,cover=False):
                x=.077*s+u
                z=-.039+v+(.006 if girl else .0025)*s*u/width
                depth=.0028+.010*(1-(u/width)**2-(v/.037)**2)
                # Settle into the socket as the lids close. At full closure
                # their contour follows the cheek rather than a raised disc.
                if blink:depth=(-.0012 if cover else -.004)
                # A linear interpolation takes a chord through the cornea.
                # The corrective is strongest halfway through a blink.
                if key=='LidArc' and cover:
                    depth+=(.0026 if v>0 else .0068)*max(0,1-(u/width)**2)
                return x,surf(x,z)-depth-extra,z
            arc=[sin(j*pi/28) for j in range(-14,15)]
            def bounds(t):
                a=sqrt(max(0,1-t*t))
                return high*a*(1-.15*t*s),-low*a*(1+.08*t*s)
            rows=[]
            for i in range(13):
                row=[]
                for t in arc:
                    top,bot=bounds(t)
                    row.append(p(t*width,bot+(top-bot)*i/12))
                    shadow=.55*abs(t)**4+.62*(i/12)**5
                    paint.append(V(linear('FFFBF4')).lerp(V(linear('A47A78')),min(.92,shadow)))
                rows.append(row)
            b.grid(rows,'white',closed=False,cap=False)
            u0=-.005*s+{'LookRight':.009,'LookLeft':-.009}.get(key,0)
            v0=.0025+{'LookUp':.006,'LookDown':-.005}.get(key,0)
            r=(.0265 if girl else .027)-.002*(key=='Wonder')
            # Painted limbus, radial fibres, honey rim and reflected light.
            rings=[]
            n=40
            for k,base,light in [(1,'24151F','3D2022'),(.91,'351A27','79381F'),
                          (.81,'43232A','B75527' if girl else 'CC6825'),
                          (.69,'55282A','F39544' if girl else 'FFB945'),
                          (.625,'240F19','803A1A'),(.59,'150B19','23101A'),
                          (.32,'1A1020','1E111C'),(.001,'180E19','180E19')]:
                ring=[]
                for j in range(n):
                    a=TAU*j/n
                    ring.append(p(u0+r*k*cos(a),v0+1.06*r*k*sin(a),.0013))
                    intensity=(.5-.5*sin(a))*(.85+.14*sin(13*a+1.45*k)+.08*cos(17*a))
                    paint.append(V(linear(base)).lerp(V(linear(light)),min(1,intensity)))
                rings.append(ring)
            b.grid(rings,'eyes',cap=False)
            def glint(du,dv,rx,ry,col):
                points=[p(u0+du+rx*cos(i*TAU/14),v0+dv+ry*sin(i*TAU/14),.0025) for i in range(14)]
                b.add([p(u0+du,v0+dv,.0025)]+points,[(0,j+1,(j+1)%14+1) for j in range(14)],col,True)
            glint(-.008,.011,.006,.0065,'FFFFFF')
            glint(-.015,.003,.0019,.002,'FFE5C7')
            glint(.012,-.009,.0028,.0022,'FFECCC')
            def edge(t,upper):
                top,bot=bounds(t)
                if blink:return .011-.013*t*t+(-.001 if upper else .001)
                if key=='Smile':return top*.89 if upper else bot*.72+.003*(1-t*t)
                if key=='Think':return top*(.87+.09*s) if upper else bot*.95
                return (top if upper else bot)*(.997 if key=='Wonder' else .90)
            for upper in [True,False]:
                rows=[]
                for i in range(9):
                    f=i/8 if upper else 1-i/8
                    row=[]
                    for t in arc:
                        z=edge(t,upper)
                        stop=(bounds(t)[0]+.015 if upper else bounds(t)[1]-.018)
                        v=z+(stop-z)*f
                        u=t*width*(1+.19*f)
                        arc_height=.0039-.004*abs(t)**12
                        x,y,z=p(u,v,arc_height,True)
                        blend=f**3
                        row.append((x,y+(surf(x,z)+.0005-y)*blend,z))
                    rows.append(row)
                offset=len(b.v)
                b.grid(rows,'skin',closed=False,cap=False)
                # Lock the lid tint to the skin, including the under-eye line.
                if key=='Basis':
                    paint.extend([None]*(offset-len(paint)))
                    for i,row in enumerate(rows):
                        rim=(1-i/8 if upper else i/8)**4
                        for x,y,z in row:
                            blush=.68*g(x,z,.113,-.089,.061,.032)+.22*g(x,z,.078,-.026,.062,.045)
                            tint=V(linear('skin')).lerp(V(linear('F45E4A')),blush)
                            paint.append(tint.lerp(V(linear('C3694D')),.68*rim))
            lash=[p(t*width,edge(t,True),.005-.004*abs(t)**14,True) for t in arc]
            b.tube(lash,[.0008+(.004 if girl else .0033)*sin(pi*(j+.1)/29)**.6*(.86+s*(j-14)/27) for j in range(29)],'eyes',8)
            fold=[p(t*width,edge(t,True)+.007*sqrt(1-t*t),.0034 if blink else .001,True) for t in arc[3:-3]]
            b.tube(fold,[.0009*sin(pi*(j+.1)/23)**.55 for j in range(23)],'C77B5D',6)
            if girl:
                for j in (21,24):
                    x,y,z=lash[j if s>0 else -1-j]
                    b.curve([(x,y,z),(x+.009*s,y+.001,z+.001),(x+.015*s,y+.003,z+.008)],
                            [.0034,.0025,.0002],'eyes',6,3)
            return paint
        animated('Eye.'+end,'Iris enamel',eye,['Blink'+end,'LidArc','Wonder','Think','Smile','LookRight','LookLeft','LookUp','LookDown'])
        def brow(key):
            pts=[]
            for j,(x,z) in enumerate([(.034,.016),(.048,.025),(.077,.033),(.104,.03),(.126,.016)]):
                z+=.003*girl+{'Wonder':.012+.005*(1-j/4),'Think':s*(.017-.006*j),
                              'Smile':.003+.003*sin(j*pi/4)}.get(key,0)
                pts.append((s*x,surf(x,z)-.003,z))
            b.curve(pts,[.001,.0055,.006 if girl else .008,.005,.0006],'hair',9,4)
        animated('Brow.'+end,'Expression',brow,['Wonder','Think','Smile'])
    def mouth(key):
        happy=key=='Smile';think=key=='Think';wow=key=='Wonder'
        w={'Smile':.055,'Think':.024,'Wonder':.019}.get(key,.043)*(.96 if girl else 1)
        def lip(u,v,depth=0,dz=0):
            x=u*w+(.007 if think else 0)
            z=-.123+.010*u**2+.001*u
            if happy:z=-.126+.018*u**2+.002*u
            if wow:z=-.127+.003*u*u
            if think:z=-.124-.004*u*u+.004*u
            z+=v*sqrt(max(0,1-u*u))*(.022 if happy or wow else .0022)
            dx,dy,lift=muscle(x,z,key)
            return x+dx,surf(x,z)-.0027-depth+dy,z+lift+dz
        arc=[sin(j*pi/32) for j in range(-16,17)]
        def ribbon(interval,depth,shades):
            rows=[[lip(t,v,d) for t in arc] for v,d in zip(interval,depth)]
            b.grid(rows,shades[0],closed=False,cap=False)
            start=len(b.colors)-len(shades)*32
            for j,c in enumerate(shades):b.colors[start+32*j:start+32*(j+1)]=[c]*32
        ribbon([-1,-.7,-.4,0,.4,.7,1],[0]*7,['9B3942','732336','541B29','421222','35111F','31101B'])
        # Curved bands emerge from the oral opening as the smile broadens.
        for i in range(6):
            patch=[]
            for j in range(4):
                row=[]
                for k in range(6):
                    u=(i+k/5-3)*.277
                    v=.305+.085*(k/2.5-1)**2+.13*(i in [0,5])
                    row.append(lip(u,v+(.95-v)*j/3,.0015 if happy else -.0011))
                patch.append(row)
            b.grid(patch,'FFF4DF' if i not in (0,5) else 'F6D4BD',closed=False,cap=False)
        tongue=[[lip(k/15,-.974+.56*v/4*sqrt(max(0,1-(k/12)**2)),.0014 if happy else (.0009 if wow else -.0011)) for k in range(-12,13)] for v in range(5)]
        b.grid(tongue,'ED727E',closed=False,cap=False)
        for i in [1,-1]:
            points=[lip(t,i,.0006) for t in arc]
            b.tube(points,[.0007+(.0013 if i==1 else .0021)*(1-t*t) for t in arc],
                   ('AB4E41' if i==1 else 'E7836F'),8)
        b.tube([lip(t,-1,.0032) for t in arc[11:21]],[.00065*sin(pi*(j+.1)/10)**.6 for j in range(10)],'FFBB9B',6)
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
