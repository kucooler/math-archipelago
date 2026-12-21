"""Village kit. One painted mesh per reusable structure, with the waterwheel
kept in its own local frame. The arched deck follows shared walk heights."""

from sculpt import *

post = 0x76492F
raw = 0xB98050
wood = 0x975D3B
edge = 0xCF9663
shadow = 0x4E3329
brass = 0xE4A54D
trim = 0xFFDF91
cream = 0xFFECC7
blue = 0x326C93
stone = 0xB5A590
metal = 0x403737


def jitter(col, amount=0.16):
    return tint(col, 1 + R.uniform(-amount, amount))


def ring(c, x, y, z, r, w, d, n=24):
    for j in range(n):
        a = tau * j / n
        box(
            c,
            (x + r * sin(a), y + r * cos(a), z),
            ((r + w * 0.22) * tau / n, w, d),
            (0, 0, -a),
        )


def lantern(x, y, z):
    box(metal, (x, y + 0.26, z - 0.21), (0.073, 0.08, 0.58))
    bar(metal, (x, y + 0.26, z), (x, y + 0.087, z), 0.021)
    for h, w, c in [(0.083, 0.32, metal), (-0.298, 0.228, metal), (0.125, 0.216, post)]:
        box(c, (x, y + h, z), (w, 0.055, w), chamfer=0.02)
    box(trim, (x, y - 0.113, z), (0.201, 0.372, 0.201))
    for a in S:
        for b in S:
            bar(
                metal,
                (x + 0.124 * a, y + 0.074, z + 0.124 * b),
                (x + 0.096 * a, y - 0.285, z + 0.096 * b),
                0.017,
                1,
                4,
            )


def shingle(s, x, y, z, pigment):
    # A folded clay tile. The exposed lip rounds off at the corners. The
    # shared backing board closes the underside, so omit all hidden faces.
    def surface(u, v):
        side = abs(2 * u - 1)
        run = (-0.233, 0.207 - 0.033 * side**4, 0.209 - 0.033 * side**4)[round(v * 2)]
        drop = 0.075 if v == 1 else 0
        ridge = 0.032 * (1 - side**2) - 0.011 * side**6
        p = (
            x + s * run * 0.831,
            y + 0.029 - 0.56 * run + ridge - drop,
            z + 0.419 * (u - 0.5),
        )
        return p, tint(
            pigment, (1 if v == 0 else 1.13 if v == 0.5 else 0.53) - 0.15 * side**3
        )

    grid(4, 2, surface, reverse=s < 0, soft=False)


def doorway(first):
    # The village kit uses two metres to one layout unit. Keep the large
    # timber shell and fit a human-sized doorway and joinery into the bay.
    for k in range(first, len(pos)):
        x, z, y = pos[k]
        pos[k] = (x * 0.536, z, y * 0.444)


def house(detail):
    box(cream, (0, 1.75, 0), (6, 3.54, 4))
    box(stone, (0, 0.17, 0), (6.14, 0.4, 4.12))
    grid(
        1, 1, lambda u, v: (((u - 0.5) * 6 * (1 - 0.999 * v), 3.5 + v * 2.39, 2), cream)
    )
    grid(
        1,
        1,
        lambda u, v: (((u - 0.5) * 6 * (1 - 0.999 * v), 3.5 + v * 2.39, -2), cream),
        reverse=True,
    )
    for s in S:
        for a in S:
            box(post, (a * 2.935, 1.804, 2 * s), (0.2, 3.67, 0.193))
            box(wood, (a * 1.249, 1.89, 2 * s), (0.147, 3.24, 0.14))
            band(
                post,
                (a * 1.28, 2.32, 2.014 * s),
                (a * 2.13, 3.4, 2.014 * s),
                0.109,
                0.125,
            )
            band(
                wood,
                (a * 0.732, 3.56, 2.018 * s),
                (a * 1.59, 4.536, 2.018 * s),
                0.111,
                0.138,
            )
            if a < 0:
                continue
            for z in [-1.125, 0, 1.125]:
                box(post, (s * 3, 1.77, z), (0.14, 3.49, 0.158))
            box(wood, (s * 2.995, 3.47, 0), (0.182, 0.239, 5.11))
            box(post, (s * 2.995, 0.51, 0), (0.135, 0.18, 4.15))
            for z in [-0.58, 0.58]:
                box(blue, (s * 3, 1.819, z), (0.086, 1.34, 0.819))
                for y in [1.157, 1.78, 2.498]:
                    box(post, (s * 3.044, y, z), (0.128, 0.079, 0.947))
        for y in [0.51, 3.469]:
            box(post, (0, y, s * 2), (6.1, 0.214, 0.195))
        box(wood, (0, 5.22, s * 2), (0.192, 1.37, 0.17))
        # Main roof and terracotta courses, including the cast edge under each row.
        slope = 0.781
        theta = atan2(slope, 1)
        box(0x893C2A, (1.772 * s, 4.682, 0), (4.5, 0.19, 5.06), (0, 0, -s * theta))
        for f in S:
            box(
                post,
                (1.77 * s, 4.538, 2.493 * f),
                (4.641, 0.218, 0.173),
                (0, 0, -s * theta),
            )
            box(
                raw,
                (1.77 * s, 4.63, 2.582 * f),
                (4.634, 0.086, 0.106),
                (0, 0, -s * theta),
            )
        if detail:
            for j in range(11):
                for i in range(12):
                    x = (0.16 + j * 0.322) * s
                    y = 6.191 - slope * abs(x) + R.uniform(-0.021, 0.018)
                    shingle(
                        s,
                        x,
                        y,
                        -2.37 + i * 0.429 + 0.057 * (j % 2),
                        jitter(R.choice([0xC15836, 0xE17A47, 0xDA6643]), 0.083),
                    )
            for i in range(10):
                x = 3.179 * s
                box(
                    wood,
                    (x, 3.436, -2.26 + i * 0.51),
                    (0.737, 0.151, 0.105),
                    (0, 0, -s * theta),
                )
        else:
            box(
                0xD46437, (1.772 * s, 4.798, 0), (4.56, 0.118, 5.23), (0, 0, -s * theta)
            )
    bar(0xBA502C, (0, 6.1, -2.678), (0, 6.1, 2.69), 0.2, 1, 10)
    for level in range(9 if detail else 1):
        box(
            jitter(stone),
            (1.934, 4.348 + 0.231 * level, -0.48),
            (0.671, 0.224 if detail else 3.94, 0.764),
            chamfer=0.064,
        )
    box(post, (1.934, 6.28, -0.48), (0.766, 0.16, 0.867))
    box(stone, (1.934, 6.48, -0.48), (0.891, 0.137, 0.971), chamfer=0.061)
    for x, y, k in [(-2.09, 1.74, 1), (2.09, 1.74, 1), (0, 4.257, 0.908)]:
        for w, h, d, z, c in [
            (1.22, 1.47, 0.119, 2.063, shadow),
            (1.049, 1.278, 0.09, 2.118, raw),
            (0.938, 1.183, 0.08, 2.155, 0x426078),
            (0.053, 1.21, 0.068, 2.217, edge),
            (1.042, 0.062, 0.072, 2.216, raw),
            (1.41, 0.119, 0.49, 2.197, post),
        ]:
            box(c, (x, y - (0.723 * k if w == 1.41 else 0), z), (w * k, h * k, d))
        for s in S:
            box(
                0x688499,
                (x + s * 0.229 * k, y + 0.254 * k, 2.199),
                (0.352 * k, 0.45 * k, 0.017),
            )
            if detail:
                for j in range(3):
                    box(
                        jitter(blue),
                        (x + s * (0.665 + 0.092 * j) * k, y, 2.128),
                        (0.087 * k, 1.36 * k, 0.1),
                    )
                for j in S:
                    box(
                        0x44383A,
                        (x + s * 0.758 * k, y + j * 0.479 * k, 2.184),
                        (0.342, 0.055, 0.065),
                    )
        if detail:
            box(wood, (x, y - 0.663 * k, 2.398), (1.2, 0.298, 0.322), chamfer=0.067)
            for j in S:
                box(edge, (x, y - 0.661 * k + 0.098 * j, 2.562), (1.236, 0.045, 0.052))
            # Dense flowers are instanced at runtime. Keep the wood slats,
            # fasteners and a low volume of foliage for oblique angles.
            for j in range(8):
                box(
                    jitter(raw),
                    (x + (j - 3.5) * 0.14, y - 0.653 * k, 2.578),
                    (0.133, 0.183, 0.05),
                )
            for j in S:
                box(metal, (x + j * 0.464, y - 0.682 * k, 2.611), (0.045, 0.39, 0.029))
                box(metal, (x + j * 0.464, y - 0.875 * k, 2.369), (0.055, 0.048, 0.519))
                sph(
                    jitter(0x548235),
                    (x + 0.296 * j, y - 0.477 * k, 2.421),
                    (0.321, 0.091, 0.18),
                    6,
                    3,
                )
    # Second storey, balcony rails, stud work and an inset light over the porch.
    for side in S:
        z = side * 2.098
        box(post, (0, 1.576, z), (6.144, 0.119, 0.111))
        for i in [-2, -1, 0, 1, 2]:
            x = i * 0.956
            if i == 0 or side < 0:
                box(post, (x, 2.456, z), (0.692, 0.961, 0.15))
                box(0x466985, (x, 2.456, z + side * 0.082), (0.55, 0.815, 0.036))
                box(raw, (x, 2.456, z + side * 0.111), (0.034, 0.807, 0.032))
                box(edge, (x, 2.512, z + side * 0.11), (0.542, 0.033, 0.033))
                box(wood, (x, 1.973, z), (0.794, 0.066, 0.27))
        for q in S:
            for a in [-1, 1]:
                box(post, (q * 3.031, 1.589, a * 0.977), (0.102, 0.117, 2.057))
                for i in range(3):
                    box(
                        raw,
                        (q * 3.02, 2.559, a * (0.18 + i * 0.631)),
                        (0.083, 1.87, 0.059),
                    )
        if side < 0:
            for x in [-2, 0, 2]:
                box(raw, (x, 0.869, z), (0.833, 0.728, 0.15))
                box(0x4B657B, (x, 0.869, z - 0.08), (0.731, 0.627, 0.04))
                box(edge, (x, 0.869, z - 0.112), (0.033, 0.647, 0.027))
    box(wood, (0, 1.587, 2.379), (2.375, 0.088, 0.749))
    for j in range(13):
        box(jitter(blue), (j * 0.174 - 1.044, 1.641, 2.393), (0.17, 0.065, 0.821))
    for side in S:
        x = side * 0.979
        box(wood, (x, 0.764, 2.594), (0.112, 1.572, 0.106))
        box(stone, (x, 0.149, 2.594), (0.192, 0.318, 0.197))
        band(wood, (x, 1.128, 2.594), (x * 0.593, 1.521, 2.594), 0.069, 0.072)
    for y in [1.969, 2.328]:
        box(raw, (0, y, 2.469), (1.528, 0.045, 0.06))
    for j in range(11):
        box(wood, (0.142 * j - 0.71, 2.15, 2.469), (0.026, 0.37, 0.033))
    box(post, (0, 1.894, 2.261), (1.583, 0.129, 0.531))
    first = len(pos)
    # Round-headed blue door, recessed diamond glazing, strap hinges and brass knocker.
    box(shadow, (0, 1.087, 2.05), (1.72, 2.174, 0.163))
    for j in range(11):
        x = (j - 5) * 0.14
        h = 1.941 + sqrt(0.78**2 - x * x)
        box(jitter(blue, 0.085), (x, h / 2, 2.146), (0.138, h, 0.113))
    for s in S:
        box(post, (s * 0.866, 0.991, 2.152), (0.179, 2, 0.254))
    for j in range(13):
        a = (j - 6) * pi / 13
        box(
            jitter(post),
            (0.864 * sin(a), 1.959 + 0.864 * cos(a), 2.159),
            (0.222, 0.191, 0.266),
            (0, 0, -a),
        )
    box(stone, (0, 0.079, 2.516), (3.173, 0.158, 0.868), chamfer=0.068)
    doorway(first)
    if not detail:
        return
    for s in S:
        # Recessed side panes and pale slivers of reflected sky.
        for z in (-0.58, 0.58):
            box(0x45617A, (s * 3.044, 1.812, z), (0.044, 1.217, 0.731))
            for i in S:
                box(raw, (s * 3.07, 1.817, z + i * 0.371), (0.073, 1.331, 0.06))
                box(0x799FBA, (s * 3.067, 2.146, z + i * 0.172), (0.027, 0.519, 0.277))
            box(edge, (s * 3.076, 1.839, z), (0.069, 1.234, 0.046))
        for i in range(8):
            z = -1.883 + i * 0.529
            x = s * 3.03
            band(wood, (x, 2.91, z), (s * 3.52, 3.448, z), 0.112, 0.112)
        for i in range(5):
            box(
                jitter(stone),
                (1.934, 4.75 + i * 0.364, -0.49 + s * 0.396),
                (0.701, 0.042, 0.041),
            )
    first = len(pos)
    lantern(1.226, 2.715, 2.599)
    for y in [0.432, 1.225]:
        box(metal, (0, y, 2.208), (1.48, 0.088, 0.066))
        for x in [-0.66, -0.57, 0.582, 0.666]:
            sph(brass, (x, y, 2.246), (0.021, 0.021, 0.019), 5, 3)
    for k, col, z in [(0.573, raw, 2.218), (0.486, 0x72AEC3, 2.234)]:
        box(col, (0, 1.87, z), (k, k, 0.041), (0, 0, 0.7854))
    for s in S:
        box(post, (0, 1.87, 2.261), (0.468, 0.032, 0.022), (0, 0, 0.7854 * s))
    ring(brass, 0.526, 1.056, 2.282, 0.113, 0.028, 0.049, 16)
    sph(brass, (0.526, 1.165, 2.266), (0.048, 0.058, 0.052))
    doorway(first)
    for i in range(12):
        if abs(i - 5.5) < 2:
            continue
        box(
            jitter(stone),
            (-2.75 + i * 0.5, 0.183, 2.013),
            (0.49, 0.337, 0.283),
            chamfer=0.072,
        )


def wheel():
    for s in S:
        z = 0.446 * s
        for r, w, d, c in [
            (1.787, 0.255, 0.159, wood),
            (1.931, 0.064, 0.166, shadow),
            (1.691, 0.074, 0.183, raw),
        ]:
            ring(c, 0, 0, z, r, w, d, 36)
        for j in range(12):
            a = tau * j / 12
            box(
                jitter(raw),
                (0.957 * sin(a), 0.957 * cos(a), z),
                (0.173, 1.875, 0.173),
                (0, 0, -a),
            )
            bar(
                metal,
                (1.781 * sin(a), 1.781 * cos(a), z),
                (1.781 * sin(a), 1.781 * cos(a), z + 0.155 * s),
                0.062,
                1,
                7,
            )
        bar(post, (0, 0, z), (0, 0, z + 0.112 * s), 0.454, 1, 16)
        ring(raw, 0, 0, z + 0.118 * s, 0.379, 0.041, 0.059, 18)
    for j in range(30):
        a = tau * j / 30
        box(
            jitter(wood),
            (1.905 * sin(a), 1.905 * cos(a), 0),
            (0.087, 0.456, 1.022),
            (0, 0, -a - 0.22),
        )
    bar(metal, (0, 0, -1.384), (0, 0, 0.667), 0.227, 1, 12)
    bar(raw, (0, 0, 0.669), (0, 0, 0.714), 0.139, 1, 12)


def bridge():
    def h(z):
        return 0.34 * cos(z * pi / 4)

    for j in range(19):
        z = (j - 9) * 0.24
        box(
            jitter(raw, 0.121),
            (0, h(z) - 0.08, z),
            (3.039, 0.16, 0.236),
            (0.267 * sin(z * pi / 4), 0, 0),
            0.025,
        )
    rail = len(pos)
    for s in S:
        x = 1.344 * s
        for k in range(5):
            z = (k - 2) * 1.038
            y = h(z)
            box(jitter(wood), (x, y + 0.313, z), (0.156, 1.293, 0.174), chamfer=0.028)
            box(edge, (x, y + 0.956, z), (0.195, 0.083, 0.211), chamfer=0.033)
            for yy in [0.385, 0.799]:
                bar(metal, (x - 0.094, y + yy, z), (x + 0.094, y + yy, z), 0.026, 1, 6)
        for level, size, c in [
            (0.8, 0.108, raw),
            (0.383, 0.095, wood),
            (-0.216, 0.242, post),
        ]:
            for j in range(10):
                z = (j - 5) * 0.429
                y = h(z) + level
                box(
                    c,
                    (x, h(z + 0.2145) + level, z + 0.2145),
                    (0.136, size, 0.457),
                    (0.267 * sin((z + 0.2145) * pi / 4), 0, 0),
                )

    for i in range(rail, len(pos)):
        x, z, y = pos[i]
        pos[i] = x, z, h(z) + (y - h(z)) * 0.59


def fence():
    for i in range(5):
        x = 1.71 + i * 1.53
        y = 1.347 if i < 2 else 0.916
        box(jitter(wood), (x, y * 0.5, 0), (0.204, y, 0.211), chamfer=0.034)
        box(raw, (x, y + 0.018, 0), (0.192, 0.052, 0.189), chamfer=0.026)
        if i:
            for k in [0.271, 0.769]:
                box(
                    jitter(raw),
                    (x - 0.765, k, 0.009),
                    (1.556, 0.15, 0.112),
                    (0.045, 0, 0.009),
                )
                bar(metal, (x, k, 0.098), (x, k, 0.126), 0.028, 1, 6)
    for i in range(9):
        x = 1.94 + i * 0.134
        h = 1.148 + 0.122 * cos((i - 4) * 0.414)
        box(
            jitter(raw),
            (x, h * 0.5 + 0.052, 0),
            (0.129, h - 0.137, 0.106),
            chamfer=0.016,
        )
    for j in range(6):
        x = 1.89 + 0.188 * j
        box(
            jitter(wood),
            (x, 1.045 + 0.116 * cos((j - 3) * 0.433), 0.081),
            (0.247, 0.108, 0.089),
            (0, 0, -0.216 * sin((j - 3) * 0.43)),
        )
    for j in range(3):
        # Rope turns on the sunflower gate and a hammered iron strap.
        bar(
            0xDBAC69,
            (3.24, 0.656 + 0.039 * j, 0),
            (3.24, 0.694 + 0.039 * j, 0),
            0.158,
            1,
            10,
        )
    for h in [0.367, 0.94]:
        box(metal, (3.089, h, 0.092), (0.341, 0.082, 0.073))
        for side in S:
            bar(
                brass,
                (3.089 + 0.113 * side, h, 0.116),
                (3.089 + 0.113 * side, h, 0.149),
                0.022,
                1,
                6,
            )
    x = 2.471
    y = 0.784
    for j in range(14):
        a = tau * j / 14
        sph(
            0xFFC85C,
            (x + 0.188 * sin(a), y + 0.188 * cos(a), 0.117),
            (0.038, 0.091, 0.034),
            6,
            4,
            (0, 0, -a),
        )
    sph(brass, (x, y, 0.126), (0.125, 0.127, 0.036))
    sph(post, (x, y, 0.146), (0.092, 0.094, 0.036))
    bar(edge, (x, 0.248, 0.113), (x, 0.62, 0.111), 0.024)
    for s in S:
        sph(
            brass,
            (x + 0.092 * s, 0.428, 0.119),
            (0.057, 0.145, 0.022),
            7,
            4,
            (0, 0, -0.752 * s),
        )


def stall(c):
    for s in S:
        for a in S:
            bar(
                wood,
                (s * 1.573, 0, a * 0.828),
                (s * 1.573, 2.74, a * 0.828),
                0.048,
                1,
                7,
            )
            sph(brass, (s * 1.573, 2.741, a * 0.828), (0.078, 0.102, 0.078), 6, 4)
        bar(post, (s * 1.573, 2.53, -0.866), (s * 1.573, 2.53, 0.866), 0.058)
        bar(raw, (-1.573, 2.53, s * 0.828), (1.573, 2.53, s * 0.828), 0.057)
    for x, z, w, d in [
        (0, 1.013, 1.794, 0.279),
        (0, -1.013, 1.794, 0.279),
        (1.794, 0, 0, 1.013),
        (-1.794, 0, 0, 1.013),
    ]:
        count = 9 if w else 5
        for i in range(count):
            color = c if i % 2 == 0 else 0xFFEAC4

            def edge(u):
                q = 2 * ((u + i) / count - 0.5)
                return (w * q if w else x, 2.486 + 0.179 * q * q, z if w else d * q)

            def canopy(u, v):
                a, y, b = edge(u)
                r = 1 - v * 0.995
                return (a * r, mix(y, 3.544, v) - 0.211 * sin(v * pi), b * r), tint(
                    color, 1 - 0.073 * sin(pi * u)
                )

            grid(4, 6, canopy)

            def fringe(u, v):
                a, y, b = edge(u)
                return (
                    a,
                    y - (1 - v) * (0.093 + 0.144 * abs(sin(pi * u)) ** 0.56),
                    b,
                ), tint(color, 0.9)

            grid(6, 1, fringe)
    table = len(pos)
    box(post, (0, 0.463, 0.361), (2.847, 0.882, 0.91))
    box(raw, (0, 0.943, 0.361), (3.136, 0.124, 1.019), chamfer=0.038)
    for i in range(14):
        box(jitter(wood), (-1.308 + i * 0.202, 0.461, 0.843), (0.196, 0.769, 0.077))
    box(c, (0.638, 0.574, 0.896), (0.858, 0.711, 0.017))
    for x in [-0.942, 0, 0.942]:
        loft(
            raw,
            [
                (1, 0.277, 0.277, 0.436, x),
                (1.253, 0.377, 0.377, 0.436, x),
                (1.28, 0.384, 0.384, 0.436, x),
                (1.291, 0.349, 0.349, 0.436, x),
            ],
            14,
            soft=False,
        )
        for j in range(8):
            a = j * tau / 7
            k = 0 if j == 7 else 0.221
            p = (x + k * sin(a), 1.337 + (0.13 if not k else 0), 0.437 + k * cos(a))
            sph(
                jitter(0xDA3924 if x < 0.5 else 0xFFBA33), p, (0.119, 0.12, 0.119), 7, 5
            )
            bar(post, p, (p[0] + 0.02, p[1] + 0.156, p[2]), 0.012, 1, 4)

    for i in range(table, len(pos)):
        x, z, y = pos[i]
        pos[i] = x, z, y * 0.501
    for y in [0.127, 0.406]:
        box(0xCF9663, (0, y, 0.901), (2.902, 0.023, 0.045))
    for s in S:
        for j in range(3):
            box(wood, (s * 1.57, 0.345 + j * 0.47, 0), (0.071, 0.054, 1.608))


def trunk():
    def bark(u, v):
        return tint(
            post, 0.791 + 0.21 * v + 0.176 * cos(u * 41 + v * 5) + 0.124 * sin(u * 63)
        )

    tube(
        bark,
        [
            (0, -0.23, 0),
            (-0.22, 0.487, 0.051),
            (0.08, 1.619, 0.04),
            (0.26, 2.532, -0.09),
            (-0.093, 3.488, -0.14),
            (0.628, 5.321, 0.012),
            (0.461, 7.1, 0.452),
        ],
        [1.635, 1.041, 0.819, 0.753, 0.528, 0.433, 0.125],
        19,
    )
    for j in range(12):
        a = j * tau / 12

        def pt(x, y, b=0):
            return (x * sin(a + b), y, x * cos(a + b))

        tube(
            bark,
            [
                pt(2.614, -0.197),
                pt(1.473, 0.241, 0.134),
                pt(0.819, 0.73),
                pt(0.553, 1.62, -0.315),
            ],
            [0.12, 0.33, 0.39, 0.124],
            8,
        )
        y = 1.733 + 0.62 * (j % 4)
        h = 3.917 + 0.831 * (j % 4)
        r = 4.856 - 0.393 * (j % 4)
        tube(
            bark,
            [
                (0.093, y, -0.123),
                pt(1.155, y + 0.874, -0.28),
                pt(1.744, h - 0.957, -0.116),
                pt(r - 0.985, h - 0.709, 0.145),
                pt(r, h + 0.09),
            ],
            [0.48, 0.392, 0.296, 0.202, 0.06],
            9,
        )
        for s in S:
            tube(
                bark,
                [
                    pt(1.745, h - 0.987, -0.116),
                    pt(2.952, h - 0.262, 0.225 * s),
                    pt(3.621, h + 0.591, 0.428 * s),
                ],
                [0.227, 0.142, 0.044],
                6,
            )
            tube(
                bark,
                [
                    pt(r - 0.99, h - 0.713, 0.145),
                    pt(r + 0.368, h - 0.526, 0.189 * s),
                    pt(r + 0.679, h - 0.062, 0.249 * s),
                ],
                [0.131, 0.07, 0.018],
                5,
            )


def hill_farm():
    # Fixed beyond the walkable slope. Only silhouette, glass, beams and
    # gables can be distinguished from the village, even at full zoom.
    box(cream, (0, 1.52, 0), (6, 4, 4))
    box(wood, (0, 3.425, 0), (6.15, 0.232, 4.143))
    box(stone, (1.934, 4.692, -0.48), (0.671, 3.17, 0.764))
    box(post, (1.934, 6.28, -0.48), (0.786, 0.185, 0.867))
    box(blue, (0, 1.163, 2.048), (1.635, 2.38, 0.141))
    box(wood, (0, 4.22, 2.021), (1.33, 1.62, 0.101))
    box(0x426078, (0, 4.22, 2.078), (1.1, 1.41, 0.044))
    for s in S:
        grid(
            1,
            1,
            lambda u, v: (
                ((u - 0.5) * 6 * (1 - 0.999 * v), 3.5 + v * 2.39, s * 2),
                cream,
            ),
            reverse=s < 0,
        )
        box(0xD46437, (1.772 * s, 4.798, 0), (4.56, 0.227, 5.23), (0, 0, -s * 0.663))
        box(post, (1.772 * s, 4.58, 2.493), (4.641, 0.218, 0.173), (0, 0, -s * 0.663))
        box(wood, (s * 2.898, 1.63, 2), (0.21, 3.55, 0.18))
        box(post, (s * 1.205, 1.63, 2), (0.155, 3.55, 0.153))
        box(wood, (s * 2.09, 1.74, 2.013), (1.277, 1.532, 0.146))
        box(0x426078, (s * 2.09, 1.74, 2.088), (1.039, 1.299, 0.093))
        box(blue, (s * 3, 1.742, 0), (0.11, 1.379, 1.72))


def town():
    start("hamlet", (0, 0, -7))
    for name, x, y, z, fn in [
        ("Home", -6, 0, -5, lambda: house(True)),
        ("Cottage", 7, 0, -7, lambda: house(False)),
        ("Wheel", 7, 2, -4, wheel),
        ("Bridge", 0, 0, -4, bridge),
        ("Gate", 0, 0, 3, fence),
        ("Market", -2.22, 0, -9, lambda: stall(0xE78532)),
        ("Fruit", 2.22, 0, -9, lambda: stall(0x539788)),
        ("Oak", 0, 0, -15, trunk),
        ("HillFarm", 8, 0, -15, hill_farm),
    ]:
        piece(name)
        fn()
        flush()
        bpy.data.objects["hamlet_" + name].location = (x, -z, y)
