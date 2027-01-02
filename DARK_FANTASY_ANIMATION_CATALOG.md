# Ashen Vale — 애니메이션 카탈로그

## 주인공 (warrior.glb + heroanim.glb)

| 클립 | 출처 | 길이 | 게임에서 | 상태 |
|---|---|---|---|---|
| MG Idle | Magnific 생성(양손 가드, 호흡) | 4.0 s 루프 | 대기 | 사용 |
| MG Run | Magnific 생성(대검 어깨 메고 달리기) | 1.6 s 루프(발 접지 맞춰 자름, 4걸음) | 달리기, 속도/3.7 배속 | 사용 |
| MG Walk | Magnific 생성(경계 걸음) | 2.5 s 루프 | — | 로드만. 12-11 측정: 발이 땅을 미는 속도 0.33–0.37 m/s(살금살금 두 걸음), 루프 끝에서 왼발 15 cm 튐 → 반쯤 민 스틱(약 2 m/s)에는 못 씀. 새 걷기 클립 필요 |
| MG Stop | Magnific 생성(급정지) | 2.0 s | 빠른 달리기를 놓을 때, 0.42 s부터 1.5배 | 사용 |
| MG Roll | Magnific 생성(어깨 구르기) | 1.25 s | 회피, 0.6 s에 맞춰 2.08배 | 사용 |
| MG Hit | Magnific 생성(정면 피격) | 1.3 s | 서 있을 때 가벼운 피격, 1.7배 | 사용(몸을 너무 숙임) |
| MG Stagger | Magnific 생성(크게 비틀거림) | 2.5 s | 80 넘는 피해, 0.55 s 경직 | 사용 |
| MG Atk1 | Magnific 생성 2차(12-11, 양손 유지, 오른 어깨 위로 들어 멈췄다가 왼쪽 아래로 사선) | 2.4 s(원본 0.6–3.0 s) | 1타, 타격 0.42 s(×1/0.8) | 예비(12-11 03시부터 3연타는 코드 포즈 `poseSwing`; 이 클립은 리그가 없을 때만 씀) |
| MG Atk2 | Magnific 생성 2차(12-11, 왼쪽 아래→오른쪽 위 올려베기, 가슴은 정면) | 1.85 s(원본 1.75–3.6 s) | 2타, 타격 0.45 s | 예비(12-11 03시부터 3연타는 코드 포즈 `poseSwing`; 이 클립은 리그가 없을 때만 씀) |
| MG Atk3 | Magnific 생성 2차(12-11, 머리 위로 들고 멈췄다가 내려찍기) | 1.95 s(원본 0.35–2.3 s, 이후 쪼그림은 자름) | 3타(무거움), 타격 0.6 s | 예비(12-11 03시부터 3연타는 코드 포즈 `poseSwing`; 이 클립은 리그가 없을 때만 씀) |
| (코드) 대검 3연타 | `Actor.poseSwing` + `swingPose`, `ATK[].sw` (12-11 03시) | 1타 0.30 s, 2타 0.28 s, 3타 0.46 s | 기본 공격: 칼이 기울어진 평면에서 크게 돎(오른 어깨→왼쪽 아래 사선, 왼→오 수평 백핸드, 머리 위→앞 땅), 손목 꺾었다 펴며 타격 순간 팔·칼 일직선, 앞발 내딛어 타격 직전 착지, 아래는 MG Idle | 사용 |
| MG Judge | Magnific 생성(12-11, 양손으로 하늘 높이 들고 멈춤→내려베기→무릎) | 2.5 s | 스킬1 심판, 손으로 시간 구동 | 사용 |
| MG Whirl | Magnific 생성(12-11, 칼을 수평으로 내밀고 회전) | 1.0 s | 스킬2 회오리: 클립은 반 바퀴만 돌아서 팔 뻗은 자세를 잡고 몸 전체를 초당 2.2바퀴 돌림 | 예비(12-11 04시부터 회오리는 코드 포즈 `whirlPose`; 이 클립은 리그가 없을 때만) |
| (코드) 회오리 | `whirlPose` + `WH` (12-11 04시) | 기본 2.3 s | 스킬2: 왼쪽으로 감았다 풀며 첫 베기, 초당 2.2바퀴, 칼 수평·최대 거리, 가슴이 골반보다 앞섬, 발이 돌며 디딤, 끝에 몸이 서고 칼은 더 돎 | 사용 |
| MG Leap | Magnific 생성(12-11, 웅크림→도약→내려찍기→무릎) | 1.5 s | 스킬3 도약 내려찍기 | 사용 |
| MG Death | Magnific 생성(12-11, 비틀→무릎→뒤로 쓰러짐) | 4.0 s | 사망 | 사용. 12-11 22:5x: 무릎 꿇는 0.9–2.2 s에 몸이 25 cm 떠 있고 다리가 40°로 접혀 정강이 갑옷이 뭉개지던 것, 누운 뒤 무릎이 옆으로 꺾이던 것을 코드(`deathLegs()`)로 보정 — 무릎이 땅에 닿게 몸을 내리고(발·손·머리는 땅 위 유지) 무릎 최소 49°, 누우면 무릎을 155°까지 펴 줌(발이 땅을 뚫지 않는 만큼만) |
| Unsheathed Idle / Run, 1st–3rd Strike | Fikso Animated Warrior (CC BY 4.0) 리타깃 | | | 예비(쓰지 않음) |
| Overhead Slash, Whirlwind, Leap Slam, Execution, Death, Dash | Fikso 리타깃 | | — | 12-11부터 쓰지 않음(MG 클립으로 교체) |

절차 레이어(코드): 왼손 칼자루 고정(`poseGripL`, 양손 MG 클립 전부와 스킬 3개. 12-11: 75 cm 안이면 계속 잡고, 팔이 안 닿으면 칼을 오른손 중심으로 최대 0.45 rad 돌려 칼자루를 왼손에 붙임. 손목-칼자루 거리 최대 0.41 m → 0.09 m), 피격 스프링(`fl`), 회전 기울기(`leanT`), 착지 등. 옛 달리기 보폭 넓히기와 몸 전체 회전 구르기는 꺼짐.

## 적
| 적 | 출처 | 비고 |
|---|---|---|
| templar | 12-13: Magnific 생성 동작 6개 리타깃(`cfgTemMG.json`, chr3/temanim.glb) — 대기·걷기·내려베기·찌르기·쓰러짐 | 이전 Fikso 동작은 `?tmold` |
| knight / boss | Fikso 세트 리타깃(`cfgPal/Boss.json`) | 같은 생성 동작 파이프라인으로 교체 가능(다음 과제) |
| ghoul | 모델 자체 22클립 | |
| apostate | 절차 동작(떠다님) | |
| bellringer (종지기) | Magnific 생성(12-11): Meshy 자동 리그 + 문장으로 만든 동작 5개 — Idle(구부정하게 숨 고르기 4 s), Walk(절뚝이는 걸음 3 s, 제자리화, 0.63 m/s → 2.1배), Ring(종을 머리 위로 들어 세 번 흔듦 3.5 s, 울림 1.5/2.1/2.7 s), Attack(어깨 뒤로 감았다 대각으로 내려침 2.5 s, 타격 1.05 s), Death(무릎 꿇고 앞으로 엎어짐 3 s) | `tools/mergeclips.mjs`로 한 파일에 합침. 타격·울림 시각은 오른손 높이·속도를 재서 맞춤 |
| warden (묘지 파수병) | Magnific 생성(12-11): Meshy 자동 리그 + 문장으로 만든 동작 5개 — Idle(방패 세우고 숨 고르기 4 s), Walk(무겁게 걷기 3 s, 제자리화), Bash(방패로 앞을 밀쳐냄 2.5 s, 타격 0.9 s), Attack(식칼을 들어 내려침 2.5 s, 타격 1.2 s), Death(무릎 꿇고 쓰러짐 3 s, 이동 포함) | `tools/mergeclips.mjs`로 합침. 방패는 `tools/rigidpart.mjs`로 왼손 뼈에 단단히 묶고, 게임에서 `shieldHold()`가 왼손을 몸 기준 기본 자세 회전으로 고정해 방패가 늘 서 있음. 타격 시각은 손 높이·속도를 재서 맞춤 |
| eater (시체 포식자) | Magnific 생성(12-11): Meshy 자동 리그 + 문장으로 만든 동작 6개 — Idle(네 발로 웅크려 냄새 맡기 4 s), Crawl(네 발로 빠르게 기기 2 s, 제자리화, 0.34 m/s → 2.4배), Leap(웅크렸다 몸을 날림 2.5 s, 공중 0.62–1.5 s), Attack(일어서 오른손으로 할큄 2.5 s, 타격 1.3 s), Feed(웅크려 먹기 3 s — 거의 안 움직여 코드로 몸을 숙였다 들게 함), Death(앞으로 엎어짐 3 s, 이동 포함) | `tools/mergeclips.mjs`로 합침. 덮치기는 공중 구간 동안 코드가 몸을 옮기고 낮은 포물선을 더함. 타격 시각은 손 높이·속도를 재서 맞춤 |
| bloat (부푼 망자) | Magnific 생성(12-12): Meshy 자동 리그 + 문장으로 만든 동작 5개(모두 2.97 s) — Idle(무겁게 숨 쉬며 몸을 좌우로 흔듦), Walk(다리를 벌린 뒤뚱걸음, 제자리화), Attack(두 주먹을 머리 위로 들었다 0.8 s, 1.0 s에 배와 함께 내리찍음), Swell(배를 움켜쥐고 떨다가 팔을 벌리며 경련, 1.9–2.1 s), Death(뒤로 쓰러져 드러누움, 이동 포함) | `tools/mergeclips.mjs`로 합침. 부풂은 1.25배속으로 1.6 s에 맞춰 경련 순간에 터지게 하고, 몸 크기는 코드가 키움(가로 +30 %, 세로 +10 %). 타격 시각은 `tools/qa/gbloatclip.js`로 손 높이를 재서 맞춤 |
| flagellant (사슬 고행자) | Magnific 생성(12-12): Meshy 자동 리그 + 문장으로 만든 동작 6개(모두 2.97 s) — Idle(구부정하게 서서 거칠게 숨 쉬며 고개를 씰룩임), Walk(몸을 숙이고 다리를 끄는 절뚝걸음, 제자리화), Throw(팔을 크게 돌려 감았다 0.64 s에 앞으로 던지고 1.8 s에 두 손으로 잡아당김), Attack(팔을 머리 뒤로 들었다 0.72 s에 사선으로 내리침), Whip(제 등을 0.9·1.5·2.25 s에 세 번 채찍질하며 움찔), Death(무릎 꿇었다 앞으로 엎어짐, 이동 포함) | `tools/mergeclips.mjs`로 합침. 던지기는 0.85배속으로 감는 동작이 보이게 함. 날아가는 사슬과 끌어당기기는 코드가 그림(손 뼈에서 갈고리까지 쇠고리, 끌려오는 주인공은 MG Stagger). 타격 시각은 `tools/qa/gbloatclip.js`로 손 높이·앞뒤 위치를 재서 맞춤 |
| choir (합창하는 살덩이) | Magnific 생성(12-12): Meshy 자동 리그 + 문장으로 만든 동작 5개(모두 2.97 s) — Idle(가슴을 들썩이며 숨 쉬고 고개를 씰룩이며 상체를 천천히 흔듦), Walk(무겁게 쿵쿵 걷는 걸음, 제자리화), Attack(두 팔을 옆으로 크게 벌렸다 1.25 s에 앞으로 모아 할퀴듯 잡음), Scream(웅크려 숨을 들이켰다 1.15 s에 팔을 활짝 벌리고 가슴을 내밀어 2.2 s까지 떨며 비명, 그 뒤 앞으로 늘어짐), Death(비틀거리다 가슴을 움켜쥐고 무릎 꿇은 뒤 앞으로 쓰러짐, 이동 포함) | `tools/mergeclips.mjs`로 합침. 타격·비명 시각은 `tools/qa/gbloatclip.js choir Attack,Scream`으로 손 높이·앞뒤 위치를 재서 맞춤. 비명에 기절한 주인공은 MG Stagger를 0.8배속으로 재생 |
| digger (무덤 파는 자) | Magnific 생성(12-12): Meshy 자동 리그 + 문장으로 만든 동작 6개(모두 2.97 s) — Idle(삽에 기대 구부정하게 숨 쉬며 고개를 갸웃), Walk(삽을 끌며 다리를 저는 걸음, 제자리화), Attack(삽을 머리 위로 들어 0.7 s까지 젖혔다가 1.0 s에 내려찍음), Fling(0.6 s부터 허리를 숙여 흙을 푸고 1.55 s에 위·앞으로 퍼 던짐), Summon(두 손으로 삽을 0.8 s까지 높이 들었다 1.0 s에 땅에 꽂고 웅크림), Death(삽을 놓치고 무릎 꺾여 옆으로 쓰러짐, 이동 포함) | `tools/mergeclips.mjs`로 합침. 타격·던짐·꽂음 시각은 `tools/qa/gbloatclip.js digger Attack,Fling,Summon`으로 손 높이·앞뒤 위치를 재서 맞춤 |
| hanged (목매단 것) | Magnific 생성(12-12): Meshy 자동 리그 + 문장으로 만든 동작 5개(모두 2.97 s) — Hang(목이 꺾인 채 축 늘어져 천천히 흔들리고 돌며 다리를 두 번 약하게 버둥, 손가락을 쥐었다 폄; 매달린 동안과 땅에서 서 있을 때 모두 사용, 발버둥칠 땐 2.4배속), Walk(목이 어깨에 늘어진 채 한쪽 발을 끌며 비틀비틀, 제자리화), Attack(뒤로 움찔했다가 1.0 s에 두 손으로 목 높이를 움켜쥐고 흔든 뒤 팔을 내던지며 물러남), Land(클립 자체에 0.3 s 동안 4 m 낙하가 들어 있음 → 게임은 몸을 직접 떨어뜨리고 0.22 s 자세에서 기다렸다가 착지 순간부터 재생, 웅크려 두 손으로 바닥을 짚고 2.6 s까지 비틀대며 일어남), Death(목을 움켜쥐고 다리가 꺾여 비틀며 엎어짐, 이동 포함) | `tools/mergeclips.mjs`로 합침. 시각은 `tools/qa/gbloatclip.js hanged Attack,Land`로 손·엉덩이 높이를 재서 맞춤 |
| hero helmets (투구 모양) | 동작 없음(12-12): 바서닛·뿔 달린 면갑·텅 빈 왕관 모델을 기사 투구가 붙어 있던 머리 관절의 자식으로 붙임(바인드 공간에서 역바인드 행렬로 놓아 모든 동작에서 머리와 함께 움직임) | 기사 동작 그대로. 앞·옆·뒤와 게임 카메라에서 확인(`tools/qa/ghelm.js`, `ghelm2.js`) |
| hero mantles (흉갑 모양) | 동작 없음(12-12): 사슬 망토·해골 어깨받이·성전기사 어깨받이 모델을 가슴 관절(spine 3)의 자식으로 붙임(바인드 공간에서 역바인드 행렬로 놓아 상체와 함께 움직이고 팔은 그 아래에서 움직임) | 기사 동작 그대로. 앞·옆·뒤 근접과 게임 카메라(앞·옆·뒤로 돌림)에서 확인(`tools/qa/gmant.js`, `gmant2.js`) |
| hero bracers / greaves (장갑·장화 모양) | 동작 없음(12-12): 팔뚝 보호대(강철 손아귀·뼈 주먹)는 양쪽 팔뚝 관절(armR·armL), 정강이 보호대(무덤 장화·강철 각반)는 양쪽 정강이 관절(leg2R·leg2L)의 자식으로 붙임. 관절 공간에서 팔·다리 정점과 모델 정점의 긴 축을 맞춰 놓아(넓은 쪽이 팔꿈치·무릎) 모든 동작에서 팔·다리와 함께 움직임 | 기사 동작 그대로. 서기·걷기 자세에서 앞·옆·뒤 근접과 게임 카메라로 확인(`tools/qa/glimb.js`) |

## 리타깃 도구
- `game/tools/retarget.mjs`: Fikso 세트 → 다른 모델.
- `game/tools/retarget_mg.mjs`: SMPL-H(Magnific/Meshy) → 주인공. 세계공간 델타, 바닥 보정, 루프 닫기, 손가락은 대기 그립 유지, 양손일 때 칼 방향 = 왼손→오른손.

## 2026-12-12
- No animation changes (HUD layout, menu groups and the reload fix only).
- Tabs across the hero screens: no animation changes.
- 12-12 diagnosis: no clips changed. Animation findings (posed combo over idle, no walk blend, turn-in-place foot skate, enemies without hit clips) are in DARK_FANTASY_AAA_DIAGNOSIS.md §4 and §11.
- 12-12 P1: no clip changes; combo chain now loops 1-2-3-1 while the button is pressed or held.
- 12-12 P2: no clip changes; strike damage now follows the posed blade frame by frame (swingSweep), the slam's ground shock lands 0.04 s after the blade.
- 12-12 P3: no clip changes; enemy deaths now get their thrown-back fall and ground thud again (e.dd / e.thud, dead since 12-10).
- 12-12 phone memory pass: no animation changes.
- 12-12 W1: no clip changes. New procedural layer on the hero: fingers close round the weapon handle every frame (wrapHands; joints bend about the knuckle line until they touch the handle), left wrist placed by a per-weapon mirrored grip (gripL) in posed strikes, the thrust and the clip grip pin.
- 12-12 phone reloads pass 2: no animation changes.
- 12-12 W1 rest (feet): no clip changes. Hero toes now follow the posed foot (toeRel / toesFollow; they are skinned to root-hung IK handles). New ground contact for every character (groundFix): sampled soles keep the body out of the floor (raise up to 12 cm, eased down), the hero's toes tip up about the ankle when still under.
- 12-12 W2: no clip changes. New procedural layer poseStance (STANCE data per weapon): mace shoulder rest, scythe slanted high port, eased over 0.25 s on MG Idle / MG Stop; greatsword keeps the clip guard.
- 12-12 W3: no clip changes. Turn rate into a wind-up per weapon (WPHYS.turn: gs 22, mace 11, scythe 30); hit stop on the hero's weapon and in the victims scaled per weapon.
- 12-12 W4: no clip changes. A scythe-dragged enemy is moved by a timed drag (Actor.rp, 0.22 s) and staggers instead of playing the knock-down fall.
- 12-12 W5: no clip changes. Contextual heavy strikes reuse the posed strike with a deeper drop (execute +0.24 m, punish +0.1, riposte +0.06) and the heavy timing of hit stop and trail.
- 12-12 W6: no clip changes. Weapon swap: the new weapon's holder scales from 0.25 to 1 over 0.35 s (ease-out back, peak 1.07) and the weapon stance blend restarts from 0, so the hero brings the new weapon up into its stance over about 0.25 s.
- 12-12 UI style proposals: no clip changes (concept images only; the report page has no animation beyond its lightbox).
- 12-12 07:20 6-hour report: no clip changes.

- 12-12 11:26 Judgement crowd fix and strike timing check: no clip changes (strike 2 measured: the blow lands on the frame its blade tip passes closest).
- 12-12 12:05 start long-frame fix: no clip changes (the loading cover's 0.8 s fade is unchanged; it now waits for the post-load garbage collection when play starts at once).
- 12-12 12:41 AO / shadow cost: no clip changes.
- 12-12 12:55 King's Blessing save: no clip changes.
- 12-12 13:20 discard confirm: no clip changes.
- 12-12 13:20 6-hour report: no clip changes.
- 12-12 13:56 interface size / toast layer: no clip changes.
- 12-12 14:21 wave damage: no clip changes.
- 12-12 14:51 bag fit: no clip changes.
- 12-12 15:55: no clip changes. The chest mantles are now skinned to the knight's skeleton (they follow spine, collarbones, upper arms in every clip); the scythe's blade leads the posed cuts.
- 12-12 16:25 title gallery: no clip changes. The gallery plays the clips already in the game (the hero's moves through the game's own attack / dash / skill code; each monster's clips by their names, including ones the game does not use in a fight such as the ghoul's crawl and eating clips).
- 12-12 18:20 armour swap: no clip changes (the hidden parts of the knight's own armour are left out of the drawn triangles only; the skeleton and every clip are as they were).
- 12-12 18:35 helmet size: no clip changes (the helmet mesh's bind-pose points are scaled; its weights and the skeleton are as they were).
- 12-12 18:50 mail torso: no clip changes (the new torso is skinned to the knight's existing skeleton and follows every clip; the plate cuirass is hidden, not removed).
- 12-12 18:50 front-view sheet: no clip changes (gallery idle).
- 12-12 18:55 old item names: no clip changes.
- 12-12 19:10 helmet refit: no clip changes.
- 12-12 19:40 crown lift: no clip changes.
- 12-12 18:25 bone mantle back: no clip changes.
- 12-12 20:50 back of the head: every hero clip's head-joint position track is scaled 1.5x at load (neck 50 % longer, `?neck=`); no clip files changed.
- 12-12 21:50 legs: monsters only, after each clip and the existing fixes, every frame: knee swung about the hip-ankle line to within 20 deg of the facing, an airborne knee folds at most 75 deg (40 behind the hip, `?kneeback=`), foot turned to within 50 deg of the facing (`legFix`, `?nolegfix` turns it off); not on the ghoul and the corpse eater (they crawl). No clip files changed. Audit `tools/qa/gpose.js`: before 42 of 88 monster clips flagged, after side / reverse knee and foot back 0.
- 12-12 21:50 head during swings: hero only, the head joint is turned back when it is more than 30 deg off its standing direction (`?headyaw=`); scythe strike 3 92 -> 37 deg. No clip files changed.
- 12-12 22:15 UI A+E: no clip changes.
- 12-12 22:30 wide bag: no clip changes.
- 12-12 22:45 settings tabs and rarity frames: no clip changes.
- 12-12 23:25 knock-back / fireballs / rotating bosses: no clip changes (the new bosses use their monsters' clips, scaled).
- 12-12 23:50 gallery 피격: no clip changes; the procedural strike pose (swK) is now reset when the gallery returns the hero to the stage.
- 12-13 00:27 templar (user DMs 23:12-23:13: walk read as a backward knee, attack / move / fall looked bad): Idle, Walk, Attack1, Attack2 and Death replaced by Magnific text-to-motion clips retargeted onto the templar's own rig (chr3/temanim.glb, cfgTemMG.json). Walk: upright forward march, 1.24 m/s at 1x, played at 1.8x for 2.25 m/s, knee forward in every in-play frame (smallest 8 cm). Attack1: overhead diagonal cut, clip 0.25-1.6 s, turned 0.7 rad, impact 0.8 s at 1.4x. Attack2: lunge thrust, clip 0.6-1.6 s, turned 0.6 rad, impact 0.5 s at 1.1x. Death: knees 0.8-1.4 s, face down 2.0-2.3 s; knock-down falls 0.8-2.3 and rises 2.3-0.8. New code layer bladeAim(): around each strike's impact the sword turns about the fist onto the forearm's line (the new wrists pointed the thrust's blade backwards). The unused crouched Run is dropped. `?tmold` = old set.
- 12-13 06:15 greatsword posed strikes (K8): no clip changes. swBegin carries the last strike's hip turn, waist twist, lean and sink into the next wind-up (they restarted at 0: the body popped up 14 cm at a chained strike), poseSwing's clip-to-posed sword blend keeps the side it started on (a shortest-way slerp flipped when the two were half a turn apart: blade tip 167 m/s on the way back to the guard), Whirl sink eased over the unwinding. `?swpop` = old. 06:30: mace / scythe guard stance now gives way to a posed strike by its weight (it switched off and on in one frame), the arm-reach solve eases between its two branches; mace 2 and scythe 7 pops left (K8). 06:47: none left — the wind-up turns the blade's whole frame by rotation (straight-line mixing flipped near-opposite directions), the swing and stance layers hand the joints back below a weight of 0.25, the arm-branch easing widened to 0.12. All three weapons x 8 runs: no pops. 07:00 (K4): the left-hand hilt grip (poseGripL) and the pose layers take hold and let go over a sixth of a second and share their weight; after a hit the left hand returns at 9 m/s instead of 18 in 3 frames.
- 12-13 00:45 gallery: the posed strike's weight (swK) fades at 7/s in the gallery's own loop (the 23:50 instant reset made the weapon jump, user 00:00). No clip changes.
- 12-13 00:58 digger: no clip changes; the spade now rides the right hand rigidly (was skinned to the right leg and toes).
- 12-13 01:35 knock-back: no clip changes; only how far a hit body slides (code).
- 12-13 02:00 enemy attacks (all melee kinds): no new clips. In code: upper-body pose push AMP (ghoul 1.15, templar 1.25, knight 1.6, bellringer 1.35, warden 1.3, eater 1.6, bloat 1.15, flagellant 1.2, choir 1.5, digger 1.15, hanged 1.7), wind-up warp AW retuned for knight/eater/choir/hanged, 0.075/0.11 s hit-stop on a landed blow, digger Attack returns to Idle 0.6 s after the impact (rec), ghoul knock-down turned to fall with the shove. `?atkold` = before.
- 12-13 02:10 HUD info trimmed: no animation changes.
- 12-13 02:40 bone mantle: rigid pieces; each skull pauldron turns with the upper arm by 70 % of the arm's turn from the bind pose (MANT.follow, per frame). No clip changes.
- 12-13 02:42 dual-sword plan only (planned: 7 hero clips, dual idle / run and a five-strike combo, spec first): no changes yet.
- 12-13 02:56 UI panel textures: no animation changes.
- 12-13 03:13 trap fix (collision): no animation changes.
- 12-13 03:55 enemy weapons, no clip changes: knight's sword held where the idle clip's first frame has it in every clip (GRIP_AUTO; it slid 11-31 cm and left the hand in strike 1); templar's new arming sword on the old blade's line (bladeAim unchanged); gravedigger's spade no longer has faces joined to the foot (no stretching spikes).
- 12-13 04:20 hanged thing Attack: new clip (arms raised high, then a whole-body lunge down and forward, both hands grabbing at chest height, a crouched recovery). Hit 1.00 → 1.06 s. Striker peak 12.6 m/s at the hit, last 0.15 s 0.86 m. `_qa/mg16/hanged_orig.glb` = the old file.
- 12-13 04:51 templar: no clip change; the sword is fitted to the fist (grip in the fist hole in every clip), bladeAim uses the new blade line.
- 12-13 05:18: 뼈 갑옷 등판·목깃이 정적 고정 → 흉갑 관절 가중치 스킨(움직임을 따라 휨). 해골 어깨는 그대로 위팔을 따라 돎.
- 12-13 05:31: 보스 Attack1·Attack2·Leap — 칼 관절을 손에 고정(기사와 같은 GRIP_AUTO). 동작 파일은 그대로.
- 12-13 05:51: 대검 3타·Whirl 현재 동작 측정(gswingspec.js) — 휘두름 0.10–0.13 s, 칼끝 69–81 m/s, 타격 뒤 0.35 s 정지, 1타 끝·2타 시작 손 튐. 목표는 DARK_FANTASY_GREATSWORD_SPEC.md.
- 12-13 07:32 enemies (K9): the wind-up glint flag `e.gl` shared its name with the ground lift `gl`, lifting bodies 1 m at the glint (corpse eater measured). Renamed `glint`. No clip changes.
- 12-13 08:25 enemies (K9): generic melee attacks now warp POSE TRAVEL (per-clip table of hand/hip travel, `poseTrack`) instead of clip time, keeping the 12-12 hold poses; `hc` per attack = clip time shown at the hit-stop (knight 0.64/1.06/0.57); recovery eases out (smoothstep); lean target carried through the cut; atkAmp extra turn rate-limited to 9 rad/s. `?epopold` restores the old warp/amp.
- 12-13 08:44 enemies (K9): attack starts use an eased cross-fade (`play(n, loop, fade, speed, ease)`, smoothstep weights in `xfTick`, 0.16 s); float kinds ease up over 0.4 s after the spawn (`flK`); hanged: shudder blends in over 0.18 s, the fall keeps its tilt in `hRx/hRz` and settles, the held Land clip resumes at 0.35→1.0 speed. All behind `?epopold`.
- 12-13 09:01 ghoul attack_1: `hc` 0.375 (the clip's cut ends at 0.375 s, the hit time 0.42 s stays).
- 12-13 09:08: hc added — ghoul attack_2 0.42, knight Attack2 1.04 (was 1.06), bloat Attack 0.94, choir Attack 1.2 (from `gatkclip.js`, cut end where the striking hand falls under half its peak).
- 12-13 09:55: Actor.play eased blend now carries every visible clip's current weight when interrupted, a looping clip fading out resumes in place; chase walk and close idle use it; enemy groundFix eases to its every-third-frame measurement each frame (`?epopold` = old).
- 12-13 10:10: knight Attack3 end 1.0 -> 0.93 (clip's last 0.07 s snaps the blade up); attack push (AMP) fades out over each recovery (`ampF`, smoothstep hit -> end; `?epopold` = old).
- 12-13 10:38: attack push (AMP) tapers to 0 between 1.2 rad and pi of a bone's turn from the attack start; the 3.0 rad cap is gone (`?epopold` = old).
- 12-13 10:56: hanged Hang loops back and forth (`ping: 'Hang'`, LoopPingPong; its last frame is far from its first). `?epopold` = old.
- 12-13 12:04: hero strike/stance blend (`swLo`): after easing the joints, each arm is IK'd to its eased palm (palm is a separate IK chain from the clavicle; the forearm drifted up to 33 cm from it). `?swpop` = old.
- 12-13 12:06: no animation change (K10 photo check only).
- 12-13 12:18: no animation change (report only).
- 12-13 12:38: hero, every frame before the code poses: an arm whose forearm end is more than 3 mm off its palm is IK'd to it (`armsToPalms`; clip cross-fades blend the palm IK chain and the FK arm apart). `?swpop` = old.
- 12-13 12:43: no animation change (Whirl wrist check only; Whirl runs as code poses over the idle clip, state s2).
- 12-13 12:49: enemy hands checked: every kind's hand is a child of its forearm (no separate IK chain), so the K10 wrist tear cannot happen on enemies. No change.
- 12-13 13:00: slash trail check: ribbon head vs drawn weapon tip, attack 1 — gs 0, mace 0.4, scythe 100.5 cm (follows the shaft top; K12). No change yet.
- 12-13 13:10: `?trailk=1|2` scythe trail candidates (1: blade 40 %→tip, 2: heel→tip), drawing only; default unchanged.
- 12-13 13:25: trail tip latch = the blade end farther from the right palm (was: from ground + 1.3 m, wrong in Leap). `?trailold` = old.
- 12-13 13:29: no animation change (boss cutscene check).
- 12-13 13:47: weapon swap — stance shown (`stL`) fades out before the new weapon's stance fades in (0.25 s + 0.25 s); left-hand hold offset `WPN.glD` slides to the new weapon's spot over 0.3 s. `?swappop` = old.
- 12-13 13:55: no animation change (camera occlusion check).
- 12-13 13:59: no animation change (report refresh).
- 12-13 14:12: a strike keeps the attack spec it began with (`Pl.atkA`, read by `curAtk` while st is atk); a weapon swap mid-strike no longer switches the swing. `?swappop` = old.
- 12-13 14:19: no animation change (swap during skills checked).
- 12-13 14:49: no animation change (close camera check).
- 12-13 15:09: no animation change (mace grip core).
- 12-13 15:27: no animation change (bone back plate height).
- 12-21 10:55: no clip changed. Gallery now plays enemy attacks (T.atks), boss Leap and Whirl through the game's updateEnemy (time warp, lean, lunge, hit-stop, AMP) and the hero's run through updatePlayer (clip speed 1.35 as in play; was 1.00). Other enemy clips in the gallery are still the bare clip (marked '클립').
- 12-21 11:01: no animation change (armour survey).
- 12-21 11:48: no clip changed. Boss Whirl (clip Whirl, first 2.6 s) gets a code overlay during the spin (clip time 0.78-2.4 s, eased): arm_stretchr / forearm_stretchr aimed out from the trunk through the shoulder 22 deg below level, handr and Greatsword_joint turned together about the hand so the blade runs outward 40 deg below level, sword moved 0.86 m along its own line so the fist is on the handle (the clips hold it by the base of the blade, 1.2 m from the pommel). Off: ?whirlarm=0. Measure: gbosswhirl.js (R36).
- 12-21 11:58: no animation change (armour research, concept images and one model; nothing in the game changed).
- 12-21 12:07: no animation change. Full audit directive received; clip inventory per monster is in DARK_FANTASY_AUDIT.md section B (from gauditinv.js).
- 12-21 17:10: no clip change. Ossuary set pauldrons (`?boneset` only) follow the upper arm fully up to 55° of turn, 35 % beyond.
- 12-21 20:42: no animation change (collar visibility per helmet).
- 12-22 02:05: no clip changed. Hero greatsword combo redo behind `?swing2` (off by default; user DM 00:45 "플레이어 모션도 새로 짜본다고"): longer wind-up and a heavier follow-through. Hit time 0.30→0.36 / 0.28→0.38 / 0.46→0.56 s, peak tip speed 81→44 / 79→41 / 69→43 m/s, stop 0.15→0.23 / 0.13→0.27 / 0.10→0.28 s, forward travel 0.86→0.44 / 0.75→0.45 / 1.24→0.80 m (gswingspec, `_qa/swing2/new2/spec.json`). Carry uses an ease-out of power `pC` (from the wind-up arc), then a 0.5 s settle. Whirl ending under `?swing2`: the hand-back is 0.44 s instead of 0.3 s and the blade is lifted 45° (`?whup=`), because the old return swept the tip through the floor (tip -0.28 m, 38 m/s; still present without `?swing2`, see KNOWN_ISSUES). Photo strips: `DARK_FANTASY_REPORTS/2026-12-22/img/swing2_compare.jpg`, `whirl_end.jpg`.
- 12-22 13:58: hero greatsword guard candidates behind `?stance=a|b|c` (off by default; user DM 13:20). Idle guard via `STANCE.gs` + `poseStance` (clavicles levelled to 2°): a low guard point-down in front, b blade up over the right shoulder, c low right side trailing behind. Combo planes only (`sw.a/b/aw/af`); hit/end/chain/tB/tC unchanged. Legs still the `MG Idle` crouch. Sheets `_qa/motion/sheets/`, report `img/stance_*.jpg`.
- 12-22 17:32: `?stance=d` (off by default; user DM 15:52, armour not distorted + dynamic): hips carry the turn (yaw -52..+43°), chest adds ≤15° over spine_1, chest held over the hips at its bind place, clavicles level, wider feet, slow breathing; counter-wound hips in the wind-up, lean from the hips into contact. Hit/end/chain/move times and blade path unchanged. Use with `&rigidshell`. Sheets `_qa/motion/d/sheets/`.

- 12-22 19:30 (K23, user DM 17:49/17:51): hero arm solve `_wrist` on by default (`?wrist=0` old): elbow as a hinge, forearm turn ≤ 90°, right fist turns round the hilt, elbow swing chosen among 24 and eased frame to frame. Right wrist 177° → mostly ≤ 90°; left wrist in strikes 105-154° (the left fist turns only as far as a guard stance is held: in strikes it made the hand hop); elbow/arm points inside the trunk penalised. `?stance=d` hilt (0.30,-0.36,0.50): left arm seen 71 % front.
- 12-22 20:50 (K23 left hand): fist tilts on the hilt (-15..+40 deg, WRIST_K[10..12]), fist turn kept as a direction in the sword frame and eased the short way, reach limit backs off from last frame, left fist turns in strikes by default (WRIST_K[7]=5). Left wrist in strikes 29-86 deg (was 76-155), right 31-97 (was 68-136). Checks R48 glhop.js, R49 ghiltbend.js, close-ups ghandsclose.js.
- 12-22 21:54 warden (+ gwarden mid-boss): no clip changes. Attack: in code `wardenAim` turns the chest 40° right over the wind-up (Spine02/01/Spine, head kept on the target) and the right arm 55° about the shoulder through the cut, easing out after; damage-frame clip time hc 1.2 -> 1.28 (damage time unchanged). The cleaver now lands in front (-17°, 0.08 m from the hero) instead of beside the shield (-103°). `?wardenaim=0` restores.
- 12-22 22:35 digger: no clip changes (a new Magnific text-to-motion two-handed chop was generated and rejected: still one-handed, landing at his left). Attack: in code `digChop` keys the spade line from the shoulders (7 keys, Catmull-Rom), the right hand takes the handle end and turns the spade onto it, the left hand takes the shaft 20% along, the chest turns 20 deg right; legs and hips are the clip. Both hands stay on the shaft from the wind-up to the blow (left palm 1.8 cm max). `?digchop=0` restores.

- 12-22 23:0x flagellant Attack: 코드 덧칠 `flagAim`(가슴 오른쪽 45°/중간보스 60°, hu 0.55–1.0, 1.15 뒤 풀림) + `scourge`(ScourgeA/B 두 마디 사슬, 중력·감쇠, 모든 클립에서 돎). 클립 자체는 그대로.

- 12-22 23:2x 주인공 `_wrist`: 도달 밖 3 cm 이하는 주먹이 손잡이를 따라 미끄러짐(`REACH2`), 클립 변경 없음.

- 12-22 23:3x warden Attack hc 1.28 → 1.24(`?whc=`).

- 12-22 23:5x boss Whirl 재생 속도 스위치 `?whirlsp=`(기본 1.0).
- 12-23 시체 포식자 Attack: 코드 덧칠 `lungeBlow`(움츠림→달려들어 물기, `?eaterlunge=0`, 조절 `?elw= ?eld= ?elb= ?ela=`). 합창 살덩이·성가대 Attack: 웅크림→고개 젖힘+비명 껍질(`?choirblast=0`).
- 12-23 기사(처형인 포함) 공격 페이스: AW.knight W[0] 0.64, Attack1·3 rec 0.04 (`?knwind=0`, 조절 `?kww=0.64,0.04`).
- 12-23 적 공격 시간 굽힘: `windW` 꼭대기 정지 0.08 s(`?wind=0`, `?windh=`).
- 12-23 배교자·피의 수도원장: 코드 동작 `castArm`(오른팔 모으기→던지기, `?castarm=0`, `?castw=0.45,0.14`).
- 12-23 구울·구울왕: 공격 사이 roar(TAUNT, `?taunt=0`).
- 12-23 주인공 쌍검 `ATK_DUAL` 코드 동작 5타: DU_CUT(오른손) → 거울(왼손) → DU_BACK(오른손 역) → 거울(왼손 역) → DU_X 회전 교차베기(spin -2π, 뛰기 0.12 `?dualhop=`, 두 칼 sw/sw2). 대기 STANCE.dual(두 칼 앞아래 바깥, 달릴 때도). 피해 [62,84]×2, [68,92]×2, [118,158].
- 12-23 쌍검 스킬(심판·회오리베기·도약): 동작은 대검 스킬 그대로, 왼칼 궤적이 오른칼을 따라감(`dualSkTrail`, `?dualsktr=0`).
- 12-23 적 걷기 동작 고리: 종지기 0~2.522 s, 목매단 것 0~1.953, 채찍질꾼 0~1.904, 성가대 0~1.162로 자름(처음 자세와 가장 닮은 곳), 파수병·무덤 파는 자·부푼 것·먹는 자는 전체 길이. 모두 끝 30 %를 처음 자세로 섞음(seamClip, `?seamold`).
- 12-23 07:0x 쌍검 칼날 1.4배(DUAL_BLADE, 궤적 끝점 같이), 1~4타 r 2.95, 5타 r 3.15(`?dualblade=1` 예전).
- 12-23 07:1x 쌍검 1~4타 옆 밀림 부호 = 칼 방향(DU_PS, `?dualpushold`).

- 12-23 07:3x D-017: 성기사·처형인 내려찍기 타격 멈춤 뒤 왼손 한 프레임 튐(13~18 m/s) 고침 — 왼손 따라가기 속도 제한을 화면 시간으로(`?hlrtold` = 예전). 16종 튐 0.

- 12-23 08:0x D-018: 성기사·처형인 3타, 성전기사 2타 준비 자세에서 칼이 자기 가슴·투구를 뚫던 것 고침 — 칼이 몸 캡슐에 들어가면 손목을 돌려 2 cm 밖으로(`?bclrold` = 예전). 새 도구 gselfclip.js(R61).

- 12-23 09:52 쌍검 팔 뻗기(DM 09:12): 베는 팔이 어깨에서 쭉 뻗음(팔꿈치 타격 순간 106~140°, 예전 32~75°), 몸통 비틀기·내딛기 키움, 쉬는 손 칼은 뒤로 수평. 스위치 ?dualarmold(전체 예전) ?dualhold=0(쉬는 손만 예전). 검사 R62. 보고서 2026-12-23 11절.
- 12-23 10:08 쌍검 추가: 공격 끝·타 사이 손 튐 수정(양손 0회, R63), 회오리에서 왼칼도 같이 돎. 팔꿈치 타격 순간 107~140°(목표 160° 미달).
- 12-23 10:25 C-8 주인공 소켓: 스킬 1·3 직전 오른손이 손잡이에서 떨어지던 1~2프레임 고침(D-019, `?skgripold`), 새 검사 R64. 다음 C-8 적 소켓·이벤트 동기.
- 12-23 13:3x 주인공 쌍검 기본 공격 교체 `DU_FLOW`(코드 동작, `flowPose`): 1타 오른손 대각(타격 0.20 s) → 2타 두 칼 왼→오(0.215) → 3타 두 칼 오→왼 올려베기(0.205) → 4타 한 바퀴 회전(0.30) → 5타 뛰어올라 X자(0.43). 한 바퀴 약 2.1 s. 대기 자세 `DU_GUARD`, 달리기 `DU_RUN`. 예전 `ATK_DUAL`은 `?dualflowold`.
- 12-23 13:3x 네 무기 공통 마지막 단계: `seatFists`(쥔 손을 손잡이에) → `settleHand`(튐 없이 잇기) → `wrapHands`(손가락). 보스 `wrapFoe`.

## 12-23 코드로 짠 자세 표 (클립 아님, `game/src/tpl.html`)
| 표 | 쓰는 곳 | 예전 모습 |
|---|---|---|
| `DU_FL`, `DU_SK` | 쌍검 5연타, 쌍검 스킬 1~3 | `?dualflowold` |
| `TW_FL` | 대검·철퇴·낫 1~3타 | `?twoold` |
| `TW_SK` | 대검·철퇴·낫 스킬 1~3 (3타에서 만듦, 회오리는 따로) | `?twoold` |
| `HURT_FL` | 크게 맞기·기절·깔림(무기를 쥔 채), 네 무기 | `?hurtold` |
| `DEATH_K` | 'MG Death' 클립의 속도표 | 없음(되돌리는 스위치 없음) |
- 12-23 (K33) 구울: 모델에 있던 `attack_3`(두 손 할퀴기), `jump`(덮치기)를 새로 씀. 걷기 클립을 거꾸로 재생해 뒷걸음으로 씀(전 종). 새 에셋 없음.

- 12-25 보스 고유 공격: 새 동작 파일 없음. 기존 동작을 `keys`(시간 배분)로 다시 나눠 씀.

- 12-25 주인공 죽기·일어나기: 직접 짠 자세 데이터(`game/src/fall.js`), 네 무기. MG Death 클립은 `?dieold`에서만 씀.

- (12-25 02:30) 대검·철퇴 1~3타, 쌍검 1~5타, 스킬 1·3: `game/src/strikes.js`에 직접 쓴 자세(외부 동작 자료 없음). 예전 `?strikeold`.

- (12-25 03:29) 대검·철퇴: 예전 몸동작 + 새 마무리. 낫 1~3타 팔 동작 새로 씀. 발 디딤은 `natLegs`가 네 무기 공통으로 고침. 외부 동작 자료 없음.

- (12-25 03:57) 구르기: 기존 MG Roll 위에 `rollTuck`(몸 말기, 무기 쥐기, 발 딛기). 외부 자료 없음.

- (12-25 04:26) 도약: 정점 1.3배 높게, 0.04초 더 머문 뒤 더 빨리 떨어짐. 타격 시각은 그대로.

- (12-25 05:13) 심판·도약: 직접 짠 자세표(`smash.js`, 외부 동작 데이터 없음). 타격 0.46초, 0.64초.

- (12-25 05:57) 밀랍의 성자(`waxsaint.glb`): Magnific 글→동작 6개(대기, 공격 등) + 직접 계산한 걷기(`_qa/wax/walkbake.mjs`, 1.7초 주기, 지팡이를 왼발과 같이 짚음). 외부 동작 데이터 없음.

- (12-25 07:56) 회전 베기·도약: 발 높이만 고침. 외부 동작 데이터 없음.

- (12-25 11:33) 새장의 과부(`crowwidow.glb`): Magnific 글→동작 6개(대기, 할퀴기, 내려찍기, 부르기, 흩어지기, 쓰러짐) + 직접 계산한 걷기(`_qa/crow/walkbake.mjs`). 까마귀 날갯짓은 셰이더 계산. 외부 동작 데이터 없음.

- (12-25 12:37) 대검·철퇴 3타, 심판, 도약: 내려친 끝에서 칼끝이 바닥에 박히도록 팔을 계산으로 맞춤(`smash.js` gndTurn). 외부 동작 데이터 없음.

- (12-26 02:59) 성기사 넘어짐: `Death` 클립을 2.3초에서 끊지 않고 2.85초(정강이가 바닥에 닿는 때)까지 쓴다. 구울 넘어짐 `death_1`은 가슴을 축으로 돌며 쓰러진다. 새 클립 없음.

- (12-26 03:57) 보스 고유 공격의 시간표(`BXM` keys)는 같은 때 같은 자세를 지나되 속도가 이어진다(`BXKEY`). 새 클립 없음.

- (12-26 18:59) 보스 등장 동작(`entry.js`): 기사 Attack2, 문지기 Attack, 성가대 Scream, 과부 Call, 성자 Fling, 심판관 Ring, 주교 Whip, 어미 Swell. 모두 있던 동작을 시간만 다시 나눠 씀.

- (12-26 21:22) 사슬 철퇴: 공격 셋, 스킬 셋 모두 직접 쓴 자세 데이터(`game/src/flail.js` `FL_FL`, `FL_SK`)와 사슬 계산. 외부 동작 자료 없음. `?noflail`.

- (12-26 22:02) 돌아오는 도끼: 공격 셋은 직접 쓴 자세 데이터(`game/src/axe.js` `AX_FL`)와 비행 계산. 스킬 몸동작은 대검 것(`TW_SK.gs`)을 같이 쓰고, 회오리 끝의 도끼 비행만 새로 계산(`axOrbit`). 외부 동작 자료 없음. `?noaxe`.

- (12-27 01:07) 긴 창: 공격 셋은 직접 쓴 자세 데이터(`game/src/spear.js` `SP_FL`)와 돌진 계산(`spearTick`). 도약의 팔과 창은 새로 씀(`SP_LEAP`, `?spleapold`), 심판·회오리 몸동작은 대검 것(`TW_SK.gs`). 외부 동작 자료 없음. `?nospear`.

- (12-27 02:10) 도끼 심판 `AX_J`, 도끼 도약 `AX_L`(`game/src/axe.js`), 창 심판 `SP_JUDGE`·`SP_JB`(`game/src/spear.js`): 직접 쓴 자세 데이터, 외부 동작 자료 없음. 시각과 발 디딤은 대검 스킬 것. `?axskold`, `?spjudgeold`.

- (12-27 05:19) 도끼·창 회오리(`game/src/whirl.js`), 사슬 철퇴 심판·도약(`game/src/flail.js` `FL_J`, `FL_L`): 직접 쓴 자세 데이터. 외부 동작 자료 없음.

- 12-27 활: 공격 3(쏘기, 빨리 쏘기, 끝까지 당겨 꿰뚫기), 스킬 3(꿰뚫는 화살, 화살비, 물러나 쏘기). 석궁: 공격 3(쏘기, 쏘기, 세 발), 스킬 3(폭렬 볼트, 연발 사격, 반동 폭발). 모두 `bow.js` 안에서 코드로 만든 자세(외부 동작 데이터 없음).

- 12-27 17:01 꿰뚫는 화살(활 Q) 새 자세: 깊은 디딤, 젖힌 등, 놓은 뒤 0.3초 반동. 쌍검 달리기 `DU_RUN`: 칼이 팔 흔들림을 따라가고 손목 돌기는 4도 안. 직접 만든 자세, 받은 동작 자료 없음.

- 12-27 20:59 활 s3·석궁 s3: 코드로 만든 자세(`RG_SK`, RCN)에 몸 전체 기울기·공중 발 자리·미끄러짐을 더함. 외부 동작 데이터 없음.

- 12-27 23:11 활: 대기·달리기 자세를 바꿈(오른손에 화살, 몸을 더 폄), 놓은 뒤 손이 이어짐. 석궁: 대기·달리기에서 배 앞에 낮게 듦. 모두 코드 자세(`bow.js`), 외부 동작 없음. 예전 것은 `?bowold`.

- 12-28 02:28 도끼 1~3타, 창 1~3타와 대기·달리기 자세를 새로 만듦. 모두 코드 자세(`heft.js` `spear.js`), 외부 동작 없음. 예전 것은 `?heftold`.

- (12-28 07:42) 활 s1·s2: 활 손을 가슴 앞쪽으로(L 방위각 92→81, 80→53), 시위 손은 턱 밑. 옛 자세는 `?volleyold`.

- (12-28 K150) 타이틀 무릎 자세 = 쓰러지는 동작(`fall.js`)의 1.46초 자세 + 숨. 망자 = templar `Walk`의 0.4~0.7초에 멈춘 자세(서 있기) 또는 0.4배속(행진).

- (12-28 K151) 타이틀 무릎 자세를 전용 자세로 교체(`vigBegin`), 시작 때 0.6초에 걸쳐 일어나는 동작으로 이어짐.

- (12-28 K154) 십자군: Idle 3.00초, Walk 1.93초(걸음 속도 0.875 m/s), Attack1 내려치기, Attack2 비스듬히 베기(1에서 몸통을 기울여 만듦), Attack3 찌르기, Death 2.9초. 글→동작(Magnific) 뒤 `_qa/k154/bake.mjs`로 고침. Mixamo 자료 없음.

- (12-28 K155) 십자군 Death: 몸이 매 프레임 바닥에 닿게 다시 구움. 촬영용 KneelA~D(게임에는 안 들어감).

- (12-28 K157) 적 12종(boss, bellringer, bloat, choir, crowwidow, digger, eater, flagellant, hanged, knight, warden, waxsaint)의 동작을 우리 계산으로 고쳐 구움(밖에서 받은 데이터 없음). 보스는 Walk만. 걷기의 땅 속도는 `WALKV`(tpl.html).

- (12-30 K207) 십자군 Walk: 몸을 돌릴 때 이동 거리까지 돌던 것을 고치고 발 돌림·높이를 앞뒤 3장으로 부드럽게(`_qa/k207/bake.mjs`). 다른 클립은 그대로.

- (12-30 K209) 타이틀 무릎 자세를 무기 여덟 종류별로 다시 짬(`film.js` `VIG_P`, `vigA`), 일어나는 동작은 전용 트랙 1.42초 + 무기 뽑기 + 0.24초 대기 자세로 잇기(`vigCarry`). 직접 만든 자세 값, 외부 동작 자료 없음.

## 파묻힌 신 (K216, 12-30)
- 클립 없음. 손 위치에서 팔을 푸는 계산과 용수철로 모든 동작을 만든다(`game/src/giant.js` GMV): 대기, 등장, 내리치기(한 손·두 손), 쓸기, 비석 던지기, 비명, 땅 뒤집기, 땅속 이동, 쓰러짐, 죽음.

- 12-31 00:39 구울 군주(K218): 새 동작 없음. 구울의 `eating`, `state_to_crawl`, `crawl_to_state`, `roar`, `hit_1`, `jump`를 '먹기'에 처음으로 씀.

- 12-31 01:17 땅속의 걸신(K219): eater의 Idle, Crawl, Leap, Attack, Feed, Death를 새 몸의 팔다리 길이에 맞게 다시 계산해 `geater.glb`에 넣음(손은 땅 위, 얼굴 들기; Feed·Death는 얼굴 그대로).

- 12-31 01:46 교수대의 주인(K220): hanged의 Hang, Walk, Attack, Land, Death를 새 몸의 팔다리 길이에 맞게 다시 계산해 `ghang.glb`에 넣음.

- 12-31 02:21 피의 수도원장(K221): 새 동작 1개(떠 있는 축복 자세, 0.7초 반복을 0.1배로 재생, 우리 스크립트로 직접 씀). 이름은 옛 것(`RunFast`)과 같아 코드가 그대로 집어 쓴다.

- 12-31 02:57 피의 고행 주교(K222): 채찍 고행자의 동작 6개를 새 몸에 맞추고 허리(서기 20도, 걷기 18도, 치기·던지기 8도)와 고개를 세움. 새 동작 없음.

- 12-31 03:42 고대 처형인(K223): 기사의 동작 7개를 그대로 쓴다(파일에 동작 없음, 몸을 기사 관절에 맞춤).

- 12-31 04:55 무덤을 파는 왕(K224): 무덤 파는 자의 동작 6개. 서기·걷기·흙 던지기·부르기는 허리를 8~36도 세우고 고개를 듦, 걷기의 오른팔은 원래 각도로 되돌림.

- 12-31 05:27 종탑의 심판관(K225): 종지기의 동작 5개. 서기·걷기·치기는 허리를 74·34·22도 세우고 고개를 듦, 서기·걷기의 두 팔은 원래 각도, 머리의 종은 옆으로 기울지 않게 바로잡음.

- 12-31 06:13 역병의 어미(K226): 부푼 자의 동작 5개. 서기의 두 팔은 걷기의 평균 자세 + 숨쉬기 1.6도, 치기는 숙일 때 최대 26도 덜 숙이고 뒤로는 22도를 넘는 젖힘을 65 % 줄임.

- 12-31 06:58 무덤 문지기(K227): 묘지 파수병의 동작 5개. 숙인 허리를 최대 서기 10도, 걷기 20도, 밀치기 10도, 치기 14도 세우고 두 팔의 방향은 그대로 두어 뚜껑이 눕지 않는다.

- 12-31 07:37 울부짖는 성가대(K228): 성가대의 동작 5개. 숙인 허리를 최대 걷기 20도, 치기 24도, 비명 20도 세우고, 뒤로는 14도를 넘는 젖힘을 80 % 줄이고, 얼굴이 38도보다 위를 보지 않게 했다.

- 12-31 K234: 교수대의 주인 등장 장면의 고개 들기 = 코드로 목과 머리 뼈를 돌림(`hangFace`), 외부 동작 자료 없음.

- (12-31, K252) knight·exec·boss: 대기·달리기의 팔 = 이동 클립 0.3초의 팔 자세(코드), 왼손은 팔이 닿는 한 손잡이에. 새 모델을 만들 때 지킬 것(사용자 17:07): 팔이 몸통에 묻히지 않는 체형, 관절이 사람처럼 접히는 뼈대, 만든 뒤 모든 동작을 앞·옆·뒤에서 확인.

- (12-31, K253) `limbs.js`: `HEFTB` 종류·클립별 [뒤로 젖힘, 앞으로 숙임, 감기, 풀기(도), 가라앉음, 물러남, 나아감(m)], `WHIP` 손 늦게 따라오기, `CRAWL` 기는 손, `SHB/SHBK` 위팔이 등 뒤로 갈 수 있는 한도.

- (12-31, K255) 파묻힌 신: 손목 한도 `GWR` 1.2 rad, 팔꿈치 방향 = 손 높이에 따라, 짚는 자리 앞 3.3 m·옆 4.25 m, 내리치기 준비 = 어깨 뒤 머리 위 8.6 m.

- (01-01 K289) 쓰러짐: 모든 무기가 같은 엎드린 자세로 끝남. 활 전용 쓰러짐·일어남 추가(`fall.js` `dieBow`).

- (01-01 K291) 사제·피의 수도원장: 코드로 만든 쓰러짐(젖혀짐 → 무릎 → 엎어짐 → 재). `fall.js` `robeFall`, 자세표 `ROBK`.

- 01-02 K294: 적 공격 보정(`limbs.js`): `backRange`, `rakeTick`, `armsOut`, `armRange`의 `ARMHI`. 새 동작 파일 없음.

- 01-02 K295: 머리 방향 보정 `faceUp`(`limbs.js`). 새 동작 파일 없음.

- 01-02 K296: 걸음 빠르기 = `walkSp / e.wsz`. 새 동작 파일 없음.

### 01-02 K308 적의 몸 전체 자세
- 때리는 순간 가슴·허리·골반이 주인공 쪽을 보고 지나치게 접히거나 기울지 않게(`limbs.js` `squareUp`), 걸을 때 무덤 파는 자는 허리를 펴고 배교자는 누워 날지 않고 서서 다가옴, 얼굴이 맞는 방향을 봄(걸신은 머리 뼈의 앞뒤 기준이 달라 얼굴이 반대로 돌던 것도 고침: `headWay`), 기사·처형인·잊혀진 기사의 칼은 몸을 고친 뒤에도 손에 붙음(`swordKeep`). `?askew`가 예전
- 종별 한계는 `SQUP`(공격)·`SQWK`(걷기), 얼굴은 `FACEAT`. 새 적·새 동작은 R308로 잰다.

- 01-02 K310: 보스 분노 몸짓(있는 동작의 시간표만 새로 짬, 새 동작 자료 없음): 기사·종치기·문지기·성가대·까마귀·밀랍·고행 주교·역병은 등장 몸짓, 처형인 Attack2, 구울 군주 attack_2, 걸신 Attack, 왕 Summon, 교수대 Attack, 수도원장은 팔 들기
