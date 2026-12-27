"""Packs the models in game/3d tighter without changing a single byte of what comes out: neighbours in a mesh are alike, so only the differences are kept.
python tools/pack.py            run it last, after live.py, studio.py, front.py or props.py. Packing twice does nothing.
  p<stride>:  each byte of a vertex in a lane of its own, as differences    i<2|4>:  indices as differences
  k<knots>:  strands of hair: a strand goes on the way it was going, so only how much it turns at each knot is kept"""
import base64, glob, json, os, sys, zlib
import numpy as np
z = lambda b: (lambda c: c.compress(b) + c.flush())(zlib.compressobj(9, zlib.DEFLATED, -15, 9))
def un(s):
    k, _, d = s.rpartition(':'); b = zlib.decompress(base64.b64decode(d), -15)
    if not k: return b
    n = int(k[1:]); a = np.frombuffer(b, 'u1')
    if k[0] == 'p': return np.cumsum(a.reshape(n, -1), axis=1, dtype='u1').T.tobytes()
    if k[0] == 'k': u = a[:a.size // 2].astype('i4') | a[a.size // 2:].astype('i4') << 8; d = ((u >> 1) ^ -(u & 1)).reshape(4, -1, n); d[:, :, 1:] = np.cumsum(d[:, :, 1:], axis=2); return np.cumsum(d, axis=2).transpose(1, 2, 0).astype('<i2').tobytes()
    q = np.frombuffer(a.reshape(4, -1).T.tobytes(), '<u4').astype('i8'); return np.cumsum((q >> 1) ^ -(q & 1)).astype(f'<u{n}').tobytes()
def tight(b, k, stride):
    if k == 'i': x = np.diff(np.frombuffer(b, f'<u{stride}').astype('i8'), prepend=0); q = np.frombuffer(((x << 1) ^ (x >> 63)).astype('<u4').tobytes(), 'u1').reshape(-1, 4).T.tobytes(); t = f'i{stride}:'
    elif k == 'hs': h = np.frombuffer(b, '<i2').reshape(-1, stride, 4).transpose(2, 0, 1).astype('i4'); d = np.diff(h, axis=2, prepend=0); d[:, :, 2:] = d[:, :, 2:] - (h[:, :, 1:-1] - h[:, :, :-2]); d = (d + 32768 & 65535) - 32768; u = ((d << 1) ^ (d >> 31)) & 65535; q = (u & 255).astype('u1').tobytes() + (u >> 8).astype('u1').tobytes(); t = f'k{stride}:'
    else: q = np.diff(np.frombuffer(b, 'u1').reshape(-1, stride), axis=0, prepend=np.zeros((1, stride), 'u1')).T.tobytes(); t = f'p{stride}:'
    return min(base64.b64encode(z(b)).decode(), t + base64.b64encode(z(q)).decode(), key=len)
if __name__ == '__main__':
    G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game', '3d'); A = B = 0
    for f in sorted(glob.glob(G + '/**/*.json', recursive=True)):
        j = json.load(open(f)); a = os.path.getsize(f)
        if 'v' not in j: continue
        for k in ('v', 'i', 'i1', 'i2', 'i3', 'hs', 'hc', 'hb', 'hv'):
            if k not in j or ':' in j[k][:4] and (k != 'hs' or j[k][0] == 'k'): continue
            st = (2 if j['verts'] < 65536 else 4) if k[0] == 'i' and 'knots' in j else 4 if k == 'i' else dict(v=32, hs=j['knots'], hc=4, hb=2, hv=5)[k] if 'knots' in j else 12 if f.endswith('soft.json') else 16
            b = un(j[k]); s = tight(b, k[0] if k[0] == 'i' else k, st); assert un(s) == b, (f, k); j[k] = s
        json.dump(j, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); A += a; B += os.path.getsize(f)
    print(round(A / 1e6, 1), '->', round(B / 1e6, 1), 'MB')
