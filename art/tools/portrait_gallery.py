"""Render four facial poses from each saved armature. Does not save an edited scene."""
from pathlib import Path
import os
import sys
import bpy
from mathutils import Vector, Euler, Matrix

ROOT=Path(__file__).resolve().parents[2]
POSES=[
    ({'Smile','BlinkR','BlinkL'},(.105,-.06,.12)),
    ({'Smile','BlinkR'},(-.03,.146,-.14)),
    ({'Think','LookUp','LookRight'},(.046,-.135,.17)),
    ({'Wonder'},(.09,.071,-.25)),
]

def render_strip(name):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT/'art/blender'/(name+'.blend')),use_scripts=False)
    sc=bpy.context.scene
    rig=sc.objects[name]
    # Copy the static geometry and independent key blocks at the saved character scale.
    # The framing and trigger names mirror the in-game emote controls.
    original=[x for x in sc.objects if x.parent==rig and x.type=='MESH']
    for obj in original:obj.hide_render=True
    z=1.328 if name=='Maiqi' else 1.165
    pitch=Vector((0,0,z-.211))
    for j,(keys,tilt) in enumerate(POSES):
        shift=Matrix.Translation(((j-1.5)*.746+(.069 if name=='Maiqi' else 0),0,0))
        tilt=Matrix.Translation(pitch)@Euler(tilt).to_matrix().to_4x4()@Matrix.Translation(-pitch)
        for orig in original:
            head=orig.vertex_groups[0].name in ['Head','Ponytail']
            data=orig.data
            if data.shape_keys:
                data=data.copy()
                for key in data.shape_keys.key_blocks:
                    closed=orig.name.startswith('Eye.') and 'Blink'+orig.name[-1] in keys
                    key.value=float(key.name in keys and not (closed and key.name=='Smile'))
                    if j==1 and key.name=='Smile':key.value*=.75
                    if j==2 and key.name=='LookUp':key.value*=.72
            o=bpy.data.objects.new(orig.name+' • pose '+str(j+1),data)
            sc.collection.objects.link(o)
            o.matrix_world=shift@tilt if head else shift
    for obj in list(sc.objects):
        if obj.type=='LIGHT':
            obj.location*=1.57
            obj.data.energy*=2.16
            obj.data.size*=1.44
            obj.rotation_euler=(Vector((0,0,z))-obj.location).to_track_quat('-Z','Y').to_euler()
    sc.camera.location=Vector((0,-6,z-.012))
    sc.camera.rotation_euler=(Vector((0,0,z-.012))-sc.camera.location).to_track_quat('-Z','Y').to_euler()
    sc.camera.data.ortho_scale=2.984
    sc.render.resolution_x=1640
    sc.render.resolution_y=407
    sc.render.filepath=str(ROOT/'art/previews'/(name+'-expressions.png'))
    sc.cycles.samples=int(os.getenv('SAMPLES','5'))
    bpy.ops.render.render(write_still=True)

if __name__=='__main__':
    for name in sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['Yize','Maiqi']:
        if name not in ('Yize','Maiqi'):raise ValueError(name)
        render_strip(name)
