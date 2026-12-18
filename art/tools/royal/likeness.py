"""Royal variants of the V6 portrait lofts. Independent eyelid, brow and mouth controls."""
from portrait import dyed,interpolate
from atelier import *
from math import exp, floor
import random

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
            col=V(linear('skin')).lerp(V(linear('FC716A')),warmth)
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
            for k,base,light in [(1,'24151F','332033'),(.91,'351A27','79381F'),
                          (.81,'43232A','984773' if girl else '9F553A'),
                          (.69,'55282A','F39995' if girl else 'FEB345'),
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
                if key=='Squint'+end:return top*.68 if upper else bot*.38
                if key=='Wide'+end:return top if upper else bot
                if key=='Sleepy'+end:return top*.28 if upper else bot*.83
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
                            tint=V(linear('skin')).lerp(V(linear('FC716A')),blush)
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
        animated('Eye.'+end,'Iris enamel',eye,['Blink'+end,'LidArc','Wonder','Think','Smile','LookRight','LookLeft','LookUp','LookDown','Squint'+end,'Wide'+end,'Sleepy'+end])
        def brow(key):
            pts=[]
            for j,(x,z) in enumerate([(.034,.016),(.048,.025),(.077,.033),(.104,.03),(.126,.016)]):
                z+=.003*girl+{'Wonder':.012+.005*(1-j/4),'Think':s*(.017-.006*j),
                              'Smile':.003+.003*sin(j*pi/4)}.get(key,0)
                v=j/4
                z+={'InnerUp'+end:.014*(1-v)**2,'OuterUp'+end:.015*v*v,
                    'InnerDown'+end:-.012*(1-v)**2,'OuterDown'+end:-.013*v*v,
                    'BrowArch'+end:.012*sin(pi*v),'BrowFlat'+end:-.012*sin(pi*v)}.get(key,0)
                pts.append((s*x,surf(x,z)-.003,z))
            b.curve(pts,[.001,.0055,.006 if girl else .008,.005,.0006],'hair',9,4)
        animated('Brow.'+end,'Expression',brow,['Wonder','Think','Smile']+[name+end for name in ('InnerUp','OuterUp','InnerDown','OuterDown','BrowArch','BrowFlat')])
    def mouth(key):
        happy=key in ('Smile','Grin','VowelA','VowelE');think=key=='Think';wow=key in ('Wonder','VowelO','VowelU')
        width,opening,curvature,shift={
            'Frown':(.039,.002,-.012,0),'SmirkL':(.045,.002,.009,.009),'SmirkR':(.045,.002,.009,-.009),
            'Press':(.036,.001,0,0),'Grin':(.052,.011,.014,0),'Pout':(.022,.003,-.004,0),
            'VowelA':(.041,.019,.005,0),'VowelU':(.016,.009,.002,0),'VowelO':(.021,.015,.003,0),
            'VowelE':(.047,.008,.008,0),'VowelI':(.041,.004,.006,0),
            'SoftSmile':(.047,.003,.017,0),'Sigh':(.034,.009,-.004,0)
        }.get(key,(None,0,0,0))
        w={'Smile':.055,'Think':.024,'Wonder':.019}.get(key,.043)*(.96 if girl else 1)
        def lip(u,v,depth=0,dz=0):
            x=u*(width or w)+(.007 if think else 0)
            z=-.123+.010*u**2+.001*u
            if happy:z=-.126+.018*u**2+.002*u
            if wow:z=-.127+.003*u*u
            if think:z=-.124-.004*u*u+.004*u
            if width:z=-.123+curvature*u*u+shift*u
            z+=v*sqrt(max(0,1-u*u))*(opening or (.022 if happy or wow else .0022))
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
    animated('Mouth','Expression',mouth,['Wonder','Think','Smile','Frown','SmirkL','SmirkR','Press','Grin',
        'Pout','VowelA','VowelU','VowelO','VowelE','VowelI','SoftSmile','Sigh'])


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
        for offset,shade,w in [(0,'594C68',.00117),(-2,'100D1A',.0014)]:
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
            b.tube(path,[.012+.004*sin(i*.4) for i in range(16)],'594C68' if side==1 else 'lock',8)
        finish('Aurora • wavy fringe and braid','Head')
        for j in range(9):
            theta=TAU*j/9
            y=.058*sin(theta)
            r=.066*cos(theta)
            lock([(-.062,.174,.2),(-.163+r,.226+y,.298+r*.44),
                  (-.257+r,.251+y,.204+r),(-.306+r,.278+y,.062+r*.88),
                  (-.358+r,.319+y,-.08+r),(-.398+r,.378+y,-.239+r),
                  (-.478+r*1.06,.427+y,-.331+r),(-.554+r*1.2,.484+y,-.393+r*1.04),(-.663+r*1.36,.493+y,-.387+r*1.13)],
                [.036,.061,.067,.063,.059,.057,.041,.023,.0005],
                ['lock','hair','lock','glaze','hair','lock','glaze'][j%7],.78,14,4)
        lock([(-.063,.184,.216),(-.205,.178,.313),(-.346,.196,.198),(-.349,.196,.061),(-.277,.223,.103)],
             [.017,.022,.013,.008,.001],'glaze')
        # Fine escaping locks separate the larger hair masses in silhouette.
        for i in range(5):
            f=i/4
            lock([(-.09,.2,.22),(-.223,.2,.341),(-.341+.02*i,.208,.117),(-.343-.031*i,.248,-.102),
                  (-.387-.038*i,.345,-.264),(-.524-.034*i,.385,-.289-.034*i),
                  (-.607-.032*i,.419,-.24-.058*i)],
                 [.016,.018,.015,.012,.01,.005,.0006], 'glaze' if i%2 else 'lock',.55,8,3)
        finish('Ponytail • cascading curls','Ponytail')
    else:
        b.ball((0,.122,-.07),(.143,.1,.111),'hair',20)
        # Loops swept from the crown outward; the silhouette curls up at each tip.
        for s in [-1,1]:
            for j in range(5):
                x=.179+.014*rng.random()
                y=-.047+.021*j;z=.194-.043*j
                extension=.072+.013*rng.random()
                lock([(s*.074,.046,.194),(s*.154,y+.04,z+.01),(s*x,y,z-.036),
                     (s*(x+extension*.61),y-.012,z-.045),(s*(x+extension),y+.021,z+.017)],
                     [.031,.052,.039,.025,.001],['lock','hair','lock','glaze','hair'][j],.83,17,5)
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
                  (x+a*.33,.229-.032*(x/.162)**2,.055+.031*sin(j*2.11)),(x+a*.74,.254-.02*(x/.163)**2,.004+.041*sin(j*2.11))],
                 [.047,.062,.052,.031,.001],['glaze','lock','hair'][j%3])
        for j in range(6):
            x=-.126+.05*j
            lock([(x,.149,.081),(x*.89+.031,.219,.019),(x+.012,.204,-.079+.017*cos(j)),(x*.87-.033,.157,-.143+.024*sin(j))], [.021,.055,.039,.001], 'hair' if j%2 else 'lock')
        for j in range(5):
            v=(j-2)*.061;s=-1 if j<2 else 1
            lock([(v*.54,.011,.177),(v*.85,.027,.246),(v+.064*s,.02,.243-.015*abs(j-2)),
                  (v+.091*s,.042,.216-.015*abs(j-2)),(v+.116*s,.084,.219)],
                 [.041,.04,.027,.012,.001],'hair' if j%2 else 'lock')
        lock([(-.049,.047,.189),(-.079,-.021,.246),(-.051,-.018,.296),(.012,.014,.26)],
             [.039,.045,.023,.001],'glaze')
        for j in range(5):
            x=(j-2)*.061
            lock([(x-.02,.15,.084),(x+.021,.224,.034),(x-.012,.242,-.012+.025*sin(j)),(x-.065,.238,-.057+.045*cos(2*j))],
                 [.021,.034,.026,.001],'glaze' if j%2 else 'lock')
        for j in range(5):
            lift=.016*j
            lock([(.037,-.101,.191),(.008-lift,-.18,.107+lift),(-.028-lift*1.48,-.204+lift*.68,.074+lift),
                  (-.092-lift*1.65,-.176+lift*.66,.032+lift),(-.153-lift*1.65,-.123,.047+lift*1.28)],
                 [.028,.033,.028,.015,.001],'glaze' if j%3==1 else 'lock',.79,12,3)
        lock([(.037,-.147,.174),(.006,-.204,.109),(-.007,-.215,.056),(-.03,-.196,.033)],
             [.021,.031,.019,.001],'lock')
        for j in range(3):
            lock([(.037,-.12,.157),(.108+j*.027,-.168+j*.02,.113+j*.02),
                (.163+j*.017,-.142+j*.013,.056+j*.026),(.177+j*.024,-.077,.009+j*.049)],
                [.024,.039,.031,.001],'lock' if not j%2 else 'hair')
        # Flared cowlick and fine strays above the part.
        for j in range(3):
            lock([(-.062,-.113,.16),(.035,-.14,.206+j*.013),(.101,-.132,.234+.021*j),
                  (.121,-.104,.273+.018*j),(.111,-.092,.3+.011*j)],
                 [.014,.029-.006*j,.019-.004*j,.009,.0006],'lock' if j!=2 else 'glaze',.63,10,3)
        finish('Zephyr • windswept locks','Head')
