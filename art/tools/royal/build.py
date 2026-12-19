"""Rebuild both V12 royal characters with Blender 4.5 in background mode."""
import sys
from pathlib import Path
sys.path[:0]=[str(Path(__file__).resolve().parent),str(Path(__file__).resolve().parent.parent)]
from atelier import *
from students import tailor_weights
from stride import gait, cloth_pose
from motions import extra_clips,extra_pose,extra_y
from likeness import complexion,fringe_shade
from regalia import *
from tresses import coiffe,crown
from welcome import greeting
from drape import comb,dress_skeleton,flutter

def build_student(girl):
    sc=reset()
    royal_materials(girl)
    royal='Princess' if girl else 'Prince'
    (ROOT/'dist/v7').mkdir(parents=True,exist_ok=True)
    (ROOT/'art/blender').mkdir(parents=True,exist_ok=True)
    name='Maiqi' if girl else 'Yize'
    rigcol=collection('01 · Rig')
    face=collection('02 · Face and expressions')
    hair=collection('03 · Hair and headwear')
    cloth=collection('04 · Hanfu • silk & brocade')
    gear=collection('05 · Crown & pendants')
    limbs=collection('06 · Arms and boots')
    studio=collection('90 · Portrait studio')
    b=Sculpt(face)
    bound={}
    def finish(label,bone,col=None):
        if col:b.col=col
        obj=b.finish(label)
        bound[obj]=bone
        return obj
    z0=1.263+(.135 if girl else 0)
    shoulder=z0-(.224 if girl else .214)
    hip=.667+(.069 if girl else 0)
    knee=hip*.54
    z0-=.021 if girl else .015
    headScale=.801 if girl else .755
    with b.at((0,0,z0),scale=(.82 if girl else .907)*headScale):
        complexion(b,finish,name,girl)
        b.col=hair
        coiffe(b,finish,girl)
        fringe_shade(bound,z0)
    b.col=cloth
    tailoring(b,finish,girl,hip,shoulder,z0)
    b.col=gear
    with b.at((0,0,z0*(1-headScale)),scale=headScale):
        crown(b,finish,girl,z0)
    b.col=limbs
    bones={'Hips':((0,0,hip),(0,0,hip+.093),None),
        'Spine':((0,0,hip+.093),(0,0,shoulder),'Hips'),
        'Head':((0,0,shoulder),(0,0,z0+.21),'Spine')}
    dress_skeleton(bones,girl,z0)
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
        sleeves(b,finish,girl,s,end,sh,el,wr,bones)
        trousers(b,finish,girl,s,end,x,hip,knee)
        for role,y in [('Front',-.045),('Train',.045)]:
            bones[role+end]=((x,y,hip),(x,y,hip-.2),'Hips')
            h=hip-(.3 if girl else .135)
            bones['Hem'+role+end]=((x,y,h),(x,y,h-.115),role+end)

    b.col=collection('07 · Floating silk')
    streamers(b,finish,girl,hip,shoulder,z0,bones)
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
        tailor_weights(obj,label,hip,knee,bones,girl)
        hem_weights(obj,hip,girl)
        articulate(obj,label,bones)
        comb(obj,label,z0)
        weave_uvs(obj,girl,hip,shoulder)
        obj.parent=rig
        obj.modifiers.new('Pose','ARMATURE').object=rig
    # Each motion loops in place, with the stride following the game's speed.
    anim=rig.animation_data_create()
    clips=[('Idle',72),('Walk',24),('Run',20),('Jump',28),('Cast',36)]
    clips.extend(extra_clips)
    clips.append(("Welcome",96))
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
            robe_flex(motion,girl,label,p)
            motion.update(wind_pose(label,p,girl))
            motion.update(flutter(label,p,girl))
            if label=="Welcome":offset=greeting(motion,bones,girl,p)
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
    bpy.ops.export_scene.gltf(filepath=str(ROOT/'dist/v7'/f'{royal}.glb'),use_selection=True,export_format='GLB',
        export_image_format='JPEG',export_image_quality=91,export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,export_force_sampling=True,export_skins=True,export_texcoords=True)
    anim.action=actions[-1]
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
    width=1.98 if girl else 1.82
    target=(0,0,z0*.637)
    back=camera(studio,'Back view',(-1.46,6,1.32),target,width)
    front=camera(studio,'Hero portrait',(.73,-6.8,1.03),target,width)
    sc.render.resolution_x=800;sc.render.resolution_y=1000
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=rig
    save(royal)
    if os.getenv('SKIP_PORTRAITS'):return
    out=Path(os.getenv('PORTRAIT_DIR',ROOT/'art/previews'))
    out.mkdir(exist_ok=True,parents=True)
    for cam,suffix in [(front,''),(back,'-rear')]:
        if suffix and os.getenv('FRONT_ONLY'):continue
        sc.camera=cam
        sc.render.filepath=str(out/(royal+suffix+'.png'))
        bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    for girl in (False,True):
        if os.getenv('ONLY') in (None,'Princess' if girl else 'Prince'):
            build_student(girl)
