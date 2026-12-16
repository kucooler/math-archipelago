"""The two young explorers. Local coordinates in metres, Z up, faces toward -Y."""
from atelier import *
from portrait import character_materials, complexion, coiffe
from portrait_costume import tailoring, travel_kit, sleeves, trousers
from motions import extra_clips,extra_pose,extra_y

def drape(obj,shoulder):
    # Spread sleeve rotation into the embroidered hem, tapering into
    # the shoulder seam. Keep the hood and the long back panel still.
    for sign,side in [(-1,'.R'),(1,'.L')]:
        sleeve=obj.vertex_groups.new(name='Arm'+side)
        for v in obj.data.vertices:
            x,y,z=v.co
            t=min(1,max(0,(sign*x-.074)/.129))
            weight=t*t*(3-2*t)*min(1,max(0,(shoulder-z+.025)/.09))*min(1,max(0,(.205-y)/.085))
            if weight>.001:
                obj.vertex_groups['Spine'].add([v.index],1-weight,'REPLACE')
                sleeve.add([v.index],weight,'REPLACE')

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
        # Blend the two rows above the belt into the upper body for bows and turns.
        if obj.name.startswith('Goldwork'):
            jacket=obj.vertex_groups.new(name='Spine')
            for v in obj.data.vertices:
                t=max(0,min(1,(v.co.z-hip-.013)/.097))
                if not t:continue
                obj.vertex_groups[label].add([v.index],1-t,'REPLACE')
                jacket.add([v.index],t,'REPLACE')
        if obj.name.startswith('Constellation cape'):
            drape(obj,shoulder)
        obj.parent=rig
        obj.modifiers.new('Pose','ARMATURE').object=rig
    # Each motion loops in place, with the stride following the game's speed.
    anim=rig.animation_data_create()
    clips=[('Idle',72),('Walk',24),('Run',16),('Jump',28),('Cast',36)]
    clips.extend(extra_clips)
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
            motion={'Head':(-.11*run+.04*sin(p),0,.093*sin(p) if not walking else .044*swing),
                'Spine':(.176*run+.063*jump+.017*sin(p),.027*sin(p),-.09*stride*swing),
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
            if label in dict(extra_clips):motion=extra_pose(label,p,girl)
            for joint in rig.pose.bones:
                basis=joint.bone.matrix_local.to_quaternion()
                joint.rotation_quaternion=basis.inverted()@Euler(motion.get(joint.name,(0,0,0))).to_quaternion()@basis
                joint.keyframe_insert('rotation_quaternion',frame=frame+1,group=joint.name)
            y=.29*jump+.004*sin(p)+stride*(.054*sin(p)**2-.056*cos(p)**2)
            y+=extra_y(label,p,girl)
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
    width=1.9 if girl else 1.692
    target=(0,0,z0*.637)
    back=camera(studio,'Back view',(-1.46,6,1.32),target,width)
    front=camera(studio,'Hero portrait',(1.253,-6.8,1.03),target,width)
    sc.render.resolution_x=768;sc.render.resolution_y=1024
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=rig
    save(name)
    render(name,front,768,1024)
    render(name+'-rear',back,540,720)
