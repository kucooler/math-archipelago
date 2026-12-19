"""Painted facial lofts, moving eyelids, cornea, brows, lips and oral cavity."""
from portrait import dyed,interpolate
from atelier import *
from math import exp, floor
from mathutils.bvhtree import BVHTree
import random

def scatter_field(obj):
    """Bake mean internal light path and signed bend at each skin vertex.
    Store two scalars per loop rather than shipping a translucent shadow map.
    Negative bend marks cavities. UV V is inverted on glTF export.
    """
    mesh=obj.data
    tree=BVHTree.FromPolygons([v.co for v in mesh.vertices],[f.vertices[:] for f in mesh.polygons])
    ring=[[] for v in mesh.vertices]
    for e in mesh.edges:
        a,b=e.vertices
        ring[a].append(b);ring[b].append(a)
    field=[]
    for v in mesh.vertices:
        n=v.normal
        u=n.orthogonal().normalized()
        w=n.cross(u)
        paths=[]
        for ray in (-n,-n+.49*u,-n-.49*u,-n+.49*w,-n-.49*w):
            _,_,_,d=tree.ray_cast(v.co-n*.00012,ray.normalized(),.285)
            paths.append(.285 if d is None else d)
        d=sorted(paths)[2]
        bend=sum((v.co-mesh.vertices[j].co).normalized().dot(n) for j in ring[v.index])
        field.append((min(1.,d/.285),min(1.,max(0.,.5+3*bend/max(1,len(ring[v.index]))))))
    uv=mesh.uv_layers.new(name='Thickness and curvature')
    uv.data.foreach_set('uv',[x for loop in mesh.loops for x in field[loop.vertex_index]])

def fringe_shade(bound,z0):
    """Bake soft contact from the locks around the part and the ears.
    A broad cone avoids a hard shadow as the tips move.
    """
    hair=next(o.data for o in bound if o.name.startswith(('Zephyr','Aurora')))
    tree=BVHTree.FromPolygons([v.co for v in hair.vertices],[p.vertices[:] for p in hair.polygons])
    samples=[]
    for i in range(48):
        r=sqrt((i+.5)/48)
        samples.append(V((r*cos(i*2.4),r*sin(i*2.4)-.38,sqrt(1-r*r)+.11)).normalized())
    for obj in bound:
        if not obj.name.endswith('sculpted face') and not obj.name.startswith('Ears'):continue
        dye=obj.data.color_attributes['Dye'].data
        for vert in obj.data.vertices:
            pos=vert.co
            if pos.z<z0-.089 or pos.y>.08:continue
            occlusion=0.
            for ray in samples:
                dist=tree.ray_cast(pos,ray,.097)[3]
                if dist is not None:occlusion+=1-(dist/.097)**1.45
            amount=occlusion/len(samples)
            color=dye[vert.index]
            r,g,b,a=color.color
            color.color=(r*(1-.68*amount),g*(1-.83*amount),b*(1-.76*amount),a)

def complexion(b,finish,name,girl):
    # A rounded lower jaw sweeps into a shorter, projecting chin. The two
    # profiles share the hairline, but preserve different zygomatic and jaw widths.
    profile=[(-.213,.012,.019,-.086),(-.21,.041,.051,-.071),(-.199,.078,.086,-.052),
        (-.179,.117,.132,-.021),(-.149,.15,.154,-.006),(-.116,.174,.165,-.003),
        (-.083,.190,.174,-.002),(-.047,.195,.183,.001),(-.011,.196,.189,.003),
        (.033,.2,.192,.004),(.076,.192,.191,.005),(.112,.181,.179,.006),
        (.151,.154,.153,.007),(.19,.114,.117,.011),(.216,.06,.063,.02),(.224,.006,.007,.021)]
    profile=[V((z*(1.067 if girl and z<0 else 1),w*(1-(.086 if girl else .072)*exp(-((z+.157)/.054)**2)),d,c)) for z,w,d,c in profile]
    def cross(z):
        j=next((i for i,v in enumerate(profile) if v[0]>z),len(profile)-1)
        return interpolate(profile,max(0,j-1)+(z-profile[j-1][0])/(profile[j][0]-profile[j-1][0]))
    def g(x,z,a,b,w,h):
        return exp(-((abs(x)-a)/w)**2-((z-b)/h)**2)
    def model(x,z):
        tip=-.074-.005*girl
        return (.013*g(x,z,.079,-.027,.052,.043)
            -.011*g(x,z,.083,.018,.072,.022)
            -(.011 if girl else .016)*g(x,z,.103,-.084,.058,.039)
            -.032*g(x,z,0,tip,.032,.021)-.014*g(x,z,0,tip+.026,.023,.046)
            -.008*g(x,z,.019,tip-.007,.009,.01)
            +.006*g(x,z,0,tip-.021,.014,.007)
            -.010*g(x,z,0,-.121,.05,.037)+.0038*g(x,z,.061,-.112,.017,.015)
            -.006*g(x,z,0,-.18,.049,.021))
    def skin(x,z):
        col=V(linear('skin'))
        def blend(color,weight):
            nonlocal col
            col=col.lerp(V(linear(color)),min(1.,weight))
        blend('BA6743',.32*g(x,z,.091,-.006,.065,.06)+.47*g(x,z,0,.122,.199,.061))
        blend('FFE4BC',.23*g(x,z,0,-.06,.082,.137)+.18*g(x,z,.104,-.072,.065,.025))
        blend('F46D71' if girl else 'F06037',(.68 if girl else .728)*g(x,z,.106,-.074,.061,.032)
              +(.31 if girl else .63)*g(x,z,0,-.067,.061,.023))
        blend('F38F78',.26*g(x,z,.125,-.058,.046,.014))
        blend('B25746',.25*g(x,z,.008,-.09,.027,.007)+.118*g(x,z,.062,-.111,.02,.024))
        blend('FFF1D9',.26*g(x,z,.078,-.047,.041,.008))
        blend('955439',.3*g(x,z,.081,-.001,.057,.016)+.44*g(x,z,.017,-.087,.019,.007)
                +.193*g(x,z,.061,-.116,.022,.025)+.32*g(x,z,0,-.158,.043,.009))
        blend('DD614D',.46*g(x,z,0,-.13,.061,.026))
        blend('BB482E',.33*g(x,z,.061,-.111,.013,.011)+.22*g(x,z,0,-.158,.031,.009))
        blend('FFF4D6',.76*g(x,z,0,-.064,.011,.006))
        return col
    def surf(x,z):
        h,w,d,c=cross(z)
        return c-d*sqrt(max(0,1-(x/w)**2))+model(x,z)
    rings=[interpolate(profile,j/7) for j in range(7*(len(profile)-1)+1)]
    rows=[];colors=[]
    for z,w,d,c in rings:
        row=[]
        for j in range(-72,72):
            a=pi*(j/72)*(.49+.51*abs(j/72))
            x=w*sin(a)
            y=c-d*cos(a)
            if abs(a)<pi/2:y+=model(x,z)
            col=skin(x,z) if abs(a)<pi/2 else V(linear('skin'))
            row.append((x,y,z));colors.append(col)
        rows.append(row)
    b.grid(rows,'skin')
    # The skin, freckles and lip contour share a displacement field. Keep it
    # local to the lower face so the moving cheeks don't engulf the lashes.
    def muscle(x,z,key):
        jaw=g(x,z,0,-.193,.096,.042)
        cheek=g(x,z,.102,-.096,.048,.027)
        corner=g(x,z,.051,-.114,.016,.015)
        if key=='Smile':
            return (.0025*cheek*(1 if x>0 else -1),-.005*cheek+.003*corner,
                    .008*cheek-.013*jaw)
        # A unilateral smile draws up one cheek and pulls a dimple inward.
        # Reuse the mouth's left/right channels on both face meshes.
        if key in ('SmirkL','SmirkR'):
            sign=1 if key=='SmirkL' else -1
            if x*sign>0:
                dimple=g(x,z,.062,-.109,.011,.012)
                return (sign*.005*cheek,.006*dimple-.005*cheek,.011*cheek+.005*corner)
        if key=='Wonder':return (0,.004*jaw,-.014*jaw)
        if key=='Think':return (0,-.002*g(x,z,0,-.125,.054,.033),.002*jaw)
        return (0,0,0)
    def skin_keys(obj):
        scatter_field(obj)
        to_local=b.matrix.inverted()
        base=obj.shape_key_add(name='Basis')
        for key in ('Smile','Wonder','Think','SmirkR','SmirkL'):
            block=obj.shape_key_add(name=key,from_mix=False)
            for j,v in enumerate(base.data):
                x,y,z=to_local@v.co
                if z>-.055 or y>-.067:continue
                weight=min(1,(-y-.067)*30,(-z-.055)*80)
                block.data[j].co=b.matrix@(V((x,y,z))+V(muscle(x,z,key))*weight)
    skin_keys(dyed(b,finish,name+' • sculpted face','Apricot',colors))
    for s in (-1,1):
        with b.at((.193*s,-.025,-.065),(0,.25*s,.57*s)):
            # One continuous auricle, with a folded helix, a recessed
            # concha and a shallow ridge that fades into the lobe.
            section=[(.01,.024,'F18A62'),(.46,.022,'F69069'),(.79,.016,'FFAA7B'),
                     (.96,.007,'FFBB85'),(1.,-.005,'FFB282'),(.959,-.017,'FFBC8F'),
                     (.88,-.024,'FFB484'),(.77,-.024,'FC9866'),(.68,-.018,'E3754F'),
                     (.59,-.009,'DE6044'),(.48,-.009,'F08056'),(.37,-.012,'DA6842'),
                     (.26,-.006,'C05138'),(.11,.002,'B64031'),(.001,.003,'B64031')]
            rows=[]
            for radius,y,col in section:
                row=[]
                for j in range(36):
                    a=TAU*j/36
                    lobe=max(0,-sin(a))**4
                    x=.054*cos(a)*radius*(1.+.16*sin(a))-.01*s*(1-radius)
                    z=.061*sin(a)*radius+.005*(1-radius)
                    ridge=exp(-((radius-.43)/.11)**2)*max(0,cos(a)*s+.2)
                    row.append((x,y-.009*ridge-.007*lobe*(1-radius),z))
                rows.append(row)
            start=len(b.colors)
            b.grid(rows,'skin',cap=False)
            for k,(_,_,tone) in enumerate(section[1:]):
                offset=start+36*k
                b.colors[offset:offset+36]=[tone]*36
        rng=random.Random(630+s)
        # Natural freckle groups and resting nostril crescents.
        for i in range(2 if girl else 33):
            x=(rng.uniform(.066,.148) if i<20 else rng.uniform(.01,.072))*s
            z=rng.uniform(-.088,-.055)-.004*cos(48*x)
            rad=rng.uniform(.00115,.00324)
            b.ball((x,surf(x,z)-.00063,z),(rad,.0012,rad*.88),rng.choice(['C65939','BC643F','D97C56','C56343']),7,4)
        tip=-.083-.005*girl
        pts=[(.011*s,tip),(.015*s,tip+.002),(.019*s,tip+.001),(.022*s,tip-.0005)]
        b.curve([(x,surf(x,z)-.0008,z) for x,z in pts],[.00075,.0023,.0021,.00038],'8F3B23',6,3)
    skin_keys(dyed(b,finish,'Ears • freckles','Apricot'))

    # The iris mesh includes sliding eyelids. Carry the underlying face
    # normal in a UV channel so the shading agrees even mid-blink.
    lid_normals={}
    def animated(label,material,draw,keys):
        poses={}
        for key in keys:
            draw(key);poses[key]=b.v[:];b.clear()
        lid_normals.clear()
        paint=draw('Basis')
        obj=dyed(b,finish,label,material,paint or ())
        if lid_normals:
            uv=obj.data.uv_layers.new(name='Lid normals')
            for loop in obj.data.loops:
                uv.data[loop.index].uv=lid_normals.get(loop.vertex_index,(0,1))
        basis=obj.shape_key_add(name='Basis')
        for key,verts in poses.items():
            assert len(verts)==len(basis.data)
            block=obj.shape_key_add(name=key,from_mix=False)
            block.data.foreach_set('co',[component for p in verts for component in p])

    for s,end in [(-1,'R'),(1,'L')]:
        def eye(key):
            # Fixed domed cornea and iris. The lids slide over them so the
            # pupil stays round right up to the last frame of a blink.
            blink=key.startswith('Blink')
            paint=[]
            width=.045 if girl else .0445
            high=.034 if girl else .0355
            low=.022 if girl else .023
            def p(u,v,extra=0,cover=False):
                x=.079*s+u
                z=-.025+v+(.006 if girl else .0015)*s*u/width
                depth=.0028+.012*(1-(u/width)**2-(v/.037)**2)
                # Settle into the socket as the lids close. At full closure
                # their contour follows the cheek rather than a raised disc.
                if blink:depth=(-.0012 if cover else -.004)
                # A linear interpolation takes a chord through the cornea.
                # The corrective is strongest halfway through a blink.
                if key=='LidArc' and cover:
                    depth+=(.0026 if v>0 else .0068)*max(0,1-(u/width)**2)
                return x,surf(x,z)-depth-extra,z
            arc=[sin(j*pi/28) for j in range(-14,15)]
            def bounds(t):
                a=sqrt(max(0,1-t*t))
                return high*a*(1-.08*t*s),-low*a**1.36*(1+.04*t*s)
            rows=[]
            for i in range(13):
                row=[]
                for t in arc:
                    top,bot=bounds(t)
                    row.append(p(t*width,bot+(top-bot)*i/12))
                    shadow=.59*abs(t)**3+.98*(i/12)**2.18+.238*(1-i/12)**3
                    paint.append(V(linear('FFF2E8')).lerp(V(linear('A47A78')),min(.86,shadow)))
                rows.append(row)
            b.grid(rows,'white',closed=False,cap=False)
            u0=-.0038*s+{'LookRight':.009,'LookLeft':-.009}.get(key,0)
            v0=.0052+{'LookUp':.006,'LookDown':-.005}.get(key,0)
            r=(.0276 if girl else .028)-.002*(key=='Wonder')
            # Painted limbus, radial fibres, honey rim and reflected light.
            rings=[]
            n=40
            for k,base,light in [(1,'24151F','332033'),(.91,'341921','A45225'),
                          (.81,'512B1C','CD6D2C' if girl else 'DD7A19'),
                          (.69,'723419','FF963A' if girl else 'FFAE39'),
                          (.624,'260F18','802C0A'),(.597,'170D15','23101A'),
                          (.32,'1A1020','1E111C'),(.001,'180E19','180E19')]:
                ring=[]
                for j in range(n):
                    a=TAU*j/n
                    ring.append(p(u0+r*k*cos(a),v0+1.06*r*k*sin(a),.0013))
                    intensity=(.5-.5*sin(a))*(.84+.25*sin(13*a+1.45*k)+.12*cos(17*a))
                    paint.append(V(linear(base)).lerp(V(linear(light)),min(1,intensity)))
                rings.append(ring)
            b.grid(rings,'eyes',cap=False)
            def glint(du,dv,rx,ry,col):
                points=[p(u0+du+rx*cos(i*TAU/14),v0+dv+ry*sin(i*TAU/14),.0025) for i in range(14)]
                b.add([p(u0+du,v0+dv,.0025)]+points,[(0,j+1,(j+1)%14+1) for j in range(14)],col,True)
            glint(-.009,.010,.0049,.0043,'FFFFFF')
            glint(-.015,.003,.0019,.002,'FFE5C7')
            glint(.012,-.009,.0026,.0023,'FFECCC')
            def edge(t,upper):
                top,bot=bounds(t)
                if blink:return .006-.011*t*t+(-.001 if upper else .001)
                if key=='Squint'+end:return top*.68 if upper else bot*.38
                if key=='Wide'+end:return (top+.0021*(1-t*t)) if upper else bot-.001*(1-t*t)
                if key=='Sleepy'+end:return top*.28 if upper else bot*.83
                if key=='Smile':return top*.99 if upper else bot*.90+.0014*(1-t*t)
                if key=='Think':return top*(.87+.09*s) if upper else bot*.95
                return (top if upper else bot)*(.997 if key=='Wonder' else .978)
            for upper in [True,False]:
                rows=[]
                for i in range(9):
                    f=i/8 if upper else 1-i/8
                    row=[]
                    for t in arc:
                        z=edge(t,upper)
                        stop=(bounds(t)[0]+.015 if upper else bounds(t)[1]-.018)
                        v=z+(stop-z)*f
                        u=t*width*(1+.19*f)
                        arc_height=.0039-.004*abs(t)**12
                        x,y,z=p(u,v,arc_height,True)
                        blend=f**3
                        row.append((x,y+(surf(x,z)+.0005-y)*blend,z))
                    rows.append(row)
                offset=len(b.v)
                b.grid(rows,'skin',closed=False,cap=False)
                # Lock the lid tint to the skin, including the under-eye line.
                if key=='Basis':
                    paint.extend([None]*(offset-len(paint)))
                    for i,row in enumerate(rows):
                        rim=(1-i/8 if upper else i/8)**4
                        for x,y,z in row:
                            dx=surf(x+.0006,z)-surf(x-.0006,z)
                            dz=surf(x,z+.0006)-surf(x,z-.0006)
                            n=V((dx,dz,.0012)).normalized()
                            lid_normals[len(paint)]=(.5+.49*n.x,.5-.49*n.y)
                            tint=skin(x,z)
                            paint.append(tint.lerp(V(linear('9A492F' if upper else 'DE7857')),(.67 if upper else .52)*rim))
            lash=[p(t*width,edge(t,True),.005-.004*abs(t)**14,True) for t in arc]
            b.tube(lash,[.0008+(.0037 if girl else .0031)*sin(pi*(j+.1)/29)**.6*(.86+s*(j-14)/27) for j in range(29)],'eyes',8)
            fold=[p(t*width,edge(t,True)+.007*sqrt(1-t*t),.0034 if blink else .001,True) for t in arc[3:-3]]
            b.tube(fold,[.0009*sin(pi*(j+.1)/23)**.55 for j in range(23)],'C77B5D',6)
            if girl:
                for j in (21,24):
                    x,y,z=lash[j if s>0 else -1-j]
                    b.curve([(x,y,z),(x+.009*s,y+.001,z+.001),(x+.015*s,y+.003,z+.008)],
                            [.0034,.0025,.0002],'eyes',6,3)
            return paint
        animated('Eye.'+end,'Iris enamel',eye,['Blink'+end,'LidArc','Wonder','Think','Smile','LookRight','LookLeft','LookUp','LookDown','Squint'+end,'Wide'+end,'Sleepy'+end])
        def brow(key):
            pts=[]
            for j,(x,z) in enumerate([(.034,.030),(.051,.035),(.078,.041),(.105,.039),(.128,.029)]):
                z+=-.003-.001*girl+{'Wonder':.012+.005*(1-j/4),'Think':s*(.017-.006*j),
                              'Smile':.003-.003*j/4}.get(key,0)
                v=j/4
                z+={'InnerUp'+end:.014*(1-v)**2,'OuterUp'+end:.015*v*v,
                    'InnerDown'+end:-.012*(1-v)**2,'OuterDown'+end:-.013*v*v,
                    'BrowArch'+end:.012*sin(pi*v),'BrowFlat'+end:-.012*sin(pi*v)}.get(key,0)
                pts.append((s*x,surf(x,z)-.003,z))
            b.curve(pts,[.0029,.005 if girl else .0066,.0062 if girl else .0084,.0054,.0009],'3D201B',9,4)
            for i in (-2,-1,0,1,2):
                line=[]
                for j,(x,y,z) in enumerate(pts):
                    zz=z+i*(.00245 if girl else .0033)*sin(j*.7+.47)
                    line.append((x-i*.0015*s,surf(x,zz)-.0045,zz))
                b.curve(line,[.00022,.0011,.0014,.0008,.0001],'754126' if i%2 else '542A20',5,3)
        animated('Brow.'+end,'Expression',brow,['Wonder','Think','Smile']+[name+end for name in ('InnerUp','OuterUp','InnerDown','OuterDown','BrowArch','BrowFlat')])
    def mouth(key):
        happy=key in ('Smile','Grin','VowelA','VowelE');think=key=='Think';wow=key in ('Wonder','VowelO','VowelU')
        width,opening,curvature,shift={
            'Frown':(.039,.002,-.012,0),'SmirkL':(.050,.002,.015,.010),'SmirkR':(.050,.002,.015,-.010),
            'Press':(.036,.001,0,0),'Grin':(.062,.017,.012,.001),'Pout':(.022,.003,-.004,0),
            'VowelA':(.041,.019,.005,0),'VowelU':(.016,.009,.002,0),'VowelO':(.021,.015,.003,0),
            'VowelE':(.047,.008,.008,0),'VowelI':(.041,.004,.006,0),
            'SoftSmile':(.047,.003,.017,0),'Sigh':(.034,.009,-.004,0)
        }.get(key,(None,0,0,0))
        w={'Smile':.067,'Think':.024,'Wonder':.021}.get(key,.044)*(.882 if girl else .963)
        def lip(u,v,depth=0,dz=0):
            x=u*(width or w)+(.007 if think else 0)
            z=-.123+.010*u**2+.001*u
            if happy:z=-.124+.0187*u**2+.002*u
            if wow:z=-.127+.003*u*u
            if think:z=-.124-.004*u*u+.004*u
            if width:z=-.123+curvature*u*u+shift*u
            z+=v*max(0,1-u*u)**.76*(opening or (.025 if happy or wow else .0018))
            if girl:z-=.006
            dx,dy,lift=muscle(x,z,key)
            return x+dx,surf(x,z)-.0026-depth+dy-.0024*v*v*max(0,1-u*u),z+lift+dz
        arc=[sin(j*pi/32) for j in range(-16,17)]
        def ribbon(interval,depth,shades):
            rows=[[lip(t,v,d) for t in arc] for v,d in zip(interval,depth)]
            b.grid(rows,shades[0],closed=False,cap=False)
            start=len(b.colors)-len(shades)*32
            for j,c in enumerate(shades):b.colors[start+32*j:start+32*(j+1)]=[c]*32
        ribbon([-1,-.7,-.4,0,.4,.7,1],[0]*7,['9F4440','7B2330','541822','330B12','310912','381011'])
        # Curved bands emerge from the oral opening as the smile broadens.
        for i in range(6):
            patch=[]
            for j in range(6):
                row=[]
                for k in range(6):
                    u=(i+k/5-3)*.277
                    v=.33+.06*(k/2.5-1)**2+.14*(i in [0,5])+.075*u*u
                    row.append(lip(u,v+(.91-v)*j/5,(.0018+.00055*sin(k*pi/5)) if happy else -.00078))
                patch.append(row)
            b.grid(patch,'FFFAEA',closed=False,cap=False)
            shades=(['F1B89B','F7D7C3','FFE9CE','DFAC92','B56754'] if i in (0,5)
                else ['FFEDD6','FFF9E8','FFFAF1','FDE6D2','E29B78'])
            for row,c in enumerate(shades):
                for col in range(5):
                    b.colors[len(b.colors)-25+5*row+col]='EDCFB2' if col==0 and row<3 else c
        tongue=[[lip(k/15,-.973+.626*v/4*sqrt(max(0,1-(k/12)**2)),.00225 if happy else (.00143 if wow else -.0011)) for k in range(-12,13)] for v in range(5)]
        b.grid(tongue,'DF6363',closed=False,cap=False)
        for j,c in enumerate(('D85D58','FA9280','F77D71','C14241')):
            start=len(b.colors)-96+j*24
            b.colors[start:start+24]=[c]*24
        for i in [1,-1]:
            points=[lip(t,i,.0006) for t in arc]
            b.tube(points,[.0007+(.0016 if i==1 else .0033)*(1-t*t) for t in arc],
                   ('9A3E31' if i==1 else 'E68064'),8)
        b.tube([lip(t,-1,.0032) for t in arc[11:21]],[.00065*sin(pi*(j+.1)/10)**.6 for j in range(10)],'FFBB9B',6)
    animated('Mouth','Expression',mouth,['Wonder','Think','Smile','Frown','SmirkL','SmirkR','Press','Grin',
        'Pout','VowelA','VowelU','VowelO','VowelE','VowelI','SoftSmile','Sigh'])
