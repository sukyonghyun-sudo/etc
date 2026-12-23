"""타이틀의 스테인드글라스 창을 그린다. 게임은 결과 그림만 읽는다.
실행: pip install numpy scipy pillow 뒤 python3 make.py [tall mid short wide wall]
조각마다 번호를 매긴 밑그림(reg)을 만들고, 번호가 바뀌는 곳에 납선을 긋고, 조각마다 색을 조금씩 다르게 칠한다.
창의 자리를 바꾸면 ui.css의 '#top' 숫자(창 바닥, 메뉴 자리, 핏방울 자리)도 함께 바꿔야 한다."""
import re, sys, os
import numpy as np
from PIL import Image, ImageDraw
from scipy.spatial import cKDTree
from scipy import ndimage as N
HERE = os.path.dirname(os.path.abspath(__file__)); LETTERS = open(HERE + '/letters.txt').read()

def path(d, n=22):
    """절대 좌표 M L H V Q C Z만 읽어 다각형으로 바꾼다."""
    out, cur, x, y = [], [], 0, 0; tok = re.findall(r'[MLHVQCZ]|-?\d*\.?\d+', d); i, c = 0, ''
    while i < len(tok):
        if tok[i].isalpha(): c = tok[i]; i += 1
        if c == 'Z': out.append(cur); cur = []; continue
        k = {'M': 2, 'L': 2, 'H': 1, 'V': 1, 'Q': 4, 'C': 6}[c]; v = [float(t) for t in tok[i:i + k]]; i += k
        if c == 'M': cur = [(v[0], v[1])]; x, y = v; c = 'L'; continue
        if c == 'H': v = [v[0], y]
        if c == 'V': v = [x, v[0]]
        P = [(x, y)] + list(zip(v[::2], v[1::2]))
        for t in ([1] if len(P) == 2 else np.linspace(0, 1, n)[1:]):
            Q = P
            while len(Q) > 1: Q = [((1 - t) * a[0] + t * b[0], (1 - t) * a[1] + t * b[1]) for a, b in zip(Q, Q[1:])]
            cur.append(Q[0])
        x, y = P[-1]
    return out

def fbm(sh, base, octv=5, seed=0, wrap=False):
    r = np.random.default_rng(seed); o = np.zeros(sh, np.float32); a = 1
    for i in range(octv):
        s = max(1, base / 2 ** i); n = (max(2, round(sh[0] / s)), max(2, round(sh[1] / s))); g = r.random(n, dtype=np.float32)
        yy, xx = np.meshgrid(np.arange(sh[0]) * n[0] / sh[0], np.arange(sh[1]) * n[1] / sh[1], indexing='ij')
        o += a * N.map_coordinates(g, [yy, xx], order=1, mode='grid-wrap'); a *= .5
    return (o - o.min()) / (o.max() - o.min())

# 조각의 종류: 바탕, 후광 테, 후광, 옷, 흰 천, 붉은 천, 얼굴, 칼날, 칼자루, 검은 비단, 테두리, 글자, 글자의 피, 얼굴 그늘, 구멍, 장갑 낀 손
FIELD, RIM, HALO, COAT, LINEN, RUBY, FACE, BLADE, HILT, SILK, BAND, LET, DRIP, SHADE, HOLE, GLOVE = range(1, 17)
C = {0: (0, 0, 0), FIELD: (18, 46, 150), RIM: (150, 10, 22), HALO: (236, 150, 34), COAT: (44, 14, 54), LINEN: (236, 226, 200), RUBY: (178, 12, 26), FACE: (214, 176, 116), BLADE: (206, 222, 226), HILT: (190, 128, 40), SILK: (20, 16, 44), BAND: (200, 140, 40), LET: (255, 226, 168), DRIP: (214, 10, 22), SHADE: (96, 92, 122), HOLE: (26, 8, 14), GLOVE: (206, 196, 176)}
MASK = 'M100 30C85 18 60 8 30 10C12 11 2 22 4 40C6 66 26 92 56 92C76 92 88 78 94 66C97 60 103 60 106 66C112 78 124 92 144 92C174 92 194 66 196 40C198 22 188 11 170 10C140 8 115 18 100 30Z'
EYES = 'M30 44C42 31 64 32 80 51C66 62 42 62 30 44Z M170 44C158 31 136 32 120 51C134 62 158 62 170 44Z'

def lancet(x0, x1, top, spring, bottom):
    w, h, cx = (x1 - x0) / 2, spring - top, (x0 + x1) / 2
    return f'M{x0} {bottom}V{spring}C{x0} {spring - .396 * h} {x0 + .393 * w} {top + .223 * h} {cx} {top}C{x1 - .393 * w} {top + .223 * h} {x1} {spring - .396 * h} {x1} {spring}V{bottom}Z'

FIG = [(COAT, 'M160 276L112 296C74 310 50 336 42 380L-60 460V1400H450V460L348 380C340 336 316 310 278 296L230 276Z'), (LINEN, 'M172 272L195 336L218 272L212 258H178Z'), (RUBY, 'M172 272L195 336L187 362L142 288ZM218 272L195 336L203 362L248 288Z'),
       (FACE, 'M155 158H235L238 196L232 226L214 262L204 272H186L176 262L158 226L152 196Z'), (SHADE, 'M197 158H235L238 196L232 226L214 262L204 272H196L200 240L192 214Z'), (HOLE, 'M204 188L216 181L231 186L230 200L218 207L206 201ZM160 187L172 181L185 188L184 200L172 206L161 200ZM174 238L194 233L218 236L212 247L194 249L178 246Z'),
       (SILK, 'M150 60L239 56L243 140H147Z'), (RUBY, 'M147 128L243 128L244 144H146Z'), (SILK, 'M108 134C146 150 244 150 284 128L272 152C232 168 158 170 120 158ZM170 268L195 278L169 290ZM220 268L195 278L221 290Z')]

def draw(name, W, H, S, windows, fig, title, robes=(), dagger=None, seal=None):
    w, h = round(W * S), round(H * S); im = Image.new('L', (w, h)); D = ImageDraw.Draw(im); am = Image.new('L', (w, h)); A = ImageDraw.Draw(am); wid = Image.new('L', (w, h)); I = ImageDraw.Draw(wid)
    fill = lambda d, dr, v, tx=0, ty=0, s=1: [dr.polygon([((x * s + tx) * S, (y * s + ty) * S) for x, y in p], fill=v) for p in path(d)]
    for i, q in enumerate(windows): fill(lancet(*q), A, 255); fill(lancet(*q), I, i + 1)
    D.rectangle((0, 0, w, h), fill=FIELD); cx, cy, fs = fig; X = lambda x, y: (cx + (x - 195) * fs, cy + (y - 188) * fs)
    for r in robes: fill(r, D, COAT)
    inwin = np.asarray(wid).astype(int); mine = inwin[min(h - 1, int(cy * S)), int(cx * S)]; keep = np.asarray(im).copy()
    for k, r in ((RIM, 116), (HALO, 95)): D.ellipse([(cx - r * fs) * S, (cy - r * fs) * S, (cx + r * fs) * S, (cy + r * fs) * S], fill=k)
    for k, d in FIG: fill(d, D, k, cx - 195 * fs, cy - 188 * fs, fs)
    if dagger:
        x, y = dagger
        for k, d in ((RUBY, 'M-45 3L-31 -2L-30 27L-44 33ZM45 7L31 2L30 31L44 37Z'), (HILT, 'M-5 -17L0 -22L5 -17V33H-5Z'), (GLOVE, 'M-31 -2L-19 -8L3 -7L6 -2V21L2 25L-17 28L-30 27Z'), (GLOVE, 'M31 2L20 -4L8 -3V27L18 31L30 31Z'), (HILT, 'M-24 32L24 32L28 39H-28Z'), (BLADE, 'M-9 39H9L7 78H-7Z'), (DRIP, 'M-7 78H7L0 106Z')): fill(d, D, k, x, y)
    im = Image.fromarray(np.where(inwin == mine, np.asarray(im), keep)); D = ImageDraw.Draw(im)
    if seal:
        x, y, r = seal
        for k, q in ((RIM, 1), (HALO, .78)): D.ellipse([(x - r * q) * S, (y - r * q) * S, (x + r * q) * S, (y + r * q) * S], fill=k)
        fill(MASK, D, SILK, x - r * .66, y - r * .34, r * .0066); fill(EYES, D, DRIP, x - r * .66, y - r * .34, r * .0066)
    tx, ty, ts = title; L = np.zeros((h, w), bool)
    for p in path(LETTERS):
        m = Image.new('1', (w, h)); ImageDraw.Draw(m).polygon([((x * ts + tx) * S, (y * ts + ty) * S) for x, y in p], fill=1); L ^= np.asarray(m)
    reg = np.asarray(im).astype(int); arch = np.asarray(am) > 128; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); rng = np.random.default_rng(1889)
    dist = N.distance_transform_edt(arch) / S; reg = np.where((dist > 3) & (dist < 17) & arch, BAND, reg); reg = np.where(L, LET, reg); reg = np.where(L & (yy / S > ty + 620 * ts), DRIP, reg)
    wx, wy = (fbm((h, w), 30 * S, 3, 3) - .5) * 8.7 * S, (fbm((h, w), 30 * S, 3, 4) - .5) * 8.7 * S
    def vor(step, seed):
        r = np.random.default_rng(seed); gx, gy = np.meshgrid(np.arange(-1, w / step + 1), np.arange(-1, h / step + 1)); p = (np.stack([gx.ravel(), gy.ravel()], 1) + r.uniform(-.42, .42, (gx.size, 2))) * step
        return cKDTree(p).query(np.stack([(xx + wx).ravel(), (yy + wy).ravel()], 1), workers=-1)[1].reshape(h, w)
    big, mid = vor(36 * S, 1), vor(24.7 * S, 2); lx, ly = 195 + (xx / S - cx) / fs, 188 + (yy / S - cy) / fs; ang, rad = np.arctan2(ly - 188, lx - 195) + np.pi, np.hypot(lx - 195, ly - 188); head = (inwin == mine) & (rad < 130)
    cell = np.where(np.isin(reg, [COAT, SILK]), mid + 5000, big)
    cell = np.where((reg == RIM) & head, (ang / 6.2832 * 34).astype(int) + 9000, cell); cell = np.where((reg == HALO) & head, (ang / 6.2832 * 26).astype(int) * 3 + (rad > 68) + 10000, cell)
    if dagger: cell = np.where(reg == GLOVE, 15000 + ((yy / S - dagger[1] + .22 * np.abs(xx / S - dagger[0]) + 14) // 7.2).astype(int) * 2 + (xx / S > dagger[0] + 7), cell)
    if seal: a2 = np.arctan2(yy / S - seal[1], xx / S - seal[0]) + np.pi; cell = np.where(np.isin(reg, [RIM, HALO]) & ~head, 12000 + (a2 / 6.2832 * 12).astype(int), cell)
    cell = np.where(np.isin(reg, [FACE, SHADE]), 20000 + ((ly + .34 * np.abs(lx - 195)) // 27).astype(int) * 3 + (np.abs(lx - 195) > 26), cell); cell = np.where(np.isin(reg, [LINEN, RUBY, BLADE, HILT]), 30000 + reg * 50 + (ly // 30).astype(int), cell)
    mids = np.array([0] + [(q[0] + q[1]) / 2 for q in windows])[inwin]; cell = np.where(reg == BAND, 40000 + inwin * 2000 + (xx / S > mids) * 1000 + (yy / S // 24).astype(int), cell); cell = np.where(np.isin(reg, [LET, DRIP]), 50000 + big, cell)
    u, inv = np.unique(reg.astype(np.int64) * 100000 + cell, return_inverse=True); inv = inv.reshape(h, w); r = u // 100000
    amp = np.where(np.isin(r, [LET, DRIP]), .05, np.where(np.isin(r, [FACE, SHADE]), .13, .24))[:, None]; base = np.array([C[int(k)] for k in r], np.float32) * np.clip(1 + amp * rng.normal(0, 1, (len(u), 1)), .45, 1.6)
    for n, k in enumerate(r):
        q = rng.random()
        if k == FIELD and q < .26: base[n] = np.array([58, 20, 120] if q < .16 else [16, 92, 120]) * rng.uniform(.75, 1.25)
        if k == BAND: base[n] = [(196, 18, 30), (222, 158, 48), (22, 60, 160)][int(u[n] % 1000) % 3]
        if k == COAT and q < .22: base[n] = np.array([92, 10, 30]) * rng.uniform(.7, 1.1)
    col = base[inv].astype(np.float32); grain, fine = fbm((h, w), 50 * S, 6, 8), fbm((h, w), 4.7 * S, 3, 9)
    back = np.exp(-((xx / S - cx) ** 2 / (2 * (190 * fs) ** 2) + (yy / S - cy) ** 2 / (2 * (230 * fs) ** 2)))
    if len(windows) > 1: back = np.maximum(back, .55 * np.exp(-(yy / S - 90) ** 2 / (2 * 90 ** 2)))
    light = (.50 + .62 * back) * (.72 + .5 * grain) * (.90 + .2 * fine); col *= np.where(L, (1.10 - .20 * np.clip((yy / S - ty) / (640 * ts), 0, 1)) * (.88 + .20 * fine), light)[..., None]
    k3 = max(1, round(S)); blur = lambda a, s: np.repeat(np.repeat(N.gaussian_filter(a[::k3, ::k3].astype(np.float32), s), k3, 0), k3, 1)[:h, :w]
    col *= np.where(L, 1.06, 1 - .58 * np.clip(blur(L, 11 * ts / .352) * 2.1, 0, 1))[..., None]
    edge = lambda a: np.pad(a[1:] != a[:-1], ((1, 0), (0, 0))) | np.pad(a[:, 1:] != a[:, :-1], ((0, 0), (1, 0)))
    z = S / 3; d1, d2 = N.distance_transform_edt(~edge(inv)), N.distance_transform_edt(~edge(reg)); lead = np.clip(np.maximum(np.where(N.binary_dilation(L, iterations=2), 1.5, 3.1) * z - d1, np.where(L, 1.2, 5.3) * z - d2) + .5, 0, 1); shine = np.clip(1 - np.abs(d2 - 1) / 1.6, 0, 1) * .32 * (1 - L) * lead
    col = col * (1 - lead[..., None]) + np.array([13, 11, 14], np.float32) * lead[..., None] + shine[..., None] * np.array([90, 84, 92])
    def line(x0, y0, x1, y1, t):
        (x0, y0), (x1, y1) = X(x0, y0), X(x1, y1); vx, vy = x1 - x0, y1 - y0; q = np.clip(((xx / S - x0) * vx + (yy / S - y0) * vy) / (vx * vx + vy * vy), 0, 1); return np.clip((t * max(fs, .8) / 2 - np.hypot(xx / S - x0 - q * vx, yy / S - y0 - q * vy)) * S + .5, 0, 1)
    m = np.zeros((h, w), np.float32)
    for a in [(163, 184, 183, 204, 2.2), (183, 184, 163, 204, 2.2)] + [(190, 164 + k * 11, 203, 167 + k * 11, 1.7) for k in range(7)] + [(180 + k * 8, 230, 179 + k * 8.4, 252, 1.8) for k in range(5)]: m = np.maximum(m, line(*a))
    ink = np.where((reg == HOLE)[..., None], np.array([188, 150, 98], np.float32) * .62, 9); col = col * (1 - m[..., None]) + ink * m[..., None]; e = np.hypot(lx - 218, ly - 194)
    k = np.clip((3.6 - e) * 3, 0, 1)[..., None]; col = col * (1 - k) + np.array([255, 46, 30]) * k; col *= 1 - np.clip((1.3 - e) * 3, 0, 1)[..., None]
    do = N.distance_transform_edt(~arch) / S; dd = np.minimum(do, 14); lit = np.clip(.5 - .05 * (N.sobel(dd, 1) + N.sobel(dd, 0)) * 3 / S, 0, 1); st = fbm((h, w), 30 * S, 6, 21); prof = .5 + .5 * np.sin(do / 13 * np.pi * 3 + .6)
    img = np.where(arch[..., None], np.where((dist < 3)[..., None], 9, col), (22 + 92 * prof * (.35 + .65 * lit) * (.6 + .6 * st))[..., None] * np.array([1, .9, .84])); g = np.where(arch[..., None], np.clip(col - 46, 0, 255), 0)
    img = np.where((do < 13)[..., None], img, 0) * 1.06 + np.where((do < 13)[..., None], sum(np.stack([blur(g[..., c], s) for c in range(3)], -1) * q for s, q in ((3, .18), (12, .24), (34, .26))), 0)
    img = np.clip(255 * (1 - np.exp(-img / 205)) * 1.10 - 3, 0, 255); img *= (1 - .42 * np.clip((yy / h - .74) / .26, 0, 1))[..., None] if len(windows) == 1 else 1
    alpha = np.where(do < 13, 1, .8 * np.exp(-((do - 13) / 11) ** 2)); alpha[do > 38] = 0
    Image.fromarray(np.dstack([img, alpha * 255]).astype(np.uint8), 'RGBA').save(f'{HERE}/{name}.webp', quality=82, alpha_quality=70, method=6)

def wall():
    S = 1.5; w, h = round(840 * S), round(744 * S); yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / S; st = .55 * fbm((h, w), 130, 6, 21, True) + .45 * fbm((h, w), 11, 4, 22, True); row = (yy // 62).astype(int); off = (xx + (row % 2) * 70) % 140; j = np.minimum(np.minimum(yy % 62, 62 - yy % 62), np.minimum(off, 140 - off))
    tone = np.random.default_rng(4).uniform(.82, 1.14, (13, 7))[row, ((xx + (row % 2) * 70) // 140).astype(int) % 6]; img = np.stack([st * 46 + 8, st * 41 + 7, st * 44 + 10], -1) * tone[..., None] * (1 - .6 * np.clip(1 - j / 1.3, 0, 1))[..., None]; Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(HERE + '/wall.jpg', quality=78, optimize=True)

ALL = {
    'tall': lambda: draw('tall', 390, 844, 3, [(22, 368, 22, 300, 780)], (195, 188, 1), (96.4, 332, .352)),
    'mid': lambda: draw('mid', 390, 700, 3, [(22, 368, 16, 240, 656)], (195, 152, .84), (195 - 280 * .292, 257 + 51 * .292, .292)),
    'short': lambda: draw('short', 390, 600, 3, [(22, 368, 14, 200, 568)], (195, 122, .67), (195 - 280 * .258, 206 + 51 * .258, .258)),
    'wide': lambda: draw('wide', 860, 420, 2.4, [(24, 330, 40, 186, 398), (344, 576, 14, 190, 398), (590, 836, 40, 170, 398)], (460, 142, .72), (177 - 280 * .315, 106 + 51 * .315, .315), robes=('M0 420V150C60 112 110 96 177 90C250 96 300 112 340 150V420Z', 'M580 420V176C640 150 780 150 850 176V420Z'), dagger=(460, 272), seal=(713, 106, 30)),
    'wall': wall}
if __name__ == '__main__':
    for k in sys.argv[1:] or ALL: ALL[k]()
