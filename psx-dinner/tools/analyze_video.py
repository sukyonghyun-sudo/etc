#!/usr/bin/env python3
"""영상 분석 도구: 장면 캡처 시트 + 음성 자막(Whisper)을 한 폴더에 만든다.

사용법: python3 analyze_video.py <영상 파일> <출력 폴더> [--every 2] [--lang ko|en|auto]
출력: sheet_NN.jpg (시간 표시가 박힌 프레임 모음), transcript.md (타임스탬프 자막), info.txt
"""
import argparse, json, os, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('out')
ap.add_argument('--every', type=float, default=2.0, help='몇 초마다 프레임을 뽑을지')
ap.add_argument('--lang', default='auto')
ap.add_argument('--model', default='small')
a = ap.parse_args()
os.makedirs(a.out, exist_ok=True)

probe = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_type,width,height',
                                   '-of', 'json', a.video], capture_output=True, text=True).stdout)
dur = float(probe['format']['duration'])
has_audio = any(s.get('codec_type') == 'audio' for s in probe['streams'])
open(os.path.join(a.out, 'info.txt'), 'w').write(json.dumps(probe, indent=1))

# 1) 프레임 시트: 4x3 타일, 각 칸에 시간(초) 표시
fdir = os.path.join(a.out, 'frames'); os.makedirs(fdir, exist_ok=True)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', a.video, '-vf', f'fps=1/{a.every},scale=480:-2', os.path.join(fdir, 'f_%04d.jpg')], check=True)
from PIL import Image, ImageDraw
frames = sorted(os.listdir(fdir))
for si in range(0, len(frames), 12):
    group = frames[si:si + 12]
    ims = [Image.open(os.path.join(fdir, f)).convert('RGB') for f in group]
    w, h = ims[0].size
    sheet = Image.new('RGB', (w * 4, h * ((len(ims) + 3) // 4)))
    for i, im in enumerate(ims):
        t = (si + i) * a.every
        ImageDraw.Draw(im).rectangle([0, 0, 90, 22], fill='black')
        ImageDraw.Draw(im).text((4, 4), f'{int(t // 60)}:{t % 60:05.2f}', fill='yellow')
        sheet.paste(im, ((i % 4) * w, (i // 4) * h))
    sheet.save(os.path.join(a.out, f'sheet_{si // 12:02d}.jpg'), quality=85)

# 2) 음성 → 타임스탬프 자막
lines = [f'# 자막 ({os.path.basename(a.video)}, {dur:.1f}초)\n']
if has_audio:
    os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
    from faster_whisper import WhisperModel
    m = WhisperModel(a.model, device='cpu', compute_type='int8')
    import numpy as np  # 오디오는 ffmpeg로 직접 16kHz 모노로 풀어서 넘긴다 (PyAV 버전 차이 회피)
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', a.video, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout
    audio = np.frombuffer(pcm, np.int16).astype(np.float32) / 32768
    segs, info = m.transcribe(audio, language=None if a.lang == 'auto' else a.lang, vad_filter=True)
    lines.append(f'언어: {info.language} ({info.language_probability:.2f})\n')
    for s in segs:
        lines.append(f'- [{int(s.start // 60)}:{s.start % 60:05.2f}] {s.text.strip()}')
else:
    lines.append('(오디오 없음)')
open(os.path.join(a.out, 'transcript.md'), 'w').write('\n'.join(lines) + '\n')
print(json.dumps({'duration': dur, 'sheets': (len(frames) + 11) // 12, 'audio': has_audio, 'out': a.out}))
