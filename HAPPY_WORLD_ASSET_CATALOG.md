# SMILE! WE'RE LIVE (웃어요, 생방송입니다) — 자산 목록과 출처

| 자산 | 출처 | 조건 |
|---|---|---|
| 인형 여섯, 계단 골목, 간판 | `tools/street.py`, `tools/stoop.py`로 직접 제작 | 자체 제작 |
| 게임용 3D 자료 `game/3d` | 위 원본을 `tools/live.py`로 변환 | 자체 제작 (옷감 질감은 Poly Haven CC0 기반) |
| 스튜디오 `game/3d/studio.json` (카메라, 조명, 마이크, 상자) | `tools/studio.py`로 직접 제작 | 자체 제작. 실제 상표 없음 |
| 가발·눈·혀 `tools/wig.py`, 가닥 무늬 `strand_*.webp`, 털 무늬 `nap.webp`, 옷 낡힘 `tools/worn.py`, 골목의 커튼과 담쟁이 `tools/drapes.py` | 직접 제작 | 자체 제작 |
| 꽃무늬 천 `tex/print_*.webp` | 직접 그림 | 자체 제작 |
| 천·벽돌·나무 표면, 화분·관목, 하늘 조명 | Poly Haven | CC0 (표기 의무 없음) |
| 목소리 `game/snd` | Qwen3-TTS 1.7B VoiceDesign. 실존 인물이 아니라 글로 설명해 만든 목소리이고, 줄마다 감정을 따로 지시함(`tools/acting.py`, `tools/voices.py`) | 모델 Apache-2.0. 출시 전에 합성 음성 표시 의무를 다시 확인 |
| 간판 글자 | Jua (Google Fonts) | SIL OFL |
| 세트 안 간판·포스터·칠판 글자 | Jua, Gaegu (Google Fonts) | SIL OFL |
| 부엌·교실·빨래방·대기실 세트와 소품 | `tools/places.py`로 직접 제작 | 자체 제작 |
| 폭설 속의 집 무대 여섯과 장치 `game/3d/deer` | `tools/deer.py`, `tools/rigs.py`로 직접 제작. 이 무대의 소리와 음악 상자 가락(전래 민요 Londonderry Air)은 게임 안에서 즉석으로 낸다 | 자체 제작 |
| 대니, 단추, 베티 인형과 작업실 | `tools/heads.py`, `tools/guests.py`, `tools/dog.py`, `tools/places.py`로 직접 제작 | 자체 제작 |
| 화면 글자 | Do Hyeon, Gowun Dodum (Google Fonts) | SIL OFL |
| 골목 공기 소리, 부딪히는 소리 | 게임 안에서 생성 | 자체 제작 |

실존 방송이나 기존 작품의 캐릭터·음악·대사는 쓰지 않았다.

## 주제곡

- 곡: 직접 지음(`happyworld/tools/theme.py`). 악기 소리: Fluid R3 GM, Copyright (c) 2000-2002, 2008 Frank Wen, MIT 라이선스(상업 이용 가능, 저작권 표시 필요). 출시할 때 라이선스 글을 함께 넣는다
