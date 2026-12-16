"""Validate or export existing .blend files without regenerating their meshes."""
import sys
import json
import struct
import tempfile
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[2]
MODELS = ROOT / 'dist' / 'models'
NAMES = ['Yize', 'Maiqi', 'Archipelago']
CLIPS = {'Idle', 'Walk', 'Run', 'Jump', 'Cast', 'Wave', 'Cheer', 'Dance', 'Think', 'Bow'}


def validate_glb(path, student):
    with path.open('rb') as f:
        magic, version, size, length, kind = struct.unpack('<4sIII4s', f.read(20))
        if (magic, version, size, kind) != (b'glTF', 2, path.stat().st_size, b'JSON'):
            raise ValueError(f'{path}: invalid GLB')
        data = json.loads(f.read(length))
    if not data.get('meshes') or data.get('cameras'):
        raise ValueError(f'{path}: check game mesh selection')
    if student:
        clips = {a['name'] for a in data.get('animations', [])}
        if not CLIPS <= clips or not data.get('skins'):
            raise ValueError(f'{path}: missing skeleton or motion clips {CLIPS-clips}')
    for elem in data.get('buffers', []) + data.get('images', []):
        if 'uri' in elem and not elem['uri'].startswith('data:'):
            raise ValueError(f'{path}: unexpected external file')


def process(name, check_only):
    source = ROOT / 'art' / 'blender' / (name + '.blend')
    bpy.ops.wm.open_mainfile(filepath=str(source), load_ui=False, use_scripts=False)
    scene = bpy.context.scene
    if not scene.camera or bpy.data.libraries:
        raise ValueError(f'{name}: expected an active camera and self-contained project')
    student = name != 'Archipelago'
    meshes = []
    for obj in scene.objects:
        if obj.type != 'MESH':
            continue
        if any(col.name.startswith('90 ·') for col in obj.users_collection):
            continue
        if not obj.data.polygons:
            raise ValueError(f'{obj.name}: empty mesh')
        meshes.append(obj)
    if not meshes:
        raise ValueError(f'{name}: missing meshes')
    selected = meshes.copy()
    if student:
        rig = scene.objects[name]
        if rig.type != 'ARMATURE' or not CLIPS <= {t.name for t in rig.animation_data.nla_tracks}:
            raise ValueError(f'{name}: keep the rig and all ten NLA tracks')
        rig.animation_data.action = None
        selected.append(rig)
    scene.frame_set(1)
    bpy.context.view_layer.update()
    dest = MODELS / (name + '.glb')
    print(f'{source.name}: {len(meshes)} meshes, {len(bpy.data.materials)} materials, '
          f'{len(bpy.data.actions)} actions, camera {scene.camera.name}')
    if check_only:
        validate_glb(dest, student)
        return
    bpy.ops.object.select_all(action='DESELECT')
    for obj in selected:
        obj.hide_set(False)
        obj.hide_select = False
        obj.select_set(True)
        if not obj.select_get():
            raise ValueError(f'{obj.name}: make the object and collection selectable before export')
    MODELS.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=MODELS) as tmp:
        path = Path(tmp) / dest.name
        bpy.ops.export_scene.gltf(filepath=str(path), use_selection=True, export_format='GLB',
            export_yup=True, export_animations=student, export_animation_mode='NLA_TRACKS',export_anim_slide_to_zero=True,
            export_force_sampling=True, export_skins=True,
            export_texcoords=any(m.data.uv_layers for m in meshes))
        validate_glb(path, student)
        path.replace(dest)
        print(f'Updated {dest.name}')


args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
check = '--check' in args
for name in [arg for arg in args if arg != '--check'] or NAMES:
    if name not in NAMES:
        raise ValueError(f'Choose from {NAMES}')
    process(name, check)
print('All selected assets passed.')
