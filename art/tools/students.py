"""The two young explorers. Local coordinates in metres, Z up, faces toward -Y."""
from atelier import *
from portrait import character_materials, complexion, coiffe
from portrait_costume import tailoring, travel_kit, sleeves, trousers
from wings import wings,wing_pose,bind_crystal
from stride import gait, cloth_pose, smooth
from motions import extra_clips,extra_pose,extra_y

def drape(obj,shoulder):
    # Spread sleeve rotation into the embroidered hem, tapering into
    # the shoulder seam. Keep the hood and the long back panel still.
    for sign,side in [(-1,'.R'),(1,'.L')]:
        sleeve=obj.vertex_groups.new(name='Arm'+side)
        for v in obj.data.vertices:
            x,y,z=v.co
            t=smooth((sign*x-.057)/.117)
            weight=t*smooth((shoulder-z+.028)/.082)*smooth((.211-y)/.092)
            if weight>.001:
                obj.vertex_groups['Spine'].add([v.index],1-weight,'REPLACE')
                sleeve.add([v.index],weight,'REPLACE')

def tailor_weights(obj,label,hip,knee,bones,girl):
    """Keep embroidery and fabric on the same continuous weight field."""
    name=obj.name
    groups={g.name:g for g in obj.vertex_groups}
    def set_weights(v,weights):
        for key,value in weights.items():
            if value<.0001 and key!=label:continue
            if key not in groups:groups[key]=obj.vertex_groups.new(name=key)
            groups[key].add([v.index],value,'REPLACE')
    def blend(v,target,t):
        if t>0:set_weights(v,{label:1-t,target:t})
    if name.startswith('Goldwork'):
        for v in obj.data.vertices:
            x,y,z=v.co
            if z>=hip+.012:
                blend(v,'Spine',smooth((z-hip-.012)/.091))
            else:
                # The split coat rides the leg on the advancing side. Keep the
                # back seam continuous while allowing the two panels to open.
                flex=smooth((hip+.012-z)/.062)
                left=smooth(.5+x/.102)
                front=smooth(.5-(y-.011)/.197)
                set_weights(v,{'Hips':1-flex,'Front.L':left*front*flex,'Front.R':(1-left)*front*flex,
                              'Train.L':left*(1-front)*flex,'Train.R':(1-left)*(1-front)*flex})
    elif name.startswith('Field kit') and girl:
        for v in obj.data.vertices:
            if label=='Hips':
                blend(v,'Front.L' if v.co.x>0 else 'Front.R',.83 if v.co.x>0 else .58)
            else:
                t=smooth((hip+.13-v.co.z)/.1)
                set_weights(v,{'Spine':1-t,'Hips':.17*t,'Front.L':.83*t})
    elif name.startswith('Gale'):
        for v in obj.data.vertices:
            blend(v,'Scarf',smooth((v.co.y-.155)/.138)*smooth((-v.co.x-.118)/.183))
    elif name.startswith('Sleeve'):
        end=label[-2:]
        a,b,_=bones['Elbow'+end]
        axis=(V(b)-V(a)).normalized()
        for v in obj.data.vertices:
            blend(v,'Elbow'+end,smooth(.5+(v.co-V(a)).dot(axis)/.132))
    elif name.startswith('Leg.'):
        for v in obj.data.vertices:
            if v.co.z>hip-.104:
                # Shape the hidden tops of the legs to fit inside a belted waist.
                height=smooth((v.co.z-hip+.105)/.104)
                v.co.x*=1-.125*height
                v.co.y*=1-.32*height
                blend(v,'Hips',smooth((v.co.z-hip+.092)/.1))
            else:
                blend(v,'Shin'+label[-2:],smooth(.5+(knee-v.co.z)/.116))
    elif name.startswith('Walking shoe'):
        for v in obj.data.vertices:
            # Preserve the rigid tread and toe box, flex only the ankle.
            blend(v,'Shin'+label[-2:],smooth((v.co.z-.063)/.057)*smooth((v.co.y+.115)/.067))
    elif name.startswith('Boot shaft'):
        for v in obj.data.vertices:
            blend(v,'Foot'+label[-2:],smooth((.12-v.co.z)/.066))
    elif name.startswith('Belt • cotton'):
        for v in obj.data.vertices:
            blend(v,'Hips',1-smooth((v.co.z-hip-.012)/.101))


def build(girl):
    # Construction shares atelier's palette with the campus. Restore it after a portrait.
    colors=palette.copy()
    try:
        build_student(girl)
    finally:
        palette.clear()
        palette.update(colors)

def build_student(girl):
    sc=reset()
    character_materials()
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
        return obj
    z0=1.18+(.169 if girl else 0)
    shoulder=z0-.27
    hip=.584+(.103 if girl else 0)
    knee=hip*.54
    z0-=.021 if girl else .015
    with b.at((0,0,z0),scale=.82 if girl else .907):
        complexion(b,finish,name,girl)
        b.col=hair
        coiffe(b,finish,girl)
    b.col=cloth
    tailoring(b,finish,girl,hip,shoulder,z0)
    b.col=gear
    travel_kit(b,finish,girl,hip,shoulder)
    b.col=limbs
    bones={'Hips':((0,0,hip),(0,0,hip+.093),None),
        'Spine':((0,0,hip+.093),(0,0,shoulder),'Hips'),
        'Head':((0,0,shoulder),(0,0,z0+.21),'Spine')}
    if girl:bones['Ponytail']=((-.061,.141,z0+.18),(-.27,.274,z0-.164),'Head')
    sides=[(-1,'.R'),(1,'.L')]
    for s,end in sides:
        x=.086*s
        sh=(.147*s,0,shoulder-.04)
        el=(.214*s,-.014,shoulder-.201)
        wr=(.27*s,-.052,shoulder-.37)
        hand=(.286*s,-.071,shoulder-.456)
        for base,a,t,parent in [
            ('Thigh',(x,0,hip),(x,-.021,knee),'Hips'),('Shin',(x,-.021,knee),(x,0,.088),'Thigh'+end),
            ('Foot',(x,0,.088),(x,-.122,.044),'Shin'+end),
            ('Arm',sh,el,'Spine'),('Elbow',el,wr,'Arm'+end),('Hand',wr,hand,'Elbow'+end)]:
            bones[base+end]=(a,t,parent)
        sleeves(b,finish,girl,s,end,sh,el,wr)
        trousers(b,finish,girl,s,end,x,hip,knee)
        for role,y in [('Front',-.045),('Train',.045)]:
            bones[role+end]=((x,y,hip),(x,y,hip-.2),'Hips')
    if not girl:bones['Scarf']=((-.138,.153,shoulder),(-.39,.297,shoulder-.155),'Spine')
    b.col=collection('07 · Celestial wings')
    wings(b,finish,girl,hip,shoulder,bones)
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
        if not bind_crystal(obj):obj.vertex_groups.new(name=label).add(range(len(obj.data.vertices)),1,'REPLACE')
        tailor_weights(obj,label,hip,knee,bones,girl)
        if obj.name.startswith('Constellation cape'):
            drape(obj,shoulder)
        obj.parent=rig
        obj.modifiers.new('Pose','ARMATURE').object=rig
    # Each motion loops in place, with the stride following the game's speed.
    anim=rig.animation_data_create()
    clips=[('Idle',72),('Walk',24),('Run',20),('Jump',28),('Cast',36)]
    clips.extend(extra_clips)
    actions=[]
    for label,duration in clips:
        act=bpy.data.actions.new(label)
        act.use_fake_user=True
        anim.action=act
        for frame in range(0,duration+1,1 if label in ('Walk','Run') else 2):
            p=frame/duration*TAU
            jump=sin(p*.5)**2 if label=='Jump' else 0
            magic=sin(p*.5)**2 if label=='Cast' else 0
            offset=V((0,0,0))
            if label in ('Walk','Run'):
                motion,offset=gait(frame/duration,label=='Run',girl,bones)
            elif label in dict(extra_clips):
                motion=extra_pose(label,p,girl)
                offset.z=extra_y(label,p,girl)
            else:
                motion={'Head':(.031*sin(p+.32)-.08*jump,0,.069*sin(p)),
                        'Spine':(.066*jump+.017*sin(p),.018*sin(p),-.155*magic),
                        'Ponytail':(.071*sin(p)+.17*jump,0,.064*sin(p))}
                offset.z=.32*jump
                for s,end in sides:
                    motion['Thigh'+end]=((-.54+s*.23)*jump,0,0)
                    motion['Shin'+end]=((1.01+s*.19)*jump,0,0)
                    motion['Foot'+end]=(-.18*jump,0,0)
                    motion['Arm'+end]=(.033*sin(p)*s-.51*jump-magic*(1.47 if s<0 else .43),-s*(.39*jump+.072),0)
                    motion['Elbow'+end]=(-.18-.044*sin(p)-.32*magic,0,0)
            cloth_pose(motion,label,p)
            motion.update(wing_pose(label,p,girl))
            for joint in rig.pose.bones:
                basis=joint.bone.matrix_local.to_quaternion()
                q=motion.get(joint.name,(0,0,0))
                if isinstance(q,tuple):q=Euler(q).to_quaternion()
                joint.rotation_quaternion=basis.inverted()@q@basis
                joint.keyframe_insert('rotation_quaternion',frame=frame+1,group=joint.name)
            root=rig.pose.bones['Hips']
            root.location=root.bone.matrix_local.to_quaternion().inverted()@offset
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
        export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,export_force_sampling=True,export_skins=True,export_texcoords=False)
    anim.action=actions[0]
    sc.frame_set(1)
    b.col=studio
    b.box((0,0,-.042),(200,200,.08),'FCEBF3' if girl else 'FFF3D7')
    b.lathe((0,0,-.014),[(0,.57),(.015,.56)],'white',72)
    b.ring((0,0,.001),.514,.0035,'gold',n=64)
    b.finish('Studio cyclorama')
    paper=mat('FCEBF3' if girl else 'FFF3D7').node_tree.nodes.get('Principled BSDF')
    paper.inputs['Emission Color'].default_value=linear('F0DFED' if girl else 'FFEDD5')
    paper.inputs['Emission Strength'].default_value=.62
    light(studio,(-2.15,-2.31,3.85),246,1.69)
    light(studio,(1.37,-.82,1.38),19,1.3,(.65,.79,1))
    light(studio,(.89,.86,2.33),179,1.04,(1,.67,.41))
    sc.world.node_tree.nodes.get('Background').inputs[1].default_value=.22
    width=2.38
    target=(0,0,z0*.637)
    back=camera(studio,'Back view',(-1.46,6,1.32),target,width)
    front=camera(studio,'Hero portrait',(1.253,-6.8,1.03),target,width)
    sc.render.resolution_x=1280;sc.render.resolution_y=1024
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=rig
    save(name)
    if os.getenv('SKIP_PORTRAITS'):return
    render(name,front,1280,1024)
    render(name+'-rear',back,1000,800)
