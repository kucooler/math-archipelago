"""Nantianmen and the jade cloud bridge. Run with Blender 4.5 -b -P art/tools/v7_bridge.py.
Set NANTIAN_PREVIEW to a directory for PNG previews. For the text, install
Noto Serif CJK Bold or pass NANTIAN_FONT=/path/to/Chinese/font.ttc.

All engineering surfaces are in metres. The V8 gateway meshes use a distinct Gate_ prefix so
their original world coordinates can be moved as one in Three.js.
Blender XY translates to Three.js X,-Z. North is +Y here. The platform is
centred at Y=-30, the guardian gate at -11, the terrace and deck top at 0.
"""
import os
import sys
from pathlib import Path
from math import atan2, acos, hypot, tan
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
    'bone':'E5CBAC','aqua':'64DFD6','cerulean':'067278',
    'marine':'285566','sienna':'AE5030','bronze':'977145',
    'marble':'D7DBD5','slate':'88979F','smoke':'A7B9C0',
    'frost':'F1EDE8','alabaster':'EDE9E5','chalk':'E8E6E6','snow':'F5F1EB',
    'carving':'DFE5DE','shade':'B7C8C6','shadow':'93A9A8','inset':'C7D4CE',
    'parchment':'FFF2B8','silk':'FFC760',
})
for color in ('jade','turquoise','jadedark','cinnabar','lacquer','oxblood'):
    mat(color).node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.31
for color in ('blanc','frost','alabaster','chalk','snow','carving'):
    mat(color).node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.36
for color, strength in [('redglow',.52),('silk',1.9),('parchment',1.3),('aqua',.4)]:
    bs=mat(color).node_tree.nodes.get('Principled BSDF')
    bs.inputs['Emission Color'].default_value=linear(color)
    bs.inputs['Emission Strength'].default_value=strength
b = Sculpt(collection('01 • Jade terrace'))
triangles = 0

def finish(label):
    global triangles
    if b.col.name.startswith('02'):
        label='Gate_'+label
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

def cloud_ribbon(path, width, z=.004, detail=4):
    """Raised gold strip with rounded, polished shoulders and a recessed edge."""
    points=[V((x,y)) for x,y in path]
    sections=[[],[],[],[]]
    widths=[width]*len(points) if isinstance(width,(int,float)) else width
    sequence=[]
    for i in range(len(points)-1):
        a,p,q,d=points[max(0,i-1)],points[i],points[i+1],points[min(i+2,len(points)-1)]
        for j in range(detail):
            t=j/detail
            loc=(2*p+(q-a)*t+(2*a-5*p+4*q-d)*t*t+(-a+3*p-3*q+d)*t**3)*.5
            sequence.append((loc,widths[i]*(1-t)+widths[i+1]*t))
    sequence.append((points[-1],widths[-1]))
    for i,(loc,width) in enumerate(sequence):
        dx,dy=(sequence[min(i+1,len(sequence)-1)][0]-sequence[max(0,i-1)][0]).normalized()
        for line,(k,h) in zip(sections,[(.585,-.0042),(.37,.001),(-.37,.001),(-.585,-.0042)]):
            line.append((loc.x+k*width*dy,loc.y-k*width*dx,z+h))
    for i,c in enumerate(('brass','gold','lightgold')):
        b.grid(sections[i:i+2],c,False,False,False)

def ruyi():
    """A single asymmetrical ruyi and hand-drawn tendrils, designed for the low camera."""
    with b.at((0,.739,0)):
        ring(.628,.008,.003,'lightgold',128)
        ring(.642,.011,.002,'gold',128)
        cloud_ribbon([(-.197,.026),(-.276,.128),(-.269,.266),(-.165,.367),
            (.017,.412),(.178,.346),(.222,.195),(.16,.079),(.022,.038),
            (-.077,.084),(-.07,.179),(.007,.222),(.068,.182),(.038,.148),(.01,.159)],
            [.01,.026,.039,.044,.036,.034,.043,.047,.032,.029,.025,.022,.018,.012,.002])
        cloud_ribbon([(-.225,.069),(-.389,.057),(-.495,-.031),(-.49,-.146),
            (-.441,-.198),(-.429,-.312),(-.342,-.393),(-.19,-.416),(-.068,-.366),
            (-.021,-.253),(-.075,-.157),(-.189,-.127),(-.269,-.182),
            (-.247,-.253),(-.187,-.245),(-.175,-.215)],
            [.024,.027,.021,.022,.014,.026,.037,.042,.04,.028,.03,.022,.026,.02,.008,.001])
        cloud_ribbon([(-.001,-.294),(.111,-.304),(.212,-.263),(.276,-.219),(.417,-.18),
            (.499,-.059),(.471,.087),(.377,.155),(.213,.152)],
            [.015,.02,.027,.022,.035,.047,.027,.018,.008])
        cloud_ribbon([(.253,-.239),(.151,-.172),(.136,-.078),(.201,-.008),
            (.309,-.001),(.337,-.068),(.298,-.102),(.269,-.072)],
            [.008,.021,.027,.029,.022,.02,.014,.002])
        cloud_ribbon([(-.445,-.217),(-.535,-.168),(-.578,.005),(-.541,.178),
            (-.42,.334),(-.256,.441),(-.048,.507),(.094,.521),(.258,.458),
            (.286,.375),(.406,.371),(.535,.25),(.571,.073),(.546,-.063)],
            [.006,.019,.03,.043,.025,.016,.025,.03,.024,.011,.018,.022,.014,.002])
        cloud_ribbon([(-.52,.239),(-.39,.299),(-.262,.23)],[.006,.013,.002])
        cloud_ribbon([(-.056,-.396),(.068,-.469),(.258,-.422),(.426,-.303),
            (.49,-.16),(.531,-.135)],[.005,.019,.026,.032,.016,.002])

    # Sparse outer clouds leave room for contact shadows and reflections.
    curl=[(-.09,-.58),(-.021,-.417),(.196,-.262),(.362,-.098),(.392,.093),
          (.314,.22),(.133,.268),(-.023,.198),(-.063,.086),(-.011,.01),
          (.084,-.012),(.154,.04),(.135,.106),(.074,.112),(.065,.073)]
    for i in range(5):
        with b.at((0,.716,0),(0,0,i*TAU/5+.122)):
            with b.at((.04,1.454,.001)):
                cloud_ribbon(curl,[.012,.016,.02,.024,.033,.029,.023,.027,.03,.024,.018,.024,.007,.011,.002])
                cloud_ribbon([(-.058,-.494),(-.132,-.257),(-.272,-.181),(-.451,-.186),
                    (-.553,-.297),(-.652,-.33),(-.756,-.242),(-.781,-.094),(-.701,.057),
                    (-.505,.131),(-.353,.107),(-.283,.003),(-.318,-.084),(-.423,-.088),
                    (-.446,-.034),(-.39,-.011)],
                    [.003,.015,.021,.019,.016,.024,.033,.023,.028,.027,.021,.019,.017,.013,.01,.002])
                cloud_ribbon([(.38,-.052),(.547,-.068),(.689,.002),(.725,.165),
                    (.653,.275),(.516,.315),(.437,.268),(.448,.196),(.519,.202)],
                    [.004,.018,.023,.031,.032,.018,.02,.016,.002])
                cloud_ribbon([(-.756,-.246),(-.813,-.113),(-.799,.025),(-.687,.166),(-.459,.247),
                    (-.336,.217),(-.247,.228),(-.141,.307),(.105,.358),(.258,.331),
                    (.396,.347),(.575,.436),(.693,.403)],
                    [.011,.017,.024,.029,.017,.009,.016,.023,.022,.015,.012,.021,.002])
                cloud_ribbon([(.562,.434),(.766,.457),(.9,.364),(.948,.24),(.887,.155)],
                    [.001,.011,.022,.011,.002])
    with b.at((0,.644,0)):
        for r,w,c in [(2.318,.009,'lightgold'),(2.343,.024,'gold'),(2.366,.008,'brass')]:
            ring(r,w,.003,c,160)
        for i in range(24):
            with b.at(rot=(0,0,TAU*i/24)):
                for sign in (-1,1):
                    cloud_ribbon([(0,2.375),(.088*sign,2.429),(.156*sign,2.413),(.184*sign,2.362)],
                                [.001,.012,.011,.001],.003,2)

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
                         (.28,-.066),(.16,-.056),(.039,-.092)]),.022*scale,.002,'lightgold')
    flat([(0,.267*scale),(.103*scale,.13*scale),(0,.032*scale),(-.103*scale,.13*scale)],.0023,'gold')

def tile_ring(r1,r2,count,z,t=0,pattern=('alabaster','frost','snow','chalk')):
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
        disc(5.27,-.009,'shade',112)
        tile_ring(3.709,5.27,28,-.002,.5)
        tile_ring(3.062,3.705,24,-.002)
        # A continuous central slab prevents radial seams across the gold relief.
        disc(3.056,-.002,'frost',144)
        ruyi()
        for r,w,c in [(3.055,.016,'gold'),(3.085,.006,'lightgold'),
                      (4.626,.023,'gold'),(4.66,.008,'lightgold')]:
            ring(r,w,.001,c,160)
    finish('Terrace • ruyi cloud inlaid in white jade')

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
    for j in range(18):
        y=-25.25+(j+.5)*13.25/18
        h=13.25/18-.005
        for s in (-1,1):
            color=('alabaster','frost','snow','chalk')[(j+s)%4]
            b.box((s*.841,y,-.041),(1.678,h,.082),color)
            b.box((s*1.994,y,-.041),(.619,h,.082),'chalk' if j%2 else 'frost')
    for s in (-1,1):
        for offset,w,c in [(1.692,.021,'gold'),(1.729,.008,'lightgold'),(1.998,.012,'gold')]:
            b.box((s*offset,center,.0006),(w,13.25,.004),c)
    finish('Causeway • marble paving and lower arches')

def temple_light(hero):
    """Gilded hexagonal lantern. Corner rolls extend into free-standing upturned ears."""
    n=6
    profile((0,0,0),[(-.018,.082),(.047,.145),(.066,.182),(.082,.191)],'gold',n,0)
    profile((0,0,0),[(.079,.193),(.098,.216),(.129,.22)],'brass',n,0)
    profile((0,0,0),[(.11,.239),(.131,.239),(.155,.211)],'gold',n,0)
    profile((0,0,0),[(.147,.192),(.461,.196)],'silk',n,0)
    profile((0,0,0),[(.446,.209),(.473,.224),(.489,.227)],'brass',n,0)
    # Interpolating the upturn between purlins keeps the eaves curved at the corners.
    edges=[(.477,.217,.011),(.506,.289,.044),(.542,.291,.047),
           (.55,.216,.033),(.59,.121,.008),(.634,.069,0)]
    rows=[]
    sides=5 if hero else 2
    for z,r,lift in edges:
        row=[]
        for j in range(n):
            for k in range(sides):
                a0=TAU*j/n
                a1=TAU*(j+1)/n
                t=k/sides
                row.append((r*((1-t)*cos(a0)+t*cos(a1)),
                            r*((1-t)*sin(a0)+t*sin(a1)),z+lift*abs(1-2*t)**2))
        rows.append(row)
    for j,material in enumerate(('brass','gold','lightgold','gold','gold')):
        b.grid(rows[j:j+2],material,True,True,False)
    profile((0,0,0),[(.616,.068),(.649,.083),(.684,.049),(.766,.009)],'gold',8)
    if hero:
        b.ball((0,0,.703),.049,'lightgold',10,5)
        for j in range(6):
            with b.at(rot=(0,0,(j+.5)*TAU/6)):
                # Alternating warm bronze ridges make the gold canopy legible when lit from above.
                for k in (-1,1):
                    b.tube([(.07,k*.011,.637),(.124,k*.027,.588),(.189,k*.04,.564),
                            (.234,k*.057,.555)],[.005,.009,.01,.003],'brass',4)
                b.tube([(.25,0,.513),(.242,0,.473),(.227,0,.449),(.212,0,.431)],
                       [.012,.008,.016,.002],'lightgold',5)

    for j in range(n):
        with b.at(rot=(0,0,j*TAU/n)):
            b.tube([(.192,0,.14),(.196,0,.468)],.019,'gold',6)
            b.tube([(.066,0,.643),(.177,0,.592),(.262,0,.578),(.307,0,.607),
                    (.333,0,.661)],[.009,.015,.017,.015,.003],'lightgold',5)
            if hero:
                profile((.193,0,0),[(.135,.023),(.169,.03),(.203,.022)],'lightgold',6)
                profile((.197,0,0),[(.408,.022),(.444,.03),(.475,.023)],'lightgold',6)
                b.tube([(.214,0,.104),(.217,0,.061),(.218,0,.045),(.219,0,.017)],
                       [.016,.011,.023,.003],'lightgold',5)
        if hero or j in (1,4):
            with b.at((0,0,.299),rot=(0,0,(j-1)*TAU/n)):
                # Floral lattice and central white silk disc.
                path=[]
                steps=24 if hero else 12
                for k in range(steps):
                    angle=k*TAU/steps
                    radius=.057+.013*cos(4*angle)
                    path.append((radius*cos(angle),-.174,radius*sin(angle)))
                b.tube(path,.008,'brass',4,True)
                b.star((0,-.179,0),.044,'brass',6)
                if hero:
                    for sign in (-1,1):
                        for h in (-1,1):
                            b.tube([(.037*sign,-.175,h*.143),(.037*sign,-.175,h*.113),
                                    (.073*sign,-.175,h*.113),(.073*sign,-.175,h*.078)],
                                   .007,'brass',4)
                    b.ball((0,-.19,0),.014,'parchment',6,3)
                    for h in (-1,1):
                        b.tube([(-.016,-.174,h*.115),(0,-.174,h*.091),(.016,-.174,h*.115)],
                               [.002,.009,.002],'brass',4)


def post(lamp=0):
    """Fluted marble pier with gold bands, lotus-bud finial or a pagoda lantern."""
    hero=lamp==2
    for center,size,c in [(.063,(.304,.304,.127),'alabaster'),
                          (.139,(.256,.256,.032),'shade'),
                          (.17,(.252,.252,.033),'gold')]:
        b.box((0,0,center),size,c)
    rows=[]
    for z,r in [(.177,.117),(.206,.109),(.791,.107),(.822,.119)]:
        rows.append([(r*x,r*y,z) for x,y in [(1,.778),(.778,1),(-.778,1),(-1,.778),
                                               (-1,-.778),(-.778,-1),(.778,-1),(1,-.778)]])
    b.grid(rows,'frost',False)
    b.box((0,0,.839),(.253,.253,.041),'gold' if lamp else 'snow')
    # A subtle recessed scroll line reads along the light-facing edge.
    for k in (range(4) if hero else (0,2)):
        with b.at(rot=(0,0,k*pi/2)):
            b.box((0,-.109,.483),(.138,.004,.506),'alabaster')
            for sign in (-1,1):
                b.box((.068*sign,-.113,.49),(.007,.005,.54),'shade')
            if hero:
                for sign in (-1,1):
                    b.curve([(-.065,-.11,.476+sign*.235),(0,-.11,.476+sign*.273),
                             (.065,-.11,.476+sign*.235)],.004,'gold',4,3)
                b.star((0,-.111,.662),.029,'gold')
    if lamp:
        profile((0,0,0),[(.857,.141),(.883,.154),(.925,.095)],'gold',8)
        with b.at((0,0,.924),scale=1 if hero else .688):
            temple_light(hero)
    else:
        profile((0,0,0),[(.855,.095),(.868,.109),(.894,.093)],'gold',8)
        profile((0,0,0),[(.892,.069),(.926,.102),(.997,.094),(1.057,.021)],'lightgold',8,0,True)
        for k in range(4):
            with b.at(rot=(0,0,k*pi/2)):
                b.tube([(0,-.037,.882),(.046,-.087,.918),(.048,-.079,.975),
                        (0,-.055,1.038)],[.016,.023,.019,.002],'gold',5)

def railing(length,close=False):
    """Two-tier carved screen with a pierced upper register and cloud relief."""
    for z,depth,h,c in [(.048,.181,.096,'alabaster'),(.121,.164,.047,'snow'),
                        (.146,.151,.012,'gold'),(.311,.093,.314,'inset'),
                        (.474,.137,.037,'carving'),(.511,.154,.043,'snow'),
                        (.697,.126,.019,'gold'),(.733,.149,.063,'carving'),
                        (.773,.192,.025,'snow')]:
        b.box((0,0,z),(length,depth,h),c)
    span=length*.5-.108
    for side in (-1,1):
        # Pierced opening and ogee braces at the top.
        b.tube([(side*(span-x),0,h) for x,h in ((.017,.516),(.078,.521),(.132,.547),
                (.147,.599),(.104,.628),(.071,.604))],
               [.052,.044,.039,.036,.031,.017],'alabaster',5)
        b.tube([(side*(span-x),0,h) for x,h in ((.006,.494),(.054,.624),(.107,.669),(.211,.693))],
               [.046,.043,.037,.02],'carving',5)
        if close:
            b.star((side*(span-.061),-.077,.736),.035,'gold',5)
            b.tube([(side*(span-x),-.039,h) for x,h in ((.002,.521),(.047,.623),(.108,.681),(.199,.692))],
                   [.006,.009,.008,.002],'lightgold',4)
    for side in (-1,1):
        # Marble strips carve raised highlights onto the inlaid panel.
        def motif(path,widths,depth,c):
            pts=[(side*span*x,depth,h) for x,h in path]
            if close and len(path)>6 and c=='snow':
                b.curve(pts,widths,c,5,2)
            else:
                b.tube(pts,widths,c,4)
        motif([(.00,.257),(.129,.347),(.289,.387),(.455,.334),(.613,.263),
               (.754,.224),(.903,.253),(.963,.332),(.914,.387),(.819,.405),
               (.757,.367),(.781,.32),(.846,.327)],
              [.028,.038,.041,.035,.027,.03,.044,.037,.035,.031,.024,.023,.009],
              -.05,'snow')
        motif([(.142,.323),(.169,.268),(.282,.227),(.389,.225),(.493,.257),(.443,.316)],
              [.019,.026,.029,.027,.019,.004],-.05,'carving')
        if close:
            motif([(.008,.359),(.133,.419),(.247,.434),(.398,.391),(.58,.323),
                   (.664,.276),(.779,.28),(.87,.306)],
                  [.002,.007,.009,.006,.005,.007,.01,.002],-.076,'gold')
            motif([(.408,.341),(.55,.395),(.677,.425),(.723,.382),(.681,.353)],
                  [.015,.03,.027,.02,.008],-.051,'carving')
    if close:
        b.star((0,-.068,.312),.105,'carving',6)
        b.star((0,-.097,.312),.043,'lightgold')

def parapets():
    count=8
    r=5.104
    start=acos(2.204/r)
    y=-30+r*sin(start)
    step=(-12.236-y)/count
    for s in (-1,1):
        dx=s*2.204
        for i in range(count+1):
            with b.at((dx,y+step*i,0),(0,0,-s*pi/2 if i else 0)):
                post(2 if i==0 else int(i%2==0))
            if i<count:
                with b.at((dx,y+step*(i+.5),0),(0,0,-s*pi/2)):
                    railing(step,i<2)
    count=16
    da=(pi+2*start)/count
    for i in range(count):
        a=start-i*da
        if i:
            with b.at((r*cos(a),-30+r*sin(a),0),(0,0,a+pi/2)):post()
        a-=da*.5
        with b.at((r*cos(da*.5)*cos(a),-30+r*cos(da*.5)*sin(a),0),(0,0,a-pi/2)):
            railing(2*r*sin(da*.5),i<3 or i>=count-3)
    finish('Balustrade • relief screens and gilded pagoda lanterns')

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
assert triangles<=200000,'Exceeded the archway triangle budget'
out=ROOT/'dist/v7/Nantian.glb'
out.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_animations=False,
                          export_texcoords=False,export_yup=True)
studio=collection('03 • Preview')
light(studio,(-18,-22,31),3.6,.152,(1,.815,.585),True)
light(studio,(9,-25,14),1598,8,(1,.784,.613))
light(studio,(12,-7,13),3715,8,(1,.861,.653))
overview=camera(studio,'Over the clouds',(-22,-44,16),(0,-22,1.31),50)
detail=camera(studio,'Along the causeway',(1,-26,2.52),(0,-11,5.51),24)
detail.data.type='PERSP';detail.data.lens=25
opening=camera(studio,'The cloud path • opening shot',(0,-31.96,.85),(0,-30,.87),2)
opening.data.type='PERSP'
opening.data.lens=opening.data.sensor_width*9/(32*tan(radians(49/2)))
opening.data.clip_start=.04
sc.render.resolution_x=1280;sc.render.resolution_y=720
sc.camera=overview
save('Nantian')
if folder:=os.getenv('NANTIAN_PREVIEW'):
    for key,cam in [('bridge',opening),('bridge-overview',overview)]:
        if os.getenv('NANTIAN_FRONT_ONLY') and cam!=opening:continue
        sc.camera=cam
        sc.render.filepath=str(Path(folder)/(key+'.png'))
        bpy.ops.render.render(write_still=True)
