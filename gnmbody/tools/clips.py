"""Which CMU recordings become which clip. (file, shortest, longest loop in seconds, travels, blend frames, window)"""
CLIPS = {
    'idle': ('77_02', 4.0, 6.5, False, 15, None),
    'walk': ('07_01', .9, 1.35, True, 5, None),
    'run': ('09_01', .6, .85, True, 4, None),
    'creep': ('77_29', 1.6, 3.2, True, 10, None),
    'limp': ('77_19', 1.0, 2.0, True, 6, None),
    'look': ('77_04', 4.0, 6.5, False, 15, None),
    'light': ('77_05', 2.6, 3.7, False, 12, None),
    'cold': ('79_68', 3.0, 6.0, False, 15, None),
    'scared': ('79_73', 3.0, 5.5, False, 15, None),
}
# how far the fingers are bent, in degrees per joint (24 = a hand at rest)
GRIP = {'run': {'left': 48, 'right': 48}, 'light': {'left': 30, 'right': 36}, 'cold': {'left': 40, 'right': 40}, 'scared': {'left': 40, 'right': 40}}
# where the eyes point on average, in degrees below level (4 unless given)
LOOK = {'creep': 10, 'limp': 24, 'look': 14, 'light': 6, 'cold': 16, 'scared': 5, 'run': 5}

# average bend of chest, neck and head in degrees, and how much of the recorded nodding stays
CALM = {'idle': ({'spine_3': 5, 'neck': 5, 'head': 2}, .35)}


def ply(v, f):
    """a throwaway mesh file for the renderer that measures the shade"""
    import tempfile, numpy as np
    n = tempfile.mktemp('.ply'); a = np.zeros(len(f), dtype=[('c', 'u1'), ('i', '<i4', (3,))]); a['c'] = 3; a['i'] = f
    open(n, 'wb').write(f'ply\nformat binary_little_endian 1.0\nelement vertex {len(v)}\nproperty float x\nproperty float y\nproperty float z\nelement face {len(f)}\nproperty list uchar int vertex_indices\nend_header\n'.encode() + v.astype('<f4').tobytes() + a.tobytes()); return n
