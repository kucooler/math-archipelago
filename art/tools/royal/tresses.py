"""Celestial court hairstyles for the V12 character rigs.

Guide points are (x, y, z, half width) in millimetres in the unscaled
portrait frame, facing -Y. Lofts carry continuous root-to-tip UVs along
the strand and a painted layer of root occlusion, warm and cool fibers.
"""
from math import sin, cos, pi, exp
from random import Random

from atelier import V, TAU, palette, mat
from portrait import interpolate

INK='Hair Ink'


def ink_material():
    palette[INK]='FFFFFF'
    material=mat(INK)
    tree=material.node_tree
    ink=tree.nodes.new('ShaderNodeVertexColor')
    ink.location=(-430,160)
    ink.layer_name='Filaments'
    bs=tree.nodes['Principled BSDF']
    tree.links.new(ink.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=.391
    bs.inputs['Specular IOR Level'].default_value=.235


def pigment(rgb,gain):
    return tuple(((c*gain/255+.055)/1.055)**2.4 for c in rgb)+(1.,)


class Hair:
    """Transport elliptical sections along a guide so a curl never flips."""
    def __init__(self,b,girl):
        ink_material()
        self.b=b
        self.colors=[]
        self.uv=[]
        self.rng=Random(713 if girl else 462)
        self.girl=girl

    def base(self,p,r):
        b=self.b
        start=len(b.v)
        b.ball(V(p)*.001,V(r)*.001,INK,26,12)
        for i in range(len(b.v)-start):
            self.colors.append(pigment((21,15,22),.91))
            self.uv.append(((i%26)/26,(i//26)/15))

    def lock(self,guide,depth=.64,n=14,k=4,tone=1.,filaments=3,normal=None,turn=.28):
        points=[V(v[:3])*.001 for v in guide]
        radii=[v[3]*.001 for v in guide]
        steps=k*(len(guide)-1)
        path=[interpolate(points,i/k) for i in range(steps+1)]
        rows=[]
        uv=[]
        phase=self.rng.random()*TAU
        # Lift the body of a lock off the scalp while pinning the root.
        # Keep adjacent lofts at slightly different heights and stagger the
        # bending plane, including a small overshoot past the curl.
        if max(radii)>.013:
            for i,q in enumerate(path):
                t=i/steps
                normal_out=(q-V((0,.026,.023))).normalized()
                side=normal_out.cross(V((0,0,1)))
                arc=max(0,sin(pi*t))**.8
                free=min(1,max(0,(abs(q.x)+.5*q.y-.067)/.112))
                height=(.005+.010*free)*(.94+.58*sin(phase+t*3))
                if q.x>.29:height*=1.65
                path[i]=q+normal_out*(arc*height)+side*(.008*t*t*sin(phase+4*t))
        # Turn the silhouette up into airy tips instead of a stack of
        # parallel horizontal curls. Move the companion strands with it.
        if not self.girl:
            for q in path:
                outer=min(1.,max(0.,(abs(q.x)-.172)/.105))
                height=min(1.,max(0.,(q.z+.129)/.161))
                q.z+=.024*height*outer**2
                q.x*=1.-.052*outer**2
        pigment_base=(42,27,21) if not self.girl else (27,21,29)
        inclination=(self.rng.random()-.5)*.47
        tint=self.rng.uniform(.88,1.11)*tone
        # Deep ridges stay dark across camera angles. The broader key band
        # is deliberately weak so the dynamic specular response can move.
        bands=[self.rng.uniform(.88,1.095) for _ in range(n)]
        # Use a tapered ribbon for very fine flyaways. Its normal rolls
        # with the guide. Keep elliptical lofts on all the larger clumps.
        ribbon=n==4 and not filaments
        if ribbon:
            n=2
            inclination=.72*sin(phase)
        for i,q in enumerate(path):
            d=(path[min(i+1,steps)]-path[max(0,i-1)]).normalized()
            t=i/steps
            if i==0:
                aim=V(normal) if normal else path[k]-V((0,.025,.026))
                across=d.cross(aim).normalized()
                if across.length<.1:across=d.orthogonal().normalized()
            else:
                across=(across-d*d.dot(across)).normalized()
            top=d.cross(across)
            r=max(.00019,interpolate(radii,i/k))
            if n>6:
                taper=max(0,(t-.58)/.42)
                r*=1.-.41*taper**1.5
            facing=(q-V((0,.025,.028))).normalized()
            row=[]
            for j in range(n):
                angle=TAU*j/n
                a=angle+inclination+turn*sin(4*t+phase)
                ripple=.025*sin(4*angle+.29*sin(6*t+phase))+.019*sin(6*angle+phase-.57*t)
                # Rake broad lofts into finer sheets toward their tips.
                if n>8:
                    ripple+=t*.062*cos(angle*3+phase+2*t)
                    ripple-=.116*max(0,sin(angle*4+phase+.67*t))**4
                    ripple+=.037*cos(angle*5+phase+.93*t)
                delta=(across*cos(a)+top*(depth*sin(a)))*(r*(1+ripple))
                if ribbon:
                    delta*=.83
                # A broken edge in the outer loft gives neighbouring
                # fibres different tip lengths without separating the roots.
                split=max(0,t-.56)**2
                reach=r*split*(.96*sin(angle*4+phase)+.64*cos(angle*3))
                row.append(q+delta+d*reach)
                radial=max(-.3,facing.dot(delta.normalized()))
                gain=(.66+.37*radial+.29*t)*tint*(1+ripple*1.9)*bands[j]
                band=exp(-((t-.37-.093*sin(phase)-.134*cos(angle))/.14)**2)
                rgb=tuple(c+band*a for c,a in zip(pigment_base,(8,5,4)))
                self.colors.append(pigment(rgb,gain))
                uv.append((j/n if not ribbon else .98*phase/TAU+.0022*j,t))
            rows.append(row)
        self.b.grid(rows,INK,closed=not ribbon,cap=False)
        self.uv.extend(uv)
        # Fine stitches follow a ridge a hair's breadth above the loft.
        # Quads taper to both ends and share the exact parent UV direction.
        mid=steps//2
        facing=(path[mid]-V((0,.025,.028))).normalized()
        ridge=max(range(n),key=lambda j:(rows[mid][j]-path[mid]).dot(facing))
        for strand,offset in enumerate((0,-2,2,1,-3,4)[:filaments]):
            j=(ridge+offset)%n
            st=self.rng.randint(1,max(1,steps//6))
            end=steps-self.rng.randint(1,max(1,steps//9))
            amplitude=self.rng.uniform(.00033,.00079)
            bright=strand%3!=1
            tone=(69,43,30) if bright and not self.girl else (55,41,47) if bright else (11,8,12)
            strips=[]
            for i in range(st,end+1):
                section=rows[i]
                weave=.5+.42*sin(phase+3*i/steps+strand)
                p=section[j].lerp(section[(j+1)%n],weave)
                v=i/steps
                side=(section[(j+1)%n]-section[j-1]).normalized()
                # Detach a few strands toward the tip, using the existing
                # two-vertex strips so no extra draw or alpha pass is needed.
                wisp=(strand==0 or strand==3) and n>=8
                arch=max(0,sin(pi*(i-st)/(end-st)))
                drift=(.002+.005*abs(sin(phase+j)))*arch**1.4 if wisp else .00027*arch
                lift=(p-path[i]).normalized()*(.00048+drift)
                lift+=side*(drift*sin(4*v+phase))
                w=min(amplitude,(p-path[i]).length*.12)*sin(pi*(i-st+.01)/(end-st+.02))**.67
                strips.append([p+lift-side*w,p+lift+side*w])
                col=pigment(tone,.74+.31*sin(v*pi))
                self.colors.extend([col,col])
                self.uv.extend([((j-.04)/n,v),((j+.04)/n,v)])
            self.b.grid(strips,INK,closed=False,cap=False)

    def wisps(self,guide,count,reach=9):
        """Tiny air gaps open around the outside of a lock, closing at its root."""
        for j in range(count):
            pts=[]
            a=TAU*(j/count)+self.rng.uniform(-.37,.37)
            scale=self.rng.uniform(.68,1.28)
            for i,(x,y,z,r) in enumerate(guide):
                t=i/(len(guide)-1)
                f=(reach*t**.77+r*.77*sin(pi*t)**.74)*scale
                pts.append((x+f*cos(a+t),y+f*sin(a+t),z+f*cos(2*t-a),
                            (1-t**2)*self.rng.uniform(1.1,2.6)+.23))
            self.lock(pts,.71,4,3,1.16,0)

    def feather(self,guide,count,spread):
        """Split an outer edge into varied lengths, leaving light between tips."""
        centers=[V(p[:3]) for p in guide]
        radii=[p[3] for p in guide]
        for j in range(count):
            offset=self.rng.uniform(-1,1)
            fraction=self.rng.uniform(.86,1.045)
            bend=self.rng.uniform(-.63,.63)
            points=[]
            length=len(guide)-1
            for i in range(length+1):
                t=i/length
                q=interpolate(centers,i*fraction)
                r=interpolate(radii,i*fraction)
                arc=sin(t*pi*.92)
                x=q.x+offset*(.92*r+spread*t*t)
                y=q.y-.57*r*arc+spread*bend*t
                z=q.z+spread*arc*(offset+.45*sin(t*5+j))+.7*r*bend
                points.append((x,y,z,(.39+(.8+j*.23)*arc)*(1-t**4)+.18))
            self.lock(points,.78,4,3,1.+j*.09,0)

    def halo(self,guide,spread,count=7):
        """Fine offset tufts share one curl but have staggered tip lengths."""
        # Phase offsets are stable across exports.
        centers=[V(q[:3]) for q in guide]
        radii=[q[3] for q in guide]
        length=len(centers)-1
        for j in range(count):
            strand=[]
            a=j*2.4
            fraction=.8+.22*abs(sin(j*5.31))
            width=1.05+1.55*abs(cos(j*1.37))
            for i in range(length+1):
                u=i/length
                phase=a+1.1*u
                q=interpolate(centers,i*fraction)
                r=interpolate(radii,i*fraction)
                amp=spread*(u**.65)*(.58+.42*abs(sin(j)))+.34*r
                q+=V((cos(phase)*.74,sin(phase)*.86,cos(phase+.6)*.83))*amp
                strand.append((*q,.17+width*(1-u**1.7)))
            self.lock(strand,.69,4,3,1.17+.13*sin(j),0)

    def bind(self,finish,title,bone):
        if bone=='Head':
            # Leave a soft arch of clearance for the highest brow poses.
            # Orient the outermost tips towards the temple, keeping the
            # central forehead curl free to fall between the eyebrows.
            matrix=self.b.matrix
            local=matrix.inverted()
            for i,p in enumerate(self.b.v):
                x,y,z=local@V(p)
                # Shape the whole groom in the portrait's local frame so
                # wisps, ribbons and their underlying volumes move together.
                front=exp(-((y+.175)/.128)**2)
                if self.girl:
                    # Widen the part on her right, leave a longer cheek curl
                    # on the opposite side, tuck its ends behind the earring.
                    side=exp(-((abs(x)-.162)/.055)**2-((z+.06)/.116)**2)
                    x+=(.023 if x>0 else -.009)*front*side
                    y+=.041*front*side*(1 if x>0 else .19)
                    z+=.018*front*side*(-1 if x>0 else .72)
                    u=exp(-((x+.052)/.082)**2-((z-.137)/.071)**2)
                    z+=front*(.019*u-.013*exp(-((x-.097)/.061)**2))
                    x+=front*.015*u
                else:
                    # Lower the crown-facing crest. Sweep the mass toward
                    # his right ear in two unequal waves, away from the jade.
                    crest=exp(-((x+.035)/.192)**2-((z-.238)/.111)**2)
                    z-=.044*front*crest
                    x-=.038*front*crest
                    bank=exp(-((abs(x)-.189)/.068)**2-((z-.073)/.118)**2)
                    x+=(-.023 if x<0 else .004)*bank
                    z-=.023*bank*(.69-.31*sin(39*y+14*x))
                    y+=.017*front*crest
                    # Keep two slim downward tips over the brow line.
                    dip=exp(-((x-.047)/.024)**2-((z-.061)/.051)**2)
                    z-=.019*front*dip
                    # Let the fringe fall diagonally from the jade to the
                    # temple and expose more of the far eyebrow.
                    arc=front*exp(-((z-.109)/.09)**2-((x+.025)/.158)**2)
                    z+=.177*x*arc
                    x+=.023*arc
                    if x>.068 and y<-.146 and -.01<z<.095:
                        z+=.016*exp(-((x-.106)/.033)**2-((z-.043)/.035)**2)
                self.b.v[i]=tuple(matrix@V((x,y,z)))
                # Open the forehead over the lifted sockets. Retain the
                # wisps at the temples and the silhouette of the crown.
                if y<-.06:
                    lift=(.021 if self.girl else .027)*exp(-((z-.081)/.091)**2-(x/.144)**4)
                    z+=lift*min(1.,(-y-.06)/.056)
                    self.b.v[i]=tuple(matrix@V((x,y,z)))
                if not self.girl and y<-.03:
                    # Soften the two layers that meet the root of the ear.
                    temple=exp(-((abs(x)-.178)/.034)**2-((z+.013)/.079)**2)
                    z-=.029*temple
                    y-=.016*temple
                    self.b.v[i]=tuple(matrix@V((x,y,z)))
                if y>-.08 or z<-.035 or z>.12:continue
                u=(abs(x)-.081)/.073
                v=(z-.027)/.055
                radius=(u*u+v*v)**.5
                if radius>=1.38:continue
                influence=min(1.,(-y-.08)/.025)
                if y<-.191 and z<.089:influence*=.22+.69*min(1,abs(x)/.133)
                eased=max(.0,1.38-radius)
                target=radius+.475*eased*eased/(eased+.181)
                if radius>.001:
                    scale=(target/radius-1)*influence
                    x+=(.073 if x>0 else -.073)*u*scale
                    z+=.055*v*scale
                    # A soft point to the central fringe avoids a sharp
                    # notch between the two arcs.
                    if abs(x)<.042 and z<.073:
                        t=1-abs(x)/.042
                        z+=(.048-z)*t*t*(3-2*t)*.75*influence
                    self.b.v[i]=tuple(matrix@V((x,y,z)))
        obj=finish(title,bone)
        m=obj.data
        assert len(m.vertices)==len(self.uv)==len(self.colors)
        dyes=m.color_attributes.new(name='Filaments',type='BYTE_COLOR',domain='POINT')
        m.color_attributes.active_color=dyes
        dyes.data.foreach_set('color',[v for c in self.colors for v in c])
        uv=m.uv_layers.new(name='Fiber direction')
        # Share seam normals, while avoiding reversed tangents in the final quad.
        for f in m.polygons:
            coords=[self.uv[i] for i in f.vertices]
            wrap=max(p[0] for p in coords)-min(p[0] for p in coords)>.5
            for i,(u,v) in zip(f.loop_indices,coords):
                uv.data[i].uv=(u+(wrap and u<.5),v)
        self.colors.clear()
        self.uv.clear()


def prince(h):
    # Nape. Offset successive rows and vary the bends to break the resting
    # silhouette against the high collar.
    h.base((0,59,41),(207,177,192))
    h.base((0,97,-28),(165,122,122))
    for j in range(10):
        a=(j-4.5)*.284
        x=170*sin(a)
        y=74+122*cos(a)
        dx=39*sin(j*1.93)+31*sin(a)
        dz=14*cos(j*2)+24*abs(a)
        h.lock([(x*.49,125,79,27),(x*.89,y,26,54),(x,y+9,-68+dz,45),
                (x+dx*.7,y+3,-128+dz,28),(x+dx*.84,y+23,-162+dz,11),
                (x+dx*1.48,y+47,-162+dz,.4)],.68,12,3,.89,1)
    # Broad layers gather under the topknot and turn up on the crown.
    for j in range(10):
        a=(j-4.5)*.294
        x=178*sin(a)
        y=80+139*cos(a)
        dx=47*sin(j*1.32)+22
        z=33*sin(j*2.16)
        strand=[(-19+x*.25,74,220,28),(x*.52,115+76*cos(a),178,61),
                (x*.88,y+12,102+z*.35,62),(x+dx*.58,y+12,23+z,39),
                (x+dx,y+33,-24+z,21),(x+dx*1.33+13*sin(a),y+49,-21+z+33*cos(3.85*j),.3)]
        h.lock(strand,.58,14,4,1.,3)
        if j%3==0:h.wisps(strand,2,17)
    for j in range(8):
        a=(j-3.5)*.33
        x=171*sin(a)
        y=65+147*cos(a)
        z=38*sin(j*1.75)
        dx=56*cos(j*1.95)
        lock=[(x*.54,164,169,13),(x*.7,y+19,79,32),(x,y+35,15+z,29),
              (x+dx*.44,y+46,-39+z,19),(x+dx,y+44,-68+z,9),(x+dx*1.42,y+38,-55+z,.4)]
        h.lock(lock,.59,12,4,1.17,4)
        if j%2==0:h.wisps(lock,2,16)
    # The temple locks have different windward and leeward sweeps. Ear lobes
    # and both brows stay readable from the front.
    for s in (-1,1):
        def signed(points):return [(s*x,y,z,r) for x,y,z,r in points]
        for j in range(5):
            y=-85+40*j
            z=137-49*j+14*sin(2*j+s)
            length=23*sin(1.41*j)-s*14
            strand=signed([(75,18,182-j*12,28),(172,y+13,z+39,48),
                (206,y,z-13,48),(218+length*.45,y+23,z-48,31),
                (247+length,y+69,z-49,14),(266+length,y+97,z-26+19*sin(2.5*j+s),.2)])
            h.lock(strand,.78,15,4,.97,3)
            if j%2==0:h.wisps(strand,2,14)
            if j<4:
                transition=signed([(138,y+22,z+64,13),(196,y+13,z+7,27),
                            (222,y+40,z-22,22),(228+length*.4,y+83,z-41,14),
                            (265+length*.72,y+116,z-54+18*sin(j*1.91+s),.4)])
                h.lock(transition,.73,12,4,1.07,3)
                h.wisps(transition,2,14)
        strand=signed([(121,-86,137,32),(174,-113,81,37),
                       (183,-111,32,29),(166,-112,-18,15),(177,-98,-74,.32)])
        h.lock(strand,.61,13,4,1.,2)
        h.wisps(strand,2,8)
    # The part sits off-centre, above his left eye. Several long, independent
    # C shapes overlap across the brow, then peel away in opposite directions.
    bangs=[
        [(7,-57,174,32),(57,-150,132,54),(20,-190,87,35),(-10,-198,54,19),(-45,-187,43,1)],
        [(59,-106,155,25),(83,-154,98,26),(111,-158,76,16),(132,-144,42,11),(123,-149,11,.35)],
        [(85,-21,192,47),(140,-99,148,52),(163,-123,87,38),(163,-131,18,19),(183,-125,-7,.4)],
        [(53,-107,185,34),(134,-142,149,47),(179,-112,94,42),(199,-117,50,23),(239,-92,36,9),(248,-62,56,.36)],
        [(47,-42,184,37),(119,-85,195,42),(188,-81,163,36),(221,-61,158,20),(241,-33,187,.35)],
        [(52,-87,172,39),(12,-155,115,56),(-62,-183,82,41),(-107,-165,68,21),(-144,-129,86,.29)],
        [(45,-82,205,35),(-52,-120,164,61),(-121,-137,97,53),(-162,-139,53,24),(-172,-119,9,.4)],
        [(12,-66,201,24),(-59,-107,167,53),(-139,-123,79,58),(-204,-98,39,31),(-244,-91,49,12),(-254,-74,76,.27)],
        [(56,-98,195,25),(24,-158,148,48),(-39,-199,104,48),(-97,-195,104,30),(-149,-169,72,.5)],
        [(61,-112,181,21),(8,-166,166,35),(-55,-191,143,47),(-141,-149,88,33),(-181,-115,59,19),(-216,-89,76,.3)],
        [(-2,-2,189,36),(-92,-38,214,62),(-166,-78,177,48),(-221,-91,161,23),(-242,-73,195,.2)],
        [(23,-65,213,27),(-68,-99,183,52),(-122,-140,136,45),(-190,-125,124,20),(-217,-96,153,.3)],
        [(16,9,195,21),(-57,-74,231,43),(-130,-98,203,36),(-192,-91,194,21),(-221,-79,210,9),(-218,-43,249,.5)],
        [(-129,-87,130,33),(-37,-133,181,52),(58,-147,222,40),(103,-128,215,17),(113,-95,190,.4)],
        [(-43,-85,191,17),(25,-127,220,26),(92,-110,248,20),(100,-88,273,9),(78,-68,296,.3)]
    ]
    for j,strand in enumerate(bangs):
        h.lock(strand,.55,16,5,1.04,4,normal=(0,-1,.37))
        if j in (1,3,4,8,10,12,14):h.wisps(strand,3,13)
    # Small dark flyaways at the top turn through finer arcs than the masses.
    for strand in [
        [(53,-130,146,6),(46,-202,94,7),(21,-208,53,4),(-18,-201,38,.5)],
        [(-41,-132,197,9),(-120,-157,170,8),(-176,-152,166,4),(-208,-127,202,.35)],
        [(16,-131,194,8),(79,-150,238,7),(109,-126,270,4),(88,-88,304,.27)],
        [(-103,-111,176,6),(-160,-143,128,8),(-227,-129,102,4),(-257,-97,123,.27)]
    ]:
        h.lock(strand,.6,8,4,1.21,1)
        h.wisps(strand,1,9)
    for j in range(8):
        strand=[(63,-121,164+j*3,6),(53-14*j,-188,115+j*10,8),
                (17-27*j,-221,61+j*14,7),(-28-36*j,-193,49+j*15,3),
                (-46-j*42,-157,56+j*20,.2)]
        if j>3:
            strand=[(-19,-147,171,4),(18,-170,208+j*3,7),(69,-160,249-j*3,6),
                (114,-133,242+j*3,3),(127,-107,266+j*4,.31)]
        h.lock(strand,.55,8,3,1.09,1)
        h.wisps(strand,2,8)

    # Loose curls break the straight silhouette above the brows. The ends
    # are painted into the left and right sweep weights independently.
    for guide in [
        [(76,-162,168,4),(82,-207,128,14),(59,-230,88,12),
         (33,-231,58,8),(1,-219,39,3),(-21,-196,37,.21)],
        [(78,-163,163,7),(64,-216,139,19),(17,-236,95,14),
         (-28,-233,74,7),(-55,-215,53,3),(-68,-205,42,.11)],
        [(-68,-139,151,5),(-100,-192,126,16),(-147,-188,96,9),
         (-179,-164,51,6),(-193,-134,16,.22)],
        [(124,-116,157,4),(154,-162,103,13),(156,-156,53,7),
         (151,-139,12,2),(140,-127,-5,.18)]
    ]:
        h.lock(guide,.49,10,5,1.19,3,normal=(0,-1,.21))
        h.wisps(guide,2,6)

    # A second fringe lifts out of the dark undercut and turns across his
    # forehead. The lowest curves sit between the brows or outside the face.
    for guide in [
        [(79,-126,173,7),(96,-167,156,17),(82,-206,109,15),(54,-217,74,10),(19,-215,53,4),(-11,-201,59,.19)],
        [(93,-134,151,10),(112,-160,132,18),(110,-183,99,14),(84,-191,77,8),(56,-189,70,.25)],
        [(67,-139,183,8),(46,-203,146,21),(2,-226,105,17),(-54,-229,78,8),(-94,-216,88,.28)],
        [(52,-154,184,4),(19,-198,158,17),(-50,-219,123,11),(-111,-209,97,6),(-161,-176,110,.23)],
        [(-38,-156,174,9),(-92,-188,138,16),(-172,-157,105,13),(-221,-144,104,8),(-263,-81,128,.3)],
        [(104,-88,172,6),(161,-131,155,14),(214,-131,106,15),(241,-103,92,8),(271,-61,119,.37)],
        [(124,-82,153,11),(189,-92,124,17),(227,-99,64,12),(263,-73,51,5),(277,-41,80,.29)],
        [(46,-117,176,7),(61,-173,211,18),(102,-156,247,12),(123,-104,278,5),(113,-77,306,.23)],
        [(-39,-118,191,9),(-96,-145,184,15),(-177,-152,152,16),(-232,-141,164,7),(-252,-123,207,.26)]
    ]:
        h.lock(guide,.38,9,5,1.15,2,normal=(0,-1,.2))
        h.feather(guide,3,18)


def edge_locks(h):
    """Fine, staggered silhouette arcs stay free of the lashes in profile."""
    def draw(points,tone=1.06):
        h.lock(points,.49,8,5,tone,2,normal=(0,-1,.2),turn=.14)
        h.wisps(points,2,7)
    if h.girl:
        for s in (-1,1):
            for j in range(3):
                # Individual curtain curls frame the temples under the crown.
                draw([(s*(5+3*j),-164,135+j*8,4),
                      (s*(41+5*j),-199-j*6,142+j*9,10-j),
                      (s*(103+7*j),-197,102+11*j,8-j),
                      (s*(150+11*j),-156,71+j*5,4),
                      (s*(171+14*j),-138,10+27*j,2),
                      (s*(157+28*j),-136,-17+46*j,.2)],1.17)
            draw([(s*22,-177,158,2),(s*64,-207,166,6),
                  (s*133,-194,143,5),(s*209,-136,62,3),
                  (s*227,-130,1,1.56),(s*201,-108,-52,.2)])
            draw([(s*145,-121,91,3),(s*165,-134,39,6),
                  (s*170,-137,-37,4),(s*189,-123,-112,2),
                  (s*192,-93,-154,1),(s*176,-81,-171,.2)])
    else:
        for points in [
            [(70,-137,144,5),(56,-214,117,11),(13,-242,74,10),
             (-58,-235,61,5),(-110,-206,67,2),(-151,-191,89,.24)],
            [(121,-124,149,6),(106,-175,115,19),(98,-203,86,14),
             (78,-215,67,10),(47,-223,48,5),(22,-220,39,.2)],
            [(79,-136,148,5),(72,-202,107,15),(49,-218,71,11),
             (24,-223,42,7),(-8,-217,31,2),(-25,-204,28,.3)],
            [(102,-146,156,4),(118,-182,121,13),(134,-187,78,12),
             (129,-180,42,6),(109,-175,13,1),(107,-169,5,.2)],
            [(-34,-166,121,8),(-78,-220,93,17),(-134,-204,67,12),
             (-182,-173,65,6),(-226,-153,97,2),(-215,-144,116,.2)],
            [(-75,-124,162,6),(-132,-188,133,9),(-180,-158,142,8),
             (-217,-143,180,4),(-211,-122,214,.23)],
            [(-128,-128,115,4),(-160,-159,68,13),(-172,-139,13,6),
             (-154,-130,-34,2),(-161,-98,-61,.21)],
            [(62,-98,182,4),(132,-138,194,14),(188,-106,216,8),
             (202,-96,265,3),(171,-74,307,.16)],
            [(151,-90,119,4),(188,-138,72,8),(217,-116,56,5),
             (261,-101,84,2),(271,-88,111,.1)]
        ]:draw(points,1.2)
        # Split the forelock above the bridge of the nose and break the
        # continuous arch of the hairline across the shorter brow.
        for guide in [
            [(92,-176,127,7),(73,-222,91,13),(46,-235,53,9),
             (9,-233,35,4),(-26,-213,33,.18)],
            [(94,-183,121,4),(97,-217,89,13),(83,-236,54,7),
             (56,-221,37,4),(25,-204,25,.26)],
            [(-18,-194,104,7),(-36,-236,81,11),(-78,-226,63,7),
             (-125,-192,40,5),(-156,-164,20,.18)],
            [(-63,-171,134,5),(-105,-203,91,9),(-125,-185,44,7),
             (-149,-161,-6,3),(-167,-132,-14,.21)]
        ]:
            h.lock(guide,.48,8,5,1.22,2,normal=(0,-1,.26))
    # Sparser wisps catch rim light without outlining the entire mass.
    for s in (-1,1):
        for j in range(3):
            h.wisps([(s*102,21,159,6),(s*(155+j*8),-70,154-j*9,20),
                     (s*(199+j*6),-58,92-j*13,11),(s*225,-42,38-j*26,7),
                     (s*(230+j*7),-14,70-j*31,.21)],2,16)

def air_layers(h):
    # An off-centre part with a few low arcs breaks up the forehead seam.
    # The outside tufts continue the major S curves instead of a solid cap.
    if h.girl:
        # Nested C-curves soften the hairline where the curtains meet.
        for n in range(5):
            strand=[(1+3*n,-142,125+4*n,3),(-9+4*n,-189,121+4*n,7),
                    (15+5*n,-216,141+5*n,11),(55+7*n,-219,130+6*n,15),
                    (97+8*n,-209,83+9*n,13),(140+8*n,-178,61+9*n,9),
                    (187+6*n,-130,56+9*n,5),(217+3*n,-87,91+9*n,.22)]
            h.lock(strand,.57,11,5,1.19,4,normal=(0,-1,.3))
            if n%2==0:h.halo(strand,14,6)
        for j in range(4):
            arc=[(1,-175,119,2),(-10,-218,155+j*4,8),(-55,-229,141+j*7,11),
                 (-101,-216,106+j*5,12),(-131-j*7,-190,56+j*6,7),
                 (-150-j*9,-173,11+j*6,5),(-154-j*11,-143,-17+j*7,.23)]
            h.lock(arc,.6,9,5,1.24,2,normal=(0,-1,.3))
            h.halo(arc,13,4)
        # Short fine hairs emerge below the heavier curtains.
        for arc in [
            [(-6,-148,127,6),(12,-196,121,12),(51,-213,109,13),
             (71,-211,84,8),(96,-196,53,4),(132,-172,33,.17)],
            [(-13,-158,119,2),(3,-196,113,5),(23,-206,106,5),
             (57,-201,76,2),(79,-188,64,.2)],
            [(-17,-170,136,3),(-8,-197,122,2),(8,-207,91,1),
             (32,-204,66,.17)]
        ]:
            h.lock(arc,.66,10,5,1.06,2,normal=(0,-1,.2))
            h.halo(arc,7,3)
        for s in (-1,1):
            t=9*s
            arcs=[
                [(3,-157,148,6),(24,-190,161+t,13),(80,-209,137+t,13),
                 (125,-199,93+t,10),(176,-150,59+t,6),(214,-94,66+t,.22)],
                [(2,-138,145,7),(15,-172,126,11),(52,-191,115+t,10),
                 (99,-178,90+t,6),(128,-168,56+t,2),(141,-157,40+t,.25)],
                [(153,-132,105,10),(182,-152,66,12),(177,-138,2,8),
                 (162,-145,-42,4),(184,-130,-110,2),(180,-147,-151,.23)],
                [(69,-137,153,9),(132,-153,154+t,14),(186,-125,112+t,17),
                 (213,-74,83+t,10),(223,-26,112+t,.23)]
            ]
            for j,arc in enumerate(arcs):
                strand=[(s*x,y,z,r) for x,y,z,r in arc]
                h.lock(strand,.53,9,5,1.20,3,normal=(0,-1,.1))
                h.halo(strand,[16,9,9,17][j])
    else:
        # Long, wind-lifted C shapes at the crown with free, fine tips.
        for curl in [
            [(-128,-99,146,9),(-38,-173,179,24),(31,-195,224,24),
             (95,-181,252,18),(156,-148,248,8),(187,-128,219,.21)],
            [(-98,-121,165,10),(-34,-189,203,13),(59,-175,242,11),
             (92,-142,282,5),(63,-130,312,.17)],
            [(33,-142,175,8),(99,-188,213,14),(164,-155,221,9),
             (202,-111,242,4),(214,-89,279,.19)],
            [(86,-100,174,8),(56,-166,209,15),(-10,-208,172,19),
             (-80,-217,122,15),(-149,-195,114,9),(-185,-179,154,.16)]
        ]:
            h.lock(curl,.57,13,5,1.19,3,normal=(0,-1,.3))
            h.halo(curl,14,4)
        for strand in [
            [(15,-125,184,15),(65,-198,163,21),(76,-235,113,21),
             (49,-246,56,17),(5,-244,32,12),(-30,-229,29,6),(-52,-216,38,.19)],
            [(46,-145,132,17),(74,-184,139,24),(105,-219,102,20),
             (94,-233,62,12),(75,-225,35,7),(52,-220,23,.17)],
            [(78,-97,154,16),(32,-193,145,22),(-46,-221,116,23),
             (-126,-183,105,15),(-186,-147,121,8),(-217,-119,157,.18)],
            [(3,-94,174,10),(56,-185,165,23),(77,-206,123,19),
             (57,-215,80,12),(26,-212,51,6),(14,-202,34,.18)],
            [(38,-72,196,15),(73,-167,174,19),(139,-167,153,16),
             (180,-148,161,10),(215,-113,192,4),(228,-94,230,.23)],
            [(81,-121,173,10),(111,-174,136,14),(116,-171,84,9),
             (105,-176,58,6),(79,-180,34,.22)]
        ]:
            h.lock(strand,.64,10,5,1.03,3,normal=(0,-1,.34))
            h.halo(strand,14)
        for curl in [
            [(37,-91,205,4),(57,-179,215,12),(-9,-217,163,12),
             (-66,-235,127,7),(-132,-210,141,3),(-144,-202,159,.1)],
            [(-39,-117,201,6),(12,-188,229,8),(72,-186,254,6),
             (123,-172,236,3),(150,-140,244,.12)],
            [(111,-107,182,6),(133,-145,228,11),(162,-126,257,6),
             (155,-99,287,2),(131,-94,304,.18)]
        ]:
            h.lock(curl,.48,8,5,1.2,2,normal=(0,-1,.3))
            h.halo(curl,10,4)
        for s in (-1,1):
            for i in range(4):
                z=105-i*54+11*sin(3*i+s)
                w=19*sin(1.5*i+s)
                strand=[(s*105,-39,z+98,11),(s*177,-82+32*i,z+53,22),
                        (s*209,-73+38*i,z+6,22),(s*242,-45+37*i,z-19,13),
                        (s*(270+w),1+34*i,z-3,6),(s*(284+w),44+34*i,z+25,.21)]
                h.lock(strand,.62,10,4,1.18,3)
                h.halo(strand,22)

def parting(h):
    """Fine S curves leave the leading edge in small, unequal families."""
    if h.girl:
        arcs=[
            [(-24,-170,125,4),(-53,-218,146,10),(-121,-213,98,9),
             (-146,-196,18,6),(-133,-182,-32,2),(-103,-179,-53,.18)],
            [(-28,-166,109,4),(-3,-227,145,8),(64,-229,129,8),
             (120,-201,79,6),(179,-142,75,3),(212,-118,103,.2)],
            [(18,-166,118,4),(44,-208,103,5),(71,-212,76,3),
             (96,-193,53,1),(130,-160,53,.15)],
            [(166,-101,87,4),(180,-144,43,7),(151,-154,-36,4),
             (177,-136,-109,2),(178,-171,-146,1),(152,-182,-157,.17)]
        ]
    else:
        arcs=[
            [(68,-157,151,11),(19,-228,125,18),(-57,-249,89,15),
             (-126,-222,85,11),(-177,-184,106,4),(-203,-167,140,.21)],
            [(54,-148,124,9),(59,-224,93,13),(33,-241,58,8),
             (2,-243,35,5),(-37,-216,39,.18)],
            [(81,-164,154,11),(106,-198,114,13),(92,-211,63,9),
             (64,-205,35,4),(45,-194,31,.21)],
            [(-24,-170,116,7),(-90,-228,102,12),(-142,-198,76,8),
             (-184,-168,42,5),(-225,-141,52,2),(-248,-129,74,.18)],
            [(93,-83,175,4),(138,-145,193,9),(190,-124,168,7),
             (227,-108,175,3),(246,-86,205,.17)]
        ]
    for i,arc in enumerate(arcs):
        h.lock(arc,.51,9,5,1.16,3,normal=(0,-1,.18))
        h.halo(arc,8+i%3*2,5)
        h.feather(arc,3,10)


def coiffe(b,finish,girl):
    h=Hair(b,girl)
    if girl:
        princess(h)
        edge_locks(h)
        air_layers(h)
        parting(h)
        h.bind(finish,'Aurora • gathered locks','Head')
        ponytail(h)
        h.bind(finish,'Ponytail • drifting silk','Ponytail')
    else:
        prince(h)
        edge_locks(h)
        air_layers(h)
        parting(h)
        # A tapered sideburn sits in front of the ear. Its root is hidden
        # behind the temple wave, leaving a narrow wedge on the cheek.
        for s in (-1,1):
            strand=[(s*137,-109,69,11),(s*166,-117,31,16),(s*168,-108,-12,17),
                    (s*159,-111,-45,10),(s*145,-103,-65,.4)]
            h.lock(strand,.49,9,4,1.04,2,normal=(s*.8,-1,.2))
            h.wisps(strand,2,5)
        h.bind(finish,'Zephyr • swept layers','Head')


def princess(h):
    h.base((0,64,38),(202,164,191))
    h.base((0,94,-26),(157,109,140))
    h.base((0,-69,153),(91,94,58))
    # Short tapered baby hairs cover the roots at the part. Stagger the
    # start of each arc so both curtains meet without a flat black patch.
    for s in (-1,1):
        for i in range(3):
            guide=[(-s*(8-3*i),-150,113+12*i,6),
                   (s*(6+2*i),-176,126+12*i,14),
                   (s*(33+4*i),-189,138+12*i,16),
                   (s*(72+3*i),-190,119+15*i,13),
                   (s*(103+6*i),-178,93+18*i,6),
                   (s*(126+12*i),-155,92+18*i,.21)]
            h.lock(guide,.47,9,4,1.08,2,normal=(0,-1,.3))
    # Hair swept up from the nape. The quiff is divided by a subtle widow's
    # peak. Layers overlap at the roots where the ponytail gathers.
    for j in range(11):
        a=(j-5)*.234
        x=166*sin(a)
        y=52+156*cos(a)
        z=-156+53*abs(a)
        h.lock([(x*.66,y*.63,z,12),(x*.96,y*.9,z+43,39),
                (x,y,z+102,46),(x*.87+13,y+4,84,41),(x*.52+38,183,202,34),
                (66,148,231,8)],.5,13,4,.98,3)
    for s in (-1,1):
        def signed(guide):return [(s*x,y,z,r) for x,y,z,r in guide]
        for j in range(4):
            h.lock(signed([(4,32-j*22,188,19),(97,-17-j*22,205-j*12,46),
                    (168,-31-j*20,158-j*23,55),(199,-10-j*12,92-j*16,46),
                    (184,72,42-j*11,43),(133,166,94-j*12,39),
                    (54+s*48,172,198,15)]),.59,13,4,1.,3)
        # Two soft curtains, loosely threaded with delicate face-framing locks.
        lift=18 if s>0 else -2
        curtain=[
            [(1,-94,159,12),(41,-151,151,32),(93,-163,112+lift,39),
             (151,-127,48+lift,35),(192,-113,20+lift,19),(215,-69,50+lift,.31)],
            [(1,-61,192,21),(50,-132,181,45),(93,-162,132+lift,42),
             (143,-158,86+lift,38),(177,-121,58+lift,29),(219,-62,79+lift,.28)],
            [(3,-105,178,8),(31,-169,176,17),(76,-190,149+lift,15),
             (136,-183,96+lift,13),(182,-129,79+lift,8),(194,-101,90+lift,.27)],
            [(0,-57,203,13),(65,-117,191,29),(124,-137,136+lift,26),
             (163,-97,91+lift,29),(203,-21,95+lift,.3)]
        ]
        for j,guide in enumerate(curtain):
            strand=signed(guide)
            h.lock(strand,.56,16,5,1.11,5,normal=(0,-1,.26))
            if j==1:h.wisps(strand,3,8)
        # Subtle asymmetry at the cheek. The lower curl is well clear of
        # the smile even with the head turned and cheeks lifted.
        h.lock(signed([(148,-101,112,19),(184,-103,63,22),
                (182,-105,14,16),(166,-104,-33,8),(177,-106,-65,.33)]),.58,12,4,1.,2)
        tendril=signed([(139,-123,115,9),(172,-139,28,12),(162,-136,-38,10),
                 (184,-116,-107,8),(194,-134,-161-9*s,5),(164,-158,-206-15*s,.22)])
        h.lock(tendril,.59,10,5,1.17,3)
        h.wisps(tendril,2,10)
        loose=signed([(124,-114,118,8),(196,-121,62,9),(213,-86,-4,6),
                     (208,-107,-77,3),(227,-123,-132,.22)])
        h.lock(loose,.66,9,5,1.16,1)
        h.wisps(loose,2,6)
        # The two halves of the part overlap, avoiding a visible centre seam.
        for guide in [
            [(-18,-144,163,5),(9,-183,181,12),(59,-205,165+lift,14),(111,-183,121+lift,11),
             (146,-158,91+lift,6),(175,-133,94+lift,.19)],
            [(-4,-128,142,5),(23,-181,154,12),(72,-202,125+lift,10),(96,-195,87+lift,4),(119,-168,76+lift,.2)],
            [(11,-122,158,3),(69,-180,174+lift,8),(139,-155,132+lift,12),(199,-97,109+lift,4),(218,-44,130,.2)]
        ]:
            strand=signed(guide)
            h.lock(strand,.49,9,5,1.19,2,normal=(0,-1,.26))
            h.feather(strand,2,10)


def ponytail(h):
    # Four independent families of curls cinch at the root. Stagger the
    # return points; the old parallel U-turns read as a row of rigid tubes.
    for j in range(13):
        angle=TAU*j/13
        y=sin(angle)
        z=cos(angle)
        lag=sin(j*2.24)
        reach=cos(j*3.71)
        base=[
            (53,141,201,25),
            (125+32*z,186+50*y,282+43*z,49),
            (228+36*z,222+63*y,255+56*z,56),
            (315+33*z,261+84*y,95+67*z+25*lag,50),
            (395+29*lag,302+92*y,-26+76*z+39*lag,43),
            (508+34*lag,334+98*y,-105+94*z+46*lag,35)]
        tail=[
            [(639,-82,28),(756,-42,16),(835,-45,8),(905,-89,2),(921,-153,.27)],
            [(643,-99,30),(760,-142,23),(817,-226,15),(786,-342,7),(678,-358,.2)],
            [(628,-151,25),(759,-147,17),(832,-84,10),(826,-11,4),(776,36,.24)],
            [(607,-186,24),(692,-211,14),(756,-276,8),(752,-367,4),(691,-413,.3)]
        ][j%4]
        for i,(x,hgt,w) in enumerate(tail):
            t=(i+1)/len(tail)
            base.append((x+42*lag+47*t*reach,356+101*y+t*(91+62*lag),
                         hgt+99*z+47*lag+67*t*reach,w))
        h.lock(base,.49,13,5,1.+.11*z,3,normal=(0,-1,.32),turn=.45)
        h.feather(base,3,45)
        if j%2==0:h.wisps(base,3,43)
    # A few intentional silhouette curves stand away from the denser mass.
    for strand in [
        [(56,148,190,8),(139,177,339,17),(262,211,315,15),(379,234,123,15),
         (481,237,44,11),(641,244,59,7),(794,294,124,4),(915,401,101,.19)],
        [(62,156,210,9),(163,171,286,16),(267,158,177,24),(333,124,86,18),
         (438,131,-9,17),(584,213,-7,14),(697,295,21,11),(793,349,37,6),(857,404,5,.18)],
        [(49,154,217,11),(167,288,267,21),(261,350,136,14),(313,384,-53,20),
         (506,419,-272,17),(674,445,-286,9),(780,435,-314,5),(836,423,-374,.2)],
        [(63,155,218,9),(216,233,299,23),(317,258,155,26),(403,294,-36,19),
         (606,333,-135,16),(763,332,-133,14),(814,387,-171,10),
         (827,419,-298,9),(769,445,-409,6),(677,483,-425,3),(627,452,-389,.21)],
        [(51,131,227,5),(170,193,369,9),(278,209,332,8),(355,235,218,6),(389,278,112,3),
         (413,327,73,.21)]
    ]:
        h.lock(strand,.55,10,5,1.14,2)
        h.wisps(strand,2,11)
        h.feather(strand,3,26)
        h.halo(strand,28,6)


def cabochon(b,p,r,gem):
    """Shallow translucent-looking inset with a raised double bezel."""
    with b.at(p):
        b.ball((0,0,0),(1.37*r,.47*r,1.35*r),'gold',18,7)
        b.ring((0,-.42*r,0),1.08*r,.125*r,'lightgold',True,20,5)
        b.ball((0,-r*.46,0),(r,.64*r,r),gem,18,9)
        b.ball((-.35*r,-1.032*r,.34*r),(.098*r,.057*r,.161*r),'white',7,4)
        b.ball((.51*r,-.894*r,.43*r),.072*r,'white',6,4)


def filigree(b,points,radii,color='gold',detail=3):
    b.curve(points,radii,color,6,detail)


def guan(b):
    # The small topknot is enclosed by an openwork guan. Bent gilt fins
    # curl over the hair, and a transverse hairpin supports the crown.
    with b.at((-.05,.005,.024),(.092,-.108,-.071)):
        b.ball((0,.005,.246),(.102,.094,.098),'14121F',20)
        for i in range(7):
            a=(i-3)*.0275
            k=1-.39*(a/.085)**2
            crest=[(a,-.066*k,.254),(a,-.069*k,.284),(a,-.025*k,.27+.082*k),
                   (a,.032*k,.282+.074*k),(a,.085*k,.242+.062*k),(a,.092*k,.259)]
            filigree(b,crest,[.011,.014,.014,.013,.012,.009],
                     '2B1E28' if i%2 else '231720')
        for z,r,c in [(.218,.107,'gold'),(.239,.11,'navy'),(.262,.108,'gold')]:
            b.lathe((0,0,z),[(-.015,r-.008),(-.011,r),(.009,r),(.013,r-.004)],c,32)
        for i in range(8):
            a=TAU*(i+.5)/8
            with b.at((.111*sin(a),-.111*cos(a),.244),rot=(0,0,a)):
                filigree(b,[(-.042,.007,-.011),(-.023,-.001,.003),(-.009,-.006,.023),
                    (.012,-.006,.022),(.021,-.004,.008),(.012,-.007,-.002),
                    (.003,-.008,.004)],[.003,.004,.005,.005,.004,.003,.0016])
                b.ball((.026,-.002,-.009),.005,'lightgold',8,4)
        for s in (-1,1):
            path=[(.053*s,-.068,.257),(.047*s,-.059,.309),(.042*s,-.014,.353),
                  (.052*s,.046,.359),(.067*s,.077,.324),(.081*s,.063,.302)]
            filigree(b,path,[.006,.008,.009,.009,.008,.0024])
            filigree(b,[(s*.057,-.085,.274),(s*.082,-.084,.307),(s*.091,-.06,.314),(s*.099,-.059,.29),
                         (s*.09,-.063,.279),(s*.08,-.075,.286)],.004)
            filigree(b,[(.077*s,0,.25),(.124*s,0,.257),(.144*s,.005,.293),(.162*s,.007,.306)],
                     [.012,.008,.014,.004])
            filigree(b,[(.129*s,-.006,.264),(.139*s,-.011,.283),(.149*s,-.009,.297)],
                     [.002,.008,.001],'teal')
        filigree(b,[(0,-.089,.282),(0,-.069,.334),(0,-.035,.365),
                    (0,.021,.379),(0,.071,.355),(0,.105,.309),(0,.115,.274)],
                 [.021,.021,.02,.021,.019,.015,.013])
        filigree(b,[(0,-.089,.307),(0,-.06,.368),(0,.001,.392),(0,.062,.369),(0,.097,.338)],
                 [.005,.007,.007,.004,.002],'lightgold')
        cabochon(b,(0,-.104,.296),.032,'jade')
        with b.at((0,.117,.276),rot=(0,0,pi)):
            cabochon(b,(0,0,0),.019,'jade')


def phoenix(b):
    # Open wings built from overlapping swept feathers. Each has a raised
    # midrib, turquoise inlay and a separate tip against the sky.
    with b.at((0,-.145,.209)):
        for s in (-1,1):
            for j in range(6):
                x=.149+.007*j
                feather=[(s*.014,0,-.002),(s*.059,.001,.008+j*.004),
                         (s*.095,.009,.011+j*.009),(s*x,.023,.008+j*.013),
                         (s*(x+.044-.007*j),.037,.017+j*.022)]
                filigree(b,feather,[.006,.009,.011,.006,.0004])
                filigree(b,[(x,y-.009,z+.002) for x,y,z in feather],
                         [.001,.002,.0047,.0016,.0002],'teal' if j in (1,2,3) else 'lightgold')
            for j in range(2):
                filigree(b,[(s*.04,-.002,.008),(s*(.062+.008*j),-.014,.032),
                         (s*(.072+.009*j),-.004,.076),(s*(.055+.02*j),.008,.111+.018*j)],
                        [.009,.012,.007,.0003])
            for j in range(5):
                x=.069+.017*j
                filigree(b,[(x*s,-.008,.018+.006*j),((x-.007)*s,-.014,.011+.006*j),
                         ((x-.003)*s,-.012,-.002+.003*j),((x+.011)*s,-.009,-.007+.002*j)],
                         [.002,.004,.003,.0005])
        filigree(b,[(0,0,0),(.024,.006,.031),(.018,.008,.078),(-.013,.006,.084),
                 (-.04,.004,.071),(-.061,.008,.072)],[.029,.015,.009,.014,.007,.0002],detail=5)
        b.ball((-.02,.002,.082),(.019,.014,.017),'gold',12)
        b.ball((-.024,-.012,.085),.0039,'eyes',8,4)
        filigree(b,[(-.03,-.005,.081),(-.045,-.006,.076),(-.052,-.003,.065)],
                 [.007,.005,.001],'brass')
        for j in range(3):
            filigree(b,[(-.016,0,.088),(-.027+.011*j,.002,.106),
                        (-.048+.016*j,.004,.108+.012*j),(-.051+.018*j,.01,.119+.013*j)],
                     [.003,.003,.002,.0007])
        with b.at((0,-.007,.014),rot=(0,.34,0)):
            cabochon(b,(0,0,0),.025,'C3233B')
    # Gilt hairpins, small branching leaves and red begonia blossoms sit
    # directly above the animated pearl and silk pendants at the temples.
    for s in (-1,1):
        filigree(b,[(s*.01,-.15,.207),(s*.116,-.103,.194),(s*.188,-.09,.151),
                    (s*.226,-.064,.144),(s*.263,-.033,.133)],.006)
        with b.at((s*.192,-.118,.156),rot=(0,.18*s,.38*s)):
            for j in range(5):
                with b.at(rot=(0,j*TAU/5,0)):
                    b.ball((0,.002,.016),(.012,.009,.018),'CC2B45',8,5)
                    filigree(b,[(0,-.007,0),(-.002,-.009,.016),(0,-.009,.026)],
                             [.002,.0018,.0005],'pink',2)
            b.ball((0,-.008,0),.009,'lightgold',10)
            filigree(b,[(.02*s,0,.003),(.039*s,.001,.018),(.076*s,.011,.014),
                        (.079*s,.012,.034),(.062*s,.009,.038),(.054*s,.01,.029)],.0028)
            for j in range(3):
                filigree(b,[(.046*s,0,.002),((.071+.007*j)*s,.001,-.021+.014*j),
                            ((.094+.011*j)*s,.003,-.017+.023*j)],[.001,.008,.0004])
            b.ball((.063*s,.004,.034),.006,'rose',7)
            for j in range(2):
                x=(.066+.03*j)*s
                filigree(b,[(x,.002,.002),(x+.008*s,.014,-.034),
                    (x+.01*s,.012,-.061-.024*j)],.0017)
                b.ball((x+.01*s,.011,-.066-.024*j),(.006,.006,.011),
                       'rose' if j else 'jade',8,5)


def crown(b,finish,girl,z0):
    with b.at((0,0,z0),scale=.82 if girl else .907):
        if girl:phoenix(b)
        else:guan(b)
    finish('凤冠 • Phoenix' if girl else '龙冠 • Coiled jade','Head')
