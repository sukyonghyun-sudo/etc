"""The little band in the corner of the sitcom: a title, three ways round a corner, and something for six people to sing loudly.
python tools/stings.py <FluidR3_GM.sf2> voice/crowd   (needs fluidsynth, ffmpeg)   Samples: Fluid R3 GM by Frank Wen, MIT licence. The tunes are ours."""
import sys, os, struct, subprocess, tempfile, random
SF, OUT = sys.argv[1], sys.argv[2]; Q = 480; os.makedirs(OUT, exist_ok=True)
GM = dict(bass=36, gtr=27, piano=0, organ=16, sax=65, bone=57, whistle=78, choir=52, accord=21, glock=9); CH = {k: i if i < 9 else i + 1 for i, k in enumerate(GM)}
PAN = dict(bass=62, gtr=36, piano=84, organ=50, sax=74, bone=54, whistle=64, choir=64, accord=40, glock=90); VOL = dict(bass=112, gtr=92, piano=84, organ=54, sax=92, bone=86, whistle=80, choir=118, accord=84, glock=66)
class Tune:
    def __init__(s, name, bpm, beats, seed=3): s.name, s.bpm, s.beats, s.ev, s.r = name, bpm, beats, [], random.Random(seed)
    def note(s, ch, t, m, d, v):
        a = max(0, int(t * Q + s.r.randint(-6, 6))); s.ev += [(a, 1, bytes([0x90 | ch, m, max(1, min(127, int(v + s.r.randint(-6, 6))))])), (a + max(20, int(d * Q)), 0, bytes([0x80 | ch, m, 0]))]
    def line(s, who, t, txt, v=96, up=0, swing=.0):
        for w in txt.split():
            n, d = w.split(':'); d = float(d)
            if n != '-':
                for q in n.split('+'): s.note(CH[who], t + (swing if abs(t % 1 - .5) < .01 else 0), 12 * (int(q[-1]) + 1) + 'C D EF G A B'.index(q[0]) + (q[1] == '#') - (q[1] == 'b') + up, d * .9, v)
            t += d
    def drum(s, t, *k): [s.note(9, t, d, .3, v) for d, v in k]
    def beat(s, t, n, v=1., clap=True):
        for i in range(int(n * 4)):
            b = t + i / 4; q = i % 16
            if q in (0, 6, 10): s.drum(b, (36, 104 * v))
            if q in (4, 12): s.drum(b, (38, 100 * v), *([(39, 92 * v)] if clap else []))
            s.drum(b, (42, (74 if q % 4 == 0 else 44 if q % 2 else 58) * v))
    def save(s, loop=False, gain=0):
        T = [b'\xff\x51\x03' + struct.pack('>I', int(6e7 / s.bpm))[1:]] + [bytes([0xC0 | CH[k], p]) for k, p in GM.items()] + [bytes([0xB0 | CH[k], 10, PAN[k]]) for k in GM] + [bytes([0xB0 | CH[k], 7, VOL[k]]) for k in GM]; E = [(0, -1, x) for x in T] + sorted(s.ev, key=lambda e: e[:2]); o, p = b'', 0
        def var(n):
            b = [n & 127]; n >>= 7
            while n: b.append(n & 127 | 128); n >>= 7
            return bytes(b[::-1])
        for t, _, x in E: o += var(t - p) + x; p = t
        o += var(Q) + b'\xff\x2f\x00'; d = tempfile.mkdtemp(); open(d + '/a.mid', 'wb').write(b'MThd' + struct.pack('>IHHH', 6, 0, 1, Q) + b'MTrk' + struct.pack('>I', len(o)) + o)
        subprocess.run(['fluidsynth', '-ni', '-q', '-r', '48000', '-g', '.7', '-R', '1', '-C', '0', '-F', d + '/a.wav', SF, d + '/a.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); L = s.beats * 60 / s.bpm
        f = f'atrim=0:{L:.3f},' + ('' if loop else f'afade=t=out:st={L - .5:.3f}:d=0.5,') + f'loudnorm=I={-17 + gain}:TP=-2,aresample=48000'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', d + '/a.wav', '-af', f, '-ac', '2', '-b:a', '112k', f'{OUT}/{s.name}.mp3'], check=True); print(s.name, round(L, 2), 's')
# the title: a bass that thinks it is funny, a guitar that agrees, and everybody claps in the wrong place once
t = Tune('title', 116, 10.6); t.drum(0, (38, 90)); t.drum(.25, (38, 70)); t.drum(.5, (38, 100)); t.drum(.75, (47, 100)); t.beat(1, 8)
t.line('bass', 1, 'E2:.5 E3:.25 -:.25 G2:.25 G#2:.25 B2:.5 E2:.5 D3:.25 E3:.25 -:.5 B2:.25 A2:.25 A2:.5 A3:.25 -:.25 C3:.25 C#3:.25 E3:.5 B2:.5 A2:.25 G2:.25 F#2:.5 D#2:.5', 112)
t.line('gtr', 1, '-:.5 G#4+B4+E5:.25 -:.25 -:.5 G#4+B4+E5:.25 G#4+B4+E5:.25 -:1 G#4+B4+D5:.5 -:.5 -:.5 A4+C#5+E5:.25 -:.25 -:.5 A4+C#5+G5:.25 A4+C#5+G5:.25 F#4+A4+D#5:.5 -:.5 F#4+A4+B4:.5 F#4+A4+B4:.25', 92)
t.line('sax', 1, 'B4:.75 C#5:.25 E5:.5 B4:.5 -:.5 G#5:.5 F#5:.5 E5:.5 C#5:.75 E5:.25 G5:.5 E5:.5 D#5:.5 F#5:.5 B5:1', 98); t.line('organ', 1, 'E4+G#4+B4:4 E4+A4+C#5:2 D#4+F#4+A4:2', 80)
t.line('sax', 9, 'E5+B4:.25 -:.25 E5+B4:.3', 116); t.line('bone', 9, 'E4+G#3:.25 -:.25 E4+G#3:.3', 112); t.line('bass', 9, 'E2:.25 -:.25 E2:.4', 120); t.line('gtr', 9, 'E4+G#4+B4+E5:.25 -:.25 E4+G#4+B4+E5:.6', 110); t.drum(9, (36, 110), (49, 100)); t.drum(9.5, (36, 116), (38, 110), (57, 104)); t.drum(8.62, (39, 104)); t.save()
# round the corner: three of them
t = Tune('sting0', 120, 5.2, 5); t.line('bass', 0, 'E2:.25 E3:.25 D3:.25 E3:.25 G2:.25 G#2:.5 B2:.25 C#3:.25 D3:.25 E3:.5 E2:.75', 116); t.line('gtr', 1.75, 'G#4+B4+E5:.25 -:.5 G#4+B4+D5:.25 G#4+C#5+E5:.6', 100); t.beat(0, 2, .9); t.drum(2.5, (36, 110), (49, 92)); t.drum(3.25, (56, 80)); t.save()
t = Tune('sting1', 104, 5.0, 6); t.line('sax', 0, 'E5:.25 G5:.25 G#5:.25 E5:.5 C#5:.25 B4:.5 E5:.75', 100, 0, .06); t.line('bass', 0, 'E2:.5 B2:.5 E3:.5 B2:.5 E2:.9', 110); t.line('piano', .5, 'E4+G#4+B4:.25 -:.75 E4+G#4+D5:.25 -:.75 E4+G#4+C#5+E5:.8', 92); t.line('glock', 0, 'E5:.25 G5:.25 G#5:.25 E5:.5 C#5:.25 B4:.5 E5:.75', 70, 12, .06); t.beat(0, 2, .8, False); t.drum(2, (36, 100), (49, 84)); t.save()
t = Tune('sting2', 126, 5.4, 7); t.line('bone', 0, 'B3:.25 D4:.25 E4:.5 E4:.25 G4:.25 F#4:.25 D4:.25 E4:.8', 112); t.line('bass', 0, 'E2:.25 G2:.25 A2:.5 A2:.25 C3:.25 B2:.25 G2:.25 E2:.9', 118); t.line('gtr', .5, 'A4+C5+E5:.25 -:.75 B4+D#5+F#5:.25 -:.25 E4+G4+B4+E5:.7', 98); t.beat(0, 2, 1); t.drum(2, (36, 112), (49, 96), (38, 96)); t.drum(2.75, (76, 96)); t.drum(3, (77, 96)); t.save()
# something loud to sing over a noise that nobody is making: eight bars, round and round
t = Tune('chorus', 138, 32, 8); M = ['G4:1 G4:.5 A4:.5 B4:1 D5:1', 'E5:1 D5:.5 B4:.5 D5:2', 'C5:1 C5:.5 D5:.5 E5:1 C5:1', 'B4:1 A4:.5 B4:.5 A4:2', 'G4:1 G4:.5 A4:.5 B4:1 D5:1', 'E5:.5 E5:.5 G5:1 E5:1 D5:1', 'C5:1 E5:.5 D5:.5 B4:1 A4:1', 'G4:1 D5:1 G4:1.5 -:.5']; C = [('G2', 'B3+D4+G4'), ('E2', 'B3+E4+G4'), ('C3', 'C4+E4+G4'), ('D3', 'A3+D4+F#4')] * 2; C[7] = ('G2', 'B3+D4+G4')
for i in range(8):
    for up, v in ((0, 118), (-12, 122), (4 if i in (0, 4) else 3, 62)): t.line('choir', i * 4, M[i], v, up) if up < 1 else t.line('choir', i * 4, M[i], v, 12)
    t.line('whistle', i * 4, M[i], 74, 12); t.line('bass', i * 4, f'{C[i][0]}:1 -:1 {C[i][0]}:1 -:1', 112); t.line('accord', i * 4, f'-:1 {C[i][1]}:.5 -:1.5 {C[i][1]}:.5 -:.5', 100)
    for b in range(4): t.drum(i * 4 + b, *([(36, 112), (31, 70)] if b % 2 == 0 else [(39, 116), (54, 96), (38, 72)]))
t.save(True)
