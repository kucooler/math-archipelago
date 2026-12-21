"""Small surface modelling vocabulary. Keeping rings and sweeps as quads makes
the generated Blender file suitable for editing and subdivision."""

import bpy, random
from mathutils import Vector as V, Euler
from math import sin, cos, sqrt, pi, exp, atan2, tau, floor, ceil
from functools import lru_cache

R = random.Random(29)
S = (-1, 1)


def clamp(x):
    return min(1, max(0, x))


def mix(a, b, x):
    return a + (b - a) * x


@lru_cache(None)
def rgb(hex):
    return tuple(((hex >> i) & 255) / 255 for i in [16, 8, 0])


def color(c):
    return rgb(c) if type(c) == int else c


def tint(c, k):
    return tuple(clamp(a * k) for a in color(c))


def blend(a, b, k):
    return tuple(mix(x, y, clamp(k)) for x, y in zip(color(a), color(b)))


def lerp(points, x):
    i = min(len(points) - 2, max(0, x.__floor__()))
    return mix(points[i], points[i + 1], clamp(x - i))


def bez(points, t):
    p = [V(v) for v in points]
    while len(p) > 1:
        p = [a.lerp(b, t) for a, b in zip(p, p[1:])]
    return p[0]


def cat(points, t):
    x = t * (len(points) - 1)
    i = min(len(points) - 2, int(x))
    s = x - i
    a, b, c, d = [
        V(points[max(0, min(j, len(points) - 1))]) for j in (i - 1, i, i + 1, i + 2)
    ]
    return b + 0.5 * s * (
        (c - a) + s * ((2 * a - 5 * b + 4 * c - d) + s * (3 * (b - c) + d - a))
    )


pos, faces, paint, smooth = [], [], [], []


def start(prefix, offset=(0, 0, 0)):
    global key, origin, collection
    flush()
    key = prefix
    origin = offset
    collection = bpy.data.collections.new(key)
    bpy.context.scene.collection.children.link(collection)


def flush():
    if not pos:
        return
    n = key + "_" + part
    m = bpy.data.meshes.new(n)
    m.from_pydata(pos, [], faces)
    m.polygons.foreach_set("use_smooth", smooth)
    c = m.color_attributes.new(name="Paint", type="BYTE_COLOR", domain="POINT")
    c.data.foreach_set("color_srgb", paint)
    m.color_attributes.active_color = c
    m.update()
    o = bpy.data.objects.new(n, m)
    collection.objects.link(o)
    x, y, z = origin
    o.location = (x, -z, y)
    pos.clear()
    faces.clear()
    paint.clear()
    smooth.clear()


def piece(name):
    global part
    flush()
    part = name


def pt(p, c):
    x, y, z = p
    pos.append((x, -z, y))
    paint.extend(color(c))
    paint.append(1.0)


def poly(idx, soft=True):
    faces.append(idx)
    smooth.append(soft)


def grid(n, m, fn, loop=False, reverse=False, soft=True):
    k = len(pos)
    cols = n if loop else n + 1
    for j in range(m + 1):
        for i in range(cols):
            pt(*fn(i / n, j / m))
    for j in range(m):
        for i in range(n):
            a = k + j * cols + i
            b = k + j * cols + (i + 1) % cols
            f = (a, b, b + cols, a + cols)
            poly(f[::-1] if reverse else f, soft)


def sph(c, p, r, n=10, m=6, angles=(0, 0, 0), shade=0.11):
    mat = Euler(angles).to_matrix()
    P = V(p)

    def fn(u, v):
        a = tau * u
        b = (v - 0.5) * (pi - 0.004)
        return P + mat @ V(
            (r[0] * sin(a) * cos(b), r[1] * sin(b), r[2] * cos(a) * cos(b))
        ), tint(c, 1 - (1 - v) * shade)

    grid(n, m, fn, True)


def loft(c, rings, n=20, fold=None, soft=True):
    # y, width, depth, centre z, centre x, individual ring shade
    def vertex(u, v):
        i = round(v * (len(rings) - 1))
        y, x, z, d, b, k = list(rings[i]) + [0, 0, 1][len(rings[i]) - 3 :]
        a = tau * u
        w = 1
        if fold:
            w, h, t = fold(a, v, i)
            k *= t
            y += h
        return (b + x * sin(a) * w, y, d + z * cos(a) * w), tint(c, k)

    grid(n, len(rings) - 1, vertex, True, soft=soft)


def tube(c, points, r, n=7, flat=1, axis=(0, 0, 1), soft=True, cap=False):
    pts = [V(v) for v in points]
    rows = []
    for i, p in enumerate(pts):
        t = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        d = V(axis).cross(t)
        if d.length < 0.001:
            d = V((0, 1, 0)).cross(t)
        d.normalize()
        if i and d.dot(rows[-1][1]) < 0:
            d.negate()
        rows.append((p, d, d.cross(t)))
    off = len(pos)

    def surface(u, v):
        i = round(v * (len(rows) - 1))
        p, d, h = rows[i]
        size = r[i] if isinstance(r, list) else r
        return p + (d * sin(tau * u) + flat * h * cos(tau * u)) * size, c(
            u, v
        ) if callable(c) else c

    grid(n, len(rows) - 1, surface, True, soft=soft)
    if cap:
        poly(tuple(range(off, off + n))[::-1], False)
        poly(tuple(range(len(pos) - n, len(pos))), False)


def stroke(c, pts, r=0.003, n=5, steps=9, flat=1, axis=(0, 0, 1), tip=False):
    tube(
        c,
        [bez(pts, i / steps) for i in range(steps + 1)],
        [r * (0.04 + 0.96 * abs(sin(pi * i / steps)) ** 0.6) for i in range(steps + 1)]
        if tip
        else r,
        n,
        flat,
        axis,
    )


def bar(c, p, q, r=0.05, t=1, n=7):
    tube(c, [p, q], [r, r * t], n, cap=True)


def box(c, p, r, angles=(0, 0, 0), chamfer=0):
    mat = Euler(angles).to_matrix()
    P = V(p)
    x, y, z = [a / 2 for a in r]
    b = min(x, y, z, chamfer)
    if not b:
        outline = [(-x, z), (x, z), (x, -z), (-x, -z)]
    else:
        outline = [
            (-x + b, z),
            (x - b, z),
            (x, z - b),
            (x, -z + b),
            (x - b, -z),
            (-x + b, -z),
            (-x, -z + b),
            (-x, z - b),
        ]
    k = len(pos)
    l = len(outline)
    for j in S:
        for a, d in outline:
            pt(P + mat @ V((a, j * y, d)), tint(c, 1 if j == 1 else 0.91))
    for i in range(l):
        a = k + i
        d = k + (i + 1) % l
        poly((a, d, d + l, a + l), False)
    poly(tuple(range(k, k + l))[::-1], False)
    poly(tuple(range(k + l, k + l * 2)), False)


def band(c, p, q, w, d, angle=0):
    P = V(p)
    Q = V(q)
    v = Q - P
    box(
        c,
        (P + Q) * 0.5,
        (v.length, w, d),
        (angle, -atan2(v.z, v.x), atan2(v.y, sqrt(v.x * v.x + v.z * v.z))),
    )
