"""Report intersections between parts meant to be separated in the game rigs.

Run with Blender 4.5 in background mode. Joined seams, shoulder pads and the
inside of the cuffs share geometry intentionally, so this is a list of probes
for likely regressions, not a check for a watertight mesh.
"""
from collections import Counter
from pathlib import Path
import sys

import bpy
from mathutils.bvhtree import BVHTree

ROOT=Path(__file__).resolve().parents[3]


def inspect(name):
    bpy.ops.wm.open_mainfile(filepath=str(ROOT/'art/blender'/f'{name}.blend'),load_ui=False,use_scripts=False)
    sc=bpy.context.scene
    rig=sc.objects['Yize' if name=='Prince' else 'Maiqi']
    meshes=[o for o in rig.children if o.type=='MESH']
    probes=[]
    def probe(first,second):
        for a in meshes:
            if a.name.startswith(first):
                for b in meshes:
                    if b.name.startswith(second):
                        probes.append((a,b))
    probe('Goldwork',('Leg.','Cuff.','Palm.','Boot shaft','Walking shoe'))
    probe('Walking shoe.R','Walking shoe.L')
    probe('Boot shaft.R','Boot shaft.L')
    probe(('Ponytail','Maiqi','Yize','Silk','Ribbon'),('Palm.','Cuff.'))
    probe(('Silk','Ribbon'),('Leg.','Boot shaft'))
    probe('Fringe • Temple',('Yize','Maiqi'))
    test_meshes={obj for pair in probes for obj in pair}
    total=0
    print(name,len(probes),'pairs per frame',flush=True)
    for track in rig.animation_data.nla_tracks:
        clip=track.strips[0].action
        rig.animation_data.action=clip
        hits=Counter()
        start,stop=map(int,clip.frame_range)
        for i in range(start,stop+1):
            sc.frame_set(i)
            deps=bpy.context.evaluated_depsgraph_get()
            trees={o:BVHTree.FromObject(o,deps) for o in test_meshes}
            for a,b in probes:
                if trees[a].overlap(trees[b]):hits[a.name,b.name]+=1
            total+=1
        print(name,track.name,len(range(start,stop+1)),'frames with counts by pair',dict(hits),flush=True)
    print('Checked',total,'frames for',name,flush=True)


for name in (sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['Prince','Princess']):
    if name not in ['Prince','Princess']:raise ValueError(name)
    inspect(name)
