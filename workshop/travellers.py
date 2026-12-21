"""Yize and Maiqi. Pigmented, shaped surfaces instead of sphere eyes. Units are
local to the pelvis/neck rig, assembled into the bind pose before export."""

from sculpt import *

cream = 0xFFF2D9
gold = 0xF6BF57
wheat = 0xFFDC89
skin = 0xFFC39E
tea = 0x75412B
ink = 0x391F21
brass = 0xB76A2F
white = 0xFFF4E7


def face(girl):
    piece("Skin")
    # y, half width, sagittal radius, forward offset
    rows = [
        (-0.207, 0.004, 0.008, 0.126),
        (-0.204, 0.032, 0.042, 0.115),
        (-0.190, 0.071, 0.082, 0.093),
        (-0.166, 0.114, 0.12, 0.066),
        (-0.14, 0.149, 0.149, 0.036),
        (-0.106, 0.177, 0.166, 0.020),
        (-0.071, 0.192, 0.18, 0.013),
        (-0.033, 0.198, 0.188, 0.007),
        (0.018, 0.201, 0.196, 0.002),
        (0.082, 0.2, 0.205, -0.004),
        (0.154, 0.17, 0.181, -0.01),
        (0.204, 0.113, 0.132, -0.009),
        (0.229, 0.055, 0.073, -0.01),
        (0.235, 0.002, 0.003, -0.01),
    ]

    def section(y):
        i = next((j for j in range(1, len(rows)) if rows[j][0] >= y), len(rows) - 1)
        a, b = rows[i - 1 : i + 1]
        t = clamp((y - a[0]) / (b[0] - a[0]))
        left = rows[max(0, i - 2)]
        right = rows[min(len(rows) - 1, i + 1)]
        span = b[0] - a[0]

        def hermite(k):
            da = span * (b[k] - left[k]) / (b[0] - left[0])
            db = span * (right[k] - a[k]) / (right[0] - a[0])
            return mix(a[k], b[k], t * t * (3 - 2 * t)) + t * (1 - t) * (
                (1 - t) * da - t * db
            )

        return [hermite(k) for k in (1, 2, 3)]

    def front(x, y):
        w, d, h = section(y)
        plane = h + d * max(0, 1 - abs(x / w) ** 2.48) ** 0.45
        nose = 0.026 * exp(
            -(((y + 0.083) / 0.018) ** 2) - (x / 0.017) ** 2
        ) + 0.008 * exp(-(((y + 0.062) / 0.045) ** 2) - (x / 0.017) ** 2)
        mouth = 0.005 * exp(-(((y + 0.13) / 0.026) ** 2) - (x / 0.048) ** 2)
        cheek = 0.0042 * exp(
            -(((abs(x) - 0.102) / 0.058) ** 2) - ((y + 0.093) / 0.027) ** 2
        )
        socket = 0.0037 * exp(
            -(((abs(x) - 0.092) / 0.052) ** 2) - ((y + 0.041) / 0.032) ** 2
        )
        return plane + nose + mouth + cheek - socket

    def sculpt(u, v):
        a = (u - 0.5) * tau
        y = mix(-0.207, 0.235, v)
        w, d, h = section(y)
        x = w * sin(a)
        z = front(x, y) if cos(a) >= 0 else h + d * cos(a)
        rouge = exp(-(((abs(x) - 0.124) / 0.051) ** 2) - ((y + 0.089) / 0.028) ** 2)
        c = blend(0xFFCEA8, 0xF9856C, 0.577 * rouge)
        c = blend(
            c,
            0xBF6350,
            0.56 * clamp((y + 0.012) / 0.156) + 0.27 * clamp((-y - 0.164) / 0.046),
        )
        c = blend(
            c, 0xF58163, 0.44 * exp(-((x / 0.021) ** 2) - ((y + 0.091) / 0.023) ** 2)
        )
        return (x, y, z), c

    grid(104, 82, sculpt, True)
    for s in S:
        sph(
            skin,
            (s * 0.196, -0.064, 0.014),
            (0.046, 0.063, 0.032),
            14,
            9,
            (0.1, s * 0.27, -s * 0.4),
        )
        sph(
            0xE68E75,
            (s * 0.209, -0.065, 0.041),
            (0.021, 0.036, 0.007),
            10,
            6,
            (0, s * 0.33, -s * 0.4),
        )
        stroke(
            skin,
            [
                (s * 0.222, -0.056, 0.048),
                (s * 0.197, -0.035, 0.054),
                (s * 0.201, -0.08, 0.052),
            ],
            0.006,
        )
        if girl:
            sph(gold, (s * 0.209, -0.116, 0.04), (0.009, 0.013, 0.009))

    def mark(c, path, w, off=0.0025, tip=True):
        def paint(u, v):
            x, y = bez(path, u)
            yy = y + (v - 0.5) * w * ((0.07 + 0.93 * sin(pi * u) ** 0.55) if tip else 1)
            return (x, yy, front(x, yy) + off), c

        grid(19, 2, paint, reverse=path[0][0] > path[-1][0])

    for s in S:
        mark(
            0x6B3630,
            [
                (s * 0.041, 0.016),
                (s * 0.079, 0.056),
                (s * 0.12, 0.048),
                (s * 0.151, 0.028),
            ],
            0.009,
        )
        for j in range(4):
            a = 0.102 + j * 0.009
            mark(0xFB9A80, [(s * a, -0.091), (s * (a + 0.004), -0.079)], 0.0035)
    mark(0xFFEFCC, [(-0.008, -0.081), (-0.005, -0.07), (0.003, -0.074)], 0.004)
    mark(0xDA7D64, [(-0.003, -0.096), (0.003, -0.099), (0.009, -0.095)], 0.002)
    piece("Eyes")
    for s in S:

        def lids(u):
            f = sin(pi * u) ** 0.72
            y = -0.052 + 0.004 * u + (0.013 * u if girl else 0)
            return (
                0.039 + 0.103 * u,
                y + (0.030 if girl else 0.039) * f,
                y - (0.021 if girl else 0.027) * f,
            )

        def pigment(u, v):
            x, top, bottom = lids(u)
            y = mix(bottom, top, v)
            return (x * s, y, front(x, y) + 0.002), blend(
                0xFFF6E9, 0xB6795B, 0.45 * clamp((v - 0.69) * 3.8)
            )

        grid(28, 7, pigment, reverse=s < 0)
        xc = 0.0875
        yc = -0.041 if girl else -0.045

        def iris(u, v):
            a = tau * u
            x = xc + 0.0256 * sin(a) * v
            y = yc + (0.03 if girl else 0.035) * cos(a) * v
            _, h, b = lids((x - 0.039) / 0.103)
            y = min(h, max(b, y))
            light = clamp(0.42 + (yc - y) * 21)
            c = blend(0x2C1822, 0xE3962C, light)
            radial = 0.48 + 0.5 * sin(a * 14 + v * 0.74)
            c = blend(
                c, 0xFFD862, light * radial * exp(-(((v - 0.764) / 0.154) ** 2)) * 0.638
            )
            if v > 0.92:
                c = 0x4C2421
            if v < 0.498:
                c = blend(0x20141E, 0x6F3023, 0.473 * light)
            return (x * s, y, front(x, y) + 0.0034), c

        grid(42, 15, iris, True, reverse=s < 0)

        def dot(x, y, w, h, c):
            sph(
                c,
                (x, y, front(x, y) + 0.0049),
                (w, h, 0.0017),
                8,
                5,
                (0, s * 0.29, 0),
                0,
            )

        dot(xc * s - 0.008, yc + 0.009, 0.0058, 0.007, 0xFFFDF6)
        dot(xc * s + 0.009, yc - 0.014, 0.0027, 0.0037, 0xFFF4BC)
        dot(xc * s - 0.002, yc - 0.02, 0.005, 0.0025, 0xFFDF81)

        def eyeliner(u, v):
            x, y, b = lids(u)
            y += mix(-0.0035, 0.002 + sin(u * pi * 0.83) * 0.005, v)
            return (x * s, y, front(x, y) + 0.006), 0x391C20

        grid(32, 2, eyeliner, reverse=s < 0)
        # Warm lid crease and a bright tear line just inside the lower lashes.
        mark(
            0xC0725B,
            [
                (s * 0.055, -0.017 if girl else -0.013),
                (s * 0.09, 0.019),
                (s * 0.136, -0.009),
            ],
            0.0018,
            0.0032,
        )
        mark(
            0xFFEFD9,
            [
                (s * 0.082, lids(0.42)[2] - 0.004),
                (s * 0.098, lids(0.56)[2] - 0.004),
                (s * 0.119, lids(0.77)[2] - 0.003),
            ],
            0.0019,
            0.005,
        )
        end = lids(1)[1]
        mark(
            ink,
            [
                (s * 0.135, end + 0.008),
                (s * 0.142, end - 0.006),
                (s * 0.155, end + 0.014),
            ],
            0.008,
            0.007,
        )
        if girl:
            for j in range(3):
                x, y, _ = lids(0.73 + j * 0.072)
                mark(
                    ink,
                    [
                        (s * x, y),
                        (s * (x + 0.009), y + 0.001),
                        (s * (x + 0.014), y + 0.012),
                    ],
                    0.0045,
                    0.006,
                )
        mark(
            0x995342,
            [
                (s * 0.076, lids(0.32)[2]),
                (s * 0.114, lids(0.54)[2] - 0.004),
                (s * 0.141, end - 0.006),
            ],
            0.0025,
            0.005,
        )
    piece("Blink")
    for s in S:
        mark(ink, [(s * 0.041, -0.052), (s * 0.09, -0.019), (s * 0.148, -0.049)], 0.007)
    piece("Grin")
    mark(
        0x9A4940,
        [(-0.044, -0.121), (-0.021, -0.137), (0.023, -0.138), (0.045, -0.119)],
        0.0038,
    )
    mark(0xFFD5B7, [(-0.019, -0.141), (0, -0.144), (0.018, -0.141)], 0.0028)
    piece("Laugh")

    def lips(u, v):
        x = (u - 0.5) * 0.091
        y = mix(-0.115 - 0.042 * sin(pi * u) ** 0.61, -0.115 - 0.005 * sin(pi * u), v)
        c = (
            blend(0x922F30, 0x6C2829, v)
            if v > 0.38 - 0.16 * abs(u - 0.5)
            else blend(0xFF9078, 0xF0695E, v * 2)
        )
        if v > 0.81:
            c = 0xFFF3DA
        if v < 0.07 or v > 0.97:
            c = 0x7F3833
        return (x, y, front(x, y) + 0.003), c

    grid(22, 14, lips)


def lock(points, w, base, axis=(0, 0, 1), n=9, m=11, depth=0.42, shine=True):
    # Resolve individual ridges without adding a separate mesh per strand.
    n += 4
    m += 5

    # Tapered, twisted locks. Two wraparound bands and a dark underside.
    def col(u, v):
        a = u * tau
        l = max(0, -cos(a))
        c = tint(
            base,
            0.597 + 0.401 * l + 0.096 * sin(a * 5 + v * 6) + 0.047 * sin(a * 9 - v * 4),
        )
        if shine:
            h = v - 0.366 - 0.06 * sin(a * 3)
            c = blend(
                c,
                0xF5AB66,
                (0.398 * exp(-((h / 0.048) ** 2)) + 0.112 * sin(a * 5 + 2 * v) ** 8)
                * l,
            )
        return c

    tube(
        col,
        [bez(points, i / m) for i in range(m + 1)],
        [
            w
            * (
                0.032
                + (0.18 + 1.01 * abs(sin(i * pi / m)) ** 0.7) * (1 - (i / m) ** 1.92)
            )
            for i in range(m + 1)
        ],
        n,
        depth,
        axis,
    )


def hair(girl):
    piece("Locks")
    base = 0x683324 if girl else 0x703717

    def scalp(u, v):
        a = tau * u
        b = mix(-1.49 + 1.57 * max(0, cos(a)) ** 0.46, 1.564, v)
        return (
            0.216 * sin(a) * cos(b),
            0.056 + 0.207 * sin(b),
            0.214 * cos(a) * cos(b) - 0.021,
        ), tint(base, 0.78 + 0.11 * v)

    grid(60, 24, scalp, True)
    sph(tint(base, 0.76), (0, -0.032, -0.118), (0.19, 0.109, 0.106), 24, 13)
    for layer, qty in enumerate([21, 19, 15]):
        for i in range(qty):
            a = mix(1.14, 5.14, (i + 0.36 * layer) / (qty - 1))

            def at(delta, r, y):
                return (r * sin(a + delta), y, r * cos(a + delta) - 0.019)

            b = (0.178 + R.random() * 0.265) * (1 if sin(a) > 0 else -1)
            end = -0.168 + 0.089 * layer + 0.056 * R.random()
            if cos(a) > 0.01:
                end += 0.066
            ext = 0.259 + R.random() * 0.068 - (0.029 if girl else 0)
            pts = [
                at(-0.43, 0.022, 0.238 + 0.009 * layer),
                at(-0.34, 0.247, 0.262 + layer * 0.028),
                at(-0.15, 0.288 + 0.015 * layer, end + 0.073),
                at(b * 0.35, ext - 0.076, end - 0.067),
                at(b, ext, end + 0.034),
            ]
            lock(
                pts,
                0.058 - layer * 0.005,
                tint(base, 0.95 + 0.29 * R.random()),
                (sin(a), 0, cos(a)),
                8,
                12,
                0.57,
            )
            if i % 2 == 1:
                fly = [
                    pts[0],
                    at(-0.24, 0.278, 0.268),
                    at(0.062, 0.302, end + 0.033),
                    at(b + 0.04, ext + 0.021, end + 0.053),
                ]
                stroke(tint(base, 1.35), fly, 0.0017, 4, 12, tip=True)
    # A few larger highlights and loose, outward turning strands.
    for s in S:
        for k in range(5):
            h = 0.258 - k * 0.043
            path = [
                (0.031 * s, h + 0.024, -0.158),
                (0.114 * s, h + 0.088, -0.281),
                (0.137 * s, h - 0.142, -0.307),
                ((0.216 + R.random() * 0.067) * s, h - 0.072, -0.174),
            ]
            lock(
                path,
                0.039 if k < 3 else 0.027,
                tint(base, 1.164),
                (0, 0, -1),
                9,
                14,
                0.509,
            )
            stroke(
                tint(base, 1.43),
                [(x + s * 0.01, y + 0.009, z - 0.014) for x, y, z in path],
                0.0018,
                4,
                15,
                tip=True,
            )
    # Fan the parting across the crown. The short arcs overlap the roots
    # of the longer locks at both the fringe and the nape.
    for j in range(6):
        s = 1 if j % 2 else -1
        h = 0.324 - 0.006 * (j // 2)
        z = 0.085 - 0.066 * (j // 2)
        part = -0.024 if girl else 0.031
        path = [
            (part, 0.245, z),
            (part + 0.044 * s, h, z - 0.019),
            (0.164 * s, h + 0.004, z - 0.056),
            (0.215 * s, 0.168, z - 0.083),
        ]
        lock(path, 0.043, tint(base, 0.99 + 0.069 * j), (0, 1, 0), 9, 11, 0.538)
        stroke(
            tint(base, 1.64),
            [(x, y + 0.022, w - 0.006) for x, y, w in path],
            0.00135,
            4,
            11,
            tip=True,
        )
    # Sweeping asymmetric bangs and temple curls.
    for s in S:
        for j in range(4):
            x0 = -0.035 if girl else 0.025
            x1 = (0.197 + 0.022 * j) * s
            path = [
                (x0, 0.24, 0.073),
                (0.074 * s, 0.314, 0.139),
                (0.192 * s, 0.135 + j * 0.021, 0.228),
                (x1, 0.03 + j * 0.012, 0.136),
                ((0.259 + 0.014 * j) * s, -0.023 + j * 0.06, 0.061),
            ]
            lock(path, 0.049, tint(base, 1 + 0.065 * j), (s * 0.49, 0, 0.87), 10, 13)
            if j == 2:
                stroke(
                    tint(base, 1.36),
                    [
                        (x0, 0.263, 0.08),
                        (0.147 * s, 0.336, 0.165),
                        (0.282 * s, 0.051, 0.206),
                        (0.297 * s, 0.119, 0.07),
                    ],
                    0.0023,
                    5,
                    15,
                    tip=True,
                )
        lock(
            [
                (0.115 * s, 0.194, 0.142),
                (0.203 * s, 0.054, 0.165),
                (0.139 * s, -0.049, 0.149),
                (0.19 * s, -0.073, 0.124),
            ],
            0.031,
            base,
            (s * 0.52, 0, 0.86),
        )
    bangs = (
        [
            [
                (-0.036, 0.244, 0.086),
                (-0.102, 0.221, 0.206),
                (-0.073, 0.039, 0.234),
                (-0.012, -0.009, 0.214),
            ],
            [
                (-0.038, 0.243, 0.097),
                (0.057, 0.315, 0.201),
                (0.071, 0.059, 0.205),
                (0.185, 0.026, 0.157),
            ],
            [
                (-0.023, 0.229, 0.091),
                (-0.005, 0.181, 0.228),
                (0.025, 0.075, 0.223),
                (0.091, 0.026, 0.19),
            ],
            [
                (-0.047, 0.25, 0.083),
                (-0.15, 0.233, 0.15),
                (-0.117, 0.066, 0.201),
                (-0.212, 0.002, 0.145),
            ],
        ]
        if girl
        else [
            [
                (0.012, 0.226, 0.084),
                (0.066, 0.18, 0.257),
                (0.047, 0.016, 0.245),
                (-0.028, -0.021, 0.207),
            ],
            [
                (0.012, 0.25, 0.083),
                (-0.046, 0.287, 0.19),
                (-0.039, 0.051, 0.245),
                (-0.19, 0.01, 0.151),
            ],
            [
                (0.029, 0.226, 0.122),
                (0.155, 0.228, 0.175),
                (0.093, 0.079, 0.211),
                (0.17, 0.012, 0.145),
            ],
            [
                (0.033, 0.235, 0.077),
                (0.109, 0.24, 0.214),
                (0.038, 0.115, 0.232),
                (0.066, 0.001, 0.21),
            ],
            [
                (0.044, 0.244, 0.095),
                (-0.056, 0.296, 0.216),
                (-0.107, 0.117, 0.246),
                (-0.211, 0.085, 0.131),
            ],
        ]
    )
    for i, path in enumerate(bangs):
        lock(
            path,
            (0.041 if girl else 0.052) * (1.07 if i == 0 else 0.97),
            tint(base, 1.19 - i * 0.024),
            n=14,
            m=20,
        )
        edge = [(x - 0.012, y + 0.002, z + 0.019) for x, y, z in path]
        stroke(tint(base, 1.42), edge, 0.0013, 5, 22, tip=True)
        # Hair wisps split off the outside edge near the temple.
        for sign in S:
            stray = [
                (
                    x + sign * (0.015 + 0.016 * j / (len(path) - 1)),
                    y + 0.009 * sin(j + i),
                    z + 0.011,
                )
                for j, (x, y, z) in enumerate(path)
            ]
            stroke(
                tint(base, 1.288 if sign > 0 else 0.784),
                stray,
                0.00155,
                4,
                19,
                tip=True,
            )
    # Silhouette strands curling outward at the temples.
    for s in S:
        for j in range(2):
            p = [
                (0.099 * s, 0.231, 0.159),
                (0.234 * s, 0.169, 0.224),
                (0.137 * s, 0.023 + j * 0.039, 0.216),
                ((0.237 + j * 0.039) * s, 0.01 + j * 0.04, 0.12),
            ]
            lock(p, 0.012, tint(base, 1.209), (s * 0.39, 0, 0.937), 7, 17, 0.57)
    for j in range(3 if not girl else 1):
        s = 1 if j == 1 else -1
        h = 0.33 if girl else 0.433 - j * 0.031
        lock(
            [
                (0.018, 0.26, 0.035),
                (0.014, h, 0.061),
                (0.22 * s, h - 0.06, 0.061),
                (0.19 * s, 0.231, 0.064),
            ],
            0.012 if not girl else 0.004,
            base,
            n=6,
            m=16,
        )
    if girl:
        piece("Braid")
        pts = [
            (-0.02, -0.094, -0.225),
            (-0.101, -0.194, -0.252),
            (-0.184, -0.332, -0.242),
            (-0.245, -0.48, -0.207),
            (-0.299, -0.594, -0.178),
        ]
        for i in range(3):

            def braid(t):
                a = t * tau * 1.66 + i * tau / 3
                p = cat(pts, t)
                k = 0.049 - 0.018 * t
                return p + V((k * sin(a), -0.024 * sin(a), k * 0.57 * cos(2 * a)))

            tube(
                tint(base, 1.12 + 0.074 * i),
                [braid(j / 58) for j in range(59)],
                [0.054 - 0.022 * j / 58 for j in range(59)],
                12,
                0.93,
            )
        for s in S:
            lock(
                [
                    (-0.29, -0.58, -0.165),
                    (-0.33 + s * 0.05, -0.645, -0.201),
                    (-0.39 + s * 0.07, -0.722, -0.153),
                    (-0.308 + s * 0.07, -0.766, -0.184),
                ],
                0.036,
                base,
                (0, 0, -1),
            )
            sph(
                gold,
                (-0.305 + 0.074 * s, -0.59 - 0.014 * s, -0.18),
                (0.082, 0.041, 0.029),
                12,
                7,
                (0, 0.12, -s * 0.27),
            )
            lock(
                [
                    (-0.302, -0.586, -0.185),
                    (-0.323 + s * 0.137, -0.65, -0.22),
                    (-0.352 + s * 0.143, -0.692, -0.21),
                ],
                0.026,
                gold,
                (0, 0, -1),
            )
        sph(wheat, (-0.298, -0.584, -0.196), (0.033, 0.034, 0.037))


def grain(p, a, size=0.028, c=wheat):
    x, y, z = p
    sph(c, (x, y, z), (size * 0.36, size, size * 0.21), 6, 4, (0, 0, a))


def rosette(p, r):
    x, y, z = p
    for j in range(11):
        a = j * tau / 11
        sph(
            gold,
            (x + r * 0.72 * sin(a), y + r * 0.72 * cos(a), z),
            (r * 0.2, r * 0.44, r * 0.161),
            6,
            4,
            (0, 0, -a),
        )
    sph(brass, (x, y, z + r * 0.16), (r * 0.47, r * 0.47, r * 0.24), 9, 6)
    sph(tea, (x, y, z + r * 0.22), (r * 0.33, r * 0.33, r * 0.232), 8, 5)


def dress(c, girl):
    # Circular cut with an uneven, embroidered hem. Fold profile increases towards the edge.
    piece("Skirt")

    def hem(a, t, offset=0):
        radius = mix(0.193, 0.425, t**1.38)
        fold = (
            sin(13 * a + 0.58 * t) + 0.37 * sin(22 * a + t) + 0.21 * cos(7 * a - 2 * t)
        )
        rr = radius + (0.005 + 0.027 * t) * fold + offset
        return (
            rr * sin(a),
            1.042
            - 0.534 * t
            + (0.026 * sin(5 * a + t) + 0.029 * cos(a) + 0.014 * fold) * t,
            rr * cos(a) * 0.88,
        )

    def skirt(u, v):
        a = tau * u
        return hem(a, 1 - v), tint(
            c,
            0.92
            + 0.07 * sin(13 * a - v)
            + 0.065 * sin(a * 5)
            + v * 0.13
            + 0.104 * sin(13 * a + 0.58 * (1 - v))
            + 0.046 * sin(22 * a - v),
        )

    grid(144, 17, skirt, True)

    def trim(col, a, b, off):
        grid(144, 1, lambda u, v: (hem(u * tau, mix(b, a, v), off), col), True)

    trim(0x2F4675, 0.949, 1, 0.0015)
    trim(wheat, 0.93, 0.954, 0.002)
    trim(gold, 0.887, 0.895, 0.0028)

    def lace(u, v):
        a = tau * u
        t = 1.061 - v * 0.136 + 0.014 * cos(32 * a) * (1 - v)
        return hem(a, t, -0.026), tint(cream, 0.9 + 0.076 * cos(32 * a))

    grid(160, 5, lace, True)
    for i in range(14):
        a = i * tau / 14

        def leaf(u, v):
            th = a + 0.08 * (1 - v) + (0.002 + 0.062 * sin(pi * v)) * (u - 0.5)
            return hem(th, 0.89 - 0.102 * v, 0.005), wheat

        grid(2, 6, leaf)

        def leaf2(u, v):
            th = a - 0.057 * (1 - v) + (0.002 + 0.052 * sin(pi * v)) * (u - 0.5)
            return hem(th, 0.89 - 0.069 * v, 0.005), wheat

        grid(2, 5, leaf2)
        sph(wheat, hem(a, 0.874, 0.004), (0.009, 0.009, 0.009), 5, 3)


def cape(c):
    piece("Cape")

    def cloak(t, v, d=0):
        a = t * 2.47
        opening = 1 - abs(t)
        f = sin(a * 7 + 0.4 * v) + sin(a * 11 + 0.36) * 0.33
        x = (0.294 + 0.182 * v**0.58 + 0.02 * f * v) * sin(a)
        y = 1.43 - v * (0.65 - 0.273 * abs(t) ** 2) + 0.024 * f * v
        z = -(0.164 + 0.148 * v + 0.034 * f * v) * cos(a) - 0.092 * v * opening
        return (x + d * sin(a), y, z - d * cos(a))

    grid(
        98,
        20,
        lambda u, v: (
            cloak(u * 2 - 1, v),
            tint(
                c,
                0.84
                + 0.135 * sin(u * 34 + 0.4 * v)
                + 0.16 * v
                + 0.072 * sin(u * 55 + v),
            ),
        ),
        reverse=False,
    )
    for a, b, col in [
        (0.959, 1, 0x103F4B),
        (0.936, 0.959, wheat),
        (0.904, 0.911, gold),
    ]:
        grid(98, 1, lambda u, v: (cloak(u * 2 - 1, mix(a, b, v), 0.003), col))
    for s in S:
        tube(wheat, [cloak(s, i / 11, 0.003) for i in range(12)], 0.005, 5)
    for j in range(16):
        t = j / 8 - 0.94
        for s in S:

            def leaf(u, v):
                return cloak(
                    t + s * 0.034 * v + 0.033 * (u - 0.5) * sin(pi * v),
                    0.897 - 0.084 * v,
                    0.006,
                ), wheat

            grid(2, 5, leaf, reverse=True)

    # Neck mantle, layered over the shoulders and gathered towards the clasp.
    def mantle(u, v):
        a = (u - 0.5) * tau
        r = mix(0.142, 0.389, v)
        y = (
            1.51
            - 0.151 * v**2.56
            + 0.008 * sin(a * 6) * v
            - 0.137 * max(0, cos(a)) ** 4 * (1 - 0.602 * v)
        )
        z = (0.121 + 0.109 * v + 0.021 * sin(v * pi)) * cos(a)
        return (r * sin(a), y, z), tint(c, 1.15 - 0.19 * v)

    grid(76, 10, mantle, True)
    tube(gold, [mantle(i / 38, 1)[0] for i in range(39)], 0.006, 5)

    # Draped hood with rolled edge.
    def hood(u, v):
        a = (u - 0.5) * 3.7
        r = 0.202 + v * 0.077 + 0.018 * sin(4 * a)
        return (
            (r + 0.022) * sin(a),
            1.538 - 0.162 * v - 0.097 * v * cos(a),
            -0.027 - r * cos(a) * 0.92,
        ), tint(c, 1.17 - 0.24 * v)

    grid(65, 9, hood)
    tube(tint(c, 1.3), [hood(j / 32, 1)[0] for j in range(33)], 0.013, 6)


def body(girl, c):
    piece("Jacket")
    loft(
        skin,
        [
            (1.355, 0.091, 0.088),
            (1.525, 0.073, 0.072, 0, 0, 0.86),
            (1.637, 0.091, 0.088, 0, 0, 0.71),
        ],
        18,
    )

    def fold(a, v, i):
        w = 0.033 * sin(13 * a + v) * sin(pi * v)
        return 1 + w, 0, 0.99 + w * 2

    loft(
        cream,
        [
            (0.951, 0.169, 0.114),
            (0.979, 0.176, 0.121),
            (1.021, 0.172, 0.124),
            (1.055, 0.183, 0.139),
            (1.136, 0.174, 0.141),
            (1.316, 0.217, 0.158),
            (1.392, 0.244, 0.147),
            (1.446, 0.194, 0.115),
            (1.483, 0.096, 0.082),
            (1.47, 0.074, 0.072),
        ],
        58,
        fold,
    )
    loft(
        cream,
        [
            (1.398, 0.159, 0.116),
            (1.46, 0.124, 0.116),
            (1.493, 0.116, 0.103),
            (1.5, 0.128, 0.113),
            (1.505, 0.081, 0.079),
        ],
        72,
        lambda a, v, i: (
            1 + 0.046 * sin(17 * a),
            0.014 * sin(a * 15) * v - 0.063 * max(0, cos(a)) ** 4,
            1 + 0.046 * sin(a * 15),
        ),
    )
    if girl:
        loft(
            c,
            [
                (0.942, 0.191, 0.161),
                (1.071, 0.202, 0.16),
                (1.16, 0.202, 0.161),
                (1.294, 0.232, 0.178),
                (1.409, 0.241, 0.172),
            ],
            32,
            lambda a, v, i: (
                1 + 0.016 * cos(9 * a),
                -v * 0.102 * max(0, cos(a)) ** 2,
                1 + 0.035 * cos(9 * a),
            ),
        )
        loft(0x643624, [(0.958, 0.234, 0.206), (1.032, 0.217, 0.19)], 32)
        for j in S:
            stroke(
                wheat,
                [
                    (j * 0.11, 1.29, 0.169),
                    (j * 0.064, 1.19, 0.182),
                    (j * 0.111, 1.082, 0.151),
                ],
                0.0024,
            )
        for s in S:
            stroke(
                c,
                [
                    (0.139 * s, 1.295, 0.144),
                    (0.157 * s, 1.556, 0.112),
                    (0.17 * s, 1.498, -0.12),
                    (0.142 * s, 1.326, -0.149),
                ],
                0.046,
                8,
                12,
                0.3,
                axis=(0, 1, 0),
            )
            for j in range(3):
                grain(
                    (s * (0.105 + j * 0.011), 1.15 + j * 0.039, 0.163 - j * 0.002),
                    s * (0.84 if j % 2 else -0.2),
                    0.023,
                )
        stroke(
            tea,
            [
                (-0.189, 0.92, 0.125),
                (-0.093, 1.08, 0.216),
                (0.136, 1.318, 0.221),
                (0.18, 1.484, 0.064),
            ],
            0.036,
            8,
            16,
            0.32,
        )
        stroke(
            0xA45B34,
            [
                (-0.189, 0.92, 0.13),
                (-0.093, 1.08, 0.225),
                (0.136, 1.318, 0.231),
                (0.18, 1.484, 0.073),
            ],
            0.026,
            6,
            16,
            0.32,
        )
        stroke(
            tea,
            [
                (0.18, 1.484, 0.064),
                (0.172, 1.489, -0.278),
                (-0.12, 1.067, -0.235),
                (-0.209, 0.931, -0.134),
            ],
            0.034,
            8,
            15,
            0.43,
        )
        box(gold, (0.096, 1.264, 0.199), (0.081, 0.064, 0.02), (0, 0, -0.47))
        box(tea, (0.096, 1.264, 0.21), (0.059, 0.044, 0.015), (0, 0, -0.47))
    else:
        for s in S:
            stroke(
                c,
                [
                    (s * 0.147, 0.94, 0.126),
                    (s * 0.136, 1.14, 0.137),
                    (s * 0.19, 1.391, 0.113),
                ],
                0.042,
                8,
                9,
                0.49,
            )
            stroke(
                wheat,
                [
                    (s * 0.123, 0.937, 0.156),
                    (s * 0.111, 1.14, 0.157),
                    (s * 0.152, 1.382, 0.154),
                ],
                0.006,
            )
            stroke(
                tea,
                [
                    (s * 0.155, 0.942, 0.126),
                    (s * 0.215, 1.35, 0.145),
                    (s * 0.189, 1.493, 0.022),
                    (s * 0.152, 1.34, -0.17),
                ],
                0.031,
                8,
                16,
                0.59,
            )
            stroke(
                0x7F5432,
                [(s * 0.219, 1.43, 0.049), (s * 0.079, 1.308, 0.227), (0, 1.32, 0.188)],
                0.014,
            )
        rosette((-0.114, 1.352, 0.227), 0.063)
        for s in S:
            stroke(
                gold,
                [
                    (-0.118, 1.344, 0.208),
                    (-0.125 + 0.041 * s, 1.293, 0.203),
                    (-0.148 + 0.045 * s, 1.213, 0.193),
                ],
                0.012,
                6,
                7,
                0.36,
            )
        loft(tea, [(0.955, 0.222, 0.172), (1, 0.216, 0.168)], 24)
        box(gold, (0, 0.977, 0.171), (0.078, 0.068, 0.013))
        box(tea, (0, 0.977, 0.18), (0.058, 0.051, 0.009))
    if girl:
        for j in range(7):
            y = 1.039 + j * 0.04
            grain(
                (-0.067 + j * 0.001, y, 0.181),
                0.971 if j % 2 == 0 else -0.48,
                0.014,
                gold,
            )
    for j in range(3):
        sph(
            brass,
            (0, 1.315 - j * 0.08, 0.188 if girl else 0.164),
            (0.014, 0.015, 0.009),
        )
        sph(
            wheat,
            (-0.003, 1.319 - j * 0.08, 0.196 if girl else 0.173),
            (0.007, 0.006, 0.004),
            6,
            4,
        )
    # Scalloped linen collar with a double-welt edge.
    for side in S:

        def collar(u, v):
            a = side * (0.024 + u * 1.51)
            r = 0.096 + 0.056 * v + 0.005 * sin(u * pi * 12) * v
            return (
                r * sin(a),
                1.505
                - 0.041 * max(0, cos(a)) ** 3
                - 0.072 * v
                + 0.009 * sin(u * pi * 12) * v,
                0.014 + (r + 0.024 * v) * cos(a),
            ), tint(cream, 1 - 0.143 * v - 0.097 * sin(u * 36))

        grid(46, 5, collar, reverse=side > 0)
        tube(0xD99748, [collar(i / 46, 1)[0] for i in range(47)], 0.0033, 5)
    if girl:
        dress(c, girl)
    else:
        cape(c)
    piece("Satchel")
    x, y, z = (-0.228, 0.912, -0.176) if girl else (0.008, 1.118, -0.389)
    w = 0.288 if girl else 0.342
    h = 0.24 if girl else 0.316
    box(0x633626, (x, y, z), (w, h, 0.129), chamfer=0.04)
    box(
        0x9C562D, (x, y + 0.02, z - 0.016), (w - 0.014, h - 0.038, 0.136), chamfer=0.032
    )
    box(
        0xB4723F,
        (x, y + h * 0.25, z - 0.027),
        (w + 0.006, h * 0.51, 0.147),
        chamfer=0.036,
    )
    box(
        0xB37244,
        (x, y - h * 0.218, z - 0.081),
        (w * 0.74, h * 0.304, 0.041),
        chamfer=0.013,
    )
    if girl:
        box(
            cream,
            (x - 0.012, y + 0.166, z + 0.051),
            (0.189, 0.118, 0.042),
            (0, 0.05, 0.16),
        )
        for i in range(5):
            bar(
                tea,
                (x - 0.099 + i * 0.022, y + 0.218 + i * 0.004, z + 0.029),
                (x - 0.091 + i * 0.022, y + 0.22 + i * 0.004, z + 0.029),
                0.004,
            )
    else:
        stroke(
            tea,
            [(x - 0.058, y + 0.143, z), (x, y + 0.235, z), (x + 0.058, y + 0.143, z)],
            0.012,
        )
    # Curved leather piping around the flap, stitched corners and brass studs.
    for sign in S:
        stroke(
            0xE3A065,
            [
                (x + sign * w * 0.466, y + h * 0.421, z - 0.101),
                (x + sign * w * 0.51, y + 0.019, z - 0.106),
                (x + sign * w * 0.35, y - 0.008, z - 0.107),
                (x, y - 0.005, z - 0.109),
            ],
            0.0042,
            6,
            14,
        )
        for row in range(2):
            sph(
                gold,
                (x + sign * w * 0.423, y + h * (0.32 - 0.51 * row), z - 0.101),
                (0.007, 0.007, 0.004),
                8,
                5,
            )
    for s in S:
        a = x + s * w * 0.253
        box(0x6A3924, (a, y + 0.034, z - 0.107), (0.034, h * 0.759, 0.016))
        box(gold, (a, y - 0.012, z - 0.124), (0.049, 0.042, 0.011))
        box(tea, (a, y - 0.012, z - 0.132), (0.032, 0.025, 0.008))
        sph(wheat, (a, y - 0.01, z - 0.138), (0.007, 0.006, 0.004), 6, 4)
        for j in range(7):
            box(
                0xF6BD76,
                (x + s * w * 0.411, y - 0.106 + j * 0.034, z - 0.094),
                (0.004, 0.012, 0.004),
            )


def limbs(girl, c):
    for s, name in [(-1, "L"), (1, "R")]:
        x = 0.109 * s
        piece("Thigh" + name)
        loft(
            skin,
            [
                (0.45, 0.061, 0.063, 0, x),
                (0.508, 0.069, 0.064, 0.003, x),
                (0.671, 0.081, 0.085, 0, x),
            ],
            14,
        )
        if girl:
            loft(
                c,
                [
                    (0.626, 0.085, 0.093, 0, x),
                    (0.785, 0.074, 0.093, 0, x),
                    (0.914, 0.069, 0.082, 0, x),
                ],
                14,
            )
        if not girl:
            loft(
                0x5A4139,
                [
                    (0.539, 0.091, 0.101, 0, x),
                    (0.565, 0.108, 0.109, 0, x),
                    (0.633, 0.101, 0.108, 0, x),
                    (0.777, 0.115, 0.137, 0, x),
                    (0.89, 0.116, 0.14, 0, x),
                    (0.962, 0.102, 0.129, 0, x),
                ],
                19,
                lambda a, v, i: (
                    1 + 0.026 * sin(7 * a + v),
                    0,
                    1 + 0.06 * sin(7 * a + v),
                ),
            )
            loft(
                0x7D5542, [(0.535, 0.106, 0.113, 0, x), (0.596, 0.111, 0.119, 0, x)], 17
            )
        piece("Knee" + name)
        sph(skin, (x, 0.465, 0), (0.065, 0.065, 0.067), 18, 10)
        loft(
            skin,
            [
                (0.151, 0.044, 0.042, 0, x),
                (0.342, 0.06, 0.062, -0.013, x),
                (0.465, 0.064, 0.063, 0, x),
            ],
            14,
        )
        loft(
            cream,
            [
                (0.167, 0.056, 0.053, 0, x),
                (0.245, 0.056, 0.059, 0, x),
                (0.327, 0.064, 0.068, -0.012, x),
                (0.334, 0.067, 0.071, -0.012, x),
                (0.356, 0.066, 0.069, -0.012, x),
            ],
            16,
        )
        piece("Boot" + name)
        loft(
            0x643524,
            [
                (0.025, 0.079, 0.12, 0.034, x),
                (0.068, 0.081, 0.119, 0.034, x),
                (0.097, 0.08, 0.114, 0.034, x),
                (0.134, 0.073, 0.084, 0, x),
                (0.203, 0.067, 0.066, -0.005, x),
                (0.229, 0.069, 0.063, -0.006, x),
            ],
            16,
        )
        sph(0x8A5032, (x, 0.074, 0.087), (0.08, 0.064, 0.108), 13, 7)
        loft(
            ink,
            [
                (0.005, 0.078, 0.131, 0.057, x),
                (0.021, 0.084, 0.141, 0.057, x),
                (0.046, 0.084, 0.142, 0.057, x),
            ],
            17,
        )
        loft(0x985A34, [(0.172, 0.078, 0.077, 0, x), (0.221, 0.076, 0.078, 0, x)], 15)
        box(gold, (x + s * 0.073, 0.195, 0.026), (0.017, 0.029, 0.036))
        for j in range(3):
            for a in S:
                bar(
                    0xF0BE8C,
                    (x - 0.036, 0.126 + j * 0.022, 0.09 - j * 0.014),
                    (x + 0.036, 0.126 + j * 0.022 + 0.018 * a, 0.08 - j * 0.014),
                    0.0035,
                    1,
                    4,
                )
        for side in S:
            stroke(
                0xC98A5B,
                [
                    (x + 0.076 * side, 0.091, 0.084),
                    (x + 0.07 * side, 0.139, 0.047),
                    (x + 0.07 * side, 0.218, -0.012),
                ],
                0.004,
                5,
                8,
            )
        for j in range(2):
            tube(
                0xAC6F3B,
                [
                    (
                        x + 0.085 * sin(a * tau / 28),
                        0.032 + 0.013 * j,
                        0.057 + 0.142 * cos(a * tau / 28),
                    )
                    for a in range(29)
                ],
                0.003,
                4,
            )
        piece("Arm" + name)
        q = s * 0.243
        loft(
            cream,
            [
                (1.061, 0.054, 0.057, 0, q),
                (1.096, 0.091, 0.102, 0, q),
                (1.108, 0.079, 0.084, 0, q),
                (1.174, 0.077, 0.074, 0, q),
                (1.219, 0.094, 0.091, 0, q),
                (1.364, 0.123 if girl else 0.076, 0.119 if girl else 0.078, 0, q),
                (1.425, 0.079 if girl else 0.045, 0.09 if girl else 0.049, 0, q),
                (1.448 if girl else 1.436, 0.011, 0.014, 0, q),
            ],
            44,
            lambda a, v, i: (
                1 + 0.077 * sin(a * 7 + v) + 0.024 * sin(13 * a - 2 * v),
                0.012 * cos(4 * a + v) * sin(pi * v),
                1 + 0.129 * sin(7 * a + v),
            ),
        )
        loft(c, [(1.155, 0.088, 0.089, 0, q), (1.194, 0.099, 0.099, 0, q)], 16)
        if girl:
            for a in S:
                sph(
                    c,
                    (q + 0.074 * s, 1.169, 0.049 * a),
                    (0.034, 0.025, 0.054),
                    9,
                    5,
                    (a * 0.31, 0, 0),
                )

        def ruffle(u, v):
            a = tau * u
            r = 0.089 + 0.019 * v + 0.009 * sin(11 * a + 0.6 * v)
            return (
                q + r * cos(a),
                1.116 - 0.058 * v + 0.011 * sin(11 * a) * v,
                r * sin(a),
            ), tint(cream, 1 - 0.147 * v + 0.122 * sin(11 * a + 0.6 * v))

        grid(52, 5, ruffle, True)
        tube(0xDBA04F, [ruffle(i / 52, 1)[0] for i in range(53)], 0.0027, 4)
        piece("Fore" + name)
        sph(skin, (q, 1.09, 0), (0.058, 0.071, 0.057))
        loft(
            skin,
            [
                (0.819, 0.039, 0.038, 0, q),
                (0.943, 0.046, 0.051, 0, q),
                (1.093, 0.057, 0.058, 0, q),
            ],
            14,
        )
        loft(tea, [(0.848, 0.046, 0.047, 0, q), (0.888, 0.048, 0.049, 0, q)], 14)
        sph(gold, (q + s * 0.043, 0.87, 0.014), (0.008, 0.013, 0.013), 7, 5)
        sph(skin, (q, 0.793, 0.012), (0.042, 0.067, 0.053), 17, 10)
        for j in range(4):
            z = -0.024 + j * 0.023
            length = [0.059, 0.073, 0.08, 0.071][j]
            # Gently curled fingers, each ending in a rounded pad.
            path = [
                (q, 0.778, z),
                (q - s * 0.003, 0.743, z + 0.004),
                (q - s * 0.014, 0.773 - length, z + 0.006),
                (q - s * 0.041, 0.774 - length, z + 0.004),
            ]
            tube(
                skin,
                [bez(path, i / 7) for i in range(8)],
                [0.016, 0.015, 0.014, 0.013, 0.012, 0.012, 0.009, 0.002],
                8,
            )
        sph(
            skin,
            (q - s * 0.034, 0.785, 0.053),
            (0.021, 0.041, 0.022),
            8,
            5,
            (-0.52, 0, -s * 0.44),
        )


def traveller(girl):
    c = 0x4869AF if girl else 0x16596A
    face(girl)
    hair(girl)
    body(girl, c)
    limbs(girl, c)
