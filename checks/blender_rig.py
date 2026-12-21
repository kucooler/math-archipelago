"""Run on a fresh, read-only load of the actual artist file in Blender 4.5."""

import bpy

objects = bpy.data.objects
assert not any("Cape" in o.name for o in objects)
assert not any(o.name.endswith("Far") for o in objects)


def points(mesh):
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    posed = mesh.evaluated_get(graph)
    return [v.co.copy() for v in posed.data.vertices]


for key, size in (("iz", 24), ("mq", 28)):
    rig = objects[key + "Rig"]
    assert rig.type == "ARMATURE" and len(rig.pose.bones) == size
    assert rig.data.pose_position == "POSE"
    for mesh in [o for o in objects if o.name.startswith(key + "_")]:
        assert mesh.parent == rig and mesh.find_armature() == rig
        assert all(
            abs(sum(g.weight for g in v.groups) - 1) < 0.001 for v in mesh.data.vertices
        )
    for joint, part in (("ShinL", "BootL"), ("ElbowR", "ForeR")):
        bone = rig.pose.bones[key + "_" + joint]
        mesh = objects[key + "_" + part]
        original = points(mesh)
        bone.rotation_mode = "XYZ"
        bone.rotation_euler.x = 0.59
        posed = points(mesh)
        movement = max((p - q).length for p, q in zip(posed, original))
        print(key, joint, "peak deformation", round(movement, 4))
        assert movement > 0.10
        bone.rotation_euler.x = 0
        assert max((p - q).length for p, q in zip(points(mesh), original)) < 1e-4
