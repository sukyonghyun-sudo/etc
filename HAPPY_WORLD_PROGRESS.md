# HAPPY LITTLE WORLD — 진행 상황

마지막 갱신: 2026-12-23

## 끝난 것

- 손인형 여섯과 벽돌 계단 골목 세트 (스타일 확정)
- 기본 게임 화면: 시작 화면, 골목, 인형·물건 누르기, 대화와 선택지, 멈춤/설정, 마우스·키보드·터치
- 실시간 3D 인형극: 인형 한 명이 통째로 하나의 3D 모델이다. 목·턱·가슴·팔이 뼈로 이어지고, 어깨와 팔꿈치에는 반만 도는 뼈를 더해 옷이 끊기지 않는다
- 움직임은 손인형 조종 방식 그대로: 손목이 고개를, 엄지가 턱을, 팔꿈치가 몸을 움직이고, 한쪽 손목은 막대로 조종한다. 나머지 팔과 털실 머리는 뒤늦게 흔들린다. 머리와 손은 옆 인형과 부딪히면 밀려난다
- 몸짓 19종, 서로 밀치기, 가끔 모두 멈추고 이쪽을 봄
- 인형 손질: 고르게 깔린 플리스 털, 옷단 박음질과 옷깃, 뜨개 단, 코 둘레와 뒤통수 솔기(턱 가운데 세로 솔기는 넣지 않음), 맨 모자 면이 보이지 않게 덮은 털실 머리, 옷감마다 다른 보풀
- 쇠꼬챙이: 양 손목에 강철 막대. 실로 감아 묶고 조금 휘청거리며, 끝은 항상 바닥 아래에 있어 보이지 않는다
- 다리 가리기: 앞쪽 낮은 담과 꽃 상자, 난간 뒤 판자가 허리 아래를 가린다. 밴드·척척박사·누구는 조금 내려 세웠다
- 촬영 스튜디오: 시작 화면은 조명 봉, 소프트박스, 방송 카메라, 털 마이크, 무대 뼈대가 보이는 전경. '시작'을 누르면 카메라가 무대로 밀고 들어간다. 카메라 뷰파인더에는 실제 장면이 나온다
- 장소 다섯: 벽돌 골목, 부엌, 교실, 빨래방, 대기실. 화면 위 '장소' 단추로 고르면 조명이 꺼지고, 세트가 바뀐 뒤 다시 켜진다. 장소마다 살펴볼 물건이 다섯 개씩 있다
- 새 장소 네 곳은 앞쪽 탁자와 물건이 허리 아래를 가린다. 세트 안의 글자는 모두 영어, 게임 메뉴와 자막은 한국어
- **1화 '오늘의 낱말: 안녕'**: 생방송 사고를 수습하는 블랙코미디. 플레이어는 인이어로 지시하는 연출자. 대사 113줄(모두 목소리 있음), 결정 다섯 번, 약 4분. 만 19세 확인 뒤 시작
  - 방법 네 가지: 웃긴다 / 덮는다 / 노래시킨다 / 사실대로 말한다. 같은 방법을 또 쓰면 '눈치'가 오르고, 여섯 칸이 차면 화면 조정(그 순간부터 다시 가능). 고른 일은 '다음 화로 따라가는 것'에 남는다
  - 대본 `tools/ep1.py` → `game/ep1.json`, 소품 `tools/props.py` → `game/3d/props.json`, 진행 `game/show.js`, 목소리 `tools/voices.py 모델폴더 ep1 0/2` → `voice/e1`, 나온 `tools/mouth_*.tmp`를 `game/mouth.json`에 합친 뒤 `tools/reel.py e1`
- 임시 대사 42줄과 여섯 목소리 (합성 음성을 인형별로 변조)

## 만드는 순서 (다시 찍을 때)

1. `tools/fetch_ph.py` 천·벽돌·화분·하늘 자료 내려받기 (Poly Haven, CC0)
2. `tools/street.py bake 이름` 인형 옷 입히기
3. `tools/street.py sign 글꼴 결과.png`
4. `tools/live.py look|yarn|pup|set|expose|develop` 로 옷감 질감, 털실, 인형 여섯, 빛을 구운 세트를 만들고 `tools/live.py gather game/3d` 로 모은 뒤 `tools/pile.py`로 플리스 털 무늬 `nap.webp`를 다시 만든다 (모으기가 옛 무늬를 덮어쓰기 때문)
   스튜디오와 앞쪽 담은 `tools/studio.py game/3d/studio.json`, 인형 높이와 앞쪽 꽃은 마지막에 `tools/front.py game/3d` (인형을 다시 뽑으면 꼭 다시 실행)
   새 장소는 `tools/places.py`에 있다. `tools/live.py set place=kitchen 폴더` → `expose dye|sun|soft|light` → `develop` 뒤 `set.json soft.json light.webp sun.webp`를 `game/3d/kitchen`에 넣는다 (`classroom`, `laundry`, `waiting`도 같음). 장소 목록과 물건 글은 `game/game.js`의 `PLACES`
5. `tools/voices.py 모델폴더` → `game/snd`, `game/mouth.json`

## 실행

저장소 맨 위의 `index.html` 하나에 게임 전체가 들어 있다. 두 번 눌러 열거나 아무 웹 주소에 올리면 된다.

고칠 때는 `happyworld/game/`을 고친 뒤 `python3 happyworld/tools/onefile.py index.html`로 다시 묶는다. `happyworld/game/`은 정적 서버로 바로 열어도 된다.

## 폐기한 것

- `happyworld/js`, `happyworld/models`, `happyworld/dev.html`: 초기 실시간 3D 인형. 거절됨. 아직 지우지 않았다.
- 사진을 오려 관절처럼 움직이던 방식(`tools/pack.py`, `game/img`의 인형 조각, `relief.json`): 평면적이라 거절됨. 게임에서 제거했다.
