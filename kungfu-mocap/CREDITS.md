# Credits

- 3D 캐릭터: "Dance-japanese-male" by endonoriko — Sketchfab, CC BY 4.0
  https://sketchfab.com/3d-models/555f9eaae25d4e23bdd0dee25e5bfba3
- 동작: 사용자가 제공한 쿵푸 시범 영상에서 MediaPipe Pose Landmarker(heavy)와 RTMW(rtmlib, OpenMMLab) 2D 키포인트로 추출
- 게임의 걷기·달리기 모션: "Basic Human Male" by enzinogenie — Sketchfab, CC BY 4.0
  https://sketchfab.com/3d-models/f1775be7b1b94e4ea40d25287585ee69
  (male_Idle/Walk/Run 애니메이션을 관절 좌표로 구워 `loco.json`으로 저장 — `tools/bake/bake.html`)

## 다시 만들기
1. `python3 tools/extract_pose.py <영상> pose.json pose_landmarker_heavy.task`
2. `python3 tools/build_clips.py pose.json poses.json rtm.json` (클립 구간은 스크립트 안 CLIPS에서 조정)
3. 게임 이동 모션: `tools/bake/bake.html`을 로컬 서버로 열어 `loco.glb`의 걷기/달리기를 `loco.json`으로 굽기
