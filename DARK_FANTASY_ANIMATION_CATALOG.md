# Ashen Vale — 애니메이션 카탈로그

## 주인공 (warrior.glb + heroanim.glb)

| 클립 | 출처 | 길이 | 게임에서 | 상태 |
|---|---|---|---|---|
| MG Idle | Magnific 생성(양손 가드, 호흡) | 4.0 s 루프 | 대기 | 사용 |
| MG Run | Magnific 생성(대검 어깨 메고 달리기) | 1.6 s 루프(발 접지 맞춰 자름, 4걸음) | 달리기, 속도/3.7 배속 | 사용 |
| MG Walk | Magnific 생성(경계 걸음) | 2.5 s 루프 | — | 로드만, 걷기 상태 없음 |
| MG Stop | Magnific 생성(급정지) | 2.0 s | 빠른 달리기를 놓을 때, 0.42 s부터 1.5배 | 사용 |
| MG Roll | Magnific 생성(어깨 구르기) | 1.25 s | 회피, 0.6 s에 맞춰 2.08배 | 사용 |
| MG Hit | Magnific 생성(정면 피격) | 1.3 s | 서 있을 때 가벼운 피격, 1.7배 | 사용(몸을 너무 숙임) |
| MG Stagger | Magnific 생성(크게 비틀거림) | 2.5 s | 80 넘는 피해, 0.55 s 경직 | 사용 |
| MG Atk1 | Magnific 생성(오른 어깨→왼쪽 아래 사선) | 1.77 s(0.25 s부터) | 1타, 타격 0.357 s | 사용 |
| MG Atk2 | Magnific 생성(백핸드 가로베기) | 1.4 s(0.6 s부터) | 2타, 타격 0.446 s | 사용(180도 회전이 큼) |
| MG Atk3 | Magnific 생성(머리 위→땅 내려찍기) | 2.17 s(0.35 s부터) | 3타(무거움), 타격 0.53 s | 사용 |
| Unsheathed Idle / Run, 1st–3rd Strike | Fikso Animated Warrior (CC BY 4.0) 리타깃 | | | 예비(쓰지 않음) |
| Overhead Slash, Whirlwind, Leap Slam, Execution, Death, Dash | Fikso 리타깃 | | 스킬 3개·처형·죽음 | 사용(한손, 교체 예정) |

절차 레이어(코드): 왼손 칼자루 고정(`poseGripL`, 양손 MG 클립에서 손이 30–46 cm 안에 있을 때), 피격 스프링(`fl`), 회전 기울기(`leanT`), 착지 등. 옛 달리기 보폭 넓히기와 몸 전체 회전 구르기는 꺼짐.

## 적
| 적 | 출처 | 비고 |
|---|---|---|
| templar / knight / boss | Fikso 세트 리타깃(`cfgTem/Pal/Boss.json`) | 같은 생성 동작 파이프라인으로 교체 가능(다음 과제) |
| ghoul | 모델 자체 22클립 | |
| apostate | 절차 동작(떠다님) | |

## 리타깃 도구
- `game/tools/retarget.mjs`: Fikso 세트 → 다른 모델.
- `game/tools/retarget_mg.mjs`: SMPL-H(Magnific/Meshy) → 주인공. 세계공간 델타, 바닥 보정, 루프 닫기, 손가락은 대기 그립 유지, 양손일 때 칼 방향 = 왼손→오른손.
