"""Nantianmen and the jade cloud bridge. Run with Blender 4.5 -b -P art/tools/v7_bridge.py.
Set NANTIAN_PREVIEW to a directory for PNG previews. For the text, install
Noto Serif CJK Bold or pass NANTIAN_FONT=/path/to/Chinese/font.ttc.

All engineering surfaces are in metres. This file authors only V7 geometry.
Blender XY translates to Three.js X,-Z. North is +Y here. The platform is
centred at Y=-30, the guardian gate at -11, the terrace and deck top at 0.
"""
import os
import sys
from pathlib import Path
from math import atan2, acos, hypot
from random import Random
sys.path.insert(0, str(Path(__file__).resolve().parent))
from atelier import *

rng = Random(1761)
sc = reset()
palette.update({
    'gold':'E8AC42','lightgold':'FFE295','brass':'9E5529',
    'lacquer':'BF342B','oxblood':'792038','redglow':'EA4923','cinnabar':'DE4727',
    'celadon':'50C4AC','jade':'007D78','jadedark':'144B5C','persian':'155064',
    'deep':'20334A','turquoise':'26AA92','darkwood':'531F2C','greyjade':'95BFC4',
    'tael':'BE803C','pearl':'FFF6DE','blanc':'F4EBD7','vein':'E5DCC9',
    'ivory':'D7C9B9','seafoam':'CEE4D8','platinum':'E3E7DB','dawn':'FFF4DD',
    'bone':'E5CBAC','silk':'FFBD70','aqua':'64DFD6','cerulean':'067278',
    'marine':'285566','sienna':'AE5030','bronze':'977145',
    'marble':'C1D5C9','slate':'88979F','smoke':'A7B9C0',
})
for color in ('jade','turquoise','jadedark','cinnabar','lacquer','oxblood'):
    mat(color).node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.31
for color in ('blanc','platinum','seafoam','pearl'):
    mat(color).node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.36
for color, strength in [('redglow',.52),('silk',1.65),('aqua',.4)]:
    bs=mat(color).node_tree.nodes.get('Principled BSDF')
    bs.inputs['Emission Color'].default_value=linear(color)
    bs.inputs['Emission Strength'].default_value=strength
b = Sculpt(collection('01 • Jade terrace'))
triangles = 0

def finish(label):
    global triangles
    n=sum(len(f)-2 for f in b.f)
    print('TRIANGLES', label, n, flush=True)
    triangles+=n
    return b.finish(label)

def profile(center, edges, color, count=8, phase=pi/8, smooth=False):
    b.lathe(center,edges,color,count,smooth,True,phase)

def flat(pts, z, color):
    xy = list(pts)
    winding = sum(xy[i-1][0]*pt[1]-xy[i-1][1]*pt[0] for i,pt in enumerate(xy))
    if winding<0:xy.reverse()
    b.add([(x,y,z) for x,y in xy], [tuple(range(len(xy)))],color)

def ribbon(path, width, z, color):
    n=len(path)
    edges=[[],[]]
    for i,(x,y) in enumerate(path):
        dx=path[min(i+1,n-1)][0]-path[max(i-1,0)][0]
        dy=path[min(i+1,n-1)][1]-path[max(i-1,0)][1]
        w=(width[i] if isinstance(width,list) else width)*.5/max(hypot(dx,dy),.000001)
        edges[0].append((x+dy*w,y-dx*w,z))
        edges[1].append((x-dy*w,y+dx*w,z))
    b.grid(edges,color,False,False,False)

def circle(r, angle):
    return (r*cos(angle),r*sin(angle))

def ring(r, w, z, c, n=72):
    rows=[[(*circle(r2,i*TAU/n),z) for i in range(n)] for r2 in (r+w/2,r-w/2)]
    b.grid(rows,c,False,True,False)

def disc(r,z,c,n=48):
    flat([circle(r,j*TAU/n) for j in range(n)],z,c)

def engraving(radius, z, count=8):
    """A nested jade lotus with blank areas left for the players' feet."""
    with b.at((0,0,z),scale=radius):
        disc(1,0,'jadedark',64)
        disc(.965,.0013,'celadon',64)
        disc(.92,.0026,'blanc',64)
        disc(.565,.0039,'seafoam')
        for r,w in ((.976,.016),(.88,.012),(.565,.023),(.268,.012)):
            ring(r,w,.005,'gold')
        for i in range(count*2):
            phi=i*TAU/(count*2)
            with b.at(rot=(0,0,phi)):
                if i%2==0:
                    outline=[(.22,0),(.45,-.13),(.65,-.08),(.845,0),(.65,.08),(.45,.13)]
                    flat(outline,.006,'gold')
                    flat([(.265,0),(.45,-.11),(.66,-.06),(.8,0),(.66,.06),(.45,.11)],.007,'jade')
                    flat([(.292,0),(.45,-.07),(.69,0),(.45,.07)],.008,'celadon')
                    flat([(.362,0),(.44,-.033),(.563,0),(.44,.033)],.009,'pearl')
                else:
                    flat([(.265,0),(.445,-.063),(.716,0),(.445,.063)],.006,'gold')
                    flat([(.345,0),(.46,-.033),(.643,0),(.46,.033)],.007,'blanc')
                    flat([(.738,0),(.789,-.046),(.853,0),(.789,.046)],.007,'turquoise')
        disc(.229,.006,'persian',32)
        ring(.201,.02,.008,'gold',32)
        for j in range(8):
            with b.at(rot=(0,0,j*pi/4)):
                flat([(.015,0),(.08,-.03),(.165,0),(.08,.03)],.01,'lightgold')
        disc(.06,.012,'aqua',16)

def waves(scale=1):
    """Pair of incised lucky clouds curling in on themselves."""
    for side in (-1,1):
        def reflect(seq):
            return [(a*scale*side,h*scale) for a,h in seq]
        ribbon(reflect([(0,0),(.21,.065),(.35,.21),(.506,.28),(.673,.25),
                         (.78,.15),(.793,.03),(.732,-.08),(.606,-.118),
                         (.503,-.085),(.466,0),(.503,.071),(.585,.08),(.621,.035)]),
               [scale*(.025+.026*sin(pi*i/13)) for i in range(14)],.0018,'gold')
        ribbon(reflect([(.05,-.05),(.284,.025),(.385,.121),(.463,.143),(.374,-.023),
                         (.28,-.066),(.16,-.056),(.039,-.092)]),.022*scale,.002,'turquoise')
    flat([(0,.267*scale),(.103*scale,.13*scale),(0,.032*scale),(-.103*scale,.13*scale)],.0023,'jade')

def tile_ring(r1,r2,count,z,t=0,pattern=('platinum','blanc','pearl','blanc')):
    for i in range(count):
        a=(i+t)*TAU/count+.002/r1
        d=((i+1+t)*TAU/count-a-.002/r1)/4
        pts=[circle(r2,a+k*d) for k in range(5)]
        pts+=[circle(r1,a+k*d) for k in range(4,-1,-1)]
        flat(pts,z,pattern[i%len(pattern)])

def platform():
    with b.at((0,-30,0)):
        # A real lower silhouette, visible to players looking down through the cloudbanks.
        n=29
        rows=[]
        for z,r in [(-9,.3),(-6.5,1.32),(-5.8,1.65),(-3.71,3.09),(-2.48,4.13),(-1,4.76)]:
            rows.append([(x-.25*z/3,y+.09*z,z+rng.random()*1.08) for x,y in
                         [circle(r*rng.uniform(.88,1.09),j*TAU/n) for j in range(n)]])
        b.grid(rows,'slate',False)
        for j in range(27):
            a=j*TAU/27
            with b.at(rot=(0,0,a)):
                radius=rng.uniform(.42,1.15)
                length=rng.uniform(1.1,4.9)
                profile((4.18,0,-1.11),[(-length,radius*.095,.2,-1.02),
                    (-.69*length,radius*.53,.44,-.37),(-.34*length,radius,.71,-.28),
                    (-.25,radius,.9),(0,radius*.71,.78)],
                    rng.choice(['slate','8FA7A6','7F939E','9BAAAB','819092']),6)
        b.lathe((0,0,0),[(-1.36,4.6),(-1.23,4.74),(-1,4.86),(-.83,5.11)],'marble',64)
        b.lathe((0,0,0),[(-1.03,4.92),(-.95,5.12),(-.86,5.15),(-.82,5.11)],'gold',72)
        b.lathe((0,0,0),[(-.83,5.08),(-.33,5.08)],'persian',72)
        b.lathe((0,0,0),[(-.37,5.08),(-.31,5.28),(-.25,5.28)],'gold',72)
        for j in range(32):
            with b.at(rot=(0,0,j*TAU/32)):
                with b.at((5.081,0,-.585), (pi*.5,0,pi*.5)):
                    waves(.49)
        b.lathe((0,0,0),[(-.26,5.23),(-.17,5.3),(-.065,5.3),(-.012,5.27)],'blanc',96)
        disc(5.27,-.009,'smoke',96)
        tile_ring(3.64,5.27,28,-.002,.5)
        tile_ring(2.78,3.63,24,-.002)
        tile_ring(.1,2.77,16,-.002,.5)
        ring(3.604,.042,.002,'gold',96)
        ring(3.516,.041,.002,'celadon',96)
        ring(2.864,.056,.002,'gold',80)
        ring(4.645,.025,.002,'gold',96)
        for j in range(24):
            with b.at((0,0,.001),rot=(0,0,j*TAU/24)):
                with b.at((0,3.14,0)):waves(.49)
        # Fine cirrus scrollwork formed from tapered spirals inlaid around the medallion.
        for j in range(14):
            with b.at((0,0,.002),rot=(0,0,j*TAU/14)):
                for side in (-1,1):
                    path=[]
                    for i in range(27):
                        a=i*.099*pi
                        r=.389*(1-.833*i/26)
                        path.append((side*(.516+r*cos(a)),4.101+r*sin(a)))
                    path.extend([(side*.517,4.084),(side*.543,4.041)])
                    path[:0]=[(0,4.197),(side*.136,4.069),(side*.289,3.914),
                              (side*.514,3.744),(side*.688,3.748),(side*.854,3.886)]
                    ribbon(path,[.012+.051*sin(i*pi/(len(path)-1)) for i in range(len(path))],
                           .0021,'gold')
                flat([(0,4.263),(.087,4.361),(0,4.609),(-.087,4.361)],.002,'gold')
        engraving(2.52,.001)
    finish('Lotus compass • floating white jade landing')

def bridge_deck():
    center=-18.625
    b.box((0,center,-.052),(4.6,13.25,.09),'greyjade')
    b.box((0,center,-.225),(4.58,13.25,.26),'blanc')
    b.box((0,center,-.365),(4.61,13.25,.054),'gold')
    b.box((0,center,-.493),(4.47,13.25,.207),'persian')
    b.box((0,center,-.621),(4.44,13.25,.05),'tael')
    # The three shallow arch spans under the floating bridge
    for section in range(3):
        y=-25.25+(section+.5)*13.25/3
        for sign in (-1,1):
            for x,width,z,color in ((1.77,.38,-.836,'ivory'),(2.02,.102,-.898,'gold')):
                for j in range(9):
                    def arch(k):
                        t=k/9*2-1
                        return x*sign,y+2.21*t,z-1.16*(1-sqrt(max(0,1-.95*t*t)))
                    a,d=V(arch(j)),V(arch(j+1));e=d-a
                    with b.at((a+d)*.5,(atan2(e.z,e.y),0,0)):
                        b.box((0,0,0),(width,e.length+.032,.36 if color=='ivory' else .126),color)
    for j in range(4):
        y=-25.25+j*13.25/3
        for sign in (-1,1):
            profile((sign*1.79,y,0),[(-2.41,.24),(-1.59,.48),(-.616,.48)],'blanc',8)
            profile((sign*1.79,y,0),[(-2.86,.05),(-2.48,.21),(-2.41,.325),(-2.21,.32)],'gold',8)
            profile((sign*1.79,y,0),[(-3.57,.03),(-2.94,.146),(-2.81,.06)],'aqua',6)
    for j in range(14):
        y=-25.25+(j+.5)*13.25/14
        h=13.25/14-.009
        color=('blanc','platinum','blanc','pearl')[j%4]
        for s in (-1,1):
            b.box((s*.673,y,-.041),(1.339,h,.082),color if s==1 else 'blanc')
            b.box((s*1.694,y,-.041),(.678,h,.082),'seafoam' if j%2 else 'platinum')
            with b.at((s*1.683,y,.003),rot=(0,0,s*pi/2)):waves(.505)
    for s in (-1,1):
        for offset,w,c in [(1.33,.022,'gold'),(1.39,.06,'turquoise'),(1.45,.021,'gold'),
                           (1.94,.023,'gold'),(1.996,.069,'turquoise')]:
            b.box((s*offset,center,.0006),(w,13.25,.006),c)
    for k in (0,1,2):
        with b.at((0,-23.003+k*4.396,0)):
            engraving(.765,.002)
    finish('Jade causeway • inlaid ribbons and lower arches')

def post(lantern):
    b.box((0,0,.087),(.405,.405,.174),'marble')
    b.box((0,0,.194),(.377,.377,.064),'blanc')
    b.box((0,0,.245),(.294,.294,.048),'gold')
    profile((0,0,0),[(.269,.184),(.75,.166),(.814,.214),(.877,.219)],'blanc',8)
    b.box((0,0,.907),(.366,.366,.087),'gold')
    if lantern:
        profile((0,0,0),[(.944,.212),(1.015,.149)],'persian',6)
        profile((0,0,0),[(1.014,.144),(1.411,.175)],'silk',6)
        for i in range(6):
            with b.at(rot=(0,0,i*TAU/6+pi/8)):
                b.tube([(.147,0,1.01),(.178,0,1.413)],.017,'brass',4)
        profile((0,0,0),[(1.373,.188),(1.43,.277),(1.522,.128),(1.649,.028)],'jade',6)
        profile((0,0,0),[(1.411,.274),(1.456,.278)],'gold',6)
        profile((0,0,0),[(1.548,.047),(1.645,.057),(1.775,.011)],'gold',6)
    else:
        profile((0,0,0),[(.938,.191),(.994,.173),(1.07,.092)],'blanc',8)
        profile((0,0,0),[(1.054,.093),(1.13,.119),(1.245,.026)],'gold',8)
    for j in range(4):
        with b.at((0,0,.492),rot=(0,0,j*pi/2)):
            with b.at((0,-.161,0),(0,pi/4,0)):
                b.box((0,0,0),(.134,.02,.134),'tael')
                b.box((0,-.015,0),(.087,.017,.087),'jade')

def railing(length):
    """Long carved lintels and pierced stone screen."""
    b.box((0,0,.085),(length,.266,.166),'blanc')
    b.box((0,0,.188),(length,.169,.041),'gold')
    b.box((0,0,.676),(length,.129,.145),'gold')
    b.box((0,0,.74),(length,.187,.093),'blanc')
    b.box((0,0,.646),(length,.154,.033),'jade')
    span=length-.28
    for j in (-1,1):
        x=j*span*.291
        b.box((x,0,.406),(.133,.132,.423),'marble')
        b.box((x,0,.409),(.182,.155,.19),'blanc')
        for s in (-1,1):
            a=V((j*span*.127,0,.408))
            d=V((j*(span*.282),0,.409+s*.186))
            b.tube([a,d],.054,'blanc',5)
    with b.at((0,0,.411),(0,pi/4,0)):
        b.box((0,0,0),(.298,.105,.298),'gold')
        b.box((0,0,0),(.238,.141,.238),'jade')
        b.box((0,0,0),(.137,.157,.137),'seafoam')
    for s in (-1,1):
        with b.at((s*span*.412,0,.419),(0,s*.26,0)):
            b.box((0,0,0),(.07,.11,.488),'blanc')

def parapets():
    count=8
    r=5.104
    start=acos(2.204/r)
    y=-30+r*sin(start)
    for s in (-1,1):
        dx=s*2.204
        for i in range(count):
            with b.at((dx,y+(-12.236-y)*i/count,0)):
                post(i%3==0)
            with b.at((dx,y+(-12.236-y)*(i+.5)/count,0),(0,0,pi/2)):
                railing((-12.236-y)/count)
        with b.at((dx,-12.236,0)):post(True)
    count=16
    da=(pi+2*start)/count
    for i in range(count):
        a=start-i*da
        if i:
            with b.at((r*cos(a),-30+r*sin(a),0),(0,0,a+pi/2)):
                post(i%4==0)
        a-=da*.5
        with b.at((r*cos(da*.5)*cos(a),-30+r*cos(da*.5)*sin(a),0),(0,0,a+pi/2)):
            railing(2*r*sin(da*.5))
    finish('Pierced balustrades • hexagonal lamps')

def lantern(x,y,z,scale):
    with b.at((x,y,z),(0,0,0),scale):
        profile((0,0,0),[(-.465,.039),(.01,.03)],'brass')
        profile((0,0,0),[(-.55,.251),(-.439,.235),(-.402,.086)],'gold',10)
        shape=[(-1.38,.225),(-1.29,.38),(-1.14,.456),(-.89,.479),(-.68,.414),(-.518,.214)]
        profile((0,0,0),shape,'redglow',16,0,True)
        for i in range(8):
            with b.at(rot=(0,0,i*pi/4)):
                b.tube([(r,0,h) for h,r in shape],.017,'gold',4)
        profile((0,0,0),[(-1.5,.138),(-1.438,.251),(-1.348,.253)],'gold',10)
        profile((0,0,0),[(-1.982,.093),(-1.605,.051),(-1.446,.023)],'cinnabar')
        profile((0,0,0),[(-1.665,.068),(-1.577,.066)],'gold')

def guardian(side):
    """Bronze temple lion. Curls, round brows, raised paw on a silk ball."""
    with b.at((side*3.12,-12.729,0)):
        # Forward corbels attach the lion pedestals to the court's southern wall.
        profile((0,0,0),[(-2.25,.29,.225,0,.829),(-1.795,.367,.368,0,.606),
                           (-1.118,.617,.594,0,.344),(-.727,.801,.755,0,.012)],'marble')
        for h1,h2,r,c in [(-.74,-.62,.832,'gold'),(-.62,-.311,.827,'jadedark'),
                          (-.311,-.25,.856,'gold'),(-.25,-.004,.876,'blanc')]:
            profile((0,0,0),[(h1,r),(h2,r)],c)
        for j in range(8):
            with b.at(rot=(0,0,pi*j/4)):
                with b.at((0,-.767,-.487),(pi/2,0,0)):waves(.326)
    with b.at((side*3.12,-12.729,0),rot=(0,0,-.09*side)):
        b.bevel((0,0,.11),(1.075,1.21,.22),.035,'blanc',1)
        b.box((0,0,.242),(1.012,1.166,.065),'gold')
        b.box((0,0,.35),(.926,1.084,.16),'marble')
        b.bevel((0,0,.487),(1.056,1.15,.142),.046,'pearl',1)
        with b.at((0,-.541,.32),(pi/2,0,0)):waves(.32)
        def torso(pt,r,color='gold',n=10):b.ball(pt,r,color,n,6)
        torso((0,.152,.927),(.359,.361,.421),'tael',12)
        torso((0,.047,1.192),(.345,.334,.451),'gold',12)
        torso((-side*.219,-.382,.701),.162,'jade')
        b.ring((-side*.219,-.382,.701),.155,.017,'gold',False,12,4)
        for s in (-1,1):
            lift=.179 if s!=side else 0
            torso((s*.294,.17,.799),(.183,.268,.257))
            torso((s*.29,.013,.639),(.146,.206,.108),'tael')
            b.tube([(s*.197,-.103,1.239),(s*.226,-.215,.992+lift*.2),
                    (s*.221,-.253,.686+lift)],[.144,.127,.099],'gold',9)
            torso((s*.22,-.341,.667+lift),(.136,.161,.116))
            for j in (-1,0,1):torso((s*.22+.075*j,-.465,.647+lift),(.048,.065,.062),'lightgold',7)
        b.ring((0,.023,1.34),.351,.064,'jade',False,14,5)
        b.star((0,-.348,1.253),.143,'lightgold',5)
        torso((0,-.382,1.263),(.064,.061,.065),'redglow')
        torso((0,-.079,1.712),(.423,.366,.376),'gold',16)
        for i in range(11):
            a=(i-1.5)*pi/8
            loc=(.426*cos(a),-.062,1.733+.398*sin(a))
            torso(loc,(.128,.192,.129),'tael')
            b.ring((loc[0],-.221,loc[2]),.06,.025,'gold',True,9,4)
        for s in (-1,1):
            torso((s*.341,-.088,1.994),(.141,.107,.161))
            torso((s*.353,-.184,1.999),(.089,.051,.112),'brass',8)
            torso((s*.163,-.391,1.812),(.141,.071,.111),'lightgold')
            torso((s*.154,-.444,1.802),(.083,.054,.089),'deep')
            torso((s*.154-.023,-.495,1.852),.026,'pearl',6)
            b.curve([(s*.022,-.436,1.868),(s*.148,-.438,1.93),(s*.313,-.348,1.93),
                     (s*.391,-.308,1.976)],[.03,.063,.041,.007],'brass',6,2)
            torso((s*.223,-.331,1.659),(.142,.108,.094))
        torso((0,-.411,1.57),(.237,.101,.098),'brass')
        torso((0,-.452,1.621),(.244,.091,.053),'darkwood')
        for s in (-1,1):
            torso((s*.105,-.462,1.668),(.142,.11,.069),'lightgold')
            profile((s*.151,-.531,1.635),[(-.036,.005),(.025,.03)],'pearl',6)
        torso((0,-.525,1.721),(.111,.069,.058),'brass')
        b.star((0,-.383,2.011),.075,'lightgold')
        b.curve([(0,.328,.785),(.124,.456,.841),(.039,.478,1.152),(-.143,.464,1.304),
                 (-.192,.442,1.16)],[.039,.066,.071,.116,.059],'gold',7,2)

def column(x,height,large):
    with b.at((x,-11,0)):
        r=.382 if large else .298
        m=1 if large else .81
        with b.at(scale=m):
            b.box((0,0,.091),(1.349,1.349,.182),'blanc')
            b.box((0,0,.221),(1.21,1.21,.079),'gold')
            profile((0,0,0),[(.254,.65),(.373,.649),(.481,.531),(.623,.531),(.688,.627),(.798,.625)],'marble')
            profile((0,0,0),[(.789,.617),(.883,.631),(.921,.522)],'gold')
            profile((0,0,0),[(.916,.513),(1.132,.411)],'blanc',16,0,True)
            for j in range(8):
                with b.at(rot=(0,0,j*pi/4)):
                    b.star((0,-.523,.561),.121,'gold')
        profile((0,0,0),[(m*1.104,r),(height,r*.95)],'lacquer',20,0,True)
        for z in (m*1.137,height-.36):
            profile((0,0,z),[(-.092,r*1.074),(-.029,r*1.164),(.011,r*1.166),(.096,r*1.065)],'gold',16,0,True)
            for s in (-1,1):
                profile((0,0,z+s*.182),[(-.025,r*1.019),(.025,r*1.02)],'gold',16,0,True)
        for j in range(8):
            with b.at(rot=(0,0,j*pi/4)):
                for z,sign in ((1.38,1),(height-.582,-1)):
                    b.curve([(-.144,-r*.932,z),(0,-r,z+sign*.289),(.144,-r*.932,z)],.019,'gold',4,2)
                    b.star((0,-r,z+sign*.083),.046,'lightgold')
        if large:
            # The gilt ribbon spirals around the column in relief, without blocking either entrance.
            for offset in (0,.156):
                path=[]
                for j in range(32):
                    t=j/31
                    a=2.5*pi*t-.47
                    path.append((r*cos(a),r*sin(a),1.887+t*2.345+offset+.13*sin(4*a)))
                b.tube(path,[.008+(.053 if not offset else .014)*sin(pi*j/31) for j in range(32)],'gold',6)
            for i in range(6):
                with b.at(rot=(0,0,i*pi/3)):
                    z=2.5+.222*i
                    path=[(-.56,.02),(-.28,.035),(.0,.094),(.24,.108),(.381,.065),
                          (.407,-.011),(.331,-.058),(.157,-.057),(.101,.0),(.173,.032)]
                    b.curve([(r*sin(a),-r*cos(a),z+h) for a,h in path],
                            [.003,.012,.018,.023,.02,.016,.016,.014,.011,.004],'gold',5,2)
        # A pair of lotus-edged wide lacquered collars on each column.
        for z in ((4.66,5.58) if large else (2.743,3.724)):
            profile((0,0,z),[(-.066,r*1.044),(.066,r*1.044)],'oxblood',16,0,True)
            for sign in (-1,1):
                profile((0,0,z+.083*sign),[(-.017,r*1.068),(.017,r*1.068)],'gold',16,0,True)
            for j in range(8):
                with b.at(rot=(0,0,j*pi/4)):
                    b.star((0,-r*1.06,z),.064,'lightgold')

def arch(span,base,depth,rise):
    n=24
    r=span*.5
    rows=[]
    for j in range(n+1):
        a=pi*j/n
        x=r*cos(a)
        z=base+rise*sin(a)
        rows.append([(x,-depth,z),(x,-depth,base+rise+.07),(x,depth,base+rise+.07),(x,depth,z)])
    b.grid(rows,'lacquer',False)
    for sign in (-1,1):
        y=sign*(depth+.01)
        for offset,sz,color in [(0,.073,'brass'),(.058,.044,'gold'),(.172,.018,'gold')]:
            b.tube([(r*cos(j*pi/n),y,base+rise*sin(j*pi/n)+offset) for j in range(n+1)],sz,color,6)
        for side in (-1,1):
            size=.19*rise
            b.star((side*r*.88,y,base+.806*rise),size,'gold',6)
            b.ball((side*r*.88,y,base+.806*rise),(.31*size,.053,.31*size),'lightgold',7,4)

def relief(span,y,z):
    # Warm gilded ruyi heads and paired cloud scrolls in the frieze.
    with b.at((0,y,z),scale=span):
        for side in (-1,1):
            curve=[(.021,.055),(.141,.003),(.253,-.081),(.365,-.091),(.457,-.058),
                   (.482,.016),(.431,.082),(.358,.086),(.324,.034),(.35,-.01),(.411,.001)]
            b.curve([(side*x,0,h) for x,h in curve],
                    [.004,.013,.019,.023,.031,.037,.029,.025,.023,.017,.003],'lightgold',6,2)
            b.curve([(side*.083,0,.067),(side*.167,0,.093),(side*.267,0,.028),
                     (side*.293,0,-.014),(side*.262,0,-.045),(side*.21,0,-.003)],
                    [.002,.009,.021,.021,.012,.003],'gold',6,2)
            b.curve([(side*.006,0,-.068),(side*.057,0,-.024),(side*.136,0,-.057),
                     (side*.163,0,-.091),(side*.11,0,-.104)],
                    [.003,.012,.024,.015,.001],'gold',5,2)
        b.ring((0,0,.032),.063,.017,'gold',True,12,5)
        b.ball((0,0,.032),.054,'lightgold',8,4)

def lintel(span,z):
    b.box((0,0,z+.477),(span,.515,.851),'oxblood')
    b.box((0,0,z+.456),(span,.533,.687),'lacquer')
    for h,w,d,c in [(0,.104,.627,'gold'),(.1,.107,.661,'oxblood'),(.173,.044,.583,'gold'),
                    (.792,.057,.578,'gold'),(.911,.139,.798,'oxblood'),(.994,.07,.745,'gold'),
                    (1.144,.244,.737,'persian'),(1.296,.076,.812,'gold')]:
        b.box((0,0,z+h),(span+.1,d,w),c)
    count=int(span/.368)
    for j in range(count):
        x=span*((j+.5)/count-.5)
        b.box((x,0,z+1.136),(.092,.83,.219),'turquoise')
        for s in (-1,1):
            b.star((x,s*.428,z+1.139),.087,'gold')
    for s in (-1,1):
        if span<5:
            relief(1.792,s*.283,z+.474)
        else:
            for side in (-1,1):
                with b.at((side*2.263,0,0)):relief(1.265,s*.283,z+.474)

def brackets(x,z,size):
    with b.at((x,0,z),scale=size):
        b.box((0,0,.093),(.38,.82,.179),'gold')
        for s in (-1,1):
            with b.at((.342*s,0,.195),(0,-s*.32,0)):
                b.box((0,0,0),(.445,.711,.172),'lacquer')
            b.box((.49*s,0,.341),(.213,1.329,.233),'jadedark')
            b.box((.49*s,0,.474),(.319,1.57,.107),'gold')
            for k in (-1,1):
                with b.at((.285*s,.65*k,.679),(k*.26,0,0)):
                    b.box((0,0,0),(.811,.782,.16),'lacquer')
                    b.box((0,0,.117),(.853,.822,.075),'gold')
                b.box((.504*s,.91*k,.906),(.346,.442,.245),'jadedark')
        b.box((0,0,.261),(.206,1.598,.253),'jade')
        b.box((0,0,.422),(.252,1.747,.112),'gold')
        b.box((0,0,.583),(.162,1.91,.196),'jadedark')
        for s in (-1,1):
            b.star((0,s*.97,.546),.11,'gold')

def chiwen(x,h,s,size):
    """A pair of roof-ridge finials, curled tails and gilded dorsal spines."""
    with b.at((x,0,h),(0,0,0),size):
        path=[(-.285,0),(-.066,.097),(.021,.357),(.179,.569),(.357,.55),
              (.427,.442),(.351,.348),(.269,.381),(.264,.451)]
        b.curve([(s*t,0,z) for t,z in path],[.059,.289,.171,.107,.083,.074,.053,.037,.01],'gold',8,3)
        for side in (-1,1):
            b.ball((-.096*s,.258*side,.164),.048,'aqua',7,4)
        for j in range(4):
            with b.at((s*(j*.071-.019),0,.342+j*.073),(0,s*.49,0)):
                b.curve([(0,0,0),(-.057*s,0,.168),(-.227*s,0,.262)],
                        [.062,.048,.004],'lightgold',5,2)

def roof(width,depth,level,rise,large):
    """Scrolled hip roof, variable tile pitch, copper rolls and flying eaves."""
    r=width*.5
    lip=.866 if large else .557
    n=46 if large else 20
    ridge=r*(.615 if large else .458)
    def eave(p,t,s,dh=0):
        return (p*((1-t)*r+t*ridge),s*depth*(1-t),level+rise*t*t+
                lip*abs(p)**5*(1-.893*t)+dh)
    def side(p,t,s,dh=0):
        return (s*((1-t)*r+t*ridge),p*depth*(1-t),level+rise*t*t+
                lip*(abs(p)**5*(1-t)+.107*t)+dh)
    for s in (-1,1):
        for fn,div in [(eave,n),(side,14 if large else 9)]:
            def path(t,d):
                return [fn(j/div*2-1,t,s,d) for j in range(div+1)]
            # Near to far facing top, underside and the copper fascia.
            rows=[path(k/6,0) for k in range(7)]
            front=(fn==eave and s==-1) or (fn==side and s==1)
            b.grid(rows if front else rows[::-1],'jade',True,False,False)
            under=[path(k/6,-.196) for k in range(7)]
            b.grid(under[::-1] if front else under,'oxblood',True,False,False)
            strip=[path(0,d) for d in (.006,-.198)]
            b.grid(strip[::-1] if front else strip,'cinnabar',True,False,False)
            for z,rad,color in ((-.194,.064,'gold'),(-.112,.031,'jadedark'),(-.014,.051,'lightgold')):
                b.tube(path(0,z),rad,color,6)
            for j in range(1,div):
                p=j/div*2-1
                rib=[fn(p,k/6,s,.003) for k in range(7)]
                b.tube(rib,.058 if large else .051,('turquoise','celadon','turquoise','jade')[j%4],5)
                b.tube([fn(p,.059,s,-.007),fn(p,-.014,s,-.007)],.064,'gold',6)
                if fn==eave:
                    b.tube([fn(p,.68,s,-.191),fn(p,.062,s,-.191)],.062,'lacquer',5)
                    b.tube([fn(p,.119,s,-.191),fn(p,.046,s,-.191)],.066,'gold',5)
        for k in (-1,1):
            b.tube([eave(k,t/9,s,.057) for t in range(10)],.107,'gold',8)
            b.tube([eave(k,t/9,s,.139) for t in range(10)],.055,'lightgold',6)
            x,y,h=eave(k,0,s,.029)
            with b.at((x,y,h),scale=1 if large else .66):
                b.curve([(-k*.392,-s*.373,-.13),(-k*.036,-s*.024,.041),
                          (k*.102,s*.086,.243),(k*.148,s*.168,.532)],
                        [.123,.11,.068,.005],'gold',8,3)
                for i in range(3):
                    b.curve([(-k*.372,-s*.322,-.061),(-k*.136,-s*.128,.081+i*.074),
                             (k*(.225-i*.196),s*.106,.199+i*.171)],
                            [.087,.063,.006],'lightgold',6,2)
            for i in range(1,5):
                x,y,h=eave(k,i*.106,s,.154)
                with b.at((x,y,h),scale=.89-.107*i):
                    profile((0,0,0),[(0,.108),(.095,.128),(.223,.056),(.303,.116,.083,.03,.039),(.415,.041)],'gold',6)
            if large: lantern(k*(r-.51),s*(depth-.319),level+.019,1)
            elif k>0:lantern(k*(r-.442),s*(depth-.25),level+.118,.795)
        chiwen(s*ridge,level+rise+.178,s,1.04 if large else .673)
    for h,siz,material in [(.014,.194,'gold'),(.152,.289,'jade'),(.253,.105,'gold')]:
        b.box((0,0,level+rise+h),(ridge*2,.35 if material=='jade' else .388,siz),material)
    for i in range(-3,4):
        x=i*ridge*.237
        with b.at((x,0,level+rise+.277),scale=(1 if large else .657)) :
            profile((0,0,0),[(0,.115),(.072,.139),(.155,.075),(.317,.014)],'gold')
    with b.at((0,0,level+rise+.29),scale=1 if large else .72):
        for sign in (-1,1):
            b.curve([(sign*.562,0,.016),(sign*.285,0,.233),(sign*.392,0,.457),(sign*.539,0,.342),(sign*.422,0,.277)],
                    [.031,.065,.046,.035,.01],'gold',6,3)
        b.ring((0,0,.309),.221,.043,'gold',True,16,6)
        b.ball((0,0,.307),.153,'aqua',10,6)
        profile((0,0,0),[(.489,.041),(.589,.077),(.836,.005)],'gold')

def plaque(z):
    b.bevel((0,0,z),(2.989,.896,1.158),.061,'gold',2)
    b.box((0,0,z),(2.848,.908,1.021),'jadedark')
    b.box((0,0,z),(2.702,.919,.936),'lightgold')
    b.box((0,0,z),(2.642,.926,.886),'persian')
    for s in (-1,1):
        for t in (-1,1):
            b.star((s*1.486,t*.477,z),.222,'gold',5)
            b.ball((s*1.486,t*.517,z),.08,'aqua',7,4)
        with b.at((s*1.436,0,z),rot=(0,s*pi/4,0)):
            b.box((0,0,0),(.749,.871,.749),'gold')
            b.box((0,0,0),(.605,.899,.605),'jade')

def inscription(z):
    """Emboss a readable inscription on both faces. Converted outlines need no client fonts."""
    name='南天门'
    path=next((Path(p) for p in (os.getenv('NANTIAN_FONT',''),os.getenv('PALACE_FONT',''),
               '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',
               '/System/Library/Fonts/PingFang.ttc','C:/Windows/Fonts/simhei.ttf')
               if Path(p).is_file()),None)
    if not path:
        raise FileNotFoundError('Provide a Chinese typeface with NANTIAN_FONT, e.g. Noto Serif CJK Bold.')
    data=bpy.data.curves.new('南天门',type='FONT')
    data.body=name;data.font=bpy.data.fonts.load(str(path))
    data.align_x='CENTER';data.align_y='CENTER'
    data.size=.754;data.space_character=1.07;data.extrude=.037;data.resolution_u=3
    temp=bpy.data.objects.new('Inscription',data)
    sc.collection.objects.link(temp)
    mesh=bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(temp,do_unlink=True)
    bpy.data.curves.remove(data)
    x0=min(v.co.x for v in mesh.vertices)
    x1=max(v.co.x for v in mesh.vertices)
    y0=min(v.co.y for v in mesh.vertices)
    y1=max(v.co.y for v in mesh.vertices)
    scale=min(2.24/(x1-x0),.71/(y1-y0))
    for v in mesh.vertices:
        v.co.x=(v.co.x-.5*(x1+x0))*scale
        v.co.y=(v.co.y-.5*(y1+y0))*scale
    # Bake both outlines at the same transform as the gate for web draw-call batching.
    vertices=[v.co[:] for v in mesh.vertices]
    faces=[f.vertices[:] for f in mesh.polygons]
    for s in (-1,1):
        with b.at((0,-11+s*.481,z),(pi/2,0,0 if s<0 else pi)):
            b.add(vertices,faces,'lightgold')
    bpy.data.meshes.remove(mesh)
    finish(name)

def portal():
    for s in (-1,1):
        column(3.12*s,7.27,True)
        column(5.42*s,4.95,False)
        guardian(s)
        finish(('East' if s>0 else 'West')+' • guardian and pillars')
    for s in (-1,1):
        with b.at((s*4.27,-11,0),(0,0,0 if s>0 else pi)):
            arch(2.36,2.985,.226,1.03)
            lintel(2.747,4.015)
            for x in (-.899,0,.899):brackets(x,4.747,.712)
            with b.at((.129,0,0)):
                roof(3.71,1.203,5.527,.813,False)
        finish(('East' if s>0 else 'West')+' • wing archway')
    with b.at((0,-11,0)):
        arch(6.24,5.737,.239,.874)
        lintel(6.799,6.612)
        for x in (-3.107,-2.04,-1.014,0,1.014,2.04,3.107):
            brackets(x,7.336,1)
        plaque(7.071)
        roof(9.23,1.607,8.423,.921,True)
    finish('Nantianmen • central hip roof and portal')
    inscription(7.071)

platform()
bridge_deck()
parapets()
b=Sculpt(collection('02 • Nantianmen'))
portal()
print('TRIANGLES total',triangles,flush=True)
assert triangles<=165000,'Exceeded the archway triangle budget'
out=ROOT/'dist/v7/Nantian.glb'
out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=False,
                          export_texcoords=False,export_yup=True)
studio=collection('03 • Preview')
light(studio,(-18,-22,31),3.6,.152,(1,.815,.585),True)
light(studio,(9,-25,14),1598,8,(1,.784,.613))
light(studio,(12,-7,13),3715,8,(1,.861,.653))
overview=camera(studio,'Over the clouds',(-22,-44,16),(0,-22,1.31),41)
detail=camera(studio,'Along the causeway',(1,-26,2.52),(0,-11,5.51),24)
detail.data.type='PERSP';detail.data.lens=25
sc.render.resolution_x=1176;sc.render.resolution_y=792
sc.camera=overview
save('Nantian')
if folder:=os.getenv('NANTIAN_PREVIEW'):
    for key,cam in [('bridge',detail),('bridge-overview',overview)]:
        sc.camera=cam
        sc.render.filepath=str(Path(folder)/(key+'.png'))
        bpy.ops.render.render(write_still=True)
