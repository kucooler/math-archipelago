"""Run with Blender 4.5 --background --factory-startup --python workshop/build.py.
Model in game metres, with Y up, local +Z facing the viewer. Each named mesh
is a deforming part or a reusable village asset. All pigments are vertex paint.
"""

from pathlib import Path
import sys, bpy

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "workshop"))
from sculpt import *
from travellers import traveller
from armature import skin

bpy.ops.wm.read_factory_settings(use_empty=True)
for i, key in enumerate(("iz", "mq")):
    start(key, (-0.61 + 1.24 * i, 0, 0))
    traveller(i == 1)
    flush()
    for o in bpy.data.collections[key].objects:
        if o.name.split("_")[1] in (
            "Skin",
            "Eyes",
            "Blink",
            "Grin",
            "Laugh",
            "Locks",
            "Braid",
        ):
            o.location.z += 1.744
        if o.name.endswith(("Blink", "Laugh")):
            o.hide_set(True)
    skin(key, -0.61 + 1.24 * i)
from buildings import town

town()
flush()
bpy.context.scene.render.engine = "BLENDER_EEVEE_NEXT"
bpy.context.preferences.filepaths.save_version = 0
# Solid vertex paint also works on a Mac without the game shaders.
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            sh = area.spaces.active.shading
            sh.color_type = "VERTEX"
            sh.show_cavity = True
            area.spaces.active.overlay.show_overlays = False
m = bpy.data.materials.new("Creekwind pigments")
m.use_nodes = True
vc = m.node_tree.nodes.new("ShaderNodeVertexColor")
vc.layer_name = "Paint"
m.node_tree.links.new(
    vc.outputs[0], m.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
)
for o in bpy.context.scene.objects:
    if o.type == "MESH":
        o.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(
    filepath=str(root / "workshop" / "Creekwind.blend"), compress=True
)
import export_game
