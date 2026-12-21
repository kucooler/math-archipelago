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
# Decimate distant body parts, on export copies. The editable
# scene has no duplicate figures. All pivots and silhouette anchors are shared.
for o in list(bpy.context.scene.objects):
    part = o.name.split("_", 1)[-1]
    if (
        o.type != "MESH"
        or not o.name.startswith(("iz_", "mq_"))
        or part
        in {
            "Eyes",
            "Laugh",
            "Grin",
            "Blink",
        }
    ):
        continue
    dup = o.copy()
    dup.name = o.name + "Far"
    dup.data = o.data.copy()
    bpy.context.scene.collection.objects.link(dup)
    mod = dup.modifiers.new(name="Walking distance", type="DECIMATE")
    mod.ratio = {
        "Locks": 0.167,
        "Skin": 0.198,
        "ArmL": 0.37,
        "ArmR": 0.37,
        "Jacket": 0.4,
        "KneeR": 0.389,
        "KneeL": 0.389,
        "Skirt": 0.365,
        "Braid": 0.371,
    }.get(part, 0.356)
    bpy.context.view_layer.objects.active = dup
    bpy.ops.object.modifier_move_to_index(modifier=mod.name, index=0)
    bpy.ops.object.modifier_apply(modifier=mod.name)
# The library displays the siblings side by side. Export both in actor space.
for rig in ("izRig", "mqRig"):
    bpy.data.objects[rig].location.x = 0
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
    sum(
        len(o.data.loop_triangles)
        for o in bpy.context.scene.objects
        if o.type == "MESH"
    ),
    "triangles across all levels and expressions",
)
