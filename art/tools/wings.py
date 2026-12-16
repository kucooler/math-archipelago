"""Solar falcon and moon moth. Opaque, double-faced crystal with vertex-painted dispersion."""
from atelier import *

CRYSTAL = 'Prism • cut crystal'


def bind_crystal(obj):
    """Both wings share a single painted mesh. Split its skin weights at the midline."""
    if not obj.name.startswith(CRYSTAL):
        return False
    for s, suffix in [(1,'.L'),(-1,'.R')]:
        indices=[v.index for v in obj.data.vertices if s*v.co.x>0]
        obj.vertex_groups.new(name='Wing'+suffix).add(indices,1,'REPLACE')
    return True


def wing_pose(label,p,girl):
    # Lead the wrist by a few frames. Pulses align with the body but the tips
    # stay buoyant through the downstroke and fan out at the top of a leap.
    stride=label in ('Walk','Run')
    fast=label=='Run'
    rate=2 if stride else 3 if label=='Dance' else 1
    amp=.069 if fast else .04 if stride else .121 if label=='Dance' else .064
    beat=sin(rate*p-.64)
    cast=sin(p*.5)**2 if label in ('Cast','Cheer','Jump') else 0
    lift=.12*cast+amp*beat-.087*fast
    sweep=.193*fast+.073*stride+.084*(1-beat)+.04*cast*cos(3*p)
    # Girl's wings remain swept back under the ponytail in expressive moves.
    if girl:
        sweep+=.1+.06*cast
    twists=.053*sin(rate*p-.3)-.125*fast
    if label=='Bow':
        lift-=.15*sin(.5*p)**2
    angles={}
    for s, end in [(1,'.L'),(-1,'.R')]:
        angles['Wing'+end]=(twists,-s*lift,s*sweep)
        angles['Tip'+end]=(0,s*.13*sin(rate*p-1.22),s*.091*beat)
    return angles


def wings(b,finish,girl,hip,shoulder,bones):
    z0=shoulder-.167
    anchor=.283
    key='Aurora'
    palette[key]='FFFFFF'
    shader=mat(key)
    bs=shader.node_tree.nodes.get('Principled BSDF')
    tint=shader.node_tree.nodes.new('ShaderNodeVertexColor')
    tint.layer_name='Dye'
    tint.location=(-406,110)
    for v in ('Base Color','Emission Color'):
        shader.node_tree.links.new(tint.outputs['Color'],bs.inputs[v])
    bs.inputs['Emission Strength'].default_value=.048
    bs.inputs['Roughness'].default_value=.25
    colors=[]
    verts=[]
    faces=[]
    # The gems and frame use the same golds, crystal and enamel as the uniform.
    rim='gold'
    edge='lightgold'
    gem='FFA7E2' if girl else 'aqua'
    ink='3D1B70' if girl else '173683'
    glow='FFDFEE' if girl else 'foam'
    if girl:
        ramps=[
            ['382164','5B11C2','AC39E9','FF64C5','FFECF5'],
            ['30236F','525EEF','6752EF','3AB7FA','DEFCFF'],
            ['46107B','B12494','DB30B8','F779E6','FFF7D4']]
    else:
        ramps=[
            ['1F2385','1355D4','1F7AE8','2AD1FF','E0FEFF'],
            ['192059','146AB2','0084C9','13FAD8','D7FEFF'],
            ['1B188B','344EC4','5159EF','76C6FF','FCFBFF']]
    ramps=[[V(linear(col)) for col in row] for row in ramps]
    # An elevated harness anchors each pinion above the cape / satchel.
    size=.074 if girl else .062
    for s in [-1,1]:
        b.curve([(0,.206,z0),(s*.056,.26,z0+.009),(s*.104,.303,z0),(s*.145,.34,z0+.01)],
                [.037,.034,.028,.016],ink,10,3)
        b.curve([(0,.24,z0+.017),(s*.066,.282,z0+.033),(s*.12,.328,z0+.016)],
                [.01,.009,.007],rim,7,3)
    b.ball((0,.268,z0),(size,.038,size),ink,16,7)
    b.ring((0,.294,z0),size*.89,.008,rim,True,20,6)
    b.star((0,.306,z0),size*1.29,edge,phase=pi/4)
    b.star((0,.313,z0),size*1.41,rim)
    b.ball((0,.326,z0),(.029,.017,.029),gem,10,5)
    finish('Celestial hinge','Spine')
    for s,suffix in [(1,'.L'),(-1,'.R')]:
        def xyz(p,depth=0):
            x,z=p
            # The shoulder's fillet curves away from elbows, bag and hair.
            y=anchor+.137*(x-.09)+.142*min(1,max(0,(x-.09)/.19))+.099*max(0,z)
            return V((s*x,y+depth,z0+z))
        pivot=xyz((.106,0))
        bones['Wing'+suffix]=(pivot,xyz((.53,.17)),'Spine')
        def curve(path,r,c,depth=0,n=6,k=3):
            b.curve([xyz(p,depth) for p in path],r,c,n,k)
        def spark(p,r,depth=0):
            b.star(xyz(p,depth),r,edge)
            b.star(xyz(p,depth),.55*r,glow,phase=pi/4)
        def scale(a,l,m,t,h,k,ramp,d=0,outline=1,streak=True,mark=False):
            # Two independent cubic edge profiles form a fluted feather. Each
            # glints on both faces even when seen obliquely through a full flap.
            a,l,m,t,h,k=map(V,(a,l,m,t,h,k))
            N=14
            low=[];high=[];spine=[]
            spectrum=ramps[ramp]
            start=len(verts)
            sections=[(-1,0,.72),(-.82,.53,.45),(-.18,.95,.97),(0,1,1.24),(.31,.88,.65),(.87,.35,1.1),(1,0,.65)]
            ring=sections+[(v,-w,f) for v,w,f in sections[-2:0:-1]]
            count=len(ring)
            for j in range(N+1):
                u=.003+.994*j/N
                def bez(p,q):
                    return (1-u)**3*a+3*(1-u)**2*u*p+3*u*u*(1-u)*q+u**3*t
                bottom=bez(l,m)
                top=bez(h,k)
                thick=min(.019,(bottom-top).length*.184)
                low.append(xyz(bottom,d));high.append(xyz(top,d))
                spine.append(xyz((bottom+top)*.5,d))
                for i,(v,w,factor) in enumerate(ring):
                    q=bottom.lerp(top,(v+1)*.5)
                    verts.append(xyz(q,d+w*thick))
                    f=max(0,min(3.999,4*u**1.2+.23*v+.04*sin(u*TAU)))
                    col=spectrum[int(f)].lerp(spectrum[int(f)+1],f%1)*factor
                    col.w=1
                    colors.append(col)
                    if j:
                        g=start+(j-1)*count
                        r=(i+1)%count
                        face=(g+i,g+r,g+r+count,g+i+count)
                        faces.append(face if s==1 else face[::-1])
            last=start+N*count
            for base,side in ((start,-s),(last,s)):
                faces.append(tuple(range(base,base+count))[::side])
            if outline:
                b.tube(high,[.003+.004*sin(pi*j/N)**.5 for j in range(N+1)],rim,5)
            if outline>=2:
                b.tube(low,.0043,edge,5)
            for face in (-1,1):
                if streak:
                    path=[p+V((0,face*min(.019,(low[i]-high[i]).length*.18),0))
                          for i,p in enumerate(spine) if 1<=i<=12]
                    b.tube(path,[.0009+.0027*sin(pi*i/11) for i in range(12)],glow,4)
                if mark:
                    b.star(spine[10]+V((0,.022*face,0)),.032,edge)
                    b.star(spine[8]+V((0,.022*face,0)),.012,glow)
        # A pitched shaft, inset gold edge and jewel-studded guard.
        stem=[(.105,0),(.222,-.013),(.36,.028),(.47,.113)]
        curve(stem,[.021,.051,.063,.044],ink,0,10)
        for face in [-1,1]:
            curve(stem,[.006,.019,.014,.006],rim,face*.049,6)
            spark((.261,.012),.026,face*.057)
        curve([(.113,.001),(.221,.03),(.336,.079),(.445,.169)],
              [.014,.019,.016,.007],rim,.0,7)
        if girl:
            # Swallowtail silhouette: aurora forewing, lavender scallops and
            # long rose pendants. The crescent sits over the wing's eye spot.
            scale((.246,.019),(.56,.078),(.844,.112),(.936,.563),(.487,.169),(.537,.594),0,.0,2,False,True)
            scale((.307,.046),(.493,.053),(.817,-.065),(.922,.259),(.546,.121),(.81,.153),1,.007,2,False,True)
            scale((.298,.042),(.461,-.091),(.742,-.211),(.786,.033),(.467,.044),(.66,.095),2,.013,2)
            scale((.25,.01),(.218,-.185),(.574,-.305),(.666,-.159),(.521,.054),(.651,-.022),0,-.009,2,False,True)
            scale((.224,-.016),(.204,-.241),(.463,-.27),(.424,-.498),(.412,-.021),(.598,-.313),1,.015,1)
            scale((.243,.014),(.409,.021),(.643,.396),(.473,.449),(.278,.079),(.46,.251),1,-.025,1)
            curve([(.439,-.449),(.388,-.306),(.312,-.237),(.293,-.116)],
                  [.001,.006,.005,.002],rim,.006)
            spark((.423,-.483),.034,.016)
            center=(.481,.103)
            tip=(.92,.544)
            # Shape the branching veins with two-part gold and silver filaments.
            for face in [-1,1]:
                d=face*.027
                curve([(.405,.1),(.589,.255),(.76,.357),(.921,.535)],
                      [.009,.006,.004,.001],edge,d)
                curve([(.589,.255),(.613,.318),(.646,.41)],
                      [.004,.003,.001],rim,d)
                curve([(.589,.255),(.697,.26),(.795,.289)],[.004,.003,.001],rim,d)
                curve([(.481,.103),(.66,.094),(.789,.134),(.858,.184)],
                      [.009,.005,.003,.001],rim,d+.008)
                curve([(.295,.029),(.351,.136),(.438,.244),(.531,.313)],
                      [.009,.007,.005,.001],edge,d-.012)
                spark((.616,.261),.027,d+.006)
                spark((.757,.363),.029,d)
        else:
            # The five long primaries rake backwards like a diving falcon.
            scale((.302,.045),(.672,.087),(.76,.375),(.786,.644),(.455,.236),(.66,.31),0,-.012,2,True,True)
            scale((.266,.016),(.666,.033),(.835,.158),(.972,.388),(.446,.185),(.686,.282),1,.015,2,True,True)
            scale((.23,.002),(.547,-.114),(.781,-.007),(.945,.147),(.414,.114),(.707,.147),0,-.014,2)
            scale((.217,.014),(.498,-.206),(.702,-.145),(.797,-.056),(.432,.007),(.657,-.001),2,.018,2)
            scale((.212,-.003),(.298,-.168),(.442,-.226),(.582,-.215),(.436,-.016),(.521,-.11),1,-.012,1)
            scale((.254,.008),(.441,.088),(.557,.22),(.523,.388),(.314,.155),(.414,.258),2,.017,1)
            center=(.477,.113)
            tip=(.774,.617)
            curve([(.113,.0),(.273,.051),(.423,.163),(.582,.324),(.689,.404)],
                  [.004,.026,.036,.015,.001],rim,.0,7,4)
            for face in [-1,1]:
                curve([(.182,-.034),(.342,-.087),(.565,-.042),(.71,.053)],
                      [.002,.017,.013,.001],rim,.05*face)
                curve([(.186,-.034),(.355,-.066),(.51,-.031),(.705,.047)],
                      [.002,.009,.004,.001],edge,.05*face)
                spark((.556,-.017),.027,face*.055)
                spark((.578,.276),.025,face*.04)
        # Two-sided raised bezels keep the emblem crisp from front and back.
        c=xyz(center)
        b.ball(c,(.115,.058,.115),ink,24,9)
        for face in [-1,1]:
            p=c+V((0,.038*face,0))
            b.ring(p,.103,.011,rim,True,28,7)
            b.ring(p+V((0,.01*face,0)),.086,.004,edge,True,24,5)
            p.y+=.023*face
            if girl:
                angles=[.38*pi+.135*pi*i for i in range(11)]
                arc=[p+V((s*.063*cos(u),0,.063*sin(u))) for u in angles]
                b.tube(arc,[.001+.017*sin(pi*i/10)**1.7 for i in range(11)],edge,7)
                b.star(p+V((.018*s,.002*face,.018)),.057,'white')
                b.star(p+V((.017*s,.01*face,.016)),.038,'gold',phase=pi/4)
                b.ball(p+V((.017*s,.012*face,.016)),.016,gem,9,4)
            else:
                b.star(p,.127,rim)
                b.star(p+V((0,.003*face,0)),.085,edge,phase=pi/4)
                b.ring(p+V((0,.011*face,0)),.046,.007,rim,True,16,6)
                b.ball(p+V((0,.014*face,0)),(.038,.028,.038),gem,12,6)
            for j in range(4):
                a=TAU*(j+.5)/4
                b.ball(p+V((.104*cos(a),-.016*face,.104*sin(a))),.011,gem,7,4)
        finish(('Moon moth' if girl else 'Sun falcon')+' • inlay'+suffix,'Wing'+suffix)
        p=xyz(tip)
        bones['Tip'+suffix]=(p,p+V((.003*s,.008,.081)),'Wing'+suffix)
        b.star(p,.055,edge)
        b.star(p,.042,glow,phase=pi/4)
        b.ball(p,.019,glow,9,4)
        finish('Guiding light'+suffix,'Tip'+suffix)
    b.add(verts,faces,key,True)
    mesh=finish(CRYSTAL,'Wing.L').data
    dye=mesh.color_attributes.new(name='Dye',type='BYTE_COLOR',domain='POINT')
    mesh.color_attributes.active_color=dye
    for value,color in zip(dye.data,colors):
        value.color=color
