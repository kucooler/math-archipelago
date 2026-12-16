"""The two young explorers. Local coordinates in metres, Z up, faces toward -Y."""
from atelier import *
from mathutils import Quaternion

def build(girl):
    sc=reset()
    name='Maiqi' if girl else 'Yize'
    rigcol=collection('01 · Rig')
    face=collection('02 · Face and expressions')
    hair=collection('03 · Hair and headwear')
    cloth=collection('04 · Academy uniform')
    gear=collection('05 · Equipment')
    limbs=collection('06 · Arms and boots')
    studio=collection('90 · Portrait studio')
    b=Sculpt(face)
    bound={}
    def finish(label,bone,col=None):
        if col:b.col=col
        obj=b.finish(label)
        bound[obj]=bone
    z0=1.16+(.153 if girl else 0)
    shoulder=z0-.246
    hip=.584+(.103 if girl else 0)
    knee=hip*.54
    def pt(x,y,z):return (x,y,z0+z)
    with b.at((0,0,z0)):
        # Head silhouette narrows under the cheeks. Project nose and mouth onto the facial surface.
        profile=[(-.193,.023,.048,0,-.03),(-.184,.073,.092,0,-.028),(-.162,.127,.128,0,-.021),
                 (-.132,.164,.152,0,-.017),(-.103,.182,.17,0,-.009),(-.065,.195,.183,0,-.004),
                 (-.022,.199,.187),(.023,.198,.187),(.073,.19,.18),(.119,.175,.158),
                 (.154,.146,.134),(.181,.11,.104),(.199,.068,.066),(.209,.018,.015)]
        b.lathe((0,0,0),profile,'skin',48)
        for s in [-1,1]:
            b.ball((s*.193,-.005,-.061),(.042,.024,.053),'skin',18)
            b.ball((s*.209,-.025,-.061),(.016,.006,.028),'blush',12)
        b.ball((0,-.183,-.077),(.016,.013,.012),'skin',18)
        finish(name+' • head','Head')
        for s in [-1,1]:
            with b.at((s*.0795,-.1715,-.046),(0,0,s*.405)):
                b.ball((0,0,0),(.043,.010,.046),'white',26)
                b.ball((-.003*s,-.006,.002),(.035,.013,.044),'eyes',26)
                b.ball((-.003*s,-.015,-.004),(.029,.006,.033),'chestnut',24)
                b.ball((-.003*s,-.019,.005),(.022,.005,.028),'eyes',20)
                b.ball((-.012,-.024,.022),.0085,'white',14)
                b.ball((.012,-.023,-.008),.0045,'white',10)
                b.curve([(-s*.043,-.003,-.004),(-s*.031,-.007,.031),(s*.004,-.008,.046),(s*.036,-.006,.031),(s*.044,0,.005)],[.001,.004,.005,.006,.001],'eyes')
                if girl:
                    for i in range(2):
                        b.curve([(s*.035,-.005,.026-i*.009),(s*.047,-.006,.029-i*.006),(s*.055,-.006,.036-i*.007)],[.004,.003,.0005],'eyes')
                b.curve([(-s*.037,0,.076),(-s*.017,-.005,.087),(s*.013,0,.088),(s*.042,.005,.076)],[.003,.009,.008,.001],'hair')
                for i in range(3):
                    b.ball((s*(.024+.012*i),.001+i*.004,-.053+.007*(i%2)),.0035,'honey',8)
        b.curve([(-.042,-.164,-.106),(-.022,-.172,-.116),(0,-.174,-.119),(.025,-.171,-.114),(.043,-.164,-.104)],[.001,.003,.004,.003,.001],'lips')
        finish('Eyes • lashes • smile','Head')
        b.col=hair
        # Curved, tapered locks are modeled in the round and can be selected as separate mesh islands.
        b.ball((0,.036,.066),(.218,.203,.193),'hair',32)
        for s in [-1,1]:
            b.curve([(s*.083,-.05,.176),(s*.168,-.097,.13),(s*.196,-.077,.047),(s*.18,-.064,-.086 if not girl else -.14)],[.047,.052,.031,.005],'hair',12)
            for j in range(4):
                b.curve([(s*.064,.074,.188),(s*(.185-j*.019),.04+j*.041,.10),
                         (s*(.196-j*.024),.056+j*.04,-.023),(s*(.225-j*.033),.065+j*.036,-.096-.008*j)],
                        [.07,.074,.057,.002],'lock' if j==1 else 'hair',12)
        if girl:
            for j in range(5):
                x=-.14+j*.07
                b.curve([(x,.112,.167),(x,.162,.038),(x,.155,-.098),(x*.88,.163,-.163)],[.066,.076,.055,.015],'hair',12)
            b.curve([(-.09,-.098,.186),(.012,-.155,.127),(.131,-.122,.087),(.179,-.077,-.065)],[.046,.059,.043,.006],'lock',14,6)
            b.curve([(-.044,-.127,.18),(-.135,-.164,.123),(-.177,-.092,.053),(-.169,-.098,-.144)],[.04,.043,.026,.003],'hair',12)
            for s in [-1,1]:
                b.curve([(.02*s,.096,.21),(.147*s,.122,.114),(.19*s,.123,.052),(.12*s,.184,-.08)],[.062,.073,.057,.002],'lock',12)
            for j in range(9):
                a=j*.218
                b.ball((-.11-.076*sin(a),-.143+.10*(1-cos(a)),.164-j*.014),(.023,.019,.025),'glaze' if j%2 else 'lock',10)
            finish('Braided fringe','Head')
            for j in range(4):
                b.curve([(0,.18,.207),(.036*j-.031,.294,.303-.018*j),(.072-.042*j,.366,.12),
                    (.115-.05*j,.385,-.085),(.129-.061*j,.332,-.274),(.21-.033*j,.29,-.335+.02*j),(.259-.039*j,.331,-.292+.011*j)],
                    [.046,.07,.074,.063,.051,.034,.001],'hair' if j%2 else 'lock',12,5)
            finish('Ponytail • secondary motion','Ponytail')
            for s in [-1,1]:
                b.curve([(0,.175,.215),(s*.095,.165,.25),(s*.124,.175,.22),(s*.015,.183,.199)],[.016,.046,.036,.018],'lilac')
                b.curve([(0,.19,.218),(s*.103,.251,.091),(s*.153,.276,.084),(s*.182,.278,-.026)],[.019,.019,.015,.002],'lavender')
            b.star((-.153,-.163,.081),.066)
            b.ball((-.153,-.178,.081),.015,'aqua',12)
            finish('Compass barrette • ribbon','Head')
        else:
            for i,(start,mid,end) in enumerate([
                 ((.125,-.09,.14),(.019,-.155,.106),(-.071,-.184,.022)),
                 ((.035,-.12,.16),(-.09,-.147,.099),(-.162,-.149,.035)),
                 ((.128,-.101,.15),(.144,-.16,.095),(.166,-.174,.023)),
                 ((-.04,-.121,.145),(-.171,-.098,.114),(-.258,-.092,.166)),
                 ((.036,.012,.204),(.164,-.027,.178),(.258,-.044,.233)),
                 ((-.126,.023,.172),(-.199,.011,.121),(-.26,.01,.126)),
                 ((-.11,.074,.208),(-.113,-.01,.267),(-.025,-.024,.302)),
                 ((.14,.085,.168),(.186,.003,.088),(.275,-.014,.094)),
                 ((.058,.086,.198),(.042,.016,.274),(.085,-.032,.317))]):
                b.curve([start,mid,end],[.042,.051 if i<5 else .039,.001],'hair' if i%2 else 'lock',12,6)
            finish('Tousled locks','Head')
            b.lathe((0,.015,0),[(.082,.239,.241),(.119,.24,.236)],'leather',36)
            b.tube([(-.064,-.202,.135),(.064,-.202,.135)],.018,'gold')
            for s in [-1,1]:
                with b.at((.091*s,-.183,.146),(-.44,.09*s,s*.36)):
                    b.tube([(0,.023,0),(0,-.017,0)],.084,'leather',26)
                    b.ball((0,-.019,0),(.074,.026,.074),'glass',26)
                    b.ring((0,-.021,0),.074,.011,'gold',True)
                    b.ring((0,-.032,0),.065,.003,'lightgold',True)
                    b.curve([(-.048,-.037,.013),(-.034,-.041,.038),(-.01,-.04,.05)],[.001,.006,.002],'sky')
                    b.ball((.025,-.044,-.026),.009,'sky',10)
            finish('Flight goggles','Head')
    b.col=cloth
    b.tube([(0,0,shoulder-.092),(0,0,z0-.131)],.061,'skin',18)
    tone='plum' if girl else 'blue'
    trim='lilac' if girl else 'orange'
    b.lathe((0,0,0),[(hip-.016,.151,.097),(hip+.027,.148,.105),(hip+.085,.126,.092),
        (shoulder-.14,.129,.09),(shoulder-.06,.146,.098),(shoulder,.148,.083),(shoulder+.031,.09,.075)],tone,30)
    b.lathe((0,0,0),[(hip+.044,.145,.105),(hip+.093,.139,.103)],'cocoa',30)
    b.bevel((0,-.106,hip+.067),(.068,.016,.047),.007,'gold')
    b.box((0,-.117,hip+.067),(.047,.006,.029),'leather')
    for s in [-1,1]:
        b.curve([(s*.085,-.075,shoulder+.006),(s*.046,-.098,shoulder-.113),(s*.034,-.094,hip+.101)],.004,'gold')
    for i in range(3):b.ball((0,-.098,shoulder-.11-.047*i),.009,'gold',10)
    b.lathe((0,0,0),[(shoulder-.04,.158,.117),(shoulder+.01,.134,.11),(shoulder+.05,.102,.089)],trim,26)
    b.star((0,-.135,shoulder-.024),.066)
    b.ball((0,-.152,shoulder-.024),.015,'aqua',14)
    finish('Academy coat • collar and buttons','Spine')
    # Cloth panels with hems and star embroidery.
    def panel(lo,hi,r0,r1,top,bottom,c,fold):
        def fabric(t,a):
            flare=(r0*(1-t)+r1*t)*(1+fold*t*sin(7*a))
            return (sin(a)*flare,-cos(a)*flare*.81+.034*t,top+(bottom-top)*t-.039*t*sin(a*2)**2)
        rows=[[fabric(t/5,lo+(hi-lo)*i/44) for i in range(45)] for t in range(6)]
        b.grid(rows[::-1],c,closed=False,cap=False)
        for s in [-1,1]:
            for a in (lo+.22,lo+.46,lo+.70):
                x,y,z=fabric(.82,a)
                with b.at((s*x,y,z),(0,0,s*a)):
                    b.star((0,-.005,0),.012 if a!=lo+.46 else .02,'lightgold')
        b.tube(rows[-1],.0045,'gold',6)
        for idx in [0,-1]:b.tube([row[idx] for row in rows],.004,'gold',6)
    panel(.64,TAU-.64,.153,.235,hip+.053,hip-.135,tone,.06)
    finish('Split jacket tails','Hips')
    if girl:
        panel(.31,TAU-.31,.159,.308,shoulder+.044,shoulder-.14,'violet',.031)
        panel(1.62,TAU-1.62,.118,.31,shoulder-.01,hip-.214,'plum',.072)
        for s in [-1,1]:
            for i in range(3):b.star((s*(.104+.053*i),.271-.018*i,hip-.14+.055*i),.024)
        finish('Celestial cape','Spine')
    else:
        for i in range(2):
            rows=[]
            for j in range(18):
                t=j/17
                x=-.065-.32*t+i*.034
                y=.046+.25*sin(1.58*t)
                z=shoulder-.1*t+.042*sin(6.7*t)-i*.066*t
                rows.append([(x,y+.009*cos(k*1.4+t*5),z+.023*(k-2)) for k in range(5)])
            b.grid(rows,'orange',False,False,False)
            for j in (0,-1):b.tube([r[j] for r in rows],.0026,'sun',5)
            for u in rows[-1]:b.tube([u,(u[0]-.018,u[1],u[2]-.011)],.003,'gold',5)
        finish('Tangerine scarf','Spine')
    b.col=gear
    if not girl:
        b.bevel((0,.145,shoulder-.143),(.267,.126,.263),.029,'leather')
        b.bevel((0,.207,shoulder-.109),(.271,.039,.127),.018,'honey')
        with b.at((0,.243,shoulder-.102),(0,0,pi)):b.star((0,0,0),.051)
        for s in [-1,1]:
            b.curve([(s*.112,.14,shoulder-.125),(s*.118,.072,shoulder),(s*.12,0,shoulder+.022),(s*.11,-.078,shoulder-.06),(s*.125,-.053,hip+.085)],.017,'leather')
            b.bevel((.114*s,-.088,shoulder-.096),(.038,.015,.028),.004,'gold')
        b.tube([(.151,.154,hip+.106),(.151,.154,shoulder+.04)],.035,'ivory',16)
        for z in (hip+.146,shoulder-.07):b.ring((.151,.154,z),.037,.009,'leather')
    else:
        b.curve([(-.154,-.05,shoulder),(-.109,-.154,shoulder-.11),(.011,-.115,shoulder-.209),(.177,-.059,hip)],.015,'leather')
        b.bevel((.18,-.02,hip-.028),(.125,.171,.168),.027,'leather')
        b.bevel((.18,-.104,hip-.002),(.131,.025,.089),.01,'honey')
        b.star((.195,-.123,hip-.013),.038)
        b.tube([(-.174,-.022,hip-.063),(-.141,-.089,hip+.113)],.027,'brass',16)
        for t in (0,.2,.75,1):
            a=V((-.174,-.022,hip-.063)).lerp(V((-.141,-.089,hip+.113)),t)
            b.tube([a,a+V((.003,-.006,.015))],.033,'gold',16)
    finish('Field kit','Spine')

    b.col=limbs
    bones={'Hips':((0,0,hip),(0,0,hip+.093),None),
        'Spine':((0,0,hip+.093),(0,0,shoulder),'Hips'),
        'Head':((0,0,shoulder),(0,0,z0+.21),'Spine')}
    if girl:bones['Ponytail']=((0,.182,z0+.21),(0,.349,z0-.22),'Head')
    sides=[(-1,'.R'),(1,'.L')]
    for s,end in sides:
        x=.086*s
        sh=(.147*s,0,shoulder-.04)
        el=(.209*s,-.014,shoulder-.201)
        wr=(.255*s,-.052,shoulder-.37)
        hand=(.268*s,-.071,shoulder-.456)
        for base,a,t,parent in [
            ('Thigh',(x,0,hip),(x,-.021,knee),'Hips'),('Shin',(x,-.021,knee),(x,0,.088),'Thigh'+end),
            ('Foot',(x,0,.088),(x,-.122,.044),'Shin'+end),
            ('Arm',sh,el,'Spine'),('Elbow',el,wr,'Arm'+end),('Hand',wr,hand,'Elbow'+end)]:
            bones[base+end]=(a,t,parent)
        b.tube([sh,el],[.051,.045],'violet' if girl else tone,16)
        b.ball(sh,(.049,.047,.046),'violet' if girl else tone)
        b.ball(el,.046,tone)
        finish('Sleeve'+end,'Arm'+end)
        b.tube([el,wr],[.046,.039],'white' if girl else tone,16)
        w=V(wr)
        direct=(V(el)-w).normalized()
        b.tube([w-.003*direct,w+.05*direct],.045,'navy',16)
        b.tube([w+.041*direct,w+.05*direct],.046,'gold',16)
        finish('Cuff'+end,'Elbow'+end)
        b.ball(w,.034,'skin',12)
        b.ball(w+V((s*.01,-.014,-.036)),(.033,.039,.049),'skin',16)
        for i in range(4):
            a=w+V((s*(.004+i*.002),-.041+i*.018,-.048))
            b.curve([a,a+V((.007*s,-.006,-.029)),a+V((-.005*s,-.005,-.048+.01*abs(i-1)))],[.012,.011,.007],'skin',8,2)
        b.curve([w+V((0,-.03,-.009)),w+V((-.017*s,-.059,-.036)),w+V((-.018*s,-.064,-.054))],[.018,.015,.009],'skin')
        finish('Palm and fingers'+end,'Hand'+end)
        b.tube([(x,-.021,knee),(x,0,hip+.017)],[.059,.066],'pants' if girl else 'skin',16)
        if not girl:
            b.tube([(x,-.011,knee+.077),(x,0,hip+.016)],[.076,.071],'pants',16)
            b.tube([(x,-.011,knee+.063),(x,-.011,knee+.094)],.078,'midnight',16)
        b.ball((x,-.021,knee),.062,'pants' if girl else 'skin',16)
        finish('Leg'+end,'Thigh'+end)
        b.tube([(x,0,.089),(x,-.021,knee)],[.046,.061],'pants' if girl else 'skin',16)
        height=.259 if girl else .18
        if not girl:
            b.lathe((x,-.009,0),[(.166,.055),(.218,.062),(.25,.064),(.253,.06)],'white',16)
        b.lathe((x,0,0),[(.047,.064,.072),(.091,.061,.067),(.139,.062,.062), (height,.073,.078)],'leather' if girl else 'cocoa',18)
        for z in (height-.011,.114):
            b.lathe((x,0,z),[(-.013,.076,.08),(.015,.076,.08)],'honey',18)
            b.bevel((x,-.079,z),(.047,.015,.028),.006,'gold')
        finish('Boot shaft'+end,'Shin'+end)
        b.bevel((x,-.043,.033),(.145,.229,.058),.027,'cocoa')
        b.bevel((x,-.043,.07),(.141,.222,.093),.044,'leather' if girl else 'navy')
        b.ball((x,-.111,.063),(.068,.05,.043),'leather' if girl else 'navy')
        for z in (.137,.161):
            b.tube([(x-.026,-.069,z),(x+.026,-.069,z)],.004,'gold',6)
        b.star((x,-.12,.121),.022,'gold',vertical=False)
        finish('Walking shoe'+end,'Foot'+end)
    rigdata=bpy.data.armatures.new(name+' • Skeleton')
    rig=bpy.data.objects.new(name,rigdata)
    rigcol.objects.link(rig)
    bpy.context.view_layer.objects.active=rig
    rig.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    for label,(p,q,parent) in bones.items():
        bone=rigdata.edit_bones.new(label)
        bone.head=p;bone.tail=q
        if parent:bone.parent=rigdata.edit_bones[parent]
    bpy.ops.object.mode_set(mode='OBJECT')
    rigdata.display_type='STICK'
    for obj,label in bound.items():
        obj.vertex_groups.new(name=label).add(range(len(obj.data.vertices)),1,'REPLACE')
        obj.parent=rig
        obj.modifiers.new('Pose','ARMATURE').object=rig
    # Each motion loops in place, with the stride following the game's speed.
    anim=rig.animation_data_create()
    clips=[('Idle',72),('Walk',24),('Run',16),('Jump',28),('Cast',36)]
    actions=[]
    for label,duration in clips:
        act=bpy.data.actions.new(label)
        act.use_fake_user=True
        anim.action=act
        for frame in range(0,duration+1,2):
            p=frame/duration*TAU
            swing=cos(p)
            jump=sin(p*.5)**2 if label=='Jump' else 0
            magic=sin(p*.5)**2 if label=='Cast' else 0
            run=label=='Run'; walking=label in ['Walk','Run']
            stride=(.71 if run else .46) if walking else 0
            motion={'Head':(.04*sin(p),0,.093*sin(p) if not walking else .044*swing),
                'Spine':(-.184*run-.063*jump+.017*sin(p),.027*sin(p),-.09*stride*swing),
                'Hips':(0,0,.151*stride*swing),
                'Ponytail':(.092*sin(p)+.29*stride*sin(2*p),0,.13*sin(p))}
            for s,end in sides:
                drive=s*swing*stride
                bend=max(0,s*sin(p))*stride*1.16
                motion['Thigh'+end]=(-drive-.54*bend-.58*jump,0,0)
                motion['Shin'+end]=(bend+.87*jump,0,0)
                motion['Foot'+end]=(drive-.43*bend,0,0)
                motion['Arm'+end]=(drive*.82-.32*run-.54*jump-magic*(1.56 if s<0 else .46),s*.52*jump,0)
                motion['Elbow'+end]=(-.12-.47*run-.15*drive-.46*magic,0,0)
            for joint in rig.pose.bones:
                basis=joint.bone.matrix_local.to_quaternion()
                joint.rotation_quaternion=basis.inverted()@Euler(motion.get(joint.name,(0,0,0))).to_quaternion()@basis
                joint.keyframe_insert('rotation_quaternion',frame=frame+1,group=joint.name)
            y=.29*jump+.004*sin(p)+stride*(.054*sin(p)**2-.056*cos(p)**2)
            root=rig.pose.bones['Hips']
            root.location=(0,y,0)
            root.keyframe_insert('location',frame=frame+1,group='Hips')
        actions.append(act)
        anim.action=None
    for act in actions:
        track=anim.nla_tracks.new()
        track.name=act.name
        track.strips.new(act.name,1,act)
        track.mute=True
    sc.frame_start=1;sc.frame_end=73
    sc.frame_set(1)
    bpy.ops.object.select_all(action='DESELECT')
    for o in [*bound,rig]:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'dist/models'/f'{name}.glb'),use_selection=True,export_format='GLB',
        export_animation_mode='NLA_TRACKS',export_force_sampling=True,export_skins=True,export_texcoords=False)
    anim.action=actions[0]
    sc.frame_set(1)
    b.col=studio
    b.box((0,0,-.042),(200,200,.08),'D4DDF8' if girl else 'C7E9FA')
    b.lathe((0,0,-.014),[(0,.57),(.015,.56)],'white',72)
    b.ring((0,0,.001),.514,.0035,'gold',n=64)
    b.finish('Studio cyclorama')
    light(studio,(-1.8,-2.7,3.25),260,2.4)
    light(studio,(2.4,-1.2,2),125,2,(.65,.8,1))
    light(studio,(.45,1.44,2.58),385,1.45,(1,.69,.46))
    width=1.97 if girl else 1.72
    target=(0,0,z0*.638)
    back=camera(studio,'Back view',(-2,6,1.86),target,width)
    front=camera(studio,'Hero portrait',(2.0,-6.8,1.78),target,width)
    sc.render.resolution_x=768;sc.render.resolution_y=1024
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=rig
    save(name)
    render(name,front,768,1024)
    render(name+'-rear',back,540,720)
