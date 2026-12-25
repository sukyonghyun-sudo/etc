"""Button, who is an old dog: a sleeve of oatmeal fleece, a muzzle gone white, one good eye and one button.
usage: python tools/dog.py game/3d      writes game/3d/button.json from nothing; then hulls.mjs, pack.py, weigh.py
The head is cut like everybody else's (tools/heads.py) and then pulled out into a muzzle while the mouth is shut, so that the two lips still meet.
Bones: as the others; 10 and 11 are the ears, 17 and 18 the tail. The button is the one that is missing from Danny's coat."""
import sys
D = sys.argv[1]; sys.argv = sys.argv[:1] + [D, 'button']
from guests import *
import heads as hd_
from heads import build, taper, cut_
from mup import Mup
BONE = 'fur'; YARN, CORD, FUR, THIN, WAVE, STIFF = (0, 4), (4, 4), (8, 8), (16, 4), (20, 4), 32
OAT, WHITE, DARK, EAR, GREY = V(.400, .292, .175), V(.640, .575, .470), V(.135, .080, .045), V(.095, .056, .034), V(.30, .265, .225)
C = V(0, 3.36, .16); AN = .43   # where the head sits, and how far the jaw drops
SH, EL, WR = V(.46, 2.06, .06), V(.84, 1.62, .20), V(1.02, 1.10, .42); HAND = norm(V(.30, -.92, .25)); LEG = {s: (SH * V(s, 1, 1), EL * V(s, 1, 1), WR * V(s, 1, 1)) for s in (-1, 1)}
TAIL = V((.16, .92, -.40), (.44, .94, -.62), (.74, 1.16, -.70), (.93, 1.52, -.64), (1.00, 1.92, -.54), (.95, 2.24, -.46)); TMID = TAIL[3]
g = np.random.default_rng(12); lin = lambda t, P: np.stack([np.interp(t, np.linspace(0, 1, len(P)), P[:, k]) for k in range(3)], 1)
def curve(P, n):   # a line drawn through a few points without corners
    from scipy.interpolate import CubicSpline; return CubicSpline(np.linspace(0, 1, len(P)), P)(np.linspace(0, 1, n))
def welded(p, i):   # normals of the thing as a whole, whatever its seams
    _, w = np.unique(np.round(p, 5), axis=0, return_inverse=True); w = w.ravel(); f = np.cross(p[i[:, 1]] - p[i[:, 0]], p[i[:, 2]] - p[i[:, 0]]); N = np.zeros((w.max() + 1, 3)); [np.add.at(N, w[i[:, k]], f) for k in range(3)]; return norm(N[w])
# ---------------------------------------------------------------- the head
G = dict(w=.60, h=.62, d=.58, jowl=1.03, my=-.17, mw=.42, rise=.014, D=.25, ex=.262, ey=.225, er=.138, ery=.95, slant=-.05, nose=(.14, 1, 1), ny=0, cheek=0, lump=.012, ears=(.6, 0, .1), look=(-.06, -.24), pear=0)
H = taper(Mup((0, 0, 0), w=G['w'], h=G['h'], d=G['d'], jowl=G['jowl'], my=G['my'], mw=G['mw'], rise=G['rise'], D=G['D'], eye=(G['ex'], G['ey'], G['er']), nose=G['nose'], ny=G['ny'], cheek=0, lump=G['lump'], lip=.055, zb=-.18)); PIV = V(0, H.my + .02, H.zb); A0 = float(np.arctan2(H.D * 1.02, H.zf - H.zb))
hd_.LOOK['button'] = dict(lid=.30, lash=0, brow=None)
def shut(p, j, a):   # the jaw goes up by a, as the bones will do it
    q = p - PIV; c, s = np.cos(a), np.sin(a); r = np.stack([q[:, 0], q[:, 1] * c + q[:, 2] * s, -q[:, 1] * s + q[:, 2] * c], 1); return PIV + q + (r - q) * j[:, None]
def opened(p, j, a):   # and back
    q = p - PIV; c, s = 1 + (np.cos(a) - 1) * j, np.sin(a) * j; k = c * c + s * s; return PIV + np.stack([q[:, 0], (c * q[:, 1] - s * q[:, 2]) / k, (s * q[:, 1] + c * q[:, 2]) / k], 1)
def muzzle(p):   # how much of it is muzzle
    x, y, z = p.T; ax = .415 - .135 * ss(-.20, .16, y); yc = -.175; ay = np.where(y > yc, .36, .40); q = (np.abs(x / ax) ** 2.5 + np.abs((y - yc) / ay) ** 2.5) ** .4; return (1 - ss(.30, 1.16, q) ** 1.15) * ss(-.20, .42, z)
def pull(p): m = muzzle(p); dz = m * (.55 + .055 * (1 - np.minimum(np.abs(p[:, 0]) / .30, 1) ** 2)) * (1 - .15 * ss(-.16, -.30, p[:, 1]) + .05 * ss(-.17, -.05, p[:, 1])); return p + np.stack([0 * m, -.09 * dz, dz], 1)
dye = dict(skin=OAT, nose=OAT, ear=OAT, lid=OAT * .82); parts, E = build('button', H, G, dye); keep_ = []; er_ = E[1]
for q in parts:
    n_ = len(q['p']); q['jaw'] = np.asarray(q.get('jaw', np.zeros(n_)), float)
    if q['tag'] in ('nose', 'ear'): continue
    if q['tag'] in ('ball', 'gasket', 'pupil', 'lid') and q['p'][:, 0].mean() < 0: continue   # the left one is not an eye any more
    if q['tag'] == 'pupil':   # an old dog's eye is mostly pupil
        v = (q['p'] - er_['c']) @ er_['F']; o_ = v[:, :2].mean(0); r_, ry_, dp = er_['r'], er_['ry'], er_['dep']; on = lambda a: dp * np.sqrt(np.clip(1 - (a[:, 0] / r_) ** 2 - (a[:, 1] / ry_) ** 2, 0, 1)); h = v[:, 2] - on(v); a = o_ + (v[:, :2] - o_) * 1.24; q['p'] = np.c_[a, on(a) + h] @ er_['F'].T + er_['c']; q = outward(dict(q, n=normals(dict(p=q['p'], i=q['i']))['n']), er_['c'])
    s = shut(q['p'], q['jaw'], A0); q['gp'] = H.gape(q['p']); q['mz'] = muzzle(s); q['shut'] = pull(s) if q['tag'] in ('skin', 'tongue') else s; q['p'] = opened(q['shut'], q['jaw'], AN) if q['tag'] in ('skin', 'tongue') else q['p']
    if q['tag'] in ('skin', 'tongue'): v = welded(q['p'], q['i']); q['n'] = v * np.sign((v * q['n']).sum(1).mean())
    q['r'] = q['shut'] if q['tag'] == 'skin' else q['p']; keep_.append(q)
skin = keep_[0]; assert skin['tag'] == 'skin'; Q = skin['shut']; x, y, z = Q.T; mz = skin['mz']; el, er = E[0], E[1]
wh = np.clip(np.maximum(ss(.10, .50, mz), ss(.13, .05, np.abs(x + .02 * np.sin(y * 9))) * ss(-.1, .3, z) * ss(.95, .55, y)) + .10 * noise(Q, 4, 3), 0, 1); de = np.linalg.norm((Q - el['c']) * V(1, .92, .8), axis=1); dk = ss(.36, .25, de + .035 * noise(Q, 3.5, 6)) * (1 - ss(.35, .75, mz)); c = OAT * (1 + .07 * noise(Q, 1.6, 2))[:, None]; c = c * (1 - .30 * ss(.25, -.2, z) * ss(-.1, .5, y))[:, None]; c = c + (WHITE - c) * wh[:, None]; c = c + (DARK - c) * dk[:, None]; dr = np.linalg.norm(Q - er['c'], axis=1); c = c * (1 - .28 * np.exp(-((dr - .15) / .05) ** 2) * (y < er['c'][1] + .05))[:, None]; skin['c'] = c
lip = np.exp(-(np.maximum(skin['gp'], 0) / .030) ** 2) * ss(.1, .4, mz); skin['c'] = skin['c'] * (1 - lip[:, None] * V(.34, .46, .52))   # fifteen years of drinking out of bowls
tip = Q[(np.abs(x) < .05) & (np.abs(y - .0) < .06)]; zt = tip[:, 2].max(); seat = V(0, .020, zt - .035); on_ = lambda x_, y_: Q[np.argmin(((Q[:, :2] - V(x_, y_)) ** 2).sum(1) - .05 * Q[:, 2] - 9 * (Q[:, 2] > .2))]
def nose_(q):
    q = q - seat; q = np.stack([q[:, 0], q[:, 1] * np.cos(.30) + q[:, 2] * np.sin(.30), -q[:, 1] * np.sin(.30) + q[:, 2] * np.cos(.30)], 1); s = smin(ell(q, (0, .012, .0), (.158, .090, .105)), ell(q, (0, -.045, .010), (.080, .080, .082)), .07)
    for k in (-1, 1): s = smin(s, ell(q, (k * .090, -.020, .010), (.072, .062, .080)), .04); s = smax(s, -ell(q, (k * .078, -.018, .098), (.026, .018, .050)), .022); s = smax(s, -ell(q, (k * .128, -.022, .070), (.034, .009, .060)), .014)
    return s + .010 * np.exp(-(q[:, 0] / .010) ** 2) * ss(.02, .06, q[:, 2]) + .0035 * noise(q, 15, 4) + .002 * noise(q, 34, 7)
nz = mesh(nose_, tuple(seat - .28), tuple(seat + .28), .0105, 2); nz = tidy(thin(nz, 3600), nose_); keep_.append(dict(nz, tag='nose', cloth='leather', jaw=np.zeros(len(nz['p'])), c=np.ones_like(nz['p']), fur=np.zeros(len(nz['p']))))
def ontoskin(P, gap):   # laid on the shut head
    T = cKDTree(Q); _, k = T.query(P); n_ = skin['ns'][k]; return P + n_ * (gap - ((P - Q[k]) * n_).sum(1))[:, None]
skin['ns'] = welded(Q, skin['i']); skin['ns'] *= np.sign((skin['ns'] * skin['n']).sum(1).mean())
t = np.linspace(0, 1, 15)[:, None]; P = V(0, seat[1] - .085, zt) * (1 - t) + V(0, H.my - .045, zt) * t; P = ontoskin(P, .003); k = tube(P, .0072, 7); k = outward_tube(normals(dict(p=k['p'], i=k['i'])), P, len(k['p']) // 15); keep_.append(dict(k, tag='philtrum', cloth='mouth', jaw=np.zeros(len(k['p'])), c=np.ones_like(k['p']) * V(.030, .017, .013), fur=np.zeros(len(k['p']))))
# the button where the eye was
N = norm(el['F'][:, 2] + V(-.12, .02, 0)); o_ = o_b = ontoskin(el['c'][None] + N * .1, .004)[0]; b_, h_, t_ = button(o_ + N * .006, N, .106, (1, .22, 0))
for m, cl, tg in ((b_, 'horn', 'button'), (h_, 'mouth', 'hole'), (t_, 'red', 'stitch')): keep_.append(dict(m, tag=tg, cloth=cl, jaw=np.zeros(len(m['p'])), c=np.ones_like(m['p']) * (.010 if tg == 'hole' else 1), fur=np.zeros(len(m['p']))))
# one tooth that never learned to stay in
o_ = ontoskin(V(.215, H.my - .055, zt)[None], .0)[0]; s_ = skin['ns'][cKDTree(Q).query(o_)[1]]; u = np.linspace(0, 1, 11); P = o_ + np.outer(u * .085, V(.10, 1, 0)) + np.outer(.012 + .020 * np.sin(u * 2.2), s_) - V(0, .02, 0); k = tube(P, .0245 * (1 - u ** 2.2) ** .7 + .002, 11); k = outward_tube(normals(dict(p=k['p'], i=k['i'])), P, len(k['p']) // 11); j1 = np.ones(len(k['p'])); keep_.append(dict(k, p=opened(k['p'], j1, AN), tag='tooth', cloth='ivory', jaw=j1, c=np.ones_like(k['p']), fur=np.zeros(len(k['p']))))
keep_[-1]['n'] = welded(keep_[-1]['p'], keep_[-1]['i']); keep_[-1] = outward_tube(keep_[-1], opened(P, np.ones(11), AN), len(k['p']) // 11)
kn = []
for s in (-1, 1):   # knots of brown silk, where the whiskers used to be
    for dx, dy in ((.135, .045), (.185, .008), (.200, .078), (.240, .040)): o_ = ontoskin(V(s * dx, H.my + .035 + dy, zt - .10 * dx)[None], .012)[0]; k = sphere(1.0, a=10, b=7); kn.append(outward(normals(dict(p=o_ + k['p'] * V(.0085, .0085, .0075), i=k['i'])), o_))
kn = cat(kn); keep_.append(dict(kn, tag='knots', cloth='mouth', jaw=np.zeros(len(kn['p'])), c=np.ones_like(kn['p']) * V(.036, .020, .014), fur=np.zeros(len(kn['p']))))
# ears: two leaves of dark fleece, folded over and left to hang
ears = []
for s in (-1, 1):
    q = curve(V((.34, .47, -.10), (.47, .625, -.09), (.63, .655, -.04), (.765, .53, .05), (.835, .26, .12), (.845, -.03, .165), (.815, -.31, .19)) * V(s, 1, 1), 44); f = np.linspace(0, 1, 44); up = norm((1 - ss(.15, .55, f))[:, None] * V(0, 0, 1) + ss(.15, .55, f)[:, None] * V(-.80 * s, .02, .62)); w = np.interp(f, (0, .12, .3, .5, .72, .88, .96, 1), (.10, .165, .205, .235, .232, .170, .095, .012)); wob = lambda x_, L: .030 * np.sin(x_ * 1.7 + L * 3.1 + s) * np.minimum(L * 2, 1) + .014 * np.sin(L * 9 + x_ * 2.4 + s * 2)
    m = band(q, up, w, np.interp(f, (0, .9, 1), (.030, .024, .010)), 0, 0, 40, wob); T_ = norm(np.gradient(q, axis=0)); ou = np.cross(T_, up); ou = np.repeat(ou * np.sign((ou * V(s, 0, .5)).sum(1, keepdims=True)), 40, 0); side_ = (m['n'] * ou).sum(1); c = np.where(side_[:, None] > -.05, EAR * (1 + .16 * noise(m['p'], 3, 4))[:, None], V(.330, .165, .130)); v = np.repeat(f, 40); W = ss(.14, .46, v); ears.append(dict(p=m['p'], n=m['n'], i=m['i'], r=m['p'].copy(), c=c, fur=np.where(side_ > -.05, .95, .30), tag='ear', cloth='fleece', b=np.tile([2, 10 if s < 0 else 11], (len(v), 1)), w=np.stack([1 - W, W], 1), s=s, line=q, up=up, wid=w))
# ---------------------------------------------------------------- the body
def torso(p): s = smin(ell(p, (0, 1.84, .02), (.545, .76, .455)), ell(p, (0, .98, .05), (.60, .86, .50)), .20); s = smin(s, cap(p, V(0, 2.05, .0), V(0, 2.95, .05), .345, .285), .18); return s + .016 * noise(p, 1.5, 5) + .007 * noise(p, 3.7, 6)
def paw(p, s):
    d = HAND * V(s, 1, 1); f = norm(V(0, 0, 1) - d * d[2]); e = np.cross(d, f); q = p - (WR * V(s, 1, 1) + d * .10); a, b, c_ = q @ d, q @ e, q @ f; l = np.stack([b, a, c_], 1); o = ell(l, (0, .02, .0), (.140, .165, .118))
    for k in (-1, 0, 1): o = smin(o, ell(l, (k * .083, .118 - .018 * abs(k), .028), (.060, .085, .076)), .022)
    return o
def leg(p, s): a, b, c_ = LEG[s]; return smin(smin(cap(p, a, b, .205, .150), cap(p, b, c_, .150, .118), .05), paw(p, s), .05)
body_f = lambda p: smax(smin(torso(p), np.minimum(leg(p, -1), leg(p, 1)), .13), -.30 - p[:, 1], .05)
B = mesh(body_f, (-1.45, -.45, -.75), (1.45, 3.0, .95), .031, 3); pw = np.minimum(paw(B['p'], -1), paw(B['p'], 1)); B = thin(B, 10500, np.clip(.25 + .75 * ss(.10, .0, pw), 0, 1)); B['p'] = onto(body_f, B['p'], 2); B = tidy(B, body_f); p = B['p']; B = cut_(B, (p[:, 1] < 2.93) & (p[:, 1] > -.27)); p = B['p']
def weigh(q):
    m = len(q); W = np.zeros((m, 19)); y = q[:, 1]; ch = ss(.55, 1.95, y); nk = ss(2.35, 2.95, y); W[:, 1] = ch * (1 - nk); W[:, 12] = ch * nk; W[:, 0] = 1 - ch; t = torso(q)
    for s, k in ((-1, 4), (1, 7)):
        a_, b_, c_ = LEG[s]; d = norm(b_ - a_); a = np.minimum(np.minimum(cap(q, a_, b_, .205, .150), cap(q, b_, c_, .150, .118)), paw(q, s)); u = (q - a_) @ d; arm = ss(.10, -.10, a - t) * ss(-.24, .28, u) * (q[:, 0] * s > 0); e = norm(norm(b_ - a_) + norm(c_ - b_)); f = ss(-.18, .18, (q - b_) @ e); h = ss(-.10, .08, (q - c_) @ norm(c_ - b_)); tri = lambda x: (np.maximum(1 - 2 * x, 0), 1 - np.abs(2 * x - 1), np.maximum(2 * x - 1, 0)); a0, a1, a2 = tri(arm); f0, f1, f2 = tri(f); j = 13 if k == 4 else 15; W *= a0[:, None]; W[:, j] += a1; W[:, k] += a2 * f0; W[:, j + 1] += a2 * f1; W[:, k + 1] += a2 * f2 * (1 - h); W[:, k + 2] += a2 * f2 * h
    o = np.argsort(-W, 1)[:, :4]; return o, np.take_along_axis(W, o, 1)
pw = np.minimum(paw(p, -1), paw(p, 1)); lg = np.minimum(leg(p, -1), leg(p, 1)); wrist = np.minimum(*[np.linalg.norm(p - (WR * V(s, 1, 1) + HAND * V(s, 1, 1) * .12), axis=1) for s in (-1, 1)]); bib = ss(.42, .20, np.abs(p[:, 0]) + .05 * noise(p, 3, 8)) * ss(.05, .30, p[:, 2]) * ss(.6, 1.3, p[:, 1]); sock = ss(.40, .28, wrist + .03 * noise(p, 4, 9)); sad = ss(.15, -.22, p[:, 2] + .09 * noise(p, 2.2, 3)) * ss(.8, 1.5, p[:, 1]) * (1 - ss(.55, .80, np.abs(p[:, 0]))); c = OAT * (1 + .08 * noise(p, 1.4, 2))[:, None]; c = c + (DARK * 1.3 - c) * (sad * .85)[:, None]; c = c + (WHITE - c) * np.maximum(bib, sock)[:, None]; bb, bw = weigh(p); body = dict(B, c=c, fur=np.full(len(p), 1.), b=bb, w=bw, tag='body', cloth='fleece')
toes = []
for s in (-1, 1):
    d = HAND * V(s, 1, 1); f = norm(V(0, 0, 1) - d * d[2]); e = np.cross(d, f); o0 = WR * V(s, 1, 1) + d * .10; BT = cKDTree(body['p'])
    for k_ in (-.042, .042): t = np.linspace(0, 1, 12)[:, None]; P = o0 + e * k_ + d * (.105 + .10 * np.sin(t * 1.9)) + f * (.150 * np.cos(t * 1.9) + .01); _, k = BT.query(P); P = P + body['n'][k] * (.006 - ((P - body['p'][k]) * body['n'][k]).sum(1))[:, None]; k = tube(P, .0078, 6); toes.append(dict(outward_tube(normals(dict(p=k['p'], i=k['i'])), P, len(k['p']) // 12), s=s))
def toe(q): n_ = len(q['p']); return dict({k_: q[k_] for k_ in 'pni'}, r=q['p'], c=np.ones_like(q['p']) * V(.050, .028, .020), fur=np.zeros(n_), b=np.tile([6 if q['s'] < 0 else 9, 0], (n_, 1)), w=np.tile([1., 0.], (n_, 1)), tag='toe', cloth='mouth')
toes = [toe(q) for q in toes]; u = np.linspace(0, 2 * np.pi, 41); sl = np.stack([np.stack([np.sin(u) * .56, u * 0 + y_, .04 + np.cos(u) * .47], 1) for y_ in (.10, -.25, -.9, -1.8, -2.8)]); sl = outward(sheet(sl), V(0, -1.3, .04)); sleeve = dict(sl, c=np.ones_like(sl['p']) * OAT * .8, fur=np.ones(len(sl['p'])), b=np.tile([0, 1], (len(sl['p']), 1)), w=np.tile([1., 0.], (len(sl['p']), 1)), tag='sleeve', cloth='fleece')
f = np.linspace(0, 1, 40); tq = curve(TAIL, 40); k = tube(tq, np.interp(f, (0, .15, .6, .95, 1), (.095, .088, .066, .040, .012)), 14); k = outward_tube(normals(dict(p=k['p'], i=k['i'])), tq, len(k['p']) // 40); v = np.repeat(f, len(k['p']) // 40)
def tailw(v): a, b = ss(0, .22, v), ss(.45, .72, v); return np.stack([1 - a, a * (1 - b), a * b], 1)
tail = dict(k, c=OAT * (1 - .35 * (1 - v)[:, None] * .8) + (WHITE - OAT) * ss(.70, .9, v)[:, None], fur=np.ones(len(v)), b=np.tile([0, 17, 18], (len(v), 1)), w=tailw(v), tag='tail', cloth='fleece')
# a strap that was somebody's belt, a buckle, and a bell
n = 96; a = np.linspace(0, 2 * np.pi, n + 1); yc = 2.43 - .115 * np.cos(a); R0 = np.array([next(r_ for r_ in np.arange(.2, .8, .004) if torso(V(np.sin(b) * r_, y_, .03 + np.cos(b) * r_)[None])[0] > .012) for b, y_ in zip(a, yc)]); R0 = np.convolve(np.pad(R0[:-1], 6, 'wrap'), np.ones(9) / 9, 'same')[6:-6]; R0 = np.r_[R0, R0[0]]; q = np.stack([np.sin(a) * R0, yc, .03 + np.cos(a) * R0], 1); up = norm(V(0, 1, 0) + (q * V(1, 0, 1) - V(0, 0, .03)) * -.25); strap_ = band(q, up, .064, .0125, 0, 0, 24, lambda x_, L: .0035 * np.sin(L * 17) * x_ + .003 * np.sin(L * 7.3)); wt = lambda P: (np.tile([1, 12], (len(P), 1)), np.stack([1 - .30 * ss(2.3, 2.6, P[:, 1]), .30 * ss(2.3, 2.6, P[:, 1])], 1))
hard = lambda m, cl, tg, c=1.0: (lambda bw_: dict({k_: m[k_] for k_ in 'pni'}, r=m['p'], c=np.ones_like(m['p']) * c, fur=np.zeros(len(m['p'])), b=bw_[0], w=bw_[1], tag=tg, cloth=cl))(wt(m['p'])); strap = [hard(strap_, 'belt', 'strap')]; st = []
for e in (-.046, .046):   # saddler's stitches, white once
    L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; T_ = norm(np.gradient(q, axis=0)); ou = np.cross(T_, norm(up - T_ * (up * T_).sum(1, keepdims=True))); ou *= np.sign((ou * (q * V(1, 0, 1) - V(0, 0, .03))).sum(1, keepdims=True))
    for l in np.arange(0, L[-1] - .03, .046): t_ = l + np.linspace(0, .029, 6); s = np.stack([np.interp(t_, L, (q + up * e + ou * .0135)[:, k]) for k in range(3)], 1); k = tube(s, .0042 * np.sqrt(np.clip(1.05 - np.linspace(-1, 1, 6) ** 2, .05, 1)), 5); st.append(outward_tube(normals(dict(p=k['p'], i=k['i'])), s, len(k['p']) // 6))
strap.append(hard(cat(st), 'cotton', 'stitch')); b0 = .62; i0 = int(round(b0 / (2 * np.pi) * n)); o_ = q[i0]; T0 = norm(q[i0 + 1] - q[i0 - 1]); U0 = norm(up[i0] - T0 * (up[i0] @ T0)); O0 = np.cross(T0, U0); O0 *= np.sign(O0 @ (o_ * V(1, 0, 1))); ring = V((-.052, -.085), (.052, -.085), (.052, .085), (-.052, .085)); an = np.linspace(0, 2 * np.pi, 41)[:-1]; rr = np.stack([.056 * np.sign(np.cos(an)) * np.abs(np.cos(an)) ** .4, .088 * np.sign(np.sin(an)) * np.abs(np.sin(an)) ** .4], 1); P = o_ + rr[:, :1] * T0 + rr[:, 1:] * U0 + O0 * .022; k = tube(P, .0095, 8, close=True); strap.append(hard(outward_tube(normals(dict(p=k['p'], i=k['i'])), np.r_[P, P[:1]], 9), 'brass', 'buckle')); P = o_ + O0 * np.array([.022, .034, .030])[:, None] + T0 * np.array([-.054, 0, .060])[:, None]; k = tube(P, .007, 7); strap.append(hard(outward_tube(normals(dict(p=k['p'], i=k['i'])), P, len(k['p']) // 3), 'brass', 'buckle'))
fr = q[0] + V(0, -.075, .020); an = np.linspace(0, 2 * np.pi, 31)[:-1]; P = fr + np.stack([np.sin(an) * .028, np.cos(an) * .034 + .015, an * 0], 1); k = tube(P, .0062, 7, close=True); strap.append(hard(outward_tube(normals(dict(p=k['p'], i=k['i'])), np.r_[P, P[:1]], 8), 'brass', 'ring')); BL = fr + V(0, -.098, .012)
bf = lambda p_: smax(smax(np.abs(np.linalg.norm((p_ - BL) * V(1, 1.05, 1), axis=1) - .078) - .006, -(np.maximum(np.abs(p_[:, 0] - BL[0]) - .0065, 0) + np.maximum(p_[:, 1] - BL[1] + .012, 0) - .002), .004), -9 * np.ones(len(p_)), .001); bell = mesh(bf, tuple(BL - .10), tuple(BL + .10), .0066, 1); bell = tidy(thin(bell, 2600), bf); strap.append(hard(bell, 'brass', 'bell')); an = np.linspace(0, 2 * np.pi, 41)[:-1]; P = BL + np.stack([np.sin(an) * .0835, an * 0 + .006, np.cos(an) * .0835], 1); k = tube(P, .0055, 6, close=True); strap.append(hard(outward_tube(normals(dict(p=k['p'], i=k['i'])), np.r_[P, P[:1]], 7), 'brass', 'bell'))
# ---------------------------------------------------------------- the coat
out = []
def sow(m, dens, n_, key='p'):   # needles go in by the area and by how thick it should grow there
    P = m[key]; i = m['i']; ar = np.linalg.norm(np.cross(P[i[:, 1]] - P[i[:, 0]], P[i[:, 2]] - P[i[:, 0]]), axis=1); d = np.maximum(dens(P[i].mean(1)), 0) * ar; t = g.choice(len(i), n_, p=d / d.sum()); a, b = np.sqrt(g.random(n_)), g.random(n_); w = np.stack([1 - a, a * (1 - b), a * b], 1); f = i[t]; at = lambda v: (v[f] * w[..., None]).sum(1) if v.ndim == 2 else (v[f] * w).sum(1); return at, f[np.arange(n_), w.argmax(1)]
def locks(p, n_, d, L, K=14, sag=.40, curl=.10, lift=.0, under=None, gap=.018):
    m = len(p); L = np.broadcast_to(L, (m,))[:, None]; t = np.linspace(0, 1, K); e = g.normal(0, 1, (m, 3)); ph = g.uniform(0, 6.3, (m, 1)); d = norm(d); sag = sag * np.clip(1 - d[:, 1:2] * 1.15, 0, 1); a1 = norm(np.cross(d, e)); a2 = np.cross(d, a1); P = np.stack([p - n_ * .012 + (d * a + V(0, -1, 0) * sag * a * a + e * curl * a * a + n_ * lift * a * (1 - a)) * L + (a1 * (np.sin(ph + a * 9 * (.6 + .5 * np.abs(e[:, :1]))) - np.sin(ph)) + a2 * (np.cos(ph + a * 7.5) - np.cos(ph))) * .045 * L ** .5 * .4 * a for a in t], 1)
    if under is not None:
        T, v, nv = under
        for _ in range(2): q = P.reshape(-1, 3); _, k = T.query(q); h = ((q - v[k]) * nv[k]).sum(1); a = np.tile(np.minimum(t * 5, 1), m); P = (q + nv[k] * np.maximum(gap * a - h, 0)[:, None]).reshape(P.shape)
    return P
def add(P, c, hw, kind, bone, var=.14, stiff=0, brow=False):
    v = P - (o_b + N * .02); h = v @ N; ok = ~((h > -.03) & (np.linalg.norm(v - h[..., None] * N, axis=2) < .116) & np.isin(np.broadcast_to(bone, (len(P),)), (2, 3))[:, None]).any(1); n0 = len(P); P = P[ok]; c, hw, bone = (np.broadcast_to(x, (n0,) + np.shape(x)[1:] if np.ndim(x) and len(x) == n0 else (n0,) + np.shape(x))[ok] for x in (c, hw, bone))   # nothing hangs over the button
    if hw.mean() < 9 and not brow: v = P - er['c']; v = v @ er['F']; ok = ~((np.hypot(v[..., 0], v[..., 1]) < er['r'] * 1.04) & (v[..., 2] > 0) & np.isin(bone, (2, 3))[:, None]).any(1); P, c, hw, bone = P[ok], c[ok], hw[ok], bone[ok]   # and only the brow hangs over the eye
    m = len(P); out.append(dict(P=P, c=np.broadcast_to(c, (m, 3)) * g.uniform(1 - var, 1 + var, (m, 1)), hw=np.broadcast_to(hw, (m,)), kind=kind[0] + g.integers(0, kind[1], m) + stiff, bone=np.broadcast_to(bone, (m,)).copy()))
mix = lambda m, *cs: V(*[c for c, _ in cs]).reshape(-1, 3)[g.choice(len(cs), m, p=[w for _, w in cs])]; SK = (cKDTree(skin['p']), skin['p'], skin['n']); BD = (cKDTree(body['p']), body['p'], body['n'])
hue = lambda c: c * g.uniform(.72, 1.28, (len(c), 1)) + (g.random((len(c), 1)) < .10) * V(.10, .09, .075)
eyes_ = lambda P, k=1.25: np.min([np.linalg.norm((P - e['c']) * V(1, 1, .6), axis=1) / (e['r'] * k) for e in E], 0)
Z = skin['shut']; mzl = skin['mz']; nose_d = lambda P: np.linalg.norm((P - seat) / V(.20, .15, .3), axis=1); jw = skin['jaw']; gp = skin['gp']; Zt = cKDTree(Z); q_ = lambda P: Zt.query(P)[1]
def coat(n_, dens, way, L, hw, kind, sag=.4, curl=.10, var=.14, col=None, bone=None, lift=0, st_=0, brow=False):
    d0 = dens; dens = lambda P: d0(P) * ss(.020, .045, gp[q_(P)]); at, k = sow(dict(skin, p=Z), dens, n_); p, n0, pz = at(skin['p']), norm(at(skin['n'])), at(Z); d = way(pz, n0); c = hue(at(skin['c'])) if col is None else col(n_, pz); bn = np.where(at(jw) > .5, 3, 2) if bone is None else np.full(n_, bone); l = L(pz) if callable(L) else L; add(locks(p, n0, d + g.normal(0, .15, (n_, 3)), l, sag=sag, curl=curl, lift=lift, under=SK), c, g.uniform(*hw, n_), kind, bn, var, st_, brow)
crown = V(.02, .56, .26); back_ = lambda P: norm(P - crown - V(0, 0, 0)) * 1.0
coat(880, lambda P: ss(.92, 1.25, eyes_(P)) * (1 - ss(.10, .45, mzl[q_(P)])) * ss(-.55, -.30, P[:, 1]) * ss(-.50, -.2, P[:, 2]), lambda P, n0: n0 * .16 + back_(P) * V(1.1, 1, .5) * .9 + V(0, -.30, -.25) + V(0, 1.5, -.3) * (np.exp(-(P[:, 0] / .22) ** 2) * ss(.1, .3, P[:, 2]) * ss(.62, .40, P[:, 1]))[:, None], g.uniform(.15, .26, 880), (.022, .034), FUR, .30, .08)
coat(520, lambda P: ss(-.02, -.30, P[:, 2]) * ss(-.72, -.45, P[:, 1]) * (1 - .6 * ss(.35, .6, P[:, 1])), lambda P, n0: n0 * .34 + V(0, -.90, -.10) + back_(P) * V(.5, .2, .2), lambda P: g.uniform(.20, .34, len(P)), (.030, .046), FUR, .40, .10)
coat(230, lambda P: np.exp(-(((P[:, 0] - .02) / .26) ** 2 + ((P[:, 2] - .10) / .26) ** 2)) * (P[:, 1] > .42), lambda P, n0: n0 * .75 + V(.35, .25, .28) + (P - V(0, .5, .1)) * 1.4, g.uniform(.24, .40, 230), (.026, .038), FUR, .55, .16, col=lambda n_, P: mix(n_, (OAT * .85, .45), (GREY, .30), (WHITE * .9, .25)))
for e, n_, tilt in ((el, 105, .55), (er, 105, .10)):   # brows like an old schoolmaster
    s = e['sd']; k = e['c'] + V(-s * .01, .155 + .035 * (s < 0), .0); coat(n_, lambda P: np.exp(-(((P[:, 0] - k[0]) / .125) ** 2 + ((P[:, 1] - k[1] + .10 * ((P[:, 0] - k[0]) / .12) ** 2 * .3) / .040) ** 2)) * (P[:, 2] > .15), lambda P, n0: n0 * .95 + V(s * .55, tilt, .25) + V(1, 0, 0) * (P[:, :1] - k[0]) * 2.0, g.uniform(.17, .29, n_), (.022, .034), FUR, .62, .10, col=lambda m_, P: mix(m_, (WHITE, .5), (GREY * 1.25, .35), (GREY * .6, .15)), brow=True)
coat(520, lambda P: ss(.18, .5, mzl[q_(P)]) * ss(1.0, 1.35, nose_d(P)) * ss(.13, .27, np.abs(P[:, 0])) * ss(H.my - .10, H.my + .01, P[:, 1]) * ss(.14, .02, P[:, 1]), lambda P, n0: n0 * .50 + V(1, 0, 0) * np.sign(P[:, :1]) * (.55 + .5 * ss(.6, .95, P[:, 2:])) + V(0, -.60, -.30) + V(0, .22, -.5) * ss(.7, 1.0, P[:, 2:]), lambda P: g.uniform(.17, .32, len(P)) * (1 - .30 * ss(.75, 1.0, P[:, 2])), (.022, .035), FUR, .42, .10, bone=2, st_=STIFF)
coat(70, lambda P: np.exp(-((P[:, 0]) / .07) ** 2) * ss(.10, .2, mzl[q_(P)]) * ss(.02, .12, P[:, 1]) * ss(.42, .2, P[:, 1]), lambda P, n0: n0 * .5 + V(0, .5, -.3) + V(1, 0, 0) * P[:, :1] * 6, g.uniform(.09, .16, 70), (.020, .028), FUR, .2, bone=2, st_=STIFF)
coat(330, lambda P: ss(.10, .4, mzl[q_(P)]) * ss(H.my - .045, H.my - .11, P[:, 1]), lambda P, n0: n0 * .50 + V(0, -.66, .02) + V(1, 0, 0) * P[:, :1] * .7, g.uniform(.12, .23, 330), (.022, .034), FUR, .35, .12, bone=3, st_=STIFF)
for m in ears:   # fringe on the ears
    s = m['s']; n_ = 230; f = g.uniform(.10, 1, n_) ** .75; e = np.where(g.random(n_) < .62, np.sign(g.random(n_) - .5) * g.uniform(.80, .98, n_), g.uniform(-.9, .9, n_)); q0 = lin(f, m['line']); u0 = norm(lin(f, m['up'])); w0 = np.interp(f, np.linspace(0, 1, 44), m['wid']); T_ = norm(lin(np.minimum(f + .03, 1), m['line']) - lin(np.maximum(f - .03, 0), m['line'])); ou = np.cross(T_, u0); ou *= np.sign((ou * V(s, 0, .5)).sum(1, keepdims=True)); p = q0 + u0 * (w0 * e)[:, None] + ou * .018; T = cKDTree(m['p']); add(locks(p, ou, T_ * 1.0 + u0 * (e * .30)[:, None] + ou * .10 + g.normal(0, .09, (n_, 3)), g.uniform(.16, .30, n_), sag=.10, curl=.05, under=(T, m['p'], m['n']), gap=.008), mix(n_, (EAR * .95, .5), (EAR * .62, .35), (EAR * 1.25, .15)), g.uniform(.022, .034, n_), FUR, 10 if s < 0 else 11, stiff=STIFF)
def shag(n_, dens, way, L, hw, kind=FUR, sag=.45, curl=.10, col=None):
    YC = lambda P: 2.43 - .115 * P[:, 2] / np.maximum(np.hypot(P[:, 0], P[:, 2]), .1); d0 = dens; dens = lambda P: d0(P) * (1 - ss(.115, .080, np.abs(P[:, 1] - YC(P)))); at, k = sow(body, dens, n_); p, n0 = at(body['p']), norm(at(body['n'])); b = body['b'][k, 0]; b = np.where(np.isin(b, (13, 14)), np.where(b == 13, 4, 5), np.where(np.isin(b, (15, 16)), np.where(b == 15, 7, 8), b)); up_ = p[:, 1] - YC(p); L = np.where(up_ > 0, np.minimum(L, np.maximum(up_ - .035, .05) * 1.05), L); add(locks(p, n0, way(p, n0) + g.normal(0, .15, (n_, 3)), L, sag=sag, curl=curl, under=BD), hue(at(body['c'])) if col is None else col(n_, p), g.uniform(*hw, n_), kind, b, stiff=STIFF)
low_ = lambda P: 1 - ss(.55, .75, np.abs(P[:, 0])); shag(560, lambda P: ss(.0, .25, P[:, 2]) * ss(1.15, 1.6, P[:, 1]) * ss(2.62, 2.45, P[:, 1]) * low_(P) * ss(.55, .3, np.abs(P[:, 0])), lambda P, n0: n0 * .55 + V(0, -.85, .05) + V(.5, 0, 0) * P[:, :1], g.uniform(.20, .36, 560), (.024, .037)); side = lambda P: ss(.18, -.02, P[:, 2])
shag(1000, lambda P: ss(.02, .30, P[:, 1]) * ss(2.62, 2.45, P[:, 1]) * low_(P) * (.22 + side(P)), lambda P, n0: n0 * .42 + V(0, -.95, 0) + V(.25, 0, 0) * np.sign(P[:, :1]), g.uniform(.20, .34, 1000), (.030, .047)); shag(300, lambda P: ss(.05, .3, P[:, 1]) * ss(1.45, 1.05, P[:, 1]) * low_(P) * ss(-.05, .2, P[:, 2]), lambda P, n0: n0 * .45 + V(0, -.95, 0), g.uniform(.20, .34, 300), (.028, .044))
shag(260, lambda P: ss(2.44, 2.58, P[:, 1]) * ss(3.0, 2.86, P[:, 1]) * (np.hypot(P[:, 0], P[:, 2]) < .5), lambda P, n0: n0 * .40 + V(0, -.95, 0), g.uniform(.13, .22, 260), (.024, .036))
shag(620, lambda P: ss(.50, .66, np.abs(P[:, 0])) * (.55 + ss(.1, -.1, P[:, 2] - .22 * (2.1 - P[:, 1]))) * ss(1.02, 1.16, P[:, 1]), lambda P, n0: n0 * .42 + V(0, -.8, -.12), g.uniform(.12, .22, 620), (.024, .038))
n_ = 330; f = g.uniform(.05, 1, n_); a = g.uniform(0, 6.283, n_); q0 = lin(f, tq); T_ = norm(lin(np.minimum(f + .03, 1), tq) - lin(np.maximum(f - .03, 0), tq)); a1 = norm(np.cross(T_, V(0, 0, 1))); a2 = np.cross(T_, a1); ou = a1 * np.cos(a)[:, None] + a2 * np.sin(a)[:, None]; r_ = np.interp(f, (0, .15, .6, .95, 1), (.095, .088, .066, .040, .012)); add(locks(q0 + ou * r_[:, None], ou, T_ * .9 + ou * .55 + V(0, -.12, 0) + g.normal(0, .15, (n_, 3)), g.uniform(.15, .30, n_), sag=.25, curl=.10), hue(np.where((f > .74)[:, None], WHITE, OAT * .8)), g.uniform(.023, .036, n_), FUR, np.where(f < .10, 0, np.where(f < .58, 17, 18)), stiff=STIFF)
# ---------------------------------------------------------------- light and shade, and into the box
heads_ = keep_ + ears; W0 = lambda q: q['p'] + C; allp = [W0(q) for q in heads_] + [q['p'] for q in (body, sleeve, tail, *strap, *toes)]; alln = [q['n'] for q in heads_] + [q['n'] for q in (body, sleeve, tail, *strap, *toes)]; everything = heads_ + [body, sleeve, tail, *strap, *toes]; s0 = 0; I0 = []
for q in everything: I0.append(q['i'] + s0); s0 += len(q['p'])
tris = (np.concatenate(allp), np.concatenate(I0)); hs = np.concatenate([o['P'] + (C if o['bone'][0] in (2, 3, 10, 11) else 0) for o in out]); hw = np.concatenate([o['hw'] for o in out])
class Fur:   # how much light gets through the coat: every lock a string of beads
    def __init__(s): P = hs[:, 2:]; s.T = cKDTree(P.reshape(-1, 3)); s.r = float(np.median(hw)) * 1.0
    def walk(s, o, d, far, step, r, skull=False): t = np.arange(.045, .55, .05); q = (o[:, None] + d * t[None, :, None]).reshape(-1, 3); n_ = s.T.query_ball_point(q, .040, return_length=True).reshape(len(o), -1); return np.exp(-.050 * n_.sum(1))
ao = shade(np.concatenate(allp), np.concatenate(alln), tris, Fur(), 56, 1.2); s0 = 0
for q in everything:
    q['ao'] = ao[s0:s0 + len(q['p'])]; s0 += len(q['p']); i = q['i']; e = np.concatenate([i[:, [0, 1]], i[:, [1, 2]], i[:, [2, 0]]])
    for _ in range(6 if q['tag'] in ('skin', 'body', 'ear', 'tail', 'sleeve', 'leg') else 1): s_ = q['ao'] * 2; c_ = np.full(len(s_), 2.0); [(np.add.at(s_, e[:, u], q['ao'][e[:, 1 - u]]), np.add.at(c_, e[:, u], 1)) for u in (0, 1)]; q['ao'] = s_ / c_
    q['ao'] = np.clip(.06 + .94 * q['ao'] * (1.25 if q['tag'] in ('skin', 'body', 'ear', 'tail') else 1.1), 0, 1)
J = json.load(open(f'{D}/dani.json')); fl = J['mats'][0]; ey_, mo = next(m for m in J['mats'] if m['name'] == 'eye'), next(m for m in J['mats'] if m['name'] == 'mouth'); solid = lambda n_, c, **k: dict(dict(base=[float(v) for v in c], coat=0, linked=False, metal=0, name=n_, rough=.8, sheen=0, spec=.25, sss=0), **k)
MATS = dict(fleece=fl, eye=ey_, mouth=mo, leather=solid('leather', (.020, .016, .017), rough=.36, spec=.55), horn=dict(AMBER), red=solid('thread', (.50, .040, .035)), ivory=solid('ivory', (.60, .52, .36), rough=.42, spec=.4), belt=solid('leather', (.110, .036, .017), rough=.46, spec=.45), cotton=solid('thread', (.62, .55, .42)), brass=solid('wire', (.64, .42, .15), rough=.30, spec=.6, metal=1)); ids = {k: i for i, k in enumerate(MATS)}
new = []
for q in everything:
    n_ = len(q['p']); o = dict(p=q['p'], n=q['n'], i=q['i'], r=q.get('r', q['p']), c=np.clip(q['c'], 0, 1), fur=q['fur'], ao=q['ao'], m=ids[q['cloth']], st=q.get('st', np.zeros(n_)))
    if 'jaw' in q: o['b'] = np.tile([2, 3], (n_, 1)); o['w'] = np.stack([1 - q['jaw'], q['jaw']], 1)
    else: o['b'], o['w'] = q['b'], q['w']
    new.append(o)
order = ['name', 'spots', 'jowl', 'mats', 'C', 'jaw', 'eye', 'arm', 'size', 'wide', 'spot']; f = lambda v: [round(float(x), 4) for x in v]
J = dict(name='button', spots=[], jowl=G['jowl'], mats=[*MATS.values()], C=f(C), jaw=dict(piv=f(PIV), ang=AN), eye=[[0, 9, 0, .1], [*f(er['c'] + er['F'][:, 2] * .0), float(er['r'])]], axis=[[0, 0, 0], f(er['F'][:, 2])], arm={'l': [f(v) for v in LEG[-1]], 'r': [f(v) for v in LEG[1]]}, size=[G['w'], G['h'], G['d']], wide=-.4, spot=[0, -.55, .5], head=2, blush=0, girth=.42, fold=.60, ears=dict(o=[.60, .60, -.05], d=[.30, -.94, .22], L=.60, out=.16), tail=dict(at=[f(TAIL[0]), f(TMID)]), worn=True, dress=True, guest=True, wig=True, most=3, shine=[.06, 14], root=[.72, .70, .70], tip=[1.18, 1.18, 1.18], knots=16, strands=0, hs='', hc='', hb='')
J['hs'] = J['hc'] = J['hb'] = z_(b''); a, ix = pack(J, np.zeros(0, F), np.zeros((0, 3), int), new)
K = J['knots']; ST = [o['P'] for o in out]; bn = np.concatenate([o['bone'] for o in out]); hp = np.concatenate([resample(o['P'], K)[0] for o in out]); wp = hp + np.where(np.isin(bn, (2, 3, 10, 11))[:, None, None], C, 0.); T = cKDTree(wp[:, 1:].reshape(-1, 3)); dirs = norm(V((0, 1, .25), (.7, .6, .5), (-.7, .6, .5), (0, .5, 1), (.5, .1, .9), (-.5, .1, .9))); hao = np.zeros((len(hp), K))
for d in dirs: tt = np.arange(.05, .5, .06); n_ = T.query_ball_point((wp[:, :, None] + d * tt[None, None, :, None]).reshape(-1, 3), .042, return_length=True).reshape(len(hp), K, -1).sum(2); hao += np.exp(-.028 * n_)
hao = np.clip(.10 + 1.25 * hao / len(dirs), 0, 1); o_ = 0
for o in out: m = len(o['P']); strands(J, o['P'], o['c'], o['hw'], o['bone'], o['kind'], hao[o_:o_ + m]); o_ += m
json.dump(J, open(f'{D}/button.json', 'w')); print('button verts', J['verts'], 'tris', J['tris'], 'strands', J['strands'], 'light', np.percentile(hao, (5, 50, 95)).round(2), 'muzzle to', round(float(zt), 2), {q['tag']: len(q['p']) for q in everything})
