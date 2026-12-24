"""The theme tune, written here and played by a band of sampled instruments. python tools/theme.py <FluidR3_GM.sf2> game/snd/theme.mp3   (needs fluidsynth, ffmpeg)
Samples: Fluid R3 GM by Frank Wen, MIT licence. The tune is ours. Bars match tools/opening.py."""
import sys, os, struct, subprocess, tempfile, random; from opening import BPM, BAR
R = random.Random(4); EV = []; Q = 480
GM = dict(banjo=105, tuba=58, clar=71, glock=9, picc=72, bassoon=70, mute=59, bone=57, whistle=78, piano=3, pizz=45, accord=21, oboe=68); CH = {k: i if i < 9 else i + 1 for i, k in enumerate(GM)}
PAN = dict(banjo=38, tuba=64, clar=76, glock=92, picc=50, bassoon=70, mute=84, bone=48, whistle=58, piano=88, pizz=60, accord=34, oboe=66); VOL = dict(banjo=92, tuba=104, clar=100, glock=62, picc=84, bassoon=108, mute=100, bone=88, whistle=84, piano=70, pizz=100, accord=64, oboe=100)
def note(ch, bar, beat, m, dur, v):   # nobody in this band is a machine: a few ticks early or late
    t = (bar * 4 + beat) * Q + R.randint(-7, 7); EV.append((max(0, int(t)), 1, 0x90 | ch, m, max(1, min(127, int(v + R.randint(-6, 6)))))); EV.append((max(1, int(t + dur * Q - 12)), 0, 0x80 | ch, m, 0))
def tune(who, bar, s, v=92, up=0, swing=.09):   # 'C5:1 E5:.5 -:1'
    b = 0
    for w in s.split():
        n, d = w.split(':'); d = float(d)
        if n != '-': k = 'C D EF G A B'.index(n[0]) + (n[1] == '#') - (n[1] == 'b'); o = int(n[-1]); note(CH[who], bar, b + (swing if abs(b % 1 - .5) < .01 else 0), 12 * (o + 1) + k + up, d * .92, v)
        b += d
    return b
CHORD = dict(C=(48, 52, 55), C7=(48, 52, 58), F=(53, 57, 60), Fm=(53, 56, 60), G7=(43, 53, 59), D7=(50, 54, 60), A7=(45, 55, 61), Am=(45, 52, 60), E7=(40, 56, 62), Dm=(50, 53, 57), B7=(47, 57, 63), G=(43, 55, 59))
def rhythm(bar, a, b=None, v=1., dark=False, drums=True):   # oom-pah: tuba on one and three, banjo on two and four with a roll in between
    for h, c in ((0, a), (2, b or a)):
        T = CHORD[c]; r = T[0] - 12 if T[0] > 47 else T[0]; note(CH['tuba'], bar, h, r if h == 0 or b else r + (-5 if r > 42 else 7), .8, 100 * v); up = [x + 12 for x in T]
        if dark: [note(CH['pizz'], bar, h + 1, x, .4, 84 * v) for x in up]; [note(CH['accord'], bar, h + 1, x, .45, 70 * v) for x in up]
        else:
            [note(CH['banjo'], bar, h + 1, x + 0, .4, 92 * v) for x in up]; [note(CH['banjo'], bar, h + q, up[k % 3] + (12 if k > 2 else 0), .3, 66 * v) for q, k in ((.5, 0), (1.5, 2), (1.75, 3))]; [note(CH['piano'], bar, h + 1, x + 12, .3, 56 * v) for x in up]
    if drums:
        for h in (0, 2): note(9, bar, h, 36, .3, 92 * v)
        for h in (1, 3): note(9, bar, h, 38 if not dark else 37, .3, 78 * v); note(9, bar, h, 54, .2, 66 * v)
        for e in range(8): note(9, bar, e / 2 + (.09 if e % 2 else 0), 42, .1, (58 if e % 2 == 0 else 40) * v)
hit = lambda bar, beat, *k: [note(9, bar, beat, d, .5, v) for d, v in k]
# 0-1: sticks, a roll, a run up
for b in range(4): hit(0, b, (37, 105), (76, 90))
[hit(1, 2 + i / 6, (38, 40 + i * 5)) for i in range(12)]; tune('clar', 1, '-:2 G4:.5 A4:.5 B4:.5 D5:.5', 96); tune('glock', 1, '-:2 G5:.5 A5:.5 B5:.5 D6:.5', 80); hit(1, 0, (76, 90)); hit(1, 1, (77, 90))
# 2-5: up they come, everybody plays
A = ['C5:.5 E5:.5 G5:.5 E5:.5 A5:1 G5:1', 'E5:.5 G5:.5 A5:.5 G5:.5 C#6:1 A5:1', 'D5:.5 F#5:.5 A5:1 G5:.5 F5:.5 D5:1', 'C5:1 E5:.5 D5:.5 C5:1 G5:1']
CA = [('C', None), ('A7', None), ('D7', 'G7'), ('C', 'G7')]
for i in range(4): rhythm(2 + i, *CA[i]); tune('clar', 2 + i, A[i], 98); tune('glock', 2 + i, A[i], 70, 12); tune('bone', 2 + i, ('C4:2 E4:2', 'C#4:2 A3:2', 'F#3:2 G3:2', 'C4:1 -:1 G3:1 -:1')[i], 78)
hit(2, 0, (49, 100)); hit(5, 3, (38, 100), (47, 90)); hit(5, 3.5, (38, 100), (45, 90))
# 6-7 somebody who is fine: a whistle
rhythm(6, 'C', v=.8); rhythm(7, 'A7', v=.8); tune('whistle', 6, 'G5:1 E5:.5 G5:.5 C6:1.5 -:.5', 98); tune('whistle', 7, 'A5:.5 C#6:.5 E6:1 C#6:1 A5:1', 98); hit(7, 3, (56, 90)); hit(7, 3.5, (56, 90))
# 8-9 nine years old: piccolo, much too fast
rhythm(8, 'D7', v=.8); rhythm(9, 'G7', v=.8); tune('picc', 8, 'D6:.25 E6:.25 F#6:.25 G6:.25 A6:.5 F#6:.5 D6:.25 E6:.25 F#6:.25 G6:.25 A6:.5 C7:.5', 92, 0, 0); tune('picc', 9, 'B6:.25 A6:.25 G6:.25 F6:.25 E6:.25 D6:.25 C6:.25 B5:.25 G5:.5 B5:.5 G6:1', 92, 0, 0); hit(9, 3, (71, 110))
# 10-13 the couple: two bassoons, one of them an octave under the other, not quite together
rhythm(10, 'C', v=.72); rhythm(11, 'C7', v=.72); rhythm(12, 'F', v=.72); rhythm(13, 'Fm', v=.72)
for up, l in ((0, 0), (-12, .06)):
    for i, s in enumerate(('C4:1 -:.5 C4:.5 E4:1 G4:1', 'Bb4:1.5 A4:.5 G4:1 E4:1', 'F4:1 -:.5 F4:.5 A4:1 C5:1', 'Ab4:1.5 G4:.5 F4:1 -:1')): tune('bassoon', 10 + i + l / 4, s, 100, up)
tune('glock', 13, '-:3 F5:.5 Ab5:.5', 78, 12)
# 14-15 the one who heard everything: muted trumpet
rhythm(14, 'C', v=.8); rhythm(15, 'A7', v=.8); tune('mute', 14, 'E5:.33 Eb5:.33 E5:.34 G5:.5 E5:.5 C5:1 A4:1', 104); tune('mute', 15, 'C#5:.33 C5:.33 C#5:.34 E5:.5 G5:.5 E5:1 -:1', 104); hit(15, 3, (39, 100)); hit(15, 3.5, (39, 100))
# 16-17 and the one nobody remembers: the band stops to look who it is
note(CH['tuba'], 16, 0, 38, .8, 90); hit(16, 0, (36, 90)); tune('oboe', 16, '-:.5 D5:.5 F#5:1 A5:1.5 -:.5', 84); tune('pizz', 16, 'D3:1 -:1 A2:1 -:1', 90); tune('pizz', 17, 'G2:1 -:1 B2:1 -:1', 90); [hit(17, 2 + i / 6, (38, 44 + i * 5)) for i in range(12)]
# 18-25 the people who made this: the same tune, in the minor, on tiptoe
M = ['A4:.5 C5:.5 E5:.5 C5:.5 F5:1 E5:1', 'G#4:.5 B4:.5 D5:.5 B4:.5 E5:1 -:1', 'A4:.5 C5:.5 E5:.5 C5:.5 A5:1 G5:1', 'C#5:.5 E5:.5 G5:.5 E5:.5 Bb5:1 A5:1', 'F5:.5 A5:.5 D6:1 C6:.5 A5:.5 F5:1', 'E5:.5 C5:.5 A4:1 E5:1 -:1', 'D#5:.5 F#5:.5 A5:1 G5:.5 F#5:.5 D#5:1', 'E5:1 -:1 G4:.5 A4:.5 B4:.5 D5:.5']
for i, c in enumerate(('Am', 'E7', 'Am', 'A7', 'Dm', 'Am', 'B7')): rhythm(18 + i, c, v=.86, dark=True)
rhythm(25, 'E7', 'G7', .9, True)
for i, s in enumerate(M): tune('clar', 18 + i, s, 92); tune('bassoon', 18 + i, s, 72, -24) if i % 2 else tune('glock', 18 + i, s, 48, 12)
hit(18, 0, (49, 84)); [hit(b, 3.5, (76, 80)) for b in (19, 21, 23)]; hit(23, 3, (58, 80)); [hit(25, 2 + i / 6, (38, 46 + i * 5)) for i in range(12)]
# 26-29 all of it, louder
F = ['C5:.5 E5:.5 G5:.5 E5:.5 A5:1 G5:1', 'E5:.5 G5:.5 A5:.5 G5:.5 C#6:1 A5:1', 'D5:.5 F#5:.5 A5:1 C6:1 A5:1', 'G5:.5 A5:.5 B5:.5 G5:.5 D6:1 B5:1']
for i, c in enumerate(('C', 'A7', 'D7', 'G7')): rhythm(26 + i, c, v=1.1); tune('clar', 26 + i, F[i], 108); tune('picc', 26 + i, F[i], 80, 12); tune('glock', 26 + i, F[i], 74, 12); tune('bone', 26 + i, ('C4:1 E4:1 G4:2', 'A3:1 C#4:1 E4:2', 'D4:1 F#4:1 A4:2', 'G3:1 B3:1 D4:1 F4:1')[i], 98)
hit(26, 0, (49, 112)); hit(28, 0, (57, 104)); [hit(29, 2 + i / 6, (38, 60 + i * 4)) for i in range(12)]
# 30 the board comes down. 31 a tuba thinks about it
for who, ms in dict(tuba=(36, 24), bone=(60, 64, 67), clar=(84, 79), glock=(96, 91), banjo=(60, 64, 67, 72), picc=(96,), piano=(60, 64, 67, 72)).items(): [note(CH[who], 30, 0, m, 2.6, 118) for m in ms]
hit(30, 0, (49, 124), (36, 124), (38, 118)); hit(30, 3, (36, 118), (38, 118), (55, 110)); [note(CH[w], 30, 3, m, .4, 116) for w, m in (('tuba', 36), ('bone', 60), ('clar', 84), ('banjo', 64))]
tune('bassoon', 31, '-:2.5 G3:.5 F#3:.5 F3:.5', 84, -12); note(CH['tuba'], 32, 0, 28, 2.6, 74)
def midi():
    vl = lambda n: (lambda b: bytes(b[::-1]))([n & 127] + [(n >> 7 * k & 127) | 128 for k in range(1, 5) if n >> 7 * k]); d = b'\0\xff\x51\x03' + struct.pack('>I', round(6e7 / BPM))[1:]
    for k, c in CH.items(): d += bytes([0, 0xC0 | c, GM[k], 0, 0xB0 | c, 7, VOL[k], 0, 0xB0 | c, 10, PAN[k], 0, 0xB0 | c, 91, 46])
    d += bytes([0, 0xB9, 7, 100, 0, 0xB9, 91, 34]); t = 0
    for e in sorted(EV): d += vl(e[0] - t) + bytes(e[2:]); t = e[0]
    d += vl(Q * 4) + b'\xff\x2f\0'; return b'MThd' + struct.pack('>IHHH', 6, 0, 1, Q) + b'MTrk' + struct.pack('>I', len(d)) + d
if __name__ == '__main__':
    with tempfile.TemporaryDirectory() as T:
        open(f'{T}/t.mid', 'wb').write(midi()); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.7', '-r', '44100', '-o', 'synth.reverb.room-size=.35', '-o', 'synth.reverb.level=.45', '-F', f'{T}/t.wav', sys.argv[1], f'{T}/t.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{T}/t.wav', '-t', str(BAR * 34), '-af', f'highpass=f=45,equalizer=f=2600:t=q:w=1.2:g=-2,acompressor=threshold=-18dB:ratio=2.5:attack=12:release=160:makeup=3dB,loudnorm=I=-17:TP=-1.5:LRA=9,afade=t=out:st={BAR * 33:.2f}:d={BAR:.2f}', '-ar', '44100', '-b:a', '112k', sys.argv[2]], check=True)
    print(len(EV) // 2, 'notes', round(BAR * 34, 1), 's', os.path.getsize(sys.argv[2]) // 1000, 'KB')
