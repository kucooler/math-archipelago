"""V7 • a walkable white-jade court suspended above the sea of clouds.

Run Blender 4.5 in background mode with this as the Python script. The water
surface and fish motion are handled in the game. Blender coordinates are
(game.x, -game.z, game.y); the paved plane is exactly z=0.
"""
from pathlib import Path
import sys, random, os
from math import atan2, ceil
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import *

rnd=random.Random(7291)
pick=rnd.choice
R=rnd.uniform
sc=reset()
palette.update(
    gold='E8AC42',lightgold='FFE295',brass='B06726',
    pale='E3EFEC',milk='FFF7E5',jade='81BDB6',seaglass='449393',lapis='0D5064',
    ivoryBlue='BBDEDD',mint='ADF1D6',sandstone='EBD6B3',grout='91AFAE',
    pillar='BF342B',verm='E4492D',wine='6E2131',turq='007D78',ridge='119E98',
    peacock='155064',chest='552934',celadon='34806D',sunlit='F8CA57',
    enamel='114869',glint='FFE39D',silhouette='4B536A',lampsilk='FF7D28',
    leaves='659B53',herb='AFCA76',shadowleaf='266657',trunk='603842',
    granite='7A8C92',claypink='E78887',bloom='FFB6C6',petal='FFDDD5')
for color in ['turq','ridge','peacock','verm','pillar']:
    mat(color).node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.31
mat('lampsilk').node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=linear('lampsilk')
mat('lampsilk').node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.5
corners=[(-10.5,-12.),(10.5,-12.),(14.,-8.5),(14.,16.5),(10.5,20.),(-10.5,20.),(-14.,16.5),(-14.,-8.5)]
b=Sculpt(collection('01 • Immortal mountain'))
groups=[]
def done(name,origin=(0,0,0)):
    groups.append(b.finish(name,origin))

def flat(points,c):
    b.add(points,[tuple(range(len(points)))],c)
def plate(points,z,h,c):
    n=len(points)
    b.add([(x,y,t)for t in(z,z+h)for x,y in points],
          [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+
          [tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],c)
def edge(c,z,h,rx=1):
    plate([(x*rx,4+(y-4)*rx) for x,y in corners],z,h,c)
def polar(a,r,z=0):
    return (r*cos(a),r*sin(a),z)
def annulus(rd,r,z,c,n=96):
    b.grid([[polar(i*TAU/n,q,z)for i in range(n)] for q in(r,rd)],c,cap=False)
def disk(r,z,c,n=64):
    flat([polar(i*TAU/n,r,z) for i in range(n)],c)
def petal(angle,inside,outside,w,z,c,bend=0,n=7):
    line=[]
    for i in range(n+1):
        t=i/n
        r=inside+(outside-inside)*t
        a=angle+bend*t
        d=w*(.002+sin(t*pi)**.8)*(.8+.42*t)
        line.append([(r*cos(a)-q*d*sin(a),r*sin(a)+q*d*cos(a),z)for q in (1,-1)])
    b.grid(line,c,closed=False,cap=False)
def feather(angle,lo,hi,w,z,c1,c2,bend=.15):
    petal(angle,lo,hi,w,z,'gold',bend)
    petal(angle,lo+.045,hi-.05,w*.81,z+.0015,c1,bend)
    petal(angle,lo+.11,hi-.23,w*.42,z+.003,c2,bend,5)
def crystal(p,r,c):
    with b.at(p,(R(-.32,.32),R(-.29,.29),R(0,6))):
        b.lathe((0,0,0),[(-r,.21*r),(.8*r,.31*r),(1.4*r,.01*r)],c,5,False)
def sparkle(p,r,c='gold'):
    x,y,z=p
    flat([(x+r*cos(i*pi/4)*(1 if i%2==0 else .24),y+r*sin(i*pi/4)*(1 if i%2==0 else .24),z)for i in range(8)],c)

def crag():
    # Basalt strata, tilted subsidiary needles and hanging ribbons of moss.
    contour=[]
    for i,a in enumerate(corners):
        d=V(corners[(i+1)%8])-V(a)
        n=ceil(d.length/1.1)
        contour.extend([V(a)+d*j/n for j in range(n)])
    rows=[]
    wobble=[R(-.067,.034) for p in contour]
    colors=['393C56','5D546E','69617B','6C7289','9297A0','6F837A','52856F','689B65']
    stages=[(-20,.3),(-14,.57),(-10,.74),(-7.8,.88),(-6,.86),(-4,.97),(-2.8,1),(-1.56,.993),(-.79,.97)]
    for i,(z,r) in enumerate(stages):
        line=[]
        for j,(x,y) in enumerate(contour):
            f=r+(wobble[j]+R(-.04,.03))*(.3 if i==8 else 1)
            line.append((x*f,(y-4)*f+4,z+R(-.07,.07)*(8-i)*3))
        rows.append(line)
    for i,c in enumerate(colors):b.grid(rows[i:i+2],c,False,cap=False)
    for j,(x,y) in enumerate(contour):
        u=(y-4)
        if j%2==0:
            with b.at((x*.95,4+u*.95,-3.8),(.045*u/14,-.07*x/14,atan2(u,x))):
                h=R(4,11)
                w=R(.8,1.6)
                b.lathe((0,0,0),[(-h,.07,.12,-h*.16),(-h*.66,w*.6,1.18,-h*.1),
                                  (-2,w*.86,1.36),(1.1,w,1.45),(2.26,w*.83,1.23)],
                        pick(['706D84','747585','88918E','826B74']),7,False)
                b.lathe((0,0,2.2),[(-.25,w*.9,1.25),(.19,w,1.31),(.6,w*.6,.78)],
                        pick(['leaves','celadon','shadowleaf']),7,False)
        if (abs(y+12)<.01 and (abs(abs(x)-7.3)<1.1 or abs(x)<3)) or j%2:continue
        ox,oy=1.062*x,4+1.062*u
        for i in range(2):
            h=R(1.3,6)
            line=[(ox+sin(k)*.24,oy+cos(k)*.22,-1.1-h*k/6) for k in range(7)]
            b.tube(line,[.057,.053,.047,.043,.037,.027,.014],'shadowleaf',4)
            for k,p in enumerate(line):
                a=k*2.1
                with b.at(p,(0,0,a)):
                    b.add([(0,0,0),(.19,-.17,-.13),(.44,0,-.38),(.18,.15,-.13),(.22,0,-.12)],
                          [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],pick(['leaves','herb','celadon']))
    edge('silhouette',-1.81,.58,.986)
    edge('brass',-1.38,.15)
    edge('lapis',-1.24,.58)
    edge('gold',-.74,.09,1.003)
    edge('ivoryBlue',-.65,.17)
    edge('grout',-.48,.033)
    done('Floating island • cliff strata')

def waterfall():
    for j,(x,y,a) in enumerate([(7.3,-12,0),(-7.3,-12,0),(14,-2,pi/2),(-14,-2,-pi/2)]):
        with b.at((x,y,-.96),(0,0,a)):
            b.box((0,0,.06),(2.21,.24,.61),'brass')
            b.box((0,-.15,.05),(2.11,.22,.41),'lapis')
            for i in range(17):
                w=R(.09,.16)
                offset=(i-8)*.105
                major=R(2.4,4.6)
                drop=R(18,24)
                tints=pick([('BBF6EE','82D8DC','3DAFCA'),('B2F4FF','7DDADF','59B6D2'),
                            ('C2E7F6','ABF3EB','5AB6DA'),('88F4EE','50CDD9','2D9AB7')])
                line=[]
                for k in range(16):
                    t=k/15
                    u=offset*(1+t*.42)+.04*sin(13*t+i)
                    v=-.19-major*t+.055*cos(8*t+i)
                    z=.1-drop*t*t
                    line.append([(u+w,v,z),(u-w,v,z)])
                for n,(lo,hi) in enumerate([(0,5),(5,10),(10,15)]):
                    b.grid(line[lo:hi+1],tints[n],cap=False,closed=False)
                if i%2==0:
                    pts=[(u-.08,v-.07,z+.036)for (u,v,z),_ in line[:9+i%6]]
                    b.tube(pts,[.037*(1-k/len(pts)) for k in range(len(pts))],'foam',4)
            for k in range(21):
                t=R(.06,.6)
                b.ball((R(-1.4,1.4),-.45-R(2.2,4.4)*t,-20*t*t),(.03,.03,.088),'foam',4,3)
    done('Four hanging rivers')

def tile_field():
    # The lotus pool is a true opening, with a separate sunken floor.
    b.col=collection('02 • Cloud jade court')
    for i in range(-14,14):
        for j in range(-12,20):
            if i>=5 and -9<=j<0:continue
            square=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
            path=square
            for sign in [(-1,-1),(-1,1),(1,-1),(1,1)]:
                def inside(p):return 26.5-sign[0]*p[0]-sign[1]*(p[1]-4)
                out=[]
                for k,p in enumerate(path):
                    q=path[k-1]; a=inside(p);d=inside(q)
                    if (a<0)!=(d<0):out.append(V(q).lerp(V(p),d/(d-a)))
                    if a>=0:out.append(p)
                path=out
            if len(path)<3:continue
            center=sum([V(v)for v in path],V((0,0)))/len(path)
            tinted=pick(['EDEEE5','F5F3E9','EFF3EB','E2EBE4','E9EFEA'])
            if i in (4,-5)and j<0 or i in (-12,11)and j>=0:tinted=pick(['D5E6D8','C7DEDC'])
            pts=[V(v).lerp(center,.014)for v in path]
            plate(pts,-.45,.45,tinted)
            flat([(u,v,-.019)for u,v in path],'grout')
    # Fan between the square edge tiles and the round jade rim.
    with b.at((9.7,-4.4,0)):
        outer=[]
        for x,y,dx,dy in [(5,-9,1,0),(14,-9,0,1),(14,0,-1,0),(5,0,0,-1)]:
            for t in range(18):
                a=x+.5*t*dx;c=y+.5*t*dy
                if a-c>22.5:continue
                outer.append((a-9.7,c+4.4))
        angle=[atan2(y,x)for x,y in outer]
        for j,(x,y) in enumerate(outer):
            a=angle[j-1]
            t=angle[j]
            path=[polar(a,3.63)[:2],outer[j-1],(x,y),polar(t,3.63)[:2]]
            plate(path,-.45,.45,pick(['pale','ivoryBlue','milk','E2EAE4']))
        annulus(3.14,3.68,.02,'grout')
        for k in range(40):
            a=k*TAU/40+.002; t=(k+1)*TAU/40-.002
            plate([polar(a,3.18)[:2],polar(a,3.61)[:2],polar(t,3.61)[:2],polar(t,3.18)[:2]],
                   -.45,.615,pick(['milk','pale','EBF2DE']))
        annulus(3.23,3.27,.167,'gold')
        annulus(3.55,3.59,.167,'gold')
        disk(3.218,-.28,'24989B')
    done('Courtyard • jade tiles')

def compass():
    # Cloisonné lotus with dancing sea-green petals, gold filaments and pearls.
    with b.at((0,-5.3,0)):
        disk(3.58,.003,'lapis',144)
        annulus(2.95,3.5,.005,'ivoryBlue')
        disk(2.97,.006,'seaglass',96)
        for r,w in [(3.53,.035),(3.37,.021),(3.18,.028),(3.0,.04),(2.84,.014),(2.65,.032)]:
            annulus(r-w,r,.009,'gold')
        for j in range(16):
            a=j*pi/8
            with b.at((0,0,0),(0,0,a)):
                flat([(3.04,0,.012),(3.26,-.22,.012),(3.46,0,.012),(3.26,.22,.012)],'gold')
                flat([(3.1,0,.014),(3.26,-.16,.014),(3.4,0,.014),(3.26,.16,.014)],'peacock')
                sparkle((3.26,0,.016),.12,'lightgold')
            t=a+pi/16
            petal(t,2.61,3.23,.115,.012,'gold',0,4)
            for s in [-1,1]:
                with b.at(polar(t+.065*s,3.26,.012)):
                    disk(.046,0,'lapis',10)
            feather(a,1.26,2.79,.33,.012,'jade','milk',.13)
        disk(1.54,.016,'enamel')
        for i in range(8):
            a=i*pi/4
            feather(a+.24,.37,2.18,.36,.018,'ridge','ivoryBlue',-.12)
            feather(a-.16,.27,1.44,.235,.023,'turq','mint',.13)
        disk(.56,.026,'gold',48)
        disk(.49,.028,'peacock',48)
        sparkle((0,0,.031),.43,'lightgold')
    for s in (-1,1):
        # Carry the causeway inlay into the compass, then pick up the stair fillets.
        for x,w,c in [(1.33,.022,'gold'),(1.39,.06,'ridge'),(1.45,.021,'gold'),
                      (1.94,.023,'gold'),(1.996,.069,'ridge')]:
            run=6.7-sqrt(3.56**2-x*x)
            b.box((x*s,-12+run*.5,.001),(w,run,.002),c)
        for x,w,c in [(1.405,.078,'gold'),(1.28,.045,'jade')]:
            run=5.3-sqrt(3.56**2-x*x)
            b.box((x*s,-run*.5,.001),(w,run,.002),c)
        for x in [3.99,4.91]:
            b.box((x*s,-6,.002),(.041,12,.003),'gold')
        for j in range(-12,0):
            with b.at((s*4.46,j+.5,.006),(0,0,pi/4)):
                flat([(-.265,-.265,0),(.265,-.265,0),(.265,.265,0),(-.265,.265,0)],'seaglass')
                sparkle((0,0,.002),.25,'lightgold')
    done('Celestial lotus • gold filigree')

def railings():
    # Pierced key fret panels between lotus posts. Keep the cloud bridge open.
    b.col=collection('03 • Processional balustrades')
    path=[(3.84,-11.84)]+[(.986*x,4+.99*(y-4)) for x,y in corners[1:]+corners[:1]]+[(-3.84,-11.84)]
    for i,(x,y) in enumerate(path):
        if i==len(path)-1:n,length,angle=0,0,0
        else:
            d=V(path[i+1])-V((x,y)); n=ceil(d.length/2.12)
            angle=atan2(d.y,d.x)
            length=d.length/n
        with b.at((x,y,0),(0,0,angle)):
            for j in range(max(1,n)):
                u=length*j
                b.box((u,0,.39),(.238,.224,.82),'pale')
                b.box((u,0,.125),(.32,.31,.25),'ivoryBlue')
                b.box((u,0,.75),(.296,.296,.09),'gold')
                b.lathe((u,0,.83),[(-.05,.184),(.012,.176),(.06,.103),(.13,.124),(.225,.052),(.24,.018)],'milk',8)
                b.lathe((u,0,1.03),[(0,.065),(.075,.037),(.123,.005)],'gold',6)
                if n==0:break
                x0=u+.5*length
                b.box((x0,0,.07),(length,.192,.14),'ivoryBlue')
                b.box((x0,0,.64),(length,.178,.14),'pale')
                b.box((x0,0,.545),(length,.105,.05),'gold')
                for s in [-1,1]:
                    a=length*.5-.096
                    b.tube([(x0+s*q*a,0,h)for q,h in [(.02,.16),(.24,.47),(.81,.47),(.81,.239),(.46,.239),(.46,.33),(.63,.33)]],.051,'milk',4,smooth=False)
                with b.at((x0,0,.32),(0,pi/4,0)):
                    b.box((0,0,0),(.201,.154,.201),'seaglass')
                    b.box((0,0,0),(.122,.17,.122),'gold')
    done('Gilded perimeter • ruyi fretwork')

def lantern(small=False):
    if small:
        b.tube([(0,0,.52),(0,0,.25)],.015,'gold',6)
    else:
        b.lathe((0,0,0),[(-1.32,.44),(-1.18,.44),(-1.14,.385),(-1.01,.365),(-.95,.29),(-.79,.23),
        (-.76,.193),(-.53,.193),(-.42,.34),(-.37,.36),(-.31,.3)],'pale',8)
        b.lathe((0,0,0),[(-1.15,.418),(-1.11,.418)],'gold',8)
        b.lathe((0,0,-.58),[(-.21,.257),(-.14,.2),(-.016,.22),(.08,.24)],'peacock',8)
        b.lathe((0,0,.268),[(0,.442),(.08,.476),(.18,.21),(.31,.06)],'turq',8)
        b.lathe((0,0,.299),[(0,.497),(.045,.484)],'gold',8)
        b.lathe((0,0,.534),[(0,.098),(.1,.046),(.19,.067),(.29,.006)],'gold',8)
    b.lathe((0,0,0),[(-.26,.17),(-.19,.27),(-.11,.3),(.1,.3),(.19,.27),(.26,.17)],'verm',14)
    b.lathe((0,0,0),[(-.16,.294),(-.095,.311),(.094,.311),(.16,.294)],'lampsilk',14)
    for j in range(8):
        a=TAU*j/8
        b.tube([polar(a,d,h)for h,d in [(-.26,.174),(-.158,.292),(.02,.318),(.166,.29),(.26,.174)]],.011,'gold',4)
    for z in (-.26,.26):
        b.lathe((0,0,z),[(-.038,.185),(.038,.185)],'gold',10)
    if small:
        b.tube([(0,0,-.3),(0,0,-.73)],[.045,.077],'verm',6)
        b.lathe((0,0,-.379),[(0,.061),(.08,.066)],'gold',8)

def pavilion_roof(r,h,base):
    # Smoothly swept ridges flare up at the six tips, tiles kick over a
    # separate vermilion fascia. Double tiers read distinctly from below.
    def point(t,f,zoff=0):
        l=(t-.5)
        z=base+h*((1-f)**2.62+.1*(1-f))+.23*h*(2*l)**4*f*f+zoff
        radial=r*(f+.056*f**4*(l*2)**6)
        return V((radial*(1-.5*t),radial*t*sqrt(.75),z))
    for i in range(6):
        with b.at(rot=(0,0,i*TAU/6)):
            rows=[[point(j/12,.058+.942*(1-k/8)) for j in range(13)]for k in range(9)]
            b.grid(rows,'peacock',closed=False,cap=False)
            b.grid([[point(j/12,1,d)for j in range(13)]for d in [-.14,0]],'pillar',closed=False,cap=False)
            for bottom,d,col in [(-.15,.04,'gold'),(-.086,.035,'enamel'),(-.012,.035,'gold')]:
                b.tube([point(j/12,1,bottom)for j in range(13)],d,col,5)
            # Gilded corner ridge and raised ceramic seams.
            for j in range(1,12):
                t=j/12
                path=[point(t,f/8)for f in range(1,9)]
                b.tube(path,[.014,.023,.033,.046,.048,.048,.045,.043],
                       'turq' if j%2 else 'ridge',5)
                b.tube([path[-1],path[-1]+V((.041,.02,0))],.052,'lightgold',6)
            spine=[point(0,f/10,.076)for f in range(1,11)]+[point(0,1,.24)+V((.142,0,0))]
            b.tube(spine,[.045,.065]+[.077]*7+[.09,.014],'gold',7)
            b.tube([point(0,f/10,-.13)for f in range(3,11)],.092,'verm',6)
            tip=point(0,1,.036)
            b.curve([tip,tip+V((-.106,0,.171)),tip+V((-.27,0,.22)),tip+V((-.32,0,.15)),tip+V((-.224,0,.15))],
                    [.073,.053,.044,.03,.009],'gold',5,2)
            if r>3:
                with b.at(point(0,.95,-.49),scale=.76):
                    lantern(True)
            # The warm wooden soffit is visible when the player walks inside.
            b.grid([[point(j/8,.06+k*.94/5,-.14)for j in range(9)] for k in range(6)],'chest',closed=False,cap=False)
    b.lathe((0,0,base+h*.91),[(0,.39),(.15,.27),(.205,.162)],'gold',12)

def pavilion():
    b.col=collection('04 • Pavilion of cranes')
    with b.at((-9.6,-4.4,0)):
        b.lathe((0,0,0),[(-.08,3.16),(.055,3.16),(.1,3),(.17,2.93)],'milk',36)
        annulus(2.67,2.75,.173,'gold')
        annulus(2.4,2.65,.173,'peacock')
        annulus(.94,1.05,.173,'gold')
        for j in range(8):
            petal(j*pi/4,.09,1.52,.218,.177,'jade',.19)
            petal(j*pi/4,.14,1.24,.095,.18,'gold',.19)
        for j in range(6):
            a=j*TAU/6
            with b.at(rot=(0,0,a)):
                b.lathe((2.42,0,0),[(.17,.353),(.24,.353),(.28,.27),(.4,.22),(.43,.27),(.51,.226)],'ivoryBlue',10)
                b.lathe((2.42,0,0),[(.44,.189),(3.1,.159)],'pillar',14)
                for z in (.53,.66,2.66,2.84):
                    b.lathe((2.42,0,z),[(0,.194),(.048,.194)],'gold',12)
                for k in range(3):
                    z=2.96+k*.121
                    b.box((2.4,0,z),(.49+k*.34,.236,.126),'verm')
                    b.box((2.43,0,z+.055),(.229,.6+k*.32,.122),'ridge')
                    b.box((2.61+k*.165,0,z),(.064,.247,.141),'gold')
                with b.at((2.09,1.21,0),(0,0,pi*2/3)):
                    b.box((0,0,3),(2.44,.231,.332),'peacock')
                    for z in (2.844,3.161):
                        b.box((0,0,z),(2.38,.245,.038),'gold')
                    for k in range(-3,4):
                        with b.at((k*.24,-.122,3),(0,pi/4,0)):
                            b.box((0,0,0),(.145,.031,.145),'gold')
                            b.box((0,0,0),(.078,.045,.078),'ridge')
                    # Two open traversals face the plaza and the front of the island.
                    if j in (1,2,3):
                        b.box((0,0,.622),(2.24,.274,.085),'wine')
                        b.box((0,0,.312),(2.24,.149,.085),'verm')
                        for k in range(-4,5):
                            b.box((k*.222,0,.473),(.08,.11,.326),'pillar')
        pavilion_roof(3.585,1.77,3.27)
        b.lathe((0,0,4.19),[(-.4,1.45),(.28,1.52)],'verm',6,False)
        for z in [3.79,4.06,4.3]:
            b.lathe((0,0,z),[(0,1.558),(.069,1.558)],'gold',6,False)
        pavilion_roof(2.2,1.69,4.43)
        b.lathe((0,0,6.1),[(0,.32),(.119,.32),(.21,.132),(.367,.124),(.447,.24),(.58,.22),(.714,.075),(.972,.019)],'gold',12)
        b.ball((0,0,6.588),.252,'aqua',14,8)
        b.lathe((0,0,3.01),[(0,.33),(.09,.67),(.22,.94),(.78,1.76)],'turq',10)
        for r in (.67,.52,.34):
            b.ring((0,0,2.944+r*.25),r,.044,'gold',False,24,5)
        with b.at((0,0,2.65),scale=.81):lantern(True)
    done('Pavilion • twin azure eaves')
    for x in (-5.55,5.55):
        for y in (-7.35,-.55):
            with b.at((x,y,1.32)):lantern()
    done('Garden • silk lamps')

def foliage(p,length,tonal):
    """Variegated leaves that grow together out of the cracks in the stone."""
    with b.at(p,(0,0,R(-pi,pi)),length):
        for i in range(9):
            t=2.4*i
            d=.38+.68*(i/9)
            h=(1.13-d*.74)*R(.85,1.24)
            with b.at(rot=(0,0,t)):
                b.add([(0,0,0),(d*.49,-.137,h*.8),(d*.48,.01,h*.89),
                       (d*.5,.137,h*.8),(d,0,h)],
                      [(0,1,2),(2,1,4),(0,2,3),(2,4,3)],pick(tonal))

def spray(p,d):
    """Layered warm-to-cool clusters with fine blossoms around the outline."""
    with b.at(p,(0,R(-.24,.24),R(0,6)),d):
        b.ball((0,0,-.14),(1,.87,.48),pick(['E26993','DF5B86','D56887']),7,3)
        b.ball((.02,.03,.084),(.91,.86,.47),pick(['pink','FC9FAB','FFA8B9']),7,3)
        for j in range(7):
            t=2.4*j
            r=.67+R(-.17,.22)
            h=R(-.23,.27)
            q=R(.33,.62)
            b.lathe((r*cos(t),r*sin(t),h),[(-.68*q,.49*q),(0,q),(.68*q,.48*q)],
                    pick(['bloom','FFAAB6','petal']) if h>0 else pick(['E8788F','pink','FE8D9C']),5)
        for j in range(13):
            a=j*2.4
            h=R(-.6,.59)
            d=(1.19-h*h*.9)*R(.95,1.09)
            with b.at(polar(a,d,h),(R(-.8,.8),pi/2-h*.89,a),R(.072,.161)):
                b.add([polar(k*TAU/10,1 if k%2 else .53,.33 if k%2 else .15)for k in range(10)]+[(0,0,0)],
                      [(10,k,(k+1)%10) for k in range(10)],pick(['petal','pink','shell','F66992','bloom']))

def peach():
    b.curve([(0,0,-.2),(-.21,-.03,.51),(.08,-.01,1.28),(.46,.12,1.99),
             (.36,.17,2.59),(.02,.31,3.24),(-.18,.35,4.03)],
            [.42,.312,.257,.21,.152,.105,.048],'trunk',10,3)
    for i in range(5):
        a=2.4*i
        b.curve([(.02,0,.85),polar(a,.29,.28),polar(a+.13,.62,.145),polar(a,.88,-.048)],
                [.135,.136,.09,.013],'trunk',6,2)
    for i in range(12):
        a=2.4*i+.3
        z=1.42+i*.183
        h=z+R(1.08,1.46)
        r=2.16+R(-.26,.48)-.12*i
        u=.22+.22*sin((z-1.44)*2.55)
        start=(u,.107*(z-1),z)
        y=r*.48
        p1=(u*.87+cos(a)*y,.23+sin(a)*y,z+.416)
        p2=polar(a+.092,.79*r,h-.5)
        end=polar(a,r,h)
        b.curve([start,p1,p2,end],[.152-i*.006,.08,.056,.017],'trunk',7,3)
        q=polar(a+.54*r**-.6,r*.95,h-.22)
        b.curve([p1,polar(a+.37,r*.75,h-.64),q],[.069,.041,.015],'trunk',5,2)
        spray(end,R(.68,1.0))
        spray(q,R(.39,.53))
    spray((-.2,.35,4.72),.91)

def gardens():
    b.col=collection('05 • Orchards of longevity')
    for x,y,a,scale in [(-10.9,1.9,.61,1.04),(10.9,1.9,2.6,1.14),
                        (-9.1,-9.15,2.15,.78),(9.1,-9.15,.55,.86)]:
        with b.at((x,y,0),(0,0,a)):
            r=1.68 if y<0 else 1.85
            b.lathe((0,0,0),[(-.1,r),(.06,r),(.129,r-.085)],'ivoryBlue',20)
            b.lathe((0,0,.084),[(0,r-.04),(.027,r-.03)],'gold',20)
            b.ball((0,0,.119),(r-.126,r-.126,.22),'shadowleaf',14,5)
            for i in range(16):
                t=i*2.4
                u=R(.53,1.1)
                with b.at(polar(t,r-.41,.146),(R(-.22,.25),R(-.17,.12),t),u):
                    if i%3==0:
                        h=R(.45,1.6)
                        b.lathe((0,0,0),[(-.24,.43,.5),(.19,.45,.52),(h*.91,.28,.31,-.12),(h,.21,.23,-.18)],
                                pick(['granite','7DA3A0','637485','AFB4B3']),7,False)
                        b.ball((-.14,.02,h*.95),(.32,.31,.089),'leaves',7,3)
                    else:
                        b.ball((-.12,0,.1),(.66,.71,R(.31,.52)),pick(['leaves','herb','celadon']),7,4)
                    foliage((.35,.15,-.057),R(.31,.65),['leaves','herb','celadon','78B99A'])
                    if i%4==0:
                        crystal((.28,-.19,.29),.4,'aqua')
                        crystal((.31,-.34,.19),.29,'mint')
            with b.at((0,0,.15),scale=scale):
                peach()
            for i in range(115):
                t=i*2.4
                p=polar(t,R(r,r+1.92),R(.004,.011))
                u,v,_=b.matrix @ V(p)
                if v<-11.52 or abs(u)>13.49 or abs(u)+abs(v-4)>25.92:continue
                with b.at(p,(0,0,R(0,6))):
                    q=R(.031,.085)
                    flat([(-q,0,0),(0,-.6*q,.003),(.83*q,-q*.22,.008),(q,.13*q,.01),(0,.52*q,.004)],
                         pick(['pink','claypink','shell','bloom','E36D90']))
        done(f'Peach orchard • {x:g} {y:g}')

def lotus(x,y,z,size):
    b.tube([(x+.12,y-.085,-.279),(x-.042,y,.05),(x,y,z)],.018,'celadon',6)
    with b.at((x,y,z),(R(-.19,.19),R(-.17,.17),R(0,6)),size):
        for k in range(3):
            for j in range(8-2*k):
                t=TAU*j/(8-2*k)+k*.83
                with b.at(rot=(0,.07-.39*k,t)):
                    rows=[]
                    for q in range(5):
                        u=q/4
                        w=.004+.37*sin(pi*u)
                        rows.append([(u,w*i,.42*u*u+.42*w*abs(i)+.113*k)for i in [1,0,-1]])
                    b.grid(rows,pick([['F56189','pink'],['pink','shell'],['bloom','petal']][k]),
                           closed=False,cap=False)
        b.ball((0,0,.279),(.241,.241,.237),'sunlit',8,4)

def pond():
    b.col=collection('06 • Yaochi lotus pond')
    with b.at((9.7,-4.4,0)):
        # Submerged caustic rings along the pebbled bottom.
        for i in range(6):
            r=.33+i*.53
            annulus(r,r+R(.036,.096),-.277,'40AFAA',64)
        for i in range(106):
            t=i*2.4
            r=R(2.4,3.136)
            q=R(.043,.186)
            b.ball(polar(t,r,-.269),(q,q*.884,q*R(.5,.88)),
                   pick(['seaglass','74BFAB','10808A','5CB3AE']),6,3)
        for i in range(6):
            a=i*TAU/6+.23
            for j in range(5):
                r=R(2.08,2.86)
                u=a-.17+j*.112
                with b.at(polar(u,r,.044+j*.003),(0,0,R(0,6)),R(.166,.38)):
                    rows=[]
                    for m in [1,.7,.01]:
                        rows.append([polar(.16+k*(TAU-.32)/16,m,.059*m*m+.03*cos(k*3.1)*m) for k in range(17)])
                    b.grid(rows,pick(['leaves','herb','celadon','6FB576','299D73']),closed=False,cap=False)
                    b.tube([(-.89,0,.051),(-.4,0,.026),(.02,0,.012)],.022,'herb',4)
            x,y,z=polar(a,R(2.33,2.71),R(.16,.32))
            lotus(x,y,z,R(.268,.376))
            if i%2:
                lotus(x+.42,y-.31,z+.08,.18)
            for j in range(5):
                x,y,z=polar(a+.43,R(2.95,3.07),-.12)
                foliage((x,y,z),R(.39,.69),['celadon','leaves','herb','mint'])
    done('Yaochi • lotus beds')

def koi():
    # Each fish has its own pivot in the centre of the pool, enabling a
    # smooth orbit from Three.js with no animation data or vertex buffers.
    pivot=(9.7,-4.4,0)
    for i in range(7):
        with b.at(pivot,(0,0,.29+2.4*i)):
            with b.at((.59+i*.303,0,-.13),(0,0,0 if i%3 else pi),R(.57,.94)):
                c=pick(['F36929','ED481D','FFD642'])
                base='white' if i%2==0 else 'FFAC3E'
                def body(x):return .083*sin(7*x-1)
                rows=[]
                for x,w in [(-.37,.012),(-.26,.035),(-.14,.089),(.02,.123),(.139,.115),(.251,.091),(.316,.058),(.345,.018)]:
                    rows.append([(body(x)+w*cos(t*TAU/12),x,-.851*w*sin(t*TAU/12))for t in range(12)])
                b.grid(rows,base)
                for s in [-1,1]:
                    b.ball((body(.25)+s*.065,.25,.044),.023,'eyes',7,4)
                    flat([(body(.11),.11,.01),(body(-.026),-.04,.008),(s*.168,-.084,.014),(s*.162,.006,.023)],base)
                    flat([(body(-.24),-.24,0),(body(-.37)-s*.024,-.35,.008),
                          (body(-.36)+s*.159,-.51,.021),(body(-.29)+s*.09,-.34,.011)],c)
                b.ball((body(.23),.232,.059),(.069,.081,.031),c,8,4)
                b.ball((body(.012),.02,.073),(.084,.096,.046),c,9,4)
                b.ball((body(-.184),-.173,.043),(.047,.066,.03),c,8,4)
                b.add([(-.046,.098,.068),(-.085,-.106,.057),(-.11,-.189,.1),(-.074,.011,.136)],[(0,1,2,3)],base)
        done(f'Koi_{i+1}',pivot)

crag()
waterfall()
tile_field()
compass()
railings()
pavilion()
gardens()
pond()
koi()
triangles=[sum(len(p.vertices)-2 for p in o.data.polygons)for o in groups]
print('Totals',sum(triangles),[(o.name,x)for o,x in zip(groups,triangles)],flush=True)
dest=ROOT/'dist/v7/Yaochi.glb'
dest.parent.mkdir(exist_ok=True,parents=True)
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_animations=False,
                          export_texcoords=False,export_yup=True)
b.col=collection('90 • Preview studio')
light(b.col,(-11,-8,16),4.8,.16,(1.,.81,.61),sun=True)
cam=camera(b.col,'Jade court', (9,-32,22),(0,-4,.5),34)
sc.render.resolution_x=1440
sc.render.resolution_y=920
save('Yaochi')
if os.getenv('YARD_RENDER'):
    sc.render.filepath=os.environ['YARD_RENDER']
    bpy.ops.render.render(write_still=True)
