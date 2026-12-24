"""The credits, sewn: a padded felt board on a stick for each, with stuffed letters. python tools/cards.py <Jua.ttf> game/3d/cards.json"""
import sys, numpy as np; from props import *; import props, setpieces, opening
from PIL import ImageFont
COL = dict(teal=(.045, .165, .150), red=(.47, .050, .040), yellow=(.62, .36, .040), blue=(.065, .155, .34), pink=(.56, .16, .21), plum=(.20, .050, .105), green=(.085, .24, .125), cream=(.74, .62, .40)); CREAM, BUTTER, STICK = (.80, .71, .52), (.74, .47, .075), (.50, .33, .17)
W = 3.1
CUT = {}
def front(m):   # nobody sees the back of a letter
    i = m['i'][m['p'][m['i']][:, :, 2].max(1) > -.05]; u, j = np.unique(i, return_inverse=True); return dict(p=m['p'][u], n=m['n'][u], i=j.reshape(-1, 3))
def letters(font, words, size, y, width, col):   # each letter is cut and stuffed once, at a good size, and taken in for the smaller rows
    z = ImageFont.truetype(font, 160); n = z.getlength(words) * size / 160; size *= min(1, width / n); r = np.random.default_rng(len(words)); fine = .056 if size > .3 else .074; x = -z.getlength(words) * size / 320
    for ch in words:
        w = z.getlength(ch) * size / 160
        if ch != ' ':
            if (ch, fine) not in CUT: CUT[ch, fine] = front(setpieces.glyphs(ch, 1.0, font, thick=.26, h=fine, puff=.09)[0][0][1])
            m = CUT[ch, fine]; a = r.normal(0, .025); R_ = np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]]); add(m['p'] * V(size, size, size * .9) @ R_.T + V(x + w / 2, y + r.normal(0, .008), .105 + size * .06), m['n'] @ R_.T, m['i'], FELT, col, .1)
        x += w
def card(name, rows, col, font):
    H = .34 + sum(s * 1.02 for _, s in rows) + .10 * (len(rows) - 1); box_((0, 0, 0), (W / 2 + .06, H / 2 + .05, .10), col, e=.12, k=(72, 20)); a = np.linspace(0, 2 * np.pi, 220); sq = lambda t, q: np.sign(t) * np.abs(t) ** q
    sew(np.stack([sq(np.cos(a), .14) * (W / 2 - .09), sq(np.sin(a), .14) * (H / 2 - .09), a * 0 + .102], 1), (0, 0, 1), (.36, .035, .035) if col == COL['cream'] else CREAM, .12, .011, .004)
    y = H / 2 - .17
    for t, s in rows: y -= s * 1.02; letters(font, t, s, y + s * .52, W - .42, (.36, .035, .035) if col == COL['cream'] else (.30, .045, .05) if col in (COL['yellow'], COL['pink']) and s < .27 else CREAM if s > .27 else BUTTER); y -= .10
    hose([(0, -H / 2 + .3, -.10), (.0, -H / 2 - 1.6, -.10), (0, -H / 2 - 3.2, -.10)], [.062] * 3, STICK, k=14, n=12); done(name, (0, 0, 0)); return H
if __name__ == '__main__':
    H = {k: card(k, r, COL[c], sys.argv[1]) for k, _, _, r, c, _ in opening.CARDS}; props.shade = lambda name, p, n, i, f=props.shade: f(name, p, n, i) if len(p) < 60000 else np.ones(len(p)); import json, os; D = {}
    for k in H: props.write(sys.argv[2], [k]); D[k] = json.load(open(sys.argv[2]))
    json.dump(D, open(sys.argv[2], 'w')); print(os.path.getsize(sys.argv[2]) // 1000, 'KB', {k: round(h, 2) for k, h in H.items()})
