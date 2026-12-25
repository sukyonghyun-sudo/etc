"""Knits the wool: every loop of yarn is laid the way a needle lays it, seen from the front (knit) or from the back (purl), so that a jumper
is made of stitches, a scarf of ribs and an old man's cardigan of cables. Left half of a picture: how much light comes off it; right half: how high it stands.
usage: python tools/weave.py game/3d     writes knit_plain, knit_rib and knit_aran and puts them on the shelf (look.json)
       python tools/weave.py game/3d tweed      only the tweed of the old man's cap (c_boucle.webp), pale warp, dark weft"""
import sys, os, json
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
D = sys.argv[1] if len(sys.argv) > 1 else 'game/3d'; N, BIG = 1024, 2048; rng = np.random.default_rng(12)
def loop(purl=False, S=256, tall=.76, r=.215):
    """One stitch of an endless piece: height, how far round the yarn, how far along it. Width 1, a row is `tall` high."""
    H = int(S * tall); z = np.full((H, S), -9.); a, l = np.zeros((H, S)), np.zeros((H, S)); t = np.linspace(0, 2 * np.pi, 520, endpoint=False); y, x = np.mgrid[0:H, 0:S]; x, y = (x + .5) / S, (y + .5) / S
    X, Y, Z = t / (2 * np.pi) + .245 * np.sin(2 * t), -.86 * tall * np.cos(t), .20 * np.cos(2 * t) * (1 if purl else -1); dX, dY = np.gradient(X), np.gradient(Y); q = np.hypot(dX, dY); dX, dY = dX / q, dY / q
    for row in (-2, -1, 0, 1, 2):
        for wale in (-1, 0, 1):
            for k in range(len(t)):
                cx, cy = X[k] + wale, Y[k] + row * tall + .5 * tall; i0, i1, j0, j1 = max(int((cx - r) * S), 0), min(int((cx + r) * S) + 2, S), max(int((cy - r) * S), 0), min(int((cy + r) * S) + 2, H)
                if i0 >= i1 or j0 >= j1: continue
                u, v = x[j0:j1, i0:i1] - cx, y[j0:j1, i0:i1] - cy; d2 = u * u + v * v; h = Z[k] + np.sqrt(np.maximum(r * r - d2, 0)); w = (d2 < r * r) & (h > z[j0:j1, i0:i1]); z[j0:j1, i0:i1][w] = h[w]; a[j0:j1, i0:i1][w] = ((u * -dY[k] + v * dX[k]) / r)[w]; l[j0:j1, i0:i1][w] = t[k] / (2 * np.pi)
    z[z < -8] = z[z > -8].min() - .10; return z, a, l
def smooth(n, s, seed): g = np.random.default_rng(seed).normal(0, 1, (n, n)); q = gaussian_filter(g, s, mode='wrap'); return q / q.std()
def piece(name, cols, rows, how):
    """how: a letter for every stitch across, k seen from the front, p from behind, c in a cable of six. A ribbed piece draws together: its purled stitches sink and grow narrow."""
    kn, pu = loop(), loop(True); K = len(how); purl = np.array([c == 'p' for c in how]); rope = np.array([c == 'c' for c in how]); w = np.where(purl, .62, 1.19) if any(purl) else np.ones(K); edge = np.r_[0, np.cumsum(w)] / w.sum() * K; y, x = np.mgrid[0:BIG, 0:BIG] / BIG; u, v = x * cols, y * rows
    big = smooth(256, 9, 3), smooth(256, 9, 4), smooth(256, 26, 5), smooth(256, 3.2, 6), smooth(256, 3.2, 7); up = lambda g, k: np.real(map_coordinates(g, [(y * 256) % 256, (x * 256) % 256], order=1, mode='wrap')) * k
    u = u + up(big[0], .10) + up(big[3], .055); v = v + up(big[1], .13) + up(big[4], .050)   # no hand holds the yarn equally tight twice
    g = np.floor(u / K); f = u - g * K; i = np.clip(np.searchsorted(edge, f, side='right') - 1, 0, K - 1); fu = np.clip((f - edge[i]) / (edge[i + 1] - edge[i]), 0, .9999); row = np.floor(v); fv = v - row; back = purl[i]; lift = np.zeros_like(f)
    for c0 in np.flatnonzero(rope & ~np.roll(rope, 1)):   # two ropes of three stitches that change places every eight rows, always the same one in front
        x0, x1 = edge[c0], edge[c0 + 6]; at = (f >= x0) & (f < x1); q = (f[at] - x0) / (x1 - x0) * 6 - 3; r = v[at] / 8; n_ = np.floor(r); z_ = r - n_; go = np.clip((z_ - .18) / .64, 0, 1); go = go * go * (3 - 2 * go) * 2 - 1; over = np.sin(np.pi * np.clip((z_ - .10) / .80, 0, 1)); best = np.full(q.shape, -9.); fu_, idx = np.zeros_like(q), np.zeros(q.shape, int)
        for front in (0, 1):   # the rope behind goes from left to right, the one in front from right to left
            d = q - (go if front else -go) * -1.42; h_ = np.sqrt(np.clip(1 - (d / 1.72) ** 2, 0, 1)) * .95 + (1 if front else -1) * .62 * over; ok = (np.abs(d) < 1.62) & (h_ > best); best[ok] = h_[ok]; k_ = np.clip((d[ok] / 1.62 + 1) * 1.5, 0, 2.9999); fu_[ok] = k_ - np.floor(k_); idx[ok] = np.floor(k_).astype(int) + 3 * front
        no = best < -8; best[no] = -.75; fu_[no] = .5; fu[at] = np.where(no, fu[at], fu_); i[at] = c0 + idx; lift[at] = best * .62 + .10
    S = kn[0].shape[1]; Hh = kn[0].shape[0]; pick = lambda q: np.where(back, q[1][(fv * Hh).astype(int), (fu * S).astype(int)], q[0][(fv * Hh).astype(int), (fu * S).astype(int)]); z, a, l = (pick((kn[k], pu[k])) for k in range(3)); st = (g * K + i).astype(int) % cols; rw = row.astype(int) % rows
    one = np.random.default_rng(8).normal(0, 1, (rows, cols)); line = np.random.default_rng(9).normal(0, 1, rows); per = one[rw, st]; along = (st + l) * 1.0
    ply = np.sin(2 * np.pi * (l * 5.0) + a * 2.6 + per * .7); fine = np.sin(2 * np.pi * (l * 17 + per * 3) + a * 9 + 3 * np.sin(l * 40 + per * 9)); hair = gaussian_filter(rng.normal(0, 1, (BIG, BIG)), (.8, 2.2), mode='wrap'); hair /= hair.std(); hair2 = gaussian_filter(rng.normal(0, 1, (BIG, BIG)), (2.0, .7), mode='wrap'); hair2 /= hair2.std()
    rib = np.zeros_like(z)
    if any(purl):   # the knitted stitches of a rib stand up, round as a finger
        q = np.linspace(0, K, 4096, endpoint=False); ib = np.clip(np.searchsorted(edge, q, side='right') - 1, 0, K - 1); m = gaussian_filter((~purl[ib]).astype(float), 4096 / K * .30, mode='wrap'); m = (m - m.min()) / np.ptp(m); rib = m[(f / K * 4096).astype(int) % 4096] ** .8
    h = z + .020 * ply * np.sqrt(np.clip(1 - a * a, 0, 1)) + .010 * fine + .012 * hair + .009 * hair2 + .025 * per + rib * .62 + lift; h = gaussian_filter(h, .9, mode='wrap'); deep = h - gaussian_filter(h, BIG / cols * .42, mode='wrap') * .55 - gaussian_filter(h, BIG / cols * 1.6, mode='wrap') * .45
    wool = up(smooth(256, 1.6, 21), 1) * .05 + (np.random.default_rng(13).normal(0, 1, (rows, cols * 2))[rw, ((st + l) * 2).astype(int) % (cols * 2)]) * .055 + line[rw] * .025   # the dye never took evenly: it changes along the yarn
    lum = np.clip(.66 + 1.25 * deep + .07 * rib, .16, 1.6) * (1 + wool) * (1 + .055 * ply) * (1 + .05 * hair + .035 * hair2 + .03 * fine); lum = gaussian_filter(lum, .7, mode='wrap'); sm = lambda q: q.reshape(N, 2, N, 2).mean((1, 3)); lum, h = sm(lum), sm(h); lum = lum / lum.mean(); lo, hi = np.percentile(h, (.2, 99.8)); u8 = lambda q: np.round(np.clip(q, 0, 1) * 255).astype('u1')
    Image.fromarray(np.concatenate([u8(np.sqrt(lum / 3)), u8((h - lo) / (hi - lo))], 1)).convert('RGB').save(f'{D}/{name}.webp', quality=80, method=6); print(name, 'height', round(hi - lo, 3), 'stitches wide', cols, 'rows', rows, os.path.getsize(f'{D}/{name}.webp') // 1000, 'kB', 'lum', round(float(lum.std()), 3)); return (hi - lo) / cols
def tweed(ends=16):
    """Coarse country tweed, one over and one under: pale yarns up and down, dark ones across, no two of them out of the same vat, neps of other wool in both. The dye picture has its own light and shade: every float is a small cushion."""
    g = np.random.default_rng(31); y, x = np.mgrid[0:BIG, 0:BIG] / BIG * ends; up = lambda q, k: zoom(np.pad(q, 2, mode='wrap'), BIG / 256, order=1)[2 * BIG // 256:2 * BIG // 256 + BIG, 2 * BIG // 256:2 * BIG // 256 + BIG] * k; x = x + up(smooth(256, 9, 71), .07) + up(smooth(256, 2.6, 72), .045); y = y + up(smooth(256, 9, 73), .07) + up(smooth(256, 2.6, 74), .045)
    i, j = np.floor(x).astype(int), np.floor(y).astype(int); u, v = x - i - .5, y - j - .5; i, j = i % ends, j % ends; warp = (i + j) % 2 == 0; a, b = np.where(warp, u, v), np.where(warp, v, u); slub = up(smooth(256, 3.5, 75), .05)   # a: across the yarn, b: along it
    h = np.sqrt(np.clip(1 - (a / (.50 + slub)) ** 2, 0, 1)) * np.sqrt(np.clip(1 - (b / .66) ** 2, 0, 1)); pale = np.array([(.62, .47, .36), (.66, .50, .40), (.50, .45, .43), (.60, .42, .33), (.68, .56, .44), (.46, .40, .37), (.63, .45, .37), (.58, .47, .38)])[g.integers(0, 8, ends)] * g.uniform(.88, 1.12, (ends, 1)); dark = np.array([(.060, .038, .028), (.075, .046, .034), (.050, .036, .034), (.090, .052, .036)])[g.integers(0, 4, ends)] * g.uniform(.85, 1.2, (ends, 1))
    C = np.where(warp[..., None], pale[i], dark[j]); nep = up((smooth(256, 1.7, 76) > 2.0).astype(float), 1.) ; C = C * (1 - .7 * nep[..., None]) + np.array([.44, .25, .13]) * .7 * nep[..., None]; ply = np.sin(2 * np.pi * (b * 2.6 + a * 1.1) + 1.5 * np.sin(i * 3. + j * 5.)); fib = lambda s: (lambda q: q / q.std())(gaussian_filter(g.normal(0, 1, (BIG, BIG)), s, mode='wrap')); f = np.where(warp, fib((3.2, .8)), fib((.8, 3.2)))
    lum = (.16 + 1.02 * h ** .85) * (1 + .13 * ply * h) * (1 + .15 * f) * (1 + up(smooth(256, 14, 77), .05)); hair = gaussian_filter((g.random((BIG, BIG)) > .99965).astype(float), (5, 1.1), mode='wrap') + gaussian_filter((g.random((BIG, BIG)) > .99965).astype(float), (1.1, 5), mode='wrap'); lum = lum + np.clip(hair * 9, 0, .5) * .35; C = np.clip(gaussian_filter(C * lum[..., None], (.8, .8, 0), mode='wrap'), 0, 1); C = C.reshape(N, 2, N, 2, 3).mean((1, 3)); Image.fromarray(np.round(np.sqrt(C) * 255).astype('u1')).save(f'{D}/c_boucle.webp', quality=84, method=6); print('tweed', C.mean((0, 1)).round(3), os.path.getsize(f'{D}/c_boucle.webp') // 1000, 'kB')
if sys.argv[2:] == ['tweed']: tweed(); sys.exit()
tweed()
span = {'knit_plain': piece('knit_plain', 48, 64, 'k'), 'knit_rib': piece('knit_rib', 48, 64, 'kkpp'), 'knit_aran': piece('knit_aran', 48, 64, 'ppkkppccccccppkkppkkppkk')}   # as high as it is in a tile one unit wide
f = f'{D}/look.json'; J = json.load(open(f)); J['cloth'] = [c for c in J['cloth'] if c not in span and c != 'knitted_fleece'] + list(span); J['span'].update({k: float(v) for k, v in span.items()}); json.dump(J, open(f, 'w')); print(J['cloth'], span)
if os.path.exists(f'{D}/knitted_fleece.webp'): os.remove(f'{D}/knitted_fleece.webp')   # a photograph of somebody else's jumper; nothing is made of it any more
