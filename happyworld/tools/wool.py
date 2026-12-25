"""Brows as they are on the photograph: wool rubbed into a roll, with lumps in it, and all round it the ends that would not lie down.
usage: python tools/wool.py game/3d [who ...]      after wig.py; may be run again (the roll is only made lumpy once), then hulls.mjs, pack.py, weigh.py"""
import sys, json
D_, WHO_ = sys.argv[1], sys.argv[2:] or ['bang', 'band', 'nubi', 'yeong', 'nugu', 'dani', 'oks']; sys.argv = ['x', D_]
from heads import *
from brows import smooth_n
PILE = .62      # how much of the nap of the face stands on it (it was .34, shaved)
THICK = dict(oks=.80, yeong=.92, nubi=.92)      # hers are finer, so are the hairs
def grain(p, f, seed):      # soft lumps, no two alike
    return noise(p + seed * 3.1, f, 9) * .6 + noise(p[:, [1, 2, 0]] + seed * 1.7, f * 2.1, 7) * .4
def main(n):
    H, C_, R, g_ = cutting(n); f = f'{D_}/{n}.json'; J = json.load(open(f)); a, ix = load(J); k = pieces(a, ix); P = a['p'] / 32767 * 4; fr = a['fur'] / 32767; size = np.bincount(k); q16 = lambda x, s=4: np.clip(np.round(x / s * 32767), -32767, 32767).astype('<i2'); K = J['knots']; g = np.random.default_rng(61 + len(n)); w = THICK.get(n, 1.)
    hs = np.frombuffer(unz(J['hs']), '<i2').reshape(-1, K, 4).copy(); hc = np.frombuffer(unz(J['hc']), 'u1').reshape(-1, 4).copy(); hb = np.frombuffer(unz(J['hb']), 'u1').reshape(-1, 2).copy(); drop = np.zeros(len(hs), bool); new = [[], [], []]
    for q in np.flatnonzero(size == 434):
        j = np.flatnonzero(k == q); m = P[j].mean(0)
        if a['b'][j[0], 0] != 2 or a['m'][j[0]] != 0 or m[2] < .3 or m[1] < J['eye'][0][1] + .08: continue
        i = np.searchsorted(j, ix[np.isin(ix, j).all(1)]); ring = P[j].reshape(31, 14, 3); mid = ring.mean(1); M = norm(grad(H.shell, mid)); T = norm(np.gradient(mid, axis=0)); t = np.linalg.norm(ring - mid[:, None], axis=2).mean(1); sd = np.sign(m[0]); mid_ = np.repeat(mid, 14, 0); N0 = norm(P[j] - mid_ + 1e-9); up = np.clip((N0 * np.repeat(M, 14, 0)).sum(1), -1, 1); c0 = np.median((a['c'][j] / 255.) ** 2, 0) if not J.get('wool_') else V(*J['wool_'][0 if sd < 0 else 1])
        tree = cKDTree(P[j]); root = hs[:, 0, :3] / 32767. * 4; near = tree.query(root)[0] < .034; drop |= near & (hb[:, 0] == 2) & ((hb[:, 1] & 31 > 7) | (hb[:, 1] >= 64))
        if not J.get('wool_'):      # lumps
            p = P[j]; h = grain(p, 30, sd + 2); fat = np.repeat(np.clip(t / t.max(), .15, 1), 14); p = p + N0 * (h * .0150 * fat * ss(-.75, .1, up))[:, None]; N = smooth_n(p, i); N *= np.sign((N * N0).sum()); a['p'][j] = q16(p); a['r'][j] = q16(p); a['n'][j] = np.round(N * 127); a['fur'][j] = int(PILE * 32767)
            fleck = grain(p, 62, sd + 5); a['c'][j] = u8(np.sqrt(np.clip(c0 * (1 + .80 * np.clip(h, -1, 1) + .55 * np.clip(fleck, -1, 1))[:, None].clip(.42, 2.1), 0, 1))); a['ao'][j] = np.clip(a['ao'][j] * (1 + .30 * np.clip(h, -1, 1)), 0, 255).astype('u1')
        p, nn, ao = P[j] if J.get('wool_') else a['p'][j] / 32767 * 4, a['n'][j] / 127., a['ao'][j] / 255.
        # the hairs: they leave the roll on every side, a little towards the thin end, and bend back to it; nowhere do two neighbours do the same
        A = np.linalg.norm(np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]), axis=1); cen = (nn[i].mean(1) * np.repeat(M, 14, 0)[i[:, 0]]).sum(1); wt = A * ss(-.55, -.1, cen); nt, ns = (640, 300) if K < 30 else (240, 560); one = np.arange(nt + ns) >= nt; tr = g.choice(len(i), nt + ns, p=wt / wt.sum()); b = g.dirichlet((1, 1, 1), nt + ns)[:, :, None]; q0 = (p[i[tr]] * b).sum(1); n0 = norm((nn[i[tr]] * b).sum(1)); l_ = (ao[i[tr]] * b[..., 0]).sum(1); a_ = np.repeat(T, 14, 0)[i[tr, 0]] * sd; side = norm(np.cross(n0, a_)); th = np.where(one, g.uniform(-3.1, 3.1, nt + ns), g.normal(0, 1.25, nt + ns))[:, None]; lay = np.cos(th) * a_ + np.sin(th) * side
        rise = np.where(one, g.uniform(.45, 1.5, nt + ns), g.uniform(.40, 1.1, nt + ns))[:, None]; L = (np.where(one, g.gamma(5., .0045, nt + ns).clip(.010, .036), g.uniform(.013, .025, nt + ns)) * w)[:, None]; d = norm(lay + n0 * rise); e = g.normal(0, 1, (nt + ns, 3)); s = np.linspace(0, 1, K); turn = g.normal(0, 1, (nt + ns, 1)); across = norm(np.cross(n0, lay)); curl = np.where(one, 1.0, .55)[:, None]; pt = np.stack([q0 - n0 * .003 + L * (d * u - n0 * rise * .30 * u * u + across * turn * curl * .55 * u * u + (across * np.sin(u * 6 + e[:, :1] * 3) + n0 * np.cos(u * 5 + e[:, 1:2] * 3)) * .10 * u * curl) for u in s], 1)
        o_ = H.shell(pt.reshape(-1, 3)).reshape(pt.shape[:2]); low = np.maximum(.003 - o_, 0); pt += norm(grad(H.shell, pt.reshape(-1, 3))).reshape(pt.shape) * low[..., None]      # none of them goes through the forehead
        dye = c0 * np.where(one, g.uniform(.80, 1.35, nt + ns), g.choice([.68, .98, 1.32], nt + ns, p=[.28, .44, .28]) * g.uniform(.9, 1.1, nt + ns))[:, None] + .004; root_, tip_ = V(*J['root']), V(*J['tip']); light = np.clip(l_[:, None] * (1.02 + .20 * s[None]), 0, 1)
        new[0].append(np.concatenate([q16(pt), q16(np.clip(light, 0, 1)[..., None], 1)], 2)); new[1].append(np.concatenate([u8(np.sqrt(np.clip(dye / (.5 * root_ + .5 * tip_), 0, 1))), u8(np.where(one, .0009, g.uniform(.0050, .0085, nt + ns) * w)[:, None] / .064)], 1)); new[2].append(np.stack([np.full(nt + ns, 2), np.where(one, 64, 8 + g.integers(0, 8, nt + ns) + 32)], 1).astype('u1')); J.setdefault('wool__', []).append([float(sd)] + [float(x) for x in c0])
    # the ends of the yarn that lie on the face were lit as if they were still under the wig, and looked burnt
    if n != 'nubi':
        w_ = hb[:, 1] < 32; ao_ = hs[..., 3] / 32767.; tp = hs[:, -1, :3] / 32767. * 4; best = ao_[:, K // 4:3 * K // 4].max(1); see = w_ & (tp[:, 2] > -.1) & (tp[:, 1] < .80) & (hb[:, 0] == 2); lo = ao_[:, K // 2:] < .52 * best[:, None]; fix = see & lo.any(1); ao_[fix, K // 2:] = np.maximum(ao_[fix, K // 2:], .52 * best[fix, None]); hs[..., 3] = np.round(ao_ * 32767); print('   ends let out into the light', int(fix.sum()))
        if n != 'yeong':      # nor are the darkest threads the ones that hang in front of the pale skin
            c_ = (hc[:, :3] / 255.) ** 2; l_ = c_.mean(1); md = np.median(l_[w_]); dim = see & (l_ < md * 1.05) & (tp[:, 1] < .62); hc[dim, :3] = u8(np.sqrt(np.clip(c_[dim] * (md * 1.05 / np.maximum(l_[dim], 1e-5))[:, None], 0, 1)))
            if n == 'dani' and not J.get('salt'): J['salt'] = 1; g_y = w_ & (l_ > md * 2.6); hc[g_y, :3] = u8(np.sqrt(np.clip(c_[g_y] * V(.42, .50, .66), 0, 1))); print('   grey hairs less white', int(g_y.sum()))
    if n == 'oks':      # a few short ones came down over the hairline by themselves and hung there like fluff
        P_ = hs[..., :3] / 32767. * 4; z = np.flatnonzero((hb[:, 1] < 32) & (np.abs(P_[:, -1, 0]) < .34) & (P_[:, -1, 1] < .635) & (P_[:, -1, 2] > .40)); P_[z] = P_[z, :1] + (P_[z] - P_[z, :1]) * .50; hs[z, :, :3] = q16(P_[z]); print('   pulled back from the forehead', len(z))
    if n == 'yeong':
        yarn_ = cKDTree(hs[hb[:, 1] < 32][:, ::3, :3].reshape(-1, 3) / 32767. * 4); P = a['p'] / 32767 * 4; c = (a['c'] / 255.) ** 2; z = np.flatnonzero((a['b'][:, 0] == 2) & (a['m'] == 0) & (size[k] == 602) & (P[:, 1] < .46) & (P[:, 2] > -.22)); z = z[yarn_.query(P[z])[0] > .035]; sh = H.shell(P[z]); go = np.maximum(sh + .035, 0); P[z] -= norm(grad(H.shell, P[z])) * go[:, None]; a['p'][z] = q16(P[z]); a['r'][z] = q16(P[z]); a['fur'][z] = int(.03 * 32767); print('   of the cap under her wig tucked away', int((go > 0).sum()))
        if not J.get('bloom'):      # her flowers were half drowned in the curls
            J['bloom'] = 1; fl = np.flatnonzero((a['b'][:, 0] == 2) & (np.abs(a['fur'] / 32767 - .222) < .0005) & (H.shell(P) > .02)); hd_ = np.stack([norm(V(*d)) for d in ((.50, .80, .42), (.69, .61, .38), (-.76, .46, .40))]); w = (norm(P[fl]) @ hd_.T).argmax(1); P[fl] += hd_[w] * .040 + V(0, 0, .012); a['p'][fl] = q16(P[fl]); a['r'][fl] = q16(P[fl]); print('   flowers lifted', len(fl), np.bincount(w))
    if not new[0]: print(n, 'no brows found'); return
    if not J.get('wool_'): w_ = sorted(J['wool__']); J['wool_'] = [x[1:] for x in w_]
    J.pop('wool__'); print(n, 'took off', int(drop.sum()), 'put on', sum(map(len, new[0])), 'strands', int((~drop).sum()) + sum(map(len, new[0])))
    hs, hc, hb = (np.concatenate([x[~drop]] + y) for x, y in zip((hs, hc, hb), new)); J.update(v=z_(a.tobytes()), hs=z_(np.ascontiguousarray(hs).tobytes()), hc=z_(np.ascontiguousarray(hc).tobytes()), hb=z_(np.ascontiguousarray(hb).tobytes()), strands=len(hs)); json.dump(J, open(f, 'w'))
if __name__ == '__main__':
    for n in WHO_: main(n)
