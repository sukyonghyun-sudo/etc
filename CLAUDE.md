# Ashen Vale — 상시 작업 규칙 (Claude Code가 이 저장소에서 일할 때 매번 먼저 읽는다)

만든 날: 2026-12-13 (사용자 DM 04:08 "작업 태도 전면 수정", 04:13 "기준서를 핵심 기준으로"). 새 지시가 오면 이 문서와 아래 관리 문서를 같이 고친다.

## 0. 모든 작업 전에 (사용자 04:08 지시 3번)
1. `PROJECT_MASTER.md`(사용자 기준서)와 `DESIGN_LOCK.md`(바꾸면 안 되는 것)를 읽는다. 12-21부터는 `PROJECT_AUDIT_DIRECTIVE.md`(전면 검수 지시 원문)와 `DARK_FANTASY_AUDIT.md`(검수 장부: 목록·문제·순서·진행 중 메모)도 읽고, 장부 순서대로 일한다.
2. `KNOWN_ISSUES.md`에서 이번 작업과 같은 부위의 과거 지적·재발 방지책을 찾는다.
3. 이번 지시를 적는다(`TASK_LOG.md`): 받은 시각, 사용자 말 그대로, 작업 범위, 손대면 안 되는 곳, 완료 조건.
4. 기존 기능에 미치는 영향을 적는다. 기존 지시와 충돌하면 **고치기 전에 DM으로 묻는다.**
5. 완료 조건을 숫자·사진으로 정한다("가까이 손 사진에서 손잡이가 주먹 안", "타격 순간 속도 ≥ x m/s" 등).

## 1. 바꾸지 말 것
- 사용자가 바꾸라고 하지 않은 기능·디자인·동작·시스템은 건드리지 않는다. 고치다 다른 걸 바꿔야 하면 먼저 묻는다.
- 게임플레이·세이브·인벤토리·스킬 구조를 깨지 않는다.
- `game/src/old_index.html`은 절대 수정하지 않는다. `R = rng(1234)` 호출 수를 바꾸지 않는다. 바닥 원(floor circles)은 다시 넣지 않는다.

## 2. 완료라고 말하는 조건 (사용자 04:08 지시 4번, 기준서 11장)
- 실제 게임을 돌려(헤드리스 Playwright, `game/tools/qa/`) **화면으로** 확인한 것만 완료다. 코드만 쓴 것, 숫자만 잰 것은 완료가 아니다.
- 시각 확인은 **멀리(게임 카메라) + 가까이(해당 부위 확대) + 앞·옆·뒤**를 모두 본다. 무기를 쥐는 것은 손 확대 사진을 대기·이동·공격마다 본다 (12-13 04:04 재발 원인: 3.6 m 거리 사진만 봄).
- 한 종류만 고치고 끝내지 않는다. 같은 부류(예: 무기를 든 모든 적)를 전부 확인한다.
- 확인 못 한 것은 보고서에 **미검증**이라고 쓴다. 원인을 확인하지 않고 원인이라고 말하지 않는다(추정이면 "추정").
- `REGRESSION_TESTS.md`의 회귀 검사를 돌리고 결과를 보고에 적는다.

## 3. 같은 실수 반복 금지 (04:08 지시 5번)
- 사용자가 지적하면 그 부분만 고치지 않는다: 근본 원인, 같은 원인이 걸린 다른 곳, 재발 방지책을 `KNOWN_ISSUES.md`에 적고, 검사를 `REGRESSION_TESTS.md`에 추가한다.

## 4. 에셋·라이선스·보안 (절대)
- 에셋은 CC0, CC BY 4.0, OFL, MIT만. 출처·라이선스는 `DARK_FANTASY_ASSET_CATALOG.md`에. Magnific 생성물은 유료 플랜 약관(상용 출시 전 법무 확인 표시).
- 다른 게임의 캐릭터·아트·레벨을 베끼지 않는다. 만화풍·유치한 이펙트 팩 금지, Kenney 거절됨. Mixamo 파생 데이터 금지.
- kenney.nl, opengameart.org의 자동 접근 차단을 우회하지 않는다.
- 토큰·키를 채팅에 붙여 달라고 하지 않고 파일에도 적지 않는다. Sketchfab 키는 환경 시크릿으로 따로 요청.
- 모든 UI 버튼은 실제로 작동해야 한다. 가짜 버튼·장식용 데이터 금지.
- 회사 PC: 포트를 여는 서버를 켜지 않는다(QA는 av.test 가로채기, localhost 서버 없음). 회사 보안 정책을 우회하지 않는다.

## 5. 아트 방향
- 음울한 고딕. 네온 금지, 핏빛 빨강은 포인트로만.
- 시각 변경은 먼저 재고, 다른 게임을 조사하고, 후보를 나란히 보여 준다.

## 6. git·보고
- 커밋·푸시는 `claude/adoring-gauss-ng9gnu`에만. PR은 사용자가 말하기 전엔 만들지 않는다. 커밋 끝에 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. 코드·커밋에 모델 ID를 쓰지 않는다.
- 스테이징 금지: `_tools/`, `game/index_base.html`, `game/tools/ktx_probe.cjs`, `game/tools/qa/undefined_*.png`, 루트의 `undefined_*.png`.
- 빌드: `cd game/src && PYTHONUTF8=1 python mk.py ../index.html`, 린트 `python -c "import lintc; print(lintc.scan(['../index.html']))"` → `[]`.
- 사용자에게 하는 말과 진행 메모는 한국어. 지시는 사용자의 Slack DM(U05ESLE5QN6)에서만 받는다.
- 작업 보고는 보고서 형식(기준서 12장 10개 항목): 큰 보고는 `DARK_FANTASY_REPORTS/<날짜>/` HTML + DM 링크.
- 매 작업 뒤 갱신: `TASK_LOG.md`, `KNOWN_ISSUES.md`(해당 시), `NEXT_SESSION.md`, 기존 5개 문서(`DARK_FANTASY_PROGRESS/NEXT_TASKS/DAILY_REPORT/ASSET_CATALOG/ANIMATION_CATALOG.md`).
- 시각을 적기 전에 `date`를 실행한다(12-13에 시각을 틀리게 쓴 적 있음).

## 7. 돈·크레딧
- Magnific: **12-13 14:50 사용자 답 "승인없이 써도돼, 대신 우리 캐릭터에맞게 연구하고 실수없이제대로 사용해"** — 묻지 않고 쓴다. 단 생성 전에 조사·명세(우리 캐릭터·아트 방향에 맞는지)를 먼저 하고, 한 종류에 1장부터, 쓴 크레딧은 매 보고에 적는다. 한도: 계정 spent 818,112(12-13 02:49 "10만 더")에서 멈춤. (기준서 10장과의 충돌은 이 답으로 풀림)

## 8. 문서 지도
| 문서 | 용도 |
|---|---|
| `PROJECT_MASTER.md` | 사용자 기준서 원문 |
| `PROJECT_AUDIT_DIRECTIVE.md` | 12-21 전면 검수 지시 원문(캐릭터·무기·전투 애니메이션) — 지금의 기준 지시 |
| `DARK_FANTASY_AUDIT.md` | 검수 장부: 목록, 검수 항목 상태, 문제 기록, 작업 순서, 진행 중 메모 |
| `PROJECT_STATUS.md` | 기준서 항목별 현재 상태(구현/부분/미구현/확인 필요) |
| `DESIGN_LOCK.md` | 확정·변경 금지 항목 |
| `KNOWN_ISSUES.md` | 문제·근본 원인·해결·재발 방지 |
| `REGRESSION_TESTS.md` | 회귀 검사 목록과 실행법 |
| `TASK_LOG.md` | 날짜별 지시·변경·상태 |
| `NEXT_SESSION.md` | 중단 지점·다음 단계 |
| `DARK_FANTASY_*.md` | 기존 상세 기록(진행 로그, 에셋·동작 목록, 조사) |
| `DARK_FANTASY_ARMOUR_SPEC.md` | 갑옷 명세(지금 상태, 예전 실패 이유, 화면 크기, 방식, 순서, 완료 조건) — 갑옷 작업 전에 읽는다 |
| `_qa/slack_loop.md` | DM 확인 루프 규칙, 미답 질문 |
