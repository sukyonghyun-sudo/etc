"""The people in the seats: single voices, seated, so that a joke is laughed at by a room and never twice by the same one.
python tools/crowd.py <folder of single voices: laugh0.wav.. ooh0.wav.. aww0.wav.. gasp0.wav..> <folder of CC0 recordings from opengameart.org> voice/crowd   (needs numpy, scipy, soundfile, ffmpeg)
The recordings are group_giggling.ogg, ogalaughter_2.ogg and applause-clapping-church-crowd-immersive.wav, all CC0."""
import sys, os, glob, subprocess, tempfile, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfilt, fftconvolve
V, O, OUT = sys.argv[1:4]; SR = 32000; os.makedirs(OUT, exist_ok=True)
def load(f, stereo=False):
    a, r = sf.read(f, always_2d=True); a = a if stereo else a.mean(1, keepdims=True); g = np.gcd(r, SR); a = resample_poly(a, SR // g, r // g, axis=0); return a if stereo else a[:, 0]
def level(a): n = 640; c = np.cumsum(np.pad(a * a, (n // 2 + 1, n // 2))); return np.sqrt(np.maximum(0, (c[n:] - c[:-n])[:len(a)]) / n)
def parts(a, least=.5): # stretches of sound between silences
    l = level(a) > level(a).max() * .06; e = np.flatnonzero(np.diff(np.r_[0, l, 0])); out = []
    for s, t in e.reshape(-1, 2):
        if out and s - out[-1][1] < SR * .16: out[-1][1] = t
        else: out.append([s, t])
    return [a[max(0, s - 300):t + 900] / (np.sqrt((a[s:t] ** 2).mean()) + 1e-9) * .1 for s, t in out if t - s > SR * least]
def voices(k): return [p for f in sorted(glob.glob(f'{V}/{k}[0-9]*.wav')) for p in parts(load(f), .35)[:2]]
def beat(a): # how much of it goes ha, ha, ha, four or five to the second; the rest is wailing, and is asked to leave
    n = SR // 50; m = len(a) // n; e = np.sqrt((a[:m * n].reshape(m, n) ** 2).mean(1)); F = np.abs(np.fft.rfft((e - e.mean()) * np.hanning(m))) ** 2; q = np.fft.rfftfreq(m, .02); return F[(q > 3.2) & (q < 8)].sum() / F[(q > .3) & (q < 20)].sum()
def pitch(a, k): n = int(len(a) / k); return np.interp(np.linspace(0, len(a) - 1, n), np.arange(len(a)), a)
def room(x, r): # a studio with carpet on the floor and two hundred coats in it
    n = int(SR * .42); t = np.arange(n) / SR; ir = r.normal(0, 1, (n, 2)) * np.exp(-t * 13)[:, None] * .035; ir = sosfilt(butter(2, 3400, output='sos', fs=SR), ir, axis=0); return x + np.stack([fftconvolve(x[:, i], ir[:, i])[:len(x)] for i in (0, 1)], 1) * 1.6
def seat(P, n, secs, r, spread=.30, first=.0, near=2):
    x = np.zeros((int(SR * (secs + .9)), 2)); L = [P[i % len(P)] for i in r.permutation(max(n, len(P)))[:n]]
    for i, a in enumerate(L):
        a = pitch(a, r.uniform(.90, 1.12)); s = int(r.integers(0, max(1, int(len(a) - SR * secs * .8)))) if i >= near else 0; a = a[s:s + int(SR * secs * r.uniform(.62, 1.05))].copy(); f = min(len(a) // 3, int(SR * .18)); a[:200] *= np.linspace(0, 1, 200); a[-f:] *= np.linspace(1, 0, f) ** 1.5
        d = r.uniform(.25, 1) if i >= near else r.uniform(0, .25); a = sosfilt(butter(1, 7800 - 5200 * d, output='sos', fs=SR), a) * (1 - .55 * d); p = r.uniform(-.85, .85); o = int(SR * (first + abs(r.normal(0, spread)) * (i > 0))); e = min(len(x), o + len(a)); w = a[:e - o]; x[o:e, 0] += w * np.sqrt((1 - p) / 2); x[o:e, 1] += w * np.sqrt((1 + p) / 2)
    return x
def both(*L): n = max(len(x) for x, _ in L); return sum(np.pad(x, ((0, n - len(x)), (0, 0))) * k for x, k in L)
def shape(x, secs, tail=.8): t = np.arange(len(x)) / SR; return x * np.clip((secs + tail - t) / tail, 0, 1)[:, None] ** 1.4
def out(name, x, I): # one loudness for each kind
    t = tempfile.mktemp('.wav'); x = x / (np.abs(x).max() + 1e-9) * .7; sf.write(t, x, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', t, '-af', f'acompressor=threshold=-20dB:ratio=3:attack=8:release=120,loudnorm=I={I}:TP=-2:LRA=9,aresample=32000', '-ac', '2', '-b:a', '72k', f'{OUT}/{name}.mp3'], check=True); os.remove(t); print(name, round(len(x) / SR, 2), 's')
L, G = [p for p in voices('laugh') if beat(p) > .25], parts(load(f'{O}/ogalaughter_2.ogg'), .45); C = load(f'{O}/applause-clapping-church-crowd-immersive.wav', True); g = load(f'{O}/group_giggling.ogg'); print(len(L), 'laughs', len(G), 'recorded')
A = np.abs(C).mean(1); A = np.cumsum(A); A = np.r_[np.zeros(SR // 2), A[SR:] - A[:-SR], np.zeros(SR - SR // 2)]; loud = int(np.argmax(A[SR * 2:-SR * 6])) + SR * 2
g = g / (np.sqrt((g ** 2).mean()) + 1e-9) * .1; real = lambda s, secs: (lambda a: np.stack([a, np.roll(a, 260)], 1) * np.clip(np.arange(len(a)) / SR / .06, 0, 1)[:, None])(g[int(SR * s):int(SR * (s + secs))].copy())   # a real room full of people, giggling
clap = lambda s, secs, up=.12: (lambda a: a * np.clip(np.arange(len(a)) / SR / up, 0, 1)[:, None])(C[s:s + int(SR * secs)].copy() / (np.sqrt((C[s:s + int(SR * secs)] ** 2).mean()) + 1e-9) * .1)
for i, k in enumerate('abc'): r = np.random.default_rng(20 + i); out('laugh1' + k, shape(room(both((seat(L, 4 + i, 1.0, r, .16, near=1), 1), (real(1.2 + i * 1.1, 1.1), .8)), r), .9, .7), -23)
for i, k in enumerate('abcd'): r = np.random.default_rng(40 + i); x = both((seat(L, 11 + i, 1.7, r, .24), 1), (seat(G, 4, 1.6, r, .3, .05, 0), .9), (real(i * .7, 1.9), .9)); out('laugh2' + k, shape(room(x, r), 1.7, .9), -20)
for i, k in enumerate('abcd'):
    r = np.random.default_rng(60 + i); x = both((seat(L, 22, 2.9, r, .30), 1), (seat(L, 9, 2.0, r, .30, 1.0, 0), .8), (seat(G, 6, 2.6, r, .4, .1, 0), 1), (real(i * .5, 3.2), 1.2)); c = clap(loud + int(SR * .7 * i), 2.6, .5); x[int(SR * .7):int(SR * .7) + len(c)] += c[:len(x) - int(SR * .7)] * (.9 if i % 2 else .35); out('laugh3' + k, shape(room(x, r), 2.9, 1.1), -18)
for k, I in (('ooh', -20), ('aww', -21), ('gasp', -20)): r = np.random.default_rng(80 + len(k)); P = voices(k); s = 1.5 if k != 'gasp' else .8; out(k, shape(room(seat(P, 14, s, r, .10 if k == 'gasp' else .16), r), s, .7), I)
for i, k in enumerate('ab'): r = np.random.default_rng(90 + i); s = 3.4 + i; x = np.zeros((int(SR * (s + 1.4)), 2)); c = clap(loud + int(SR * 2.1 * i), s + 1.2, .25); x[:len(c)] += c[:len(x)]; q = seat(L, 6, 1.4, r, .4, .1, 0); x[:len(q)] += q * .35; out('clap' + k, shape(room(x, r), s, 1.3), -19)
