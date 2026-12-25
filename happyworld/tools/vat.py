"""The clothes, dyed again to the photograph, and the stripes of a jersey made to run straight.
usage: python tools/vat.py game/3d [who ...]     once, after hem.py; a second time changes nothing
In the photograph the clothes are darker than one remembers, and so the faces are what one sees. DYE: what each cloth is multiplied with (measured on the same garment in both pictures)."""
import sys, json, zlib, base64, os, numpy as np
from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pack import un, tight
D, WHO = sys.argv[1], sys.argv[2:] or ['band', 'nubi', 'bang', 'yeong', 'nugu', 'chuk', 'oks', 'dani']
T = [('p', '<i2', 3), ('st', '<i2'), ('r', '<i2', 3), ('fur', '<i2'), ('n', 'i1', 3), ('m', 'u1'), ('c', 'u1', 3), ('ao', 'u1'), ('b', 'u1', 4), ('w', 'u1', 4)]
COAT = dict(band='sweater', nubi='stripes', bang='cord', yeong='blouse', nugu='denim', chuk='cardi', oks='cardi', dani='melton')
DYE = dict(
    band=dict(sweater=[(.70, .60, .60), (.52, .46, .48)], ribs=(.70, .60, .60)),
    nubi=dict(stripes=[(.80, .69, .59), (.72, .62, .70), (.80, .69, .59), (.72, .66, .66), (.80, .69, .59), (.74, .68, .70), (.80, .69, .59)], denim=(.40, .42, .45), trousers=(.40, .42, .45), seam=dict(denim=(.62, .74, 1.2)), thread=(.66, .76, 1.2)),
    bang=dict(cord=(.82, .72, .95), polo=(1.0, .70, .84), seam=dict(cord=(.74, .66, .62)), thread=(.74, .66, .62)),
    yeong=dict(blouse=(.96, .90, .80), floral=(.86, .68, .62), piping=(.90, .84, .76)),
    nugu=dict(denim=(.88, .88, .90), tee=(.86, .80, .72), ribs=(.86, .80, .72), seam=dict(denim=(.72, .82, 1.1)), thread=(.72, .82, 1.1)),
    chuk=dict(cardi=(.72, .64, .58), ribs=(.72, .64, .58), tweed=(.50, .45, .38)))
SKIN = dict(yeong=(.89, .79, .77))   # and what they are made of themselves: Lucy came out paler than she is
# and once more for the film the camera has now (tools/film.py), every dye by itself, at every step of brightness; hair is in tools/wig.py ROOT and TIP
FILM = dict(
    band=dict(skin=(.87, .95, .79), nose=(.97, 1.0, .90), sweater=[(.93, .97, 1.26), (1.12, .97, .98)], ribs=(.93, .97, 1.26)),
    nubi=dict(skin=(1.02, .98, 1.35), nose=(.93, 1.05, .70), denim=(.92, 1.04, 1.01), trousers=(.92, 1.04, 1.01)),
    bang=dict(skin=(1.0, .94, .85), cord=(1.0, .95, .74), polo=(.92, .76, .82)),
    yeong=dict(skin=(.99, 1.03, 1.02)),
    nugu=dict(skin=(.92, 1.0, 1.02), nose=(1.14, .98, 1.22), denim=(.92, 1.05, 1.03)),
    chuk=dict(cardi=(1.0, .82, .85), ribs=(1.0, .82, .85)))
NOSE = dict(band=(140, 109, 160), nubi=(165, 70, 28), nugu=(110, 147, 81))
def same(c, ref, far=.24):
    """dots dyed in the same vat, however light or dark"""
    h = lambda q: np.log((q + .01) / (q @ np.array([.2126, .7152, .0722]) + .01)[..., None]); return np.abs(h(c) - h(np.asarray(ref, float))).max(1) < far
def basis(p, o): x, y, z = p.T; return np.stack([x ** i * y ** j * z ** k for i in range(o + 1) for j in range(o + 1 - i) for k in range(o + 1 - i - j)], 1)
def straight(d, v, mi, keep):
    """Every piece was cut from the bolt with the stripes running across it. What wavers is our own rounding: lay a smooth curve through it."""
    s = np.flatnonzero(v['m'] == mi); p, st = v['p'][s] / 32767 * 4, v['st'][s] / 32767 * 8; ix = np.frombuffer(un(d['i']), '<u2' if d['verts'] < 65536 else '<u4').reshape(-1, 3); _, w = np.unique(np.concatenate([v['p'][s], v['st'][s][:, None]], 1), axis=0, return_inverse=True); w = w.ravel(); mp = np.full(len(v), -1); mp[s] = w; f = mp[ix]; f = f[(f >= 0).all(1)]; e = np.concatenate([f[:, :2], f[:, 1:]]); L = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (w.max() + 1,) * 2))[1][w]; far = 0
    for k in np.unique(L):
        q = L == k
        if q.sum() < 200 or np.ptp(st[q]) < .5: continue
        c = p[q].mean(0); g = np.ptp(p[q], axis=0).max(); A = basis((p[q] - c) / g, 4); co = np.linalg.lstsq(A, st[q], rcond=None)[0]; off = np.abs(A @ co - st[q]); co = np.linalg.lstsq(A * (off < .25)[:, None], st[q] * (off < .25), rcond=None)[0]; n = A @ co; ok = np.abs(n - st[q]) < .30; far = max(far, np.abs(n - st[q])[ok].std()); st[q] = np.where(ok, n + (st[q] - n) * keep, st[q])
    v['st'][s] = np.clip(np.round(st / 8 * 32767), -32767, 32767); return far
def pits(d, v, mi):
    """Under the arm two layers lie so close that now one shows and now the other. The light for them was worked out with the arms hanging, and there it is black: a hand's breadth round the armhole no cloth is darker than a fold is."""
    ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); p = v['p'] / 32767 * 4; x, y = np.abs(p[:, 0]), p[:, 1]; f = .40 * ss(.36, .48, x) * ss(1.02, .90, x) * ss(1.38, 1.55, y) * ss(2.50, 2.36, y) * (v['m'] == mi); a = v['ao'] / 255; n = int((f > a + .02).sum()); v['ao'] = np.round(np.maximum(a, f) * 255); return n
def bare(d, v, mi):
    """A ring of cloth used to lie round each armhole and hide where sleeve and body met. They are sewn together now (tools/seam.py), and all it did was to crumple in the armpit: take it off."""
    ix = np.frombuffer(un(d['i']), '<u2' if d['verts'] < 65536 else '<u4').reshape(-1, 3).astype(int); s = np.flatnonzero(v['m'] == mi); _, w = np.unique(v['p'][s], axis=0, return_inverse=True); w = w.ravel(); mp = np.full(len(v), -1); mp[s] = w; f = mp[ix]; f = f[(f >= 0).all(1)]; e = np.concatenate([f[:, :2], f[:, 1:]]); L = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (w.max() + 1,) * 2))[1][w]; off = np.zeros(len(v), bool)
    for k in np.unique(L):
        q = s[L == k]; p = v['p'][q] / 32767 * 4; c = (p.min(0) + p.max(0)) / 2
        if len(q) > 200 and np.ptp(v['st'][q]) == 0 and .4 < abs(c[0]) < .8 and 1.6 < c[1] < 2.4: off[q] = True
    if not off.any(): return v, 0
    keep = ~off[ix[:, 0]]; to = np.cumsum(~off) - 1; d['fur'] = int(keep[:d['fur'] // 3].sum()) * 3; ix = to[ix[keep]]; v = v[~off]; d['verts'], d['tris'] = len(v), len(ix); wide = len(v) >= 65536; d['i'] = tight(ix.astype('<u4' if wide else '<u2').tobytes(), 'i', 4 if wide else 2); return v, int(off.sum())
if __name__ == '__main__':
    for n in WHO:
        f = f'{D}/{n}.json'; d = json.load(open(f))
        if n in SKIN and not d.get('skin'):
            d['skin'] = 1; v = np.frombuffer(un(d['v']), T).copy(); c = (v['c'] / 255.) ** 2; k = (v['m'] == 0) & (c[:, 0] > c[:, 1] * 1.8) & (c[:, 2] < c[:, 1] * 1.08); v['c'][k] = np.round(np.sqrt(np.clip(c[k] * SKIN[n], 0, 1)) * 255); d['palm'] = [round(a * b, 5) for a, b in zip(d['palm'], SKIN[n])]; d['v'] = tight(v.tobytes(), 'v', 32); json.dump(d, open(f, 'w'), separators=(',', ':')); print(n, 'skin', int(k.sum()), 'dots of', int((v['m'] == 0).sum()))
        if d.get('vat') and n in FILM and not d.get('film'):
            q = FILM[n]; d['film'] = 1; v = np.frombuffer(un(d['v']), T).copy(); c = (v['c'] / 255.) ** 2; m0 = v['m'] == 0; note = []; x = lambda q, k: [round(float(a) * b, 4) for a, b in zip(q, k)]
            nose = m0 & same(c, (np.array(NOSE[n]) / 255.) ** 2) if n in NOSE else m0 & False; skin = m0 & same(c, d['palm']) & ~nose; note.append(f'skin {skin.sum()} nose {nose.sum()} of {m0.sum()}')
            for k, g in ((skin, q.get('skin')), (nose, q.get('nose'))):
                if g: v['c'][k] = np.round(np.sqrt(np.clip(c[k] * g, 0, 1)) * 255)
            if q.get('skin'): d['palm'] = [round(a * b, 5) for a, b in zip(d['palm'], q['skin'])]
            for m in d['mats']:
                k = q.get(m['name'])
                if k is None: continue
                if m.get('bands'): m['bands'] = [[b[0]] + x(b[1:], k[i % 2]) for i, b in enumerate(m['bands'])]
                else: a = 'tint' if 'tint' in m else 'base'; m[a] = x(m[a], k)
                note.append(m['name'])
            d['v'] = tight(v.tobytes(), 'v', 32); json.dump(d, open(f, 'w'), separators=(',', ':')); print(n, 'for the film:', *note)
        if d.get('vat'): print(n, 'as it was'); continue
        v = np.frombuffer(un(d['v']), T).copy(); d['vat'] = 1; c = DYE.get(n, {}); note = []
        for i, m in enumerate(d['mats']):
            k = c.get(m['name']); x = lambda q, k: [round(float(a) * b, 4) for a, b in zip(q, k)]
            if m['name'] == COAT[n]: note.append(f'{pits(d, v, i)} dots under the arms were black')
            if m['name'] in c.get('seam', {}): m['seam'] = x(m['seam'][:3], c['seam'][m['name']]) + m['seam'][3:]
            if m.get('bands'):
                v, k_ = bare(d, v, i); note.append(f"{k_} dots of a ring taken off") if k_ else None
                note.append(f"{m['name']} wavered {straight(d, v, i, .22 if n == 'nubi' else .40):.3f}")
                if k: m['bands'] = [[b[0]] + x(b[1:], q) for b, q in zip(m['bands'], k)]
            elif k: a = 'tint' if 'tint' in m else 'base'; m[a] = x(m[a], k)
        d['v'] = tight(v.tobytes(), 'v', 32); json.dump(d, open(f, 'w'), separators=(',', ':')); print(n, *note)
