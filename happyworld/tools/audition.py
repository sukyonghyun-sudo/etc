"""Looks for one voice for each friend: natural, right for who they are, and nobody's double. The one chosen goes to voice/ref and stays.
python tools/audition.py read <VoiceDesign folder> <out> [seeds] [names...]
python tools/audition.py rank <Base folder> <out>      pitch, throat, and how close to everybody else"""
import sys, os, glob, json, numpy as np, soundfile as sf, warnings; warnings.filterwarnings('ignore')
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); REAL = ' Speaks naturally, like a real person in conversation in a Korean television drama: relaxed throat, ordinary speaking rhythm. Not a cartoon voice, not a narrator, no exaggeration.'
# who: (designs to try, what they read, where the voice should sit in Hz)
CAST = dict(
 bang=(['A Korean man in his mid forties, host of a morning television show. Clearly male, warm, bright tenor chest voice, open and friendly, a smile you can hear.', 'A Korean man, forty-five, cheerful radio presenter. Clearly masculine, clear ringing voice in the upper middle range, lively and quick, generous.'], '안녕하세요, 오늘도 와 주셨네요. 저는 괜찮아요. 정말 괜찮아요. 웃고 있잖아요.', (140, 200)),
 band=(['A Korean man in his late forties, a strict civil servant. Dry, level baritone, crisp consonants, short clipped sentences, no warmth on the surface.', 'A Korean man, forty-eight, an accountant. Slightly nasal, even, precise middle baritone, tidy and formal, unhurried.'], '규정상 그건 안 됩니다. 영수증이 있으면 가져오십시오. 없으면, 없던 일로 하겠습니다.', (95, 130)),
 nubi=(['A Korean woman, thirty-four, a loud funny friend at a bar. Clearly female, bright slightly raspy voice, energetic, laughs easily, talks fast.', 'A Korean woman in her mid thirties, comedian. Female, high lively voice with a scratchy edge, impulsive, blunt and warm.'], '야, 나 다 봤어. 진짜라니까? 아무도 내 말을 안 믿어. 됐어, 맥주나 마시러 가자.', (230, 320)),
 yeong=(['A Korean woman in her early fifties, owner of a small bar. Clearly female, mature, velvety, slightly husky, sensual and amused, takes her time.', 'A Korean woman, fifty, an elegant actress who has seen everything. Unmistakably feminine, smoky, rounded middle voice, lazy and teasing.'], '어머, 자기 왔어? 앉아. 세 번 결혼해 보면 알아. 남자는 다 거기서 거기야.', (185, 230)),
 nugu=(['A Korean man, about forty, very shy. Male, light soft tenor, breathy and gentle, hesitates, almost apologises for speaking.', 'A Korean man in his late thirties, lonely and kind. Quiet, airy, slightly high male voice, fragile, speaks close and low in volume.'], '저기, 그게요. 아, 아닙니다. 별일 아니에요. 그냥, 오래 생각한 게 있어서요.', (135, 185)),
 oks=(['A Korean grandmother in her late seventies, landlady of an old building. Clearly an elderly woman: thin, cracked, bright voice, quick and nosy, warm and shameless.', 'A Korean woman, seventy-eight, market-stall grandmother. Elderly female voice, slightly hoarse and creaky, loud, playful, laughs at her own jokes.'], '아이고, 계단 올라오다 죽는 줄 알았네. 밥은 먹었어? 월세는 냈고? 농담이야. 아니야, 진담이야.', (170, 250)),
 pd=(['A Korean man in his late fifties, a tired, arrogant television boss. Very low, thick, rough chest voice of a heavy smoker, speaks slowly and quietly, menacing.', 'A Korean man, sixty, a gruff company chairman. Deep, coarse, heavy bass, low and close to the microphone, unhurried.'], '내가 이 방송국에서만 삼십 년이야. 조용히 하고, 시키는 대로 해. 그래야 다 같이 먹고살지.', (90, 135)))
def read(model, out, seeds, only):
    import torch, time; from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(int(os.environ.get('TH', 4))); m = Qwen3TTSModel.from_pretrained(model, device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa'); os.makedirs(out, exist_ok=True); t0 = time.time()
    for s in range(1, seeds + 1):
        J = [(w, i, d) for w, (D, _, _) in CAST.items() if not only or w in only for i, d in enumerate(D) if not os.path.exists(f'{out}/{w}.{i}.{s}.wav')]
        for j in range(0, len(J), 6):
            b = J[j:j + 6]; torch.manual_seed(s * 977 + j); W, sr = m.generate_voice_design(text=[CAST[w][1] for w, _, _ in b], instruct=[d + REAL for _, _, d in b], language=['Korean'] * len(b), max_new_tokens=170)
            for (w, i, _), a in zip(b, W): sf.write(f'{out}/{w}.{i}.{s}.wav', a, sr)
            print('seed', s, j + len(b), '/', len(J), round(time.time() - t0), 's', flush=True)
def pitch(p):   # how high it sits, how much it moves, how often it breaks
    import librosa, pyworld as pw
    y, _ = librosa.effects.trim(librosa.load(p, sr=16000)[0], top_db=40); f0, _ = pw.harvest(y.astype('f8'), 16000, f0_floor=60, f0_ceil=600, frame_period=10); v = f0[f0 > 0]; g = np.abs(np.diff(np.log2(np.where(f0 > 0, f0, np.nan)))); return dict(f0=float(np.median(v)), swing=float(np.log2(np.percentile(v, 90) / np.percentile(v, 10)) * 12), rough=float(np.nanmean(g > .10)), s=len(y) / 16000, gaps=float((f0 == 0).mean()))
def rank(model, out):
    from multiprocessing import get_context
    P = {os.path.basename(p)[:-4]: p for p in sorted(glob.glob(f'{out}/*.wav'))}; P.update({f'{w}.old.0': f'{R}/voice/ref/{w}.flac' for w in ('chuk', 'call')})
    with get_context('spawn').Pool(3) as q: A = dict(zip(P, q.map(pitch, P.values(), chunksize=4)))
    import torch, librosa; from qwen_tts import Qwen3TTSModel
    torch.set_num_threads(4); m = Qwen3TTSModel.from_pretrained(model, device_map='cpu', dtype=torch.bfloat16).model
    for k, p in P.items(): A[k]['e'] = torch.nn.functional.normalize(m.extract_speaker_embedding(audio=librosa.effects.trim(librosa.load(p, sr=24000)[0], top_db=40)[0], sr=24000).float().flatten(), dim=0).numpy()
    E = np.stack([a['e'] for a in A.values()]); mu = E.mean(0)   # what all voices share says nothing about who it is
    for a in A.values(): c = a['e'] - mu; a['c'] = c / np.linalg.norm(c)
    json.dump({k: {**{q: a[q] for q in ('f0', 'swing', 'rough', 's', 'gaps')}, 'c': a['c'].tolist()} for k, a in A.items()}, open(f'{out}/rank.json', 'w'))
    for k, a in A.items():
        w = k.split('.')[0]; lo, hi = CAST[w][2] if w in CAST else (0, 999); print(f"{k:12} {a['f0']:4.0f} Hz {'ok ' if lo <= a['f0'] <= hi else 'OUT'} swing {a['swing']:4.1f} rough {a['rough']:.3f} {a['s']:4.1f}s gaps {a['gaps']:.2f}  nearest other:", *sorted(((round(float(max(a['c'] @ b['c'] for q, b in A.items() if q.startswith(o + '.'))), 2), o) for o in {q.split('.')[0] for q in A} - {w}), reverse=True)[:2])
if __name__ == '__main__':
    if sys.argv[1] == 'rank': rank(sys.argv[2], sys.argv[3])
    if sys.argv[1] == 'read': read(sys.argv[2], sys.argv[3], int(sys.argv[4]) if sys.argv[4:] else 4, sys.argv[5:])
