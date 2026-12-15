import sys, json, subprocess, numpy as np, mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
V, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 646, 942, 60          # 절반 해상도, 60fps (빠른 동작 보존)
cmd = ["ffmpeg","-v","error","-i",V,"-vf",f"fps={FPS},scale={W}:{H}","-f","rawvideo","-pix_fmt","rgb24","-"]
p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
opt = vision.PoseLandmarkerOptions(base_options=mpt.BaseOptions(model_asset_path=sys.argv[3]),
      running_mode=vision.RunningMode.VIDEO, num_poses=2, min_pose_detection_confidence=.5)
lm = vision.PoseLandmarker.create_from_options(opt)
frames=[]; i=0; prev=None
while True:
    b = p.stdout.read(W*H*3)
    if len(b) < W*H*3: break
    img = np.frombuffer(b, np.uint8).reshape(H,W,3)
    r = lm.detect_for_video(mp.Image(image_format=mp.ImageFormat.SRGB, data=img), int(i*1000/FPS))
    f = None
    if r.pose_landmarks:
        # 사람 여럿이면 화면에서 더 큰(가까운) 쪽 = 주인공 선택
        # 이전 프레임과 엉덩이 위치가 가장 가까운 사람을 계속 추적 (장면 전환으로 크게 튀면 가장 큰 사람)
        def size(k): ys=[q.y for q in r.pose_landmarks[k]]; return max(ys)-min(ys)
        def hip(k): a=r.pose_landmarks[k]; return ((a[23].x+a[24].x)/2, (a[23].y+a[24].y)/2)
        k = max(range(len(r.pose_landmarks)), key=size)
        if prev is not None:
            dist = lambda j: (hip(j)[0]-prev[0])**2 + (hip(j)[1]-prev[1])**2
            j = min(range(len(r.pose_landmarks)), key=dist)
            if dist(j) < .12**2: k = j
        prev = hip(k)
        f = {"img":[[round(q.x,4),round(q.y,4),round(q.visibility,3)] for q in r.pose_landmarks[k]],
             "w":[[round(q.x,4),round(q.y,4),round(q.z,4)] for q in r.pose_world_landmarks[k]]}
    frames.append(f); i+=1
json.dump({"fps":FPS,"w":W,"h":H,"frames":frames}, open(OUT,"w"))
print(i, "frames,", sum(f is not None for f in frames), "detected")
