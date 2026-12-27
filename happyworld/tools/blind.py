"""python tools/blind.py game/3d [who ...] : tools/seen.mjs writes down which strands of hair can be seen from which side. For a few sides it came back with nothing, and from there the whole wig was
gone (Lucy from behind with her head bowed). A side of which nothing or next to nothing is known is given what is seen from the sides next to it. May be run again."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D, *WHO = sys.argv[1:]; sys.argv = ['x', 'x', 'none']
from drape import un
from pack import z
import base64
for n in WHO or ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'oks', 'button']:
    f = f'{D}/{n}.json'; J = json.load(open(f))
    if not J.get('hv'): print(n, 'nothing written'); continue
    v = np.frombuffer(un(J['hv']), np.uint8).reshape(-1, 5); B = np.stack([(v[:, k >> 3] >> (k & 7)) & 1 for k in range(37)], 1).astype(bool); C = B.copy(); note = []; ends = sorted({0, J.get('long') or J.get('solid') or len(v), J.get('solid') or len(v), len(v)})
    for a, b in zip(ends[:-1], ends[1:]):
        if b - a < 40: continue
        s = B[a:b].sum(0)
        for k in range(36):
            e, i = divmod(k, 12); side = [e * 12 + (i + d) % 12 for d in (-1, 1)] + [q * 12 + i for q in (e - 1, e + 1) if 0 <= q < 3]; side = [q for q in side if s[q] > 0] or [e * 12 + (i + d) % 12 for d in (-2, 2)]
            if s[k] < .35 * np.median(s[side]): C[a:b, k] |= B[a:b][:, side].any(1); note.append((k, int(s[k]), int(C[a:b, k].sum())))
    if note: o = np.zeros_like(v); [np.bitwise_or.at(o, (slice(None), k >> 3), C[:, k].astype(np.uint8) << (k & 7)) for k in range(37)]; J['hv'] = base64.b64encode(z(o.tobytes())).decode(); json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False)
    print(n, note)
