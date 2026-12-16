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

# Stained panes and thin gilt inlay use solid-colour tesserae and ribbons so
# details stay crisp when the camera is inside the arch. Local front is -Y.
def enamel(x,z,y,pts,c):
    pts=[(x+u,y,z+v) for u,v in pts]
    b.add(pts,[tuple(range(len(pts)))],c)

def filigree(path,y,width,c='gold'):
    # A two-triangle strip per run avoids bevel geometry on tiny brass details.
    rows=[]
    for i,(x,z) in enumerate(path):
        a,d=path[max(i-1,0)],path[min(i+1,len(path)-1)]
        dx,dz=d[0]-a[0],d[1]-a[1]
        f=width/max(.0001,hypot(dx,dz))
        rows.append([(x-dz*f,y,z+dx*f),(x+dz*f,y,z-dx*f)])
    b.grid(rows,c,False,False,False)

def lancet(x,y,z,w,h,level=1,warm=False):
    # Arched Gothic windows, central mullion, diamond leadwork and tracery.
    r=w/2
    with b.at((x,y,z),scale=r):
        H=h/r
        base=H-1.66
        path=[(-1,0),(-1,base),(-.91,base+.52),(-.58,base+1.14),(0,H),
              (.58,base+1.14),(.91,base+.52),(1,base),(1,0)]
        glass=['sky','aqua','48BDDB','glass','foam'] if not warm else ['FFE496','FFD278','FCB555','D07C44','FFF3C9']
        enamel(0,0,0,path[::-1],glass[3])
        # Deliberately asymmetric reflections mimicking facets of cut glass.
        for ix in range(-2,2):
            u=ix*.47
            t=H-abs(u+.23)*1.45-.46
            enamel(0,0,-.012,[(u,.02),(u+.475,.02),(u+.475,t),(u,t)],glass[2 if ix==-2 else ix%2])
            for j in range(1 if not level else 3):
                v=t*(.16+j*.32)+.28*(ix%2)
                if v+.62<t:
                    enamel(0,0,-.02,[(u+.23,v-.51),(u+.462,v),(u+.23,v+.51),(u,v)],glass[(j+ix+5)%3])
        filigree(path,-.021,.16,'stone')
        filigree(path,-.028,.079,'gold')
        for k in (-1,1):
            filigree([(k*.97,base+1),(k*.12,base-.23),(k*.45,base-.91),(k*.99,base-1.44)],-.034,.079,'brass')
            filigree([(k*.93,base+.51),(k*.27,base-.36),(0,base-1.05)],-.04,.048,'lightgold')
        filigree([(0,0),(0,base-1.05)],-.05,.061,'gold')
        b.box((0,-.038,-.06),(2.39,.37,.21),'white')
        if not level:return
        b.tube([(u,-.089,v) for u,v in path],.077,'gold',6)
        b.tube([(u*1.21,.027,v*1.027) for u,v in path],.101,'white',6)
        for s in (-1,1):
            tracery=[(s*.89,.024),(s*.89,base-1.71),(s*.72,base-1.16),(0,base-.39)]
            filigree(tracery,-.058,.052,'gold')
            filigree([(u,v) for u,v in [(s*.97,H*.213),(s*.39,H*.337),(0,H*.55)]],-.054,.041,'lightgold')
            if level>1:
                for i in range(1,int(base)):
                    v=i*1.03
                    if v<base-1.2:
                        filigree([(0,v),(s*.476,v-.515),(s*.98,v)],-.047,.019,'gold')
                        filigree([(0,v),(s*.476,v+.515),(s*.98,v)],-.047,.019,'gold')
                        b.star((s*.476,-.07,v-.515),.086,'foam')
        b.star((0,-.12,H+.116),.29,'gold')
        b.star((0,-.063,base+.18),.38,'lightgold')
        b.star((0,-.154,base+.18),.224,'aqua' if not warm else 'foam')
        b.box((0,-.091,.04),(2.61,.48,.12),'stone')

def dial(x,y,z,r):
    with b.at((x,y,z),scale=r):
        b.tube([(0,.07,0),(0,-.045,0)],1.003,'midnight',56)
        for rr,tone,sz in [(1,'gold',.038),(.917,'lightgold',.012),(.802,'gold',.019),(.478,'gold',.018),(.42,'lightgold',.009)]:
            b.ring((0,-.068,0),rr,sz,tone,True,56,5)
        for i,a in circle(24):
            with b.at(rot=(0,a,0)):
                b.box((0,-.077,.879),(.021,.023,.073),'lightgold')
                if not i%2:b.star((0,-.095,.732),.05,'gold')
                if not i%3:
                    path=[(.305*sin(t*pi/16),.402-.305*cos(t*pi/16)) for t in range(3,17)]
                    for s in (-1,1):
                        filigree([(s*p,.502+q*.495) for p,q in path],-.09,.006,'gold')
                    b.star((.099,-.087,.559),.022,'foam')
                    b.star((.185,-.086,.508),.019,'sky')
        for j,a in circle(8):
            with b.at(rot=(0,a+pi/8,0)):
                filigree([(0,.741),(.031,.607),(.112,.483),(.148,.296)],-.104,.009,'lightgold')
                filigree([(0,.741),(-.068,.69),(-.184,.619),(-.314,.612)],-.106,.007,'gold')
                for u,v in ((.031,.607),(.112,.483),(-.184,.619)):
                    b.star((u,-.114,v),.025,'lightgold')
        for i,a in circle(4):
            with b.at(rot=(0,a,0)):
                # Raised rose compass, each ray has three cut facets.
                for s in (-1,1):
                    b.add([(0,-.244,.114),(s*.117,-.139,.19),(0,-.14,1.156)],
                        [(0,1,2) if s==1 else (2,1,0)],'gold' if s==1 else 'lightgold')
                filigree([(-.29,-.799),(-.16,-.732),(0,-.722),(.16,-.732),(.29,-.799)],-.093,.011,'lightgold')
                b.star((0,-.138,1.107),.083,'gold')
        for i,a in circle(4):
            with b.at(rot=(0,a+pi/4,0)):
                filigree([(-.399,.094),(-.326,.248),(-.217,.369),(.041,.476),(.364,.511)],-.126,.009,'lightgold')
        b.star((0,-.123,0),.543,'gold',phase=pi/4)
        b.star((0,-.259,0),.527,'aqua')
        b.star((0,-.349,0),.258,'foam')
        b.star((0,-.413,0),.152,'sky')

def finial(x,y,z,r):
    with b.at((x,y,z),scale=r):
        b.lathe((0,0,0),[(0,.12),(.08,.187),(.139,.074),(.35,.037),(.473,.111),(.516,.066),(.801,.008)],'gold',8)
        b.star((0,0,.5),.173,'lightgold')

def dormer(x,y,z,r):
    with b.at((x,y,z),scale=r):
        b.box((0,.118,.289),(.55,.412,.582),'ivory')
        enamel(0,0,-.091,[(-.271,.579),(.271,.579),(0,.961)],'ivory')
        for s in (-1,1):
            with b.at((s*.164,.084,.741),(0,-s*.61,0)):
                b.box((0,0,0),(.096,.589,.639),'royal')
                b.box((0,-.291,0),(.113,.067,.639),'gold')
        lancet(0,-.103,.052,.321,.67,0)
        finial(0,-.205,.976,.351)

def roof_tiles(profile,n,shade):
    # Staggered slate scallops, modelled in their own rows over a continuous shell.
    colours=(shade,'2147A5','royal','304FB4','273D98','3654C5')
    for j,((z0,r0),(z1,r1)) in enumerate(zip(profile,profile[1:])):
        m=max(8,int(n*r0))
        for i,angle in circle(m):
            a=angle+pi*(j%2)/m
            points=[]
            for t,z,r in ((0,z1,r1),(.98,z1,r1),(.98,z0+.041,r0),(.5,z0-.036,r0+.016),(.01,z0+.041,r0)):
                v=a+t*TAU/m
                points.append(((r+.019)*cos(v),(r+.019)*sin(v),z))
            b.add(points,[(4,3,2,1,0)],colours[(13*i+9*j+i*j)%len(colours)])

def turret(r,h,roof,flag=True,rich=False):
    cylinder(0,0,.035,r,h,'FAE5CD',22)
    for z,rad,depth,c in [(0,1.15,.31,'stone'),(.32,1.07,.13,'gold'),(h*.51,1.09,.18,'ivory'),(h*.51+.151,1.12,.082,'gold'),(h-.98,1.033,.163,'ivory'),(h-.878,1.06,.069,'stone'),(h-.29,1.206,.231,'white')]:
        cylinder(0,0,z,r*rad,depth,c,20)
    for i,a in circle(8):
        with b.at(rot=(0,0,a)):
            if rich or not i%2:
                lancet(0,-r-.026,.854,r*.53,h*.336,1 if rich and i in (0,1,7) else 0)
            lancet(0,-r-.026,h*.562,r*.499,h*.292,1 if rich and i in (0,1,7) else 0)
        for k in range(2):
            with b.at(rot=(0,0,a+.196+k*.393)):
                b.lathe((0,-1.033*r,h-.799),[(0,.09*r),(.439,.173*r),(.618,.187*r)],'ivory',5,False)
    with b.at((0,0,h),scale=r):
        profile=[(-.024,1.311),(.159,1.091),(.351,.936),(.532,.803),(.738,.691),(.937,.596),(1.151,.504),(1.356,.427),(1.551,.359),(1.756,.297),(1.95,.24),(2.16,.185),(2.38,.137),(2.59,.093),(2.78,.045)]
        b.lathe((0,0,0),[(-.234,1.251),(-.151,1.353),(-.046,1.343),*profile],roof,24)
        roof_tiles(profile,24 if rich else 19,roof)
        b.ring((0,0,-.088),1.334,.056,'gold',n=28,sides=5)
        b.ring((0,0,-.244),1.254,.021,'brass',n=24,sides=4)
        if rich:
            for a in (-.67,.67,2.47,3.81):
                with b.at(rot=(0,0,a)):dormer(0,-.891,.224,.76)
        finial(0,0,2.643,.921)
        if flag:
            cylinder(0,0,2.92,.025,1.011,'gold',8)
            finial(0,0,3.814,.623)
            rows=[[(t*.104,.11*sin(t*.62),3.839+.081*sin(t*.589)-k*.171*(1-t*.052)) for t in range(17)] for k in range(4)]
            b.grid(rows,'red',False,False,False)
            for row in (rows[0],rows[-1]):b.tube(row,.014,'gold',4)

def dome(r,h,stained=False):
    cylinder(0,0,0,r,h,'ivory',32)
    for i,a in circle(12):
        with b.at(rot=(0,0,a)):
            if stained:
                lancet(0,-r-.032,.42,.331*r,h*.395,0)
                lancet(0,-r-.033,3.029,.296*r,h-3.375,0)
            else:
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

def relief(outline,y0,y1,c):
    # Filled extrusion of an X/Z silhouette, ordered counterclockwise.
    n=len(outline)
    pts=[(x,y,z) for y in (y0,y1) for x,z in outline]
    sides=[(i,n+i,n+(i+1)%n,(i+1)%n) for i in range(n)]
    b.add(pts,[tuple(range(n)),tuple(range(2*n-1,n-1,-1)),*sides],c)

def door(s):
    # The crest traces half a semicircle. Positive and negative leaves both
    # rotate outward, keeping the transition from court to library walkable.
    with b.at((s*1.738,.82,.041),(0,0,-s*.72)):
        arc=[(s*(1.736-1.721*cos(i*pi/24)),3.3+1.721*sin(i*pi/24)) for i in range(13)]
        outline=[(.013*s,.016),(1.733*s,.016)]+arc[::-1]
        if s<0:outline.reverse()
        relief(outline,-.096,.096,'royal')
        for sign in (-1,1):
            path=[(.037*s,.069),*arc,(1.729*s,.069),(.037*s,.069)]
            b.tube([(x,sign*.098,z) for x,z in path],.069,'gold',6)
            b.tube([(x*.917+s*.071,sign*.103,z*.941+.146) for x,z in path],.021,'lightgold',5)
            for x,z in [(.283,.415),(.217,3.293),(1.52,.318),(1.53,4.691)]:
                b.star((s*x,.127*sign,z),.115,'gold')
            b.star((s*.875,.138*sign,2.512),.703,'gold')
            b.star((s*.875,.302*sign,2.512),.225,'lightgold')
            b.star((s*.875,.357*sign,2.512),.126,'sky')
        with b.at((s*.888,-.14,0)):
            for k in (-1,1):
                filigree([(k*.751,.378),(k*.445,.59),(k*.193,.646),(-k*.527,.672),(-k*.723,.848)],-.032,.024)
                filigree([(k*.715,.917),(k*.34,.787),(k*.421,1.173),(k*.151,1.339),(k*.12,1.181)],-.037,.019)
                for dx,dz in ((.216,3.111),(.075,3.691),(.569,2.982),(.442,1.009),(.447,1.613)):
                    b.star((k*dx,-.03,dz),.067,'lightgold')
                b.star((k*.538,-.033,.823),.147,'gold')
                for j in range(3):
                    v=(j+.1)*.16
                    filigree([(k*(.614-v),3.619-v*.42),(k*(.431-v),3.382-v),(k*.282,3.029)],-.017,.011)
            b.star((0,-.031,3.253),.097,'gold')
            for j in range(9):
                b.star((.512*sin(j*5),-.04,1.334+j*.289),.026,'foam')
            b.box((0,-.014,.181),(1.705,.11,.229),'gold')
            for j in range(7):b.ball((.244*(j-3),-.09,.168),.041,'brass',6,4)
            x=s*.616
            b.star((x,-.041,1.471),.225,'gold')
            b.ball((x,-.128,1.484),(.096,.145,.096),'gold',9,6)
            b.ring((x,-.223,1.346),.112,.024,'gold',True,15,4)
        for z in (.499,2.897):
            cylinder(0,0,z,.114,.373,'brass',8)
            cylinder(0,0,z+.152,.143,.064,'gold',8)

def buttress(x,y,h):
    # Recessed ribs and cut capitals, a tiny finial on each stepped shoulder.
    b.box((x,y,h*.5),(.314,.431,h),'ivory')
    b.lathe((x,y-.135,0),[(.001,.226),(.393,.226),(.462,.181),(.592,.165),(.618,.133),(h-.391,.122),(h-.212,.174),(h-.157,.184),(h,.176)],'white',10)
    for v in (.392,.499,3.346,5.893,h-.355,h-.073):
        if v<h:
            b.lathe((x,y-.147,v),[(0,.183),(.043,.199),(.08,.181)],'stone' if v in (.392,3.346,h-.355) else 'gold',9)
    with b.at((x,y,h)):
        b.lathe((0,0,0),[(0,.347),(.22,.16),(.59,.087)],'ivory',4,False,phase=pi/4)
        b.lathe((0,0,.483),[(0,.167),(.23,.066)],'gold',5,False)
        finial(0,0,.646,.702)
        b.star((0,-.306,-.786),.317,'gold')

def facade():
    # Each jamb carries a lancet instead of simulated panes on a single wall.
    for s in (-1,1):
        b.box((s*3.059,1.417,3.25),(2.604,.792,6.5),'FAE5CD')
        b.box((s*3.081,1.318,.304),(2.645,.951,.417),'ivory')
        b.box((s*3.081,1.223,.166),(2.689,1.043,.161),'stone')
        for j in range(14):
            b.box((s*3.029,1.018,.621+j*.395),(2.473,.016,.018),'E2BA90')
            b.box((s*(2.231+j%2*.92),1.015,.821+j*.395),(.017,.016,.372),'E2BA90')
        lancet(s*2.879,.847,.651,1.087,5.891,2)
        lancet(s*3.895,.942,2.997,.698,2.623,1)
        buttress(s*2.078,.697,7.32)
        buttress(s*3.612,.793,5.89)
        royal_standard(s*4.082,.316,4.957,.91)
    b.finish('The Starlight Gate • stained lancets',(0,1,0))
    # Vault stones are actual curved blocks with a walkable opening.
    spring=3.362
    entries=24
    for i in range(entries):
        a=i*pi/entries
        path=[(r*cos(t),spring+r*sin(t)) for r,t in [(1.757,a),(2.269,a),(2.269,a+.129),(1.757,a+.129)]]
        relief(path,.78,1.947,'ivory' if i%3 else 'FAE5CD')
        xa=1.765*cos(a);xb=1.765*cos(a+pi/entries)
        za=spring+1.765*sin(a);zb=spring+1.765*sin(a+pi/entries)
        relief([(xb,zb),(xa,za),(xa,5.639),(xb,5.639)],1.02,1.927,'ivory')
    for i,(r,y,w,c) in enumerate([(1.742,.751,.082,'gold'),(1.879,.729,.102,'white'),(2.036,.796,.051,'stone'),(2.182,.78,.098,'white'),(2.312,.81,.043,'gold')]):
        b.tube([(r*cos(j*pi/30),y,spring+r*sin(j*pi/30)) for j in range(31)],w,c,7)
        if i<2:
            for s in (-1,1):cylinder(s*r,y,0,w,spring,c,8)
    for s in (-1,1):
        for v in (3.212,3.383):b.box((s*1.958,.721,v),(.541,.436,.091),'gold' if v>3.3 else 'stone')
    b.finish('The Starlight Gate • vaulted arch',(0,1,3.36))
    for s in (-1,1):
        door(s)
        b.finish('Compass door '+('East' if s>0 else 'West'),(s*1.738,.82,0))
    # Gabled pediment over the projecting clock and curved shoulders to each side.
    relief([(-1.96,5.567),(1.96,5.567),(1.96,7.817),(0,9.921),(-1.96,7.817)],.92,2.54,'FAE5CD')
    for s in (-1,1):
        shoulder=[(s*u,z) for u,z in [(1.81,7.916),(2.39,7.801),(2.919,7.604),(3.328,7.283),(3.638,6.987),(4.478,6.347)]]
        wall=[(1.81*s,6.082),(4.478*s,6.082),*shoulder[::-1]]
        relief(wall if s>0 else wall[::-1],.97,2.56,'FAE5CD')
        for j,(p,q) in enumerate(zip(shoulder,shoulder[1:])):
            for t in (.27,.73):
                x=p[0]*(1-t)+q[0]*t;z=p[1]*(1-t)+q[1]*t
                # Repeating quatrefoil frieze carved into the architrave.
                b.star((x,.841,z-.238),.131,'stone',4,phase=pi/4)
                b.star((x,.79,z-.238),.097,'white')
        for dz,y,r,c in [(0,.899,.159,'white'),(-.451,.909,.051,'ivory'),(.101,.875,.046,'gold'),(.173,1.008,.051,'royal')]:
            b.tube([(x,y,z+dz) for x,z in shoulder],r,c,8)
        slope=[(s*2.151,7.727),(s*1.302,8.627),(0,10.037)]
        for y,dz,r,c in [(.785,-.192,.187,'white'),(.713,-.305,.067,'gold'),(.924,.014,.169,'royal'),(.752,.05,.059,'gold')]:
            b.tube([(x,y,z+dz) for x,z in slope],r,c,8)
        b.add([(u,v,w) for v in (.879,3.579) for u,w in slope],[(0,1,4,3),(1,2,5,4)],'royal')
        for i in range(4):
            x=s*(i+.53)*.445
            b.star((x,.648,9.427-1.084*abs(x)),.076,'gold')
    enamel(0,0,.863,[(-1.741,7.591),(1.741,7.591),(0,9.674)],'royal')
    for r,y,c in [(1.823,.791,'ivory'),(1.913,.789,'white'),(1.984,.789,'gold')]:
        b.tube([(r*cos(.12+j*2.9/28),y,6.773+r*sin(.12+j*2.9/28)) for j in range(29)],.074 if c!='gold' else .013,c,6)
    b.star((0,.618,9.211),.594,'gold')
    b.star((0,.466,9.21),.184,'lightgold')
    finial(0,.84,9.923,.936)
    b.finish('Sculpted pediment and cupola trim',(0,1,7.7))
    dial(0,.579,6.764,1.681)
    b.finish('Astronomical dial',(0,.579,6.764))

def roof_spire(x,y,z,r,h):
    with b.at((x,y,z),scale=r):
        H=h/r
        b.lathe((0,0,0),[(0,.926),(H-1.034,.941),(H-.473,1.153),(H-.252,1.217),(H-.106,1.177)],'white',14)
        for v,rr,c in [(H-1.018,.963,'stone'),(H-.828,1.054,'ivory'),(H-.312,1.231,'gold')]:
            cylinder(0,0,v,rr,.102,c,14)
        for i,a in circle(6):
            with b.at(rot=(0,0,a)):
                enamel(0,H-2.694,-.938,[(-.17,0),(.17,0),(.17,.892),(0,1.204),(-.17,.892)],'glass')
                b.box((0,-1.087,H-.643),(.314,.368,.464),'ivory')
        b.lathe((0,0,0),[(H-.211,1.353),(H-.061,1.33),(H+.49,.853),(H+1.194,.53),(H+2.263,.229),(H+2.939,.069)],'royal',16)
        profile=[(-.048,1.332),(.268,1.033),(.6,.823),(.934,.664),(1.298,.517),(1.544,.419),(1.832,.331),(2.143,.259),(2.4,.203),(2.72,.131)]
        with b.at((0,0,H)):roof_tiles(profile,14,'blue')
        finial(0,0,H+2.664,1.427)

def crown():
    # Tiled mansard. Staggering each course keeps the scalloped silhouette
    # readable from the courtyard and shades the eaves from glancing light.
    base=(0,4.994,6.44)
    with b.at(base):
        def slope(t):
            return 3.178*t,6.376-4.28*t,3.891-1.911*t
        b.lathe((0,0,0),[(-.113,6.285,3.8),slope(0),slope(1)],'royal',36)
        for j in range(14):
            z,r,d=slope(j/14);u,s,w=slope((j+1)/14)
            n=round(8.3*(r+d))
            for i,a in circle(n):
                pts=[]
                for x,H,R,D in ((0,u,s,w),(1,u,s,w),(1,z+.03,r,d),(.51,z-.064,r+.058,d+.031),(.012,z+.028,r,d)):
                    v=a+(x+j%2*.5)*TAU/n
                    pts.append(((R+.031)*cos(v),(D+.014)*sin(v),H+.012))
                b.add(pts,[(4,3,2,1,0)],('blue','2147A5','273D98','royal')[(j*7+i*3)%4])
        for z,r,d,c in [(-.238,6.291,3.796,'ivory'),(-.054,6.379,3.91,'gold'),(.875,5.298,3.401,'gold')]:
            b.tube([(r*sin(a),d*cos(a),z) for j,a in circle(48)],.062,c,5,True)
        for j,a in circle(14):
            if j==0:continue
            with b.at((3.868*sin(a),-2.638*cos(a),1.513),(0,0,a)):
                dormer(0,-.145,0,.93)
        # Columned lantern between the roof and the rotating armillary sphere.
        b.lathe((0,-.62,0),[(2.55,1.51),(3.34,1.51),(3.47,1.632),(3.61,1.633)],'ivory',24)
        for i,a in circle(16):
            with b.at((0,-.62,0),(0,0,a)):
                b.box((0,-1.495,3.132),(.32,.073,.481),'glass')
                b.box((0,-1.542,3.11),(.036,.08,.55),'gold')
                cylinder(.243,-1.49,2.85,.066,.583,'white',7)
        for z in (2.93,3.38,3.597):cylinder(0,-.62,z,1.637,.071,'gold',24)
    b.finish('Cobalt slate • roof lantern',base)
    for s in (-1,1):
        roof_spire(s*2.716,4.872,7.328,.512,3.48 if s<0 else 3.033)
        roof_spire(s*5.357,5.118,5.995,.428,2.768)
    roof_spire(-1.737,6.637,7.621,.398,3.101)
    roof_spire(1.563,6.804,7.441,.35,2.862)
    b.finish('Roof watchtowers',(0,4.9,8.6))

def orrery():
    with b.at((0,4.36,11.79)):
        for r,turn,tilt in ((2.126,.394,-.283),(2.108,1.192,.224),(1.937,.513,.527)):
            with b.at(rot=(turn,tilt,-tilt*.41)):
                b.ring((0,0,0),r,.066,'gold',n=42,sides=6)
                for j,a in circle(4):
                    b.ball((r*cos(a),r*sin(a),0),.103,'lightgold',7,4)
        b.tube([(0,0,-2.029),(0,0,2.168)],.043,'gold',7)
        for j in range(3):
            with b.at(rot=(0,0,j*pi/3)):
                b.star((0,0,0),1.198,'gold')
                b.star((0,-.082,0),1.027,'aqua')
                b.star((0,-.183,0),.76,'foam')
                b.star((0,0,2.073),.426,'aqua')
                b.star((0,-.065,2.073),.326,'foam')
    b.finish('Celestial orrery',(0,4.36,11.79))

def observatory():
    r,h=1.69,5.04
    # A raised terrace under the dome, faceted by prismatic lancets.
    with b.at((7.12,3.8,0)):
        dome(r,h,True)
        for i,a in circle(12):
            with b.at(rot=(0,0,a+pi/12)):
                b.lathe((0,-r,.01),[(0,.151),(.452,.142),(.611,.106),(2.987,.083),(3.154,.15)],'ivory',7)
        for z,radius,depth,c in [(.273,1.824,.121,'gold'),(2.664,1.789,.152,'ivory'),(2.82,1.851,.087,'gold'),(4.61,1.784,.178,'ivory')]:
            cylinder(0,0,z,radius,depth,c,20)
        with b.at((0,0,h),scale=r):
            for j,a in circle(12):
                for t in range(1,7):
                    path=[]
                    for v in (0,.5,1):
                        angle=a+v*pi/6
                        u=(t+.331*sin(v*pi))*pi/15
                        path.append((1.048*cos(u)*cos(angle),1.048*cos(u)*sin(angle),1.006*sin(u)))
                    b.tube(path,.006,'lilac',4)
            cylinder(0,0,.914,.375,.091,'gold',18)
            cylinder(0,0,1.023,.258,.065,'violet',18)
            with b.at((.42,-.3,.53),(.38,.89,0)):
                cylinder(0,0,.742,.213,.581,'brass',18,.235)
                cylinder(0,0,1.014,.241,.039,'lightgold',18)
                cylinder(0,0,.825,.23,.056,'gold',18)
                cylinder(0,0,1.394,.257,.107,'gold',18)
                b.ball((0,0,1.51),(.202,.202,.04),'glass',14,7)
    b.finish('Eastern telescope',(7.12,3.8,0))

def shell():
    # Rear and side elevations are visible when walking around the building.
    for s in (-1,1):
        for a in (1.56,7.93):
            b.box((s*4.28,a,3.28),(.81,.89,6.56),'stone')
        b.box((s*4.28,4.71,3.22),(.51,6.42,6.44),'ivory')
        with b.at((s*4.61,4.71,0),(0,0,s*pi/2)):
            for x in (-1.185,0,1.185):
                lancet(x,0,.929,.691,4.69,0)
            for z in (.331,3.498,6.194):
                b.box((0,.018,z),(4.007,.266,.146),'ivory')
                b.box((0,.03,z+.09),(4.007,.176,.052),'gold')
    b.box((0,8.06,3.2),(8.8,.54,6.4),'FAE5CD')
    with b.at((0,8.347,0),(0,0,pi)):
        for i in range(-2,3):
            lancet(i*1.246,-.042,.632,.774,4.989,0)
        for z in (.321,5.959):
            b.box((0,0,z),(7.283,.382,.221),'ivory')
            b.box((0,0,z+.091),(7.451,.408,.061),'gold')
    b.finish('Masonry wings',(0,4,3.31))

def bookcase(width,height,rows,seed):
    pick=random.Random(seed)
    b.box((0,0,height/2),(width,.274,height),'cocoa')
    spacing=(height-.193)/rows
    count=round((width-.142)/.143)
    w=(width-.142)/count
    for j in range(rows):
        y=.151+j*spacing
        b.box((0,-.212,y),(width,.428,.073),'leather')
        b.box((0,-.427,y+.016),(width,.021,.017),'gold')
        for k in range(count):
            h=spacing*pick.uniform(.502,.843)
            x=(k-(count-1)*.5)*w
            d=pick.uniform(.345,.403)
            code=pick.choice(('clay','royal','wood','honey','leather','navy','teal','midnight','red','brass','violet'))
            b.box((x,.127-d,y+.038+h/2),(w*.97,.254,h),code)
            # Flush spine foil uses single quads rather than nested meshes.
            if pick.random()>.15:
                for v in (.225,.731):
                    t=y+.038+h*v
                    enamel(x,t,-d-.003,[(-w*.45,0),(w*.45,0),(w*.45,.018),(-w*.45,.018)],'lightgold')
    b.box((0,-.203,height-.063),(width+.028,.472,.111),'honey')
    for side in (-1,1):
        b.box((side*width/2,-.3,height/2),(.137,.333,height),'wood')
        b.box((side*width/2,-.476,height/2),(.027,.027,height),'brass')

def parapet(w):
    b.box((0,-.49,3.097),(w,1.3,.091),'wood')
    for v,d,h,c in ((2.877,.231,.287,'leather'),(2.726,.263,.063,'gold'),(3.021,.247,.052,'gold'),(3.141,.309,.078,'honey'),(3.224,.117,.042,'gold'),(3.786,.169,.073,'leather'),(3.841,.134,.043,'lightgold')):
        b.box((0,-1.081,v),(w,d,h),c)
    m=round(w/.241)
    for i in range(m+1):
        x=w*(i/m-.5)
        if i%5==0:
            b.box((x,-1.084,3.5),(.119,.121,.727),'honey')
            b.star((x,-1.152,2.885),.088,'gold')
            cylinder(x,-1.084,3.732,.099,.126,'gold',6)
            b.ball((x,-1.084,3.899),.072,'gold',7,4)
        else:
            b.lathe((x,-1.084,3.236),[(0,.052),(.168,.021),(.341,.063),(.432,.021),(.547,.051)],'brass',5,False)

def ceiling_lantern():
    # Concentric zodiac rings leave the central aisle and camera clear.
    with b.at((0,4.46,3.703)):
        cylinder(0,0,.42,.029,2.31,'gold',8)
        for i,z in enumerate((.707,1.003,1.719)):
            b.lathe((0,0,z),[(0,.101),(.069,.169),(.132,.101)],'gold',12)
        for j,(angle,r) in enumerate([((.253,.146,.079),1.226),((.318,-.697,.27),.864),((1.121,.234,.817),.473),((.077,1.198,2.24),.473),((1.56,.061,.24),.473),((0,0,0),.472)]):
            with b.at(rot=angle):
                b.ring((0,0,0),r,.028,'gold',n=30,sides=5)
                b.ring((0,0,0),r+.014,.016,'FFF1B9',n=30,sides=4)
                if j<2:
                    for i,a in circle(7):
                        b.ball((r*cos(a),r*sin(a),0),.056,'FFF1B9',7,4)
        b.star((0,0,0),.441,'FFF1B9')
        b.star((0,-.077,0),.232,'lightgold')
        b.lathe((0,0,-.764),[(0,.016),(.227,.099),(.346,.047)],'gold',10)
        b.star((0,0,-.808),.161,'FFF1B9')
    b.finish('Reading • illuminated solar system',(0,4.46,3.703))

def lamp(x,y,z):
    with b.at((x,y,z)):
        cylinder(0,0,0,.108,.071,'brass',8)
        cylinder(0,0,.051,.031,.218,'gold',8)
        b.lathe((0,0,.177),[(0,.054),(.152,.103),(.263,.039),(.356,.007)],'FFF1B9',8)
        b.lathe((0,0,.439),[(0,.137),(.069,.041),(.148,.02)],'gold',8)
        for s in (-1,1):
            b.tube([(0,0,.151),(.126*s,0,.292),(.126*s,0,.462)],.018,'gold',4)

def pedestal(x,y):
    with b.at((x,y,0)):
        b.lathe((0,0,.11),[(0,.303),(.076,.303),(.175,.208),(.283,.162),(.682,.124),(.825,.231),(.913,.32)],'leather',8)
        for v in (.266,.749,.833):cylinder(0,0,v,.194,.04,'gold',9)
        b.box((0,0,1.022),(.881,.463,.113),'wood')
        b.box((0,0,1.088),(.875,.45,.042),'gold')
        # Fanned open grimoire with stitched celestial bindings.
        with b.at((0,0,1.292),(.501,0,0)):
            for side in (-1,1):
                with b.at((side*.259,0,.048),(0,-side*.168,0)):
                    b.box((0,0,0),(.531,.638,.074),'royal')
                    b.box((0,0,.04),(.524,.62,.029),'gold')
                    b.box((0,0,.096),(.507,.581,.091),'white')
                    for j in range(5):b.box((0,j*.055-.147,.145),(.291-j*.01,.012,.005),'brass')
                    b.star((0,.164,.148),.086,'gold',4,False)
            b.tube([(0,-.313,.062),(0,.313,.062)],.044,'brass',7)

def reading_room():
    # The amber panes retain their warmth with the mobile lighting rig.
    for tint,power in [('FFF1B9',3.42),('FFE496',1.483),('FFD278',1.08),('FCB555',.572),('FFF3C9',2.075)]:
        shader=mat(tint).node_tree.nodes.get('Principled BSDF')
        shader.inputs['Emission Color'].default_value=linear(tint)
        shader.inputs['Emission Strength'].default_value=power
    b.box((0,4.5,.035),(8.54,6.9,.07),'wood')
    b.box((0,4.282,.085),(3.163,6.764,.035),'royal')
    for s in (-1,1):
        # Gilded carpet and surrounding parquet.
        for w in (1.396,1.453):
            b.box((s*w,4.262,.109),(.019,6.591,.009),'gold')
        for k in range(22):
            b.box((2.784*s,1.187+.298*k,.074),(2.369,.285,.011),'glaze' if not k%3 else 'chestnut')
            b.star((1.312*s,1.291+.284*k,.106),.061,'lightgold',4,False)
    b.ring((0,4.328,.106),1.176,.014,'gold',n=36,sides=5)
    b.star((0,4.328,.114),1.148,'gold',8,False)
    b.star((0,4.328,.132),.678,'violet',4,False)
    b.box((0,4.681,6.323),(8.239,6.617,.184),'midnight')
    for y in (1.967,4.403,6.923):
        b.box((0,y,6.216),(8.199,.257,.274),'leather')
        b.box((0,y,6.089),(8.031,.257,.034),'gold')
    for s in (-1,1):
        with b.at((3.889*s,4.71,0),(0,0,-s*pi/2)):
            for j in range(3):
                x=(j-1)*1.834
                with b.at((x,0,.109)):bookcase(1.823,2.553,6,j)
                with b.at((x,0,3.155)):bookcase(1.823,2.716,6,j+7)
                b.box((x,-.507,2.711),(1.83,.623,.134),'wood')
                b.box((x,-.51,5.987),(1.83,.666,.216),'wood')
            parapet(5.808)
            for k in range(4):
                x=(k-1.5)*1.833
                b.lathe((x,-.612,.112),[(0,.181),(.188,.168),(.311,.114),(2.131,.101),(2.374,.172),(2.564,.233)],'honey',8)
                for v in (.22,.422,2.335,2.576):cylinder(x,-.612,v,.151,.054,'gold',9)
                b.box((x,-.732,1.569),(.217,.448,.057),'brass')
                lamp(x,-.866,1.584)
        for y in (2.775,5.153):
            # Wood fan vaults rise towards the coffered ceiling.
            b.tube([(3.273*s,y,4.054),(3.167*s,y,4.724),(2.692*s,y,5.497),(1.891*s,y,5.893),(0,y,6.317)],.093,'brass',7)
    b.finish('Reading • gallery and bookshelves',(0,4.603,0))
    # Golden terminal window and a pair of curved return balconies.
    for s in (-1,1):
        # Corner panelling conceals the rounded tower backs inside the gallery.
        with b.at((3.427*s,6.935,0),(0,0,-s*pi/4)):
            b.box((0,0,3.22),(1.816,.36,6.246),'glaze')
            b.box((0,-.239,3.21),(.956,.083,6.265),'leather')
            lancet(0,-.304,3.583,.649,2.291,0,True)
            for dx in (-.616,.616):
                cylinder(dx,-.259,.034,.097,6.172,'brass',7)
            for z in (2.702,3.136,5.948):
                b.box((0,-.23,z),(1.806,.243,.114),'honey')
        with b.at((2.623*s,7.472,0)):
            with b.at((0,0,.113)):bookcase(2.33,2.576,6,13)
            parapet(2.611)
            lancet(0,-.088,3.341,1.794,2.646,1,True)
        with b.at((1.311*s,7.489,0)):
            b.box((0,-.356,3.126),(.198,.682,6.303),'leather')
            for z in (.144,.428,2.618,3.081,5.852):
                b.box((0,-.36,z),(.231,.764,.096),'gold')
            lamp(0,-.757,1.633)
    lancet(0,7.61,.538,2.212,2.819,2,True)
    lancet(0,7.618,3.508,1.633,2.574,1,True)
    for z in (.283,3.429,6.031):b.box((0,7.421,z),(2.668,.461,.107),'leather')
    b.tube([(1.445*cos(j*pi/18),6.598,2.132+1.41*sin(j*pi/18)) for j in range(19)],.09,'leather',6)
    b.tube([(1.446*cos(j*pi/18),6.51,2.166+1.41*sin(j*pi/18)) for j in range(19)],.029,'gold',5)
    for s in (-1,1):
        b.box((s*1.832,1.431,1.662),(.182,.232,3.261),'ivory')
        b.box((s*1.739,1.431,1.662),(.029,.117,3.241),'gold')
        for z in (.27,2.91,3.243):
            b.box((s*1.787,1.437,z),(.163,.382,.112),'stone')
        for z in (1.842,4.639):
            b.star((1.278*s,7.061,z),.217,'gold')
    pedestal(0,7.471)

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
    b.finish('Reading • observatory study',(0,4.603,0))
    ceiling_lantern()

def royal_standard(x,y,z,scale=1):
    # A curved seam and separate gold braid keep the pennant legible edge-on.
    with b.at((x,y,z),scale=scale):
        body=[]
        for j in range(7):
            row=[]
            for i in range(11):
                u=(i-5)*.1
                v=-j*.388-((1-abs(u)*2)*.461 if j==6 else 0)
                row.append((u,.049*sin(14.08*u+.12*j)-.021*j,v))
            body.append(row)
        b.grid(body[::-1],'royal',True,False,False)
        b.tube(body[0],.027,'gold',5)
        b.tube(body[-1],.027,'gold',5)
        for s in (-1,1):
            b.tube([row[-1 if s>0 else 0] for row in body],.026,'gold',5)
            b.tube([(s*.624,0,0),(0,0,.269)],.021,'gold',5)
            b.ball((s*.657,0,0),.061,'gold',7,5)
            filigree([(s*.473,-.034),(0,-.27)],-.079,.017)
            filigree([(s*.459,-2.082),(0,-2.418)],-.154,.012)
            b.star((s*.223,-.167,-2.261),.079,'gold')
            b.star((s*.096,-.191,-2.152),.043,'lightgold')
        b.tube([(-.677,0,0),(.677,0,0)],.032,'gold',6)
        finial(0,0,.139,.644)
        b.star((0,-.106,-1.074),.389,'gold')
        b.star((0,-.203,-1.074),.16,'lightgold')
        for h,size in [(-.404,.091),(-1.624,.079),(-2.402,.112)]:
            b.star((0,-.169,h),size,'gold')

def arcade(s):
    # A pair of open vaulted galleries link the outer observatories to the
    # academy. The outer pier sits inboard of the path to the northern bridge.
    for i in range(3):
        x=s*(5.45+i*1.825)
        with b.at((x,1.33,0)):
            b.lathe((0,0,0),[(0,.223),(.313,.223),(.414,.163),(.47,.145),(2.549,.119),(2.641,.188),(2.756,.231),(2.904,.246)],'white',10)
            for z,r in ((.294,.229),(.529,.147),(2.517,.144),(2.761,.249)):
                cylinder(0,0,z,r,.068,'gold',9)
            b.box((0,0,2.846),(.512,.489,.098),'ivory')
            b.box((0,0,4.411),(.263,.332,.926),'ivory')
            b.box((0,0,4.871),(.352,.406,.094),'gold')
            finial(0,0,4.881,.698 if i<2 else 1)
            b.star((0,-.22,4.071),.156,'gold')
        if i==2:continue
        with b.at((x+.9125*s,1.33,0)):
            for k in range(12):
                a=pi*k/12
                points=[(r*cos(u),2.799+1.121*r*sin(u)) for u,r in [(a,.831),(a,1.013),(a+pi/12,1.013),(a+pi/12,.831)]]
                relief(points,-.179-k*.00042,.217+k*.00042,'ivory' if k%2 else 'FAE5CD')
                # Adjacent vaults meet at the column centre. Trim their capitals
                # to the bay width so the two front faces cannot overlap.
                p,q=[(max(-.9125,min(.9125,x)),z) for x,z in points[1:3]]
                if p[0]>q[0]:
                    relief([q,p,(p[0],4.018),(q[0],4.018)],-.118,.536,'ivory')
            for radius,c in ((.846,'gold'),(.996,'white')):
                b.tube([(radius*cos(j*pi/18),-.182,2.799+1.121*radius*sin(j*pi/18)) for j in range(19)],.037,c,5)
            for h,d,t,c in [(3.989,1.396,.128,'white'),(4.072,.502,.061,'gold'),(4.177,.441,.119,'ivory'),(4.654,.279,.099,'white'),(4.711,.281,.051,'gold')]:
                b.box((0,.491 if d>1 else 0,h),(1.849,d,t),c)
            for j in range(7):
                b.lathe((.213*(j-3),0,4.209),[(0,.076),(.108,.043),(.218,.077),(.354,.038),(.432,.066)],'white',6)
            b.tube([(0,.016,3.757),(0,.016,3.569)],.014,'gold',4)
            b.lathe((0,.016,3.317),[(0,.044),(.233,.106),(.277,.033)],'FFF1B9',7)
            b.lathe((0,.016,3.55),[(0,.144),(.096,.018)],'gold',7)
    b.finish('Arcade '+('East' if s>0 else 'West'),(s*7.275,1.33,0))

def building():
    b.col=collection('10 · Academy / Facade')
    facade()
    shell()
    for s in (-1,1):arcade(s)
    b.col=collection('11 · Towers and armillary')
    for i,(x,y,r,h) in enumerate([(-4.61,1.92,1.21,7.86),(4.61,1.92,1.21,7.86),
              (-4.01,7.48,1.04,9.39),(4.01,7.48,1.04,9.39),(-7.27,3.86,1.23,5.02),(-6.04,6.43,.74,6.73)]):
        with b.at((x,y,0)):
            turret(r,h,'blue' if i%3!=1 else 'royal',i in (0,1,4),i<2)
        b.finish('Spire %02d'%i,(x,y,0))
    crown()
    orrery()
    observatory()
    b.col=collection('12 · Library')
    reading_room()

def trees(x,y,s,bloom=False):
    # Layer the canopy: knotted branches, dark undergrowth and sunlit blossom sprays.
    with b.at((x,y,0),(0,0,rng.uniform(-.4,.4)),s):
        if not bloom:
            cylinder(0,0,.02,.156,1.52,'wood',7)
            for j in range(4):
                shape=[(.029,.5),(.48,.41),(1.43,.023)]
                b.lathe((0,0,.31+j*.58),shape,['darkgreen','pine','moss','leaf'][j],8,phase=j*.3)
                for k,a in circle(8):
                    p=(.42*cos(a),.42*sin(a),.36+j*.58+rng.random()*.22)
                    twig(p,(cos(a)*-.24,sin(a)*-.24,.61),.215,'pine' if j<2 else 'leaf')
            return
        colors={True:['A33665','rose','pink','shell','white'],'autumn':['963727','DB4720','orange','FFB124','FFE55C'],
                'lilacs':['61368A','violet','iris','lavender','silk']}[bloom]
        b.tube([(0,0,0),(-.09,.04,.41),(.13,.09,1.24),(-.08,0,1.82),(.23,.28,2.43),(.27,.43,3.17)],
               [.28,.198,.16,.13,.09,.035],'bark',8)
        for k,a in circle(5):
            b.tube([(0,0,.56),(.11*cos(a),.11*sin(a),.17),(.53*cos(a+.1),.53*sin(a+.1),.012)],[.109,.139,.044],'wood',5)
        big=bloom is True
        for j in range(10 if big else 6):
            a=j*2.39996
            rr=(1.441-.093*j)*rng.uniform(.79,1.27)
            k=1.22+.121*j
            tip=V((rr*cos(a),rr*sin(a),k+1.168+.322*cos(a*4)))
            branch=tip+V((-.43*cos(a+.27),-.43*sin(a+.27),-.65))
            b.tube([(.09,0,k),(rr*.29*cos(a-.2),rr*.29*sin(a-.2),k+.13),branch,tip],
                   [.094,.081,.053,.021],'wood',5)
            for d in (-1,0,1):
                mid=tip+V((.51*cos(a+d*1.41),.51*sin(a+d*1.41),d*.23+rng.random()*.12))
                b.tube([branch,mid-V((0,0,.24)),mid],[.046,.031,.017],'bark',4)
                tuft(mid,(.63,.57,.411),colors[1],colors[2])
                for w in range(12 if big else 6):
                    v=w*2.4
                    zz=rng.uniform(-.67,1)
                    edge=math.sqrt(1-zz*zz)*rng.uniform(.75,1.1)
                    off=V((.62*cos(v)*edge,.58*sin(v)*edge,.38*zz))
                    sprig=mid+off
                    tint=rng.choice(colors[1:3] if zz<-.1 else colors[2:4])
                    tuft(sprig,(.259,.281,.188),tint,colors[3])
                    if big:
                        p=sprig+off*.31
                        floret(p,rng.uniform(.071,.143),rng.choice(colors[2:]),(.6*off.x,-.761+.45*off.y,.439+zz),5)
                        q=sprig+V((.119,-.11,.119))
                        twig(q,(off.x*.36,-.19,.084),.087,colors[3])
        # Fine translucent-looking points on the silhouette.
        for j in range(38 if big else 11):
            a=j*2.4
            p=(rng.uniform(1.5,2.18)*cos(a),rng.uniform(1.26,2.17)*sin(a),rng.uniform(1.89,3.13))
            floret(p,rng.uniform(.055,.118),colors[3],(.1,-1,.44),5)

def tuft(p,r,c,top=None):
    """Low cost pentagonal foliage cluster, distinct crown and shade for distant views."""
    x,y,z=p
    w,d,h=r
    rim=[]
    for i,a in circle(5):
        v=rng.uniform(.8,1.19)
        rim.append((x+v*w*cos(a),y+v*d*sin(a),z+h*rng.uniform(-.44,.3)))
    faces=[((i+1)%5,i,5) for i in range(5)]+[(i,(i+1)%5,6) for i in range(5)]
    b.add(rim+[(x,y,z-h),(x+w*.19,y,z+h)],faces,c,True)
    if top:b.colors[-5:]=[top]*5

def twig(p,delta,w,c):
    v=V(delta)
    dir=V((-v.y,v.x,.03)).normalized()*w
    p=V(p)
    a=p+v*.43
    b.add([p,a-dir,p+v,a+dir,a+V((0,0,.056))],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],c,True)

def floret(p,r,c,normal=(0,-.7,.73),n=6,pollen='lightgold'):
    """A folded rosette with warm pollen; orient to the growing direction."""
    axis=V(normal).normalized()
    u=axis.orthogonal().normalized()*r
    v=axis.cross(u)
    p=V(p)
    vs=[p+axis*r*.198]
    for i,a in circle(n):
        vs.append(p+.36*(u*cos(a)+v*sin(a)))
        vs.append(p+axis*r*.25+u*cos(a+pi/n)+v*sin(a+pi/n))
    b.add(vs,[(1+2*i,2+2*i,1+2*((i+1)%n)) for i in range(n)],c)
    b.add(vs,[(0,1+2*i,1+2*((i+1)%n)) for i in range(n)],pollen,True)

def bouquet(x,y,z,r,colors=('rose','pink','shell'),detail=False):
    tuft((x,y,z),(r,r*.84,r*.73),'darkgreen','moss')
    for j in range(9 if detail else 4):
        a=j*2.401
        f=(.95-j*.067)
        p=(x+cos(a)*r*f,y+sin(a)*r*f,z+(.57-.38*f)*r)
        twig(p,(cos(a)*.63*r,sin(a)*.63*r,r*rng.uniform(.34,.79)),r*.23,rng.choice(['pine','moss','leaf','lime']))
        g=V(p)+V((.04,-.03,r*rng.uniform(.31,.77)))
        floret(g,r*rng.uniform(.23,.412),rng.choice(colors),(.42*cos(a),.74*sin(a)-.52,.70),5)
        if detail and j%5==0:
            b.tube([p,g],[.015,.008],'darkgreen',3)
            floret(g+V((.106,.061,.104)),.17*r,'white',(0,-1,.37),5,'sun')

def vine(x,y,z,extent,sway=.13,c='pink'):
    depth=max(4,int(extent/.232))
    for j in range(depth):
        t=j/depth
        h=extent*t
        r=(1-t*.77)*.27
        p=V((x+sway*sin(t*9.59),y+.05*sin(j*2.12),z-h))
        tuft(p,(r,r*.69,r*1.38),'darkgreen','moss')
        for s in [-1,1]:
            twig(p,(s*r*1.24,-r*.82,-r*1.29),r*.58,rng.choice(['pine','leaf','lime']))
        if j%3==0:
            floret(p+V((-.038,-r*.767,.019)),.76*r,rng.choice([c,c,'shell']),(0,-1,.23))

def cascade(x,y,r,angle,h=7.2):
    # Irregular, forked ribbons and a narrow cascade of bubbles, from pool lip to cloud surface.
    with b.at((x,y,0),(0,0,angle),r):
        b.lathe((0,.86,.016),[(0,1.54,1.58),(.043,1.61,1.7),(.072,1.57,1.65)],'water',22)
        for i in range(17):
            width=rng.uniform(.063,.168)
            px=(i-8)*.143
            q=rng.uniform(-.08,.08)
            length=h*rng.uniform(.57,1.12)
            colors=['64CFF1','7BD8F1','95EDFA','water','4BAFEA','C1F5FF']
            pts=[(px,.62,.096),(px,-.62,.107),(px,-1.04,.056),(px,-1.39,-.094),
                 (px+q,-1.613,-.443),(px+q,-1.74+q,-.779),(px+q*1.5,-1.89,-length*.46),
                 (px+q*1.9,-1.94,-length*.81),(px+q*2.3,-1.99,-length)]
            b.tube(pts,[width,width,width*1.049,width*1.11,width,width,width*.91,width*.379,.009],rng.choice(colors),5)
            if i%3==0:
                b.tube([(u,v-.115,w+.086) for u,v,w in pts[:7]],[.017,.011,.032,.017,.026,.013,.004],'foam',4)
            for j in range(4):
                p=(px+rng.uniform(-.115,.115),rng.uniform(-1.41,-1.089),rng.uniform(.037,.218))
                w=rng.uniform(.043,.123)
                tuft(p,(w,w,w),'foam')
            for j in range(3):
                v=rng.uniform(.017,.053)
                tuft((px,-2+rng.uniform(-.14,.095),-rng.uniform(.34,length)),(v,v,v*1.69),'foam')


def chandelier(x,y,h=1.7):
    b.lathe((x,y,0),[(0,.159),(h-.156,.086),(h-.094,.198),(h-.049,.318),(h,.318)],'brass',6)
    b.lathe((x,y,h),[(0,.179),(.378,.25),(.553,.199)],'lightgold',7)
    b.lathe((x,y,h+.528),[(0,.337),(.043,.337),(.217,.067)],'blue',7)
    cylinder(x,y,h+.522,.336,.037,'gold',7)
    b.star((x,y-.243,h+.286),.102,'gold')
    b.star((x,y,h+.782),.135,'gold')
    for j,a in circle(4):
        b.tube([(x+.177*cos(a),y+.177*sin(a),h),(x+.254*cos(a),y+.254*sin(a),h+.514)],.027,'brass',4)

def lantern(x,y,mult=1):
    with b.at((x,y,0),scale=mult):
        b.lathe((0,0,0),[(0,.29),(.126,.3),(.212,.228),(1.04,.217),(1.142,.313)],'ivory',8,False)
        for z in (.176,.931,1.104):cylinder(0,0,z,.258,.051,'gold',8)
        b.star((0,-.22,.56),.169,'gold')
        chandelier(0,0,1.38)

def fountain():
    b.lathe((0,0,.119),[(0,1.39),(.08,1.45),(.32,1.48),(.38,1.43)],'ivory',24)
    cylinder(0,0,.529,1.346,.029,'water',24)
    for h,r in [(.42,1.46),(.54,1.39),(1.47,.71)]:
        b.ring((0,0,h),r,.056,'gold',n=24,sides=5)
    b.lathe((0,0,.22),[(0,.371),(.425,.45),(.613,.22),(.861,.141),(1.19,.768),(1.256,.721)],'ivory',12)
    cylinder(0,0,1.471,.62,.031,'aqua',18)
    b.lathe((0,0,1.461),[(0,.31),(.133,.26),(.54,.098),(.64,.19)],'gold',12)
    b.star((0,0,2.34),.364,'gold')
    b.star((0,-.07,2.34),.21,'aqua')
    for j,a in circle(8):
        with b.at(rot=(0,0,a)):
            b.curve([(0,.084,1.85),(0,.416,2.02),(0,.51,1.962),(0,.65,1.74),(0,.761,1.516),(0,1.053,1.309),(0,1.228,.49)],
                    [.055,.031,.027,.019,.044,.054,.093],'sky',4,2)
            tuft((0,1.241,.536),(.153,.136,.149),'foam')

def pavilion():
    cylinder(0,0,.10,1.49,.086,'ivory',16)
    cylinder(0,0,.181,1.373,.091,'gold',16)
    cylinder(0,0,.26,1.321,.072,'white',16)
    for k,a in circle(8):
        with b.at(rot=(0,0,a+pi/8)):
            b.lathe((1.18,0,.312),[(0,.168),(.215,.161),(.23,.093),(1.491,.079),(1.53,.151),(1.72,.15)],'ivory',8)
            for z in (.52,1.73,1.91):cylinder(1.18,0,z,.116,.061,'gold',8)
            if k%2:vine(1.15,0,2.148,.79,.05)
    b.lathe((0,0,1.924),[(0,1.34),(.121,1.45),(.208,1.407)],'gold',20)
    b.lathe((0,0,2.109),[(0,1.379),(.159,1.17),(.693,.526),(.792,.219)],'blue',16)
    for k,a in circle(8):
        b.tube([(r*cos(a),r*sin(a),z) for r,z in [(1.397,2.117),(1.201,2.28),(.547,2.805),(.231,2.902)]],.027,'lightgold',5)
    cylinder(0,0,2.862,.219,.197,'gold',12,.127)
    b.star((0,0,3.217),.228,'gold')
    b.tube([(0,0,2.13),(0,0,1.68)],.027,'brass',5)
    b.star((0,0,1.41),.337,'aqua')
    for j,a in circle(12):
        bouquet(1.36*cos(a),1.36*sin(a),.244,.306,['pink','white','rose'])

def mosaic(z,r,segments,rows,inner=0,colors=('F4D7BE','FFE6C4','EACBB4','FBE0D3')):
    # Sun-baked pavers with thin joint lines.
    for k in range(rows):
        lo=inner+(r-inner)*k/rows+.012
        hi=inner+(r-inner)*(k+1)/rows-.009
        for i,a in circle(segments):
            t=a+(k%2)*pi/segments
            e=.013/hi
            start=t+e;end=t+TAU/segments-e
            b.add([(x*cos(theta),x*sin(theta),z) for x,theta in [(lo,start),(hi,start),(hi,end),(lo,end)]],[(0,1,2,3)],rng.choice(colors))

def garden():
    b.col=collection('13 · Court and terraces')
    with b.at((0,-3.22,0)):
        cylinder(0,0,.018,5.95,.024,'stone',60)
        mosaic(.052,5.95,40,5,2.87)
        for r,c in [(3.847,'stone'),(3.48,'white'),(2.82,'blue'),(2.58,'royal')]:
            cylinder(0,0,.047,r,.014+(4-r)*.011,c,52)
            b.ring((0,0,.09),r,.043,'gold',n=48,sides=5)
        mosaic(.087,3.42,24,1,2.86,['ivory','white'])
        mosaic(.092,2.51,32,4,.31,['4056A0','445EB0','395198'])
        b.star((0,0,.105),2.49,'lightgold',8,False)
        b.star((0,0,.132),2.23,'gold',4,False)
        b.star((0,0,.161),.73,'aqua',4,False)
        for i,a in circle(16):
            b.star((3.181*cos(a),3.181*sin(a),.104),.205,'gold',vertical=False)
            if i%2==1:b.star((1.97*cos(a),1.97*sin(a),.102),.117,'white',vertical=False)
    for sign in (-1,1):
        for back in (-1,1):
            route=[(0,-4.5),(3.63*sign,-4.59),(7.63*sign,-5.042),(10.16*sign,-6.776)] if back==-1 else [(0,-4.5),(4*sign,-4.61),(8.48*sign,-3.1),(10.42*sign,.19),(10.14*sign,4.57),(9.792*sign,6.54)]
            for p,q in zip(route,route[1:]):
                length=hypot(p[0]-q[0],p[1]-q[1])
                for j in range(round(length/.736)):
                    t=j/round(length/.736)
                    x=p[0]+(q[0]-p[0])*t;y=p[1]+(q[1]-p[1])*t
                    if hypot(x,y+3.22)>5.37:
                        with b.at((x,y,.031+.003*back+j*.00045),(0,0,atan2(q[1]-p[1],q[0]-p[0]))):
                            for k in [-1,0,1]:
                                b.box((0,.705*k,0),(.714,.694,.063),rng.choice(['F4D7BE','FBE0D3','ivory']))
                            for k in [-1,1]:b.box((0,.97*k,.034),(.726,.059,.009),'gold')
    for j in range(5):
        for i in range(-3,4):
            x=i*.817;y=-8.99-.766*j
            if hypot(x,y+3.22)>5.78:
                b.box((x,y,.019),(.801,.746,.05),rng.choice(['FBE0D3','F4D7BE','ivory']))
        for s in (-1,1):
            x=s*(2.85+.126*j)
            with b.at((x,y,0),(0,0,s*.162)):
                for z in (.135,.737):b.box((0,0,z),(.21,.782,.171),'ivory')
                b.box((0,0,.836),(.209,.781,.029),'gold')
                for yy in (-.193,.193):
                    b.lathe((0,yy,.155),[(0,.124),(.223,.051),(.424,.094),(.514,.084)],'white',6)
            bouquet(x+s*.361,y,.378,.433,['iris','violet','lavender','white'] if j%2 else ['rose','pink','shell'],True)
            bouquet(x-s*.244,y,.214,.291,['pink','hot','white'],True)
            if j==3:lantern(x,y,.944)
    b.finish('Compass courtyard',(0,-3.22,0))
    for s in [-1,1]:
        trees(s*6.25,-1.68,1.013,True)
        for j in range(2):trees(s*(9.98-j*.862),1.33+j*2.3,.823+.173*(j%2))
        for j in range(10):
            x=s*(2.97+j*.355);y=-.16-.115*sin(j)
            bouquet(x,y,.364,.427 if j%3==0 else .359,['pink','hot','white','rose'] if j%3 else ['iris','violet','silk'],True)
        for i,a in circle(13):
            x=s*(6.25+.87*cos(a));y=-1.68+.87*sin(a)
            bouquet(x,y,.239,.391,['pink','sun','white'] if i%3 else ['lavender','violet','iris'],True)
        for x0,y0,r,h,span in [(4.61,1.92,1.34,4.11,2.39),(7.12,3.8,1.879 if s>0 else 1.47,4.88 if s>0 else 4.55,2.31)]:
            for i in range(14):
                a=i/13*span-span*.5
                x=s*(x0+sin(a)*r);y=y0-cos(a)*r
                bouquet(x,y,h+.062*sin(i),.286,['pink','rose','shell','white'])
                if i in (9,11,12):
                    vine(x,y-.119,h,.855 if i!=11 else 2.39,.074)
        for x,y in [(2.71,-.91),(4.5,-3.51),(2.85,-8.61)]:
            lantern(s*x,y,.87)
            for i,a in circle(6):bouquet(s*x+.287*cos(a),y+.29*sin(a),.139,.197,['lavender','white','rose'])
        for j in range(5):
            bouquet(s*(4.31+j*.425),-8.26+.11*j,.27,.394,['iris','violet','white','shell'],True)
        for j in range(14):
            a=j*2.4
            r=rng.uniform(1.33,2.93)
            x=s*(6.19+r*cos(a));y=min(-.36,-1.67+r*sin(a))
            # Fallen blossoms catch the light on the paved walk.
            floret((x,y,.082),rng.uniform(.036,.079),rng.choice(['shell','pink','white']),(0,0,1),5)
        b.finish('Orchard '+str(s),(s*6.25,-1.68,0))
        cascade(s*5,-11.41,1,s*.42,9.152)
        b.finish('Waterfall '+str(s),(s*5,-11,0))
        with b.at((s*5,-10.81,0)):
            if s>0:pavilion()
            else:fountain()
        b.finish('Stargazer gazebo' if s>0 else 'Celestial fountain',(s*5,-10.81,0))
    # A garden parapet with a pale double balustrade.
    for i,a in circle(80):
        if abs(13*cos(a))>3 or sin(a)>0:continue
        with b.at((12.41*cos(a),12.41*sin(a),0),(0,0,a+pi/2)):
            for z in (.113,.898):b.box((0,0,z),(1.005,.22,.133),'ivory')
            for dx in (-.36,0,.36):
                b.lathe((dx,0,0),[(.162,.116),(.361,.062),(.484,.096),(.79,.063),(.86,.112)],'white',6)
            bouquet(0,-.22,.49,.412,['lavender','pink','shell','rose'])
            bouquet(0,.4,.237,.367,['pink','hot','white'],True)
    b.finish('Southern balustrade',(0,-12.5,0))


def palm(x,y,h):
    bend=rng.uniform(-.66,.66)
    b.tube([(x,y,0),(x-bend*.24,y,h*.36),(x+bend*.14,y,h*.71),(x+bend,y,h)],
           [.168,.123,.123,.107],'leather',6)
    for k,a in circle(9):
        with b.at((x+bend,y,h),(0,0,a)):
            tip=rng.uniform(-.451,.238)
            n=1.286+.318*sin(a)
            verts=[]
            for j in range(5):
                t=j*.25
                w=(.029+.256*sin(pi*t))
                z=1.92*t*(1-t)+tip*t
                verts.extend([(t*n,-w,z-.086),(t*n,0,z),(t*n,w,z-.086)])
            b.add(verts,[(3*j+i,3*j+3+i,3*j+4+i,3*j+1+i) for j in range(4) for i in range(2)],
                  ['moss','leaf','pine'][k%3],True)
            for i in range(3):
                twig((.32+i*.29,0,.41+tip*(.26+i*.24)),(.34,.32,-.287),.119,'moss')

def crystal(x,y,z,h,c):
    with b.at((x,y,z),(rng.uniform(-.27,.27),rng.uniform(-.39,.39),0),h):
        b.lathe((0,0,0),[(0,.11),(.143,.188),(.714,.157),(.987,.003)],c,5,False)
        b.add([(-.15,0,.61),(-.091,-.133,.7),(-.013,-.016,.943)],[(0,1,2)],'silk')
        b.star((.024,-.181,.61),.084,'white')

def isle(r,theme):
    land={'Desert':'sand','Stars':'lavender','Academy':'moss','Wind':'leaf','Memory':'moss'}[theme]
    hot=theme=='Desert'
    academy=theme=='Academy'
    colors=(['honey','D9904D','stone','D97149','AC5E46'] if hot else
            ['605375','6F5A77','987575','756075','856B73','AC836D','slate','rock'])
    # A jagged stone shelf, individual hanging buttresses and displaced cliff facets.
    b.lathe((0,0,0),[(-1.064*r,.012*r),(-.619*r,.629*r),(-.152*r,.921*r),(-.23,r)],colors[0],23,False)
    count=45 if academy else 32
    for j,a in circle(count):
        with b.at(rot=(0,0,a)):
            h=r*rng.uniform(.51,.977)
            rr=r*rng.uniform(.953,1.041)
            w=r*pi/count*rng.uniform(1.18,1.86)
            n=6
            rows=[]
            drift=rng.uniform(-.107,.042)
            for x,z,rad in [(.61*r,-h,.049),(.833*r,-h*.531,.779),(rr-w*.63,-1.32,.96),(rr-w*.57,-.43,.92),(rr-w*.622,-.073,.791)]:
                phase=rng.uniform(-.172,.387)
                rows.append([(x+cos(t+phase)*w*.754*rad*rng.uniform(.92,1.21),sin(t+phase)*w*rad*rng.uniform(.81,1.1)+z*drift,z*(1+rng.uniform(-.173,.19))) for k,t in circle(n)])
            b.grid(rows,rng.choice(colors),False)
            if j%2==0 and not hot:
                with b.at((rr-.45,0,-1.343),(.08,pi+.31,0)):
                    crystal(0,0,0,rng.uniform(.677,1.984),rng.choice(['aqua','sky','lilac'] if theme=='Stars' else ['slate','sky','rock']))
            if j%4!=1:
                v=max(r*1.018,rr+w*.313)
                length=rng.uniform(1.613,3.959)
                if not hot:
                    tuft((v-.044,0,-.241),(.451,w*.878,.536),'darkgreen','moss')
                    if sin(a)<-.45 or j%4==3:
                        with b.at((v+.109,0,0),(0,0,pi/2)):
                            vine(0,0,-.16,length,.17,rng.choice(['iris','shell','pink','sun']))
                else:
                    for i in range(3):
                        twig((rr-.37,.119*i,.01),(.257,.168*(i-1),.451),.119,'moss')
    b.lathe((0,0,0),[(-.591,.992*r),(-.328,1.014*r),(-.121,1.018*r),(0,r)],land,55)
    # Keep every causeway and the approaches to the four activity entrances open.
    if not academy:
        colors={'Desert':['sun','orange','white'],'Wind':['iris','white','violet'],'Memory':['orange','red','sun'],'Stars':['silk','lilac','iris']}[theme]
        for j,a in circle(40):
            x,y=cos(a)*r*.935,sin(a)*r*.935
            if abs(x*16-(1 if theme in ('Wind','Stars') else -1)*y*24)<61 and (x>0)==(theme in ('Memory','Wind')):continue
            if theme=='Stars' and (j%11==0 or j==24):
                for k in range(3):
                    crystal(x+k*.33,y,-.021,rng.uniform(1.026,2.814),['iris','aqua','lilac'][k])
            elif hot:
                if j in [0,4,9,12,23,31,35]:palm(x,y,rng.uniform(1.841,3.32))
                else:
                    for k,t in circle(6):
                        twig((x,y,.035),(.431*cos(t),.554*sin(t),rng.uniform(.257,.682)),.161,rng.choice(['moss','leaf','pine']))
            else:
                bouquet(x,y,.241,.46,colors)
                if j%3==2:
                    bouquet(x+.38,y-.13,.171,.278,colors)
                if y>1.8 and theme=='Wind' and x<1 and j%3==0:trees(x,y,rng.uniform(.723,1.106))
                if j in (1,6,10,15,21) and theme=='Memory':trees(x,y,rng.uniform(.83,1.21),'autumn')
                if j in (3,7,13,17) and theme=='Stars':trees(x,y,rng.uniform(.741,1.03),'lilacs')
        cylinder(0,0,.011,3.69,.023,'stone',32)
        mosaic(.039,3.683,23,4,.08,['sandlight','ivory'] if hot else ['ivory','white','FBE0D3'])
        b.ring((0,0,.053),3.36,.036,'gold',n=40,sides=4)
        if theme in ('Memory','Stars'):
            x0=2.051 if theme=='Stars' else -2.051
            cascade(x0,-5.877,.738,.31 if x0>0 else -.31,6.2)
    else:
        for j,a in circle(85):
            x,y=cos(a)*12.574,sin(a)*12.574
            if abs(abs(x)*16-abs(y)*24)<71 or (y<0 and abs(x)<6.557):continue
            bouquet(x,y,.36,.562,['pink','shell','rose','white'] if j%3 else ['iris','lavender','white'])
            if j%3==1:trees(x,y,rng.uniform(.431,.886))
            if j%6==2:lantern(x*.926,y*.926,.82)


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
                        with b.at((x0,y0,1.17),scale=.77):
                            b.lathe((0,0,0),[(0,.128),(.401,.091),(.431,.212),(.922,.257)],'lightgold',6)
                            b.lathe((0,0,.922),[(0,.316),(.242,.045)],'royal',6)
                            b.star((0,0,1.217),.141,'gold')
                    else:
                        b.lathe((x0,y0,0),[(.164,.137),(.42,.076),(.615,.112),(.938,.071),(1.061,.108)],'white',5)
                for i in range(3):
                    offset=(i-1)*length/3
                    arch(offset,y0,-2.41,length/3,2.013,'ivory',None,.163,False)
                    b.star((offset+length/6,y0-.18,-.692),.287,'gold')
                for j in range(4):
                    x1=(j-1.5)*length/4
                    bouquet(x1,y0+.159*s,-.231,.331,['pink','white','rose'])
                    if j%2==1:vine(x1,y0+.173*s,-.244,.733,.141)
            for j in (-1,1):b.box((0,j*1.254,.079),(length,.057,.011),'gold')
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
    # Half-timbered granary and an independently pivoted mill wheel.
    with b.at((-3.11,-1.298,0)):
        b.box((0,0,1.081),(1.72,1.472,2.162),'ivory')
        for s in (-1,1):
            for side in (-1,1):b.box((s*.826,.749*side,1.129),(.158,.157,2.322),'leather')
            with b.at((s*.522,0,2.521),(0,.637*s,0)):
                b.box((0,0,0),(1.367,1.998,.121),'clay')
                for j in range(8):b.box((0,(j-3.5)*.267,.077),(1.388,.054,.061),'honey')
            b.add([(-.862,.743*s,2.155),(0,.743*s,2.924),(.862,.743*s,2.155)],[(2,1,0) if s<0 else (0,1,2)],'honey')
            for j in range(3):b.box((0,.752*s,.153+j*.952),(1.77,.18,.152),'wood')
        b.tube([(0,-.743,2.398),(0,-.795,2.398)],.214,'glass',12)
        b.ring((0,-.817,2.398),.225,.046,'brass',True,14,4)
        b.lathe((0,-2.261,.022),[(0,1.931,1.597),(.042,1.889,1.538)],'water',18)
        for j in range(9):
            x=rng.uniform(-1,1);y=rng.uniform(-3.19,-1.662)
            b.lathe((x,y,.069),[(0,.179),(.005,.169)],'leaf',6)
            if j%2:floret((x,y,.101),.131,'pink',(0,-.19,1),7)
        for i,a in circle(15):
            if sin(a)<.25:
                tuft((1.886*cos(a),-2.261+sin(a)*1.553,.073),(.318,.246,.163),rng.choice(['rock','stone','ivory']))
        for row in (-1,1):
            vine(row*.88,-.849,2.11,1.282,.057,'sun')
    b.finish('Wheat barn and lily pond',(-27.11,-15.298,0))
    with b.at((-3.11,-2.421,1.125)):
        for y in (-.203,.203):
            for r,rad,c in [(.911,.092,'wood'),(.817,.031,'gold')]:
                b.ring((0,y,0),r,rad,c,True,24,5)
        b.tube([(0,-.329,0),(0,.473,0)],.218,'brass',12)
        b.star((0,-.333,0),.17,'gold')
        for i,a in circle(16):
            with b.at(rot=(0,a,0)):
                b.box((0,0,.969),(.087,.501,.159),'leather')
                if i%2==0:b.box((0,0,.467),(.102,.218,.936),'wood')
    b.finish('Waterwheel',(-27.11,-16.421,1.125))
    for side in (-1,1):
        for j in range(7):
            for i in range(8):
                x=side*(1.477+.536*i)+rng.uniform(-.071,.071)
                y=-6.43+j*.55+rng.uniform(-.082,.082)
                if hypot(x,y+2)>6.296 or side<0 and hypot(x+3.11,y+3.559)<1.931:continue
                h=rng.uniform(.697,1.132)
                tall=not j%3 or side>0 and j>=4
                if tall:
                    b.tube([(x,y,0),(x+.055,y,h)],[.034,.018],'darkgreen',4)
                    nrm=(.44*sin(i),-.861,.69)
                    floret((x+.055,y,h),.283,'sun',nrm,13,'wood')
                    for u in (-1,1):twig((x,y,h*.409),(u*.249,-.118,.205),.154,'moss')
                    tuft((x,y,.191),(.239,.26,.228),'darkgreen','leaf')
                else:
                    tuft((x,y,.173),(.269,.253,.248),'darkgreen','moss')
                    for s in (-1,1):
                        b.lathe((x+s*.088,y,.325),[(0,.057),(.269,.107),(.49,.016)],rng.choice(['iris','violet','lilac']),5)
    for j in range(7):
        for side in (-1,1):
            x=1.193*side;y=-2.551-j*.594
            if j%3==0:cylinder(x,y,0,.061,.57,'leather',5)
            if j<6:
                for h in (.22,.43):b.box((x,y-.296,h),(.062,.599,.056),'honey')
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
                        b.ball((0,0,0),(.222,.068,.203),'white',7,4)
                    if not i%2:
                        with b.at((.54,-2.19,4.383),(-.71,0,0)):
                            b.ball((0,0,0),(.325,.086,.34),'white',7,4)
            for i,a in circle(6):
                with b.at(rot=(0,0,a)):
                    if i==0:arch(0,-1.905,.04,1.161,2.221,'leather','blue',.121)
                    else:
                        b.tube([(0,-1.69,1.295),(0,-1.771,1.295)],.45,'lightgold',12)
                        b.ring((0,-1.782,1.295),.461,.086,'leather',True,14,5)
                        b.box((0,-1.802,1.295),(.093,.074,.831),'ivory')
                        b.box((0,-1.802,1.295),(.846,.074,.093),'ivory')
            for j in range(6):
                a=(j//3*2-1)*(.559+(j%3)*.48)
                bouquet(1.94*sin(a),-1.94*cos(a),.191,.331,['sun','orange','white'])
                if j%3==1:vine(1.898*sin(a),-1.898*cos(a),2.672,1.311,.127,'sun')
            b.box((0,-1.994,1.06),(.049,.097,1.786),'leather')
            for s in (-1,1):
                b.ball((s*.134,-2.06,.941),.061,'gold',6,4)
                lantern(s*.879,-1.829,.62)
            b.star((0,-1.888,2.414),.219,'gold')
    for j in range(8):
        x=2.218+.977*cos(j*.8)
        y=-2.056+1.143*sin(j*.8)
        bouquet(x,y,.231,.338,['sun','white','orange'])
    with b.at((2.218,-2.056,0),scale=.578):fountain()
    b.finish('Mushroom reading rooms',(-24,16,0))


def pyramids():
    for x,y,r in [(0,1.47,1),(-3.56,-1.43,.418)]:
        with b.at((x,y,0),scale=r):
            # Course direction alternates to suggest cut sandstone without per-brick cubes.
            for i in range(13):
                w=5.12-i*.361
                z=i*.381
                b.lathe((0,0,z),[(0,w*.707),(.365,(w-.273)*.707),(.381,(w-.351)*.707)],'sandlight' if i%3 else 'sand',4,False,phase=pi/4)
                for k,a in circle(4):
                    with b.at(rot=(0,0,a)):
                        for j in range(-3,4):
                            u=(.5*(i%2)+j)*.756
                            if abs(u)<w*.5-.176:
                                b.add([(u+du,(-w+.273*t)*.5-.01,z+.365*t) for du,t in [(-.014,0),(.014,0),(.014,1),(-.014,1)]],[(0,1,2,3)],'D9904D')
            b.lathe((0,0,4.929),[(0,.635),(.335,.512),(.947,.009)],'gold',4,False,phase=pi/4)
            for i,a in circle(4):
                with b.at(rot=(0,0,a)):
                    b.add([(-.29,-.398,5.24),(.29,-.398,5.24),(0,-.067,5.816)],[(0,1,2)],'aqua')
                    b.tube([(-.29,-.402,5.24),(0,-.069,5.826),(.29,-.402,5.24)],.034,'lightgold',5)
            b.box((0,-2.318,1.057),(2.276,.879,2.131),'sandlight')
            for s in (-1,1):
                cylinder(s*.91,-2.841,.013,.164,1.978,'ivory',9)
                for h in (.094,1.702,1.901):cylinder(s*.91,-2.841,h,.211,.094,'gold',9)
                b.box((s*.959,-2.87,1.145),(.272,.315,.806),'teal')
                b.star((s*.959,-3.041,1.145),.142,'gold')
                b.tube([(0,-2.923,2.691),(s*1.267,-2.923,2.049)],.088,'gold')
            arch(0,-2.811,.058,1.384,1.959,'gold','teal',.085)
            b.star((0,-2.963,2.192),.348,'aqua')
            for j in range(5):b.box((0,-2.931-j*.143,.041),(1.741+j*.143,.147,.201-.039*j),'ivory')
    b.finish('Temple of the sun',(24,-16,0))
    # Oasis, stepped stepping stones, broken colonnade and ceremonial gateway.
    b.lathe((-.78,-4.083,.013),[(0,2.114,1.193),(.045,2.202,1.287)],'water',23)
    for i,a in circle(15):
        x=-.78+2.13*cos(a);y=-4.08+1.234*sin(a)
        tuft((x,y,.105),(.358,.257,.221),rng.choice(['sand','sandlight','stone']))
        if i%2:
            for j in range(4):
                twig((x,y,.153),(.121*(j-2),.257,.534+.132*sin(j)),.073,'moss')
    for j in range(6):
        cylinder(-.83+.237*sin(j*.732),-3.219-j*.409,.057,.231,.036,'ivory',7)
    for j in range(5):
        with b.at((4.546+.337*cos(j*1.411),-2.943+j*1.311,0)):
            h=[1.684,2.381,2.381,1.423,.778][j]
            b.lathe((0,0,0),[(0,.452),(.229,.45),(.304,.287),(h-.134,.193),(h,.341)],'sandlight',9,False)
            for z in (.318,h-.161):cylinder(0,0,z,.286,.118,'gold',9)
            if j==2:b.box((.141,-.654,2.413),(.678,2.029,.283),'ivory')
    with b.at((2.492,-4.238,0),(0,0,.381)):
        for s in (-1,1):
            cylinder(s*.823,0,0,.183,1.883,'ivory',9)
            for z in (.057,1.401,1.718):cylinder(s*.823,0,z,.241,.112,'gold',9)
        arch(0,0,.091,1.672,2.458,'gold',None,.106,False)
        b.lathe((0,.042,2.277),[(0,1.097,.53),(.133,.987,.487),(.396,.472,.228),(.577,.04,.026)],'teal',14)
        b.star((0,-.482,2.448),.268,'lightgold')
        b.star((0,-.551,2.439),.138,'aqua')
    b.finish('Sun gate and oasis',(24,-19.7,0))

def star_garden():
    for s in (-1,1):
        for j in range(4):
            x=s*(4.121+j*.31)
            y=.91-j*.739
            crystal(x,y,0,rng.uniform(1.21,3.183),rng.choice(['iris','aqua','lilac']))
            bouquet(x,y,.269,.442,['silk','iris','white'])
        x=4.644*s
        for j in range(3):
            with b.at((x-j*.328*s,1.946+j*.798,0)):
                b.lathe((0,0,0),[(0,.324),(.164,.321),(.221,.161),(1.904,.138),(2.088,.23)],'ivory',8)
                cylinder(0,0,1.732,.199,.086,'gold',8)
                if j!=2:b.tube([(0,0,2.088),(-.328*s,.798,2.088)],.183,'lavender',6)
                b.star((0,0,2.294),.257,'gold')
                vine(0,-.157,2.044,1.44,.089,'iris')
    cylinder(0,-3.668,.032,1.421,.018,'royal',22)
    b.ring((0,-3.668,.069),1.396,.045,'gold',n=24,sides=5)
    b.star((0,-3.668,.071),1.273,'gold',8,False)
    b.star((0,-3.668,.101),.953,'aqua',4,False)
    b.finish('Crystal court',(24,12.38,0))


def sky_studio(env):
    # Clouds are a render-only relief, under all the walkable islands.
    # Use separate seeds so adding another detail to an island won't move the cloud bank.
    from mathutils import noise
    def turbulence(x,y):
        value=0
        for i in range(5):
            p=V((x*.13*2.01**i,y*.129*2.01**i,.573+i))
            value+=abs(noise.noise(p,noise_basis='PERLIN_NEW'))*.53**i
        return value
    step=.613
    rows=[]
    for k in range(234):
        row=[]
        for i in range(215):
            x=(i-107)*step;y=(k-23)*step
            h=noise.noise(V((x*.058,y*.066,.69)),noise_basis='PERLIN_NEW')*5.38
            z=-21.68+h*1.29-turbulence(x,y)*4.26
            row.append((x,y,z))
        rows.append(row)
    b.grid(rows,'CFDEFF',True,False,False)
    cloud=b.finish('Cloud sea • render only')
    m=cloud.data.materials[0]
    nt=m.node_tree
    geo=nt.nodes.new('ShaderNodeNewGeometry')
    split=nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(geo.outputs['Position'],split.inputs[0])
    remap=nt.nodes.new('ShaderNodeMapRange')
    remap.inputs[1].default_value=-26.9
    remap.inputs[2].default_value=-18.1
    remap.inputs[3].default_value=.0
    remap.inputs[4].default_value=1
    nt.links.new(split.outputs[2],remap.inputs[0])
    ramp=nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color=linear('2E60C9')
    ramp.color_ramp.elements[1].color=linear('FFF7DE')
    for t,hexcode in [(0.293,'99AAEF'),(.664,'DEE0FF')]:
        ramp.color_ramp.elements.new(t).color=linear(hexcode)
    nt.links.new(remap.outputs[0],ramp.inputs[0])
    bs=nt.nodes.get('Principled BSDF')
    nt.links.new(ramp.outputs[0],bs.inputs['Base Color'])
    nt.links.new(ramp.outputs[0],bs.inputs['Emission Color'])
    bs.inputs['Emission Strength'].default_value=.331
    bs.inputs['Roughness'].default_value=.89
    # Camera rays see an azure-to-coral horizon. Diffuse bounces use a softer neutral light.
    world=bpy.context.scene.world.node_tree
    output=world.nodes.get('World Output')
    regular=world.nodes.get('Background')
    regular.inputs['Color'].default_value=(.446,.519,.91,1)
    regular.inputs['Strength'].default_value=.72
    lightpath=world.nodes.new('ShaderNodeLightPath')
    mix=world.nodes.new('ShaderNodeMixShader')
    bg=world.nodes.new('ShaderNodeBackground')
    bg.inputs['Strength'].default_value=1.38
    gradient=world.nodes.new('ShaderNodeValToRGB')
    s=gradient.color_ramp
    s.elements[0].color=linear('E7EBFF')
    s.elements[1].color=linear('305FE5')
    for t,col in [(.12,'FFDED8'),(.3,'8AB8FF'),(.59,'4586F4')]:s.elements.new(t).color=linear(col)
    texture=world.nodes.new('ShaderNodeTexCoord')
    split=world.nodes.new('ShaderNodeSeparateXYZ')
    world.links.new(texture.outputs['Normal'],split.inputs[0])
    invert=world.nodes.new('ShaderNodeMath')
    invert.operation='MULTIPLY'
    invert.inputs[1].default_value=-1.391
    world.links.new(split.outputs[2],invert.inputs[0])
    world.links.new(invert.outputs[0],gradient.inputs[0])
    noise_node=world.nodes.new('ShaderNodeTexNoise')
    noise_node.inputs['Scale'].default_value=7.04
    noise_node.inputs['Detail'].default_value=6.63
    noise_node.inputs['Roughness'].default_value=.62
    world.links.new(texture.outputs['Normal'],noise_node.inputs['Vector'])
    veil=world.nodes.new('ShaderNodeValToRGB')
    veil.color_ramp.elements[0].position=.513
    veil.color_ramp.elements[1].position=.639
    world.links.new(noise_node.outputs['Fac'],veil.inputs[0])
    tint=world.nodes.new('ShaderNodeMixRGB')
    tint.inputs[2].default_value=linear('FFF5DE')
    world.links.new(veil.outputs[0],tint.inputs[0])
    world.links.new(gradient.outputs[0],tint.inputs[1])
    world.links.new(tint.outputs[0],bg.inputs['Color'])
    world.links.new(regular.outputs[0],mix.inputs[1])
    world.links.new(bg.outputs[0],mix.inputs[2])
    world.links.new(lightpath.outputs[0],mix.inputs[0])
    world.links.new(mix.outputs[0],output.inputs[0])
    light(env,(-28,-33,32),4.38,.104,(1,.781,.564),True)
    light(env,(21,39,27),2.86,.29,(.504,.604,1),True)
    light(env,(-19,22,11),2.93,.26,(1,.695,.483),True)

def airship():
    for s in (-1,1):
        with b.at((s*29.26,1.593,2.301 if s==1 else .39),scale=.868 if s==1 else .647):
            for i,a in circle(12):
                pts=[]
                for z,r in [(.81,.37),(1.656,1.194),(2.34,1.462),(2.872,1.401),(3.291,1.202),(3.739,.576),(3.828,.032)]:
                    pts.append([(r*cos(t),r*sin(t),z) for t in (a,a+TAU/24,a+TAU/12)])
                b.grid(pts,'red' if i%2 else 'white',True,False,False)
                b.tube([(.37*cos(a),.37*sin(a),.833),(.241*cos(a),.241*sin(a),.071)],.019,'brass',4)
            cylinder(0,0,.74,.406,.116,'gold',12)
            cylinder(0,0,-.497,.274,.542,'leather',8,.329)
            cylinder(0,0,-.051,.349,.126,'gold',8)
        b.finish('Scouting balloon '+str(s),(s*29.26,1.593,2.301 if s==1 else .39))


def build():
    global b
    rng.seed(87)
    sc=reset()
    b=Sculpt(collection('01 · Heart island'))
    isle(13,'Academy')
    b.finish('Star island • foundation')
    building()
    garden()
    airship()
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
                star_garden()
            else:pyramids()
        bridge(x,y,site)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'dist/models/Archipelago.glb'),export_format='GLB',
        export_animations=False,export_texcoords=False,export_yup=True)
    env=collection('90 · Daylight and clouds')
    b.col=env
    # The cloud horizon belongs to the render set only, keeping runtime geometry small.
    lamp=bpy.data.lights.new('Reading light','POINT')
    lamp.energy=762;lamp.shadow_soft_size=1.32;lamp.color=(1,.623,.252)
    source=bpy.data.objects.new(lamp.name,lamp)
    env.objects.link(source);source.location=(0,4.24,3.668)
    sky_studio(env)
    cam=camera(env,'Academy entrance',(-.047,-13.87,2.877),(0,.61,4.837),28.8)
    cam.data.type='PERSP';cam.data.lens=20.29
    library=camera(env,'Reading hall',(0,-1.51,1.59),(0,5.22,2.534),7)
    library.data.type='PERSP';library.data.lens=19
    overview=camera(env,'Atlas',(.294,-135,86),(0,-1.776,.663),69.6)
    overview.data.type='PERSP';overview.data.lens=79
    sc.view_settings.look='AgX - High Contrast'
    sc.render.resolution_x=1600;sc.render.resolution_y=1000
    save('Archipelago')
    render('Archipelago',overview,1600,1000)
    render('Academy',cam,1440,960)
    render('Library',library,960,620)
