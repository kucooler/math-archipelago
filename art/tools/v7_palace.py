"""Lingxiao • walkable Hall of the Celestial Meridian.

Run in Blender 4.5 with -b -P art/tools/v7_palace.py. Blender +Y points
from the first step towards the throne. GLTF export maps (X,Y,Z) to (X,Z,-Y).
The optional PALACE_RENDER directory gets two perspective test shots.
"""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import *
from math import atan2
import random

sc=reset()
palette.update(
    cinnabar='BF342B', lacquer='992632', vermilion='E4492D', shadow='481E32',
    indigo='12305A', ultramarine='255198', peacock='155064', ocean='144B5C',
    jade='50C4AC', jadeite='A2DFD0', glaze='007D78', turquoise='119E98',
    lapis='136775', midnight='18284C', jet='24173E', amber='FF9243',
    gold='E8AC42', lightgold='FFE589', brass='BC6D26', copper='924425',
    marble='F4EBD7', alabaster='F9F4DF', granite='C0CAD1', pearl='DFE8E2',
    bluemist='9DB9C9', cloud='E9E3CB', lead='426073', silk='FFE4AA',
    ember='FF6530', butter='FFEFB1', sapphire='57FFEC')
for c,s in [('glaze',.26),('turquoise',.23),('ocean',.4),('lapis',.28),
            ('jade',.27),('vermilion',.34),('cinnabar',.37),('peacock',.32)]:
    mat(c).node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=s
for c,s in [('ember',.53),('butter',.85),('sapphire',.65),('silk',.19)]:
    bs=mat(c).node_tree.nodes.get('Principled BSDF')
    bs.inputs['Emission Color'].default_value=linear(c)
    bs.inputs['Emission Strength'].default_value=s

b=Sculpt(collection('01 · White nephrite terrace'))
box,rod,ball,curve,ring,lathe=b.box,b.tube,b.ball,b.curve,b.ring,b.lathe
rng=random.Random(1729)
sides=(-1,1)

def finish(name):
    obj=b.finish(name)
    print(name, sum(len(p.vertices)-2 for p in obj.data.polygons),'triangles',flush=True)
    return obj

def diamond(p,w,h,col,depth=.065):
    x,y,z=p
    verts=[(x+w,y,z),(x,y,z+h),(x-w,y,z),(x,y,z-h),(x,y-depth,z)]
    b.add(verts,[(i,(i+1)%4,4) for i in range(4)],col)

def loopxy(r,z,w,col,n=32):
    ring((0,0,z),r,w,col,False,n,4)

# Incised cloud and wave motifs are on the local XZ plane.
def ruyi(scale,strokes=1,shade='gold'):
    for sign in sides:
        pts=[(0,0,.018),(.078,0,.137),(.203,0,.139),(.265,0,.046),(.216,0,-.016),
             (.15,0,.003),(.161,0,.061),(.205,0,.047)]
        rod([(sign*x*scale,y,z*scale) for x,y,z in pts],
            [r*scale for r in (.026,.027,.024,.022,.021,.017,.013,.006)],shade,4)
        if strokes>1:
            pts=[(.288,.102),(.345,.168),(.475,.158),(.535,.081),(.511,.017),(.43,.023),(.439,.088)]
            rod([(sign*x*scale,0,z*scale) for x,z in pts],.018*scale,shade,4)
    diamond((0,-.01,.121*scale),.047*scale,.101*scale,'lightgold')

def rail(a,d,count,posts=True):
    # Uniform handrail dimensions also on the rising flights.
    a,d=V(a),V(d)
    v=d-a
    yaw=atan2(v.y,v.x)
    span=sqrt(v.x*v.x+v.y*v.y)/count
    slope=atan2(v.z,span*count)
    for j in range(count+1):
        p=a+v*(j/count)
        if posts and j<count:
            with b.at(p,(0,0,yaw)):
                box((0,0,.36),(.203,.2,.79),'marble')
                box((0,0,.127),(.258,.258,.208),'pearl')
                box((0,0,.714),(.255,.255,.087),'alabaster')
                box((0,0,.788),(.206,.206,.058),'gold')
                lathe((0,0,.817),[(0,.072),(.095,.13),(.19,.099),(.256,.026)],'alabaster',7)
        if j==count:break
        with b.at(p+v*(.5/count),(0,-slope,yaw)):
            for z,h,w,col in [(.116,.143,.174,'granite'),(.221,.058,.176,'marble'),(.57,.081,.138,'pearl'),(.635,.068,.164,'alabaster')]:
                box((0,0,z),(v.length/count,w,h),col)
            for side in sides:
                with b.at((v.length/count*.266*side,0,.405),(0,pi/4,0)):
                    box((0,0,0),(.192,.088,.192),'marble')
            with b.at((0,0,.401),(0,pi/4,0)):
                box((0,0,0),(.282,.1,.282),'marble')
                box((0,0,0),(.166,.107,.166),'gold')
                box((0,0,0),(.113,.114,.113),'glaze')

def terrace():
    for h,z,w,d,col in [
        (3.5,-.6,19.8,15.8,'bluemist'),(.22,1.1,20,16,'pearl'),
        (.325,1.42,19.62,15.62,'granite'),(.08,1.61,19.6,15.6,'brass'),
        (.325,1.81,19.85,15.85,'pearl'),(.135,2.04,20.1,16.1,'alabaster'),
        (.1,2.145,20,16,'gold'),(.185,2.29,20,16,'lead')]:
        box((0,12,z),(w,d,h),col)
    for i in range(10):
        for j in range(8):
            inside=2<=j<=6 and 1<=i<=8
            col=rng.choice(('DDE8DD','D8E4DD','DAE7E6')) if inside else rng.choice(('marble','pearl','cloud'))
            box((i*2-9,j*2+5,2.383),(1.987,1.987,.034),col)
    for s in sides:
        rail((9.8*s,4.15,2.4),(9.8*s,19.85,2.4),10)
        rail((4.21*s,4.15,2.4),(9.8*s,4.15,2.4),4)
        rail((4.21*s,0,0),(4.21*s,4.15,2.4),4)
        for j in range(4):
            with b.at((s*(5.0+j*1.35),4.055,1.36)):
                diamond((0,0,0),.55,.47,'marble')
                diamond((0,-.035,0),.35,.28,'gold')
                diamond((0,-.061,0),.255,.206,'jade')
        for j in range(12):
            box((s*4.21,(j+.5)/3,(j+1)*.10-.1),(.44,.335,.2*(j+1)+.2),'pearl')
    rail((-9.8,19.85,2.4),(9.8,19.85,2.4),12)
    # Twelve shallow treads with a kingfisher ribbon down their centre.
    for j in range(12):
        y=(j+.5)/3
        z=.2*(j+1)
        box((0,y,z*.5),(8.04,1/3,z-.002),'marble')
        box((0,y,z-.026),(8.06,.36,.052),'alabaster')
        box((0,y,z-.093),(2.85,.368,.197),'peacock')
        for s in sides:
            box((s*1.405,y,z-.088),(.1,.373,.201),'gold')
            box((s*1.273,y,z-.088),(.045,.374,.201),'jade')
            box((s*2.713,y-.171,z-.069),(2.55,.014,.04),'granite')
            with b.at((s*1.039,y,z+.008),(0,0,s*pi/4)):
                box((0,0,0),(.108,.108,.012),'gold')
    box((0,9.01,2.403),(2.858,10.04,.022),'peacock')
    for s in sides:
        for x,w,c in ((1.411,.1,'gold'),(1.28,.05,'jade')):
            box((s*x,9.012,2.416),(w,10.04,.009),c)
        for i in range(16):
            with b.at((s*1.082,4.3+.63*i,2.423),(0,0,pi/4)):
                box((0,0,0),(.115,.115,.012),'gold')
    # Gilded astrolabe inlaid flush with the runner.
    with b.at((0,11.324,2.421)):
        lathe((0,0,0),[(-.014,1.946),(.006,1.946)],'peacock',56)
        for r,c,w in [(1.946,'gold',.031),(1.86,'jade',.023),(1.46,'gold',.024),
                                   (1.404,'jade',.021),(.737,'turquoise',.025),(.341,'gold',.023)]:
            loopxy(r,.012,w,c,48)
        for j in range(32):
            with b.at((0,0,0),(0,0,j*pi/16)):
                with b.at((0,-1.649,.011),(-pi/2,0,0)):
                    diamond((0,0,0),.084,.127,'gold' if j%2 else 'jade',.015)
        b.star((0,0,.017),1.361,'gold',8,False)
        b.star((0,0,.024),.927,'jade',8,False,pi/8)
        b.star((0,0,.036),.36,'lightgold',4,False)
    for x in (-5.64,5.64):
        for y in (5.82,11.62):
            with b.at((x,y,2.407)):
                loopxy(1.2,0,.022,'gold')
                loopxy(1.11,0,.03,'peacock')
                loopxy(.41,0,.025,'turquoise')
                b.star((0,0,.003),.85,'gold',8,False)
    finish('Lingxiao • terrace and procession path')

def lantern(p,r):
    with b.at(p,scale=r):
        lathe((0,0,0),[(-1.15,.45),(-1,.782),(-.63,.937),(-.21,1),(.21,1),(.63,.937),(1,.782),(1.15,.45)],'ember',12)
        for s in sides:
            lathe((0,0,s*1.12),[(-.13,.65),(.13,.65)],'brass',10,False)
            lathe((0,0,s*1.03),[(-.052,.81),(.052,.81)],'lightgold',12,False)
        for j in range(8):
            with b.at((0,0,0),(0,0,j*pi/4)):
                rod([(0,-.776,-1),(0,-1,-.36),(0,-1,.36),(0,-.776,1)],.039,'gold',4)
        rod([(0,0,1.18),(0,0,2.56)],.059,'brass',5)
        lathe((0,0,-1.18),[(-1.56,.193),(-.61,.136),(-.32,.028),(0,.111)],'vermilion',7)
        ball((0,0,-1.695),.228,'gold',7,4)

def column(x,y,h=4.92,r=.296):
    with b.at((x,y,2.4)):
        lathe((0,0,0),[(0,r*1.44),(.11,r*1.51),(.164,r*1.37),(.249,r*1.42),(.354,r*1.23),(.384,r)],'granite',12)
        lathe((0,0,0),[(.295,r),(.82,r*1.018),(h-.6,r*.87),(h,r*.92)],'cinnabar',16)
        for z,ht,c,sz in [(.404,.125,'alabaster',1.28),(.566,.228,'brass',1.108),(.66,.093,'gold',1.207),(.803,.052,'lightgold',1.07),
                          (h-.65,.084,'gold',.992),(h-.362,.412,'ocean',.974),(h-.183,.06,'lightgold',1.066),(h-.063,.112,'gold',1.13)]:
            lathe((0,0,z),[(-ht/2,r*sz),(ht/2,r*sz)],c,12,False)
        for j in range(6):
            with b.at((0,0,0),(0,0,TAU*j/6)):
                diamond((0,-r*.95,h-.388),r*.182,.14,'jade')
                diamond((0,-r,.864),r*.138,.115,'gold')

def joint(p,heading=0,size=1):
    with b.at(p,(0,0,heading),size):
        # Stacked crosspieces and projecting diagonal dougong.
        for j,(w,d,c) in enumerate([(.56,.54,'gold'),(1.1,.365,'lapis'),(.42,1.28,'jade'),(1.61,.32,'peacock'),(.366,1.78,'gold')]):
            box((0,-.04*j,.103*j),(w,d,.178),c)
            if j%2:
                for s in sides:
                    box((s*(w-.2)/2,-.04*j,.19+j*.103),(.246,.423,.208),'vermilion')
            elif j:
                box((0,-d/2-.04*j,.19+j*.103),(.414,.275,.23),'cinnabar')
        for sign in sides:
            with b.at((.48*sign,-.32,.319),(0,-sign*.45,-.38*sign)):
                box((0,0,0),(.965,.19,.149),'gold')
                box((sign*.413,0,0),(.168,.22,.17),'jade')

def leaf_panel(w,h):
    box((0,0,h*.5),(w,.144,h),'lacquer')
    box((0,0,h*.59),(w-.128,.18,h*.68),'silk')
    for j in range(1,5):
        box((w*(j/5-.5),0,h*.59),(.04,.23,h*.7),'cinnabar')
    for j in range(8):
        box((0,0,h*(.242+j*.101)),(w,.235,.045),'cinnabar')
    for z,col in [(.078,'gold'),(.117,'cinnabar'),(.207,'gold'),(.96,'gold')]:
        box((0,0,z*h),(w,.243,.034),col)
    for s in sides:
        box(((w/2-.052)*s,0,h*.5),(.078,.235,h),'shadow')
        with b.at((0,s*.083,h*.146),(0,0,pi if s>0 else 0)):
            diamond((0,0,0),w*.32,.19,'brass')
        with b.at((0,s*.138,h*.589),(0,pi/4,0)):
            box((0,0,0),(.527,.044,.527),'brass')
            box((0,0,0),(.403,.056,.403),'cinnabar')
            box((0,0,0),(.25,.062,.25),'gold')
    # The centre motif is readable from either side.
    box((0,0,h*.589),(.142,.359,.142),'jade')

def frieze(size,height=.46):
    box((0,0,0),(size,.392,height),'ocean')
    for s in sides:
        box((0,0,s*(height/2-.027)),(size,.44,.058),'gold')
        for side in sides:
            with b.at((s*(size*.38),side*.201,0),(0,0,pi if side>0 else 0)):
                diamond((0,0,0),size*.113,height*.375,'turquoise')
                diamond((0,-.038,0),size*.059,height*.202,'lightgold')
        with b.at((0,.201*s,-.062),(0,0,pi if s>0 else 0)):
            ruyi(1.018,2)

def envelope():
    b.col=collection('02 · Vermilion colonnade')
    # Wall bays between the lacquered columns. The middle bay is open.
    for side in sides:
        for y in (7.4,17.5):
            for x in (2.72,5.41,8.08):
                column(x*side,y)
            for j in range(4):
                with b.at((side*(2.72+.6675+1.335*j),y,2.4)):
                    leaf_panel(1.333,4.028)
        for j in range(8):
            with b.at((side*8.08,7.4+1.2625*(j+.5),2.4),(0,0,-pi/2*side)):
                leaf_panel(1.259,4.028)
        for j in range(1,4):
            column(side*8.08,7.4+j*2.525)
    box((0,17.5,4.5),(5.45,.302,4.2),'shadow')
    for length,x,y,angle,span in [(16.16,0,7.4,0,6),(16.16,0,17.5,pi,6),(10.1,8.08,12.45,pi/2,4),(10.1,-8.08,12.45,-pi/2,4)]:
        with b.at((x,y,6.65),(0,0,angle)):
            box((0,0,.715),(length,.527,1.118),'lacquer')
            box((0,0,.265),(length,.449,.084),'vermilion')
            for j in range(span):
                with b.at(((j+.5-span/2)*length/span,0,0)):
                    frieze(length/span)
                    with b.at((0,-.291,.451)):
                        ruyi(1.55,2,'gold')
                    for side in sides:
                        diamond((side*.501,-.301,.797),.286,.102,'brass')
                    diamond((0,-.282,.853),.181,.186,'jade')
            for j in range(span+1):
                joint(((j-span/2)*length/span,0,.52))
    for s in sides:
        for x in (2.81,7.84):
            lantern((s*x,6.31,6.132),.392)
            rod([(s*x,6.31,7.032),(s*x,6.31,7.929)],.029,'brass',6)
        for z in (8.66,12.45,16.23):
            lantern((7.168*s,z,6.283),.41)
            rod([(7.168*s,z,7.29),(7.168*s,z,7.879)],.029,'brass',6)
    finish('Lingxiao • brocade screens and columns')

def dragon(scale):
    """Golden chiwen finial. Body follows the ridge, horn tips sweep skyward."""
    with b.at(scale=scale):
        curve([(-.96,0,0),(-.59,0,.21),(-.69,0,.63),(-.46,0,.91),(-.15,0,.77),
               (-.18,0,.45),(.14,0,.24),(.54,0,.52),(.62,0,1.03),(.5,0,1.3)],
              [.016,.092,.108,.129,.15,.199,.254,.246,.216,.275],'gold',9,3)
        curve([(.29,0,.3),(.685,0,.525),(.946,0,1.056),(.978,0,1.61),(1.246,0,1.915)],
              [.173,.196,.172,.142,.014],'brass',8,3)
        ball((.485,0,1.46),(.4,.303,.318),'gold',10)
        ball((.165,0,1.37),(.372,.218,.166),'lightgold',9)
        ball((-.1,0,1.41),(.127,.233,.111),'gold',8)
        for s in sides:
            ball((.317,s*.247,1.52),(.081,.056,.062),'peacock',7,4)
            curve([(.224,s*.253,1.55),(.381,s*.268,1.641),(.632,s*.241,1.586),(.79,s*.217,1.709)],
                  [.015,.048,.049,.006],'lightgold',6,2)
            curve([(.493,s*.114,1.626),(.664,s*.164,1.84),(.6,s*.193,2.103),(.782,s*.238,2.323)],
                  [.123,.089,.063,.008],'lightgold',7,3)
            curve([(.01,s*.151,1.312),(-.147,s*.211,1.121),(.041,s*.247,.996),(.097,s*.244,1.097)],
                  [.064,.049,.032,.007],'gold',5,3)
            for i in range(3):
                curve([(.664,s*.13,.68+.224*i),(1.02,s*.189,1.06+i*.197),(1.33-i*.06,s*.286,1.222+i*.209)],
                      [.163,.109,.008],'gold',5,2)
        rod([(.301,0,1.25),(.072,0,1.147),(-.165,0,1.188)],[.158,.1,.05],'gold',7)

def roof(w,d,z,h,inset,rise,upper):
    # Four ruled surfaces. Distance to each hip shrinks with the timber
    # envelope, and the flared corners coincide exactly on both pitches.
    for side in range(4):
        def p(u,t,dz=0):
            x,y=w-inset*t,d-inset*t
            a,c=((u*x,-y),(x,u*y),(-u*x,y),(-x,-u*y))[side]
            return (a,12.45+c,z+h*t*(.27+.73*t)+rise*abs(u)**5*(1-t)**2.4+dz)
        n=round((d if side%2 else w)*2/.329)
        # Ribbed roof laid in five tones of celadon.
        for i in range(n):
            rows=[]
            for k in range(9):
                t=k/8
                rows.append([p(-1+2*(i+j*.25)/n,t,
                             (.0,.046,.084,.046,.0)[j]*(1-t*.81))
                             for j in range(5)])
            b.grid(rows,rng.choice(['glaze','turquoise','glaze','glaze','lapis']),True,False,False)
        # Wooden lining conceals the reverse of the tiles.
        def band(u,v,a,c,col):
            b.grid([[p(i/16-1,t,dh) for i in range(33)] for t,dh in [(u,a),(v,c)]],
                   col,False,False,False)
        band(0,0,-.409,.008,'cinnabar')
        for k in range(5):
            band((k+1)/5,k/5,-.39,-.39,'lacquer')
        for dz,r,col in [(-.403,.073,'gold'),(-.298,.064,'peacock'),(-.17,.063,'gold'),(.012,.094,'lightgold')]:
            rod([p(i/16-1,0,dz) for i in range(33)],r,col,6)
        # Golden end caps and hanging tile rhythm.
        for j in range(n):
            a=p(-1+2*(j+.5)/n,0,.042)
            with b.at(a,(0,0,side*pi/2)):
                rod([(0,-.121,0),(0,.144,0)],.092,'glaze',7)
                b.add([(.059*cos(k*pi/3),-.129,.059*sin(k*pi/3)) for k in range(6)],
                      [(0,1,2,3,4,5)],'gold')
                if j%3==0:
                    diamond((0,-.094,-.244),.084,.1,'lightgold')
        # Visible rafters and ridge purlins meet the projecting brackets.
        reach=.359 if upper else .794
        for j,(t,shade) in enumerate([(.104,'gold'),(reach*.832,'brass')]):
            rod([p(i/16-1,t,-.422) for i in range(33)],.049+j*.047,shade,5)
        for j in range(0,n+1,3):
            u=-1+j*2/n
            rod([p(u,reach*i/3,-.411) for i in range(4)],.074,'copper',4)
        for side_sign in sides:
            t=reach
            u=.87*side_sign
            shoulder=p(u,t,-.472)
            foot=(shoulder[0]*.978,12.45+(shoulder[1]-12.45)*.975,
                  12.08 if upper else 7.673)
            rod([foot,shoulder],.248,'cinnabar',6)
            rod([foot,p(u,t*.62,-.447),p(u,t*.2,-.442)],[.25,.178,.144],'gold',6)
        # Glazed hip with tiered gilt crest and an airborne swallowtail.
        for off,r,col in [(.009,.201,'glaze'),(.142,.144,'gold'),(.276,.069,'lightgold')]:
            rod([p(1,j/12,off) for j in range(13)],r,col,8)
        with b.at(p(1,0), (0,0,side*pi/2-pi/4)):
            curve([(-.852,0,-.326),(-.277,0,0),(.19,0,.441),(.31,0,.954),(.567,0,1.312)],
                  [.178,.225,.174,.126,.008],'gold',8,4)
            curve([(-.779,0,.058),(-.304,0,.178),(.022,0,.51),(-.068,0,.753),(-.276,0,.687),(-.209,0,.514)],
                  [.067,.096,.104,.081,.055,.013],'lightgold',7,3)
            curve([(-.122,0,.024),(.434,0,.23),(.843,0,.678)],
                  [.141,.116,.012],'gold',7,3)
            for k in range(1,5):
                t=k*.064
                with b.at((-sqrt(2)*inset*t,0,h*t*(.27+.73*t)+rise*((1-t)**2.4-1)+.3)):
                    lathe((0,0,0),[(0,.159),(.196,.113),(.391,.013,.013,-.137,0)],'gold',6)
            rod([(0,0,-.226),(0,0,-.678)],.033,'brass',5)
            lathe((0,0,0),[(-.975,.24),(-.838,.177),(-.62,.146),(-.538,.043)],'gold',9)
            ball((0,0,-1.026),.09,'jade',7,4)
            lathe((0,0,0),[(-1.634,.082),(-1.163,.044),(-1.092,.014)],'vermilion',6)
        if upper:
            for j in range(1,4):
                t=j*.125
                ball(p(1,t,.391),.101,'lightgold',7,4)

def upper_hall():
    b.col=collection('03 · Celadon eaves')
    roof(12.1,8.7,8.42,2.17,4.1,1.53,False)
    box((0,12.45,10.44),(16.04,9.24,.335),'gold')
    box((0,12.45,11.17),(15.77,9.02,1.797),'cinnabar')
    for size,x,y,angle,count in [(15.76,0,7.94,0,6),(15.76,0,16.96,pi,6),
                                (9,7.88,12.45,pi/2,4),(9,-7.88,12.45,-pi/2,4)]:
        with b.at((x,y,11.052),(0,0,angle)):
            box((0,0,-.318),(size,.278,.113),'lightgold')
            for j in range(count):
                with b.at(((j+.5-count/2)*size/count,0,.038)):
                    frieze(size/count,.69)
            box((0,0,.507),(size,.631,.137),'brass')
            for j in range(count+1):
                u=(j-count/2)*size/count
                joint((u,0,.564),0,1.136)
                lathe((u,-.241,0),[(-.544,.155),(.48,.158)],'vermilion',8)
                for a in (-.365,.33):
                    lathe((u,-.241,a),[(0,.186),(.089,.186)],'gold',8)
    box((0,12.45,12.17),(16.99,10.17,.39),'lacquer')
    box((0,12.45,12.39),(17.21,10.35,.09),'gold')
    box((0,12.45,12.69),(17.095,10.24,.515),'lacquer')
    finish('Lingxiao • lower roof and dougong')
    roof(10.36,6.65,12.64,4.277,6.63,1.565,True)
    w=10.36-6.63
    for h,d,z,c in [(.328,.487,17,'glaze'),(.171,.536,17.22,'gold'),(.087,.615,17.313,'lightgold')]:
        box((0,12.45,z),(2*w+.48,d,h),c)
    for s in sides:
        with b.at((w*s,12.45,17.221),(0,0,pi if s<0 else 0)):
            dragon(1.078)
        for j in range(4):
            with b.at((s*(.821+.679*j),12.451,17.352),scale=1.2-.151*j):
                ruyi(1.306)
                ball((0,0,.347),.096,'gold',7,4)
    with b.at((0,12.45,18.127)):
        for r,a,c in [(1.015,.066,'lightgold'),(.826,.04,'gold')]:
            ring((0,0,0),r,a,c,True,32,6)
        for j in range(16):
            with b.at((0,0,0),(0,j*pi/8,0)):
                diamond((0,0,1.04),.123,.422 if j%4==0 else .21,'gold')
        ball((0,0,0),(.628,.576,.628),'jade',16)
        b.star((0,-.582,0),.409,'butter')
    finish('Lingxiao • twin dragons chasing the pearl')

def plaque():
    with b.at((0,6.143,7.217)):
        for w,h,y,d,c in [(4.31,1.474,.174,.367,'brass'),(4.121,1.396,-.017,.133,'gold'),
                          (3.901,1.261,-.099,.08,'peacock'),(3.794,1.15,-.159,.046,'lightgold'),
                          (3.685,1.066,-.188,.033,'midnight')]:
            b.bevel((0,y,0),(w,d,h),.064,c,1)
        for s in sides:
            box((s*1.49,.743,0),(.099,1.746,.129),'brass')
            diamond((s*2.127,0,0),.457,.767,'gold',.32)
            diamond((s*2.127,-.19,0),.299,.531,'glaze',.228)
            diamond((s*2.127,-.392,0),.126,.201,'lightgold')
            for j in sides:
                b.star((s*1.666,-.21,.262*j),.108,'gold')
        font=next((Path(x) for x in (os.getenv('PALACE_FONT',''),
            '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc',
            '/System/Library/Fonts/PingFang.ttc','C:/Windows/Fonts/simhei.ttf')
            if Path(x).is_file()),None)
        if font:
            bpy.ops.object.text_add()
            obj=bpy.context.object
            obj.data.font=bpy.data.fonts.load(str(font))
            obj.data.body='凌霄殿'
            obj.data.resolution_u=3
            bpy.ops.object.convert(target='MESH')
            mesh=obj.data
            x0=min(v.co.x for v in mesh.vertices)
            x1=max(v.co.x for v in mesh.vertices)
            y0=min(v.co.y for v in mesh.vertices)
            y1=max(v.co.y for v in mesh.vertices)
            a=min(2.967/(x1-x0),.89/(y1-y0))
            b.add([(a*(v.co.x-(x1+x0)/2),-.212,a*(v.co.y-(y1+y0)/2)) for v in mesh.vertices],
                  [tuple(p.vertices) for p in mesh.polygons],'lightgold')
            bpy.data.objects.remove(obj,do_unlink=True)
            bpy.data.meshes.remove(mesh)
        else:
            ruyi(2.93,2,'lightgold')

def chart():
    # The recessed caisson is a stellar map with a ring for each planet.
    with b.at((0,12.45,8.8)):
        box((0,0,.051),(12.52,7.97,.113),'midnight')
        for sign in sides:
            box((sign*7.722,0,-.507),(3.084,12.47,1.03),'lacquer')
            box((0,sign*5.094,-.507),(12.54,2.21,1.03),'lacquer')
            for dz,dx,dy,t,col in [(-1.016,6.2,4,.137,'gold'),(-.878,6.169,3.94,.211,'glaze'),
                            (-.76,6.082,3.91,.131,'lightgold'),(-.599,6,3.8,.24,'ocean'),
                            (-.473,5.897,3.7,.046,'gold'),(-.233,5.79,3.667,.45,'indigo')]:
                box((sign*dx,0,dz),(.27,dy*2+.27,t),col)
                box((0,sign*dy,dz),(dx*2,.27,t),col)
            for j in range(6):
                box((sign*(3.731+j*.414),0,-.038),(.07,6.967,.104),'peacock')
            for s in sides:
                with b.at((sign*4.722,s*2.392,-.058),(pi/2,0,0)):
                    ruyi(1.321,2)
                b.star((sign*3.29,s*2.792,-.057),.352,'gold',8,False)
        for r,c,w in [(3.389,'gold',.053),(3.25,'glaze',.063),(3.14,'gold',.026),(2.533,'brass',.031),
                      (2.19,'gold',.019),(1.64,'lightgold',.03),(1.364,'brass',.021),
                      (1,'jade',.028),(.641,'gold',.074)]:
            loopxy(r,-.069,w,c,52)
        for j in range(72):
            with b.at((0,0,0),(0,0,j*pi/36)):
                if j%3==0:
                    with b.at((0,-2.823,-.056),(pi/2,0,0)):
                        diamond((0,0,0),.088,.224,'gold')
                else:
                    box((0,-3.056,-.079),(.036,.186,.065),'brass')
        for j in range(7):
            theta=TAU*j/7+sin(j*1.21)
            r=2.533-j*.284
            ball((r*sin(theta),r*cos(theta),-.115),.133 if j%3 else .176,
                 ('glaze','sapphire','gold','jade')[j%4],9,5)
        for j in range(108):
            a,r=rng.random()*TAU,rng.uniform(.77,3.12)
            b.star((r*cos(a),r*sin(a),-.072),rng.uniform(.022,.085),'butter',4,False)
        for j in range(8):
            with b.at((0,0,0),(0,0,j*pi/4)):
                rod([(0,0,-.109),(0,-.732,-.121),(0,-1.266,-.099)],[.022,.111,.003],'gold',4)
        ball((0,0,-.124),(.511,.511,.349),'butter',14)
    for s in sides:
        for x in (3.96,5.78):
            for y in (9.766,15.155):
                lantern((x*s,y,6.744),.376)
                rod([(s*x,y,7.5),(s*x,y,8.74)],.035,'gold',5)

def throne():
    # Three-course dais. Leave the rest of the room open for navigation.
    for i in range(3):
        with b.at((0,15.692+i*.123,2.406+.193*i)):
            for z,h,extra,c in [(.082,.168,0,'pearl'),(.127,.029,.065,'brass'),(.173,.045,.077,'alabaster')]:
                b.bevel((0,0,z),(6.66-i*.644+extra,3.283-i*.237+extra,h),.042,c,1)
            box((0,-1.654+i*.1185,.095),(2.83,.037,.19),'vermilion')
            box((0,0,.193),(2.814,3.301-i*.237,.033),'cinnabar')
            for s in sides:
                box((s*1.409,0,.193),(.091,3.325-i*.237,.05),'gold')
    with b.at((0,17.213,5.221)):
        # Painted moon door with a corona of lotus petals.
        for d,r,c in [(.052,2.477,'brass'),(.013,2.386,'gold'),(-.03,2.312,'glaze'),
                      (-.068,2.225,'midnight'),(-.11,1.744,'lapis'),(-.154,1.393,'gold'),
                      (-.189,1.351,'butter')]:
            rod([(0,d+.023,0),(0,d-.023,0)],r,c,64)
        for r,d,w in [(2.36,.042,.052),(2.112,-.106,.019),(1.895,-.123,.025),(1.774,-.139,.025),(1.404,-.181,.039)]:
            ring((0,d,0),r,w,'lightgold',True,52,5)
        for i in range(32):
            with b.at((0,0,0),(0,i*pi/16,0)):
                diamond((0,-.146,1.72),.119,.291 if i%2 else .562,'gold',.126)
                if i%2==0:
                    diamond((0,-.253,1.724),.072,.245,'sapphire')
                else:
                    b.star((0,-.15,2.116),.102,'lightgold')
        for s in sides:
            with b.at((s*1.263,-.26,.135),scale=.921):
                ruyi(1.442,2,'gold')
            with b.at((s*1.623,-.344,-.238),scale=.706):
                ruyi(1.187,2,'lightgold')
        b.star((0,-.221,.837),.389,'gold')
    for s in sides:
        for j in range(2):
            with b.at((s*(4.031+j*2.68),17.21,7.126)):
                ruyi(1.947,2,'gold')
                for t in sides:
                    diamond((.563*t,0,.416),.213,.086,'jade')
    # Carved celadon seat and upturned armrests.
    with b.at((0,16.023,3.021)):
        for z,w,d,h,c in [(.082,2.362,1.49,.175,'brass'),(.192,2.224,1.391,.119,'gold'),
                          (.301,2.11,1.289,.155,'glaze'),(.402,2.188,1.339,.103,'gold'),
                          (.546,2.21,1.387,.212,'jadeite'),(.716,1.861,1.238,.241,'cinnabar')]:
            b.bevel((0,0,z),(w,d,h),.041,c,2)
        b.bevel((0,.613,1.351),(1.896,.26,1.62),.106,'gold',2)
        b.bevel((0,.559,1.408),(1.788,.236,1.367),.104,'glaze',2)
        for r,c,w in [(.509,'lightgold',.041),(.396,'jade',.065)]:
            ring((0,.411,1.453),r,w,c,True,32,6)
        b.star((0,.385,1.453),.384,'lightgold',8)
        ball((0,.32,1.453),(.143,.094,.143),'sapphire',10)
        for s in sides:
            for x in (.951,1.139):
                lathe((s*x,.612,0),[(.51,.077),(1.623,.074),(2.03,.089),(2.339,.042)],'gold',8)
                ball((s*x,.612,2.371),.104,'jadeite',7,4)
            with b.at((s*.901,-.144,.678),(0,0,-s*pi/2)):
                b.bevel((0,0,.175),(.826,.219,.361),.052,'jade',2)
                curve([(-s*.643,0,.689),(-s*.176,0,.398),(s*.435,0,.414),(s*.582,0,.585),
                       (s*.403,0,.704),(s*.342,0,.571)],
                      [.142,.108,.116,.114,.083,.016],'gold',8,3)
            with b.at((s*1.025,.626,2.163),(0,0,pi if s<0 else 0)):
                dragon(.451)
        with b.at((0,.488,2.149)):
            ruyi(1.703,2,'gold')
        for s in sides:
            with b.at((s*2.142,-.034,0)):
                lathe((0,0,0),[(0,.372),(.172,.272),(.294,.189),(.695,.143),(.889,.238),
                               (.963,.135),(1.189,.336),(1.25,.419)],'brass',12)
                lathe((0,0,0),[(.145,.344),(.219,.28)],'gold',12)
                lathe((0,0,0),[(1.219,.466),(1.313,.422)],'gold',12)
                for j in range(8):
                    with b.at((0,0,0),(0,0,j*pi/4)):
                        diamond((0,-.331,1.398),.167,.282,'jade',.173)
                ball((0,0,1.593),.313,'sapphire',12)
                ring((0,0,1.593),.448,.024,'lightgold',True,20,5)

def interior():
    b.col=collection('04 · Heavenly court')
    plaque()
    chart()
    throne()
    finish('Lingxiao • heavenly meridian')

def ascent():
    # The scene locates the hall 24 m beyond the garden. Each run
    # gains 16 cm over a depth of 40 cm and meets the original top flight.
    for j in range(60):
        y=-24+(j+.5)*.4
        z=(j-59)*.16
        box((0,y,z-.70),(8.67,.412,1.30),'bluemist')
        box((0,y,z-.052),(8.71,.412,.103),'marble' if j%4 else 'pearl')
        box((0,y-.201,z-.025),(8.74,.018,.044),'alabaster')
        # Teal braid and gilded lamps converge towards the summit.
        # Adjacent floor treads cross the braid without a separate ramp.
        for side in sides:
            box((side*1.25,y,z-.072),(.168,.414,.166),'glaze')
            box((side*1.34,y,z-.07),(.036,.416,.166),'gold')
            box((side*1.13,y,z-.07),(.042,.416,.166),'gold')
            if j%9==1:
                x=3.12*side
                lathe((x,y,z),[(-.16,.34),(.06,.34),(.20,.24),(.31,.25),(.48,.16),(.69,.15),(.81,.31)],'pearl',8)
                lathe((x,y,z),[(.8,.36),(.89,.33),(.93,.265)],'brass',8)
                lathe((x,y,z),[(.88,.252),(1.427,.252)],'butter',8)
                lathe((x,y,z),[(1.4,.34),(1.47,.39),(1.54,.23),(1.61,.14),(1.82,.021)],'gold',8)
                for k in range(4):
                    a=TAU*k/4
                    px=x+.245*cos(a);py=y+.245*sin(a)
                    rod([(px,py,z+.86),(px,py,z+1.44)],.031,'brass',5)
            box((4.11*side,y,z),(.49,.403,.15),'pearl')
            box((3.72*side,y,z),(.072,.406,.009),'gold')
            if j%3==1:
                with b.at((3.40*side,y,z+.006),(0,0,pi/4)):
                    box((0,0,0),(.23,.23,.009),'gold')
                    box((0,0,.002),(.16,.16,.009),'jadeite')
    for side in sides:
        x=4.13*side
        rail((x,-24,-9.44),(x,0,.16),20)
        for i in range(1,6):
            y=-24+4*i
            z=-9.6+i*1.6
            lathe((x,y,z),[(-3.2,.14),(-2,.5),(-1,.76),(-.66,.84),(-.65,.55),(-.21,.45)],'granite',8)
            box((x,y,z-.64),(1.36,1.1,.09),'gold')
    finish('Lingxiao • flight above the clouds')

ascent()
terrace()
envelope()
upper_hall()
interior()

out=ROOT/'dist/v7'
out.mkdir(exist_ok=True,parents=True)
bpy.ops.export_scene.gltf(filepath=str(out/'Lingxiao.glb'),export_format='GLB',
                        export_animations=False,export_texcoords=False,export_yup=True)

studio=collection('90 · Sunrise studio')
light(studio,(-12,-9,13),4.1,.11,(1,.826,.59),sun=True)
light(studio,(8,-9,17),2760,10,(.73,.92,1))
for pos,power,color,radius in [((0,11.4,6.5),1360,(1,.85,.63),2.36),
                               ((0,15.1,6.21),488,(1,.658,.257),1.34)]:
    lamp=bpy.data.lights.new('Warm lantern','POINT')
    lamp.energy=power
    lamp.color=color
    lamp.shadow_soft_size=radius
    obj=bpy.data.objects.new(lamp.name,lamp)
    studio.objects.link(obj)
    obj.location=pos
hall=camera(studio,'The Heavenly Meridian',(.326,7.622,4.05),(0,15.2,5.34),14)
hall.data.type='PERSP'
hall.data.lens=16.228
overview=camera(studio,'Dawn over Lingxiao',(8.423,-25.723,11.913),(0,12.241,9.204),42)
overview.data.type='PERSP'
overview.data.lens=32.26
sc.render.resolution_x=1200
sc.render.resolution_y=864
save('Lingxiao')
if os.getenv('PALACE_RENDER'):
    sc.render.resolution_percentage=int(os.getenv('PALACE_SCALE','100'))
    for cam,file in [(overview,'palace'),(hall,'palace-inside')]:
        sc.camera=cam
        sc.render.filepath=str(Path(os.environ['PALACE_RENDER'])/(file+'.png'))
        bpy.ops.render.render(write_still=True)
