# 모션 캡처 스튜디오

영상 속 사람의 움직임을 추출해 3D 애니메이션(FBX, BVH, GLB, JSON)으로 내보내는 브라우저 도구입니다. 영상은 서버로 전송되지 않고 기기 안에서 처리됩니다. MediaPipe의 사용 통계 전송도 `index.html`의 보안 정책으로 막았습니다.

## 실행

```sh
cd mocap
python3 -m http.server 8000   # http://localhost:8000
```

ES 모듈을 쓰므로 `index.html`을 더블클릭해서는 열리지 않습니다. 추적 모델은 처음 추출할 때 Google 저장소에서 받습니다. 오프라인에서 쓰려면 먼저 `./fetch-models.sh`를 실행하세요.

## 순서

1. **영상 열기** 또는 **웹캠 녹화**, 구간을 정하고 **움직임 추출**
2. **다듬기**: 부드러움, 발 고정, 바닥 맞춤, 카메라 기울기, 제자리/이동, 반복. 타임라인의 접지 줄은 끌어서 직접 칠할 수 있습니다.
3. **포즈 수정**: 관절을 골라 돌리면 앞뒤 프레임에 자연스럽게 번집니다.
4. **캐릭터**: 내 GLB/FBX에 동작을 입혀 보기
5. **내보내기**

단축키: Space 재생, ←/→ 프레임, I/O 구간 시작/끝, Ctrl+Z / Ctrl+Shift+Z

## 정확도를 높이는 촬영

카메라를 고정하고, 전신이 화면 높이의 절반 이상을 차지하게, 몸에 붙는 옷으로, 한 사람만. 카메라 한 대로 추정하므로 앞뒤(깊이) 방향과 가려진 팔다리는 오차가 큽니다.

## 구조

| 파일 | 역할 |
|---|---|
| `js/tracker.js` | 영상에서 관절 위치 추적(MediaPipe), 손 확대 추적, 여러 사람 구분, 놓친 프레임 재탐색 |
| `js/solve.js` | 평활화, 깊이 보정, 관절 회전 계산, 바닥·발 접지·발 고정, 구간·반복·수정 적용 |
| `js/samples.js` | 첫 화면의 예시 동작(걷기, 달리기, 인사, 점프, 춤) |
| `js/rig.js`, `js/body.js` | 65관절 뼈대(Mixamo 이름, T포즈)와 마네킹 |
| `js/export.js` | BVH, FBX 7.4 바이너리, GLB, JSON 쓰기 |
| `js/retarget.js` | 다른 캐릭터에 동작 입히기 |
| `js/viewer.js`, `js/app.js` | 3D 화면, UI |

## 사용한 것

- MediaPipe Tasks Vision과 모델: Apache-2.0 (`vendor/mediapipe/LICENSE`)
- three.js: MIT (`vendor/three/LICENSE`)
- 예시 동작: `js/samples.js`가 직접 계산합니다. 외부 동작 데이터를 쓰지 않습니다.
