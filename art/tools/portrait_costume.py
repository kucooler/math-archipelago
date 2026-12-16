"""Tailored uniform panels, stellar embroidery and travel gear."""
from atelier import *
from portrait import interpolate
from math import hypot

def buckle(b,p,size,trim='gold',leather='leather'):
    x,y,z=p
    w,h=size
    b.bevel((x,y,z),(w,.012,h),.004,trim,1)
    b.box((x,y-.006,z),(w-.012,.005,h-.012),leather)
    b.box((x+w*.21,y-.009,z),(.47*w,.004,.004),trim)

def tailoring(b,finish,girl,hip,shoulder,z0):
    sh=shoulder
    tone='plum' if girl else 'blue'
    mantle='violet' if girl else 'orange'
    b.tube([(0,0,sh-.1),(0,0,z0-.139)],[.059,.054],'skin',16)
    # Cotton shirt, front placket, two-fold collar and leather belt.
    b.lathe((0,0,0),[(hip+.036,.135,.09),(hip+.073,.119,.085),(hip+.128,.114,.088),
              (sh-.104,.128,.093),(sh-.026,.138,.083),(sh+.016,.107,.07),(sh+.033,.065,.067)],'white',26)
    b.tube([(0,-.09,hip+.09),(0,-.095,sh-.102),(0,-.08,sh-.035)],.0075,'ivory',6)
    for i in range(3):
        z=hip+.121+i*.056
        b.ball((0,-.1,z),.0075,'gold',8,4)
    b.lathe((0,0,0),[(hip+.038,.14,.103),(hip+.074,.126,.096),(hip+.097,.124,.096)],'cocoa',28)
    buckle(b,(0,-.103,hip+.066),(.061,.046))
    for s in (-1,1):
        b.bevel((s*.069,-.085,hip+.069),(.016,.014,.051),.005,'leather',1)
        b.curve([(s*.008,-.078,sh+.005),(s*.04,-.069,sh+.047),(s*.079,-.035,sh+.051),(s*.068,.026,sh+.055)],
                [.006,.016,.012,.006],'white',8,3)
        b.add([(s*.008,-.098,sh-.04),(s*.067,-.087,sh-.013),(s*.042,-.083,sh+.047),(s*.012,-.089,sh+.01)],
              [(0,1,2,3) if s==1 else (3,2,1,0)],'white')
    finish('Belt • cotton shirt and collar','Spine')

    def embroidery(surface,a0,a1,spacing=.08,base=.86,amplitude=.07,r=.014):
        def point(a,t,h=.0018):
            p=V(surface(a,t))
            return p+V((sin(a),-cos(a),0))*h
        count=max(2,round(abs(a1-a0)/spacing))
        points=[]
        for j in range(count+1):
            a=a0+(a1-a0)*j/count
            t=base+amplitude*sin(2.39*j+.7)
            p=point(a,t)
            points.append(p)
            with b.at(p,(0,0,a)):
                b.star((0,0,0),r*[.43,.68,.52,1,.49,.33][j%6],'piping')
        b.tube(points,.0014,'gold',4)

    # An open jacket wraps around the waist and flares into split coat tails.
    for s in (-1,1):
        profile=[(sh+.014,.131,.082,.62),(sh-.028,.156,.092,.45),(sh-.097,.152,.105,.31),
                 (hip+.124,.141,.106,.31),(hip+.059,.148,.112,.38),(hip+.008,.166,.119,.438)]
        top=[]
        for z,w,d,opening in profile:
            row=[]
            for j in range(17):
                a=s*(opening+(pi-opening)*j/16)
                row.append((w*sin(a),-d*cos(a),z))
            top.append(row)
        b.grid(top[::-s],tone,closed=False,cap=False)
        b.curve([row[0] for row in top],.0039,'gold',6,2)
        for i in range(3):
            z=hip+.09+.06*i
            with b.at((s*(.074+i*.003),-.091,z),(0,0,s*.39)):
                if girl:b.ball((0,-.003,0),(.011,.005,.011),'gold',9,4)
                else:b.star((0,-.006,0),.016,'gold',5,phase=pi/2)
        # Individual coat half with radial folds. The reverse shows an indigo lining.
        def tail(a,t):
            flare=(.161+.04*t+(.099 if girl else .056)*t*t)*(1+.067*t*sin(7*a))
            return (sin(a)*flare,-cos(a)*flare*.756+.036*t*t,
                    hip+.018-t*((.286 if girl else .162)+.038*sin(a*2)**2+.05*(1-cos(a))*.5))
        start=.398
        rows=[[tail(s*(start+(pi-start-.054)*j/23),t/9) for j in range(24)] for t in range(10)]
        b.grid(rows[::-s],tone,closed=False,cap=False)
        b.tube(rows[-1],.0041,'gold',6)
        for k in (0,-1):b.tube([row[k] for row in rows],.0035,'gold',5)
        embroidery(tail,s*.513,s*1.274,.124,.817,.079,.019)
        embroidery(tail,s*2.1,s*3.036,.164,.865,.063,.021)
        with b.at(tail(s*.866,.804),(0,0,s*.866)):
            b.star((0,-.003,0),.035,'gold',phase=.17)
            b.star((0,-.003,0),.018,'lightgold',phase=.17+pi/4)
    finish('Goldwork • split academy jacket','Hips')
    # Folded hood and two hand-draped front wraps.
    b.ball((0,.099,sh-.017),(.155,.081,.081),mantle,18,8)
    for s in (-1,1):
        b.curve([(0,.136,sh-.051),(s*.118,.113,sh-.029),(s*.137,.026,sh+.016),
                  (s*.096,-.065,sh+.023),(s*.056,-.113,sh-.016),(s*.006,-.137,sh-.031)],
                  [.016,.038,.042,.037,.027,.018],mantle,10,3)
        b.curve([(s*.128,.016,sh+.026),(s*.105,-.066,sh+.033),
                  (s*.061,-.116,sh-.004),(0,-.15,sh-.026)],
                  [.006,.012,.011,.007],'choir' if girl else 'F9951A',7,3)
    if girl:
        # Circular half-cape over the sleeves, long enough to show constellations.
        def cloak(a,t):
            w=(.16+.129*t+.018*t*t+(.04*(1-t)+.047*sin(pi*t))*sin(a)**2)*(1+.032*t*sin(11*a))
            return (w*sin(a),-.72*w*cos(a)+.019*t,
                    sh+.008-(.144+.075*sin(a)**2+.126*(1-cos(a))*.5)*t-.023*sin(a*3)**2*t)
        rows=[[cloak(.312+(TAU-.624)*j/48,i/6) for j in range(49)] for i in range(7)]
        b.grid(rows[::-1],'violet',closed=False,cap=False)
        b.tube(rows[-1],.0044,'gold',6)
        for i in (0,-1):b.tube([row[i] for row in rows],.003,'gold',5)
        embroidery(cloak,.39,TAU-.39,.135,.788,.069,.022)
        with b.at(cloak(pi,.759),(0,0,pi)):
            b.star((0,-.003,0),.044,'gold')
            b.star((0,-.003,0),.019,'lightgold',phase=pi/4)
        # Outer fold wraps from hood to the back of the shoulders.
        b.curve([(-.141,.065,sh-.008),(-.115,.144,sh-.037),(0,.181,sh-.097),(.115,.144,sh-.037),(.141,.065,sh-.008)],
                [.014,.018,.013,.018,.014],'plum',9,4)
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
                [.024,.021,.017,.012],'orange',8,3)
        finish('Gale • tangerine scarf','Spine')
    b.star((0,-.17,sh-.027),.061,'gold')
    b.star((0,-.168,sh-.027),.04,'brass',phase=pi/4)
    b.ring((0,-.186,sh-.027),.016,.003,'lightgold',True,12,5)
    b.ball((0,-.186,sh-.027),.015,'aqua',10,5)
    finish('North star brooch','Spine')

def travel_kit(b,finish,girl,hip,shoulder):
    sh=shoulder
    if not girl:
        b.bevel((0,.15,sh-.162),(.261,.129,.266),.033,'leather',2)
        b.bevel((0,.207,sh-.125),(.268,.049,.137),.022,'honey',2)
        b.curve([(-.064,.187,sh-.055),(-.048,.184,sh+.016),(.048,.184,sh+.016),(.064,.187,sh-.055)],.012,'cocoa',7,3)
        with b.at((0,.234,sh-.122),(0,0,pi)):
            b.star((0,0,0),.05,'gold')
            b.star((0,-.001,0),.028,'lightgold',phase=pi/4)
            b.curve([(-.128,0,.014),(-.116,0,-.046),(0,0,-.068),(.116,0,-.046),(.128,0,.014)],.003,'piping',5,3)
            b.bevel((0,0,-.103),(.041,.012,.078),.004,'honey',1)
            buckle(b,(0,-.01,-.109),(.053,.029))
            for x in [-.105,.105]:
                b.ball((x,-.004,.035),.005,'gold',6,4)
                b.bevel((x,.012,-.11),(.021,.018,.096),.005,'cocoa',1)
        for s in [-1,1]:
            b.curve([(s*.112,.14,sh-.125),(s*.118,.072,sh),(s*.119,-.01,sh+.003),
                     (s*.114,-.081,sh-.075),(s*.132,-.067,hip+.089)],
                    [.016,.016,.016,.019,.016],'leather',9,3)
            with b.at((s*.118,-.099,sh-.108),(.05,s*.096,s*.28)):
                buckle(b,(0,0,0),(.043,.043),'gold','honey')
                b.ball((0,0,-.037),.005,'gold',6,4)
        with b.at((.151,.156,hip+.12),(0,.107,0)):
            b.lathe((0,0,0),[(0,.036),(.262,.036),(.265,.03),(.261,.024),(.246,.023)],'ivory',14)
            for z in (.049,.166):b.ring((0,0,z),.037,.009,'leather',n=14,sides=5)
            b.ring((0,0,.246),.036,.002,'gold',n=14,sides=4)
    else:
        b.curve([(-.144,.038,sh-.008),(-.083,-.088,sh-.096),(-.031,-.114,sh-.201),(.163,-.082,hip-.024)],.014,'leather',9,5)
        b.curve([(-.136,.057,sh-.041),(-.117,.105,sh-.125),(-.078,.116,sh-.235),(.169,.091,hip-.043)],.013,'leather',8,5)
        with b.at((.165,-.053,hip-.051),(.012,-.076,.352)):
            b.bevel((0,0,0),(.126,.123,.151),.022,'leather',2)
            b.bevel((0,-.061,.019),(.129,.029,.089),.012,'honey',2)
            # Gold crescent inlay.
            b.curve([(-.02,-.078,.037),(-.022,-.079,.013),(-.003,-.079,.003),(.019,-.079,.011),(.023,-.079,.021)],
                    [.001,.007,.008,.006,.001],'gold',7,3)
            b.star((.007,-.079,.034),.012)
            buckle(b,(0,-.081,-.024),(.031,.022))
            for x in (-.048,.048):
                for z in (-.006,.044):b.ball((x,-.077,z),.004,'gold',6,4)
        b.tube([(-.173,-.075,hip-.067),(-.136,-.093,hip+.107)],.025,'brass',14)
        for t in (0,.17,.74,1):
            a=V((-.173,-.075,hip-.067)).lerp(V((-.136,-.093,hip+.107)),t)
            b.tube([a,a+V((.003,-.001,.015))],.032,'gold',14)
    finish('Field kit','Spine')


def sleeves(b,finish,girl,s,end,sh,el,wr):
    shade='white' if girl else 'blue'
    cuff='plum' if girl else 'navy'
    def tube(a,d,profile,color,n=18,fold=.0):
        axis=(V(d)-V(a)).normalized()
        x=axis.cross(V((0,-1,0))).normalized()
        y=axis.cross(x)
        rows=[]
        for t,r in profile:
            p=V(a).lerp(V(d),t)
            rows.append([p+(x*cos(u)+y*sin(u))*r*(1+fold*(cos(6*u+2*t)+.4*sin(3*u-t))) for u in [i*TAU/n for i in range(n)]])
        b.grid(rows,color)
    tube(sh,el,[(-.22,.012),(-.146,.032),(-.038,.041 if girl else .053),(.15,.046 if girl else .057),(.34,.048 if girl else .054),(.72,.049),(.86,.052),(.93,.046),(.98,.048),(1.04,.04),(1.13,.028)],shade,18,.044)
    b.ball(el,.044,shade,12)
    if not girl:
        with b.at(V(sh).lerp(V(el),.42),(0,-s*.324,1.14*s)):
            b.bevel((0,-.046,0),(.051,.012,.054),.004,'navy',1)
            b.star((0,-.055,0),.023,'gold')
    finish('Sleeve'+end,'Arm'+end)
    tube(el,wr,[(-.088,.037),(.006,.046),(.111,.045),(.19,.049),(.39,.047),(.62,.049),(.694,.053),(.744,.047),(.799,.029)],
            shade,16,.075 if girl else .038)
    rad=.04 if girl else .052
    tube(el,wr,[(.68,rad),(.709,rad+.005),(.82,rad),(.92,rad),(.965,rad-.003)],cuff)
    for a,d in [(.694,.737),(.93,.953)]:
        r=rad+(.006 if a<.8 else .001)
        tube(el,wr,[(a,r),(d,r)],'gold',14)
    tube(el,wr,[(.933,.033),(.988,.034),(1.014,.031)],'ivory',14)
    for t in (.765,.878):
        p=V(el).lerp(V(wr),t)
        b.ball(p+V((s*.46,-.87,.17))*rad,.007,'gold',7,5)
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
    b.lathe((x,0,0),[(knee-.01,.049,.061,0,-.02),(knee+.021,.058,.064,0,-.019),
            (knee+.085,.058,.064,0,-.014),(hip-.091,.065,.075,-.003*s,-.006),(hip,.073,.083,-.01*s,0),
            (hip+.043,.069,.076,-.015*s,.004)],leg,18)
    b.ball((x,-.021,knee),(.055,.062,.05),leg,12)
    if not girl:
        b.lathe((x,0,0),[(knee+.067,.075,.085,0,-.014),(knee+.112,.073,.084,0,-.013),
            (knee+.151,.071,.084,-.004*s,-.011),(hip-.044,.079,.092,-.012*s,-.005),
            (hip+.036,.072,.085,-.014*s,0),(hip+.05,.063,.074,-.018*s,0)],'pants',18)
        b.lathe((x,-.014,0),[(knee+.061,.074,.084),(knee+.068,.079,.089),(knee+.094,.078,.089),(knee+.099,.073,.085)],'midnight',18)
        b.ball((x+.063*s,-.065,knee+.079),.007,'gold',8,4)
    finish('Leg'+end,'Thigh'+end)
    # A little slack wrinkles at the knee and gathers above tall riding boots.
    if girl:
        b.lathe((x,-.017,0),[(.225,.046),(.26,.054),(.279,.066),(.29,.063),(.296,.059),(.306,.066),
                 (.329,.057),(.346,.056),(.371,.063),(.377,.052)],'pants',18)
    else:
        b.lathe((x,-.016,0),[(.155,.04),(.201,.049),(.253,.055),(.296,.052),(knee,.055)],'skin',16)
        b.lathe((x,-.012,0),[(.156,.053),(.2,.057),(.241,.059),(.246,.063),(.259,.064),(.263,.059)],'white',16)
        for i in range(16):
            a=TAU*i/16
            b.tube([(x+r*sin(a),-.012+r*cos(a),z) for z,r in [(.184,.055),(.241,.059),(.259,.064)]],.0014,'ivory',4)
    h=.258 if girl else .182
    b.lathe((x,0,0),[(.056,.052,.056),(.099,.061,.064,0,-.005),(.118,.06,.062,0,-.006),
            (.145,.059,.062,0,-.007),(h-.024,.063,.072,0,-.011),(h-.004,.067,.074,0,-.012),(h,.063,.07,0,-.012)],shade,18)
    b.lathe((x,-.012,0),[(h-.031,.063,.069),(h-.027,.07,.078),(h+.002,.071,.078),(h+.005,.067,.073)],'leather',18)
    for j,z in enumerate((h-.029,.115)):
        radius=.072 if j==0 else .066
        b.lathe((x,-.012,z),[(-.014,radius,.079),(-.012,radius+.002,.081),(.011,radius+.002,.08),(.014,radius,.079)],'honey',16)
        with b.at((x+.044*s,-.077,z),(0,.086*s,.72*s)):
            buckle(b,(0,-.004,0),(.039,.036))
            if j==0:b.star((0,-.015,0),.024,'piping')
    if girl:
        for z in (.153,.224):
            b.lathe((x,-.008,z),[(0,.063,.069),(.003,.063,.069)],'brass',16)
    finish('Boot shaft'+end,'Shin'+end)
    # Offset profiles allow a slightly upturned toe and a narrow heel.
    b.lathe((x,-.042,0),[(.006,.067,.117),(.012,.071,.123),(.025,.072,.125),(.033,.073,.125),(.041,.069,.121)],'darksole',22)
    for i in range(6):
        b.bevel((x,-.134+i*.035,.008),(.078+.036*sin(pi*i/5),.024,.013),.004,'darksole',1)
    b.lathe((x,-.042,0),[(.028,.073,.126),(.038,.074,.126),(.042,.069,.123)],'honey',22)
    b.lathe((x,0,0),[(.036,.067,.118,0,-.042),(.056,.07,.122,0,-.042),(.078,.066,.117,0,-.041),
                 (.089,.061,.103,0,-.037),(.103,.056,.08,0,-.024),(.119,.052,.062,0,-.009)],shade,20)
    for q in (-1,1):
        b.curve([(x+q*.066,-.073,.042),(x+q*.06,-.097,.073),(x+q*.037,-.108,.087),(x,-.111,.091)],.0024,'honey',5,2)
        b.curve([(x+q*.036,-.106,.087),(x+q*.027,-.096,.095),(x+q*.026,-.077,.104)],.0031,'leather',6,2)
    for j in range(3):
        z=.097+j*.006
        y=-.115+j*.009
        for s0 in (-1,1):
            b.tube([(x+s0*.027,y,z),(x-s0*.022,y+.01,z+.009)],.0028,'gold',6)
            b.ball((x+s0*.028,y,z),.0042,'brass',6,4)
    finish('Walking shoe'+end,'Foot'+end)
