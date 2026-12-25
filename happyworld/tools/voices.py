"""Records every line of the show with feeling: a designed Korean voice for each friend, kept for good in voice/ref, told line by line how to say it (acting.py), plus a mouth track at 30 fps, 0 shut .. 9 wide.
python tools/voices.py <Qwen3-TTS-12Hz-1.7B-VoiceDesign folder> <work folder> take [seed] [names...]   records what has no take yet for this seed
python tools/voices.py - <work folder> pick <faster-whisper folder>   listens back to every take, keeps the best of each line, writes voice/ and game/mouth.json; says which lines to do again
python tools/voices.py <Qwen3-TTS-12Hz-1.7B-Base folder> <work folder> same   how much each take is still the person in voice/ref; pick reads it
then tools/reel.py e1, tools/reel.py lb, tools/reel.py op, tools/reel.py s1 and tools/reel.py talk.   (Qwen3-TTS: Apache-2.0)"""
import sys, os, json, re, glob, warnings; warnings.filterwarnings('ignore')
import numpy as np, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import acting, ep1, last, opening, sit1; R = os.path.join(H, '..'); REF = os.environ.get('REF', f'{R}/voice/ref'); FPS = 30
READ = {'PD': '피디', '24시간': '이십사 시간', '22년': '이십이 년', '11년': '십일 년', '38분': '삼십팔 분', '30초': '삼십 초', '40초': '사십 초', '2번': '이 번', '2004년': '이천사 년', 'SUK YONG HYUN': '석, 용, 현', '3년': '삼 년', '12조': '십이 조', '4만 개': '사만 개', '3만 원': '삼만 원', '6만 원': '육만 원', '3분': '삼 분', '2분': '이 분', '9분': '구 분', '5분': '오 분', '40년': '사십 년', '30년': '삼십 년', '10단계': '십 단계', '3단계': '삼 단계', '제1조': '제일 조', '77님': '칠칠 님'}   # how a figure is said
def script():
    q = {**ep1.spoken(), **last.spoken(), **opening.spoken(), **sit1.spoken()}; J = json.load(open(f'{R}/game/lines.json'))
    for w, d in J.items():
        a = acting.TALK[w]; q.update({f'{w}_hi': (w, a['hi'], d['hi'])} if 'hi' in d else {}); q.update({f'{w}_a{i}': (w, a['a'].split()[i], x[1]) for i, x in enumerate(d.get('ask', []))}); q.update({f'{w}_m{i}': (w, a['m'].split()[i], x) for i, x in enumerate(d['mutter'])})
    return q
def said(t):
    for a, b in READ.items(): t = t.replace(a, b)
    return t
def tag(k, q): import hashlib; return f"{k}~{hashlib.md5('|'.join(q[k]).encode()).hexdigest()[:6]}"   # a changed line is a new line
class Late:   # the model asks twice: is there a speaker vector (no), is there a recording to go on from (yes)
    n = 0
    def __bool__(s): s.n += 1; return s.n % 2 == 0
def take(model, out, seed, only):   # everybody has one voice, kept in voice/ref: the model hears it first and carries on in it, told how this line feels
    import torch, time, librosa; from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(int(os.environ.get('TH', 4))); m = Qwen3TTSModel.from_pretrained(model, device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa'); m.model.generate_speaker_prompt = lambda p: [None] * len(p['icl_mode']); q = script(); os.makedirs(out, exist_ok=True); L = [k for k in q if (not only or k in only) and not os.path.exists(f'{out}/{tag(k, q)}.{seed}.wav')]; L.sort(key=lambda k: len(q[k][2])); B = int(os.environ.get('BATCH', 6)); t0 = time.time(); s = 0
    T = json.load(open(f'{REF}/said.json')); C = {w: m.model.speech_tokenizer.encode([librosa.load(f'{REF}/{w}.flac', sr=24000)[0]], sr=24000).audio_codes[0] for w in T}; tk = m._tokenize_texts
    for j in range(0, len(L), B):
        b = L[j:j + B]; W = [q[k][0] for k in b]; torch.manual_seed(seed * 1000 + 7); P = dict(ref_code=[C[w] for w in W], ref_spk_embedding=[torch.zeros(1)] * len(b), x_vector_only_mode=[False] * len(b), icl_mode=[Late() for _ in b])
        c, _ = m.model.generate(input_ids=tk([m._build_assistant_text(said(q[k][2])) for k in b]), instruct_ids=tk([m._build_instruct_text(f"{acting.WHO[q[k][0]][0]}. {acting.HOW[q[k][1]][0].upper()}{acting.HOW[q[k][1]][1:]}. {acting.REAL}.") for k in b]), ref_ids=tk([m._build_ref_text(said(T[w])) for w in W]), voice_clone_prompt=P, languages=['Korean'] * len(b), non_streaming_mode=False, **m._merge_generate_kwargs(max_new_tokens=40 + 12 * max(4, max(len(q[k][2]) for k in b) // 3 + 3)))
        for k, w, x in zip(b, W, c): r = C[w].to(x.device); a, sr = m.model.speech_tokenizer.decode([{'audio_codes': torch.cat([r, x])}]); a = a[0][int(len(r) / (len(r) + len(x)) * len(a[0])):]; sf.write(f'{out}/{tag(k, q)}.{seed}.wav', a, sr); s += len(a) / sr
        print(j + len(b), '/', len(L), round(s), 's of sound in', round(time.time() - t0), 's', flush=True)
def same(model, out, only=()):   # is it still the person in voice/ref? each take against everybody's own recording
    import torch, librosa; from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(int(os.environ.get('TH', 4))); m = Qwen3TTSModel.from_pretrained(model, device_map='cpu', dtype=torch.bfloat16).model; q = {k: v for k, v in script().items() if not only or k in only}; f = f'{out}/same.json'; M = json.load(open(f)) if os.path.exists(f) else {}
    def E(p): y, _ = librosa.effects.trim(librosa.load(p, sr=24000)[0], top_db=40); return torch.nn.functional.normalize(m.extract_speaker_embedding(audio=y, sr=24000).float().flatten(), dim=0)
    C = {w: E(f'{REF}/{w}.flac') for w in acting.WHO}
    for k in q:
        for p in glob.glob(f'{out}/{glob.escape(tag(k, q))}.*.wav'):
            n = os.path.basename(p)
            if n not in M: e = E(p); M[n] = {w: round(float(e @ C[w]), 3) for w in C}
    json.dump(M, open(f, 'w')); print(len(M), 'takes compared')
def ed(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j - 1] + 1, p + (x != y))
    return d[-1]
def figures(m):   # the listener writes 123만원 where the script says 백이십삼만 원
    n = int(m.group(0)); o = ''
    for u, name in ((10 ** 4, '만'), (1000, '천'), (100, '백'), (10, '십'), (1, '')):
        d, n = divmod(n, u)
        if d: o += ('' if d == 1 and u > 1 else ''.join('영일이삼사오육칠팔구'[int(c)] for c in str(d))) + name
    return o or '영'
clean = lambda s: re.sub(r'[^가-힣]', '', re.sub(r'\d+', figures, said(s).replace('PD', '피디').replace('cm', '센티미터')))
jamo = lambda s: ''.join(chr(0x1100 + (ord(c) - 0xAC00) // 588) + chr(0x1161 + (ord(c) - 0xAC00) % 588 // 28) + (chr(0x11A7 + (ord(c) - 0xAC00) % 28) if (ord(c) - 0xAC00) % 28 else '') for c in clean(s))
def ears(wh):
    global EAR, Q
    from faster_whisper import WhisperModel; EAR = WhisperModel(wh, device='cpu', compute_type='int8', cpu_threads=1); Q = script()
def hear(p):
    import librosa, pyworld as pw
    k = os.path.basename(p).split('~')[0]; w, sr = librosa.load(p, sr=16000); s, _ = EAR.transcribe(w, language='ko', beam_size=3); h = ''.join(x.text for x in s); y, _ = librosa.effects.trim(w, top_db=36); f0, _ = pw.harvest(y.astype('f8'), sr); v = f0[f0 > 0]; c = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=20)[1:].mean(1); g = jamo(Q[k][2])
    return os.path.basename(p), dict(h=h, cer=ed(g, jamo(h)) / max(1, len(g)), f0=float(np.median(v)) if len(v) > 4 else 0, c=c.tolist(), s=len(y) / sr, rate=len(clean(Q[k][2])) / (len(y) / sr))
SLOW = dict(lull=2.4, laugh=0, sing=3.4, groan=2.6, cold=4.2, dry=4.4, confess=4.4, shy=4.4, bored=4.4, sly=4.3, smug=4.6, warm=4.6, hush=5, dizzy=4.4)
def brisk(y, rate, mood, gap_=0):   # nobody on this street ever stops talking: long gaps close up and the slow lines are hurried, without touching the pitch
    import librosa, subprocess
    keep = int(44100 * (gap_ or .62 if mood in ('cold', 'dry', 'confess', 'shy') else .34)); iv = librosa.effects.split(y, top_db=36); out = []; end = 0; fade = 441
    for i, (a, b) in enumerate(iv):
        gap = a - end if i else 0
        if gap > keep: z = keep // 2; out += [y[end:end + z] * np.r_[np.ones(z - fade), np.linspace(1, 0, fade)], y[a - z:a] * np.r_[np.linspace(0, 1, fade), np.ones(z - fade)]]
        elif gap: out.append(y[end:a])
        out.append(y[a:b]); end = b
    y = np.concatenate(out) if out else y; t = float(np.clip(SLOW.get(mood, 5.3) / max(rate, .5), 1, 1.30))
    return y if t < 1.03 else np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', '44100', '-ac', '1', '-i', '-', '-af', f'rubberband=tempo={t}:transients=smooth:formant=preserved' if RB else f'atempo={t}', '-f', 'f32le', '-ac', '1', '-'], input=y.astype('<f4').tobytes(), capture_output=True, check=True).stdout, '<f4').copy()
def pick(out, wh, only=()):   # some names: only those lines, the rest stay as they are
    global RB; import subprocess; RB = 'rubberband' in subprocess.run(['ffmpeg', '-hide_banner', '-filters'], capture_output=True, text=True).stdout
    import librosa
    q = {k: v for k, v in script().items() if not only or k in only}; f = f'{out}/heard.json'; M = json.load(open(f)) if os.path.exists(f) else {}; T = {k: sorted(glob.glob(f'{out}/{glob.escape(tag(k, q))}.*.wav')) for k in q}; new = [p for v in T.values() for p in v if os.path.basename(p) not in M]
    if new:
        from multiprocessing import get_context
        with get_context('spawn').Pool(min(len(new), int(os.environ.get('EARS', 4))), ears, (wh,)) as P:
            for i, (n, r) in enumerate(P.imap_unordered(hear, new), 1): M[n] = r; i % 20 or (json.dump(M, open(f, 'w'), ensure_ascii=False), print('heard', i, '/', len(new), flush=True))
    json.dump(M, open(f, 'w'), ensure_ascii=False); again = []; mouth = {}; best = {}; f = f'{out}/same.json'; ME = json.load(open(f)) if os.path.exists(f) else {}
    for k in q:
        for p in T[k]: n = os.path.basename(p); a = M[n]; g = jamo(q[k][2]); a['cer'] = ed(g, jamo(a['h'])) / max(1, len(g)); d = ME.get(n); w = q[k][0]; a['me'] = min(0, d[w] - .972) * 9 + min(0, d[w] - max(d[x] for x in d if x != w)) * 9 if d else 0   # 0 when it is plainly them
    for w in acting.WHO:   # how each of them usually sounds
        if not any(q[k][0] == w and T[k] for k in q): continue
        A = [M[os.path.basename(p)] for k in q if q[k][0] == w for p in T[k]]; C = np.array([a['c'] for a in A]); mu, sd = np.median(C, 0), C.std(0) + 1e-3; b = acting.WHO[w][1]
        for k in [k for k in q if q[k][0] == w]:
            S = []
            for p in T[k]: a = M[os.path.basename(p)]; S.append((a['cer'] * 3 - a['me'] + .22 * abs(np.log2(max(a['f0'], 40) / b)) + .16 * np.sqrt((((np.array(a['c']) - mu) / sd) ** 2).mean()) + 2 * max(0, (2.2 if len(clean(q[k][2])) > 4 else 1.3) - a['rate']) + (a['rate'] > 13), p, a))
            if not S: again.append(k); continue
            z, p, a = min(S, key=lambda x: x[0]); best[k] = p
            if a['cer'] > .1 or a['me'] < -.16 or abs(np.log2(max(a['f0'], 40) / b)) > 1.5 or a['rate'] < (1.7 if len(clean(q[k][2])) > 4 else .8): again.append(k); print(k, len(S), round(a['cer'], 2), round(a['me'], 2), round(a['f0']), '/', b, round(a['rate'], 1), q[k][2], '=>', a['h'])
            e = next((e for e in ('e1', 'lb', 'op', 's1') if f'_{e}_' in k), 'talk'); y, sr = librosa.load(p, sr=44100); y, _ = librosa.effects.trim(y, top_db=40); r = 1   # the throat is always the same one now, so the tape is left alone
            if abs(r - 1) > .02: y = librosa.resample(y, orig_sr=int(44100 * r), target_sr=44100)
            y = brisk(y, 99 if 'SUK' in q[k][2] else a['rate'] * r, q[k][1], .15 if 'SUK' in q[k][2] else 0)   # nobody hurries over that name
            y = y - y.mean(); n = max(1, 44100 // 20); en = np.sqrt(np.convolve(y ** 2, np.ones(n) / n, 'same')); lv = np.percentile(en, 90); soft_ = dict(hush=.62, confess=.72, shy=.66, lull=.75, cold=.78).get(q[k][1], 1); y = np.tanh(y / (lv + 1e-6) * .26 * soft_ * 1.25) / 1.25; y = y / max(1, np.abs(y).max() / .92)
            h = 44100 // FPS; E = np.array([np.sqrt((y[max(0, i - h // 2):i + h] ** 2).mean()) for i in range(0, len(y), h)]); E = E / (np.percentile(E, 93) + 1e-9); lo = np.array([E[max(0, i - 4):i + 5].min() for i in range(len(E))]); E = np.clip((E - lo * .72) * 1.5, 0, 1); o = np.round(E * 9).astype(int); o[-2:] = 0; mouth[k] = ''.join(map(str, o)); os.makedirs(f'{R}/voice/{e}', exist_ok=True); sf.write(f'{R}/voice/{e}/{k}.mp3', np.r_[np.zeros(400), y, np.zeros(2600)].astype('f4'), 44100)
    if len(mouth) == len(q) and not only:
        for e in ('e1', 'lb', 'op', 's1', 'talk'): [os.remove(p) for p in glob.glob(f'{R}/voice/{e}/*.mp3') if os.path.basename(p)[:-4] not in q]
    if only: mouth = {**json.load(open(f'{R}/game/mouth.json')), **mouth}
    json.dump(mouth, open(f'{R}/game/mouth.json', 'w')); print(len(mouth), 'lines of', len(q), round(sum(map(len, mouth.values())) / FPS), 's; again:', ' '.join(again))
if __name__ == '__main__': same(sys.argv[1], sys.argv[2], sys.argv[4:]) if sys.argv[3] == 'same' else take(sys.argv[1], sys.argv[2], int(sys.argv[4]) if sys.argv[4:] else 1, sys.argv[5:]) if sys.argv[3] == 'take' else pick(sys.argv[2], sys.argv[4], sys.argv[5:])
