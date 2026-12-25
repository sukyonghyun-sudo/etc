"""The film stock. What the lamps give used to be printed by AgX alone, which lets a bright dye fade to a pale one: a yellow cheek in full light came out the colour of a peach.
A television camera does the opposite: each of its three tubes answers for itself, so yellow stays yellow and orange leans to gold where it is brightest. Measured against the photograph
of the six (cheeks at every step of brightness): TUBE of that, the rest keeps the dye exactly as it is; greys are printed just as before. The last lift the post pass gives (engine.js FPOST) is reckoned in.
usage: python tools/film.py game/3d        reads tools/agx.webp (tools/live.py look), writes lut.webp; 32 x 32 x 32, r + 32 b across, g down, each (log2 light + 10) / 16"""
import sys, os, numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]; EASE, TUBE, FULL, KNEE, N = .04, .61, 1.02, .9, 32; W = np.array([.2126, .7152, .0722]); Y = lambda x: (x * W).sum(-1, keepdims=True)
lin = lambda v: np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4); srgb = lambda v: np.where(v <= .0031308, v * 12.92, 1.055 * np.maximum(v, 1e-9) ** (1 / 2.4) - .055)
post = lambda v: v ** .88 * 1.07; back = lambda v: (np.maximum(v, 0) / 1.07) ** (1 / .88)
a = np.asarray(Image.open(HERE + '/agx.webp').convert('RGB')).astype(float) / 255; g, x = np.mgrid[0:N, 0:N * N]; c = 2. ** (np.stack([x % N, g, x // N], -1) / (N - 1) * 16 - 10)
grey = srgb(lin(post(np.array([a[i, i + i * N, 0] for i in range(N)])))); A = lin(post(a)); yA, y = Y(A), Y(c)
tube = lin(np.interp(np.log2(np.maximum(c + EASE * (y - c), .001)), np.linspace(-10, 6, N), grey))
b = c * yA / y; top = b.max(-1, keepdims=True); most = 1.05; lim = np.where(top > KNEE, KNEE + (most - KNEE) * (1 - np.exp(-np.maximum(top - KNEE, 0) / (most - KNEE))), top); b = yA + (b - yA) * np.clip((lim - yA) / np.maximum(top - yA, 1e-6), 0, 1)   # what does not fit under white gives up a little of its dye, softly
o = tube * TUBE + b * (1 - TUBE); o = Y(o) + (o - Y(o)) * FULL; o = np.clip(back(srgb(np.maximum(o, 0))), 0, 1); same = c.max(-1, keepdims=True) - c.min(-1, keepdims=True) < 1e-9; o = np.where(same, a, o)
Image.fromarray(np.round(o * 255).astype('u1')).save(f'{D}/lut.webp', lossless=True); print('film: grey', np.round(o[17, 17 * N + 17], 3), 'was', np.round(a[17, 17 * N + 17], 3), 'moved at most', np.abs(o - a).max().round(3))
