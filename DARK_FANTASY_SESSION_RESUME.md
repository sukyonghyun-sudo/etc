# Ashen Vale — 세션 재개 메모 (새 세션은 이것부터 읽는다)

마지막 갱신: 2026-12-10 밤 (마스터 지시 첫날)

## 지금 상태 한 줄
주인공 동작을 Magnific 생성 동작(13개)으로 갈아 끼웠고, 3연타도 양손 대검 동작으로 바꿨다. 폰 세로 화면을 넓혔다. 스킬 4개와 적 동작은 아직 옛 동작이다.

## 바로 이어서 할 일 (순서)
1. `DARK_FANTASY_NEXT_TASKS.md` 맨 위 "Master directive (2026-12-10)" 목록에서 첫 번째 미완료 항목.
2. 스킬 4개(내려베기·회전베기·도약 내려찍기·처형)를 양손 동작으로 생성 → `retarget_mg.mjs`에 추가.
3. 무기 시스템 기초(`DARK_FANTASY_COMBAT_SYSTEM.md`의 1단계).

## 꼭 지킬 것 (요약, 원문은 HANDOFF·MASTER_PLAN)
- 커밋·푸시는 `claude/adoring-gauss-ng9gnu`에만. PR은 사용자가 말할 때만.
- 에셋은 CC0 / CC BY 4.0 / OFL / MIT, 또는 사용자 Magnific 계정 생성물(카탈로그에 기록). Mixamo 데이터 금지. Kenney 금지.
- `game/src/old_index.html`은 직접 고치지 않는다(`mk.py`의 문자열 치환으로만). `R = rng(1234)` 호출 수 바꾸지 않기.
- 바닥 원·링 이펙트는 다시 넣지 않는다.
- Magnific: 사용자 허용 한도 10,000 크레딧(2026-12-10 지시). MCP 생성은 Relax 모드가 적용되지 않아 매번 크레딧이 든다. 쓴 만큼 `DARK_FANTASY_DAILY_REPORT.md`에 적는다.
- 고쳤다고 말하기 전에 스크린샷으로 확인한다. 회사 PC: 포트 여는 서버 금지(QA는 디스크에서 바로 띄움).

## 빌드·확인·배포 명령
- 빌드: `cd game/src && PYTHONUTF8=1 python mk.py ../index.html`
- 동작 확인: `node game/tools/qa/gmove.js <폴더>` · 클립 하나: `gmg.js` · 칼끝 속도: `gtip.js` · 터치: `gtouch.js` · 폰 버튼: `gmob2.js`
- 새 동작 넣기: Magnific `models3d_motion_generate` → FBX 받기 → `_qa/magnific/merge.py`(Blender 헤드리스)로 한 glb에 합치기 → `game/tools/cfgMG.json`에 클립 추가 → `node game/tools/retarget_mg.mjs cfgMG.json` → `gltf-transform resample` → `assets/m/chr2/`에도 복사.
- 배포: `cd game && PYTHONUTF8=1 python src/mkpub.py D:/claude-work/ashen-vale/_pub` → artifact 재게시 → `node tools/qa/pubcheck.js`; 오프라인 `python src/mkoffline.py ...`; MSW `python game-msw/build.py`.

## 자동 재개에 대해 (정직하게)
- 슬랙 1시간 확인은 이 세션 안에서만 도는 예약이다. 세션이 끝나거나 PC가 꺼지면 멈춘다.
- 사용량 한도가 찼을 때 스스로 다시 시작하는 기능은 없다. Windows 작업 스케줄러로 자동 재개를 걸려면 사용자 허락이 필요하다(아직 안 받음, 설정 안 함).
