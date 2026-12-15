"""pose.json(MediaPipe 추출 결과) → poses.json

- 화면 평면(x, y)은 정확한 2D 이미지 좌표를 미터로 환산해 쓰고, 깊이(z)만 3D 추정값을 쓴다.
- 떨림은 One-Euro 필터로 제거: 느릴 때는 강하게, 빠른 타격 때는 거의 안 걸어 속도감을 보존한다.
"""
import json, sys, math, numpy as np
src, dst = sys.argv[1], sys.argv[2]
d = json.load(open(src)); F = d['frames']; fps = d['fps']; ASPECT = d['w'] / d['h']
# 선택: RTMW 2D 결과(더 정확)를 화면 평면 좌표로 사용
R = json.load(open(sys.argv[3]))['frames'] if len(sys.argv) > 3 else None
# 장면 전환 기준으로 나눈 클립 (시작, 끝 프레임, 자막) — 60fps 기준
CLIPS = [(0, 90, '형의권 · 벽권'), (90, 152, '형의권 · 벽권'), (152, 242, '일자충권'),
         (242, 330, '도약'), (344, 456, ''), (456, 514, '팔극권 · 탁창식')]
KEEP = [0, 7, 8, 11, 12, 13, 14, 15, 16, 19, 20, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32]

def one_euro(x, rate, mincut, beta, dcut=1.0):
    """x: (n, ...) 배열에 One-Euro 필터를 앞→뒤, 뒤→앞으로 한 번씩 (위상 지연 제거)"""
    def alpha(c): tau = 1 / (2 * math.pi * c); return 1 / (1 + tau * rate)
    def run(a):
        y = a.copy(); dx = np.zeros_like(a[0]); ad = alpha(dcut)
        for i in range(1, len(a)):
            d_ = (a[i] - y[i - 1]) * rate
            dx = ad * d_ + (1 - ad) * dx
            c = mincut + beta * np.abs(dx)
            al = 1 / (1 + (1 / (2 * math.pi * c)) * rate)
            y[i] = al * a[i] + (1 - al) * y[i - 1]
        return y
    return (run(x) + run(x[::-1])[::-1]) / 2

out = []
for s, e, name in CLIPS:
    Wd = np.array([F[i]['w'] for i in range(s, e)], float)         # 미터, 엉덩이 중심, y 아래
    src2d = R if R else F
    Im = np.array([[p[:2] for p in src2d[i]['img']] for i in range(s, e)], float)
    vis = np.array([[p[2] for p in src2d[i]['img']] for i in range(s, e)], float)
    # 신뢰도 낮은 점(가려짐·잔상)은 앞뒤 확실한 프레임에서 시간 보간
    for j in KEEP:
        ok = vis[:, j] >= .3
        if ok.sum() >= 2 and (~ok).any():
            t = np.arange(len(Im))
            for c in range(2): Im[~ok, j, c] = np.interp(t[~ok], t[ok], Im[ok, j, c])
    Im[..., 0] *= ASPECT                                              # 가로세로 비율 보정 (단위: 화면 높이)
    body = np.linalg.norm(Im[:, [11, 12]].mean(1) - Im[:, [27, 28]].mean(1), axis=1)
    m_per = 1.3 / np.median(body)                                     # 어깨~발목 ≈ 1.3m
    hip = Im[:, [23, 24]].mean(1, keepdims=True)
    P = np.empty_like(Wd)
    P[..., 0] = (Im[..., 0] - hip[..., 0]) * m_per                    # 화면 평면: 2D 좌표 (정확)
    P[..., 1] = -(Im[..., 1] - hip[..., 1]) * m_per
    P[..., 2] = -Wd[..., 2]                                           # 깊이: 3D 추정값
    P[..., :2] = one_euro(P[..., :2], fps, mincut=2.5, beta=1.2)
    P[..., 2:] = one_euro(P[..., 2:], fps, mincut=1.2, beta=.6)
    # 이동/점프 (카메라는 클립 안에서 고정)
    hipx = one_euro(hip[:, 0, 0], fps, 1.5, 1.0)
    dx = np.clip((hipx - hipx[0]) * m_per, -1.5, 1.5)
    foot = Im[:, [27, 28, 29, 30, 31, 32], 1].max(1)
    air = (name == '도약') * one_euro(np.clip((np.percentile(foot, 90) - foot) * m_per - .04, 0, None), fps, 2, 1)
    speed = np.r_[0, np.linalg.norm(np.diff(P[:, [15, 16, 27, 28]] - P[:, [23]], axis=0), axis=2).max(1)] * fps
    out.append({'name': name, 'src': [s, e],
                'f': [[round(float(v), 3) for v in P[i, KEEP].ravel()] for i in range(len(P))],
                'air': [round(float(v), 3) for v in air], 'dx': [round(float(v), 3) for v in dx],
                'speed': [round(float(v), 2) for v in speed]})
json.dump({'fps': fps, 'keep': KEEP, 'clips': out}, open(dst, 'w'), separators=(',', ':'))
print([(c['name'], len(c['f']), round(max(c['speed']), 1)) for c in out])
