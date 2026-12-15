import sys, json, subprocess, numpy as np, mediapipe as mp
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
V, OUT = sys.argv[1], sys.argv[2]
W, H, FPS = 645, 941, 30          # 절반 해상도, 30fps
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
        def size(k): ys=[q.y for q in r.pose_landmarks[k]]; return max(ys)-min(ys)
        k = max(range(len(r.pose_landmarks)), key=size)
        f = {"img":[[round(q.x,4),round(q.y,4),round(q.visibility,3)] for q in r.pose_landmarks[k]],
             "w":[[round(q.x,4),round(q.y,4),round(q.z,4)] for q in r.pose_world_landmarks[k]]}
    frames.append(f); i+=1
json.dump({"fps":FPS,"w":W,"h":H,"frames":frames}, open(OUT,"w"))
print(i, "frames,", sum(f is not None for f in frames), "detected")
