# HAPPY LITTLE WORLD — 진행 상황

마지막 갱신: 2026-12-23

## 끝난 것

- 손인형 여섯과 벽돌 계단 골목 세트 (스타일 확정)
- 기본 게임 화면: 시작 화면, 골목, 인형·물건 누르기, 대화와 선택지, 멈춤/설정, 마우스·키보드·터치
- 인형극 움직임: 머리 세 방향 촬영 + 입 네 단계, 팔 관절 셋씩, 관절마다 용수철, 몸짓 19종, 서로 밀치기, 가끔 모두 멈추고 이쪽을 봄
- 임시 대사 42줄과 여섯 목소리 (합성 음성을 인형별로 변조)

## 만드는 순서 (다시 찍을 때)

1. `tools/fetch_ph.py` 천·벽돌·화분·하늘 자료 내려받기 (Poly Haven, CC0)
2. `tools/street.py bake 이름` 인형 옷 입히기 → `... layer 이름 결과.png part=head|trunk|arm-1|arm1` 촬영. 머리는 `views=0,-38,38`
3. `tools/street.py layer bg|rail`, `tools/street.py sign 글꼴 결과.png`
4. `tools/pack.py 정면머리 몸 돌린머리` → `game/img`, `game/stage.json`, `game/relief.json`
5. `tools/voices.py 모델폴더` → `game/snd`, `game/mouth.json`

## 실행

`happyworld/game/`을 아무 정적 서버로 열면 된다. 빌드 없음.

## 폐기한 것

- `happyworld/js`, `happyworld/models`, `happyworld/dev.html`: 초기 실시간 3D 인형. 거절됨. 아직 지우지 않았다.
