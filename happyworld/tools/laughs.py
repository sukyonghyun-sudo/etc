"""Everybody who talks laughs out loud too, in his own kept voice: python tools/laughs.py <Qwen3-TTS VoiceDesign folder> <work folder> take 1,2,3   then   python tools/laughs.py - <work folder> keep bang=1 band=3 ...   and tools/reel.py talk"""
import sys, os, json; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import voices, acting; import numpy as np; R = os.path.join(H, '..')
acting.HOW['haha'] = 'Bursting out laughing out loud, a real belly laugh that goes on, breathless ha ha ha, no words, only laughter'
T = dict(bang='아하하하하! 하하하하하하!', band='푸하하하! 하하하하하!', nubi='꺄하하하하! 하하하하하!', chuk='허허허허! 허허허허허!', yeong='오호호호호! 아하하하하!', nugu='흐흐흐흐, 하하하하하!', oks='아이고, 하하하하하! 하하하하!')
voices.script = lambda: {f'{w}_ha': (w, 'haha', t) for w, t in T.items()}
M, W, do, *A = sys.argv[1:]
if do == 'take': [voices.take(M, W, int(s), []) for s in A[0].split(',')]
else:
    import librosa, soundfile as sf; q = voices.script(); mouth = json.load(open(f'{R}/game/mouth.json')); FPS = voices.FPS
    for w, seed in (a.split('=') for a in A):
        k = f'{w}_ha'; y, _ = librosa.load(f'{W}/{voices.tag(k, q)}.{seed}.wav', sr=44100); y, _ = librosa.effects.trim(y, top_db=34); h = 441; e = np.array([np.sqrt((y[i:i + 882] ** 2).mean()) for i in range(0, len(y), h)]); e /= np.percentile(e, 95)
        c = next((i for i in range(170, len(e) - 30) if e[i:i + 30].max() < .10), min(len(e), 400)); y = y[:c * h + 4410]; f = min(len(y), 11025); y[-f:] *= np.linspace(1, 0, f) ** 1.5   # until he has to breathe
        y = y - y.mean(); n = 2205; en = np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same')); y = np.tanh(y / (np.percentile(en, 90) + 1e-6) * .26 * 1.25) / 1.25; y = y / max(1, np.abs(y).max() / .92)
        h = 44100 // FPS; E = np.array([np.sqrt((y[max(0, i - h // 2):i + h] ** 2).mean()) for i in range(0, len(y), h)]); E = E / (np.percentile(E, 93) + 1e-9); E = E / np.maximum([E[max(0, i - 7):i + 8].max() for i in range(len(E))], .22); lo = np.array([E[max(0, i - 4):i + 5].min() for i in range(len(E))]); o = np.round(np.clip((E - lo * .9) * 1.5, 0, 1) * 9).astype(int); o[-2:] = 0; mouth[k] = ''.join(map(str, o)); sf.write(f'{R}/voice/talk/{k}.mp3', np.r_[np.zeros(400), y, np.zeros(2600)].astype('f4'), 44100); print(k, round(len(y) / 44100, 1), 's', mouth[k])
    json.dump(mouth, open(f'{R}/game/mouth.json', 'w'))
