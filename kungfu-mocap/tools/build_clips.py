"""pose.json(MediaPipe 추출 결과) → poses.json(클립별, 스무딩, 3D 좌표계 변환, 점프/이동량)"""
import json, sys, numpy as np
src, dst = sys.argv[1], sys.argv[2]
d = json.load(open(src)); F = d['frames']; fps = d['fps']; ASPECT = d['w'] / d['h']
# 장면 전환 기준으로 나눈 클립 (시작, 끝, 자막)
CLIPS = [(0, 45, '형의권 · 벽권'), (45, 76, '형의권 · 벽권'), (76, 121, '일자충권'),
         (121, 158, '도약'), (168, 228, ''), (228, 257, '팔극권 · 탁창식')]
KEEP = [0, 7, 8, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32]
def gsmooth(a, sig):
    if sig <= 0: return a
    r = int(sig * 3); k = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * sig * sig)); k /= k.sum()
    p = np.pad(a, [(r, r)] + [(0, 0)] * (a.ndim - 1), mode='edge')
    return np.stack([np.tensordot(k, p[i:i + 2 * r + 1], axes=(0, 0)) for i in range(len(a))])
out = []
for s, e, name in CLIPS:
    Wd = np.array([F[i]['w'] for i in range(s, e)], float)       # n,33,3 (m, 엉덩이 중심, y 아래, z 카메라 쪽 -)
    Im = np.array([[p[:2] for p in F[i]['img']] for i in range(s, e)], float)
    Wd = np.stack([Wd[..., 0], -Wd[..., 1], -Wd[..., 2]], -1)   # three.js 좌표 (y 위, z 카메라 쪽 +)
    Wd[..., :2] = gsmooth(Wd[..., :2], 1.0); Wd[..., 2:] = gsmooth(Wd[..., 2:], 1.8)
    # 이미지 기준 이동/점프 (카메라는 클립 안에서 고정)
    hip = Im[:, [23, 24]].mean(1); body = np.linalg.norm(Im[:, [11, 12]].mean(1) - Im[:, [27, 28]].mean(1), axis=1)
    m_per = 1.3 / np.median(body)                                 # 어깨~발목 ≈ 1.3m
    foot = Im[:, [27, 28, 29, 30, 31, 32], 1].max(1)              # 화면에서 가장 낮은 발
    ground = np.percentile(foot, 90)
    # 점프 클립만 공중 높이 사용 (나머지는 원근 때문에 오차가 큼)
    air = (name == '도약') * gsmooth(np.clip((ground - foot) * m_per - .04, 0, None), 1.0)
    dx = np.clip(gsmooth((hip[:, 0] - hip[0, 0]) * ASPECT * m_per, 2.0), -1.2, 1.2)
    speed = np.r_[0, np.linalg.norm(np.diff(Wd[:, [15, 16, 27, 28]] - Wd[:, [23]], axis=0), axis=2).max(1)] * fps
    out.append({'name': name, 'src': [s, e],
                'f': [[round(float(v), 3) for v in Wd[i, KEEP].ravel()] for i in range(len(Wd))],
                'air': [round(float(v), 3) for v in air], 'dx': [round(float(v), 3) for v in dx],
                'speed': [round(float(v), 2) for v in speed]})
json.dump({'fps': fps, 'keep': KEEP, 'clips': out}, open(dst, 'w'), separators=(',', ':'))
print([(c['name'], len(c['f']), max(c['air']), round(max(c['speed']), 1)) for c in out])
