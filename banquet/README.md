# 살인 무도회

그림 속 가면무도회에서 살인자를 찾는 1인칭 3D 추리 게임 (three.js, 빌드 없음).

실행: 이 폴더에서 `python3 -m http.server` 후 `index.html` 열기.

- `paint.js` 붓 자국 텍스처, 물감 재질, 붓질 후처리
- `masks.js` 가면 조형과 채색
- `hall.js` 연회장, 왕, 분수
- `guests.js` 손님, 용의자 특징표(CAST), 춤
- `music.js` 실시간 합성 왈츠와 효과음
- `game.js` 조작과 규칙
- `CREDITS.md` 3D 모델 출처

테스트: `index.html?hold`로 열면 자동 진행이 멈추고 콘솔에서 `GAME.step(0.05)`로 한 단계씩 진행합니다.
