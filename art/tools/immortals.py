"""Tiantai • V8 side courts and hanging gardens.

Blender 4.5 background build. In Blender +Y points from the approach toward
the back of the throne room. The central aisle remains open for navigation.
Set TIANTAI_SHOTS to a directory for a framing check with the other buildings.
"""
from pathlib import Path
from math import atan2, ceil, tan
import random
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import *

sc=reset()
palette.update(
    gold='EEAD42',lightgold='FFE899',brass='B5782D',
    sunlit='FFCC64',cream='FFF0D6',marble='F7F1E3',pearl='DEE9EB',
    shade='C6D7DE',cool='ADC2D6',carve='85A4B5',inset='A0B5C0',
    cinnabar='CE4025',lacquer='A32B2A',redwood='7A262D',ruby='EE572F',
    garnet='7B2931',ocean='113C59',turquoise='229494',jade='047E7B',
    tile='087279',bead='66C1A3',cell='184D66',silkLight='FFEEAC',
    slate='637385',midblue='52637A',crag='658087',sunstone='9DA19B',
    cliff='818D99',crystalrock='BBC4BB',wet='354E6B',shale='564F60',
    elm='4D7247',pineDark='21434F',needles='2B654E',tea='64904D',
    tender='9CBF52',lilac='8A6083',chest='492836',twig='673844',
    berry='CA4770',peach='FF8498',cherry='FFBDC5',snow='FFF3D7',
    cascade='79C4E3',spray='D6F7FD',gleam='EFFFEF')
for c in ('jade','turquoise','tile','cinnabar','bead'):
    mat(c).node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.32
for c,n in (('cascade',.26),('spray',.34),('gleam',.45),('silkLight',.82)):
    p=mat(c).node_tree.nodes['Principled BSDF']
    p.inputs['Roughness'].default_value=.23
    p.inputs['Emission Color'].default_value=linear(c)
    p.inputs['Emission Strength'].default_value=n

sides=(-1,1)
b=Sculpt(collection('01 · Six sky courts'))
rod,box,lathe,ball=b.tube,b.box,b.lathe,b.ball
R=random.Random(82199)
pick,u=R.choice,R.uniform
count=0

def finish(name):
    global count
    obj=b.finish(name)
    tri=sum(len(p.vertices)-2 for p in obj.data.polygons)
    count+=tri
    print(name,tri,'tris | running total',count,flush=True)
    return obj

def lozenge(p,w,h,c):
    x,y,z=p
    b.add([(x+w,y,z),(x,y,z+h),(x-w,y,z),(x,y,z-h),(x,y-.066,z)],
          [(0,1,4),(1,2,4),(2,3,4),(3,0,4)],c)

def strip(a,d,col,smooth=False):
    b.grid([a,d],col,smooth,False,False)

def arm(a,d,w,h,col):
    a,d=V(a),V(d)
    v=d-a
    with b.at((a+d)*.5,(0,-atan2(v.z,sqrt(v.x*v.x+v.y*v.y)),atan2(v.y,v.x))):
        box((0,0,0),(v.length+.009,w,h),col)

def pagoda_roof(x,y,z,halfx,halfy,height,flare,rich=True):
    """A glazed hip roof. Every gold edging follows the lifted corners."""
    depth=min(halfx,halfy)-.061
    with b.at((x,y,z)):
        for side in range(4):
            def p(s,t=0,dz=0):
                w=halfx-depth*t
                d=halfy-depth*t
                a,c=((s*w,-d),(w,s*d),(-s*w,d),(-w,-s*d))[side]
                return a,c,height*(.234*t+.766*t*t)+flare*abs(s)**4.3*(1-t)**2.9+dz
            n=20 if rich and side!=2 else 12
            axis=[-1+2*i/n for i in range(n+1)]
            for k in range(n):
                def rib(i):
                    return [p(axis[i],t,(i%2)*.043*(1-t)) for t in (0,.224,.426,.668,1)]
                strip(rib(k+1),rib(k),('jade','turquoise','tile','jade')[k%4],True)
            # Painterly gold-edged fascia, vermilion soffit and hidden liner.
            grid=[-1,-.91,-.804,-.63,-.31,0,.31,.63,.804,.91,1] if rich else [-1,-.868,-.646,0,.646,.868,1]
            line=lambda t=0,off=0:[p(s,t,off) for s in grid]
            band=[(-.371,'lightgold'),(-.295,'cell'),(-.169,'brass'),(-.098,'gold'),(.032,'lightgold')]
            for (a,c),(d,_) in zip(band,band[1:]):
                strip(line(0,a),line(0,d),c)
            strip(line(.43,-.305),line(0,-.371),'redwood')
            strip(line(1,-.305),line(.43,-.305),'garnet')
            # The thin ridge at each corner sweeps into a stylised swallowtail.
            rod([p(1,t,.048) for t in (0,.15,.32,.55,.769,1)],.086,'gold',5)
            with b.at(p(1),(0,0,side*pi/2-pi/4)):
                rod([(-.221,0,.027),(.071,0,.236),(.13,0,.512),(.36,0,.762)],
                    [.117,.13,.091,.008],'lightgold',5)
                rod([(-.21,0,.099),(.185,0,.152),(.519,0,.403)],
                    [.105,.081,.006],'gold',5)
                if rich:
                    rod([(-.173,0,.08),(.113,0,.291),(.011,0,.679),(.211,0,.913)],
                        [.079,.081,.036,.007],'gold',5)
                    rod([(-.169,0,.157),(-.145,0,.354),(-.263,0,.429),(-.346,0,.322)],
                        [.059,.067,.043,.013],'gold',4)
                    lathe((0,0,-.487),[(-.126,.116),(.073,.078),(.208,.019)],'lightgold',6,False)
            rod(line(0,.037),.054,'lightgold',4)
            if rich:
                for i in range(1,4):
                    a=p(1,i*.093,.105)
                    lathe(a,[(0,.091),(.166,.064),(.314,.011)],'gold',5,False)
            # Rhythmic rafter ends under each eave.
            if rich and side!=2:
                for i in range(10):
                    with b.at(p(i*.2-.9,0,-.235),(0,0,side*pi/2)):
                        lozenge((0,-.011,0),.07,.064,'lightgold')
        w=halfx-depth
        if w>.5:
            for width,h,dz,c in [(.196,.191,0,'jade'),(.244,.072,.126,'lightgold')]:
                box((0,0,height+dz),(2*w+.089,width,h),c)
            for s in sides:
                rod([(s*(w-.323),0,height+.092),(s*w,0,height+.221),(s*(w+.083),0,height+.552),
                     (s*(w-.073),0,height+.733)],[.063,.119,.081,.013],'gold',5)
        if w<.61 or rich:
            lathe((0,0,height),[(-.162,.24),(.086,.267),(.173,.142),(.345,.186),(.423,.078),(.751,.008)],'gold',7,False)
            if rich:
                ball((0,0,height+.296),.157,'lightgold',6,3)

def lantern(p):
    with b.at(p):
        lathe((0,0,0),[(-.544,.091),(-.424,.178),(-.163,.164),(-.094,.084)],'silkLight',6)
        lathe((0,0,0),[(-.743,.018),(-.56,.056),(-.496,.136)],'gold',5,False)
        rod([(0,0,-.131),(0,0,.117)],.027,'gold',4)

def arcade(w,d,h,bays,glazed=False,rich=True):
    # Posts are continuous through the corner. Each bay has its own painted beam.
    for side in range(4):
        length,step=(w,d) if side%2==0 else (d,w)
        n=bays if side%2==0 else (2 if d>3.3 else 1)
        with b.at((0,0,0),(0,0,side*pi/2)):
            with b.at((0,-step/2,0)):
                box((0,0,h-.231),(length+.295,.288,.473),'cell')
                box((0,0,h-.456),(length+.282,.311,.076),'gold')
                for j in range(n):
                    x=-length/2+length*j/n
                    with b.at((x,0,0)):
                        lathe((0,0,0),[(0,.153),(h-.372,.139)],'cinnabar',7)
                        lathe((0,0,0),[(0,.242),(.195,.23),(.26,.176)],'pearl',7,False)
                        lathe((0,0,0),[(.236,.164),(.377,.166)],'gold',7,False)
                        box((0,0,h-.376),(.383,.448,.217),'brass')
                        box((0,0,h-.144),(.828,.374,.202),'turquoise')
                        if rich:
                            box((0,-.25,h-.174),(.27,.812,.212),'ruby')
                            box((0,-.156,h-.009),(.368,.938,.134),'gold')
                            lozenge((.53,-.159,h-.276),.204,.101,'gold')
                    if side in (0,1,3):
                        a=x+length/(2*n)
                        lozenge((a,-.155,h-.235),min(.4,length/n*.24),.162,'turquoise')
                        if rich:
                            lozenge((a,-.191,h-.235),.122,.093,'lightgold')
                        if rich and side==0:
                            lantern((a,-.22,h-.411))
    box((0,0,h+.047),(w+.655,d+.655,.282),'redwood')
    box((0,0,h+.216),(w+.88,d+.88,.066),'gold')
    if glazed:
        box((0,0,h*.47),(w-.164,d-.164,h*.941),'pearl')
        for sign in sides:
            for i in range(bays):
                x=w*((i+.5)/bays-.5)
                box((x,sign*(d/2-.036),h*.511),(w/bays-.435,.116,h*.503),'redwood')
                box((x,sign*(d/2-.037),h*.511),(w/bays-.617,.149,h*.421),'silkLight')
                box((x,sign*(d/2-.044),h*.511),(.084,.17,h*.445),'brass')
            box((sign*(w/2-.037),0,h*.482),(.158,d-.438,h*.469),'cream')

def rail(a,d,bays,rich=True):
    a,d=V(a),V(d)
    for dz,w,h,c in [(.075,.195,.17,'shade'),(.426,.124,.122,'marble')]:
        arm(a+V((0,0,dz)),d+V((0,0,dz)),w,h,c)
    for i in range(bays+1):
        with b.at(a+(d-a)*i/bays):
            box((0,0,.329),(.147,.15,.707),'pearl')
            if rich:
                lathe((0,0,.652),[(0,.128),(.121,.093),(.218,.024)],'gold',5,False)

def plinth(w,d,h,bays,rich):
    for z,dx,dh,c in [(h*.482,0,h*.97,'pearl'),(.135,.305,.268,'shade'),
                      (h-.231,.178,.146,'cool'),(h-.123,.448,.104,'gold'),(h-.039,.613,.107,'marble')]:
        box((0,0,z),(w+dx,d+dx,dh),c)
    if h>1:
        for i in range(bays):
            x=w*((i+.5)/bays-.5)
            box((x,-d*.5,h*.519),(w/bays-.285,.103,h-.801),'inset')
            box((x,-d*.5-.045,h*.519),(w/bays-.462,.079,h-.979),'shade')
            if rich:
                lozenge((x,-d*.5-.09,h*.519),.358,.286,'gold')
                lozenge((x,-d*.5-.156,h*.519),.181,.178,'jade')
        for i in range(bays+1):
            x=w*(i/bays-.5)
            box((x,-d*.5,h*.48),(.217,.238,h-.312),'marble')
    rail((-w/2-.156,-d/2-.156,h),(w/2+.156,-d/2-.156,h),bays*2,rich)
    for s in sides:
        rail((s*(w/2+.155),-d/2,h),(s*(w/2+.155),d/2,h),bays,False)

def hall(x,y,z,w,d,socle,rise,rich=True,glazed=False,angle=0):
    with b.at((x,y,z),(0,0,angle)):
        n=3 if w>=4.133 else 2
        plinth(w+1.54,d+1.519,socle,n,rich)
        with b.at((0,0,socle)):
            arcade(w,d,rise,n,glazed,rich)
        pagoda_roof(0,0,socle+rise+.512,w/2+1.365,d/2+1.325,
                    1.439+w*.057,.894 if rich else .694,rich)

def courts():
    for s in sides:
        # Three graduated terraces on each side. The central gate remains
        # tallest. Rise and setback control the silhouette in the approach.
        hall(14.40*s,24.92,9.879,4.26,3.979,2.363,2.92,True,True)
        hall(23.619*s,26.64,9.178,3.294,3.092,2.469,2.641,True,True,-s*.115)
        hall(31.438*s,34.228,7.132,3.684,3.18,3.265,2.406,True,True,-s*.082)
        hall(18.242*s,17.434,6.222,4.979,3.697,2.288,3.059,True,False,-s*.082)
        hall(17.52*s,10.582,4.738,4.01,2.812,1.489,2.544,True,False,-s*.107)
        hall(29.16*s,18.98,3.931,2.37,2.269,1.547,2.207,False,False,-s*.095)
        # The lantern turret sits high enough to silhouette its curling
        # eaves against the dawn from the low, distant approach camera.
        with b.at((18.902*s,23.728,9.434),(0,0,-s*.098)):
            plinth(4.153,3.993,1.092,2,True)
            with b.at((0,0,1.097)):
                arcade(2.876,2.598,1.92,2,True,True)
            pagoda_roof(0,0,3.283,2.819,2.504,1.102,.668,True)
            box((0,0,4.037),(2.947,2.653,.971),'lacquer')
            box((0,0,4.443),(3.173,3.013,.158),'gold')
            with b.at((0,0,4.509)):
                arcade(2.329,2.239,1.998,2,True,True)
            pagoda_roof(0,0,6.971,2.412,2.371,1.526,.942,True)
        finish(('West' if s<0 else 'East')+' · lantern galleries')

courts()

def bridge(a,d,width,rich=True):
    """A hump-backed jade bridge with one open arch, keystone and voussoirs."""
    a,d=V(a),V(d)
    v=d-a
    span=sqrt(v.x*v.x+v.y*v.y)
    with b.at(a,(0,0,atan2(v.y,v.x))):
        hump=1.073 if span>9.5 else 0
        def crest(t):
            return .34+v.z*t+(1.029+hump)*(sin(pi*t)**1.45)
        def arch(t):
            x=(t-.5)*2
            return v.z*t-3.713+4.385*sqrt(max(0,1-x*x))+hump*(sin(pi*t)**1.45)
        arc=[.5-.5*cos(i*pi/18) for i in range(19)]
        for s in sides:
            y=width*s/2
            bottom=[(span*t,y,arch(t)) for t in arc]
            upper=[(span*t,y,crest(t)) for t in arc]
            for j in range(18):
                c='marble' if j%2==0 else 'pearl'
                lo,hi=bottom[j:j+2],upper[j:j+2]
                strip(*(lo,hi) if s<0 else (hi,lo),c)
            for j,c in enumerate(('shade','cream')):
                out=[(x,y+s*(j*.031+.019),h+j*.137) for x,y,h in bottom]
                hi=[(x,y+s*(j*.031+.019),h+(j+1)*.137) for x,y,h in bottom]
                strip(*(out,hi) if s<0 else (hi,out),c,True)
            for t in (.126,.874):
                with b.at((span*t,y,crest(t)-.443),(0,0,pi if s>0 else 0)):
                    lozenge((0,-.012,0),.22,.261,'gold')
            for i in range(8):
                t=i/8
                q=(i+1)/8
                start=(span*t,y,crest(t))
                end=(span*q,y,crest(q))
                if i==0 or i==7:
                    lantern((span*(t+.05),y*1.087,crest(t)-.126))
                for dz,w,h,c in [(-.018,.209,.166,'marble'),(.344,.099,.079,'cream')]:
                    arm((start[0],y,start[2]+dz),(end[0],y,end[2]+dz),w,h,c)
                box((span*t,y,crest(t)+.248),(.144,.167,.583),'pearl')
                if rich:
                    lathe((span*t,y,crest(t)+.523),[(0,.123),(.182,.046)],'gold',5,False)
        strip([(span*t,-width/2,crest(t)) for t in arc],[(span*t,width/2,crest(t)) for t in arc],'marble',True)
        strip([(span*t,width/2,arch(t)) for t in arc],[(span*t,-width/2,arch(t)) for t in arc],'cool',True)

def pathways():
    b.col=collection('02 · Moon bridges')
    for s in sides:
        # The near moon bridge frames the waterfall. Its open central
        # span leaves the light-struck water visible from the crossing.
        bridge((15.178*s,4.337,4.196),(21.881*s,4.401,3.716),1.136)
        bridge((20.392*s,12.16,4.6),(29.154*s,17.894,3.821),1.636)
        bridge((24.166*s,26.958,9.024),(29.314*s,32.342,6.996),1.588,False)
        bridge((29.694*s,20.497,3.751),(32.943*s,27.184,3.403),1.38,False)
        bridge((13.222*s,23.211,9.744),(5.527*s,22.345,6.278),1.682)
        # Two staggered flights wrap around the outer edge of the middle hall.
        for x,y,z,steps in [(21.828,12.588,4.718,8),(21.917,18.592,6.174,16)]:
            for j in range(steps):
                box((s*x,y+j*.225,z+j*.187),(.971,.251,.223),'marble')
            for q in sides:
                rail((s*x+q*.481,y,z),(s*x+q*.481,y+steps*.225,z+steps*.187),steps//4,False)
    finish('Tiantai · arched bridges in the mist')

def tuft(p,w,h,shade,lit):
    """A low irregular crown with a shaded underside and a sunlit cap."""
    x,y,z=p
    n=6
    a=u(0,pi/2)
    ring=[(a+TAU*i/n,u(.77,1.27)) for i in range(n)]
    rows=[]
    for level,r in [(-.58,.488),(-.162,1),(.315,.79),(.699,.27)]:
        rows.append([(x+cos(t)*f*w*r,y+.847*sin(t)*f*w*r,z+h*(level+u(-.173,.163))) for t,f in ring])
    for k,c in enumerate((shade,shade,lit)):
        b.grid(rows[k:k+2],c,False,cap=False)
    b.add(rows[-1],[tuple(range(n))],lit)
    b.add(rows[0],[tuple(reversed(range(n)))],shade)

def boulder(p,w,d,h,col,moss):
    x,y,z=p
    n=6
    phase=u(0,pi)
    base=[(TAU*i/n+phase,u(.77,1.218)) for i in range(n)]
    a=u(-.198,.198)
    rows=[]
    for ht,r in [(-1,.163),(-.566,.792),(-.183,.966),(-.061,.984),(.051,.593)]:
        rows.append([(x+w*f*r*cos(t)+ht*h*a,y+d*f*r*sin(t),z+h*(ht+u(-.044,.048))) for t,f in base])
    for k,c in enumerate(('midblue',col,col,moss)):
        b.grid(rows[k:k+2],c,False,cap=False)
    b.add(rows[-1],[tuple(range(n))],moss)

def crag(x,y,z,w,d,skirts=0,facets=32):
    """Overlapping basalt columns, stepped moss shelves, and a hanging tip."""
    height=13.72+z*.89+skirts
    def sq(t):
        # Round the corners of each terrace without flattening the cliff faces.
        return math.copysign(abs(t)**.527,t)
    outline=[]
    for j in range(facets):
        a=TAU*(j+.5)/facets
        r=u(.934,1.039)
        outline.append((w*r*sq(cos(a)),d*r*sq(sin(a))))
    rows=[]
    bands=[(-1,.092),(-.673,.434),(-.467,.748),(-.247,.816),(-.163,.967),(-.071,.969),(-.022,1),(0,.96)]
    for i,(drop,size) in enumerate(bands):
        ring=[]
        for ax,ay in outline:
            r=size*u(.92,1.059) if i<6 else size
            ring.append((x+r*ax+drop*.972,y+r*ay,z+(drop+u(-.052,.029)*(1-i/7))*height))
        if i:
            col=('midblue','wet','slate','crag','cliff','sunstone','tea')[i-1]
            b.grid([rows[-1],ring],col,False,cap=False)
        rows.append(ring)
    b.add(rows[-1],[tuple(range(facets))],'elm')
    b.add(rows[0],[tuple(reversed(range(facets)))],'midblue')
    # Slabs in the foreground read individually against the mist.
    for j,(ax,ay) in enumerate(outline):
        if j%3==2 or ay>0 and j%3:
            continue
        zz=z+u(-.816,.261)
        point=(x+ax*.967,y+ay*.972,zz)
        c=pick(('slate','crag','cliff','sunstone','sunstone','wet','crystalrock'))
        m=pick(('tea','elm','needles','tea'))
        boulder(point,u(.342,1.097),u(.48,1.032),u(.386,.919)*height,c,m)
        if j%2 and ay<.05:
            tuft((point[0],point[1],zz+.125),u(.368,.971),u(.189,.687),m,'tender')
        if ay<0 and j%4==0:
            boulder((point[0],point[1]-.368,zz-u(1.84,4.844)),u(.327,.824),.564,
                    u(3.187,7.964),pick(('crag','slate','wet','sunstone')),'elm')
            rod([(point[0],point[1]-.843,zz-.136),(point[0]+.115,point[1]-.893,zz-.451),
                 (point[0]-.19,point[1]-.854,zz-u(1.19,3.32))],[.177,.115,.004],'needles',4)

def outcrops():
    b.col=collection('03 · Floating mountains')
    for s in sides:
        crag(s*14.4,26.831,9.877,4.238,6.171)
        crag(s*22.032,26.851,9.165,4.887,5.142)
        crag(s*30.775,34.241,7.126,4.164,4.022)
        crag(s*18.721,17.273,6.207,4.502,4.774)
        crag(s*17.867,10.007,4.729,3.874,4.639)
        crag(s*29.169,19.567,3.916,2.68,3.611)
        crag(s*33.298,28.128,3.274,1.563,2.579,facets=18)
        crag(s*5.274,25.252,6.272,3.266,3.71,facets=24)
        crag(s*16.35,6.403,2.157,2.23,2.388,facets=18)
        finish(('West' if s<0 else 'East')+' · cascading cliff gardens')

pathways()
outcrops()

def waterfall(x,y,z,width,depth,heading=0):
    """A pleated sheet curves over the lip and separates into tendrils."""
    with b.at((x,y,z),(0,0,heading)):
        n=14
        phase=u(0,6)
        course=[(1.278,-.097),(.692,.04),(.117,.099),(-.285,.071),
                (-.634,-.081),(-.917,-.428),(-1.129,-1.003)]
        for k in range(1,8):
            t=k/7
            course.append((-1.129-.857*t,-1.003-(depth-1.003)*t))
        def pt(i,k,shift=0):
            a=i/n-.5
            y,h=course[k]
            t=max(0,-h/depth)
            wind=sin(phase+i*.72+t*4.)*(.086+t*.154)
            lip=cos(i*4.932)*.087
            p=a*width*(1+t*.078)+wind*t
            y+=lip+sin(i*3.672+t*7)*.064+t*.139+shift
            return p,y,h*(1+t*.089*sin(i*.86))+cos(i*2.61)*.028
        for j in range(n):
            # Shared edges give a watertight upper crest, then the streams thin.
            lo=[pt(j,k) for k in range(len(course))]
            hi=[pt(j+1,k) for k in range(len(course))]
            if j%4==0:
                lo[-1]=(lo[-1][0]+.042,lo[-1][1]+.113,lo[-1][2]+.183)
            strip(lo,hi,'cascade',True)
            if j%3==1 or j==0 or j==n-1:
                strand=[]
                for k in range(2,len(course)):
                    v=(V(lo[k])*.744+V(hi[k])*.256)
                    v.y-=.044
                    if k<=4:
                        v.z+=.069
                    w=u(.012,.052)*(1 if k<9 else .533)
                    strand.append([v+V((w,0,0)),v-V((w,0,0))])
                b.grid(strand,'spray',True,False,False)
        for i in range(18):
            xx=u(-.501,.501)*width
            y=u(-.763,-.153)
            size=u(.032,.105)
            ball((xx,y,.156+y*.238),(size*1.529,size,size*.678),'gleam',5,2)
        for j in range(26):
            ht=u(1.17,min(9,depth))
            x=pick(sides)*u(.41,.672)*width
            y=-1.118-ht/depth*.857-u(.059,.424)
            w=u(.011,.033)
            lozenge((x,y,-ht),w,u(.046,.22),'spray')
        for i in range(3):
            x=(i-1)*width*.28
            y=-.212
            rod([(x-.228,y,.081),(x,y-.086,.125),(x+.296,y-.069,.073)],
                [.006,.033,.005],'spray',5)

def fountains():
    b.col=collection('04 · Cascades')
    for s in sides:
        waterfall(s*18.976,5.326,4.742,2.338,15.044,s*.139)
        waterfall(s*16.065,4.108,2.158,1.113,11.306,s*.068)
        waterfall(s*22.892,16.045,6.222,1.67,17.318,s*1.235)
        waterfall(s*23.417,21.751,9.169,2.184,18.379,s*.236)
        waterfall(s*11.336,21.311,9.879,1.739,10.694,-s*.274)
        waterfall(s*30.819,30.255,7.139,1.481,17.447,s*.244)
        waterfall(s*30.475,16.104,3.934,1.148,14.184,s*.487)
        finish(('West' if s<0 else 'East')+' · Cascade')

def confetti(p,w,n):
    x,y,z=p
    verts=[]
    faces=[]
    for i in range(n):
        a=u(0,TAU)
        r=u(.312,1.053)*w
        xx,yy,zz=x+cos(a)*r,y+sin(a)*r,z+u(-.137,.135)
        h=u(.043,.119)
        k=len(verts)
        verts.extend([(xx-h,yy,zz),(xx+h*.296,yy+.041,zz+h),
                      (xx+h,yy,zz),(xx,yy-.069,zz-h*.733)])
        faces.append((k,k+3,k+2,k+1))
    b.add(verts,faces,pick(('snow','cherry','peach')))

def peach(p,scale,flip,hero=False):
    with b.at(p,(0,0,u(-.292,.292)+(pi if flip<0 else 0)),scale):
        trunk=[(0,0,-.226),(-.166,.02,.387),(.012,.113,.897),
               (.117,-.071,1.27),(-.039,.039,1.618),(-.511,.057,1.949)]
        rod(trunk,[.241,.202,.176,.139,.092,.036],'chest',6)
        for j in range(7 if hero else 5):
            start=V(trunk[2 if j<3 else 3])
            a=j*2.398
            r=u(1.069,1.792)*(1-.062*j)
            end=V((cos(a)*r,sin(a)*r*.68,1.492+j*.193+u(-.064,.166)))
            bisect=start.lerp(end,.504)+V((u(-.197,.141),.087,-.127))
            rod([start,bisect,end],[.117,.074,.025],'chest',5)
            for k in range(2):
                v=bisect.lerp(end,u(.239,.647))
                tip=v+V((cos(a+1.561)*(.514-.863*k),sin(a+1.561)*(.514-.863*k),u(.321,.661)))
                rod([v,tip],[.049,.013],'twig',4)
                tuft(tip,u(.319,.594),u(.226,.44),pick(('berry','peach')),'cherry')
            tuft(end,u(.479,.835),u(.353,.613),'berry','peach')
            if hero:
                tip=end+V((u(-.151,.19),.067,.197))
                tuft(tip,.471,.334,'peach','cherry')
                confetti(tip,.703,14)
                confetti(end,.741,9)

def pine(p,scale,sign):
    with b.at(p,(0,0,u(-.458,.458)+(pi if sign<0 else 0)),scale):
        trunk=[(0,0,-.233),(.043,.059,.28),(.362,-.071,.719),(.447,.073,1.091),
               (.894,.12,1.49),(1.038,.061,2.105)]
        rod(trunk,[.175,.14,.137,.117,.064,.026],'chest',5)
        for j in range(4):
            start=V(trunk[j+2])
            end=start+V(((1 if j%2==0 else -1)*u(.39,.917),u(-.425,.291),u(.233,.375)))
            rod([start,end],[.089,.029],'chest',5)
            r=u(.537,.883)
            tuft(end,r,.304,'pineDark','needles')
            tuft(end+V((.192,0,.114)),r*.817,.268,'needles',pick(('tea','tea','tender')))
        tuft((1.187,.18,2.736),.825,.363,'needles','tea')

def gardens():
    b.col=collection('05 · Pines and peach groves')
    for s in sides:
        for x,y,z,size in [(14.958,6.362,4.607,1.123),(20.797,7.403,4.633,.864),
                           (15.981,13.516,6.189,.941),(23.443,22.386,9.111,.774),
                           (28.619,16.331,3.914,.94),(11.702,22.285,9.816,.898)]:
            peach((s*x,y,z),size*u(.946,1.069),s,x<21)
        for x,y,z,size in [(15.314,5.109,2.154,.748),(17.389,5.874,4.624,.791),
                           (21.237,11.123,4.659,.81),(21.049,14.042,6.219,.691),
                           (15.358,19.944,6.181,.614),(19.974,22.309,9.146,.868),
                           (25.618,24.377,9.088,1.126),(30.37,17.148,3.864,.792),
                           (33.247,27.641,3.214,1.138),(28.327,30.983,7.139,.819),
                           (13.89,20.979,9.798,.672),(5.141,21.888,6.233,.822)]:
            pine((s*x,y,z),size*u(.858,1.131),s)
        finish(('West' if s<0 else 'East')+' · peach blossom and pine')

fountains()
gardens()
for s in sides:
    for x,y,z,h,w in [(15.271,4.923,4.459,9.66,1.062),(21.839,4.751,3.932,12.846,1.014),
                      (22.338,4.901,3.149,11.821,.754),(21.522,4.058,3.528,8.468,.747)]:
        boulder((s*x,y,z),w,1.346,h,'cliff','tea')
        tuft((s*x,y-.544,z+.067),w*.826,.558,'needles','tea')
    pine((s*21.937,4.762,3.835),.878,s)
    for i in range(7):
        tuft((s*(14.45+i*.244),4.052+u(-.068,.132),4.063+u(-.255,.387)),
             u(.206,.437),.339,pick(('tea','pineDark')),'tender')
finish('Tiantai · mossy abutments')

# Preserve the playable aisle, including the inner corners of the clifftops.
for obj in tuple(sc.objects):
    affected=0
    for v in obj.data.vertices:
        x,y,z=v.co
        if abs(x)<13.72 and y<20.222:
            affected+=1
            if y>17.621:
                v.co.y=20.222+(y-17.621)*.031
            else:
                v.co.x=math.copysign(13.721+abs(abs(x)-13.721)*.003,x)
    if affected:
        # A diagonal rock face can still cross the inside corner even
        # when its individual vertices clear both walking boundaries.
        for poly in obj.data.polygons:
            vertices=[obj.data.vertices[i] for i in poly.vertices]
            if min(v.co.y for v in vertices)<20.06:
                for v in vertices:
                    if abs(v.co.x)<13.66:
                        v.co.x=math.copysign(13.66+abs(v.co.x)*.002,v.co.x)
        print('Set back',obj.name,affected,'vertices',flush=True)
        obj.data.update()
assert count<=170000, f'Triangle limit exceeded ({count})'
if not os.getenv('TIANTAI_DRY'):
    out=ROOT/'dist/v7'
    out.mkdir(exist_ok=True,parents=True)
    bpy.ops.export_scene.gltf(filepath=str(out/'Tiantai.glb'),export_format='GLB',
                              export_animations=False,export_texcoords=False,export_yup=True)

studio=collection('90 · Morning radiance')
light(studio,(-19,19,17),3.021,.14,(1,.81,.561),True)
light(studio,(-10,-16,13),2.15,.245,(1,.91,.79),True)
sc.render.resolution_x=1360
sc.render.resolution_y=765
sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.327,.618,1,1)
sc.world.node_tree.nodes['Background'].inputs[1].default_value=.968

def persp(name,eye,target,lens):
    cam=camera(studio,name,eye,target,68)
    cam.data.type='PERSP'
    cam.data.lens=lens
    return cam

approach=persp('Avenue of clouds',(0,-31.96,.85),(0,-30,.87),36*9/16/(2*tan(radians(49)*.5)))
east=persp('Crossing the sky',(5.231,-17.223,10.892),(19.931,17.311,6.971),35)
overview=persp('The two mountains',(3.263,-41,24.123),(0,18.175,5.24),26.876)
if not os.getenv('TIANTAI_DRY'):
    save('Tiantai')

if os.getenv('TIANTAI_SHOTS'):
    folder=Path(os.environ['TIANTAI_SHOTS'])
    folder.mkdir(exist_ok=True,parents=True)
    for file in os.getenv('TIANTAI_CONTEXT','Lingxiao,Yaochi').split(','):
        if not file:continue
        path=ROOT/'art/blender'/f'{file}.blend'
        with bpy.data.libraries.load(str(path),link=True) as (src,dst):
            dst.collections=[c for c in src.collections if not c.startswith(('90','03 • Preview'))]
        for col in dst.collections:
            sc.collection.children.link(col)
    sc.render.resolution_percentage=int(os.getenv('TIANTAI_SCALE','100'))
    render_list=os.getenv('TIANTAI_VIEWS','approach,east,overview').split(',')
    for cam,name in [(approach,'approach'),(east,'east'),(overview,'overview')]:
        if name not in render_list:continue
        sc.camera=cam
        sc.render.filepath=str(folder/(name+'.png'))
        bpy.ops.render.render(write_still=True)
