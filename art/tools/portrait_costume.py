"""Cut, line and embroider the explorers' academy uniforms."""
from atelier import *


def buckle(b,p,size,trim='gold',leather='leather'):
    x,y,z=p
    w,h=size
    b.bevel((x,y,z),(w,.012,h),.005,trim,2)
    b.box((x,y-.006,z),(w-.012,.005,h-.012),leather)
    b.box((x+w*.21,y-.009,z),(.47*w,.004,.004),trim)


def badge(b,p,r,gem='aqua'):
    """Eight-point rosette with a raised bezel and a cut stone."""
    with b.at(p):
        b.star((0,0,0),r*.75,'brass',phase=pi/4)
        b.star((0,-.002,0),r,'gold')
        b.star((0,-r*.095,0),r*.68,'lightgold')
        h=r*.215
        b.ring((0,-h,0),r*.263,r*.059,'gold',True,16,5)
        with b.at((0,-h,0),(pi/2,0,0)):
            b.lathe((0,0,0),[(-h,h*.45),(0,h*1.14),(.65*h,h*.77),(.87*h,h*.29)],gem,8,False)


def stitch(b,surface,start,end,dye,base,peak,spacing,r):
    """Embroider the star chart along the actual ripples of a fitted panel."""
    def point(a,t):
        return V(surface(a,t))+V((sin(a),-cos(a),0))*.0024
    count=max(2,round(abs(end-start)/spacing))
    nodes=[]
    for j in range(count+1):
        a=start+(end-start)*j/count
        t=base+peak*sin(2.39*j+.7)
        nodes.append((a,t))
        with b.at(point(a,t),(0,0,a)):
            b.star((0,0,0),r*[.43,.68,.52,1,.49,.33][j%6],'piping')
    # Subdivide a span once to prevent the thread from crossing into pleats.
    path=[]
    for (a,t),(c,d) in zip(nodes,nodes[1:]):
        path.extend((point(a,t),point((a+c)*.5,(t+d)*.5)))
    b.tube(path+[point(*nodes[-1])],.00124,dye,4)


def hem(b,rows,accent):
    # Contrasting broad band, hairline, then rolled outer edge.
    n=len(rows)
    def line(t):
        i=int(t*(n-1))
        def lift(p,q):
            v=V(p).lerp(V(q),t*(n-1)-i)
            return v+V((v.x,v.y,0)).normalized()*.0014
        return list(map(lift,rows[i],rows[i+1]))
    b.grid([line(.973),line(.921)],accent,closed=False,cap=False)
    b.tube(line(.925),.0016,'piping',4)
    b.tube(rows[-1],.0048,'gold',6)
    for k in (0,-1):b.tube([row[k] for row in rows],.0039,'gold',5)


def tailoring(b,finish,girl,hip,shoulder,z0):
    sh=shoulder
    tone='plum' if girl else 'blue'
    mantle='violet' if girl else 'orange'
    accent='indigo' if girl else 'navy'
    b.tube([(0,0,sh-.1),(0,0,z0-.139)],[.059,.054],'skin',20)
    # Cotton shirt, front placket and a two-fold collar.
    b.lathe((0,0,0),[(hip+.038,.13,.088),(hip+.073,.12,.085),(hip+.128,.114,.088),
              (sh-.104,.128,.093),(sh-.026,.138,.083),(sh+.016,.107,.07),(sh+.033,.065,.067)],'white',28)
    b.tube([(0,-.09,hip+.09),(0,-.095,sh-.102),(0,-.08,sh-.035)],.0075,'ivory',6)
    for i in range(3):
        z=hip+.121+i*.056
        b.ball((0,-.1,z),.0075,'gold',8,4)
    for s in (-1,1):
        b.curve([(s*.008,-.078,sh+.005),(s*.04,-.069,sh+.047),(s*.079,-.035,sh+.051),(s*.068,.026,sh+.055)],
                [.006,.016,.012,.006],'white',8,3)
        b.add([(s*.008,-.098,sh-.04),(s*.067,-.087,sh-.013),(s*.042,-.083,sh+.047),(s*.012,-.089,sh+.01)],
              [(0,1,2,3) if s==1 else (3,2,1,0)],'white')
    finish('Belt • cotton shirt and collar','Spine')

    # Captive waist seam underneath coat; it stays with the pelvis during twists.
    b.lathe((0,.005,hip),[(-.057,.009,.007),(-.049,.039,.02),(-.033,.081,.045),
            (.006,.132,.069),(.038,.126,.084),(.057,.12,.081)],'332C40',24)
    # Front rise, with a curved fly shield behind the waistband.
    if not girl:
        with b.at((0,-.082,hip)):
            b.curve([(-.009,-.008,.042),(-.009,-.006,.015),(-.008,.006,-.02),(.001,.025,-.041)],
                    [.0023,.0024,.002,.001],'midnight',5,3)
    b.lathe((0,0,hip),[(.036,.14,.103),(.042,.139,.104),(.074,.126,.096),(.094,.124,.096),(.098,.12,.093)],'cocoa',28)
    buckle(b,(0,-.105,hip+.066),(.061,.046))
    for s in (-1,1):
        b.bevel((s*.063,-.089,hip+.068),(.016,.014,.051),.004,'leather',1)
        b.ball((s*.043,-.099,hip+.067),.0039,'gold',6,4)
        if girl:
            with b.at((0,-.09,hip)):
                b.add([(s*.003,-.005,.039),(s*.065,.004,.046),(s*.081,.005,-.007),
                        (s*.041,-.002,-.033),(s*.003,-.006,-.009)],[(0,1,2,3,4)],tone)
                b.tube([(s*.081,.004,-.007),(s*.041,-.004,-.033),(s*.003,-.007,-.009)],.002,'gold',4)
                b.star((s*.035,-.008,-.001),.01,'gold')
    finish('Belt • leather belt and waistcoat','Hips')

    # The fitted jacket overlaps its two tails, with a decorative piping seam.
    for s in (-1,1):
        profile=[(sh+.014,.131,.082,.62),(sh-.028,.156,.092,.45),(sh-.097,.152,.105,.31),
                 (hip+.124,.141,.106,.31),(hip+.087,.144,.109,.34),(hip+.059,.148,.112,.38),
                 (hip+.026,.16,.119,.395),(hip+.008,.168,.124,.417)]
        top=[]
        for z,w,d,opening in profile:
            row=[]
            for j in range(23):
                a=s*(opening+(pi-opening)*j/22)
                row.append((w*sin(a),-d*cos(a),z))
            top.append(row)
        b.grid(top[::-s],tone,closed=False,cap=False)
        b.tube([row[0] for row in top],.0045,'gold',6)
        b.tube([(v[0]+.008*s,v[1]+.0016,v[2]) for v in [row[0] for row in top]],.0016,'piping',4)
        for i in range(3):
            z=hip+.081+.06*i
            with b.at((s*(.078+i*.002),-.095,z),(0,0,s*.39)):
                if girl:
                    b.ball((0,-.003,0),(.011,.005,.011),'gold',10,5)
                    b.ring((0,-.006,0),.0085,.0013,'lightgold',True,10,4)
                else:
                    b.star((0,-.005,0),.019,'gold',5,phase=pi/2)
                    b.star((0,-.008,0),.009,'lightgold',5,phase=pi/2)

        # A generous vent over each thigh leaves room for a high step.
        def tail(a,t):
            pleat=1+t*(.045*sin(7*abs(a)+.71*t)+.018*sin(13*abs(a)-.4*t))
            flare=(.163+.061*t+(.073 if girl else .035)*t*t)*pleat
            rise=.024*math.exp(-((abs(a)-.48)/.45)**2)
            return (sin(a)*flare,-cos(a)*flare*.797+.031*t*t,
                    hip+.019-t*((.266 if girl else .164)+.023*sin(a*2)**2+.058*(1-cos(a))*.5-rise))
        rows=[[tail(s*(.417+(pi-.417-.049)*j/32),t/13) for j in range(33)] for t in range(14)]
        b.grid(rows[::-s],tone,closed=False,cap=False)
        hem(b,rows,accent)
        stitch(b,tail,s*.505,s*1.413,'gold',.798,.068,.148,.018)
        stitch(b,tail,s*1.98,s*3.011,'gold',.794,.069,.166,.02)
        # Rising constellations frame the coat vents.
        for a,c in [(.76,.55),(2.63,2.906)]:
            pts=[]
            for j in range(5):
                u=s*(a+(c-a)*j/4+.082*sin(3.9*j))
                p=V(tail(u,.791-.092*j))+V((sin(u),-cos(u),0))*.003
                pts.append(p)
                with b.at(p,(0,0,u)):
                    if j==0:badge(b,(0,-.001,0),.033,'sky' if not girl else 'silk')
                    else:b.star((0,0,0),.011 if j%2 else .005,'lightgold')
            b.tube(pts,.0011,'piping',4)
        for j in range(7):
            u=s*(1.11+.184*j)
            with b.at(tail(u,.61+.185*sin(2.3*j)),(0,0,u)):
                b.star((0,-.002,0),.006 if j%3 else .009,'piping')
    finish('Goldwork • split academy jacket','Hips')
    # Folded hood and two hand-draped front wraps.
    b.ball((0,.099,sh-.017),(.155,.081,.081),mantle,22,10)
    for s in (-1,1):
        b.curve([(0,.136,sh-.051),(s*.118,.113,sh-.029),(s*.137,.026,sh+.016),
                  (s*.096,-.065,sh+.023),(s*.056,-.113,sh-.016),(s*.006,-.137,sh-.031)],
                  [.016,.038,.042,.037,.027,.018],mantle,12,4)
        b.curve([(s*.128,.016,sh+.026),(s*.105,-.066,sh+.033),
                  (s*.061,-.116,sh-.004),(0,-.15,sh-.026)],
                  [.006,.012,.011,.007],'choir' if girl else 'F9951A',8,4)
        b.curve([(s*.175,.053,sh+.008),(s*.145,-.055,sh+.003),(s*.108,-.095,sh-.011),
                 (s*.071,-.137,sh-.024),(s*.022,-.147,sh-.043)],
                 [.001,.003,.002,.002,.001],'piping',5,4)
    if girl:
        # Circular cape over the sleeves; the hem slopes towards the spine.
        def cloak(a,t):
            w=(.164+.129*t+.018*t*t-.05*sin(a)**2*t*t+(.044*(1-t)+.052*sin(pi*t))*sin(a)**2)*(1+.028*t*sin(11*a))
            return (w*sin(a),-.74*w*cos(a)+.017*t,
                    sh+.008+.018*((1-t)*sin(a))**2-(.101+.02*sin(a)**2+.168*((1-cos(a))*.5)**4)*t-.016*sin(a*3)**2*t)
        rows=[]
        for i in range(13):
            opening=.312+.308*i/12
            rows.append([cloak(opening+(TAU-2*opening)*j/72,i/12) for j in range(73)])
        # Cover the entire shoulder socket. The yoke rolls under the cowl,
        # retaining an unbroken seam when either arm is raised above the head.
        yoke=[]
        for scale,height in [(.51,-.009),(.68,.007),(.83,.013),(.94,.009)]:
            yoke.append([(x*scale,y*scale,z+height) for x,y,z in rows[0]])
        b.grid((yoke+rows)[::-1],'violet',closed=False,cap=False)
        for k in (0,-1):
            b.tube([row[k] for row in yoke]+[rows[0][k]],.0039,'gold',5)
        hem(b,rows,accent)
        stitch(b,cloak,.626,TAU-.626,'gold',.739,.072,.157,.021)
        for j in range(23):
            a=.626+j*(TAU-1.252)/22
            with b.at(cloak(a,.43+.131*cos(2.33*j)),(0,0,a)):
                b.star((0,-.002,0),.006+.003*sin(j*2),'piping')
        with b.at(cloak(pi,.72),(0,0,pi)):
            badge(b,(0,-.004,0),.044,'sky')
        # Outer fold wraps from hood to the back of the shoulders.
        b.curve([(-.141,.065,sh-.008),(-.115,.144,sh-.037),(0,.181,sh-.097),(.115,.144,sh-.037),(.141,.065,sh-.008)],
                [.014,.018,.013,.018,.014],'plum',10,5)
        b.curve([(-.137,.073,sh-.019),(-.115,.161,sh-.034),(0,.193,sh-.095),(.115,.161,sh-.034),(.137,.073,sh-.019)],.002,'gold',5,5)
        finish('Constellation cape • embroidered hood','Spine')
    else:
        # Streamer catches the breeze beyond the schoolbag. Woven tassels at the end.
        for i in (0,1):
            rows=[]
            for j in range(21):
                t=j/20
                x=-.081-(.31+.077*i)*t
                y=.061+.24*sin(1.58*t)+.018*i
                z=sh-(.155+.097*i)*t+.062*sin(7.8*t+i*.52)
                rows.append([(x+.014*sin(t*6.01)*u,y+.009*cos(u*1.5+t*5)+.017*u*sin(t*6),z+.019*u) for u in range(-2,3)])
            b.grid(rows,'orange' if i else 'F89418',closed=False,cap=False)
            for j in (0,-1):b.tube([r[j] for r in rows],.0021,'sun',5)
            for t in range(9):
                p=V(rows[-1][t//2]).lerp(V(rows[-1][min(4,t//2+1)]),.5*(t%2))
                b.tube([p,p+V((-.019-.006*cos(t),.004,-.016))],.0029,'sun',5)
            b.tube(rows[-2],.002,'gold',4)
            p=V(rows[-4][2])
            axis=(V(rows[-3][2])-p).normalized()
            across=(V(rows[-4][3])-p).normalized()
            for direction in [axis,across]:
                b.tube([p-.022*direction,p,p+.022*direction],[.0005,.005,.0005],'piping',5)
        # Short knotted tail in front.
        b.curve([(0,-.13,sh-.029),(-.023,-.125,sh-.083),(-.062,-.119,sh-.117),(-.081,-.109,sh-.162)],
                [.024,.021,.017,.012],'orange',10,4)
        for j in range(-3,4):
            p=V((-.081+j*.0034,-.109-.005*cos(j*.5),sh-.16-j*.001))
            b.tube([p,p+V((-.006,.001,-.009)),p+V((-.013,.003,-.014+.005*sin(j)))],
                    [.002,.0017,.001],'sun',4)
        b.star((-.063,-.136,sh-.118),.012,'lightgold')
        finish('Gale • tangerine scarf','Spine')
    badge(b,(0,-.169,sh-.027),.061)
    for s in (-1,1):
        b.curve([(s*.014,-.161,sh-.045),(s*.043,-.142,sh-.065),(s*.066,-.131,sh-.057),(s*.074,-.11,sh-.029)],.0022,'gold',5,3)
        b.ball((s*.042,-.145,sh-.066),.005,'lightgold',7,4)
    finish('North star brooch','Spine')


def travel_kit(b,finish,girl,hip,shoulder):
    sh=shoulder
    if not girl:
        b.bevel((0,.15,sh-.162),(.261,.129,.266),.033,'leather',3)
        b.bevel((0,.207,sh-.125),(.268,.049,.137),.022,'honey',3)
        b.curve([(-.064,.187,sh-.055),(-.048,.184,sh+.016),(.048,.184,sh+.016),(.064,.187,sh-.055)],.012,'cocoa',8,4)
        with b.at((0,.234,sh-.122),(0,0,pi)):
            badge(b,(0,0,0),.051)
            b.curve([(-.128,0,.014),(-.116,0,-.046),(0,0,-.068),(.116,0,-.046),(.128,0,.014)],.003,'piping',6,4)
            b.curve([(-.114,0,.029),(-.107,0,-.039),(0,0,-.059),(.107,0,-.039),(.114,0,.029)],.0015,'brass',4,4)
            b.bevel((0,.009,-.103),(.041,.021,.078),.008,'honey',2)
            buckle(b,(0,-.003,-.109),(.053,.029))
            for x in [-.105,.105]:
                b.ball((x,-.004,.035),.005,'gold',6,4)
                b.bevel((x,.017,-.11),(.021,.018,.096),.005,'cocoa',1)
                for z in (-.085,-.139):b.ball((x,.005,z),.0048,'gold',6,4)
                b.star((x*.71,-.003,-.024),.009,'gold')
        for s in [-1,1]:
            b.curve([(s*.112,.14,sh-.125),(s*.118,.072,sh),(s*.119,-.01,sh+.003),
                     (s*.114,-.081,sh-.075),(s*.132,-.067,hip+.089),(s*.129,.072,hip+.081)],
                    [.016,.016,.016,.019,.016,.013],'leather',10,4)
            with b.at((s*.118,-.099,sh-.108),(.05,s*.096,s*.28)):
                buckle(b,(0,0,0),(.043,.043),'gold','honey')
                b.ball((0,0,-.037),.005,'gold',6,4)
        with b.at((.151,.156,hip+.12),(0,.107,0)):
            b.lathe((0,0,0),[(0,.036),(.262,.036),(.265,.03),(.261,.024),(.246,.023)],'ivory',20,cap=False)
            for z in (.049,.166):b.ring((0,0,z),.037,.009,'leather',n=18,sides=5)
            b.ring((0,0,.246),.036,.002,'gold',n=18,sides=4)
            b.ring((0,0,.255),.019,.005,'white',n=18,sides=4)
            b.lathe((0,0,0),[(.218,.016),(.257,.016)],'brass',18)
            with b.at((0,.036,.107),(0,0,pi)):
                b.star((0,0,0),.021,'brass')
                b.ring((0,0,0),.017,.0016,'brass',True,12,4)
        finish('Field kit','Spine')
    else:
        b.curve([(-.144,.038,sh-.008),(-.083,-.088,sh-.096),(-.031,-.114,sh-.201),(.122,-.109,hip+.039),(.16,-.099,hip+.016)],.014,'leather',10,5)
        b.curve([(-.136,.057,sh-.041),(-.117,.105,sh-.125),(-.078,.116,sh-.235),(.111,.111,hip+.05),(.163,.024,hip+.024),(.193,-.046,hip+.009)],.013,'leather',9,5)
        with b.at((-.011,-.131,sh-.227),(0,-.71,0)):
            buckle(b,(0,0,0),(.044,.034),'gold','honey')
        finish('Field kit','Spine')
        with b.at((.169,-.083,hip-.047),(.012,-.076,.352)):
            b.bevel((0,0,0),(.126,.104,.143),.022,'leather',3)
            b.bevel((0,-.054,.019),(.129,.029,.089),.012,'honey',3)
            b.curve([(-.056,-.069,.042),(-.055,-.069,-.007),(0,-.069,-.019),(.055,-.069,-.007),(.056,-.069,.042)],.002,'piping',5,3)
            # Gold crescent and a tiny star trail along the flap.
            b.curve([(-.02,-.07,.037),(-.022,-.07,.013),(-.003,-.07,.003),(.019,-.07,.011),(.023,-.07,.021)],
                    [.001,.007,.008,.006,.001],'gold',7,3)
            b.star((.007,-.071,.034),.012)
            b.star((.029,-.071,.04),.005,'lightgold')
            b.bevel((0,-.063,-.034),(.021,.017,.057),.004,'leather',1)
            buckle(b,(0,-.071,-.024),(.031,.022))
            for x in (-.048,.048):
                for z in (-.006,.044):b.ball((x,-.07,z),.004,'gold',6,4)
        b.tube([(-.173,-.075,hip-.067),(-.136,-.093,hip+.107)],.025,'brass',18)
        for t in (0,.17,.74,1):
            a=V((-.173,-.075,hip-.067)).lerp(V((-.136,-.093,hip+.107)),t)
            b.tube([a,a+V((.003,-.001,.015))],.032,'gold',18)
        b.ball((-.131,-.094,hip+.122),(.021,.021,.007),'glass',12,5)
        finish('Field kit • satchel','Hips')


def sleeves(b,finish,girl,s,end,sh,el,wr):
    shade='white' if girl else 'blue'
    cuff='plum' if girl else 'navy'
    def tube(profile,color,n=22,fold=0):
        rows=[]
        for t,r in profile:
            if t<=1:p=V(sh).lerp(V(el),t)
            else:p=V(el).lerp(V(wr),t-1)
            axis=(V(el)-V(sh)).lerp(V(wr)-V(el),max(0,min(1,3*t-2.5))).normalized()
            x=axis.cross(V((0,-1,0))).normalized()
            y=axis.cross(x)
            rows.append([p+(x*cos(u)+y*sin(u))*r*(1+fold*(cos(6*u+2*t)+.4*sin(3*u-t))) for u in [i*TAU/n for i in range(n)]])
        b.grid(rows,color)
    # Continuous sleeve, including rounded shoulder cap and ease around the elbow.
    tube([(-.32,.013),(-.276,.035),(-.188,.047),(-.078,.056),(.012,.058),(.15,.055 if girl else .059),
          (.34,.052 if girl else .055),(.59,.051),(.7,.053),(.79,.05),(.86,.052),(.94,.047),(1,.048),
          (1.076,.046),(1.16,.05),(1.235,.052),(1.36,.049),(1.48,.05),(1.56,.055),(1.62,.052),
          (1.669,.049),(1.713,.038),(1.77,.03)],shade,24,.053 if girl else .033)
    def emblem(a,d,t,az):
        up=(V(a)-V(d)).normalized()
        backward=V((-s*sin(az),cos(az),0))
        right=backward.cross(up).normalized()
        return b.at(V(a).lerp(V(d),t),Matrix((right,up.cross(right),up)).transposed().to_euler())
    if not girl:
        with emblem(sh,el,.418,.914):
            b.bevel((0,-.052,0),(.056,.016,.059),.007,'navy',2)
            b.ring((0,-.061,0),.022,.002,'gold',True,16,4)
            b.star((0,-.062,0),.021,'lightgold')
            b.ball((0,-.067,0),.006,'aqua',8,4)
    finish('Sleeve'+end,'Arm'+end)
    rad=.044 if girl else .052
    tube([(1.68,rad-.005),(1.705,rad+.003),(1.75,rad+.002),(1.82,rad),(1.94,rad),(1.97,rad-.004)],cuff)
    for a,d in [(1.703,1.743),(1.919,1.956)]:
        r=rad+(.004 if a<1.8 else .001)
        tube([(a,r),(d,r)],'gold',22)
    tube([(1.933,.033),(1.973,.036),(2.012,.036),(2.029,.031)],'ivory',18)
    for t in (.785,.873):
        p=V(el).lerp(V(wr),t)
        b.ball(p+V((s*.46,-.87,.17))*rad,.007,'gold',8,5)
    with emblem(el,wr,.834,1.46):
        b.star((0,-rad-.002,0),.014,'gold')
        b.ball((0,-rad-.005,0),.004,'sky',6,4)
    finish('Cuff'+end,'Elbow'+end)
    # Palms have a thumb pad and four fingers in a relaxed, slightly curved fan.
    w=V(wr)
    with b.at(w,(-.173,-s*.307,s*.314)):
        b.ball((0,0,-.006),(.025,.029,.03),'skin',12)
        b.ball((0,0,-.036),(.022,.036,.041),'skin',14)
        for i in range(4):
            y=(i-1.5)*.016
            z=-.057+.004*abs(i-1)
            length=[.049,.057,.052,.04][i]
            endpt=(-.009*s,y*1.34,z-length)
            b.curve([(0,y*.84,z+.009),(.002*s,y*1.12,z-.017),(-.001*s,y*1.28,z-length*.77),endpt],
                    [.0095,.0088,.0075,.0063],'skin',7,2)
            b.ball(endpt,.0063,'skin',7,4)
        b.ball((-.013*s,-.018,-.03),(.013,.016,.022),'skin',10,5)
        b.curve([(-.011*s,-.011,-.02),(-.018*s,-.032,-.038),(-.022*s,-.045,-.054),(-.024*s,-.046,-.063)],
                [.014,.012,.011,.008],'skin',8,2)
        b.ball((-.024*s,-.046,-.063),.008,'skin',7,4)
    finish('Palm and fingers'+end,'Hand'+end)


def trousers(b,finish,girl,s,end,x,hip,knee):
    shade='leather' if girl else 'navy'
    leg='pants' if girl else 'skin'
    # Single uninterrupted surface across the bend. Knee rings are symmetric
    # around the joint, so both opposed sides can receive a smooth weight ramp.
    if girl:
        legline=[(.225,.046,.047,0,-.015),(.26,.054,.056,0,-.016),(.279,.066,.067,0,-.017),
            (.29,.063,.063,0,-.017),(.296,.059,.062,0,-.017),(.306,.066,.065,0,-.018),
            (.322,.059,.062,0,-.018),(.338,.058,.062,0,-.019)]
    else:
        legline=[(.155,.04,.04,0,-.014),(.201,.049,.049,0,-.015),(.253,.055,.056,0,-.016),
            (.27,.053,.058,0,-.018)]
    legline.extend([(knee-.029,.055,.061,0,-.02),(knee-.013,.057,.063,0,-.021),
        (knee,.058,.065,0,-.021),(knee+.016,.059,.065,0,-.02),(knee+.037,.058,.064,0,-.018),
        (knee+.062,.059,.064,0,-.016),(knee+.085,.061,.067,0,-.014),
        (hip-.091,.066,.076,-.003*s,-.006),(hip-.039,.071,.081,-.009*s,0),
        (hip,.073,.083,-.01*s,0),(hip+.043,.069,.076,-.015*s,.004)])
    b.lathe((x,0,0),legline,leg,24)
    if not girl:
        b.lathe((x,0,0),[(knee+.067,.075,.085,0,-.014),(knee+.112,.073,.084,0,-.013),
            (knee+.151,.071,.084,-.004*s,-.011),(hip-.044,.079,.092,-.013*s,-.005),
            (hip+.036,.077,.085,-.018*s,0),(hip+.05,.068,.074,-.019*s,0)],'pants',22)
        b.lathe((x,-.014,0),[(knee+.061,.074,.084),(knee+.068,.079,.089),(knee+.094,.078,.089),(knee+.099,.073,.085)],'midnight',22)
        b.ball((x+.063*s,-.065,knee+.079),.007,'gold',8,4)
        b.lathe((x,-.012,0),[(.156,.053),(.2,.057),(.241,.059),(.246,.063),(.259,.064),(.263,.059)],'white',20)
        for i in range(16):
            a=TAU*i/16
            b.tube([(x+r*sin(a),-.012+r*cos(a),z) for z,r in [(.184,.055),(.241,.059),(.259,.064)]],.0014,'ivory',4)
    finish('Leg'+end,'Thigh'+end)
    h=.258 if girl else .182
    b.lathe((x,0,0),[(.044,.047,.05),(.059,.055,.06),(.081,.058,.063),(.099,.061,.064,0,-.005),
            (.118,.06,.062,0,-.006),(.145,.059,.062,0,-.007),(h-.024,.063,.072,0,-.011),
            (h-.004,.067,.074,0,-.012),(h,.063,.07,0,-.012)],shade,22)
    b.lathe((x,-.012,0),[(h-.031,.063,.069),(h-.027,.07,.078),(h+.002,.071,.078),(h+.005,.067,.073)],'leather',22)
    for j,z in enumerate((h-.029,.115)):
        radius=.072 if j==0 else .066
        b.lathe((x,-.012,z),[(-.014,radius,.079),(-.012,radius+.002,.081),(.011,radius+.002,.08),(.014,radius,.079)],'honey',22)
        b.lathe((x,-.012,z),[(.006,radius+.003,.081),(.009,radius+.003,.081)],'brass',22,cap=False)
        with b.at((x+.048*s,-.077,z),(0,.086*s,.72*s)):
            if j==0:
                b.bevel((0,-.004,0),(.037,.013,.034),.005,'leather',1)
                badge(b,(0,-.013,0),.022)
            else:buckle(b,(0,-.005,0),(.035,.031))
    if girl:
        for z in (.153,.209):
            b.lathe((x,-.008,z),[(0,.064,.071),(.003,.064,.071)],'brass',20,cap=False)
    finish('Boot shaft'+end,'Shin'+end)
    # Rounded toe, contrasting leather cap, welt and a reinforced heel.
    b.lathe((x,-.042,0),[(.006,.067,.117),(.012,.071,.123),(.025,.072,.125),(.033,.073,.125),(.041,.069,.121)],'darksole',28)
    for i in range(6):
        b.bevel((x,-.134+i*.035,.008),(.078+.036*sin(pi*i/5),.024,.013),.004,'darksole',1)
    b.lathe((x,-.042,0),[(.028,.073,.126),(.038,.074,.126),(.042,.069,.123)],'honey',28)
    b.lathe((x,0,0),[(.036,.067,.118,0,-.042),(.056,.07,.122,0,-.042),(.078,.066,.117,0,-.041),
                 (.089,.061,.103,0,-.037),(.103,.056,.08,0,-.024),(.119,.052,.062,0,-.009)],shade,26)
    rows=[]
    for z,w,d,cy,ang in [(.04,.071,.123,-.043,1.41),(.056,.072,.123,-.043,1.365),
            (.078,.068,.118,-.042,1.02),(.09,.063,.104,-.038,.71),(.097,.054,.092,-.031,.34)]:
        rows.append([(x+w*sin(a),cy-d*cos(a),z) for a in [(i/8-1)*ang for i in range(17)]])
    b.grid(rows,'cocoa',closed=False,cap=False)
    b.tube([r[0] for r in rows[:-1]]+rows[-1]+[r[-1] for r in rows[-2::-1]],.0019,'brass',5)
    for q in (-1,1):
        b.curve([(x+q*.036,-.106,.087),(x+q*.027,-.096,.095),(x+q*.026,-.077,.104)],.0031,'leather',6,2)
        b.curve([(x+q*.061,.007,.043),(x+q*.047,.05,.06),(x,.07,.073)],.003,'leather',5,3)
    for j in range(3):
        z=.097+j*.006
        y=-.115+j*.009
        for s0 in (-1,1):
            b.tube([(x+s0*.027,y,z),(x-s0*.022,y+.01,z+.009)],.0028,'gold',6)
            b.ball((x+s0*.028,y,z),.0042,'brass',6,4)
    finish('Walking shoe'+end,'Foot'+end)
