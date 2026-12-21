"""Rest joints and skin weights. Coordinates use metres in the unscaled Y-up rig."""

import bpy
from mathutils import Matrix


def ease(a, b, x):
    u = min(1, max(0, (x - a) / (b - a)))
    return u * u * (3 - 2 * u)


def skin(key, x):
    col = bpy.data.collections[key]
    pieces = list(col.objects)
    rig = bpy.data.armatures.new(key + "Rig")
    obj = bpy.data.objects.new(key + "Rig", rig)
    col.objects.link(obj)
    obj.location.x = x
    obj.show_in_front = True
    rig.display_type = "STICK"
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")

    def joint(name, parent, start, end):
        def coords(p):
            return p[0], -p[2], p[1]

        bone = rig.edit_bones.new(key + "_" + name)
        bone.head = coords(start)
        bone.tail = coords(end)
        if parent:
            bone.parent = rig.edit_bones[key + "_" + parent]
            bone.use_connect = (bone.head - bone.parent.tail).length < 0.0001

    joint("Pelvis", None, (0, 0.89, 0), (0, 1.019, 0))
    joint("Spine", "Pelvis", (0, 1.019, 0), (0, 1.209, 0))
    joint("Chest", "Spine", (0, 1.209, 0), (0, 1.453, 0))
    joint("Neck", "Chest", (0, 1.453, 0), (0, 1.602, 0))
    joint("Head", "Neck", (0, 1.602, 0), (0, 1.995, 0))
    joint("Pack", "Chest", (0, 1.29, -0.159), (0, 1.02, -0.236))
    for sign, side in [(-1, "L"), (1, "R")]:
        a = 0.109 * sign
        b = 0.243 * sign
        joint("Collar" + side, "Chest", (sign * 0.056, 1.386, 0), (b, 1.373, 0))
        joint("Upper" + side, "Collar" + side, (b, 1.373, 0), (b, 1.09, 0))
        joint("Elbow" + side, "Upper" + side, (b, 1.09, 0), (b, 0.867, 0))
        joint("Wrist" + side, "Elbow" + side, (b, 0.867, 0), (b, 0.766, 0.024))
        joint("Fingers" + side, "Wrist" + side, (b, 0.766, 0.024), (b, 0.685, 0.044))
        joint("Hip" + side, "Pelvis", (a, 0.89, 0), (a, 0.465, 0))
        joint("Shin" + side, "Hip" + side, (a, 0.465, 0), (a, 0.165, 0))
        joint("Foot" + side, "Shin" + side, (a, 0.165, 0), (a, 0.057, 0.111))
        joint("Toe" + side, "Foot" + side, (a, 0.057, 0.111), (a, 0.047, 0.197))
    if key == "mq":
        ends = [
            (0, 1.645, -0.204),
            (0, 1.399, -0.29),
            (0, 1.194, -0.313),
            (0, 0.967, -0.34),
        ]
        for i in range(3):
            joint(
                "Plait" + str(i),
                "Head" if i == 0 else "Plait" + str(i - 1),
                ends[i],
                ends[i + 1],
            )
        joint("Hem", "Pelvis", (0, 1.042, 0), (0, 0.554, 0))
    bpy.ops.object.mode_set(mode="OBJECT")

    def weights(part, p):
        px, z, y = p
        z = -z

        def pair(a, b, k):
            return [(a, 1 - k), (b, k)]

        s = part[-1]
        if part == "Jacket":
            if y < 1.089:
                return pair("Pelvis", "Spine", ease(0.945, 1.089, y))
            if y < 1.302:
                return pair("Spine", "Chest", ease(1.089, 1.302, y))
            if abs(px) > 0.14:
                return pair(
                    "Chest",
                    "Collar" + ("R" if px > 0 else "L"),
                    0.64 * ease(0.14, 0.25, abs(px)),
                )
            return pair("Chest", "Neck", ease(1.414, 1.569, y))
        if part.startswith("Arm"):
            if y > 1.262:
                return pair("Upper" + s, "Collar" + s, 0.51 * ease(1.267, 1.467, y))
            return pair("Upper" + s, "Elbow" + s, 0.42 * (1 - ease(1.047, 1.157, y)))
        if part.startswith("Fore"):
            if y > 1.001:
                return pair("Elbow" + s, "Upper" + s, 0.8 * ease(1.004, 1.158, y))
            if y > 0.803:
                return pair("Wrist" + s, "Elbow" + s, ease(0.827, 0.925, y))
            return pair("Fingers" + s, "Wrist" + s, ease(0.716, 0.782, y))
        if part.startswith(("Thigh", "Knee")):
            if y > 0.735:
                return pair("Hip" + s, "Pelvis", ease(0.787, 0.961, y))
            if y < 0.298:
                return pair("Foot" + s, "Shin" + s, ease(0.139, 0.249, y))
            return pair("Shin" + s, "Hip" + s, ease(0.375, 0.55, y))
        if part.startswith("Boot"):
            if y > 0.136:
                return pair("Foot" + s, "Shin" + s, 0.44 * ease(0.139, 0.235, y))
            return pair("Foot" + s, "Toe" + s, ease(0.074, 0.16, z))
        if part == "Braid":
            if y > 1.527:
                return pair("Plait0", "Head", ease(1.549, 1.708, y))
            if y > 1.292:
                return pair("Plait1", "Plait0", ease(1.312, 1.49, y))
            return pair("Plait2", "Plait1", ease(1.118, 1.273, y))
        if part == "Skirt":
            return pair("Hem", "Pelvis", ease(0.83, 1.006, y))
        if part == "Satchel":
            return [("Pack", 1)]
        return [("Head", 1)]

    for o in pieces:
        part = o.name.split("_", 1)[1]
        o.data.transform(Matrix.Translation((0, 0, o.location.z)))
        o.location = (0, 0, 0)
        o.parent = obj
        groups = {}
        for v in o.data.vertices:
            for name, w in weights(part, v.co):
                if w <= 0.00001:
                    continue
                if name not in groups:
                    groups[name] = o.vertex_groups.new(name=key + "_" + name)
                groups[name].add([v.index], w, "REPLACE")
        mod = o.modifiers.new("Deform", "ARMATURE")
        mod.object = obj
