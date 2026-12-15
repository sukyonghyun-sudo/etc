# Credits

- 3D 캐릭터: "Dance-japanese-male" by endonoriko — Sketchfab, CC BY 4.0
  https://sketchfab.com/3d-models/555f9eaae25d4e23bdd0dee25e5bfba3
- 동작: 사용자가 제공한 쿵푸 시범 영상에서 MediaPipe Pose Landmarker(heavy)로 추출

## 다시 만들기
1. `python3 tools/extract_pose.py <영상> pose.json pose_landmarker_heavy.task`
2. `python3 tools/build_clips.py pose.json poses.json` (클립 구간은 스크립트 안 CLIPS에서 조정)
