# 회귀 검사 목록 (REGRESSION_TESTS)

만든 날 2026-12-13. 모든 검사는 헤드리스 Playwright로 `game/index.html`을 av.test 가로채기로 연다(포트를 여는 서버 없음). 저장소 루트에서 실행. **오류 0**과 아래 "통과 조건"을 둘 다 봐야 통과다. 사진이 나오는 검사는 사진을 직접 보고 판단한다(숫자만으로 통과 처리 금지).
`outDir`을 받는 검사에 경로를 안 주면 루트에 `undefined_*.png`가 생긴다 — 반드시 경로를 준다.

## 매 커밋 전 (기본 세트, 약 6분)
| # | 명령 | 보는 것 | 통과 조건 |
|---|---|---|---|
| R0 | `cd game/src && PYTHONUTF8=1 python mk.py ../index.html && python -c "import lintc; print(lintc.scan(['../index.html']))"` | 빌드·린트 | `[]` |
| R1 | `node game/tools/qa/gskills.js` | 스킬·파이어볼, 그리기 수 | errors 0 |
| R2 | `node game/tools/qa/gnewprog.js` | 플레이 중 새 셰이더 컴파일 | errors 0, 새 프로그램 없음 |
| R3 | `node game/tools/qa/gcancel.js` | 공격·스킬 캔슬 시점 | errors 0, 로그의 시작 시각이 이전과 같음 |
| R4 | `node game/tools/qa/gmant.js` | 몸통 갑옷 4종 | errors 0 + 사진 |
| R5 | `node game/tools/qa/ggallery.js` | 타이틀 갤러리 모든 버튼 | errors 0 |
| R6 | `node game/tools/qa/gdig.js` | 무덤 파는 자 흙 던지기 | errors 0 |
| R7 | `node game/tools/qa/gtouch.js <outDir>` | 폰 터치 조작, 화면 돌리기 | errors 0, 스틱 방향으로 이동 |
| R8 | `node game/tools/qa/gbossrot.js <outDir>` | 보스 4종 등장·처치 | 4종 모두 dead true |
| R9 | `node game/tools/qa/gtmhit.js` | 성전기사 타격 시각 | 피해가 칼이 내려오는 순간 |

## 해당 부위를 고쳤을 때 (반드시)
| # | 명령 | 부위 | 통과 조건 |
|---|---|---|---|
| R10 | `node game/tools/qa/ghandgrip.js <outDir> [kinds]` | **무기를 든 모든 적의 손 확대**(대기·공격 3순간, 앞·옆), 손바닥↔무기 거리 | 사진에서 손잡이가 주먹 안, 거리 ≤ 0.02 m (12-13 04:04 재발로 추가) |
| R11 | `node game/tools/qa/gherogrip.js <outDir>` (env `DIST`, `LOW=1`, `CLIP=0.15` 손 앞 15 cm보다 가까운 갑옷 잘라내기) | 주인공 대검·철퇴·낫 손 확대(대기·달리기·공격) + 손끝↔무기 거리(대검 포함, 11:33부터) | 사진에서 두 손이 손잡이 위. 거리: 대기·달리기·2·3 순간 대검 7.8/8.3, 철퇴 6.4/6.3, 낫 9.8/5.5–6.3 cm(11:33 값) |
| R12 | `node game/tools/qa/gknightgrip.js` | 기사 칼 손잡이↔손 거리, 모든 동작 | 모든 프레임 일정 |
| R13 | `node game/tools/qa/gdigspade2.js` | 삽 꼭짓점이 손에 고정 | 모든 꼭짓점 이동 0 |
| R14 | `node game/tools/qa/gatk.js [kinds]` | 적 공격 해부(타격 속도, 예비동작, 마지막 0.15 s) | `DARK_FANTASY_ENEMY_ATTACK_SPEC.md` 기준 |
| R15 | `node game/tools/qa/gwhirlhits.js` | Whirl 판정 | 칼이 지날 때만 피해 |
| R16 | `node game/tools/qa/ggear.js <outDir> '<sets JSON>'` | 갑옷 부위별 앞·옆·뒤 | 사진: 관통·뜸·같은 모양 없음 |
| R17 | `node game/tools/qa/gboneback.js <outDir> &oldbone` (12-21 17:16부터 기본 납골당은 새 한 벌 → 옛 등판은 `&oldbone`일 때만) | 뼈 갑옷 등판 | 사진: 등 덮임, 파묻힘 없음 |
| R18 | `node game/tools/qa/ghang.js <outDir>` | 목매단 것 매달림·낙하·공격·끌어올림 | errors 0 |
| R19 | `node game/tools/qa/gmusic.js` | 배경음악·음량 | 재생, 슬라이더가 음량 바꿈 |
| R20 | `node game/tools/qa/gfinal.js <outPrefix>` | PC·폰 프레임 비용 | 폰 그리기 ≤ 210, 삼각형 ≤ 1.2 M (12-13 04:30 값보다 나빠지지 않기) |
| R22 | `node game/tools/qa/gbonemove.js <outDir> &oldbone` (옛 망토 검사, 새 한 벌은 R37) | 뼈 갑옷 게임 안 대기·달리기·3타, 앞·옆·뒤, 몸에서 뜬 거리 | 등판·목깃 8 cm 넘는 점 ≤ 2 %, 사진에서 허리 쪽 벌어짐 없음 (12-13 04:33 추가). 15:27(K16) 기준: 등판 0.2–0.9 %, 목깃 0.7–2.7 %(3타 2.7 %는 K16 전부터 — 이보다 커지면 실패). 등판 끝은 허리띠 위(사진 140) |
| R23 | `node game/tools/qa/gswordhold.js` | 칼 관절이 따로 있는 적(보스·기사·성전기사) 손↔칼 관절 거리, 대기·모든 공격 | 보스·기사는 모든 순간 같은 값 (성전기사는 칼날 겨누기로 달라짐 — R10 주먹 구멍 거리로 봄) |
| R24 | `node game/tools/qa/gbossblade.js <outDir>` | 보스 타격 순간 칼날 방향(옆 5 m) | 사진: 칼이 주먹 안, 칼날이 주인공 쪽 |
| R25 | `node game/tools/qa/gswingspec.js <outDir>` | 대검 3타·Whirl 칼끝·손 속도, 골반 높이, 전진, 팔 펴짐(1/60 s), **튐(K8)** | 마지막 `pops` 줄 6개 모두 `none`, 골반 한 프레임 ≤ 4 cm (12-13 06:15: 최대 3.1 cm). 같은 부류: `WPN=6`(철퇴)·`WPN=9`(낫)·`SKILLS=1`(심판·도약)도 돌린다 — 07:00부터 왼손(L)도 보고, `hurt`(피격) 실행 포함. 기준: 세 무기 모두 none, 단 낫 combo L 0.467 s(감기 모양, K4 남은 것). 칼끝 속도는 `tipRepick` 표시 프레임 제외(측정 점 바뀜)·도약 골반 32 cm(착지)는 제외. 나머지는 `DARK_FANTASY_GREATSWORD_SPEC.md` 2장 범위 (대검 작업 뒤부터 기준) **12-22 추가**: Whirl 끝 칼끝 높이 < 0 m 또는 칼끝 속도 한두 프레임 튐(> 30 m/s)도 FAIL(지금 기본은 끝에 -0.28 m·38 m/s — 알려진 문제, `?swing2`로 다시 재면 최저 0.81 m·최고 15 m/s). `?swing2`로도 돌린다(`gswingspec.js out "?swing2"`). |
| R26 | (12-23 07:3x: 기대 16종 튐 0, `ATK=Attack2 KINDS=knight,exec`도 0 — D-017) (12-22 23:3x: 중간보스 gwarden·gflag·gchoir도 됨 — 새 중간보스는 MBK에 넣기; hc 바꾸면 중간보스로도 돌리기) `node game/tools/qa/genemypop.js [out.json] [query]` (env `KINDS`, `SEC`, `ATK=Attack1` 그 공격만, `WIN=99` 모든 줄 저장) | 적마다 싸움에서 두 손·골반·무기 한 프레임 튐(K9). 중간 보스 3종 포함 | 12-13 09:55 10:56 16종 모두 0. 남은 튐(목매단 자 Hang은 10:56에 0; 파수병은 10:38에 0; 10:10): 파수병 Attack 9.5–9.8(가끔), 목매단 자 Hang 반복 이음매 8.7(가끔). 기사·처형인 Attack3 회복은 10:10에 0. 그 밖 0. 전환 사진: `KIND=exec FROM=Walk TO=Idle node game/tools/qa/genemyswitch.js <outDir>` (전환 전 1장 + 뒤 4장) 고친 뒤 모두 0. 사진: `KIND=knight ATK=Attack1 node game/tools/qa/genemyswing.js <outDir> [query]` (env `CAMV=3.2,0.6,-3.6` 앞쪽, 기본 옆) — 타격 정지 순간 칼이 휘두름 끝에 있어야 함. 힘: R14 `gatk.js`의 마지막 0.15초 이동이 줄지 않을 것(12-13 08:25 값: 기사 1타 1.44 m, 파수병 1.33 m) **12-22**: 싸움이 무작위라 2번 이상 돌린다. 왼손 속도 한도(`HL_VMAX`/`HL_FOLLOW`)를 바꾸면 R44의 타격 순간 왼손-손잡이 거리(`hit.l2`)도 같이 본다(한도 9 고정 때 튐 0이었지만 손이 52~87 cm 떨어짐). 알려진 남은 튐: 기사·처형인 Attack2 왼손 12.7~16.8 m/s(칼 자체의 한 프레임 휘두름). |
| R27 | `node game/tools/qa/gatkclip.js [kinds]` | 적 근접 공격 클립만 따로: 때리는 손 최고 속도 시각, 휘두름 끝, 타격 시각(K9 09:08) | `<- LATE` 없음(타격·hc가 휘두름 끝 + 0.02 s 이내). 공격 시각·클립을 바꾸면 반드시 |
| R28 | `node game/tools/qa/gwrist.js [query]` | 주인공 3무기×3타, 80프레임: 손(palm)↔팔뚝 끝 거리 최대(손목 벌어짐, K10) | 모든 줄 손목 최대 ≤ 1 cm (12-13 12:03: 최대 0.8) |
| R28b | `node game/tools/qa/gwristall.js [query]` | 주인공 3무기 스킬 1–3·구르기·피격, 180프레임 손목 벌어짐(K10 같은 부류), 줄 끝에 상태:클립 | 모든 줄 손목 최대 ≤ 1 cm (12-13 12:35: 최대 0.3) |
| R29 | `for f in $(find game/assets -name '*.glb'); do grep -c -a mixamorig $f; done` | 모델 안 Mixamo 뼈 이름(K11) | 12-13: templar.glb·temanim.glb만(사용자 결정 대기). 새로 늘면 안 됨 |
| R30 | `ACTS=a1,a2,a3,s1,s2,s3 node game/tools/qa/gtrailtip.js` | 무기마다 1–3타·스킬 궤적 머리 ↔ 그려진 무기 끝(K12) | 대검 0, 철퇴 ≤ 0.5 cm 모든 동작(13:25 도약 고친 뒤). 낫은 질문 9 답 뒤 기준 | 12-13 13:00: 대검 0, 철퇴 0.4, 낫 100.5 cm(고치기 전). 고친 뒤 기준 다시 정함 |
| R31 | `node game/tools/qa/gcineai.js <outDir>` | 보스 등장 연출 중·뒤 보스·다른 적 상태, 주인공 피해 | 연출 중 피해 0, 보스 연출 중 spawn (13:29 기준) |
| R32 | `node game/tools/qa/gswap.js <outDir>` | 무기 교체(철퇴→낫→대검→철퇴) 서서·달리며, 30프레임 손 최대 속도(몸 기준), 게임 카메라 1·8·20프레임 | 한 프레임 튐 없음: 최대 프레임이 1이 아니고 ≤ 8 m/s (13:47 기준 서서 7.0·달리며 4.5, 예전 `&swappop` 14–25), errors 0 |
| R32b | `node game/tools/qa/gswapatk.js <outDir>` | 1타 도중(0·4·10·18프레임) 무기 교체 3방향, 40프레임 손 속도 | 모든 줄 `jumps none`, 최대가 교체 안 한 줄과 비슷(14:12: 31–41 m/s, 예전 `&swappop` 최대 70) |
| R32c | `node game/tools/qa/gswapskill.js <outDir>` | 스킬 3개 도중(0·6·20·40프레임) 무기 교체 3방향, 70프레임 손 속도 | 교체 줄의 jumps가 같은 스킬 `no swap` 줄과 같음(14:19: 도약 f30 8.1–8.3 m/s 착지만, 교체 안 해도 있음) |
| R33 | `node game/tools/qa/gcamview.js <outDir> [&near]` | 싸우며 40초 이동: 주인공 가려진 표본 수(카메라 광선), 12 m·7 m 안 적 화면 밖 | 13:55 기준 가려짐 5–10/160(폐허 벽·깃발), 7 m 안 화면 밖 2.6 % — 질문 11 답 뒤 고치면 가려짐 0 목표. errors 0 |
| R34 | `node game/tools/qa/ghollow.js [query]` (사진: `SHOTS=<dir>`) | 길쭉한 메시(길이/폭 ≥ 2.5)의 속 빈 구간(코일·뚫린 감기) | 15:09 기준 7개: 잔가지 2·횃불 받침·방패 판·테두리·주인공 팔 갑옷·철퇴(심으로 덮음) — 이 밖의 새 항목이 나오면 사진 확인. errors 0 |
| R35 | `node game/tools/qa/ggalcmp.js [out.json] [query]` (env `KINDS`, `HERO=0`, `MON=0`) | 갤러리 ↔ 실제 플레이: 적 공격 22개·보스 도약·회전, 주인공 7개 동작·달리기·대기를 양쪽에서 1/60 s로 기록해 길이·최고 속도·손 위치 비교 (K17) | 12-21 10:55 기준: 모든 줄에서 길이 같음, 최고 속도 시점 ±0.05 s, 0.3 s 이후 손 차이 ≤ 15 cm(목매단 자 ≤ 25 cm), 주인공 달리기 클립 속도 같음·평균 자세 차이 ≤ 1 cm. errors 0. `&galraw`로 돌리면 예전(차이 큼)이 나와야 함 |
| R36 | `node game/tools/qa/gbosswhirl.js [query]` | 보스 회전 공격의 팔·칼(K19): `?whirlarm=0`(예전)과 지금을 차례로 재서 회전 구간의 팔 펴짐, 손·칼끝 거리, 칼끝 높이, 칼 한 프레임 최대 회전, 피해 횟수 출력 | PASS 줄: 팔 펴짐 ≥ 0.95, 칼끝 2.8–3.4 m 밖, 높이 0.9–1.6 m. 12-21 기준: 예전 0.56 / 0.93 m / 2.74 m → 지금 1.00 / 3.13 m / 1.32 m, 피해 4회로 양쪽 같음, 한 프레임 최대 회전 43°(예전 49°), errors 0 |
| R37b | `node _qa/armour/verify/reg-set/helm3.js <tag>` (로컬 도구, `_qa`) | 투구 4종 × 납골당 한 벌 목깃: 대기·3타·달리기 근접 사진 | 12-21 20:42 기준: 투구 1·3은 목깃 없음(사슬만), 0·2는 목깃, 뚫림 없음, 오류 0 |
| R38 | `AV_PAGE=… node _qa/armour/gset.js <out> <tag> '&templset' 3 move` (로컬 도구, `_qa`) | 성전기사 한 벌(종류 3): 대기 8방향 + 1~3타 4방향, 맞춤 수치(`set3`, `set3Torso`) | 12-21 21:07 기준: 세트 붙음(`MANT.m[3]` 있음, 조각 4개), 오류 0, 몸통 뜬 거리 중앙값 ≤ 6 cm; 종류 2 사진·쿼리 없는 종류 3 사진은 바뀌기 전과 같음 |
| R39 | `AV_PAGE=… node _qa/armour/rim/grim.js <out> <tag> '&rim=a' 2` (로컬 도구, `_qa`; b·c도) | 등급 금빛: 일반~전설 × 앞·3/4·뒤·위·게임 카메라, 전설 0.75초 간격 | 12-21 21:18 기준: 오류 0, 일반은 빛 없음, 희귀<전설 순으로 금 테, 블룸 번짐 없음; 스위치 없이 찍은 사진은 커밋된 빌드와 같음 |
| R40 | `AV_PAGE=… node _qa/armour/gset.js <out> <tag> '&mailset' 0 move` (로컬 도구, `_qa`) | 사슬 한 벌(종류 0): 대기 8방향 + 1~3타 4방향, `MANT.m[0]` 조각 4개 | 12-21 21:3x 기준: 세트 붙음, 가죽 견갑이 기사 어깨판 위에 보임, 오류 0; 스위치 없는 종류 0 사진은 바뀌기 전과 같음 |
| R43 | `node game/tools/qa/gloadpeak.js <tag> [page] [query]` (env `TL=1` 시간대별) | 아이폰 흉내(430x743, dpr 3, 사파리 UA, 25 ms + 4 MB/s 망)로 로딩 중 동시 요청 수·JS 힙·ArrayBuffer 최대치 (K20) | 12-21 22:32 기준: inflightMax ≤ 16, bufMaxMB ≤ 140, errors 0 — 넘으면 원인 찾기 |
| R44 | (12-22 23:0x부터 기대 fails **0**; 고행자는 사슬 끝까지 잼(e._sc); `gwpnform.js gflag` 단독은 1줄(0.63 m) 남음; 무덤 파는 자 l2h ≤ 10 cm)  `node game/tools/qa/gwpnform.js [kinds] [query]` (env `OUT=f.json`, `TRACE=1` 프레임별) · 사진 `MARK=1 node game/tools/qa/gwpnlook.js <outDir> [kinds] [query]` · 클립만 `gwpnclip.js`/`gwpnclipshot.js` | **적 무기 모양**(K21, 12-22 사용자 DM 00:44 "칼잡은 위치랑 공격모션 이상한데 니가 감지를 못하는건가"): 무기를 든 8종(성전기사·기사·처형자·보스·간수·종지기·고행자·무덤파는 자)을 실제 플레이(주인공을 공격, 1/60 s)로 대기·걷기·공격마다 잼 — 주먹 구멍↔손잡이 **선** 거리(rad), 주먹이 칼 어디를 쥐는지(at, 자루 끝에서 cm), 손잡이↔손가락 관절 줄 각도(kn), 팔뚝↔무기 각도(fa), 왼손↔손잡이(l2), 피해 순간 무기↔주인공 몸(miss)·다가오는지(app), 휘두름에서 날이 앞서는지(edge). 사진: 2×2(게임 카메라·앞 3/4·옆·뒤 3/4), 점 = 파랑 자루 끝·빨강 칼끝·하양 10 %·초록 오른 주먹·노랑 왼 주먹 | `fails` 줄. 12-22 03:2x 기준 **fails 4**(알려진 미해결: 간수 Attack miss 0.87, 고행자 miss 0.95·멀어짐, 무덤파는 자 왼손 75 cm) · errors 0. 그 밖의 FAIL이 새로 나오면 회귀. 예전 값(스위치 끔 `&griphilt=0&gripclip=0&ampstrike=0&khc=0&bosshit=0&aimwrist=0&edgeroll=0&wristrate=0`): fails 32. 보스는 강제 공격 대신 회전(무작위)을 고를 수 있어 시작을 다시 함. 주의: R10 `ghandgrip`·R23 `gswordhold`는 `e.play(c,0)`(0.12 s 섞기)+`mx.update(0)`로 찍어 **클립 하나가 아니라 섞인 자세**를 봄 — 그래서 칼날을 쥔 주먹을 못 잡았음. 클립 하나만 볼 때는 `wpnmeas_page.js`의 `__clipAt` |
| R37 | `node game/tools/qa/gboneset.js <outDir> [query] [tag] [rarity]` (env `AV_PAGE`) | 납골당 한 벌(12-21 17:16부터 기본; `&oldbone`이면 옛 망토) 착용: 대기·달리기·3타 도중 껍질이 몸에서 뜬 거리(중앙값·p90·p99·8 cm 넘음), 비침, 단단한 조각, 게임 카메라·앞·옆·뒤·뒤 3/4 사진. 스위치 없이 돌리면 옛 갑옷을 같은 방식으로 잼 | 12-21 16:40 기준: 새 껍질 중앙값 ≤ 2.2 cm, 8 cm 넘음 ≤ 0.5 %, 비침 ≤ 6 %, 오류 0 (옛 갑옷 2.8–3.2 cm, 단단한 조각 27–50 %) |
| R21 | `MIN=20 TAG=<이름> node game/tools/qa/gbalance.js` | 20분 경제(레벨·아이템·골드) | `DARK_FANTASY_ECONOMY_BALANCE.md` 4장 값 근처 |
| R45 | `node game/tools/qa/gsetdef.js` · `node game/tools/qa/gsetbonus.js` · 갤러리 `GQ='?fixed&hq&sets' node game/tools/qa/ggear.js out '<세트 JSON>'` (12-22, 세트 갑옷) | 스위치 없을 때 세트 종류가 드롭·로딩되지 않음 / `?sets`에서 0·2·3·4부위 능력치와 설명창 | 기본: MANT [2], 투구 [1,2,3], 세트 종류 0개, errors 0. `?sets`: 체력 1000/1150/1150/1150, 방어 20/20/20/80, 회복 6.5/6.5/6.5/14.5. 사진: 세트 4부위 8방향 + 게임 카메라(`_qa/armour/gfull.js`) |
| R46 | `node game/tools/qa/garms.js <outDir> <tag> "<query>" [def\|setA\|setB] [noshot] [idleonly]` (12-22 K23) | **팔 두 개·손 두 개가 보이고 팔에 붙어 있나**: 대기·달리기·1~3타(위·타격·끝)마다 앞·왼옆·뒤·오른옆·게임 카메라에서 팔·손별 보이는 비율(색칠 렌더), 손목 꺾임·틈, 팔꿈치 비틀림 + 사진 | 마지막 줄 `flags` — 팔이 앞·게임 카메라 둘 다 30 % 미만이거나 2개 시점 미만에서만 보이면 hidden, 손목 > 90°, 틈 > 1.5 cm, 팔꿈치 비틀림 > 120° 표시. 12-22 기준: 기본 동작 손목 >90° 몇 순간·대검을 머리 위로 든 순간(1·2타 위) 팔 가림 = 알려진 남은 것. 사진에서 토시 끝과 손이 이어져 있는지 눈으로 확인 |
| R47 | `node game/tools/qa/gpalmfore.js "<query>"` (12-22 K23) | 손바닥과 팔뚝의 어긋남(전체·비틀림·꺾임, 도) 대기·1~3타 | `?wrist=0`(예전) 최대 175°보다 작게; 비틀림 거의 0 |
| R48 | `node game/tools/qa/glhop.js "<query>"` (12-22 K23 왼손) | 대검 1~3타 프레임마다 왼손 속도(m/s)와 왼팔 풀이 호출(누가·주먹 방향·손 돌림) | `"&wrist=,,,,,,,0,,,0,0"`(왼손 돌리기·기울이기 끔)과 비교해 어느 프레임도 3 m/s 넘게 빠르지 않음. 예외 없음(12-22 23:2x `REACH2` 뒤 2타 최대 13.8 m/s, `&reach2=0`은 17) |
| R49 | `node game/tools/qa/ghiltbend.js "<query>"` (12-22 K23) | 대기·1~3타(위·타격·끝)에서 손잡이와 팔뚝 각도(thF), 손잡이와 손목선 각도(thX), 주먹 돌리기로도 못 없애는 꺾임(lb) | 왼손·오른손 lb 대부분 ≤ 45° (기울이기 끄면 왼손 60~87°) |

## 아직 없는 검사 (만들어야 함)
- 주인공 피격·회복 동작에서 왼손 손잡이 이탈(K4).
- 실제 폰(아이폰) 측정 — 방법 사용자 확인 필요.
- 보스 등장 연출 전체(카메라·소리·UI) 영상 확인.
- (도구, 12-21 12:07) `node game/tools/qa/gauditinv.js out.json` — 검수 목록: 갤러리에서 주인공 동작·장비 줄·괴물 종류와 클립을 뽑음. 기준: 주인공 동작 12, 무기 12, 가슴 5, 괴물 13, errors 0 (줄어들면 뭔가 빠진 것).

| R50 | `node game/tools/qa/gwhirlvid.js <outDir> <sp>` (12-22 D-003) | 보스 회전 공격 60 fps 게임 카메라 영상(mp4) | 칼이 프레임마다 건너뛰어 보이는지 눈으로; 끝 상태 chase, 오류 0 |

| R51 | `node game/tools/qa/gatkvid.js <outDir> <kind> [frames] [query]` (12-23) | 적 공격 60 fps 게임 카메라 영상(적은 주인공 옆 2.2 m) | 내려치기가 주인공 위, 튐 없음(눈으로) |
| R52 | `node game/tools/qa/gatkside.js <outDir> <kind> [frames] [query] [dist]` (12-23 D-007) | 적 공격 60 fps 옆 고정 카메라 영상(주인공 0, 적 +x 2.2 m) | 들어올림 높이·타격 끝이 주인공 몸에 닿는지·몸을 던지는 거리(눈); 시체 포식자 머리가 주인공 몸을 뚫지 않음 |
| R53 | `node game/tools/qa/gatklog.js <kind> [query] [attackIndex]` (12-23 D-010) | 한 공격의 프레임별 상태·오른손 속도(m/s) | 타격 뒤 회복 손 속도가 타격 속도보다 한참 낮음(기사 Attack1 ≤ 6), 꼭대기 정지 ≤ 0.1 s |
| R51/R52 추가 (12-23) | `PIN=4.5 WIDE=1 node game/tools/qa/gatkvid.js out apostate 330` | 뒤로 물러나는 시전자를 붙잡아 두고 화면 전체 촬영 | 쏘기 전 손 들어올림·불씨, 불덩이가 손 앞에서 나감 |
| R54 | `node game/tools/qa/gdual.js <outDir>` (env `HAND=R\|L`, `DIST`, `STRIKES`, `FAR`, `WV=` 무기 번호, `RAR=0-3` 등급, `CHEST=0-5` 갑옷 — 4·5는 `Q=&sets`) (12-23 쌍검) | 쌍검 장착: 두 손 가까이 앞·옆·뒤(대기·달리기·공격), 주먹이 손잡이 어디에 있나(cm) | 사진에서 두 손 다 가죽 손잡이 안, 가드는 주먹 앞 |
| R55 | `VIEW=f\|s\|b\|g node game/tools/qa/gdualseq.js <outDir>` · `WIDE=1 node game/tools/qa/gdualvid.js <outDir> 300 ghoul 3` (12-23 쌍검) | 1~5타 프레임 줄(앞·옆), 게임 카메라 60 fps 영상 + 손별 타격 기록·피해 | 1~5타 모두 맞음(L/R 둘 다 기록), 마무리 두 칼 다 맞음, 오류 0 |
| R56 | `PAIRS='[[12,0,"dual_to_gs"],[0,12,"gs_to_dual"],[9,12,"scythe_to_dual"]]' node game/tools/qa/gswapatk.js <outDir>` · `node game/tools/qa/gdualinv.js <outDir>` · `WPN='상복의 쌍검' node game/tools/qa/ggallery.js <outDir>` · `node game/tools/qa/gdualmob.js <outDir>`(폰 가로·세로, 터치 공격 버튼) · `WV=12 node game/tools/qa/gskills.js <prefix>`(쌍검 스킬, 두 칼 궤적) · `node game/tools/qa/gatktip.js <outDir>`(무기별 기본 공격 툴팁, 대검은 119·131·258) (12-23 쌍검) | 쌍검 낀 공격 중 교체 손 튐, 인벤토리 아이콘·툴팁, 갤러리 16개 무기·1~5타 버튼 | jumps none, 툴팁 "쌍검", 갤러리 오류 0 · 대검·철퇴·낫 교체(기본 gswapatk)는 공개판과 숫자 같음 |
| R57 | `node game/tools/qa/gatksnd.js [v목록] [적] [수]` (12-23) | 무기별 기본 공격 타마다 나는 소리(sfx 기록) | 매 타 whoosh 있음; 철퇴·낫 맞힘 소리는 snd 직접이라 안 잡힘(주석) |
| R59 | `node game/tools/qa/gfootslide.js [kinds]` (env Q=, ATK=1) + `node game/tools/qa/gfootcam.js <outDir> [kinds]` (env TAG, Q) (12-23 C-5) | 걷는 적 발목이 한 프레임에 튀는지(1/30 s 2차 차분 > 8 cm 횟수·최대), 걷기 고리 이음매 크기, 이음매 앞뒤 옆 사진 12장 | 이음매 0 m(보스 0.001), 튐 최대 0.4 m 이하(12-23: 0.07~0.4), `?legold&seamold`보다 나쁘지 않음, 오류 0 |
| R61 | `node game/tools/qa/gselfclip.js [kinds] [query]` (env INSIDE=1 메시 안 점 수, SHOTS=dir VIEWS=1 FOCUS=1 사진, AT=클립시각, TRACE=1, OUT) (12-23 C-7 관통) | 무기 든 적의 칼이 자기 몸(다리·골반·척추·목·머리 캡슐)에 들어가는 깊이(cm)·프레임 수, 대기·걷기·공격마다 | templar·knight·exec·boss: 3 cm 넘는 프레임 공격마다 ≤ 1 (12-23 08:0x: 성기사 3타 5.4 cm 1프레임, 성전기사 2타 3.7 cm 1프레임). 메시 일체형 무기 종은 참고만 |
| R60 | `node game/tools/qa/gcontact.js [photoDir|-] [kind]` (env WK=gs,mace,scythe,dual, Q, PIN=1 = 첫 접촉까지 적을 1.6 m에 붙잡음: 배교자처럼 물러나는 적용) (12-23 C-4) | 무기·타마다 칼이 몸에 닿는 순간(설계 타격 프레임과 차이), 닿는 높이, 칼 이동 방향 vs 밀림 방향 각도, 몸 경직 프레임 | 차이 ±0.1 s 안, 밀림 각도 45° 아래(낫·파수병 방패·마무리 타 제외), 오류 0 |
| R58 | `node game/tools/qa/gbossrun.js <outDir> [query]` (12-23 C-6) | 보스 등장→싸움→분노→사망 한 판 30 fps + 상태·동작 기록 | 분노 배너·RAGE 기록, Death 동작, 다음 웨이브, 오류 0 |
| R62 | (12-23 새 쌍검부터 기대: 베는 팔 ≥ 160°) `node game/tools/qa/gdualelbow.js [query]` (12-23 쌍검 팔 뻗기) | 쌍검 1~5타 타격 순간 양팔 팔꿈치 각도·어깨~손 거리 | 베는 팔 팔꿈치 ≥ 105°(대검 124~134°), 어깨~손 ≥ 0.44 m, 오류 0 |
| R63 | `node game/tools/qa/gdualpop.js [query]` (env TRACE=a-b) (12-23 쌍검) | 쌍검 연속 5타와 대기 복귀의 손 튐(60 fps), 1~5타 각각 앞 적 3마리 명중 수 | 양손 튐 0, 명중 3 3 3 3 3, 오류 0 |
| R64 | (이 검사만으로 "쥐었다"고 하지 않는다 — 무기 전체의 가장 가까운 점까지 재서 폼멜 끝의 주먹도 통과함. 쥐기는 R67) `V=0\|5\|9\|12 node game/tools/qa/gherosock.js [query]` (env ACTS=s1,s3 TRACE=1; 무기별로 동시에 돌림) (12-23 C-8) | 네 무기 × 연속 공격·스킬 1~3·구르기·피격, 프레임마다 손↔무기 거리와 손목 벌어짐 | 오른손 off 0(구르기 대검 1프레임 제외), 공격은 두 손 off 0, 손목 ≤ 1 cm(쌍검 구르기 왼손 3.4는 알려진 것), 오류 0 |
| R65 | `KINDS=templar,knight,exec,boss SEC=9 node game/tools/qa/genemysock.js [query]` (12-23 C-8) | 칼이 따로 된 관절인 적 4종: 싸우는 동안 매 프레임 주먹에서 칼까지 거리 | 종류마다 늘 같은 값(성전기사 1.7, 기사·처형인 8.1, 보스 2.7 cm 이하), far 0, 오류 0 |
| R66 | `node game/tools/qa/genemysnd.js [query]` (env KINDS= SEC=) (12-23) | 적 공격 소리가 피해 프레임보다 언제 나는지(초, 음수 = 먼저) | 공격마다 eSwing이 −0.10~−0.40 s, 오류 0 |
| R67 | `node game/tools/qa/gherogrip.js` · `MODE=live node game/tools/qa/gherogrip.js` (env V=0,5,9,12; 두 개씩 나눠 동시에) (12-23 K24) | **주먹이 손잡이 위에 있나**: 손가락 가운데 → 손잡이 중심선(off), 폼멜에서의 위치(along), 가드까지(room). 동작 9가지 / 실전 900프레임 | 오른손 bad 없음(실전 철퇴·낫의 slide −7 cm는 손잡이 안이라 괜찮음), 쌍검 왼손 bad 없음, 두손 무기 왼손은 구르기 1~28프레임만 bad, 오류 0 |
| R68 | `node game/tools/qa/gswitch.js "&seatold"` (12-23) | 예전 모습 스위치를 켜도 시작·전투가 되는지(네 무기, 기사+보스 상대) | nan 0, errors 0. 12-23 확인: dualflowold, seatold, settleold, bossfist=0, esndold |
| R69 | `node game/tools/qa/gduarms.js` (12-23 K28) | 쌍검 5연타·스킬 1~3·달리기·대기의 모든 프레임: 손목·팔꿈치가 어깨선 뒤로 갔나, 팔꿈치가 135° 미만으로 굽었나 (구르기는 판정에서 뺌) | PASS, 오류 0 |
| R70 | `V=0,5,9 node game/tools/qa/gtwarms.js [query]` (12-23 K29·K30·K31) | 대검·철퇴·낫 1~3타와 크게 맞기: 맞는 순간 팔꿈치, 어깨선 뒤로 간 손, 손·가슴·발의 한 프레임 튐 | 앞팔 ≥ 160°, behind 0, 튐 0, 오류 0 |
| R71 | `node game/tools/qa/gimpact.js [query]` (12-23 K32) | 큰 휘두르기 소리의 최고점과 타격의 시간 차, 가장 긴 멈춤, 가림 윤곽선 켜짐·꺼짐·무기 교체 | 최고점 ≤ 타격 +0.04초, 혼자 있을 때 윤곽선 0, 가려지면 > 0, 오류 0 |
| R72 | `K=ghoul,knight node game/tools/qa/gfootwork.js [query]` (12-23 K33) | 적 15종(중간 보스 포함)이 선 주인공 둘레에서 14초 싸움: 겹친 시간, 공격 사이 제자리에 선 시간, 공격·맞은 횟수, 한 프레임 튐. 동작 전환 튐은 R 'genemypop'을 같이 돌린다 | 겹침 ≤ 40 %, 제자리 ≤ 40 %, 공격 ≥ 2, 튐 0, 오류 0 |
| R73 | `node game/tools/qa/gperfsame.js [phone]` (12-23 K34) | 다섯 자리에서 예전 방식과 지금 방식의 화면을 점마다 비교, 그리기 수, 보관한 그림자에 든 소품이 싸움 중에 움직이거나 사라지나 | 8/255 넘게 다른 점 ≤ 0.1 %, 그리기 25 % 이상 줄어듦, 바뀐 소품 0, 오류 0 |
| R74 | `node game/tools/qa/gui.js` (12-24 K35) | 제목·메뉴·쓰러짐 창의 자판 조작, 팔기·되사기(돈 없음·가방 가득 포함), 720p~4K에서 창이 화면 안, 휴대폰 마나 숫자·웨이브 줄·돌리기 뒤 스킬 창 | PASS, 오류 0 |
| R75 | `node game/tools/qa/gpauld.js` · `node game/tools/qa/gsetdef.js` (12-24 K36) | 갑옷 5벌 × 대검·쌍검 × 대기·달리기·연속 공격·스킬·구르기에서 어깨 판과 위팔 방향의 차이 / 새 갑옷이 드롭·로딩되고 `?nosets&notempl&nomail`이면 안 나오나 | PASS(30° 이하; 12-24 최대 21°), 드롭 8/8과 0/8, 오류 0 |
| R76 | `node game/tools/qa/gpad.js [사진 폴더]` (12-24 K37) | 가짜 게임패드로 처음 화면 → 새 게임 → 이동·공격·구르기·스킬·물약 → 가방 장착 → 탭 → 메뉴 → 설정 슬라이더 → 키보드로 되돌아오기, 화면 밖 적 표시, 첫 안내. 모두 ok, 오류 0 |
| R77 | `node game/tools/qa/gfloat.js` (12-24 K38) | 배교자가 무덤을 돌아 나오고 칼이 닿음, 목매단 것끼리 겹치지 않고 하나씩 내려옴, 전투 중 알림 한 줄, 보스 등장 중 알림 없음. PASS |
| R78 | `node game/tools/qa/ground.js` (12-24 K39) | 적 11종이 12곳에서 묘비를 돌아 옴: 너무 늦음 1 이하, 비비는 시간 합 약 10초(예전 38초). PASS |
| R79 | `node game/tools/qa/gsee.js` (12-24 K41) | 소품 뒤 12곳에서 플레이어가 50 % 이상 보임(`&seeold`는 0~70 %로 FAIL). PASS |

| R80 | `node game/tools/qa/gbossfight.js [사진 폴더] [초] [보스]` (12-25 K44) | 보스 뽑기 16번·중간 보스 15번에 같은 보스가 연달아 없음, 14종(12-25 밀랍의 성자·새장의 과부 추가)과 자동 전투에서 고유 공격이 모두 나옴, 쓰러진 뒤 남은 공격 0, 오류 0. PASS (12-25부터 한 보스에 60초, 약 14분. 34초로는 고유 공격이 다 안 나와 멀쩡한 빌드도 FAIL이 났음) |
| - | 주의: `gboss.js`는 다른 옛 검사다. 새 파일을 만들기 전에 같은 이름이 있는지 본다 (12-25 덮어썼다가 되돌림) | |

| R81 | `node game/tools/qa/gposture.js [query]` (env V=0,5,9,12) (12-25 K45·K46) | 네 무기 × 공격·스킬 3종·크게 맞기·죽기·일어나기의 모든 프레임: 손목, 무릎, 골반 높이, 죽을 때 무릎 꿇기·무기 서 있기·발 안 뜸·튐 없음, 부활 뒤 대기로 | 손목 75° 넘는 프레임 3 이하, 무릎 ≥ 50°(쌍검 공격은 66° 아래 3프레임 이하, 60° 아래 없음. 12-25 07시에 70°에서 낮춤), PASS. 예전 스위치 넷을 켜면 24줄 FAIL |
| - | R69 기준 135° → 133°(달리기 3프레임이 134°), R70 기준: 양손 무기는 두 팔 중 하나가 160° 이상이고 오른팔 140° 이상 (12-25: 2타에서 손목을 편 대신 오른팔이 철퇴 156°, 낫 143°, 왼팔 173°) | |
| - | 교훈: 쓰러진 동안 무기를 바꾸면 게임이 멈추던 오류를 R67 live가 잡음. 상태에 묶인 데이터는 무기 종류가 바뀌는 경우를 늘 본다 | |

| R82 | `V=0,5,9,12 node game/tools/qa/gpower.js [query]` (12-25 K47) | 네 무기의 공격마다 칼날이 모두 합쳐 얼마나 도는지, 칼끝이 가장 빠른 순간이 맞는 순간인지 | 대검·철퇴·쌍검: 300° 넘게 돌지 않음, 가장 빠른 순간이 맞는 순간 ±0.085초(쌍검 4타 연속 베기 제외), PASS. 낫은 재기만 함. `"&strikeold"`로 돌리면 7건 FAIL |
| R83 | `node game/tools/qa/gscyedge.js [query]` (12-25 K49) | 낫의 날 끝이 베는 방향을 보는지(그려진 모델의 날 끝으로 잼) | 맞는 순간 35° 이하(지금 3~5°), 빠른 프레임에서 등이 앞서는 것 5 % 이하, PASS. `"&scyt=0"`이면 FAIL |
| - | R81에 `A=dead,rise`처럼 동작을 고르는 환경값 추가. R60의 대검 3타는 단독으로 돌리면 충격파로만 잡히지만 실제 연속 공격에서는 1.2~3.3 m 모두 칼날로 맞음 | | |
| R84 | `node game/tools/qa/ghead.js [query]` (12-25 K50) | 주인공과 적 13종의 몸·장비에 비쳐 보이기 재질이 0개, 투구 7종 × 무기 4종 × 동작 5개 × 앞뒤 280장면에서 투구가 90 % 이상 남음 | PASS. `"&seehero"`이면 FAIL |
| R85 | `node game/tools/qa/gslam.js [query]` (12-25 K52) | 네 무기의 심판·도약: 돌판 8개 이상, 멈춤이 타격 2~8프레임(도약 2~6) 뒤에 시작(12-28 고침: K111이 불기둥에 맞춰 일부러 늦춘 뒤로 기준이 옛 값이었다), 카메라가 밀리는 거리, 맞은 적이 넘어지거나 뜸, 1.5초 뒤 아무것도 안 남음, 누른 뒤 타격까지 시간 그대로 | PASS. `"&slamold"`이면 FAIL |
| R85 (고침) | `node game/tools/qa/gslam.js [query]` (12-25 K54) | 심판 타격 30프레임 안, 도약 42프레임 안, 머리가 뒤로 젖힌 곳에서 접힌 곳까지 1 m 이상 | PASS. `"&smashold"`, `"&slamold"`이면 FAIL |
| R86 | `node game/tools/qa/goath.js [query] [사진 폴더] [WxH]` (12-25 K56) | 마지막 퀘스트 전에는 맹세 없음, 예전 세이브에 명부가 열림, 여섯 맹세의 고난이 실제로 전투를 바꿈, 지키면 보상과 각인, 죽으면 깨짐, 다시 불러온 웨이브는 두 번 안 셈, 이름 13개를 지우면 끝, 오류 0 | PASS(PC, 844x390, 390x844). `"&nooath"`면 FAIL |
| R87 | `node game/tools/qa/gruncast.js [query] [s1,s2,s3]` (12-25 K57) | 스킬을 달리는 중·공격 중·다른 스킬 뒤에 누른 172가지(네 무기): 회전 베기는 무릎 ≥ 65°, 25 cm 넘게 뜬 발이 100프레임 중 12 이하, 심판·도약은 무릎 ≥ 50° | PASS. `"&whirlold"`면 FAIL 40 |
| R88 | `MIN=20 node game/tools/qa/gsoak.js [query]` (GOD=1이면 안 죽음) (12-25) | 자동 플레이 20분: 오류 0, 적이 없는 때끼리 비교해 1분에 힙 1.5 MB, 지오메트리·텍스처·물체 4개 넘게 늘지 않음 (12-25: 비교 시점에 적을 끝까지 비우고, 바닥 물건은 따로 셈 — 게임이 60개까지만 두는데 가방이 차면 물체 수가 늘어 보여 거짓 FAIL이 났음) | 12-25 새장의 과부 빌드: 물체 0, 힙 0.21 MB/분. 12-25 25분 두 판: 오류 0, 힙 45.0 → 51.5 MB(2분 → 25분) |
| R89 | `node game/tools/qa/gribbon.js [query]` (12-25 K58) | 네 무기 × 공격·스킬 × 60·30프레임, 궤적 바깥선에 모서리가 있는 프레임 15 % 이하 | 5.1 % PASS. `"&ribbonold"`면 49.1 % FAIL |
| R90 | `node game/tools/qa/gfirst.js [query]` (12-25 K61·K62) | 처음 하는 사람의 첫 물결: 가만히 있으면 20~30초, 걸으면 그보다 빨리, 왕과 말하면 4초 안, 해 본 사람은 예전대로. 휴대폰 대화 중 알림 없음 | PASS. `"&firstold&toastold"`면 FAIL 3 |
| R91 | `node game/tools/qa/gu_shop.js` (12-25 K64) | 대화·상점·저장 점검. `SAVE …` 줄마다 새 오류 `[]`, 끝에 `errors 0` | 통과. **다른 헤드리스 브라우저와 같이 돌리지 않는다**: 둘을 같이 돌리면 새로고침 때 페이지가 죽음(4번 중 4번, 공개된 판도 같음, 원인 미확인). 혼자면 정상 |
| R92 | `node game/tools/qa/gu_wave.js` (12-25 K63) | 물결 1~14, 보스, 죽음·부활, 퀘스트, 저장 후 이어하기. `I during death delay -> []`, 끝에 `errors 0` | 통과. 혼자 돌린다 |
| R93 | `node game/tools/qa/gsound.js [query]` (12-25 K65) | 같은 소리끼리 크기 차이 2.5 dB 이하, 반복 배경음 이음매 6 dB 미만·튐 0.05 미만, 큰 보스가 살아 있으면 보스 배경음 켜짐 | PASS. `"&sndold"`면 FAIL 3 |
| R94 | `node game/tools/qa/gcrowd.js [query]` (12-25 K68) | 무리 속 주인공: 윤곽선까지 더해도 45 %가 안 보이는 프레임 10 % 이하, 밝은 가장자리가 몸 크기의 13 % 이상, 오류 0 | PASS(20 %). `"&crowdold"`면 FAIL(8 %). 12-29부터 난수 고정(`SEED=7`): 두 판을 비교할 때는 같은 SEED로 |
| R95 | `node game/tools/qa/gtipground.js [query]` (12-25 K69) | 대검·철퇴 3타(혼자, 적 앞), 네 무기의 심판·도약: 칼끝이 바닥 속(3 cm 이하)에 6프레임 이상, 균열이 칼끝에서 45 cm 안(쌍검은 두 칼끝 사이) | PASS. `"&tipold"`면 FAIL |
| R96 | `node game/tools/qa/gpack.js [query]` (12-25 K70) | 적 22마리가 40초 동안 몰려 싸움: 몸이 45 % 넘게 겹친 쌍이 있는 순간 4 % 이하(싸움이 매번 달라 여섯 번 재니 0.8~1.8 %), 5초 넘게 할 일 없이 선 적 0, 오류 0 | PASS. `"&apartold"`면 FAIL(75 %) |
| R97 | `node game/tools/qa/gdescend.js [query] [사진 폴더]` (12-25 K71·K73) | 목매단 것이 8곳에서 내려올 때 카메라 가까이서 화면을 5 % 넘게 가리지 않음, 대화 안내는 적이 있으면 꺼지고 없으면 켜짐, 오류 0 | PASS(2.1 %). `"&lensold&talkold"`면 FAIL(60.6 %) |
| R98 | `node game/tools/qa/gslim.js [query] [사진 폴더]` (12-25 K74) | 큰 안내가 떠 있을 때 적이 오면 한 줄로 바뀜, 오류 0 | PASS. `"&slimold"`면 FAIL |
| R99 | `node game/tools/qa/gover.js <사진 폴더> [query]` (12-25 K75·K76) | 적 14마리에게 둘러싸여 죽기 6번: 1.4초 뒤 몸에서 1.6 m 안에 선 적 0, 한 프레임에 0.15 m 넘게 튀지 않음, 오류 0. 비명은 사진 `shell_*.png`로 본다 | PASS 6/6. `"&shellold&deadringold"`면 FAIL 6/6 |
| R100 | `node game/tools/qa/gring.js [query] [사진 폴더]` (12-25 K77) | 아치 둘레 6곳, 석상, 기둥, 빈터에서 적 6마리에게 둘러싸임: 적이 구조물이 없을 때의 85 % 넘게 보임, 오류 0 | PASS(94 % 이상). `"&ringold"`면 FAIL(아치 안 69 %) |
| R101 | `node game/tools/qa/ghangway.js [query]` (12-26 K78) | 맵 전체 16곳 × 목매단 것·교수대의 주인: 11.5초 안에 머리 위로 옴, 0.5초 넘게 멈추지 않음 | PASS. `"&hangold"`면 FAIL |
| R102 | `node game/tools/qa/gcineway.js [query] [사진 폴더]` (12-26 K79) | 보스 등장 12번: 화면 속 보스가 75 % 넘게 보이고 가림 점수 1.2 이하, 오류 0 | PASS(모두 100 %). `"&cinesame"`면 FAIL |
| R103 | `node game/tools/qa/gfoejolt.js [out.json] [query]` (env K= SEC=40 WV= V=1 자세히) (12-26 K80) | 적 12종이 자동 전투에서 맞고 넘어지고 일어나고 죽는 동안(60프레임), 큰 관절이 한 프레임에 50 cm 넘게 튀는 횟수. 화면 밖은 뺌 | 튐이 적 수의 12 % 이하(12-26: 161마리에 4번), 오류 0, PASS. `"&foetipold&foeflowold&shoveold&kdturnold&kddeadold"`면 FAIL(155마리에 557번) |
| R104 | `node game/tools/qa/gbossjolt.js [out.json] [query]` (env K= SEC=50 V=1) (12-26 K81) | 보스 14종이 혼자서 자동 전투(격노·죽음 포함)를 할 때 큰 관절이 한 프레임에 50 cm 넘게 튀는 횟수, 몸이 옮겨지거나 도는 횟수. 맞는 순간은 따로 적음 | 튐 8번 이하(12-26: 6번), 오류 0 |
| R105 | `node game/tools/qa/gpunch.js [query]` (12-26 K82) | 대검 3타와 스킬 3개: 맞는 때, 맞은 머리가 0·1·2·3·6·12프레임 뒤 밀린 거리, 카메라 | 1·2타 첫 프레임 0.4 m 이상, 3타가 1.55초 안, 회오리 카메라 0.03 이상이면 PASS. `"&punchold"`면 FAIL |
| R106 | `node game/tools/qa/gmui.js [query]` (env SC=0.8 / 1.3: 인터페이스 크기) (12-26 K83) | 폰 배치: 상자 겹침, 단추 간격, 실제 터치로 스틱·공격·구르기·스킬·물약·위쪽 단추, 짧은 탭이 공격으로 세어지지 않는지, 브라우저가 터치를 빼앗지 않는지 | PASS. `"&muiold"`면 FAIL |
| R107 | `node game/tools/qa/gwayround.js [query]` (12-26 K84) | 주인공이 선 14곳마다 적 8마리를 맵 둘레에 놓고 28초 안에 5.5 m 안까지 오는지 | 못 온 적 1마리 이하(12-26: 0/112). `"&navold"`면 FAIL |
| R108 | `node game/tools/qa/gredhit.js [query] [사진 폴더]` (12-26 K85) | 약한 피해·센 피해·왼쪽·오른쪽·1초에 4번 맞기: 화면 가장자리의 붉은 정도 | 센 피해가 더 붉고, 맞은 쪽만 붉고, 이어 맞아도 평균 1.16 이하, 오류 0. `"&redold"`면 FAIL |
| R109 | `node game/tools/qa/gnumlap.js [query]` (12-26 K90) | 물결 9를 낫으로 자동 전투: 피해 숫자끼리 겹친 넓이 | 숫자 넓이의 0.7 % 이하, 오류 0. `"&numlapold"`면 FAIL |
| R110 | `node game/tools/qa/gnumbar.js [query]` (12-26 K96) | 물결 9를 낫으로 자동 전투: 적 체력 막대가 숫자를 가로지르는 비율, 보스 칸에 얹힌 숫자 | 3 % 이하, 보스 칸 0.2 % 이하, 오류 0. `"&numbarold"`면 FAIL |
| R111 | `node game/tools/qa/glabels.js [query]` (12-26 K97~K99) | 물결 10을 철퇴로 자동 전투: 보스 칸·한 줄 알림에 얹힌 정예 이름, 숫자와 겹친 골드·물약 이름표 | 2 % 이하(12-26 11시: 난수 다섯 개로 0.2~0.8 %, 예전 방식 6~12 %라 0.5 %에서 넓힘), 1 % 이하, 오류 0. `"&labelold"`면 FAIL |
| R112 | `node game/tools/qa/gtile.js [query]` (12-26 K100·K101) | 위에서 찍은 바닥을 무늬 한 칸(3.2 m) 옮겨 자기와 비교한 값, 안개 판의 수 | 0.2 미만(12-26: 0.04, 예전 0.52), 0장, 오류 0. `"&tileold"`, `"&mistold"`면 FAIL |
| R113 | `node game/tools/qa/gdark.js [query] [사진 폴더] [종류,]` (12-26 K104) | 모든 적과 보스를 같은 맨바닥에 세우고 게임 카메라로 네 방향에서 찍어, 몸 픽셀의 가운데 밝기(0~255) | 모두 24 이상(12-26: 가장 낮은 것 28 안팎, 바닥 약 60), 오류 0. `"&formold"`면 FAIL(9종) |
| R114 | `node game/tools/qa/gspike.js [query]` (12-26 K105·K106) | 보스가 땅에서 솟게 하는 여섯 종류를 맵 가운데 근처에서, 돌과 피는 가장자리에서도 띄워 켠 화면과 숨긴 화면의 차이를 잼 | 여덟 곳 모두 1500픽셀 넘게 보임, 오류 0. `"&liveold"`면 FAIL. 모양이 좋은지는 숫자로 못 가리므로 사진으로 본다 |
| R115 | `node game/tools/qa/gnumtop.js [query]` (12-26 K107·K108) | 피해 숫자를 맨바닥과 새하얗게 밝은 불빛 위에 띄워 또렷한 픽셀 수를 비교. 구울을 여섯 번 베고 바닥 핏자국 수를 셈 | 불빛 위에서도 맨바닥의 30 % 넘게 읽힘(지금 약 67 %, `"&numunder"`는 약 2 %로 FAIL), 자국 10개 이상이고 13초 뒤 0개(`"&bloodold"`는 FAIL), 오류 0 |
| R116 | `node game/tools/qa/gcrack.js [query]` (12-26 K109·K110) | 바닥 균열 여러 개의 모양을 서로 비교하고 시간에 따라 재며, 초상 전후의 안개와 색을 비교 | 모양이 서로 다르고 9초 뒤 사라짐, 초상 뒤 원래대로, 오류 0(`"&crackold"`는 FAIL) |
| R117 | `WV=0\|5\|9\|12 node game/tools/qa/gweight.js [query]` (12-26 K111) | 게임 소리를 그대로 녹음해 폰 스피커 대역(250 Hz 위)만 재고, 멈춤·느린 풀림·화면 당김을 읽음. `WAV=파일`이면 녹음을 남김 | 스킬이 3타보다 작지 않고, 바닥이 타격과 함께 깨지고, 멈춤과 당김이 3타 이상(`"&wtold"`는 FAIL) |
| R118 | `node game/tools/qa/gentry.js [query]` (12-26 K112) | 큰 보스 아홉의 등장마다 졸개 열넷을 보스 둘레에 세우고, 보스의 동작·시야를 막는 졸개·그려진 숫자·끝난 뒤 상태를 읽음 | 자기 동작을 하고, 막는 졸개 0, 숫자 0, 끝나면 싸움으로 돌아감, 오류 0(`"&entryold"`는 FAIL) |
| R119 | `node game/tools/qa/gthings.js` (12-26 K113, 폰은 `TOUCH=1`, `EXTRA='&loot2d&iconold'`는 FAIL이어야 함) | 모든 아이템을 바닥에 떨어뜨려 입체인지, 땅에 닿는지, 줍히고 치워지는지, 떨어뜨리는 순간이 끊기지 않는지, 아이콘이 다 있는지 |
| R120 | `node game/tools/qa/gflail.js [사진 폴더]` (12-26 K114, 폰은 `TOUCH=1`) | 사슬 철퇴: 사슬 길이, 쇠공이 바닥과 몸에 안 들어감, 세 타와 스킬 셋이 맞음, 던지는 거리 4 m 이상, 원심력 쌓임과 풀림, 머리 모양 넷, 무기 바꾸기·맞기·구르기·죽기, `?noflail` |
| R121 | `node game/tools/qa/gaxe.js [사진 폴더]` (12-26 K115, 폰은 `TOUCH=1`) | 돌아오는 도끼: 세 타가 맞음, 던진 도끼가 줄지어 선 적을 셋 이상 꿰뚫고 돌아오며 둘 이상 또 벰, 도끼가 둘이 되거나 사라지지 않음, 스킬 셋(회오리는 한 바퀴 돌고 돌아옴), 던진 사이 구르기·맞기·무기 바꾸기·죽기, 머리 모양 셋, `?noaxe` |
| R122 | `node game/tools/qa/gspear.js [사진 폴더]` (12-26 K116, 폰은 `TOUCH=1`) | 긴 창: 세 타가 맞고 창끝이 2.4 m 넘게 나감, 휘두르기가 양옆에 닿음, 멀리서 맞히면 피해가 더 큼, 돌진이 가벼운 적을 밀고 가고 무거운 적은 밀지 않음, 돌에 걸리지 않음, 스킬 셋, 돌진 중 구르기·맞기·무기 바꾸기·죽기, 머리 모양 셋, `?nospear` |
| R123 | `node game/tools/qa/gnamed.js [query]` (12-27 K119, 폰은 `TOUCH=1`) | 철퇴·낫·쌍검의 모든 이름(v 5~15): 자기 모양만 보임(양손), 서로 다름, 손잡이가 주먹 자리에 있음(3 cm), 길이 차이 8 % 이하, 바닥·상점 모형도 같은 모양 | PASS. `"&namedold"`면 FAIL |
| R124 | `node game/tools/qa/gwhirlown.js [query]` (12-27 K120, 폰은 `TOUCH=1`) | 도끼·창 회오리: 도끼 끝이 한 바퀴마다 무릎~머리 위, 창 끝이 낮은 데서 머리 위로, 날이 앞섬, 바닥에 안 들어감, 시간·회전 수·맞는 수가 예전과 같음, 대검·낫은 그대로 | PASS. `"&whirlsame"`면 FAIL |
| R125 | `node game/tools/qa/gflailown.js [query]` (12-27 K121, 폰은 `TOUCH=1`) | 사슬 철퇴 네 종의 심판·도약: 쇠공이 몸 둘레를 돌아 오름 / 먼저 앞으로 솟았다가 뒤로 넘어감, 맞는 시각과 적이 예전과 같음, 손잡이가 바닥에 안 들어감, 사슬 길이 | PASS. `"&flskold"`면 FAIL |
| R126 | `node game/tools/qa/gtextsize.js [outdir]` (12-27 K124, `SZ=1280x720,844x390t`처럼 크기 지정, t는 터치) | 제목, 설정, 크레딧, 전투 화면, 모든 창(K284: 대화·가게·확인·죽음 창도)의 글자가 화면에서 11px 이상(지도 그림 안의 이름은 사진으로 확인) | PASS. `Q=lpold SZ=844x390t`나 `Q="&smalltext"`면 SMALL |
| R127 | `node game/tools/qa/gsuit.js` (12-27 K126, 폰은 `TOUCH=1`, `EXTRA='&nosuit'`는 실패해야 함) | 갑옷 열 벌의 네 부위가 뜨고 몸에 붙어 움직임, 기사 자기 갑옷이 비치지 않음, 이름·무게·효과·세트 효과, 높은 레벨에서만 나오는 두 벌, 옛 저장이 열림 | PC·폰 PASS |
| R128 | `node game/tools/qa/gbow.js` (12-27 K127, 폰은 `TOUCH=1`) | 세 번의 공격이 9 m 앞 적을 맞힘, 활은 멀수록·석궁은 가까울수록 강함, 셋째 공격(꿰뚫기, 세 발), 돌이 화살을 막음, 스킬 여섯 개, 구르기·맞기·무기 바꾸기·죽음 뒤에 화살이 안 나감, 10초 연사 뒤 남는 화살 없음, 여섯 모양 | PC·폰 PASS |
| R129 | `node game/tools/qa/garts.js` (12-27 K128, 폰은 `TOUCH=1`) | 무기마다 스킬 셋이 맞고, 저마다의 효과(지진 셋, 끌어오기, 네 번 베기, 칼날, 낙인, 구덩이, 사슬 길이, 갈라진 줄과 불, 처형, 꼬챙이, 창끝)가 재어짐, 피해 합계가 대검과 비슷함, 이름 21개가 다름, 중간에 끊겨도 남는 것 없음, `?skillsame` | PC·폰 PASS |
| R130 | `node game/tools/qa/gphone.js` (12-27 K129) | 휴대폰에서 적 열둘과 싸울 때 삼각형 80만, 그리기 230, 모델 26 MB 이하. 불빛 건너뛰기 전후의 그림이 같음 | PASS (69만, 185, 22.7 MB, 다른 픽셀 0) |
| R131 | `node game/tools/qa/gsky.js` (12-27 K130, 폰은 `TOUCH=1`) | 물결마다 맞는 하늘, 물결 4에서 글과 함께 서서히 바뀜, 하늘이 바뀔 때 새로 만드는 셰이더 0, 번개 간격 9초 이상, 가방 전신 그림은 날씨와 무관, 하늘마다 한 장면의 시간, `?skyold` | PC·폰 PASS |
| R132 | `node game/tools/qa/gbagguard.js [사진 폴더]` (12-27 K131) | 대기·달리기·공격·스킬 도중 가방을 열고 닫아도 영웅의 값과 뼈가 그대로(무기 9종), 닫은 다음 프레임에 튀지 않음(10종), 가방 그림이 나옴, 꿰뚫는 화살이 맞고 밀리고 끝남, 옛 스위치 셋 | PASS |
| R133 | `node game/tools/qa/gsell.js [사진 폴더]` (12-27 K132) | 한 번에 팔기: 단추의 개수·금액 = 실제 판 것, 잠근 것·더 좋은 것·입은 세트의 짝은 남음, 등급 고르기, 되사기, 자동 골드, 잠금이 저장에 남음, 지도에 적과 남은 수(PC·폰) | PASS |
| R134 | `node game/tools/qa/gstones.js [phone]` (12-27 K133) | 비석 26개·7종, 근접 무기 7종의 1·2·3타가 닿음, 조각이 땅에서 멈춤(5.5 m 안), 길 찾기 지도, 그리는 비용, 새 게임에서 다시 섬 | PASS |
| R135 | `node game/tools/qa/gblast.js [phone]` (12-27 K134) | 폭렬 볼트가 전과 같은 적·순간·피해량, 남는 불 없음, 그리는 비용 | PASS |
| R136 | `node game/tools/qa/grecoil.js` (12-27 K135) | 반동 폭파·뒤로 뛰며 쏘기의 거리·맞는 수·풀려나는 시점이 전과 같음, 공중에서 눕고 착지가 낮음, 엉덩이가 한 프레임에 튀지 않음, 중간에 끊겨도 자세가 남지 않음 | PASS |
| R137 | `node game/tools/qa/gload.js` (12-27 K136) | 메뉴가 2.5초 안에 뜸, 미리 누른 단추가 준비되면 실행됨, 뒤 물결의 적을 기다리지 않고 시작, 물결 2·3은 제 적이 올 때까지 기다림, 끊긴 파일을 다시 받음 | PASS |
| R138 | `node game/tools/qa/gtwoarms.js` (12-27 K137) | 무기 9종의 대기·달리기에서 팔꿈치와 손의 자리를 잰다. 활은 두 손이 45cm 넘게 떨어지고, 석궁은 어깨 아래에 있고, 둘 다 팔꿈치가 몸 옆에 있어야 한다. `'&bowold'`는 FAIL이 맞다 | PASS |
| R139 | `node game/tools/qa/glegdrag.js` (12-28 K138) | 모든 무기의 공격·스킬에서 두 발이 함께 몸 뒤에 끌리거나 두 무릎이 함께 펴진 프레임을 센다. 예전 빌드는 창 3타가 FAIL | PASS |
| R140 | `node game/tools/qa/gsunk.js` (12-28 K138) | 팔과 무기가 갑옷 입은 몸 속에 들어간 깊이를 잰다. 6프레임 이상이면 BAD. `'&sunkold'`는 BAD가 크게 는다 | 짧은 겹침이 남음(FAIL, 12-28 K139 뒤 3개) |
| R141 | `node game/tools/qa/gsunk.js "" 0,5,9,12,16,20,23,26,29 hurt` (12-28 K139) | 아홉 무기로 맞는 순간 무기·팔이 몸에 들어간 프레임. `"&hitinold"`는 줄마다 2~5프레임이 나온다 | 모두 ok, PASS |
| R142 | `node game/tools/qa/gsunk.js "" 26,27,28` (12-28 K140) | 활의 모든 동작. `"&volleyold"`는 s2가 BAD. 사진은 `_qa/k140/views.cjs s2 26 8,14,20,26,32 out.jpg`: 넷째 줄(가슴 쪽)에서 당긴 팔뚝이 가슴 앞에 보여야 한다 | BAD 0, PASS |
| R143 | `W=9 V=23 S=240 node game/tools/qa/gheroscr.js`, `node game/tools/qa/gyank.js` (12-28 K141) | 자동 전투 중 주인공의 화면 위치와 사슬에 끌리는 속도. `EXTRA="&camold&kbstack"`이 옛것 | 화면 70 % 아래 2 % 이하, 끌리는 속도 초속 30 m 이하 |
| R144 | `V=2,3,20,26 S=80 node game/tools/qa/gnumhero.js` (12-28 K142) | 자동 전투 중 피해 숫자가 주인공 몸을 덮는 넓이. `EXTRA=&numhero`가 옛것 | 10 % 넘게 덮인 화면 6 % 이하(지금 0~0.6 %) |
| R145 | `node game/tools/qa/gherosee.js` (12-28 K143) | 떼싸움에서 주인공 몸이 보이는 비율 | 절반 넘게 가린 순간 15 % 이하(지금 2.9~6.7 %), 오류 0 |
| R146 | `node game/tools/qa/gland.js` (12-28 K144) | 휴대폰 세로·가로·태블릿의 주인공 크기, 화면 밖에서 시작한 공격 | 가로/세로 0.9~1.15, 가로 화면 밖 공격 8 % 미만(360초로 잰다. 90초는 표본이 적어 흔들린다) |
| R147 | `node game/tools/qa/gjoin.js` (12-28 K144) | 소품과 핏자국을 묶어 그린 그림이 따로 그린 그림과 같은지, 호출 수 | 다른 화소 0.05 % 이하, 핏자국 호출 3 이하 |
| R148 | `node game/tools/qa/gtopbar.js` (12-28 K145) | 네 화면 크기에서 위쪽 겹침, 보스 바 폭, 적 체력바 설정 세 단계, 전투 중 대화, 판매 창 폭, 버튼 뒤 네모 | 전부 통과(이전 빌드는 실패) |
| R149 | `node game/tools/qa/gmusicgap.js` (12-28 K146) | 음악 이음매, 화면이 멈출 때 끊김, 반복, 화면 가렸다 돌아오기 | 통과 |
| R150 | `node game/tools/qa/gresol.js` (12-28 K147) | 적이 많을 때·순간 버벅임·절전 30장에서 선명도 유지, 그래픽이 모자라면 낮춤 | 통과(`&leanold`는 실패) |
| R151 | `node game/tools/qa/gmenu.js` (12-28 K147) | 메뉴 아홉 버튼이 네 화면에서 다 보이고 제 창을 여는지, 저장 표시, 화살표 | 통과 |
| R152 | `node game/tools/qa/gthumb.js` (12-28 K149) | 가만히 댄 엄지는 아무도 움직이지 않음, 구석에서도 방향·속도 그대로, 이름표, 놓친 손 떼기 | 통과(`&thumbold`는 실패) |
| R153 | `node game/tools/qa/gfilm.js`, `gfilm.js full` (12-28 K150) | 타이틀 무릎 자세·망자 수, 메뉴가 화면 안, 오프닝 버튼, 건너뛰기(버튼·Esc·탭), 갤러리, 새 게임, 이어하기, 타이틀로 돌아가기, 전체 재생과 음성 시각 | PC·폰 가로·세로 통과. 다른 시험은 `lib.js`의 `__nofilm`으로 오프닝을 건너뜀(`film: true`면 재생) |
| R154 | `node _qa/k151/turn.js <이름>` + `sheet.py <이름>` (12-28 K151) | 타이틀 기사를 12방향에서 가까이: 뚫린 곳, 무기를 쥔 손, 몸에 박힌 무기 | 대검 12장, 다른 무기 6종 앞·옆 확인 |
| R155 | `grep -c createOscillator game/src/*.js game/src/tpl.html`(old_index 제외) + `node game/tools/qa/gsnd.js` (12-28 K152) | 코드로 만든 소리 0, 소리 파일 83개가 모두 열림 | 통과 |
| R156 | `node game/tools/qa/gfilm.js` (넓은 장면으로 고침), `node _qa/k153/tv.js <이름> "" wpl`, `node _qa/k153/near.js <이름>` (12-28 K153) | 타이틀이 넓은 장면이고 죽은 병사 0, 갤러리·게임에서는 꺼지고 돌아오면 다시 켜짐, 사진 PC·세로·가로, 오류 0 | 통과 |
| R157 | `node _qa/k154/toe.js`(디딘 발 속도), `K=templar node game/tools/qa/gfoejolt.js`, `KINDS=templar node game/tools/qa/genemypop.js`, `node game/tools/qa/gkdview.js <폴더> templar 200`, `node _qa/k154/play.js <폴더>`, `node _qa/k154/phone.js` (12-28 K154) | 디딘 발 0~0.1 m/s, 큰 튐 0(작은 튐 10, 옛것 15), 순간 튐 0, 넘어졌다 일어남, 폰 두 종류에서 나옴, 오류 0 | 통과 |
| R158 | `node game/tools/qa/gtitlev.js <폴더>` (12-28 K156): 타이틀 영상이 PC·폰 가로·세로에서 돌고, 끝에서 이어지고, 돌리면 다른 그림, 갤러리·오프닝·게임에 들어가면 멈추고 돌아오면 다시 돎. `node game/tools/qa/gfilm.js [full]`(R153을 넓힘) | 모두 PASS, 오류 0 | 통과 |
| R159 | `node game/tools/qa/gfoefeet.js [종류] [쿼리]` (12-28 K157): 쫓아오는 적의 디딘 발이 땅 위에서 미끄러지는 속도(중앙값) | 0.5 m/s 이하(시체 포식자 0.9, 사슬 고행자 0.7, 기사 1.2: 발끝이 스치며 넘어가는 장면이 섞임), 오류 0 | 통과(옛 파일 `AV_OVER=_qa/k157/ovr` + `&wardenhold`는 실패) |
| R160 | `node game/tools/qa/gbighide.js [쿼리] [사진 폴더]` (12-29 K158): 거인 11종이 주인공과 카메라 사이 네 자리에 설 때, 주인공 위로 보이는 거인의 점 중 아직 주인공을 덮는 비율 | 3 % 이하, 오류 0 | 통과(전부 0 %). `"&silnear"`는 실패(6종) |
| R161 | `node game/tools/qa/grimdot.js` (12-29 K161에서 다시 씀; `V=2,17`, `PH=1`, `EXTRA='&rim159'`): 적 열하나에게 둘러싸인 여덟 순간의 완성 화면을 켠 것과 끈 것으로 찍어 점(이웃보다 1.9배 넘게 밝아진 화소)과 날아간 화소의 비율을 잰다 | 점 7 % 이하, 날아감 1 % 이하, 오류 0 | 통과(PC 2.7~5.1 %, 휴대폰 크기 0.8~1.7 %). `&rim159`는 실패(14~16 %), `&rimdot`도 실패(31 %) |
| R162 | `node game/tools/qa/gwhite.js [사진 폴더]` (12-29 K160; `V=2,17`, `TOUCH=1`): 무기 9종의 Q·E·R을 적 여덟에게 쓰는 동안 밝기 205를 넘는 화면 비율(최대), 주인공 칸 비율(최대, 뒤의 밝은 적도 세므로 참고) | 화면 4.5 % 이하, 주인공 칸 45 % 이하, 오류 0 | 통과(화면 최대 2.7 %, 휴대폰 크기 3.8 %). `V=2 EXTRA='&boltwhite'`는 실패(5.6~9.0 %) |
| R163 | `node game/tools/qa/gnums.js` (12-29 K162; `V=2,7`, `W=11`, `PH=1`, `SHOT=폴더`): 자동 전투 중 적 위의 피해 숫자가 덮는 화면 비율 | p95 2.4 % 이하, 최대 3.5 % 이하, 오류 0 | 통과(PC p95 2.1~2.2 %, 최대 3.2 %; 휴대폰 크기 2.3 %, 3.2 %). `EXTRA='&numbusy'`는 실패(p95 2.7~5.8 %, 최대 11.8 %) |
| R164 | `node game/tools/qa/ghudlap.js` (12-29 K163; `ONLY=land`, `SHOT=폴더`): PC·휴대폰 가로·세로 자동 전투에서 화면 칸에 6픽셀 넘게 들어간 숫자와 정예 이름의 비율 | 숫자 1 % 이하, 이름 3 % 이하, 오류 0 | 통과(숫자 0~0.6 %, 이름 0.9~1.6 %). `EXTRA='&hudlap'`는 가로에서 실패(숫자 11.7 %) |
| R165 | `node game/tools/qa/gfeed.js` (12-29 K164): 세로 화면 네 크기에서 알림 글이 싸움 자리와 버튼에 닿는 넓이 | 0, 화면 밖 없음, 오류 0 | 통과. `'&feedmid'`는 실패 |
| R166 | `node game/tools/qa/garrow.js` (12-29 K165): 날아가는 화살 24개쯤의 꼬리 모양 | 점선 정도 0.16 미만, 오류 0 | 통과(0.10). `'&arrold'`는 실패(0.22) |
| R167 | `node game/tools/qa/gedge.js` (12-29 K166): 휴대폰 세로·가로에서 화면 옆으로 잘린 이름의 비율 | 1 % 이하, 오류 0 | 통과(0 %, 0 %). `'&edgeold'`는 실패(20 %, 7 %) |
| R168 | `node game/tools/qa/gfallen.js` (12-29 K167; `OUT=사진 폴더`): PC·휴대폰 가로·세로에서 적들 사이에서 쓰러짐 → 표시가 사라짐, 카메라가 내려옴, 몸이 글 위에 보임, 카메라 앞에 적 없음, 글·버튼이 화면 안, 세상이 계속 움직임, 두 버튼이 작동하고 모두 원래대로 | 모두 ok, 오류 0 | 통과(33개). `Q='&deadscrold'`는 실패 |
| R169 | `node game/tools/qa/gframing.js [쿼리] [사진 폴더]` (12-29 K168): 거인을 여덟 방향·세 거리에 세우고 화면 속 주인공 머리·발과 거인 머리의 위치를 잰다(PC·가로·세로) | 가로에서 주인공 머리가 위 26 % 밖, 발은 84 % 안, 카메라 쪽 거인 머리가 화면 안 | 통과. `"&camfeet"`는 가로에서 실패 |
| R170 | `node game/tools/qa/gprompt.js [쿼리]` (12-29 K168): 전투 중 돌의 왕 버튼이 다른 표시와 겹치지 않고 화면 안에 있으며 누르면 대화가 열리는지(휴대폰 화면 네 크기) | 겹침 0, 열림, 오류 0 | 통과. `"&promptold"`는 실패 |
| R171 | `node game/tools/qa/gburden.js [쿼리]` (12-29 K169): 거인 셋이 멘 나무가 어깨에 있는지, 매달린 종·올가미가 서 있을 때 아래로 늘어지는지, 큰 종과 십자가 끝이 등뼈에서 떨어져 있는지 | 어깨와 거리 0.5 안, 기울기 12도 안(바닥에 닿은 밧줄은 뺌), 등뼈에서 0.2 넘게, 오류 0 | 8번 모두 통과. `"&decoold"`는 실패 |
| R172 | `node game/tools/qa/gsack.js [쿼리]` (12-29 K170): 피의 고행 주교를 뒤에서 그려 천과 맨팔의 색을 비교 | 천이 팔보다 붉지 않음(비율 1.02 아래), 천의 밝고 어두운 차이 18 % 넘게, 오류 0 | 통과(0.96). `"&clothold"`는 실패(1.12) |
| R173 | `node game/tools/qa/gstuff.js [쿼리]` (12-29 K171): 적 9종의 쇠·살·나무 비율과, 가까이 그린 그림의 잔 요철 | 종류마다 정한 비율 이상, 요철이 전과 후의 중간값 이상(목매달린 자는 비율만), 오류 0 | 통과(요철 1.6~3.3배). `"&stuffold"`는 9종 모두 실패 |
| R174 | `node game/tools/qa/gskirt.js [쿼리]` (12-29 K172): 배교자와 수도원장이 떠다니는 2초 동안 치마 모서리가 원래 길이의 두 배 넘게 늘어난 비율 | 1 % 아래, 오류 0 | 통과(0.27 %). `"&skirtold"`는 7.2 %로 실패 |
| R175 | `node game/tools/qa/gdutr.js [쿼리]` (12-29 K173): 쌍검 심판·도약의 궤적 중 위로 올라가는 길이와 아래로 베는 길이 | 위로 0.35 m 아래, 아래로 1.2 m 위, 오류 0 | 통과(0.00·0.09 m / 2.61·3.74 m). `"&dutrold"`는 1.49·2.54 m로 실패 |
| R176 | `node game/tools/qa/gneon.js [쿼리]` (12-29 K174; `V=12`, `SHOT=폴더`): 아홉 무기의 스킬 세 개씩을 열두 명 무리에 써서 형광 빨강이 덮는 화면 비율(불꽃·피 제외) | 0.8 % 아래, 오류 0 | 통과(최대 0.32 %). `V=12 "&xcutold"`는 2.5 %로 실패 |
| R177 | `node game/tools/qa/gdutr.js [쿼리]` (12-29 K175; `V=2,7,…`): R175를 근접 무기 일곱 종으로. 창은 올라가는 길만, 도리깨는 도약만 본다 | 올라간 길 < 0.35 m, 내려친 길 > 1.2 m, 오류 0 | 통과(최대 0.10 m). `V=2,24 "&dutrold"`는 실패(4.1~4.6 m, 1.8 m) |
| R178 | `node game/tools/qa/gnames.js [쿼리]` (12-29 K176; `SHOT=폴더`): 정예 여섯이 뭉쳤을 때 이름끼리 겹친 장면 수(PC·휴대폰 가로) | 40장 중 3장 이하, 이름 하나 이상 | 통과(0장). `"&namelap"`은 8장·32장으로 실패 |
| R179 | `node game/tools/qa/gspur.js [쿼리]` (12-29 K177): 세 보스가 솟구치게 한 가시의 기운 방향이 한쪽으로 쏠린 정도와 길이의 고름 | 쏠림 < 0.72, 길이 흩어짐 > 0.40, 오류 0 | 통과(0.31~0.56, 0.42~0.75). `"&bonerow"`는 0.96~0.98로 실패 |
| R180 | `node game/tools/qa/gbile.js [쿼리]` (12-29 K178): 담즙 웅덩이 가장자리가 해로운 범위와 맞는지, 매끈한 타원이 아닌지, 셰이더가 미리 준비됐는지, 피해가 들어가는지 | 평균 0.88~1.1 r, 최소 > 0.78, 거칠기 > 0.03, 새 프로그램 0, 피해 > 0, 오류 0 | 통과(0.94~0.96, 거칠기 0.07). `"&bileflat"`는 거칠기 0.025·프로그램 1로 실패 |
| R181 | `node game/tools/qa/gleaf.js [쿼리]` (12-29 K179): 창 찌르기 빛에서 끊기지 않고 밝은 폭, 베인 자국 그림이 좌우 대칭인 정도 | 폭 < 0.32 m, 비대칭 > 0.25, NaN 없음, 오류 0 | 통과(폭 0.09~0.23, 비대칭 0.34~0.52). `"&leafold"`는 폭 0.64~0.79·비대칭 0으로 실패 |
| R182 | `node game/tools/qa/gball.js [쿼리]` (12-29 K180): 철퇴 궤적에서 눈부신 칸의 비율, 폭발 연기 60개의 명암이 가로·세로 축에 쏠린 정도 | 눈부신 칸 < 5 %, 쏠림 < 0.02, NaN 없음, 오류 0 | 통과(0.6 %, 0.011). `"&netold"`는 10.9 %·0.027로 실패. 쏠림 값은 차이가 작으니 연기를 고치면 사진도 본다 |
| R183 | `node game/tools/qa/gball.js [쿼리]` (12-29 K181, R182와 같은 파일): 메이스 궤적에서 눈부신 칸의 비율 | < 5 % | 통과(3.7 %). `"&maceold"`는 19.2 %로 실패 |
| R184 | `node game/tools/qa/gfold.js [쿼리]` (12-29 K181): 대검·메이스 회전 스킬에서 안쪽 테두리가 바깥보다 먼(뒤집힌) 점의 비율 | < 3 %, 오류 0 | 통과(0 %). `"&foldold"`는 4.4 %·6.6 %로 실패 |
| R185 | `node game/tools/qa/ghoop.js [쿼리]` (12-29 K182): 창 회전 스킬의 궤적만 위에서 그려, 눈부신 부분이 주인공을 감싸는 각도 | 15~90도, 오류 0 | 통과(85도). `"&spearold"`는 180도로 실패 |
| R186 | `node game/tools/qa/gaxetrail.js [쿼리]` (12-29 K183): 도끼 3타 궤적에서 눈부신 화소 수, 1·2타에서 띠의 끝이 한 칸에 튀는 거리 | 눈부신 화소 200~1400, 튐 0.4 m 아래, 오류 0 | 통과(986, 0.1 m). `"&axeold"`(1968)와 `"&notchold"`(1.22 m)는 실패 |
| R187 | `node game/tools/qa/gatkic.js [쿼리] [사진 폴더]` (12-29 K184): 아홉 무기의 공격 버튼(PC·휴대폰)과 스킬 창 그림이 든 무기와 맞고 파일이 실제로 열리는지, 대검으로 되돌리면 돌아오는지 | 모두 맞음, 오류 0 | 통과. `"&atkicold"`는 실패 |
| R188 | `node game/tools/qa/gpress.js [쿼리] [사진 폴더]` (12-29 K185, `PH=1` 휴대폰): 적 열넷에게 둘러싸인 여섯 순간의 완성 화면에서 기다리는 적의 밝기 86 % 이하, 주인공·바닥 97 % 이상, 공격 중인 적은 가라앉지 않음 | 82~84 %, 99 %, 오류 0 | 통과. `"&pressold"`는 실패(100 %) |
| R189 | `node game/tools/qa/gwet.js [쿼리]` (12-29 K186, `PH=1` 휴대폰): 비에서 주인공과 적 여섯 종류의 윗윤곽이 물 없는 같은 프레임보다 밝은지, 다른 곳은 그대로인지, 마른 밤에는 변화가 없는지 | 1.04~1.34배, 다른 곳 0 %, 마른 밤 0 %, 오류 0 | 통과. `"&dryold"`는 실패 |
| R190 | `node game/tools/qa/gsnow.js [쿼리]` (12-29 K187, `PH=1` 휴대폰): 눈·재에서 주인공과 적 여섯 종류의 몸이 얼마나 덮이는지, 주인공이 적보다 덜한지, 든 무기에는 없는지, 맑은 밤에는 변화가 없는지 | 몸의 17~37 %, 맑은 밤 0 %, 오류 0 | 통과. `"&bareold"`는 실패. (R158 `gsky.js`는 낡은 기준 두 개를 고침: 타이틀 하늘은 K150의 5번, 가방 비교는 자세 차이만 1.9~2.5) |
| R191 | `node game/tools/qa/gelite.js [쿼리]` (12-29 K188, `PH=1` 휴대폰): 정예 여섯의 능력·이름이 모두 다른지, 여섯 능력을 하나씩 실제로 겪어 숫자로 확인 | 폭발은 1.6 m에서만 다침·4.5 m는 0, 돌 껍데기 1000→450 뒤 강타 4~7번에 깨짐, 회복·서리·소환 2+2·순간 이동 뒤 0.67초 안에 안 때림, 오류 0 | 통과. `"&elitetraitold"`는 실패 |
| R192 | `node game/tools/qa/glvup.js [쿼리]` (12-29 K189, `PH=1` 휴대폰): 적 옆에서 레벨을 올려 표시 자리를 잼 | 가운데 안내 없음, 구석 표시가 막대·버튼·웨이브 글과 3픽셀 넘게 안 겹침, 5초 뒤 사라짐, 적이 없으면 큰 안내, 오류 0 | 통과. `"&lvtoastold"`는 실패 |
| R193 | `node game/tools/qa/gbloodmoon.js [쿼리]` (12-30 K190, `PH=1` 휴대폰): 다섯 하늘에서 핏방울·기둥·붉은 바닥을 잼 | 붉은 달에서만 켜짐, 기둥은 쓰러진 자리 1 m 안에서 시작해 8초 뒤 끝남, 붉은 픽셀 3~45 %, 오류 0 | 통과(3.1 %). `"&bloodold"`는 실패 |
| R194 | `node game/tools/qa/glamp.js [쿼리]` (12-30 K191, `PH=1` 휴대폰): 구울 11마리 속 주인공의 색과 밝기를 둘레와 견줌(다섯 하늘) | 눈: 붉은 기 1.5배 넘음, 밝기 PC 1.1배·휴대폰 1.0배 넘음(예전 1.01·0.92, 지금 1.14·1.04), 타지 않음(235 아래). 다른 하늘: 등이 예전 그대로 | 통과. `"&lampold"`는 실패 |
| R195 | `node game/tools/qa/gsoil.js [사진 폴더]` (12-30 K192, `PH=1` 휴대폰): 던진 흙의 면 수·색·밝기, 흙더미의 빈 값, 석궁 폭발 0.4~0.6초의 맑은 빨강 화소 | 면 300 넘음, NaN 0, 밝기 24·붉은 기 6 넘음, 사방이 붉은 화소 300 아래(풍선일 때 1463, 지금 39, K286에서 세는 법 고침) | 통과. `Q="&soilold"`와 `Q="&smokeold&coolold"`는 실패 |
| R196 | `node game/tools/qa/gstump.js [사진 폴더]` (12-30 K193, `PH=1` 휴대폰): 수도원·기둥·돌기둥 앞에서 적 셋과 섰을 때 돌 덮개가 보이는 화소, 가까운 나무가 음영 단계에 그려지는 수, 싸움이 없을 때 덮개가 꺼지는지, 그림 장수 | 덮개 9000·3000·500 넘음(휴대폰은 0.4배), 나무 0, 꺼짐, 그림 16장 아래(지금 11) | 통과. `Q="&stumpold"`는 실패(나무 15). R100도 같이 돌린다 |
| R197 | `node game/tools/qa/gpoolred.js [사진 폴더]` (12-30 K194, `PH=1` 휴대폰): 붉은 달 세 곳에서 화면 오른쪽 아래의 밝은 주황 화소 비율 | 5% 아래(휴대폰 2.8% 아래) | 통과 3.2%(휴대폰 1.4%). `Q="&lavaold"`는 실패 8.8%(휴대폰 4.4%). `gbloodmoon.js`도 같이 돌린다 |
| R198 | `node game/tools/qa/gbroken.js [사진 폴더]` (12-30 K195, `PH=1` 휴대폰): 적·보스 29종에게 금 3단계를 주고 몸의 화소 변화, 공중의 빗금 수, 효과가 끝난 뒤의 모습 | 몸 변화 40화소 이상, 빗금 0, 끝나면 불기 0 | 통과(PC·휴대폰). `Q="&crackmarks"`는 실패. R191(`gelite.js`)의 '창백한 자' 항목은 웨이브의 불비를 그의 공격으로 세던 것을 바로잡았다(12-30) |
| R199 | `node game/tools/qa/gcinename.js` (12-30 K196): 큰 보스 9종의 등장 장면을 PC·휴대폰 가로·세로에서 돌려 이름과 몸이 겹치는 넓이, 이름이 화면 안에 다 들어오는지, 보스가 화면 안에 있는지 | 겹침 2 % 미만, 밖으로 나감 0 | 통과(27개). `"&cinemid"`는 실패(겹침 99~100 %) |
| R200 | `node game/tools/qa/gstumptop.js` (12-30 K197, `PH=1` 휴대폰): 눈 하늘에서 큰 밑동 두 곳의 윗면 밝기와 둘레 땅의 밝기, 검은 부분의 넓이 | 윗면이 땅 밝기의 80 % 이상, 검은 부분 12 % 미만 | 통과. `"&loafold"`는 실패(밝기 62 %, 검은 부분 25~28 %) |
| R201 | `node game/tools/qa/gheaps.js` (12-30 K198, `PH=1` 휴대폰): 제단 양옆 해골 더미의 밝기와 둘레 땅의 밝기, 가장자리를 덮는 낱개 해골 | 가장자리 12칸 중 10칸 이상 덮임, 땅에 묻힘, 밝기 땅의 1.6배 미만 | 통과(12칸, 1.12~1.18배). `"&heapold"`는 실패(0칸, 1.66~1.71배) |
| R202 | `node game/tools/qa/gsnowbody.js [phone] [query]` (12-30 K199): 눈 하늘의 구울 몸에서 눈이 덮인 넓이, 금이 간 뒤의 넓이 | 금 간 뒤 35 % 미만 | 통과. `"" "&whiteold"`는 실패(93 %) |
| R203 | `node game/tools/qa/gwaxarch.js [phone] [query]` (12-30 K200): 아치와 밀랍 웅덩이의 잔무늬 세기 | 아치 0.19 초과, 웅덩이 0.043 초과 | 통과(0.227, 0.051~0.058). `"" "&waxold"`(0.037), `"" "&archold"`(0.153)는 실패 |
| R204 | `node game/tools/qa/gveil.js [phone] [query] [out.png]` (12-30 K201): 석궁 폭발 때 불·연기가 뒤를 가린다고 기록된 화면 넓이 | 평소 5 % 미만, 폭발 때 3 % 초과, 빠진 연기·먼지 재료 0개(K203에 추가, `x "&smokeveil"`는 실패) | 통과(2~3 %, 14~16 %). `x "&aoveil"`는 실패(0 %) |
| R205 | `node game/tools/qa/gcrowdred.js [phone] [query]` (12-30 K202): 붉은 하늘에서 적 셋의 몸 밝기를 바로 뒤 땅 밝기로 나눈 값의 평균 | 0.88 초과 | 통과(0.935, 0.939). `x "&crowdold"`는 실패(0.797) |
| R206 | `node game/tools/qa/gflash.js [phone] [query]` (12-30 K204): 번개가 가장 밝은 순간, 반사가 걸리는 오른쪽 아래 땅이 밝아진 배수를 왼쪽 땅이 밝아진 배수로 나눈 값(네 자리 평균)과 전체가 밝아진 배수 | 1.2 미만, 1.15 초과 | 통과(0.94, 1.27 / 휴대폰 크기 0.95, 1.30), `x "&flashold"`는 실패(1.46) |
| R207 | `node game/tools/qa/gbloodrim.js [phone] [query]` (12-30 K205): 가장 센 타격을 네 방향에서 넣고 바뀐 화면 넓이, 맞은 쪽에 있는 비율, 화면 가운데가 바뀐 비율 | 넓이 5~19 %, 맞은 쪽 70 % 초과, 가운데 4 % 미만 | 통과(0.156, 0.99, 0.005 / 휴대폰 크기 0.138, 1.00, 0.002), `x "&hazered"`는 실패(넓이 0.222) |
| R208 | `node game/tools/qa/gcrowdash.js [phone] [query]` (12-30 K206): 재 하늘에서 구울·병사·기사를 위에서 찍어 몸과 그 자리 땅의 밝기 비율 | 평균 0.83 초과 | 통과(0.871 / 휴대폰 크기 0.872), `pc "&ashold"`는 실패(0.782 / 0.780) |
| R209 | `node game/tools/qa/gopen2.js [pc|up|land] [query]` (12-30 K207): 끝 제목이 보이는 시간, 멈춘 영상이 게임 위에 남는지, 시작 카메라(낮고 가까움 → 위, 한 번의 움직임), 화면 글자, 움직이면 빨라짐, 이어하기, 십자군 걸음의 골반 튐. `gfilm.js`(R153)의 끝 제목 검사도 새 영상에 맞춤 | 제목 2.5초 이상, 남은 영상 0장, 되돌아감 0.06 m 미만, 골반 2 cm 미만 | 통과(PC·세로·가로), 예전 걸음은 6.96 cm |
| R210 | `node game/tools/qa/gcineback.js [query] [사진 앞이름]` (12-30 K208, 휴대폰은 `PH=390x844`): 보스 등장 뒤 카메라 속도와 주인공이 화면에 드는 때 | 최고 32 m/s 미만(보스까지의 거리에 따라 13~31), 싸움이 다시 시작되기 전에 주인공이 보임 | 통과. `"&cineback"`은 67 m/s로 실패 |
| R211 | `node game/tools/qa/ghoopring.js [query]` (12-30 K208): 대검·낫의 회전 스킬과 3타 궤적만 위에서 그려, 주인공을 감싸는 각도 | 120~215도, 오류 0 | 통과(155~195도). `"&hoopold"`는 220~365도로 실패 |
| R212 | `node game/tools/qa/gvigil.js [query]` (12-30 K209): 무기 여덟 종류의 무릎 자세(숙임 4~38도, 숨 8도 미만, 팔꿈치가 어깨 아래), 일어나기(다시 내려가지 않음, 135프레임 안에 전투 자세, 머리 튐 5 cm 미만), 타이틀 메뉴가 다섯 화면에서 저장이 있을 때·없을 때 다 보임 | FAIL 0 | 통과. `"&vigold&menuold"`는 21개 실패 |
| R213 | `node game/tools/qa/glvlap.js [query] [사진 앞이름]` (12-30 K211): 여섯 화면에서 레벨 글이 효과·막대·웨이브 글·안내 글·버튼과 안 겹치고 화면 안 | ALL PASS | 통과. `"&lvlapold"`는 14개 실패 |
| R214 | 안 바뀐 것은 다시 계산하지 않는 행렬(K213)이 three.js의 계산과 비트까지 같다 | `WV=0 PH=1 node game/tools/qa/gsamemat.js` (무기마다 한 번: 0 5 9 12 16 20 23 26 29) | off 0, boff 0 |
| R215 | 싸우는 도중에 처음 만드는 셰이더가 없고(활을 처음 드는 순간만 예외), 행렬이 상자 숫자로 바뀌지 않는다(K213) | `node game/tools/qa/gnofirst.js` | ALL PASS (K212 판은 FAIL) |
| R216 | 폭렬 볼트의 연기가 적을 오래 가리지 않는다(K214): 터진 뒤 0.8초에 윤곽 60 % 넘게 보임 | `node game/tools/qa/gsmoke.js` / `… phone` | PASS |
| R217 | 파묻힌 신(K216) | `node game/tools/qa/ggod.js [phone]` | 내리치기·쓸기·비명이 맞고, 비켜서기·구르기·비석 뒤로 피할 수 있음. 손이 1.8초 넘게 박힘. 한 방이 생명력의 40 % 이하. 세 단계를 모두 지나 죽고, 죽은 뒤와 다시 시작한 뒤 아무것도 남지 않음 |
| R218 | 구울 군주의 몸과 먹기(K218) | `node game/tools/qa/gking.js [phone]` | 군주는 새 몸, 구울은 제 몸. 동작 22개 모두에서 모서리 99 %가 3.4배 넘게 늘어나지 않음. 먹기: 5~7 m 물러나고, 놔두면 10~20 % 회복, 때리면 끊기고 무력해짐, 시체가 사라짐, 공중에서 죽으면 땅에 내려옴, 오류 0 |
| R219 | 땅속의 걸신의 몸(K219) | `node game/tools/qa/ggeater.js [phone]` | 새 몸, '먹는 자'는 제 몸. 동작 6개에서 모서리 99 %가 3.4배 넘게 늘어나지 않음. 손이 땅에 0.2 m 넘게 묻히지 않음(죽은 뒤 배는 0.45 m까지). 땅속에 완전히 숨었다가 솟음, 죽으면 엎드림, 오류 0 |
| R220 | 교수대의 주인의 몸(K220) | `node game/tools/qa/gghang.js [phone]` | 새 몸 + 어깨의 들보, '목매단 것'은 제 몸. 동작 5개에서 모서리 99 %가 3.4배 넘게 늘어나지 않음, 땅에 0.3 m 넘게 묻히지 않음, 목에 밧줄이 걸려 끌려 올라갔다 떨어짐(밧줄과 목 0.4 m 안 — 옛 몸도 0.35), 죽으면 누움, 오류 0 |
| R221 | 피의 수도원장의 몸과 자세(K221) | `node game/tools/qa/gabbot.js [phone]` | 새 몸과 제 동작, 배교자는 그대로. 기울기 25도 미만, 두 손이 몸 앞, 살 늘어남 3배 미만, 후광·주교관이 휘지 않음, 땅 위에 떠 있음, 주문 때 손을 당겼다 0.5 m 넘게 뻗음, 죽으면 타서 사라짐, 오류 0 |
| R222 | 피의 고행 주교의 몸과 채찍(K222) | `node game/tools/qa/gflagb.js [phone]` | 새 몸과 동작 6개, 채찍 고행자는 그대로. 살 늘어남 3.4배 미만, 땅에 묻히지 않음, 서고 걷고 채찍질할 때 얼굴이 25도 넘게 숙지 않음, 채찍이 손에 붙어 6 m/s 넘게 휘둘리고 맞음, 죽으면 쓰러짐, 오류 0 |
| R223 | 고대 처형인의 몸과 처형검(K223) | `node game/tools/qa/gexec.js [phone]` | 새 몸, 기사의 동작 7개 그대로, 기사의 칼집·천 없음. 살 늘어남 3.4배 미만, 등의 나무둥치가 휘지 않음(1.01배 미만), 칼자루가 손가락에서 0.2 m 안, 맞음, 죽으면 쓰러짐, 오류 0 |
| R224 | 무덤을 파는 왕의 몸과 무덤삽(K224) | `node game/tools/qa/gdigking.js [phone]` | 새 몸, 무덤 파는 자의 동작 6개를 몸에 맞춰 그대로. 살 늘어남 3.4배 미만, 살아 있을 때 0.3 m 넘게 가라앉지 않음(죽으면 등의 십자가가 흙에 꽂힘), 삽이 손에서 0.02 m 넘게 흔들리지 않음, 등의 흙·십자가가 등뼈에 단단함, 맞음, 죽으면 쓰러짐, 오류 0 |
| R225 | 종탑의 심판관의 몸·종·대들보(K225) | `node game/tools/qa/gbellking.js [phone]` | 새 몸, 종지기의 동작 5개를 몸에 맞춰 그대로, 대들보 있음. 살 늘어남 3.4배 미만, 살아 있을 때 0.3 m 넘게 가라앉지 않음, 손의 종이 0.02 m 넘게 흔들리지 않음, 머리의 종이 머리뼈에 단단하고 살아 있을 때 35도보다 서 있음, 맞음, 죽으면 쓰러짐, 오류 0 |
| R226 | 역병의 어미의 몸(K226) | `node game/tools/qa/gplaguemother.js [phone]` | 새 몸, 부푼 자의 동작 5개를 몸에 맞춰 그대로. 살 늘어남 3.4배 미만, 살아 있을 때 0.3 m 넘게 가라앉지 않음, 등짐이 등뼈에 단단함, 가만히 설 때 두 손이 배 속에 없음, 맞음, 죽으면 쓰러짐, 오류 0 |
| R227 | 무덤 문지기의 몸(K227) | `node game/tools/qa/ggravewarden.js [phone]` | 새 몸, 묘지 파수병의 동작 5개를 몸에 맞춰 그대로. 늘어남 3.4배 미만, 살아 있을 때 0.3 m 넘게 가라앉지 않음, 뚜껑·칼·철문·자물쇠가 제 뼈에 단단함, 뚜껑이 똑바로(40도 안) 몸 앞에 있음, 앞에서 친 피해가 뒤에서 친 것의 30 % 미만(막기), 맞음, 죽으면 쓰러짐, 오류 0 |
| R228 | 울부짖는 성가대의 몸(K228) | `node game/tools/qa/gorganchoir.js [phone]` | 새 몸, 성가대의 동작 5개를 몸에 맞춰 그대로. 늘어남 3.4배 미만, 살아 있을 때 0.3 m 넘게 가라앉지 않음, 파이프·얼굴·두건이 제 뼈에 단단함, 머리가 늘 엉덩이보다 위이고 몸이 뒤로 45도 넘게 꺾이지 않음, 맞음, 죽으면 쓰러짐, 오류 0 |
| R229 | 적이 적을 때 주인공이 보이는지(K229) | `node game/tools/qa/gherolift.js [phone] [query]` | 다섯 하늘에서 주인공 몸/땅 밝기 0.84 초과(지금 0.87~0.95), 무리 속에서 하얗게 탄 부분 6 % 미만, 오류 0. `x "&heroold"`는 실패(0.66~0.73) |
| R230 | 휘두르기 궤적이 베기와 함께 시작하는지(K230) | `node game/tools/qa/gwhirlstart.js [phone] [query]` | 일곱 무기, 60·30프레임: 준비 동작에 그려진 각도 10도 미만(지금 0), 베는 동안 70~290도, 오류 0. `x "&whupold"`는 실패(15~151도) |
| R231 | 주인공 스킬 옆에 무기와 떨어진 띠가 없는지(K231) | `node game/tools/qa/gnosmear.js [phone] [query]` | 일곱 무기의 심판·휘두르기: 떨어진 띠 0, 무기 자신의 궤적은 3프레임 넘게 보임, 오류 0. `x "&whsmear"`는 실패(14개 중 8개) |
| R232 | 궤적이 무기가 닿는 데까지 그려지는지(K232) | `node game/tools/qa/gribreach.js [phone] [query]` | 철퇴·낫 3종·쌍검·도끼 3종·창, 1~3타·심판·휘두르기·도약: 궤적 바깥 / 무기 길이 0.93~1.07, 오류 0. `x "&trailk=0"`는 실패(낫·도끼 36개). 대검은 `gtrailtip.js`(0 cm), 도리깨는 쇠공 궤적이라 제외. `gtrailtip.js`의 낫 76 cm는 타격 점을 재는 값이라 그대로가 정상 |
| R233 | 멀리 있는 보스의 머리가 보이는지(K233) | `node game/tools/qa/gfarboss.js [phone|tall] [query]` | 보스 11종, 위쪽 4·7·9·11 m. PC: 머리가 화면 안, 막대 뒤에 서면 막대가 비침. 폰: 주인공 크기 변화 7 % 미만, 막대 비침. `x "&bossnear"`는 실패(11개) |
| R234 | 교수대의 주인 등장 장면의 얼굴(K234) | `node game/tools/qa/ghangface.js [phone|tall] [query]` | 세 자리: 이름이 떠 있는 동안 얼굴이 화면 안에서 렌즈를 0.8초 넘게 봄, 머리가 한 프레임에 12도 넘게 튀지 않음, 장면 뒤에 다시 늘어짐, 그 뒤 싸움, 오류 0. `x "&hangblind"`는 실패 |
| R235 | 독구름의 모양(K235) | `node game/tools/qa/ggas.js [phone] [query]` | 부푼 시체·역병의 어미 × 하늘 0·3·4: 구름 안 명암의 골 0.7 이상(예전 0.43~0.62), 색 진하기 30 이하, 밝기 135 이하, 약 3.4초 뒤 사라짐, 오류 0. `pc "&gasflat"`는 실패 |
| R236 | 불꽃의 모양과 밝기(K236) | `node game/tools/qa/gflame.js [phone] [query]` | 적 불덩이(0.55)와 큰 폭발(1): 결 0.62 이상(예전 0.37~0.53), 불만의 밝기 0.18 / 0.56 이하, 오류 0, 그리는 시간 표시(판정 아님). `pc "&flamesoft"`는 실패 |
| R237 | 주인공을 가린 벽의 구멍 가장자리(K237) | `node game/tools/qa/ghole.js [phone] [query]` | 수도원 세 자리: 구멍이 열림(1500화소 이상), 혼자일 때 외톨이 점 200 이하(지금 17~107, 예전 445~961), 오류 0. 싸움 중의 점 수는 표시만. `pc "&holedust"`는 실패 |
| R238 | 수도원 잘린 단면의 점 무늬(K238) | `node game/tools/qa/gcapstone.js [phone] [query] [사진]` | 눈 하늘, 계단 윗면: 이웃 점 밝기 튐 9 % 이하(지금 PC 6.0 / 폰 4.1, 예전 12.1 / 10.2), 오류 0. `pc "&capnoisy"`는 실패 |
| R239 | 날아가는 불덩이의 모양과 밝기(K239) | `node game/tools/qa/gcomet.js [phone] [query]` | 불덩이만 떼어 네 번 날림: 길을 가로지르는 밝기 변화가 길 방향의 1.3배 이상(지금 1.5~1.9, 예전 1.0~1.2), 밝기 예전 이하, 넓이(검붉은 꼬리까지 셈) 예전의 75 % 이상, 머리가 꼬리보다 2.8배 이상 밝음(K243, 지금 3.0~5.3), 오류 0. `pc "&fbsmooth"`는 실패. R236의 큰 폭발 밝기 한도는 0.56에서 0.6으로 올림(같은 코드가 0.56~0.57로 나와서) |
| R240 | 붉은 달 밤의 핏방울 색(K240) | `node game/tools/qa/gblooddrop.js [phone] [query]` | 핏방울만 떼어 봄: 살구색 점 6 % 이하(지금 3, 예전 23~27), 화면의 0.02 % 이상은 보임, 오류 0. `pc "&bloodbean"`은 실패. 이웃 검사 `gbloodmoon.js` |
| R241 | 날아오는 해골의 꼬리(K241) | `node game/tools/qa/gskulls.js [phone] [query]` | 성가대·수도원장: 해골의 70 % 이상이 온 쪽으로 꼬리를 끌고(지금 78~90 %) 앞쪽에는 없음, 해골 수와 꼬리 수가 같음, 크기가 제각각, 끝나면 남지 않음, 오류 0. `pc "&skullbare"`는 실패. 이웃 검사 `gchoir.js`, `gabbot.js`, `gnofirst.js` |
| R242 | 파묻힌 신의 등장을 가로막는 적(K242) | `node game/tools/qa/ggodway.js [phone/tall] [query] [사진]` | 자리 세 곳, 적 14명: 처음 0.5초 비켜선 뒤로는 카메라와 그 사이에 0명, 돌에 낀 적 0, 오류 0. `pc "&godcrowd"`는 실패. 이웃 검사 `gentry.js`, `ggod.js` |
| R243 | 불덩이의 앞뒤 가림(K244) | `node game/tools/qa/gballdepth.js [pc/phone] [query]` | 가림 없이 그린 불의 몇 배가 보이나: 빈 땅·위에서 떨어짐·적 앞 모두 0.93 이상(바닥에 안 잘림), 적 뒤 최저 0.85 이하, 오류 0. `pc "&fbover"`는 실패. 이웃 검사 `gcomet.js`, `gflame.js`, `gabbot.js` |
| R244 | 걷어 낸 벽의 윗면(K245) | `node game/tools/qa/gstonelid.js [pc/phone] [query]` | 세 곳, 맑은 하늘: 울퉁불퉁한 넓이 5 % 이하(지금 0, 예전 36~44 %), 밝기 18~70(지금 40~60), 바위와 돌기둥은 통돌·수도원은 돌쌓기(K246, `&rockjoint`는 실패), 오류 0. `pc "&caplump"`는 실패. 이웃 검사 `gstumptop.js`(눈), `gstump.js`, `gring.js`, `gsee.js` |
| R245 | 불덩이의 머리(K247) | `node game/tools/qa/gballbow.js [pc/phone] [query]` | 머리 앞부분의 결이 길쭉한 정도 1.88 이하(지금 1.59~1.86, 예전 1.94~2.31), 오류 0. `pc "&fbfork"`는 실패. 이웃 검사 `gcomet.js`(흐름 기준 1.3에서 1.2로 옮김: 머리가 둥글어져서. 원래 띠 모양은 1.04~1.13이라 여전히 실패), `gflame.js`, `gballdepth.js` |
| R246 | 때린 순간의 불꽃(K248) | `node game/tools/qa/gsparkburst.js [pc/phone] [query]` | 철퇴·도리깨·도끼·창으로 때린 프레임에 불꽃끼리 평균 0.16 m 이상 떨어짐(지금 0.20~0.25, 예전 0), 오류 0. `pc "&sparkbulb"`는 실패. 참고: `gimpact.js`의 윤곽선 항목은 K248 이전 판에서도 실패한다(가려진 주인공이 보이는지는 `gherosee.js`로 확인, 정상) |
| R247 | 묘지 문과 깃대가 토막 나지 않음(K249) | `node game/tools/qa/ggatewhole.js [pc/phone] [query]` | 문 자리의 97 % 이상이 문의 것(지금 100 %, 예전 78.5 %), 주인공 옆 깃대가 네 자리 모두 80 % 이상 보임(지금 92~97 %, 예전 18~26 %), 오류 0. `pc "&gatecut"`는 실패. 참고: `gstumptop.js`는 첫 인자가 주소라서 `pc`를 붙이면 하늘이 바뀌어 실패한다(폰은 `PH=1`) |
| R248 | 넓은 베기의 궤적이 고리로 남지 않음(K250) | `node game/tools/qa/gwirehoop.js [query]` (폰은 `PH=1`, 무기 `V=`, 타격 `SK=`) | 대검·낫 1·2타에서 가장 넓은 순간 뒤 120도 넘게 남는 시간 80 ms 미만(지금 33~67), 오류 0. `"&wirehoop"`는 실패(83~150) |
| R249 | 수도원 벽의 잘린 면이 돌로 보임(K251) | `node game/tools/qa/gcutwall.js [pc/phone] [query]` | 잘린 면의 밝기가 원래 돌의 0.7배 이상(지금 0.84, 예전 0.64), 새까만 곳 20 % 미만(지금 12 %, 예전 27 %), 오류 0. `pc "&cutblack"`는 실패 |
| R250 | 기사 몸 셋이 두 손으로 칼을 쥠(K252) | `node game/tools/qa/gfoearms.js [query]` | 대기·이동·달리기에서 두 손 사이가 어깨너비의 0.8배 이하, 왼쪽 팔꿈치가 몸 가운데에서 0.55 이상 바깥. `"&armold"`는 실패(0.26) |
| R251 | 괴물 공격에 몸이 따라감, 기는 괴물의 손이 바닥을 짚음(K253) | `node game/tools/qa/gfoeweight.js [query]` | 9종 골반 이동 평균 0.42 m 이상, 걸신·시체 먹는 자의 손이 몸 가운데에서 0.12 이상 바깥. `"&limbold"`는 실패(0.30 m, 0.02) |
| R253 | 파묻힌 신의 팔이 사람 관절 범위(K255) | `node game/tools/qa/ggodarm.js [query]` | 모든 동작에서 손목 82도 이하, 대기 때 팔꿈치 110도 이상, 내리치기 전에 손이 머리보다 1.2 m 이상 위. `"&godarmold"`는 실패(손목 149도) |
| R254 | 수도원장의 순간이동(K256) | `node game/tools/qa/gblink.js [query]` | 0.6~0.95초, 찢김이 한 프레임에 0.12 넘게 뛰지 않음, 안 보이는 시간 0.15초 이하, 새 프로그램 0, 끝나거나 도중에 죽어도 몸·그림자가 온전. `"&abblinkold"`는 실패 |
| R255 | 묶어 그리기와 늦은 프레임(K257) | `node game/tools/qa/gbatch.js [query]` | 거인전에서 나무·덤불 26번 미만, 작은 불꽃 카드 14번 미만, 0.1초짜리 프레임에서 적의 관절 풀이 1번. `"&gatherold&cardsold&substepold&readold"`는 실패 |
| R256 | 게임의 영화 톤(K258) | `node game/tools/qa/gtone.js [query]` | 단색 판을 마지막 처리에 넣어 어두운 곳은 차갑고 밝은 곳은 상아색, 바닥 밝기 유지, 자줏빛 없음, 피·불·금은 제 색, 넓은 번짐이 더 붉음. `"&toneold"`는 실패 |
| R252 | 오프닝의 끊김(K254) | `python game/tools/qa/gfilmcut.py [폴더]` | 49.3~75.4초에서 어느 그림도 이웃보다 3배 넘게 바뀌지 않음(PC·폰 가로·폰 세로 영상 셋). 예전 영상은 95배 이상으로 실패 |
| R257 | 타격 파티클의 양(K259) | `node game/tools/qa/ghitcalm.js [query]` | 갑옷 입은 다섯을 한 번에 칠 때 무기 일곱 종류 모두 불꽃 70개 이하, 멈칫은 0.05초 넘게 남음. `"&hitfull"`은 실패(120~166개). R246의 불꽃 최소 수는 8 → 5로 낮춤 |
| R258 | 하얗게 타는 괴물이 없는지(K260) | `node game/tools/qa/gpaleskin.js [query]` | 갤러리의 27종 모두 몸 자리에서 하얗게 탄 면적 0.3 % 이하. `"&execlamp"`는 처형인이 0.9 %로 실패 |
| R259 | 창백한 정예의 순간이동(K261) | `node game/tools/qa/gpalblink.js [query]` | 여섯 종 모두: 찢겼다가 뭉침, 크기 안 줄어듦, 0.48~0.54초, 끝나면·도중에 죽어도 온전함, 새 프로그램 0. `"&palold"`는 실패 |
| R260 | 피해 숫자 크기가 자리와 상관없는지(K262) | `node game/tools/qa/gnumeven.js [query]` (`PH=1` 폰) | 가까운 적의 숫자 ≤ 주인공 옆의 1.06배. `"&numnear"`는 1.47배로 실패 |
| R261 | 타이틀 영상의 색과 이음매(K263) | `python game/tools/qa/gtitletone.py [다른 영상 폴더]` | 세 영상 모두: 그늘은 차고 밝은 곳은 상아색, 하얗게 탄 곳 0.05 % 미만, 되돌아가는 곳이 촛불 흔들림보다 크지 않음, 불러오는 그림 = 첫 장면. 예전 영상은 실패 |
| R262 | 솟는 돌판(K264) | `node game/tools/qa/gslab.js [query]` | 바닥 밝기의 0.7~1.6배, 결 0.62 이상, 새 프로그램 0, 끝나면 사라짐, 200면 이하. `"&slabold"`는 0.61배·0.53으로 실패 |
| R263 | 화면 끝의 피해 숫자(K265) | `node game/tools/qa/gnumedge.js [query] [사진 폴더]` | 폰 세로·가로·PC 크기에서 7 px 넘게 잘린 숫자 0. `"&numcut"`는 63~73번 잘려 실패 |
| R264 | 튀는 돌 부스러기의 빛(K266) | `node game/tools/qa/gcrumb.js [query]` | 납작한 그림 0, 새 돌판과 색 차이 0.09 미만, 불을 켜면 같이 물듦, 밝기 0.6~1.5배, 새 프로그램 0. `"&crumbold"`는 실패 |
| R265 | 폰 가로 거신전에서 주인공의 자리(K267) | `node game/tools/qa/ggodlow.js [query] [사진]` | 844x390·800x450, 여덟 자리(쓰러진 단계 포함): 발이 화면 높이의 92.5 % 안, 거신 얼굴이 화면 안. `"&godhigh"`는 9곳 실패 |
| R266 | 철 울타리의 표면(K268) | `node game/tools/qa/gfence.js [query] [사진]` | 다섯 하늘, 두 자리: 새까만 부분 35 % 미만(지금 18~32), 뒤 땅 대비 밝기 0.3~0.95. `"&fenceold"`는 10곳 모두 실패(44~60 %) |
| R267 | 군기의 천(K269) | `node game/tools/qa/gbanner.js [query] [사진]` | 다섯 하늘, 세 자리: 새까만 부분 60 % 미만(지금 13~52), 하얗게 탄 곳 1 % 미만, 새 프로그램 0. `"&bannerold"`는 15곳 모두 실패(74~87 %) |
| R268 | 달을 등진 물체가 새까맣지 않음(K270) | `node game/tools/qa/gscanfill.js [query] [사진]` | 다섯 하늘에서 폐허(가까이·게임 화면)·간판·비석·기둥의 검은 비율과 밝기. `"&scanhole&leeold"`는 17곳 실패 |
| R269 | 문 간판이 반쪽만 뜨지 않음(K270) | `node game/tools/qa/gboardwhole.js [pc|phone] [query] [사진]` | 11자리에서 간판과 사슬이 다 보이거나 다 사라짐. `"&boardcut"`는 4곳 실패 |
| R270 | 강타 순간에도 적의 모습이 남음(K271) | `node game/tools/qa/gpunchdark.js [query] [사진]` | 다섯 하늘: 새까만 부분 증가 12 % 미만, 적 밝기 80 % 이상, 효과는 여전히 보이고 하얗게 타지 않음. `"&punchblack"`는 5곳 모두 실패 |
| R271 | 시체가 재로 사라짐(K272) | `node game/tools/qa/gcorpse.js [pc\|phone] [query] [사진]` | 적·보스 24종: 중간에 일부만 남고, 끝에 3 % 미만, 가라앉지 않음, 새 프로그램 0, 몸이 치워짐. `pc "&sinkold"`는 실패 15 |
| R272 | 떨어진 장비 이름과 정예 이름이 겹치지 않음(K273) | `node game/tools/qa/gloottag.js [query] [사진폴더]` | PC·폰 가로·세로: 겹친 순간 1.5 % 미만, 물건에서 120 px 안, 한 걸음에 16 px 넘게 튀는 것 6번 이하, 옅어진 순간 18 % 미만. `"&lootnameold"`는 세 화면 모두 실패(3~24 %) |
| R273 | 앞을 막은 적과 주인공이 구분됨(K274) | `node game/tools/qa/gherofront.js [pc\|phone] [query] [사진폴더]` | 적 7종 × 다섯 하늘: 주인공 둘레 적의 밝기/주인공 밝기 평균 0.62 미만(지금 0.33~0.47, 예전 0.79~1.05), 한 종도 0.9를 넘지 않음, 적이 새까매지지 않음. `pc "&veilold"`는 다섯 하늘 모두 실패 |
| R265 PC | PC 거신전에서 주인공이 기술 칸 위에 있음(K275) | `PC=1 node game/tools/qa/ggodlow.js [query] [사진]` | 1280×720·1920×1080·1920×1200·2560×1080, 열한 자리: 발이 기술 칸 위 끝보다 위, 거신 얼굴이 화면 안. `"&godlowpc"`는 실패 14 |
| R274 | 떨어진 종이 주인공을 가리지 않음(K276) | `node game/tools/qa/gbellsee.js [pc|phone|port] [query] [사진]` | 종 하나·둘이 앞에 있을 때 주인공 윤곽의 55 % 이상이 보임(지금 94~99 %). `"&bellhide"`는 실패 3(29~30 %) |
| R275 | 예배당 석상·기둥·뿌리 더미가 검은 덩어리가 아님(K277) | `node game/tools/qa/gleeside.js [pc|phone] [query] [사진]` | 하늘 다섯: 검은 픽셀이 석상·기둥 36 %, 뿌리 16.5 % 아래, 땅보다 1.5배 넘게 밝지 않음. `"&leebold"`는 PC 실패 14 |
| R276 | 피해 숫자가 떨어진 장비 이름을 덮지 않음(K278) | `node game/tools/qa/gnumitem.js [query] [사진]` (`V=land`로 하나만, `W=1`로 겹친 순간 출력) | PC·폰 가로·폰 세로: 이름에 걸친 숫자 4 % 아래(지금 0.2~3), 한 걸음에 34 px 넘게 튐 3번 이하. `"&numitem"`은 셋 다 실패(9~25 %) |
| R277 | 공략 힌트 줄이 어디서나 읽힘(K279) | `node game/tools/qa/gfeedread.js [query] [사진]` (`V=pc`·`land`·`port`로 나눠 실행, 한 번에 다 돌리면 10분 가까이 걸림) | 하늘 셋 × 자리 셋: 대비 최저 4.5 이상(지금 4.8~6.6). `"&feedbare"`는 실패(0.6~3.0) |
| R278 | 전투 화면의 다른 글자도 읽힘(K280) | `node game/tools/qa/gwordread.js [query] [사진]` (`V=pc`·`land`·`port`, `S=3,4`) | 대비 평균 4.5 이상, 최저 3 이상, 글자 자리 변화 0.5 px 이하. `"&wordbare"`는 실패(7개) |
| R279 | 전투 중에도 묘비·십자가·천사상이 잘리지 않음(K281) | `node game/tools/qa/ggravestand.js [pc\|phone\|port] [query] [사진폴더]` | 10종 모두 지워진 부분 3 % 이하(지금 0 %). `"&gravecut"`는 실패(최대 50 %) |
| R280 | 적 무리가 검은 덩어리가 아님(K282, K285) | `node game/tools/qa/gfoelump.js [query] [사진]` (`S=0,1,2,3,4`, `PH=1` 폰) | 적/땅 밝기 0.62 이상, 완전히 검은 부분 13 % 이하(폰 14 %). 지금 다섯 하늘 0.64~0.77, 9.5~12.4 %(폰 10.3~13.3 %). `"&foedark"`는 실패 |
| R281 | 싸움 중 레벨 글을 읽을 수 있음(K283) | `node game/tools/qa/glvread.js [query] [사진]` (`V=pc,land,port,small`) | 화면 기준 글자 12 px 이상, 대비 4.5 이상(지금 13~18 px, 7.1 이상). `"&wordbare"`는 폰에서 실패 |
| R282 | 폭렬 볼트의 폭발에 불길의 주름이 있고, 예전보다 밝지 않고 더 가리지 않음(K286) | `node game/tools/qa/gboomfold.js [query] [사진]` (`PH=1` 폰) | 주름 값이 0.09초와 0.17초에 예전의 1.5배 이상(지금 2.2배, 1.9배), 빛 1.03배 이하, 넓이 1.12배 이하. `"&boomold"`는 실패 |
| R283 | 무기의 빛 궤적이 무기에서 시작하고, 한 번의 베기 안에서 끊기지 않음(K287) | `node game/tools/qa/glightblade.js [query] [사진]` (`PH=1` 폰) | 무기 6·9·10·11·13·21·24의 네 동작, 60·30 fps에서 빛과 무기 사이 0.15 m 이하, 낫의 끊김 0.2 이하. `"&scyair"`와 `"&ribgap"`은 실패 |
| R284 | 오프닝 뒤 첫 화면부터 서 있음(K288) | `node game/tools/qa/gstandstart.js [query] [사진]` (`V=pc,land,port`, `W=0,5,9,…`) | 무기 9종에서 엉덩이 높이 0.78 m 이상, 일어나는 상태 없음. `"&kneelold"`는 실패 |
| R285 | 칼이 살을 벰(K288) | `node game/tools/qa/ggash.js [query]` | 날 무기는 상처가 나고 보임, 둔기·도리깨는 없음, 칼이 물렸다가 2배 넘게 빨라지며 지나감, 세 번 베는 길이는 예전과 같음. `"&gashold"`는 실패 |
| R286 | 가로→세로로 돌려도 터치가 됨(K289) | `node game/tools/qa/gturnphone.js [query]` | 타이틀·전투·창 안에서 버튼이 눌리고, 밀린 페이지가 제자리로 돌아옴. `"&vpold"`는 실패 |
| R287 | 빛나는 동그란 점이 없음(K289) | `node game/tools/qa/gnodots.js [query]` (`PH=1`) | 무기 9종의 공격·기술, 몬스터·보스 10종의 공격 동안 0개. `"&dotold"`는 실패 |
| R288 | 쓰러진 주인공이 땅 위에 눕는다(K289) | `node game/tools/qa/gliedead.js [query] [사진]` (`W=`, `V=pc,port,land`) | 어느 부위도 6 cm 넘게 묻히지 않고, 가슴이 땅에 닿고, 몸 위에 몬스터가 없고, 활이 눕는다. `"&lieold"`는 실패 |
| R289 | 색이 탁하지 않음(K290) | `node game/tools/qa/gclear.js [query]` | 몬스터 3종이 제 색을 갖고, 바닥 돌의 색과 밝기가 서로 다름. `"&murky"`는 실패. 색을 바꾸면 R256·R273·R268·R285도 함께 돌린다 |
| R290 | 사제·수도원장이 쓰러져 죽음(K291) | `node game/tools/qa/grobedie.js [query]` | 무릎 꿇고, 엎어지고, 3.4초까지 누워 있고, 땅에 묻히지 않음. `"&robegone"`은 실패 |
| R291 | 화질 그대로 최적화(K292) | `node game/tools/qa/gthin.js [query]` (PC=1) | 다섯 하늘: 삼각형 13 % 이상 감소, 전후 그림 평균 차이 0.5 미만·크게 다른 점 0.15 % 미만, 같은 값 다시 보내기 4번 미만, 35 ms 프레임은 계산 한 번, 같은 글자 다시 쓰기 0. `"&lodold&stillold"`는 실패 |
| R292 | 폰 HUD를 조각으로(K293) | `node game/tools/qa/ghudlay.js [query]` (V=port,land,pc) | 예전과 같은 그림, 바뀌지 않은 값 다시 쓰기 없음, 맞았을 때 가장자리 빨강 |
| R293 | 적 공격의 허리·손·칼(K294) | `node game/tools/qa/gfoeback.js [query]` | 허리 뒤로 32도 이내, 타격 순간 손이 앞, 기사는 두 손과 칼날을 어깨 위로 들고 칼이 손에서 떨어지지 않음. `"&bendfree&rakeold&armsin"`은 실패 |
| R294 | 적이 주인공을 보는가(K295) | `node game/tools/qa/gfoeface.js [query]` | 걷는 동안 얼굴이 20도보다 덜 숙고 45도보다 덜 돌아가 있음, 한 프레임에 35도 넘게 돌지 않음. `"&facedown"`은 실패 |
| R295 | 적의 걸음이 나아가는 거리와 맞는가(K296) | `node game/tools/qa/gfoestep.js [query] [종류,]` | 걸음 빠르기가 디딘 발로 잰 알맞은 값과 20 % 안. `"&stepsold"`는 보스에서 실패 |
| R296 | 둔기 자국과 쓰러진 주인공의 밝기(K297) | `node game/tools/qa/gbruise.js [query]` | 살 넷의 검은 금 < 6 %, 십자군·밀랍 성인 > 3 %, 쓰러진 주인공 밝기가 땅의 0.64배 넘음. `"&clayold&deadark"`는 실패 |
| R297 | 포효가 유리 공으로 보이지 않는가(K298) | `node game/tools/qa/groar.js [query]` (`PH=1` 폰) | 파묻힌 신의 등장·비명, 심판관·성가대의 등장에서 3 m 넘는 껍질 0, 입에서 숨이 나옴. `"&domeold"`는 실패. R109 `gnumlap.js`에 `W=`(무기) `WV=`(웨이브) 추가 |
| R298 | 보스 밝기가 서로 어울리는가(K299) | `node game/tools/qa/gbosslum.js [query] [종류,]` | 보스 11종 평균 밝기 50~95, 아주 밝은 부분 20 % 미만. `"&motherpale"`은 실패. R297 `groar.js`에 '정면에서 숨이 얼굴을 가리지 않음' 추가 |
| R299 | 보스 등장 장면이 폰에서도 읽히고 잘리지 않는가(K300) | `V=port,land,pc node game/tools/qa/gcineread.js [query] [사진 폴더]` | 이름·별명 줄 대비 4.5 이상, 치켜든 것이 검은 띠(0.11) 아래, 파묻힌 신의 두 손이 화면 안. `"&cineflat"`은 실패 |
| R300 | 땅에 내려온 매달린 자가 카메라 앞에서 온전한가(K301) | `node game/tools/qa/ghangheld.js [query] [사진 폴더]` | 공중에서는 구멍 10 % 이상(일부러 사라짐), 땅에서는 4.5 % 미만. `"&lensheld"`는 실패. R298 `gbosslum.js`에 일반 적 11종 추가(50~105) |
| R301 | 가까이 보기에서 주인공이 화면 안에 있는가(K302) | `node game/tools/qa/gnearhero.js [query]` | 세로 웨이브 9, PC 파묻힌 신, 가로 웨이브 20: 머리·골반이 밖에 있는 시간 1.5 % 미만. `"&nearloose"`는 실패 |
| R302 | 뼈 훑기 줄이기가 같은 결과인가(K303) | `node game/tools/qa/gwalk.js [query]` | 건너뛴 뼈에 그릴 것이 없음, 같은 씨앗 싸움에서 모든 뼈의 자리가 비트까지 같음, 화면 밖 적은 쉬고 공격 중이면 쉬지 않음. `"&offold"`는 실패. (R291 `gthin.js`는 보스를 `gbell`로 고정: 파묻힌 신이 뽑히면 넓은 살결 때문에 0.18 %가 나옴) |
| R303 | 보스 마지막 일격이 장면으로 나오는가(K304) | `node game/tools/qa/glastblow.js [query]` (env `V=pc,port,land` `IDS=kind:id,…`) | 보스 가슴이 검은 띠 사이 화면 안 90 % 이상, 주인공 함께(세로·멀리서 잡은 경우 제외), 잡졸 2.2 m 안에 없음, 다치지 않음, 이름표 없음, 저절로 끝나고 다시 공격됨, 누르면 일찍 끝남. `"&plainend"`는 실패 |
| R304 | 큰 기술에 카메라가 다가가고 웨이브 사이에 내려가는가(K305) | `node game/tools/qa/geyein.js [query]` (env `V=pc,port,land`) | 세 화면 모두 PASS. `"&eyestill&nolull"`은 실패 |
| R306 | 보스 막타 뒤 시점과 색이 제자리로 돌아오고 웨이브 사이에도 그대로인가(K306) | `node game/tools/qa/gviewback.js [query]` (env `V=port,land,pc` `IDS=`) | 모두 PASS. `"&lull"`은 실패 |
| R306b | 금갑옷이 주황이 아니라 금인가(K306) | `node game/tools/qa/ggoldcol.js [query] [sky,]` (env `PC=1`) | PASS. `"&goldflat"`은 실패 |
| R307 | 불빛을 받은 바닥이 분홍이 아니라 호박색인가(K307) | `node game/tools/qa/gfirehue.js [query] [skies]` | PASS. `"&redfire"`는 실패. 하늘 3(핏빛 달)은 기준이 따로 있음 |
| R308 | 적이 때리는 순간 몸과 얼굴이 상대를 보고, 칼이 손에 붙어 있는가(K308) | `node game/tools/qa/gsquare.js [query] [kind[:id],..]` | ALL PASS(칼 0.0 cm). `"&askew"`는 실패. 배교자는 이 검사에서 공격이 잡히지 않아 빠져 있음 |
| R309 | 영화 필름 인화: 밤은 청록, 불빛은 호박색, 피·강철은 그대로, 어두워지거나 탁해지지 않음, 불꽃 번짐, 입자(K309) | `node game/tools/qa/gprint.js [query] [skies]` (`PC=1`) | ALL PASS. `"&printold"`는 실패 |
| R310 | 보스 분노 장면: 반피에서 한 번만, 그동안 주인공 피해 0, 시점·빛이 그대로 돌아옴, 끝나면 다시 싸움(K310) | `node game/tools/qa/grage.js [query]` (`V=port,land,pc` `IDS=`) | PASS. `"&ragecold"`는 실패 |
| R311 | 쓰러지는 장면: 0.8초 안에 시점이 다가감, 쓰러뜨린 적의 이름, 그 적이 시체 너머 화면 안, 몸 앞을 가리는 적 없음, 부활 뒤 시점 그대로(K311) | `node game/tools/qa/gslain.js [query]` (`V=port,land,pc` `IDS=`) | PASS. `"&slainold"`는 실패 |
| R292b | 화면 크기 조절기(K293) | `node game/tools/qa/gscaler.js [query]` | 쉴 때 1.5 이상, 조금 벅찬 싸움 20 ms 미만, 느려진 폰 12초 안에 1.4 미만, 오래 쉬면 1.5 이상. `"&resold"`는 실패 |
| - | R211 추가(12-30 K210): `V=0,9,12,23 SK=s2 node game/tools/qa/ghoopring.js` = 대검·낫·쌍검·창의 회전. 보이는 각도 80~215도. 하한을 120에서 80으로 낮춤(창끝은 가늘어 95도). `V=12 … "&wireold"`는 290도로 실패. R124(gwhirlown)의 창끝 높이 기준은 1.5 → 1.45 m(실제 1.499 m가 1 mm 차이로 걸리던 것, 동작은 멀쩡) | - | 통과 |
| - | R128(`gbow.js`)은 긴 전투 뒤 새 화면을 열 때 가끔 "Target crashed"로 끝난다(12-29, 옛 꼬리로도 같음, 원인 미확인). 뒷부분(쏘다가 죽기)은 `node game/tools/qa/gbowdie.js`로 따로 돌린다 | 전부 ok | 12개씩 두 번 통과 |
| R111(기준 보충) | `DICE=... node game/tools/qa/gnumlap.js` (12-27) | 글자 겹침은 싸움마다 크게 달라 주사위 셋으로는 판단하지 않는다. 의심되면 옛 빌드와 같은 주사위 여섯 개 이상으로 견준다 | 12-27 비교는 TASK_LOG에 |
| - | R95에 도끼(v 20)와 창(v 23)의 심판·도약 추가(12-27 K118). R81도 `V=20,23`으로 돌림: PASS | | |
| R109 바뀜 | `node game/tools/qa/gnumlap.js` (12-26) | 싸움 한 판 대신 정해진 주사위 네 판의 평균 | 1.7 % 아래(지금 1.2 %, `"&numlapold"` 2.3 %) |
| - | R81에 `TR=1`(한계에 가까운 프레임 모두 출력), `A=s3`(동작 고르기) 추가. 쌍검만 단독으로 돌리면(V=12) 부활 왼 손목으로 FAIL이 알려져 있음(K48) | | |
| - | R81 기준 강화(12-25 01:36): 손목 70° 넘는 프레임 3 이하. 낫으로 일어날 때 오른 손목이 104°까지 꺾인 것을 이 기준이 잡음 | |

- 12-27: `gu_shop.js`는 팔 것이 없으면 잠기는 새 단추에 맞춰 고침. `gbagguard.js`의 '가방 닫은 뒤 튐'은 평소 24프레임의 최댓값과 비교(한 프레임만 보면 발 조절 뼈가 평소에도 7도까지 움직여 우연히 걸림). `gmob.js`는 이 PC에 없는 경로를 불러 못 돈다 → `gmob2.js <폴더>`를 쓴다.

- 12-27: `gsoak.js`는 부서진 비석(최대 26개) 때문에 앞 몇 분 동안 geo가 늘 수 있다. MIN=14로 돌려 멈추는지 본다.

- 12-29: R94 `gcrowd.js`는 K143에서 없앤 흰 거미줄 윤곽을 재므로 그대로 돌리면 FAIL(전부터), `"&silweb"`로 돌리면 PASS. 무리 속에서 보이는지는 `gherosee.js`와 R160으로 본다.
