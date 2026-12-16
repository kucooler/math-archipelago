"""Editable sky campus. +Y points through the gates, Z is height."""
from atelier import *
import random
from math import atan2, hypot
rng=random.Random(87)
def circle(count):
    for i in range(count): yield i,i*TAU/count

def cylinder(x,y,z,r,h,c,n=24,top=None):
    b.lathe((x,y,z),[(0,r),(h,r if top is None else top)],c,n)
def arch(x,y,z,w,h,edge='gold',fill='glass',th=.067,detail=True):
    r=w/2
    pts=[(x-r,y,z)]+[(x-r*cos(t*pi/14),y,z+h-r+r*sin(t*pi/14)) for t in range(15)]+[(x+r,y,z)]
    if fill:
        b.add(pts,[tuple(reversed(range(len(pts))))],fill)
        if detail:
            b.tube([(x,y-.018,z),(x,y-.018,z+h)],th*.44,edge,6)
            for dz in (h-r,.4*h):
                b.tube([(x-r,y-.018,z+dz),(x+r,y-.018,z+dz)],th*.48,edge,6)
            b.star((x,y-.046,z+h-r),r*.6,'lightgold')
        b.box((x,y,z),(w+.18,.21,.105),'white')
    b.tube(pts,th,edge,9)

def dial(x,y,z,r):
    with b.at((x,y,z),scale=r):
        b.tube([(0,.025,0),(0,-.035,0)],1,'navy',40)
        for rr in (1,.92,.69,.42):
            b.ring((0,-.058,0),rr,.032 if rr==1 else .011,'gold',True,48,6)
        for i,a in circle(24):
            with b.at((0,0,0),(0,a,0)):
                b.box((0,-.078,.851),(.025,.034,.094),'lightgold')
                if not i%3:
                    b.star((0,-.09,.757),.094,'gold')
        b.star((0,-.108,0),.8,'lightgold',phase=pi/4)
        b.star((0,-.176,0),1.16)
        b.star((0,-.408,0),.47,'aqua')
        b.ball((0,-.507,0),.126,'foam',10)

def turret(r,h,roof,flag=True):
    cylinder(0,0,.035,r,h,'ivory',28)
    for z,rad,depth,c in [(0,1.15,.31,'stone'),(.32,1.07,.13,'gold'),(h*.55,1.05,.13,'stone'),(h-.65,1.03,.11,'gold'),(h-.43,1.13,.36,'white')]:
        cylinder(0,0,z,r*rad,depth,c,28)
    for i,a in circle(8):
        with b.at(rot=(0,0,a)):
            for z,frac in [(h*.6,.272),(.89,.29)]:
                arch(0,-r-.025,z,r*.49,h*frac,'brass','glass',.057*r,i%2==0)
            b.box((0,-1.09*r,h-.4),(.23*r,.19*r,.44),'stone')
    with b.at((0,0,h),scale=r):
        b.lathe((0,0,0),[(-.21,1.33),(-.15,1.4),(-.04,1.38),(.12,1.16),(.49,.85),(1.21,.54),(2.24,.24),(2.84,.043)],roof,32)
        for z,rr in [(-.17,1.37),(.49,.865),(2.26,.237)]:
            b.ring((0,0,z),rr,.044 if z<0 else .025,'gold',n=32)
        for i,a in circle(8):
            with b.at(rot=(0,0,a)):
                b.tube([(0,-1.385,-.05),(0,-1.17,.12),(0,-.87,.49),(0,-.55,1.21),(0,-.249,2.24),(0,0,2.89)],.019,'gold',5)
        b.ball((0,0,2.95),.133,'gold',12)
        if flag:
            cylinder(0,0,2.87,.03,1.15,'gold',9)
            b.ball((0,0,4.01),.071,'gold',10)
            rows=[[(t*.15,.13*sin(t*.92),3.82+.081*sin(t*.9)-k*.17*(1-t*.074)) for t in range(10)] for k in range(4)]
            b.grid(rows,'red',False,False,False)
            b.tube(rows[0],.013,'gold',5)

def dome(r,h):
    cylinder(0,0,0,r,h,'ivory',32)
    for i,a in circle(12):
        with b.at(rot=(0,0,a)):
            arch(0,-r-.025,.47,.36*r,h-.92,'gold','royal',.055,i%2==0)
            b.box((0,-r-.042,.26),(.43*r,.23,.32),'stone')
    with b.at((0,0,h),scale=r):
        prof=[(sin(t*pi/24),max(.02,1.04*cos(t*pi/24))) for t in range(13)]
        b.lathe((0,0,0),prof,'violet',32)
        for j,a in circle(12):
            b.tube([(rad*cos(a),rad*sin(a),z) for z,rad in prof],.017,'gold',6)
        for z in (-.071,.019,.16):
            b.ring((0,0,z),1.045,.029,'gold',n=32)
        b.ball((0,0,1.02),.084,'gold')
        b.star((0,0,1.224),.19)
        with b.at((.42,-.3,.53),(.38,.89,0)):
            cylinder(0,0,0,.158,1.36,'navy',20,.219)
            for i in (.25,.78,1.23,1.35):cylinder(0,0,i,.189+i*.049,.085,'gold',20)
            b.ball((0,0,1.423),(.213,.213,.06),'sky',18)

def building():
    b.col=collection('10 · Academy / Facade')
    # Two jambs and a vaulted lintel leave the entrance physically open.
    for s in (-1,1):
        with b.at((s*2.93,1.36,0)):
            b.box((0,.05,3.63),(2.34,.76,7.26),'ivory')
            for z in (.24,4.6,7.1):b.box((0,-.05,z),(2.54,.92,.245),'stone')
            arch(0,-.35,.71,1.17,3.43,'gold','glass',.112)
            arch(0,-.35,4.93,.893,1.78,'brass','glass',.074)
            for x in (-.89,.89):
                cylinder(x,-.4,0,.153,7.5,'white',12)
                for z in (.06,4.49,6.95):cylinder(x,-.4,z,.202,.22,'gold',12)
        # Hinge the two doors outwards, away from the walking lane.
        with b.at((s*1.723,.83,0),(0,0,-s*.23)):
            b.bevel((0,-.787,1.86),(.14,1.58,3.69),.052,'blue')
            for z in (.18,3.44):
                b.box((0,-.814,z),(.188,1.531,.112),'gold')
            for y in (-.095,-1.51):
                b.box((0,y,1.79),(.18,.077,3.61),'gold')
            with b.at((-s*.112,-.77,1.945),(0,0,-s*pi/2)):
                b.star((0,0,0),.581)
        for a in (1.56,7.93):
            b.box((s*4.28,a,3.28),(.81,.89,6.56),'stone')
        b.box((s*4.28,4.71,3.22),(.51,6.42,6.44),'ivory')
    b.box((0,8.06,3.2),(8.8,.54,6.4),'ivory')
    b.box((0,1.434,6.89),(3.62,.85,2.93),'ivory')
    for i in range(18):
        a=pi*i/18;d=pi*(i+1)/18
        x0=-1.78*cos(a);x1=-1.78*cos(d)
        z0=3.7+1.78*sin(a);z1=3.7+1.78*sin(d)
        b.add([(x,y,z) for y in (1,1.87) for x,z in ((x0,z0),(x1,z1),(x1,5.47),(x0,5.47))],
              [(0,1,2,3),(7,6,5,4),(0,4,5,1)],'ivory')
    for i in range(3):
        arch(0,.963-i*.064,.03,3.61+i*.278,5.46+i*.14,['gold','stone','white'][i],None,.103)
    b.lathe((0,4.994,6.44),[(0,6.36,3.68),(.44,6.06,3.54),(2.54,2.94,2.14),(3.18,2.08,1.96)],'blue',36)
    b.box((0,1.12,7.134),(5,.428,.22),'gold')
    b.add([(-4.27,.946,7.17),(4.27,.946,7.17),(0,.946,9.98)],[(0,1,2)],'ivory')
    for s in (-1,1):
        b.tube([(s*4.38,.91,7.09),(0,.91,10.03)],.153,'blue',12)
        b.tube([(s*4.35,.766,7.1),(0,.766,10.03)],.05,'gold')
    dial(0,.75,7.014,1.695)
    b.finish('Entrance • compass rose • doors',(0,1,0))
    b.col=collection('11 · Towers and armillary')
    for i,(x,y,r,h) in enumerate([(-4.61,1.92,1.21,7.86),(4.61,1.92,1.21,7.86),
              (-4.01,7.48,1.04,9.39),(4.01,7.48,1.04,9.39),(-7.27,3.86,1.23,5.02),(-6.04,6.43,.74,6.73)]):
        with b.at((x,y,0)):turret(r,h,'blue' if i%3!=1 else 'royal',i in (0,1,4))
        b.finish('Spire %02d'%i,(x,y,0))
    with b.at((7.12,3.8,0)):dome(1.69,5.04)
    b.finish('Eastern telescope',(7.12,3.8,0))
    cylinder(0,4.36,8.89,1.5,1.07,'white')
    for i in [9.72,9.93]:cylinder(0,4.36,i,1.63,.13,'gold')
    with b.at((0,4.36,11.79)):
        b.star((0,0,0),1.42,'aqua')
        b.star((0,-.23,0),.961,'lightgold')
        for r,turn,tilt in ((2.13,.5,.27),(2.2,1.3,-.43),(1.88,1.09,.89)):
            with b.at(rot=(turn,tilt,tilt)):b.ring((0,0,0),r,.067,'gold',n=48)
        b.star((0,0,2.1),.47,'sky')
    b.finish('Celestial orrery',(0,4.36,11.79))
    b.col=collection('12 · Library')
    b.box((0,4.5,.035),(8.54,6.9,.07),'wood')
    b.box((0,4.25,.085),(3.06,6.61,.035),'royal')
    for s in (-1,1):
        b.box((s*1.439,4.25,.115),(.044,6.61,.013),'gold')
        with b.at((3.81*s,4.64,0),(0,0,-s*pi/2)):
            b.box((0,0,2.03),(5.84,.44,4.06),'wood')
            for j in range(7):
                b.box((0,-.31,.32+j*.54),(5.91,.526,.086),'leather')
                for k in range(23):
                    b.box((-2.68+.24*k,-.35,.55+j*.54),(.202,.296,rng.uniform(.23,.456)),rng.choice(['red','blue','leather','gold','teal','violet']))
        arch(s*2.54,7.746,.51,1.74,4.92,'gold','sky',.124)
    arch(0,7.74,.51,2.3,5.61,'gold','sky',.124)
    b.tube([(0,4.23,6.46),(0,4.23,4.37)],.044,'gold')
    b.ring((0,4.23,4.35),1.24,.073,'gold')
    for i,a in circle(8):
        b.ball((1.24*cos(a),4.23+1.24*sin(a),4.45),(.138,.138,.28),'lightgold',10)
    for sign in (-1,1):
        x=sign*2.25
        for side in (-.49,.49):
            for offset in (-.42,.42):cylinder(x+offset,3.28+side,.11,.061,.748,'brass',8)
        b.bevel((x,3.28,.856),(1.082,1.32,.121),.052,'leather')
        for j in range(4):
            with b.at((x,3.52,.954+.081*j),(0,0,j*.231)):
                b.box((0,0,0),(.381,.301,.081),['royal','red','teal','brass'][j])
                b.box((0,-.145,.002),(.326,.024,.05),'white')
        cylinder(x,2.935,.891,.141,.067,'brass')
        cylinder(x,2.935,.923,.034,.473,'gold')
        b.lathe((x,2.935,1.404),[(0,.231),(.278,.126)],'lightgold',16)
    b.finish('Reading room and skylight',(0,4.23,0))

def trees(x,y,s,bloom=False):
    with b.at((x,y,0),scale=s):
        if bloom:
            b.curve([(0,0,.03),(.17,.06,1.35),(.09,0,1.72),(-.28,0,2.42)],[.27,.19,.12,.08],'wood',8,2)
            for j,a in circle(7):
                p=(1.12*cos(a),1.12*sin(a),2.81+.39*sin(a*4))
                b.tube([(.12,0,1.3),p],[.128,.068],'bark',6)
                b.ball(p,(.968,1.04,.872),'pink' if j%2==0 else 'rose',10)
                b.ball((p[0]+.26,p[1],p[2]+.41),(.721,.878,.643),'shell',8)
            b.ball((0,0,3.51),(1.25,1.17,.95),'pink',12)
        else:
            cylinder(0,0,.02,.156,1.52,'wood',7)
            for j in range(3):
                b.lathe((0,0,.6+j*.62),[(0,.634-j*.09),(.146,.678-j*.09),(1.67,.017)],['darkgreen','pine','leaf'][j],10)

def chandelier(x,y,h=1.7):
    cylinder(x,y,0,.159,h,'brass',8,.087)
    cylinder(x,y,h-.095,.32,.13,'gold',8)
    b.lathe((x,y,h),[(0,.176),(.36,.247),(.55,.21)],'lightgold',8)
    cylinder(x,y,h+.536,.337,.224,'blue',8,.024)
    b.ball((x,y,h+.783),.082,'gold',8)
    for j,a in circle(4):
        b.tube([(x+.177*cos(a),y+.177*sin(a),h),(x+.254*cos(a),y+.254*sin(a),h+.514)],.022,'brass',5)

def garden():
    b.col=collection('13 · Court and terraces')
    cylinder(0,-3.22,.018,5.65,.032,'ivory',64)
    for r,c in [(3.847,'stone'),(3.48,'white'),(2.82,'blue'),(2.58,'royal')]:
        cylinder(0,-3.22,.047,r,.014+(4-r)*.011,c,64)
        b.ring((0,-3.22,.09),r,.047,'gold',n=64)
    b.star((0,-3.22,.105),2.49,'lightgold',8,False)
    b.star((0,-3.22,.132),2.23,'gold',4,False)
    b.star((0,-3.22,.161),.73,'aqua',4,False)
    for i,a in circle(16):
        b.star((3.181*cos(a),-3.22+3.181*sin(a),.096),.205,'brass',vertical=False)
    for sign in (-1,1):
        for back in (-1,1):
            route=[(0,-4.5),(3.63*sign,-4.59),(7.63*sign,-5.042),(10.16*sign,-6.776)] if back==-1 else [(0,-4.5),(4*sign,-4.61),(8.48*sign,-3.1),(10.42*sign,.19),(10.14*sign,4.57),(9.792*sign,6.54)]
            for p,q in zip(route,route[1:]):
                length=hypot(p[0]-q[0],p[1]-q[1])
                for j in range(round(length/.736)):
                    t=j/round(length/.736)
                    x=p[0]+(q[0]-p[0])*t;y=p[1]+(q[1]-p[1])*t
                    if hypot(x,y+3.22)>5.18:
                        with b.at((x,y,.031+.003*back+j*.00045),(0,0,atan2(q[1]-p[1],q[0]-p[0]))):
                            b.bevel((0,0,0),(.696,1.641,.063),.022,'ivory',2)
    b.finish('Compass courtyard',(0,-3.22,0))
    for s in [-1,1]:
        trees(s*6.25,-1.68,1.32,True)
        for j in range(2):trees(s*(9.98-j*.862),1.33+j*2.3,.823+.173*(j%2))
        for j in range(9):
            x=s*(2.45+j*.39);y=-.186-.115*sin(j)
            b.ball((x,y,.195),(.35,.471,.317),'pine',9,5)
            for k in range(3):
                b.ball((x+.091*k,y-.226,.448+.156*sin(k*4)),.156,['pink','rose','white'][k],7,4)
        with b.at((s*3.871,.355,0)):
            b.box((0,0,4.516),(.826,.071,2.572),'navy')
            b.star((0,-.087,4.516),.384)
            b.box((0,0,5.801),(1.151,.141,.128),'gold')
            for t in (-1,1):b.box((.369*t,-.046,4.516),(.024,.014,2.572),'gold')
            b.add([(-.413,0,3.231),(.413,0,3.231),(0,0,2.776)],[(2,1,0)],'blue')
        for x,y in [(2.71,-.91),(4.5,-3.51),(2.85,-8.61)]:chandelier(s*x,y)
        for i in range(16):
            a=i*.38
            b.ball((s*(6.21+.86*cos(a)),-1.67+.86*sin(a),.382),(.38,.32,.38),'lime' if i%2 else 'leaf',8,4)
            b.ball((s*(6.21+.86*cos(a)),-1.67+.86*sin(a),.67),.17,'hot' if i%3 else 'sun',7,4)
        b.finish('Orchard '+str(s),(s*6.25,-1.68,0))
        with b.at((s*5,-11.41,0),(0,0,s*.42)):
            b.ball((0,1,.061),(1.74,1.738,.067),'water',16)
            for i in range(-5,6):
                x=i*.26
                b.curve([(x,.45,.094),(x,-1.45,.017),(x,-1.862,-.711),(x,-1.949,-4.51),(x,-2.16,-9.52+1.54*cos(i))],
                    [.161,.163,.144,.133,.045],['aqua','foam','water'][i%3],6,3)
                b.ball((x,-1.53,.036),.181,'foam',8,4)
        b.finish('Waterfall '+str(s),(s*5,-11,0))


def isle(r,theme):
    land={'Desert':'sand','Stars':'lavender','Academy':'leaf','Wind':'lime','Memory':'moss'}[theme]
    earthy='stone' if theme=='Desert' else 'rust'
    b.lathe((0,0,0),[(-.64*r,.14*r),(-.42*r,.52*r),(-.17*r,.87*r),(-.51,r)],'rock',27,False)
    b.lathe((0,0,0),[(-1.23,.93*r),(-.68,r),(-.22,1.008*r)],earthy,38,False)
    b.lathe((0,0,0),[(-.43,1.006*r),(-.18,1.022*r),(0,r)],land,56)
    for j,a in circle(23):
        with b.at(rot=(0,0,a)):
            h=r*rng.uniform(.24,.62)
            b.lathe((r*.764,0,0),[(-h,.1, .1,-r*.31),(-h*.49,.151*r,.14*r,-r*.07),(-.98,.229*r,.148*r),(-.31,.155*r,.134*r)],
                rng.choice(['slate','rock',earthy,'rock']),6,False)
            if not j%3:
                b.lathe((r*.932,0,-.11*r),[(-1.61,.053),(-.57,.401),(0,.19)],'aqua' if theme!='Stars' else 'lilac',5,False)
            if theme!='Desert':
                for k in range(2):
                    length=rng.uniform(.37,1.92)
                    b.tube([(r*.97,k*.148,-.121),(r*1.014,k*.187,-.476),(r*.983,k*.22,-length)],[.231,.19,.017],'pine' if j%2 else 'lime',6)
    # Open access lanes have no trees or scenery along their approaches.
    if theme!='Academy':
        for j,a in circle(17):
            x,y=cos(a)*r*.849,sin(a)*r*.849
            if y<0 or abs(x)<2 or theme=='Wind' and x>2 or theme=='Desert' and x<0:continue
            if theme=='Desert':
                cylinder(x,y,0,.146,2.96,'wood',7,.105)
                for k,t in circle(7):
                    b.curve([(x,y,2.81),(x+.61*sin(t),y+.61*cos(t),3.26),(x+1.52*sin(t),y+1.52*cos(t),2.7)],[.039,.246,.018],'leaf' if k%2 else 'pine',6,2)
            elif theme=='Stars':
                for k in range(3):
                    h=rng.uniform(1.13,3.1)
                    b.lathe((x+k*.42,y,0),[(0,.27),(.73*h,.37),(h,.01)],['iris','violet','sky'][k],5,False)
            else:trees(x,y,rng.uniform(.61,1.02),theme=='Memory' and j%2)
    else:
        for j,a in circle(40):
            x,y=cos(a)*12.33,sin(a)*12.33
            if abs(abs(x)*16-abs(y)*24)<77:continue
            b.ball((x,y,.27),(.64,.562,.583),'moss',9,5)
            for k in range(3):b.ball((x+.21*cos(2*k),y+.21*sin(2*k),.74),.153,['pink','shell','sun'][k],6,4)
    if theme!='Academy':
        for i in range(11):
            a=pi*(.039+.092*i)
            x=cos(a)*5.89;y=-sin(a)*5.89
            if theme in ('Stars','Memory') and abs(x)>1.8 and ((x>0)==(theme=='Memory')):continue
            b.ball((x,y,.211),(.561,.432,.381),'moss' if theme!='Stars' else 'violet',8,5)
            for j in range(3):
                b.ball((x+.193*(j-1),y-.083,.528-j*.041),.163,['pink','white','sun'][j],7,4)
        cylinder(0,0,.011,3.48,.023,'sandlight' if theme=='Desert' else 'ivory',40)
        b.ring((0,0,.053),3.36,.036,'gold',n=48)

def bridge(x,y,tag):
    d=hypot(x,y)
    with b.at(rot=(0,0,atan2(y,x))):
        length=d-6.15-11.28
        with b.at((11.28+length/2,0,0)):
            b.box((0,0,-.279),(length,3.54,.618),'stone')
            b.box((0,0,.035),(length,3.35,.072),'ivory')
            for s in (-1,1):
                y0=s*1.69
                for h,w,c in [(.136,.201,'white'),(1.063,.196,'white'),(1.159,.062,'gold'),(-.517,.133,'gold')]:
                    b.box((0,y0,h),(length,w,w),c)
                for i in range(23):
                    x0=(i/22-.5)*length
                    if i%11==0:
                        b.box((x0,y0,.536),(.46,.46,1.075),'stone')
                        b.box((x0,y0,1.108),(.581,.581,.114),'white')
                        with b.at((x0,y0,1.17),scale=.74):chandelier(0,0,.361)
                    else:
                        b.lathe((x0,y0,0),[(.164,.137),(.42,.076),(.615,.112),(.938,.071),(1.061,.108)],'white',7)
                for i in range(3):
                    offset=(i-1)*length/3
                    arch(offset,y0,-2.41,length/3,2.013,'ivory',None,.163,False)
                    b.star((offset+length/6,y0-.18,-.692),.287,'gold')
            for i in range(15):
                b.box(((i/14-.5)*length,0,.073),(.022,3.18,.009),'stone')
    b.finish(tag+' causeway',(x*.5,y*.5,0))

def meadow():
    cylinder(0,0,0,1.92,4.52,'white',30,1.204)
    for z,r in [(0,1.95),(1.9,1.702),(4.34,1.58)]:
        cylinder(0,0,z,r,.173,'wood',28)
    b.lathe((0,0,4.51),[(0,1.962),(.17,1.842),(1.83,.41),(2.01,.11)],'red',26)
    b.ball((0,0,6.61),.18,'gold',12)
    arch(0,-1.948,.041,1.181,1.841,'brass','teal')
    for i,a in circle(8):
        with b.at(rot=(0,0,a)):arch(0,-1.59,2.245,.551,1.12,'leather','glass')
    b.finish('Windmill • tower',(-24,-14,0))
    with b.at((0,-2.11,4.449)):
        for i,a in circle(4):
            with b.at(rot=(0,a+.735,0)):
                b.box((0,0,1.762),(.144,.166,3.588),'wood')
                b.box((.352,0,2.172),(.668,.094,2.66),'white')
                for z in [.844,1.371,1.898,2.425,2.952,3.494]:
                    b.box((.352,0,z),(.72,.142,.066),'leather')
                b.box((.68,0,2.171),(.087,.144,2.77),'wood')
        b.ball((0,-.057,0),.355,'brass',14)
        b.star((0,-.388,0),.218)
    b.finish('Windmill • pivot',(-24,-16.11,4.449))
    for s in (-1,1):
        for i in range(5):
            for j in range(4):
                x=s*(2.88+i*.49);y=-3.74+j*.572
                h=rng.uniform(.756,1.31)
                cylinder(x,y,0,.036,h,'darkgreen',5)
                b.tube([(x,y,h),(x,y-.09,h)],.231,'sun',9)
                b.ball((x,y-.096,h),(.114,.05,.114),'wood',8,4)
                b.ball((x+s*.096,y,h*.61),(.191,.093,.067),'pine',6,4)
    b.finish('Sunflower rows',(-24,-18,0))

def cottages():
    for x,y,r in [(0,1.65,1),(-3.3,-.84,.52),(3.72,1.8,.49)]:
        with b.at((x,y,0),scale=r):
            b.lathe((0,0,0),[(0,1.928),(.4,1.807),(1.906,1.625),(2.813,1.913)],'ivory',24)
            b.lathe((0,0,0),[(2.689,1.93),(2.62,2.64),(2.83,3.012)],'lightgold',28)
            b.lathe((0,0,0),[(2.79,3.01),(3.087,3.068),(3.82,2.688),(4.713,1.952),(5.153,1.074),(5.271,.447)],'red',36)
            b.box((1.17,.57,5.227),(.54,.597,1.686),'wood')
            b.box((1.17,.57,6.035),(.727,.748,.21),'stone')
            for i,a in circle(12):
                with b.at(rot=(0,0,a)):
                    with b.at((0,-2.91,3.41),(-.53,0,0)):
                        b.ball((0,0,0),(.222,.068,.203),'white',10)
                    if not i%2:
                        with b.at((.54,-2.19,4.383),(-.71,0,0)):
                            b.ball((0,0,0),(.325,.086,.34),'white',10)
            for i,a in circle(6):
                with b.at(rot=(0,0,a)):
                    if i==0:arch(0,-1.905,.04,1.161,2.221,'leather','blue',.121)
                    else:
                        b.tube([(0,-1.69,1.295),(0,-1.771,1.295)],.45,'glass',16)
                        b.ring((0,-1.782,1.295),.461,.086,'gold',True,16)
                        b.box((0,-1.802,1.295),(.093,.074,.831),'ivory')
                        b.box((0,-1.802,1.295),(.846,.074,.093),'ivory')
    b.finish('Mushroom reading rooms',(-24,16,0))

def pyramids():
    for x,y,r in [(0,1.47,1),(-3.56,-1.43,.418)]:
        with b.at((x,y,0),scale=r):
            for i in range(13):
                w=5.12-i*.361
                b.bevel((0,0,i*.381+.197),(w,w,.428),.047,'sandlight' if i%3 else 'sand',1)
            b.lathe((0,0,4.932),[(0,.574),(.812,.012)],'gold',4,False,phase=pi/4)
            b.lathe((0,0,5.501),[(0,.12),(.46,.28),(.967,.002)],'aqua',5,False)
            b.box((0,-2.39,1.05),(2.194,.68,2.11),'stone')
            arch(0,-2.767,.058,1.449,1.947,'gold','teal',.135)
            b.star((0,-2.639,2.34),.391,'aqua')
    b.finish('Temple of the sun',(24,-16,0))

def build():
    global b
    rng.seed(87)
    sc=reset()
    b=Sculpt(collection('01 · Heart island'))
    isle(13,'Academy')
    b.finish('Star island • foundation')
    building()
    garden()
    for i,(site,x,y) in enumerate([('Wind',-24,-16),('Memory',-24,16),('Stars',24,16),('Desert',24,-16)]):
        b.col=collection(f'2{i} · {site}')
        with b.at((x,y,0)):
            isle(7.22,site)
            b.finish(site+' • foundation',(x,y,0))
            if site=='Wind':
                with b.at((0,2,0)):meadow()
            elif site=='Memory':cottages()
            elif site=='Stars':
                with b.at((0,1,0)):dome(2.91,3.844)
                b.finish('Lunar observatory',(x,y+1,0))
            else:pyramids()
        bridge(x,y,site)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'dist/models/Archipelago.glb'),export_format='GLB',
        export_animations=False,export_texcoords=False,export_yup=True)
    env=collection('90 · Daylight and clouds')
    b.col=env
    # The cloud horizon belongs to the render set only, keeping runtime geometry small.
    lamp=bpy.data.lights.new('Reading light','POINT')
    lamp.energy=1020;lamp.shadow_soft_size=1.32;lamp.color=(1,.623,.252)
    source=bpy.data.objects.new(lamp.name,lamp)
    env.objects.link(source);source.location=(0,4.24,3.668)
    b.box((0,0,-22),(400,400,.1),'66BDEC')
    for i in range(98):
        x,y=rng.uniform(-49,49),rng.uniform(-52,63)
        z=rng.uniform(-21,-16.5)
        for k in range(3):
            rad=rng.uniform(2.5,5.2)
            b.ball((x+k*2.6,y,z),(rad,rad*.9,rad*.761),'F1F5FF',12,7)
    b.finish('Cloud sea • render only')
    light(env,(-21,-35,46),4.2,.145,(1,.83,.677),True)
    light(env,(24,38,26),2.4,.32,(.64,.813,1),True)
    cam=camera(env,'Academy entrance',(3,-36,14.2),(0,1.22,5.7),28.8)
    library=camera(env,'Reading hall',(0,-1.51,1.59),(0,5.22,2.534),7)
    library.data.type='PERSP';library.data.lens=19
    overview=camera(env,'Atlas',(2,-92,66),(0,0,1.08),69.6)
    sc.render.resolution_x=1600;sc.render.resolution_y=1000
    save('Archipelago')
    render('Archipelago',overview,1600,1000)
    render('Academy',cam,1440,960)
    render('Library',library,960,620)
