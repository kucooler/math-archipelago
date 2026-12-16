"""An editable hero shot assembled from the actual game rigs and island sources."""
import sys
import random
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import *

bpy.ops.wm.open_mainfile(filepath=str(ROOT/'art/blender/Archipelago.blend'), load_ui=False, use_scripts=False)
sc=bpy.context.scene
sc.frame_set(4)
for name,x,y,size,angle,offset in [('Yize',-1.135,-7.41,1.16,-.19,10),('Maiqi',1.135,-7.32,1.11,.19,0)]:
    with bpy.data.libraries.load(str(ROOT/'art/blender'/f'{name}.blend'),link=False) as (src,dst):
        dst.collections=[c for c in src.collections if not c.startswith('90')]
    parent=collection('30 · '+name)
    for sub in dst.collections:parent.children.link(sub)
    rig=next(o for o in parent.all_objects if o.type=='ARMATURE')
    run=rig.animation_data.nla_tracks['Run'].strips[0].action
    rig.animation_data.action=run
    # Put the two runners on opposite beats of the same stride.
    if offset:
        for curve in run.fcurves:
            for pt in curve.keyframe_points:pt.co.x-=offset
            curve.modifiers.new('CYCLES')
            curve.update()
    rig.location=(x,y,.086)
    rig.rotation_euler.z=pi+angle
    rig.scale=(size,)*3
sc.frame_set(2)
fx=collection('40 · Stardust')
b=Sculpt(fx)
rnd=random.Random(29)
for key,color,gain in [('FFCC31','FFB433',5.55),('13F7FF','23E6FF',6.5),('FFE9AC','FFECCC',6.3)]:
    m=mat(key)
    shader=m.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Emission Color'].default_value=linear(color)
    shader.inputs['Emission Strength'].default_value=gain
for j in range(2):
    trail=[]
    for i in range(82):
        t=i/81
        x=.391*sin(t*TAU*1.45+.31*j)
        y=-7.5+6.01*t
        z=.232+.88*t+.15*j+.21*sin(11*t)
        trail.append((x,y,z))
        for k in range(2):
            p=V((x,y,z))+V([rnd.uniform(-.31,.31) for _ in range(3)])
            if i%17==2 and k==1:b.star(p,.057,'FFE9AC')
            b.ball(p,rnd.uniform(.006,.025),'FFCC31' if j else 'FFE9AC',5,3)
    b.tube(trail,.009 if j else .006,'FFCC31' if j else 'FFE9AC',5)
b.star((0,-1.637,1.48),.33,'13F7FF')
b.star((0,-1.656,1.48),.19,'FFE9AC')
for s in [-1,1]:
    for k in range(28):
        x=s*rnd.uniform(1.91,8.16);y=rnd.uniform(-10,-2)
        with b.at((x,y,rnd.uniform(.26,6.76)),(rnd.random()*2,rnd.random()*4,rnd.random()*3)):
            b.ball((0,0,0),(.033,.017,.076),'pink' if k%2 else 'rose',6,3)
b.finish('Two rays of starlight')
sc.camera=bpy.data.objects['Academy entrance']
sc.camera.location=(0,-14.77,2.51)
sc.camera.rotation_euler=(V((0,.85,4.364))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
sc.camera.data.lens=19.2
sc.render.resolution_x=1680;sc.render.resolution_y=1000
sc.cycles.samples=int(os.getenv('SAMPLES','8'))
sc.use_nodes=True
comp=sc.node_tree;comp.nodes.clear()
source=comp.nodes.new('CompositorNodeRLayers')
bloom=comp.nodes.new('CompositorNodeGlare')
bloom.glare_type='FOG_GLOW';bloom.quality='HIGH'
if 'Threshold' in bloom.inputs:bloom.inputs['Threshold'].default_value=2.04
if 'Strength' in bloom.inputs:bloom.inputs['Strength'].default_value=.26
sink=comp.nodes.new('CompositorNodeComposite')
comp.links.new(source.outputs[0],bloom.inputs[0])
comp.links.new(bloom.outputs[0],sink.inputs[0])
sc.frame_start=1;sc.frame_end=20
save('Together')
render('Together',sc.camera,1680,1000)
