"""Records every line in game/lines.json: Korean speech, reshaped so each throat belongs to a puppet, plus a mouth track at 30 fps, 0 shut .. 9 wide.
python tools/voices.py <supertonic folder> [only these lines, e.g. bang_a1]   (Supertonic 3, OpenRAIL-M)"""
import sys, os, json, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf, pyworld as pw, librosa
from supertonic import TTS
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'game'); SR = 44100; FPS = 30
#        voice  pitch formant speed  wobble rasp  gain
V = dict(bang=('M3', 1.36, 1.15, 1.20, .000, .00, 1.0), band=('M5', .96, .93, 1.05, .000, .00, .95), nubi=('F2', 1.24, 1.17, 1.22, .000, .00, 1.0), chuk=('M2', .84, .88, 1.00, .010, .35, 1.0), yeong=('F4', .98, .96, .98, .022, .10, 1.0), nugu=('M1', 1.04, 1.04, 1.10, .000, .00, .75),
         call=('F1', 1.02, 1.00, 1.02, .000, .10, .85), pd=('M4', .92, .95, .92, .012, .15, .9))
READ = {'PD': '피디', '22년': '이십이 년', '11년': '십일 년', '38분': '삼십팔 분', '30초': '삼십 초', '40초': '사십 초', '2번': '이 번', '3년': '삼 년', '12조': '십이 조', '4만 개': '사만 개'}   # how a figure is said
t = TTS(model_dir=sys.argv[1], auto_download=False, intra_op_num_threads=2)
def say(who, text, f, to='game/snd'):
    for a, b in READ.items(): text = text.replace(a, b)
    v, p, fm, sp, wob, rasp, gain = V[who]; w, _ = t.synthesize(text, t.get_voice_style(v), lang='ko', total_steps=10, speed=sp); w = w.squeeze().astype(np.float64); w, _ = librosa.effects.trim(w, top_db=38); f0, tt = pw.harvest(w, SR); s = pw.cheaptrick(w, f0, tt, SR); a = pw.d4c(w, f0, tt, SR); k = np.arange(s.shape[1]); s = np.stack([np.interp(k / fm, k, r) for r in s]); n = np.arange(len(f0)); f1 = f0 * p; m = f0 > 0
    if m.any(): c = np.median(f1[m]); f1[m] = c * (f1[m] / c) ** (1.35 if who in ('bang', 'nubi') else 1.0)   # sing-song where the job demands it
    f1 = f1 * (1 + wob * np.sin(n * .005 * 2 * np.pi * 5.5)); a = np.clip(a + rasp * .4, 0, 1); y = pw.synthesize(f1, s, a, SR); y = y / (np.abs(y).max() + 1e-9) * .86 * gain
    h = SR // FPS; e = np.array([np.sqrt((y[max(0, i - h // 2):i + h] ** 2).mean()) for i in range(0, len(y), h)]); e = e / (np.percentile(e, 93) + 1e-9); lo = np.array([e[max(0, i - 4):i + 5].min() for i in range(len(e))]); e = np.clip((e - lo * .72) * 1.5, 0, 1); q = np.round(np.clip(e, 0, 1) * 9).astype(int); q[-2:] = 0; sf.write(os.path.join(R, '..', to, f + '.mp3'), np.r_[np.zeros(400), y, np.zeros(2000)].astype('f4'), SR); return ''.join(map(str, q))
if sys.argv[2:3] == ['ep1']:   # the episode: voices.py <folder> ep1 [part/parts], each part leaves its own mouth file; then tools/reel.py e1 (or talk)
    a, b = map(int, (sys.argv[3] if sys.argv[3:] else '0/1').split('/')); E = json.load(open(os.path.join(R, 'ep1.json'))); Q = [l for s_ in E['scenes'] for l in [*s_['lines'], *[x for o in s_.get('cue', {}).get('opts', []) for x in o['lines']], *s_.get('cue', {}).get('none', [])]] + E['fail']; have = json.load(open(os.path.join(R, 'mouth.json'))); Q = [l for l in Q if l['v'] not in have or not os.path.exists(f"{R}/../voice/e1/{l['v']}.mp3")]; M = {l['v']: say(l['w'], l['t'], l['v'], 'voice/e1') for l in Q[a::b]}; json.dump(M, open(f'{R}/../tools/mouth_{a}.tmp', 'w')); print(a, len(M), 'lines', sum(map(len, M.values())) / FPS, 's'); sys.exit()
J = json.load(open(os.path.join(R, 'lines.json'))); M = json.load(open(os.path.join(R, 'mouth.json'))) if sys.argv[2:] else {}
for w, d in J.items():
    for k, x in [('hi', d['hi'])] + [(f'm{i}', x) for i, x in enumerate(d['mutter'])] + [(f'a{i}', a[1]) for i, a in enumerate(d['ask'])]: 
        if sys.argv[2:] and f'{w}_{k}' not in sys.argv[2:]: continue
        M[f'{w}_{k}'] = say(w, x, f'{w}_{k}', 'voice/talk'); print(w, k, len(M[f'{w}_{k}']) / FPS, 's', flush=True)
json.dump(M, open(os.path.join(R, 'mouth.json'), 'w'))
