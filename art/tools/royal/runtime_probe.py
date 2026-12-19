"""Test the packed Three.js hem and leg geometry with runtime inertia enabled."""
import json
from pathlib import Path
import subprocess
import tempfile

import numpy as np
from mathutils.bvhtree import BVHTree


def inspect(root, index, actor):
    topology = json.loads((root / f'topo{index}.json').read_text())
    hem, legs = topology
    boundary = hem['count']
    faces = [np.array(g['tri']).reshape((-1, 3)).tolist() for g in topology]
    data = np.fromfile(root / f'pose{index}.bin', np.float32)
    frames = data.reshape((126, boundary + legs['count'], 3))
    if not np.all(np.isfinite(frames)):
        raise ValueError(f'{actor} has nonfinite coordinates')
    hits = []
    for i, frame in enumerate(frames):
        parts = (frame[:boundary], frame[boundary:])
        skirt, limbs = [BVHTree.FromPolygons(v.tolist(), f, all_triangles=True)
                        for v, f in zip(parts, faces)]
        overlap = skirt.overlap(limbs)
        if overlap:
            hits.append((i * 2, len(overlap)))
    print(actor, len(frames), 'poses, overlapping frames and triangle counts', hits, flush=True)
    return len(hits)


with tempfile.TemporaryDirectory(prefix='tiangong-') as folder:
    sampler = Path(__file__).resolve().with_name('pose_samples.js')
    subprocess.run(['node', str(sampler), folder], check=True)
    failures = sum(inspect(Path(folder), i, name) for i, name in enumerate(('Prince', 'Princess')))
    if failures:
        raise RuntimeError(f'Hem and leg intersections detected in {failures} samples')
