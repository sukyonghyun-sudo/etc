# HAPPY LITTLE WORLD — 진행 상황

마지막 갱신: 2026-12-23

## 끝난 것

- 손인형 여섯과 벽돌 계단 골목 세트 (스타일 확정)
- 기본 게임 화면: 시작 화면, 골목, 인형·물건 누르기, 대화와 선택지, 멈춤/설정, 마우스·키보드·터치
- 실시간 3D 인형극: 인형 한 명이 통째로 하나의 3D 모델이다. 목·턱·가슴·팔이 뼈로 이어지고, 어깨와 팔꿈치에는 반만 도는 뼈를 더해 옷이 끊기지 않는다
- 움직임은 손인형 조종 방식 그대로: 손목이 고개를, 엄지가 턱을, 팔꿈치가 몸을 움직이고, 한쪽 손목은 막대로 조종한다. 나머지 팔과 털실 머리는 뒤늦게 흔들린다. 머리와 손은 옆 인형과 부딪히면 밀려난다
- 몸짓 19종, 서로 밀치기, 가끔 모두 멈추고 이쪽을 봄
- 임시 대사 42줄과 여섯 목소리 (합성 음성을 인형별로 변조)

## 만드는 순서 (다시 찍을 때)

1. `tools/fetch_ph.py` 천·벽돌·화분·하늘 자료 내려받기 (Poly Haven, CC0)
2. `tools/street.py bake 이름` 인형 옷 입히기
3. `tools/street.py sign 글꼴 결과.png`
4. `tools/live.py look|yarn|pup|set|expose|develop` 로 옷감 질감, 털실, 인형 여섯, 빛을 구운 세트를 만들고 `tools/live.py gather game/3d` 로 모은다
5. `tools/voices.py 모델폴더` → `game/snd`, `game/mouth.json`

## 실행

저장소 맨 위의 `index.html` 하나에 게임 전체가 들어 있다. 두 번 눌러 열거나 아무 웹 주소에 올리면 된다.

고칠 때는 `happyworld/game/`을 고친 뒤 `python3 happyworld/tools/onefile.py index.html`로 다시 묶는다. `happyworld/game/`은 정적 서버로 바로 열어도 된다.

## 폐기한 것

- `happyworld/js`, `happyworld/models`, `happyworld/dev.html`: 초기 실시간 3D 인형. 거절됨. 아직 지우지 않았다.
- 사진을 오려 관절처럼 움직이던 방식(`tools/pack.py`, `game/img`의 인형 조각, `relief.json`): 평면적이라 거절됨. 게임에서 제거했다.
