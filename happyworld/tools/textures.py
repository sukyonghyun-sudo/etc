"""Packs scanned cloth (Poly Haven, CC0) and hand-computed patterns into small tiles.
<name>_c.webp: colour relative to its own mean (128 = unchanged). <name>_n.webp: normal x, normal y, cavity.
python tools/textures.py <folder with poly haven 1k maps>"""
import sys, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from concurrent.futures import ProcessPoolExecutor
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tex'); rng = np.random.default_rng(3)
def load(n, t, s):
    for e in ('jpg', 'png'):
        p = f'{SRC}/{n}_{t}.{e}'
        if os.path.exists(p):
            im = Image.open(p); im = im.point(lambda v: v / 257).convert('L') if im.mode.startswith('I') else im.convert('RGB'); return np.asarray(im.resize((s, s), Image.LANCZOS), float) / 255
def save(a, n, q=82): Image.fromarray(np.clip(a * 255 + .5, 0, 255).astype('u1')).save(f'{OUT}/{n}.webp', quality=q, method=6)
def blur(a, r):
    f = np.fft.fft2(a, axes=(0, 1)); k = np.fft.fftfreq(a.shape[0]); g = np.exp(-2 * (np.pi * r) ** 2 * (k[:, None] ** 2 + k[None] ** 2)); return np.real(np.fft.ifft2(f * (g[..., None] if a.ndim == 3 else g), axes=(0, 1)))
def nrm(h, k):
    x = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; y = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * -k; z = 1 / np.sqrt(1 + x * x + y * y); return np.stack([-x * z * .5 + .5, -y * z * .5 + .5], -1)
def scan(a):
    out, src, s, keep = a; c = load(src, 'diff', s); n = load(src, 'nor', s); d = load(src, 'disp', s); d = d[..., 0] if d is not None and d.ndim == 3 else d
    lin = c ** 2.2
    if keep == 'gray': g = lin.mean(-1, keepdims=True); lin = np.repeat(g / blur(g, 90 * s / 1024), 3, -1)       # only the threads, dyed later
    elif keep == 'hue': lin = lin / lin.mean((0, 1))
    if out == 'tweed': g = lin.mean(-1, keepdims=True); lin = lin * (g / blur(g, 40)) ** 1.1 * .92
    elif keep == 'check': g = lin.mean(-1); m = np.clip((g - .06) / .7, 0, 1)[..., None]; lin = (V(1, 1, 1) * (.28 + .95 * m) * 1.25); lin = np.concatenate([lin[..., :1] * (1.0), lin[..., 1:2], lin[..., 2:]], -1)
    save((np.clip(lin / 2, 0, 1)) ** (1 / 2.2), out + '_c'); h = d if d is not None else c.mean(-1); cav = np.clip(.5 + (h - blur(h, 14 * s / 1024)) / (h.std() * 5 + 1e-6), 0, 1); save(np.dstack([n[..., 0], n[..., 1], cav]), out + '_n', 86); return out
def V(*a): return np.array(a, float)
def knit(s=512, rows=8, cols=8):
    """Stocking stitch: columns of V-shaped loops, each a twisted ply."""
    y, x = np.mgrid[0:s, 0:s] / s; u = x * cols; v = y * rows; h = np.zeros((s, s)); tw = np.zeros((s, s))
    for side in (-1, 1):
        for dv in (-1, 0, 1, 2):
            for du in (-1, 0, 1):
                cu = np.floor(u) + .5 + du; fu = (u - cu); t = v - np.floor(v) + dv; tt = np.clip(t / 1.65, 0, 1); cx = side * (.05 + .36 * np.sin(tt * np.pi * .62) ** .9); w = .205 * np.sqrt(np.clip(np.sin(np.clip(tt, .02, .98) * np.pi), 0, 1)) + .03
                d = np.abs(fu - cx) / w; z = np.sqrt(np.clip(1 - d * d, 0, 1)) * (.62 + .38 * np.sin(tt * np.pi)) + (tt - .5) * -.18; ok = (t > 0) & (t < 1.65) & (d < 1); z = np.where(ok, z, 0); pick = z > h; h = np.where(pick, z, h); tw = np.where(pick, (fu - cx) * side * 9 + t * 7, tw)
    ply = .5 + .5 * np.sin(tw * 2 * np.pi * .55); fz = blur(rng.random((s, s)), 1.1); fz = (fz - fz.mean()) / fz.std(); H = blur(h + .10 * ply * (h > .05) + .035 * fz, .8); n = nrm(H, s / 95); cav = np.clip(blur(h, 2) * 1.25, 0, 1); c = (.52 + .62 * cav) * (1 + .07 * fz) * (.93 + .12 * ply); save((np.dstack([c] * 3) / 2 * .95).clip(0, 1) ** (1 / 2.2), 'knit_c'); save(np.dstack([n, cav]), 'knit_n', 88)
def fuzz(s=512):
    """Strand tops seen end-on. R: how tall, G: which strand, B/A: which way it leans."""
    n = 15000; H = np.zeros((s, s)); I = np.zeros((s, s)); px = rng.random((n, 2)) * s; hh = rng.random(n) ** 1.7 * .85 + .15; hh[rng.random(n) < .03] = 1; o = np.argsort(hh)
    for k in o:
        r = 2.1 * (1.15 - .45 * hh[k]); cx, cy = px[k]; xs = np.arange(int(cx - 4), int(cx + 5)); ys = np.arange(int(cy - 4), int(cy + 5)); d = np.hypot(xs[None] - cx, ys[:, None] - cy); z = hh[k] * np.clip(1.25 - d / r, 0, 1); iy, ix = np.ix_(ys % s, xs % s); m = z > H[iy, ix]; H[iy, ix] = np.where(m, z, H[iy, ix]); I[iy, ix] = np.where(m, (k * .618) % 1, I[iy, ix])
    def low(r): a = blur(rng.random((s, s)), r); a = (a - a.mean()) / a.std() / 5 + .5; return a.clip(0, 1)
    Image.fromarray((np.dstack([H, I, low(16), low(16)]).clip(0, 1) * 255).astype('u1'), 'RGBA').save(f'{OUT}/fuzz.png', optimize=True)
def graph(s=256):
    a = np.ones((s, s, 3)) * V(.97, .965, .93); 
    for k in range(8): w = 1.6 if k % 4 == 0 else .8; p = k * s / 8; d = np.abs((np.arange(s) - p + s / 2) % s - s / 2); m = np.clip(w - d, 0, 1)[None, :, None] * (.75 if k % 4 == 0 else .5); a = a * (1 - m) + V(.45, .68, .80) * m; a = a * (1 - m.transpose(1, 0, 2)) + V(.45, .68, .80) * m.transpose(1, 0, 2)
    f = blur(rng.random((s, s)), 1); f = (f - f.mean()) / f.std(); a *= (1 + .012 * f)[..., None]; save(a, 'graph', 88)
def tape(w=128, h=1024):
    """He can only count to five, so his tape measure starts again."""
    from PIL import ImageFont
    im = Image.new('RGB', (w * 2, h * 2), (240, 196, 62)); d = ImageDraw.Draw(im); f = None
    for p in ('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf'):
        if os.path.exists(p): f = ImageFont.truetype(p, 92); break
    for k in range(10):
        y = k * h * 2 // 10; d.line((0, y, w * 2, y), fill=(30, 26, 22), width=5)
        for j in range(1, 10): L = 90 if j == 5 else 46; yy = y + j * h * 2 // 100; d.line((0, yy, L, yy), fill=(30, 26, 22), width=4); d.line((w * 2 - L, yy, w * 2, yy), fill=(30, 26, 22), width=4)
        t = Image.new('RGBA', (100, 120), (0, 0, 0, 0)); ImageDraw.Draw(t).text((22, 6), str(k % 5 + 1), font=f, fill=(150, 30, 24, 255) if k % 5 == 0 else (30, 26, 22, 255)); im.paste(t, (w - 50, y + 44), t)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255; g = blur(rng.random((h, h)), 1.2)[:, :w]; g = (g - g.mean()) / g.std(); save(a * (1 + .03 * g)[..., None], 'tape', 85)
def brush(s=1024):
    """Poster paint laid on by hand: overlapping strokes, bristle lines, a few pinholes."""
    H = np.zeros((s, s)); T = np.zeros((s, s)); br = rng.random((64, 41))
    for k in range(520):
        cx, cy = rng.random(2) * s; a = rng.normal(0, .42) + (np.pi / 2 if rng.random() < .16 else 0); L = rng.uniform(150, 330); W = rng.uniform(26, 58); n = int(max(L, W) * 1.1); yy, xx = np.mgrid[-n:n:1, -n:n:1]; u = (xx * np.cos(a) + yy * np.sin(a)) / L * 2; v = (-xx * np.sin(a) + yy * np.cos(a) + 14 * np.sin(u * 1.4 + k)) / W * 2
        m = np.clip((1 - np.abs(v)) * 6, 0, 1) * np.clip((1 - np.abs(u)) * 3.5, 0, 1); b = np.interp(v, np.linspace(-1, 1, 41), br[k % 64]); e = np.exp(-((np.abs(v) - .93) / .07) ** 2) * .55; z = .55 + .5 * (b - .5) + e; m = m * np.clip(b * 2.2 + (1 - np.abs(u)) * 1.6 - .35, 0, 1); iy = (yy + int(cy)) % s; ix = (xx + int(cx)) % s; H[iy, ix] = H[iy, ix] * (1 - m) + (H[iy, ix] * .25 + z) * m; T[iy, ix] = T[iy, ix] * (1 - m) + (rng.random() - .5) * m
    H = blur(H, .9); f = blur(rng.random((s, s)), .8); f = (f - f.mean()) / f.std(); n = nrm(H + .01 * f, 3.4); c = 1 + .10 * T + .10 * (H - blur(H, 12)) + .012 * f; save((np.dstack([c] * 3) / 2).clip(0, 1) ** (1 / 2.2), 'brush_c'); save(np.dstack([n, np.clip(.5 + (H - blur(H, 10)), 0, 1)]), 'brush_n', 86)
JOBS = [('felt', 'caban', 1024, 'gray'), ('curl', 'curly_teddy_natural', 512, 'gray'), ('tweed', 'poly_wool_herringbone', 1024, 'hue'), ('cord', 'ribbed_corduroy', 512, 'gray'), ('velvet', 'velour_velvet', 512, 'gray'), ('terry', 'terry_cloth', 512, 'gray'), ('denim', 'denim_fabric_04', 512, 'gray'), ('gingham', 'gingham_check', 1024, 'check'), ('jersey', 'cotton_jersey', 512, 'gray'), ('waffle', 'waffle_pique_cotton', 512, 'gray'), ('linen', 'rough_linen', 512, 'gray'), ('hessian', 'hessian_230', 512, 'hue'), ('floral', 'floral_jacquard', 1024, 'gray'), ('wood', 'ash_veneer', 1024, 'hue'), ('clay', 'clay_plaster', 512, 'gray')]
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as ex: r = [ex.submit(scan, j) for j in JOBS] + [ex.submit(f) for f in (knit, fuzz, graph, tape, brush)]; [x.result() for x in r]
    print(sum(os.path.getsize(f'{OUT}/{f}') for f in os.listdir(OUT)) // 1024, 'KB', sorted(os.listdir(OUT)))
