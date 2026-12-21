"""Export an open, edited Creekwind.blend to the game, without saving the LOD copies."""

from pathlib import Path
import bpy

out = Path(__file__).resolve().parents[1] / "public" / "assets"
required = {
    "iz_Locks",
    "iz_Skin",
    "mq_Locks",
    "mq_Skin",
    "hamlet_Oak",
    "hamlet_Home",
    "hamlet_HillFarm",
    "hamlet_Bridge",
}
absent = required - set(bpy.context.scene.objects.keys())
if absent:
    raise ValueError("Missing Creekwind objects: " + ", ".join(sorted(absent)))
# Decimate only the distant portrait parts, on export copies. The editable
# scene has no duplicate figures. All pivots and silhouette anchors are shared.
for o in list(bpy.context.scene.objects):
    if not o.name.endswith(("_Skin", "_Locks")):
        continue
    dup = o.copy()
    dup.name = o.name + "Far"
    dup.data = o.data.copy()
    bpy.context.scene.collection.objects.link(dup)
    mod = dup.modifiers.new(name="Walking distance", type="DECIMATE")
    mod.ratio = 0.316 if o.name.endswith("_Locks") else 0.34
    bpy.context.view_layer.objects.active = dup
    bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.export_scene.gltf(
    filepath=str(out / "summer.glb"),
    export_format="GLB",
    export_materials="NONE",
    export_vertex_color="ACTIVE",
    export_active_vertex_color_when_no_material=True,
    export_animations=False,
    export_texcoords=False,
    export_cameras=False,
)
print(
    "Creekwind",
    len(bpy.context.scene.objects),
    "meshes",
    sum(len(o.data.loop_triangles) for o in bpy.context.scene.objects),
    "triangles",
)
