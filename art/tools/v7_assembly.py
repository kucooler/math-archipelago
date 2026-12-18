"""Assemble a portable layout file from the five original Blender libraries."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from atelier import *

sc=reset()
sc.render.resolution_x=1600
sc.render.resolution_y=900
sc.frame_start=1
sc.frame_end=72
layout=collection('01 · 天宫云阙')
for file,title,x,y,turn in [
        ('Nantian','南天门与云桥',0,0,0),
        ('Yaochi','瑶池庭院',0,0,0),
        ('Lingxiao','凌霄殿',0,0,0),
        ('Prince','伊泽',-.94,-30,.23),
        ('Princess','麦琪',.94,-30,-.19)]:
    path=ROOT/'art/blender'/f'{file}.blend'
    with bpy.data.libraries.load(str(path),link=True) as (src,dst):
        dst.collections=[c for c in src.collections if not c.startswith(('90','03 • Preview'))]
    root=bpy.data.collections.new(file)
    for col in dst.collections:
        root.children.link(col)
    inst=bpy.data.objects.new(title,None)
    inst.instance_type='COLLECTION'
    inst.instance_collection=root
    inst.location=(x,y,0)
    inst.rotation_euler.z=turn
    layout.objects.link(inst)

studio=collection('02 · 晨光与镜头')
light(studio,(-13,15,16),3.3,.16,(1,.81,.6),True)
light(studio,(7,-18,12),1.84,.23,(1,.89,.8),True)
light(studio,(0,-33,2),67,4,(1,.94,.87))
for name,loc,target,width,lens in [
        ('瑶池全景',(13,-26,14),(0,2,5),34,24),
        ('殿内星图',(0,8,4.44),(0,17,4.74),12,18),
        ('莲台双人',(0,-33.65,.99),(0,-30,1.19),5.7,22.75)]:
    cam=camera(studio,name,loc,target,width)
    cam.data.type='PERSP'
    cam.data.lens=lens
sc.frame_set(12)
save('Tiangong')
for lib in bpy.data.libraries:
    lib.filepath='//'+Path(lib.filepath).name
save('Tiangong')
