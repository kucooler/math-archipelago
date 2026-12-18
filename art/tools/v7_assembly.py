"""Assemble a portable layout file from the six original Blender libraries."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import *

sc=reset()
sc.render.resolution_x=1600
sc.render.resolution_y=900
sc.frame_start=1
sc.frame_end=97
layout=collection('01 · 天宫云阙')
for file,title,x,y,turn in [
        ('Nantian','南天门与云桥',0,0,0),
        ('Yaochi','瑶池庭院',0,0,0),
        ('Lingxiao','凌霄殿',0,24,0),
        ('Tiantai','天台仙山',0,12,0),
        ('Prince','伊泽',-.975,-30,.592),
        ('Princess','麦琪',1.061,-30,-.596)]:
    path=ROOT/'art/blender'/f'{file}.blend'
    with bpy.data.libraries.load(str(path),link=True) as (src,dst):
        dst.collections=[c for c in src.collections if not c.startswith(('90','03 • Preview'))]
    root=bpy.data.collections.new(file)
    for col in dst.collections:
        if file=='Nantian' and col.name.startswith('02 • Nantianmen'):
            gate=bpy.data.objects.new('南天门',None)
            gate.instance_type='COLLECTION'
            gate.instance_collection=col
            gate.scale=(.644,.82,.482)
            gate.location.y=-11*(1-.82)
            layout.objects.link(gate)
        else:root.children.link(col)
    inst=bpy.data.objects.new(title,None)
    inst.instance_type='COLLECTION'
    inst.instance_collection=root
    inst.location=(x,y,{'Lingxiao':9.6,'Tiantai':4.38}.get(file,0))
    inst.rotation_euler.z=turn
    layout.objects.link(inst)

studio=collection('02 · 晨光与镜头')
light(studio,(-13,15,16),3.3,.16,(1,.81,.6),True)
light(studio,(7,-18,12),1.84,.23,(1,.89,.8),True)
light(studio,(0,-33,2),67,4,(1,.94,.87))
for name,loc,target,width,lens in [
        ('瑶池全景',(13,-26,14),(0,2,5),34,24),
        ('殿内星图',(0,32,14.04),(0,41,14.34),12,18),
        ('莲台双人',(.018,-32.192,.903),(.018,-30,.855),3.54,22.22)]:
    cam=camera(studio,name,loc,target,width)
    cam.data.type='PERSP'
    cam.data.lens=lens
sc.camera=cam
sc.frame_set(12)
save('Tiangong')
for lib in bpy.data.libraries:
    lib.filepath='//'+Path(lib.filepath).name
save('Tiangong')
