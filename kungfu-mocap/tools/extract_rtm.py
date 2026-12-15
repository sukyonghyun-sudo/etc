"""RTMW(전신 133점) 2D 포즈 추출 → MediaPipe 33점 배치로 변환해 저장 (깊이는 MediaPipe 결과와 합친다)
사용법: python3 extract_rtm.py <영상> <출력.json>"""
import sys, json, subprocess, numpy as np
from rtmlib import Wholebody
V, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 646, 942, 60
# MediaPipe 인덱스 ← RTMW 인덱스
MAP = {0: 0, 7: 3, 8: 4, 11: 5, 12: 6, 13: 7, 14: 8, 15: 9, 16: 10, 19: 100, 20: 121,
       23: 11, 24: 12, 25: 13, 26: 14, 27: 15, 28: 16, 29: 19, 30: 22, 31: 17, 32: 20}
model = Wholebody(mode='performance', backend='onnxruntime', device='cpu')
p = subprocess.Popen(["ffmpeg", "-v", "error", "-i", V, "-vf", f"fps={FPS},scale={W}:{H}", "-f", "rawvideo", "-pix_fmt", "bgr24", "-"], stdout=subprocess.PIPE)
frames = []; prev = None; i = 0
while True:
    b = p.stdout.read(W * H * 3)
    if len(b) < W * H * 3: break
    img = np.frombuffer(b, np.uint8).reshape(H, W, 3)
    kps, sc = model(img)
    f = None
    if len(kps):
        hips = kps[:, [11, 12]].mean(1)
        size = kps[:, :17, 1].max(1) - kps[:, :17, 1].min(1)
        k = int(np.argmax(size))
        if prev is not None:
            dist = np.linalg.norm(hips - prev, axis=1); j = int(np.argmin(dist))
            if dist[j] < .12 * H: k = j
        prev = hips[k]
        pts = [[0, 0, 0]] * 33
        for m, r in MAP.items():
            pts[m] = [round(float(kps[k, r, 0] / W), 4), round(float(kps[k, r, 1] / H), 4), round(float(min(1, sc[k, r] / 8)), 3)]
        f = {"img": pts}
    frames.append(f); i += 1
    if i % 50 == 0: print(i, flush=True)
json.dump({"fps": FPS, "w": W, "h": H, "frames": frames}, open(OUT, "w"))
print("done", i, sum(f is not None for f in frames))
