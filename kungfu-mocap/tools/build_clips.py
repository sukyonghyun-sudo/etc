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

# 뼈 길이로 깊이 역산: 화면에서 짧아 보인 만큼 카메라 쪽(앞/뒤)으로 기울어졌다고 본다.
# 부호(앞/뒤)만 3D 추정값에서 가져오므로 정면에서 본 관절 위치가 원본 영상과 정확히 겹친다.
CHAIN = [  # (부모, 자식, 표준 길이 m) — 부모부터 순서대로
    ('hipC', 23, .13), ('hipC', 24, .13), ('hipC', 'shC', .50), ('shC', 11, .17), ('shC', 12, .17),
    (11, 13, .29), (13, 15, .26), (15, 19, .09), (12, 14, .29), (14, 16, .26), (16, 20, .09),
    (23, 25, .43), (25, 27, .42), (27, 29, .07), (27, 31, .15), (24, 26, .43), (26, 28, .42), (28, 30, .07), (28, 32, .15)]
HEAD = [0, 7, 8]
def fix_depth(P, rate):
    n = len(P); Z = {}; X = {}
    def xy(k): return P[:, [23, 24]].mean(1)[:, :2] if k == 'hipC' else P[:, [11, 12]].mean(1)[:, :2] if k == 'shC' else P[:, k, :2]
    def zr(k): return P[:, [23, 24], 2].mean(1) if k == 'hipC' else P[:, [11, 12], 2].mean(1) if k == 'shC' else P[:, k, 2]
    Z['hipC'] = np.zeros(n)
    for a, b, std in CHAIN:
        d2 = np.linalg.norm(xy(b) - xy(a), axis=1)
        L = max(std * .75, np.percentile(d2, 98))                     # 영상에서 측정한 길이 우선
        mag = np.sqrt(np.clip(L * L - d2 * d2, 0, None))
        sgn = one_euro(zr(b) - zr(a), rate, 1.0, .5)                  # 부호 판단용 (튀지 않게 스무딩)
        w = np.clip(np.abs(sgn) / .04, 0, 1)                          # 애매하면 깊이를 줄여 뒤집힘 방지
        Z[b] = Z[a] + np.sign(sgn) * mag * w
    out = P.copy()
    for k, z in Z.items():
        if isinstance(k, int): out[:, k, 2] = z
    shz = (Z[11] + Z[12]) / 2
    for k in HEAD: out[:, k, 2] = shz + (P[:, k, 2] - P[:, [11, 12], 2].mean(1))
    return out

# 주먹/장 타격 강화: 팔이 뻗는 순간을 찾아 끝까지 펴고, 끝에서 폭발적으로 가속, 타격점에서 잠깐 정지
def ik_elbow(sh, wr, U, Fa, pole):
    d = wr - sh; dl = max(np.linalg.norm(d), 1e-6); n = d / dl
    dl = min(dl, (U + Fa) * .999)
    a = (U * U - Fa * Fa + dl * dl) / (2 * dl); b = math.sqrt(max(0, U * U - a * a))
    pp = pole - n * np.dot(pole, n); pl = np.linalg.norm(pp)
    pp = pp / pl if pl > 1e-6 else np.array([0, -1., 0])
    return sh + n * a + pp * b
def enhance_punches(P, fps, log, events):
    n = len(P)
    for sh, el, wr, hd in [(11, 13, 15, 19), (12, 14, 16, 20)]:
        U = np.percentile(np.linalg.norm(P[:, el] - P[:, sh], axis=1), 95)
        Fa = np.percentile(np.linalg.norm(P[:, wr] - P[:, el], axis=1), 95)
        A = U + Fa
        r = np.linalg.norm(P[:, wr] - P[:, sh], axis=1)
        W = int(fps * .16)
        hits = []
        for h in range(3, n - 1):
            lo = max(0, h - W)
            if r[h] < .5 * A or r[h] < r[max(0, h - 4):h + 5].max(): continue
            s0 = lo + int(np.argmin(r[lo:h]))
            if r[h] - r[s0] < .1 * A: continue                         # 짧은 연타도 타격으로 본다
            if hits and h - hits[-1][1] < 5: continue
            hits.append((s0, h))
        orig = P.copy()
        for s0, h in hits:
            dirv = orig[h, wr] - orig[h, sh]; dirv[2] *= .35; dirv /= np.linalg.norm(dirv)   # 방향은 정확한 2D 위주
            tgt_rel = dirv * A                                         # 팔을 일자로 끝까지 편 타격점 (어깨 기준)
            # 흐릿한 주먹은 감지가 늦으므로, 뻗기 시작해 45%에 도달한 시점을 실제 타격 시점으로 본다
            he = next(t for t in range(s0, h + 1) if r[t] - r[s0] >= .45 * (r[h] - r[s0]))
            he = max(s0 + 1, he)
            events.append([int(he), 'L' if wr == 15 else 'R', round(float((r[h] - r[s0]) / A), 2)])
            Ds = min(he - s0, 2)                                       # 뻗는 시간 2프레임(≈0.03초)
            ts = he - Ds
            HOLD, BACK = 3 + (h - he), 7                               # 타격점 정지, 회수 블렌드
            end = min(n, he + HOLD + BACK + 1)
            # 어깨를 실어 친다: 때리는 쪽 어깨는 앞으로, 반대쪽 팔 전체는 뒤로 (몸통 회전)
            osh, oel, owr, ohd = (12, 14, 16, 20) if sh == 11 else (11, 13, 15, 19)
            for t in range(max(0, ts - 2), end):
                if t <= he: w = max(0., 1 - (he - t) / (Ds + 2))
                elif t <= he + HOLD: w = 1.
                else: w = 1 - (t - he - HOLD) / BACK
                w = w * w * (3 - 2 * w)
                P[t, sh] = orig[t, sh] + dirv * .08 * w
                for j in (osh, oel, owr, ohd): P[t, j] = P[t, j] - dirv * .04 * w
            # 장전: 뻗기 직전 주먹을 어깨 쪽으로 7cm 당겨 멈췄다가 → 2프레임 만에 폭발
            start_rel = orig[s0, wr] - orig[s0, sh]; cock = -dirv * .07
            for t in range(s0, he + 1):
                if t < ts:
                    c = max(0., 1 - (ts - t) / 4); c = c * c * (3 - 2 * c)
                    P[t, wr] = P[t, sh] + start_rel + cock * c
                else:
                    e = ((t - ts) / Ds) ** 1.3
                    P[t, wr] = P[t, sh] + (start_rel + cock) * (1 - e) + tgt_rel * e
            for k in range(1, HOLD + BACK + 1):
                t = he + k
                if t >= n: break
                w = 1 if k <= HOLD else 1 - (k - HOLD) / BACK
                w = w * w * (3 - 2 * w)
                P[t, wr] = (P[t, sh] + tgt_rel) * w + orig[t, wr] * (1 - w)
            for t in range(s0, end):
                P[t, el] = ik_elbow(P[t, sh], P[t, wr], U, Fa, orig[t, el] - (orig[t, sh] + orig[t, wr]) / 2)
                fd = P[t, wr] - P[t, el]; P[t, hd] = P[t, wr] + fd / max(np.linalg.norm(fd), 1e-6) * .09
        log.append([h for _, h in hits])
    return P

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
    # 프레임별 화면 배율: 여러 뼈의 2D 길이 합을 천천히 따라가게 (카메라 줌/접근 대응)
    SEG = [(11, 13), (13, 15), (12, 14), (14, 16), (23, 25), (25, 27), (24, 26), (26, 28), (11, 23), (12, 24), (11, 12), (23, 24)]
    S = sum(np.linalg.norm(Im[:, a_] - Im[:, b_], axis=1) for a_, b_ in SEG)
    S = one_euro(S, fps, 1.0, 0.)
    m_per = (1.3 * np.median(S) / np.median(body)) / S                # 프레임별 (m / 화면 높이)
    hip = Im[:, [23, 24]].mean(1, keepdims=True)
    P = np.empty_like(Wd)
    P[..., 0] = (Im[..., 0] - hip[..., 0]) * m_per[:, None]           # 화면 평면: 2D 좌표 (정확)
    P[..., 1] = -(Im[..., 1] - hip[..., 1]) * m_per[:, None]
    P[..., 2] = -Wd[..., 2]                                           # 깊이: 3D 추정값 (부호 참고용)
    P = fix_depth(P, fps)                                             # 뼈 길이 고정으로 깊이 역산
    P[..., :2] = one_euro(P[..., :2], fps, mincut=2.5, beta=1.2)
    P[..., 2:] = one_euro(P[..., 2:], fps, mincut=1.2, beta=.6)
    hitlog = []; events = []
    if name != '도약': P = enhance_punches(P, fps, hitlog, events)
    events.sort(); print(name or '-', '타격 감지 (왼/오):', hitlog)
    foot = Im[:, [27, 28, 29, 30, 31, 32], 1].max(1)
    air = (name == '도약') * one_euro(np.clip((np.percentile(foot, 90) - foot) * m_per - .04, 0, None), fps, 2, 1)
    speed = np.r_[0, np.linalg.norm(np.diff(P[:, [15, 16, 27, 28]] - P[:, [23]], axis=0), axis=2).max(1)] * fps
    hx = one_euro(hip[:, 0, 0] - ASPECT / 2, fps, 1.5, 1.0); hy = one_euro(hip[:, 0, 1] - .5, fps, 1.5, 1.0)
    r3 = lambda a_: [round(float(v), 3) for v in a_]
    out.append({'name': name, 'src': [s, e],
                'f': [[round(float(v), 3) for v in P[i, KEEP].ravel()] for i in range(len(P))],
                'hits': events, 'air': r3(air), 'dx': [0] * len(P), 'speed': [round(float(v), 2) for v in speed],
                # 원본 카메라 재현용 (프레임별): 화면 세로가 담는 실제 높이(m), 엉덩이의 화면 위치(세로 기준 단위)
                'cam': {'visH': r3(m_per), 'hx': [round(float(v), 4) for v in hx], 'hy': [round(float(v), 4) for v in hy]}})
json.dump({'fps': fps, 'keep': KEEP, 'clips': out}, open(dst, 'w'), separators=(',', ':'))
print([(c['name'], len(c['f']), round(max(c['speed']), 1)) for c in out])
