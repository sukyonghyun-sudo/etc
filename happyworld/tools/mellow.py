"""python tools/mellow.py game/3d : a few locks at the back of Max's head were much paler than their neighbours, and where they start they looked cut out and laid on. Their dye is drawn towards the rest and every lock begins in the shade of the ones above it. Once only."""
import sys, os, json, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
D = sys.argv[1]; sys.argv = ['x', 'x', 'none']
from drape import un
from pack import tight
f = f'{D}/chuk.json'; J = json.load(open(f)); assert not J.get('mellow'); kn = J['knots']; hs = np.frombuffer(un(J['hs']), '<i2').reshape(-1, kn, 4).copy(); hc = np.frombuffer(un(J['hc']), 'u1').reshape(-1, 4).copy(); hb = np.frombuffer(un(J['hb']), 'u1').reshape(J['strands'], -1)
k = np.flatnonzero((hb[:J['long'], 1] < 64) & (hs[:J['long'], 0, 1] * (4 / 32767) > -9)); c = hc[k, :3].astype(float); l = c.mean(1); lo = np.median(l); w = np.where(l > lo, lo + (l - lo) * .42, lo + (l - lo) * .8); grey = np.median(c / l[:, None], 0); c = (c / l[:, None] * .55 + grey * .45) * w[:, None]
hc[k, :3] = np.clip(np.round(c), 0, 255); u = np.arange(kn) / (kn - 1); fade = np.interp(u, [0, .11, .22, .4, 1], [.12, .34, .66, 1, 1]); hs[k, :, 3] = np.round(hs[k, :, 3] * fade)
J['hs'] = tight(hs.tobytes(), 'hs', kn); J['hc'] = tight(hc.tobytes(), 'v', 4); J['mellow'] = 1; json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); print('locks', len(k), 'brightest', l.max().round(), '->', w.max().round())
