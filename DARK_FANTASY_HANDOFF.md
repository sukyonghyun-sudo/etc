# 인수인계 — Ashen Vale (다크 판타지 액션 RPG)

작성일: 2026-12-10. 이 파일만 읽어도 다른 Claude 계정이나 세션에서 바로 이어서 작업할 수 있게 정리했다.

---

## 0. 새 세션이 가장 먼저 할 일

1. **사용자에게는 항상 한국어로 답한다.** 진행 메모도 한국어로 쓴다. 사용자가 여러 번 요구했다.
2. 아래 순서로 문서를 읽는다.
   1. 이 파일
   2. `DARK_FANTASY_MASTER_PLAN.md`: 목표, 단계, 원칙
   3. `DARK_FANTASY_PROGRESS.md`: 지금까지 한 일, QA 로그, 퍼블리시 기록
   4. `DARK_FANTASY_NEXT_TASKS.md`: 체크리스트 큐
   5. `DARK_FANTASY_ART_DIRECTION.md`: 팔레트와 톤
   6. `DARK_FANTASY_ASSET_CATALOG.md`: 모든 에셋의 출처와 라이선스
3. 작업 브랜치는 `claude/adoring-gauss-ng9gnu`다. 사용자가 요청하지 않으면 PR을 만들지 않는다.
4. 위 5개 문서는 작업할 때마다 갱신한다. 사용자의 원래 지시다.

---

## 1. 사용자의 핵심 지시 (계속 유효)

- **PROJECT: DARK FANTASY – TOTAL AAA VISUAL TRANSFORMATION**
  - 플레이어 기사만 남기고 나머지는 전부 그림·고딕·십자군 세계로 재구축한다.
  - 팔레트는 dark iron, oxidised silver, old bronze, candle gold, cold grey fog다. dried-blood red는 포인트로만 쓴다.
  - **네온은 금지다.**
- **상업적 사용이 가능한 에셋만 쓴다.** CC0, CC BY 4.0, SIL OFL, MIT만 허용한다.
  - 모든 에셋은 `DARK_FANTASY_ASSET_CATALOG.md`에 출처와 라이선스를 기록한다.
  - CC BY 에셋은 게임 내 Credits에도 표기한다.
- **게임플레이와 로직을 깨지 말 것.** 기존 핵심 기능과 데이터 구조(세이브, 인벤토리, 스킬, 웨이브)는 보존한다.
- **모든 UI 버튼은 실제 기능과 연결한다.** 가짜 데이터나 장식용 버튼은 금지다.
- **실제 스크린샷으로 검증한다.** 말로만 "고쳤다"고 하지 않는다.
- **PC 게임이 기본이고 모바일에서도 돌아가야 한다.** 스테이지 1을 먼저 완벽하게 만든다.
- **최적화도 한다.**
- 다른 게임의 IP(캐릭터, 아트, 레벨)를 재현하지 않는다.
- **토큰이나 비밀 값을 채팅에 붙여넣으라고 요구하지 않는다.**
  - API 키는 환경의 network secret으로만 쓰고 파일에 적지 않는다.
- 커밋 메시지와 코드에 모델 ID를 적지 않는다.

---

## 2. 사용자의 최근 피드백 (우선순위 순)

| 피드백 | 상태 |
|---|---|
| "애니메이션도 어설프고 걷는 것도 느리고 이펙트도 구리다" | 이동 속도, 블렌딩, 콤보 타이밍을 개선했다(아래 4장). 애니메이션 클립 수 부족은 **미해결**이다. |
| "이동과 타격도 애니메이션이 허접하고 타격감도 없다" | 히트스톱, 카메라 킥, 줌 킥, 넉백, 적 경직, 컷·스타 스프라이트, 혈흔 연기를 강화했다. **사용자는 아직 만족한다고 말하지 않았다.** |
| "이펙트가 너무 구리다. 무료 상용 소스를 가져와라" | Kenney 팩을 시도했다. kenney.nl은 스크립트 접근에 403을 반환했다. |
| **"저 이펙트 패키지 존나 유치해 보인다"** | **Kenney처럼 만화풍이거나 귀여운 이펙트 팩은 쓰지 않는다.** 지금은 셰이더로 직접 만든 이펙트(트레일, 스미어, 볼류메트릭 연기, 스파크)를 쓴다. 외부 에셋을 쓴다면 사실적이거나 다크한 톤이어야 한다. |

다음 세션이 가장 먼저 개선할 것은 **플레이어 애니메이션 품질과 타격감, 그리고 이펙트의 고급스러움**이다. 3장의 미해결 1~3번에 해당한다.

---

## 3. 미해결 및 다음 작업 (우선순위)

1. **플레이어 애니메이션이 11개 클립뿐이다.**
   - 클립 목록: Unsheathed Idle, Unsheathed Run, 1st, 2nd, 3rd Strike, Overhead Slash, Whirlwind, Leap Slam, Dash(0.16초), Death, Execution.
   - walk, 피격 리액션, 달리기 시작·정지, 회피 롤이 없다.
   - 리타깃 도구가 있다: `game/tools/retarget.mjs`, `game/tools/build_hero.mjs`, 설정 `cfg*.json`.
   - CC0 모션 소스 후보:
     - Quaternius Universal Animation Library(CC0)
     - Mixamo는 **재배포 라이선스 문제로 사용하지 않는다.**
2. **이펙트 품질을 계속 개선한다.**
   - 현재 위치: `game/src/tpl.html`의 trail, smearFX, cutFX/starFX와 `game/src/smoke_block.js`.
   - 방향: 무겁고 금속적이며 불씨와 재가 날리는 톤이다. 밝은 원색이나 만화풍은 피한다.
3. **타격감을 더 다듬는다.**
   - 관련 함수: 적 피격 모션, 무기 무게감, 사운드 레이어링(`hurtEnemy`, `doSwing`, `kick`).
4. **모바일 실기기 FPS를 아직 검증하지 않았다.** 에뮬레이션에서는 오류 0건, 텍스처 269MB였다.
5. **소나무 트윅 카드가 삼각형 비용이 가장 크다.** 모바일에서 약 230만 개다. LOD 도구로 `game/tools/cardlod.mjs`가 있다.
6. 그 외 남은 항목은 `DARK_FANTASY_NEXT_TASKS.md`의 체크 안 된 항목을 따른다.

---

## 4. 이번까지 한 주요 변경과 이유

| 변경 | 이유와 위치 |
|---|---|
| **GTAO `_overrideVisibility` 패치** | 데미지 숫자 뒤의 검은 박스와 3타 때의 검은 거대 형체를 없앴다. 원인은 FX 쿼드가 AO의 노멀·깊이 패스에 그려진 것이다. 투명하고 additive이거나 depthWrite가 꺼진 머티리얼, Points/Line/Sprite, `fx` 그룹은 AO 패스에서 숨긴다. `tpl.html`에서 `noAO`로 검색한다. |
| **고정 스텝 시뮬레이션** | 저FPS에서 게임이 슬로우모션처럼 보였다. 이제 프레임당 최대 0.1초를 1/30초 서브스텝으로 나눈다. 12fps에서 실측 6.30m/s다. 위치는 `frame()`이다. |
| **이동** | `RUN_SPD 6.3`, 가속 lerp 13/16, 회전 17이다. 달리기 애니메이션 속도는 실제 속도에 맞춘다(`RUN_NATIVE 4.8`). |
| **콤보 타이밍** | `chainT = hit + 0.13`(헤비 0.24), `moveT = hit + 0.18`(헤비 0.32)이다. 입력 버퍼로 다음 타를 빨리 잇고, 이동 입력이 있으면 빨리 캔슬한다. |
| **타격감** | 카메라 킥 0.32/0.75, 줌 킥, 넉백 5.5/10, 적 경직 `e.freeze`, 컷과 스타 스프라이트, 피 안개 연기, 사망 시 불씨·재·연기. |
| **트레일 셰이더** | 해시 블록 방식의 주황 사각형 "카드" 버그를 제거했다. 노이즈 침식, 흰 코어 라인, 색이 불씨색으로 식는 효과를 넣었다. |
| **볼류메트릭 연기** | 새 파일 `smoke_block.js`다. 인스턴스 빌보드 360개에 fbm 셰이더를 쓴다. API는 `smoke(pos, n, opts)`와 `puff()`다. |
| **모바일 텍스처 세트** | 모바일 로딩 실패의 원인은 GPU 텍스처 676MB였다. 512px 세트인 `game/assets/m/`(`tools/mobtex.mjs`로 생성)를 만들어 269MB로 줄였다. |
| **모바일 조이스틱** | 데드존 0.12 이후 선형 리맵이다(`mk.py`의 input 블록 치환). |

---

## 5. 저장소 구조

```
DARK_FANTASY_*.md        문서 5개 + 이 인수인계 파일
README.md
game/
  index.html             빌드 결과물(직접 수정 금지, mk.py로 생성)
  assets/                chr2, chr3(캐릭터 glb), props, env, tex(webp/hdr), m/(모바일 512px 세트), 약 76MB
  lib/                   three.js r187 (build/three.module.js, examples/jsm)
  screens/               검증 스크린샷
  src/                   ★ 소스
    tpl.html             메인 게임 코드(템플릿)
    mk.py                tpl.html + old_index.html 일부 + ui_*.js + css + smoke_block.js → index.html
    old_index.html       원본 게임. mk.py가 줄 범위로 잘라 쓰므로 수정하지 말 것.
                         L427-445 입력, L249-311 FX, L185-206 scatter, L616-620 dynres
    smoke_block.js, ui.css, ui.html, ui_*.js, fonts.css
    build_pub.py, mkpub.sh   아티팩트 퍼블리시용
  tools/                 glb 가공 도구(gltf-transform 기반), package.json
    qa/                  Playwright QA 스크립트, scene/ 단독 셰이더 테스트
scenes/                  초기 환경 테스트 씬
```

---

## 6. 빌드 (검증 완료: 저장소만으로 같은 index.html이 재현된다)

```bash
cd game/src
python3 mk.py ../index.html
# 문법 검사: 마지막 module 스크립트를 뽑아 node --check
python3 - <<'EOF'
import re; s=open('../index.html').read()
m=re.findall(r'<script type="module">(.*?)</script>', s, re.S)[-1]
open('/tmp/chk.mjs','w').write(m)
EOF
node --check /tmp/chk.mjs && echo OK
```

**주의 사항**

- `mk.py`가 `old_index.html`의 **줄 번호**를 잘라 쓴다. 따라서 `old_index.html`을 수정하면 안 된다.
- 난수 `R = rng(1234)`가 원래 배치를 만든다. **R 호출 횟수를 바꾸면 맵 배치가 전부 바뀐다.** 새 배치에는 `R2`를 쓴다.
- 이전에 실제로 생긴 버그: `//` 주석이 다음 코드를 삼킨 적이 있다. 줄 끝 주석에 주의한다.

---

## 7. 실행과 테스트

```bash
cd /path/to/etc            # 저장소 루트에서 서버를 띄운다(QA 스크립트가 /game/index.html 경로를 씀)
python3 -m http.server 8766
# 브라우저: http://localhost:8766/game/index.html
```

**URL 플래그**

| 플래그 | 의미 |
|---|---|
| `?hq` | 고품질(GTAO, 4096 그림자) |
| `?low` | 저품질 |
| `?mob` | 모바일 512px 텍스처 세트 강제 |
| `?touch` | 터치 UI 강제 |
| `?fixed` | 수동 스텝 모드. `__step(n, dt)`로 프레임을 진행한다(테스트용). |

- 터치 기기(`pointer:coarse`)는 기본이 HQ off이고 모바일 세트를 쓴다.
- **`window.__dbg`** 에서 `scene`, `player`, `enemies`, `spawnEnemy`, `press`, `ui`, `perf`를 쓸 수 있다. 준비가 끝나면 `window.__ready`가 true가 된다.

**QA 스크립트** (`game/tools/qa/`, Playwright)

| 스크립트 | 내용 |
|---|---|
| `gflow2.js` | 전체 플레이(레벨업 → 스킬 → 보스 컷신 → 보스 처치 → 세이브·이어하기) |
| `gfx.js` | 전투 이펙트 크롭, 12fps 이동 속도 측정 |
| `gmob.js` | iPhone 13 가로 에뮬레이션, 텍스처 MB |
| `gui3.js` | 모든 UI 버튼 |
| `gview2.js` | 수도원 뷰 |
| `gperf.js` | 성능 |

- 실행: `node game/tools/qa/gfx.js`. 출력 경로는 스크립트 안을 확인하고 필요하면 고친다.
- SwiftShader 환경에서는 **페이지 로드에 약 5분**이 걸린다. 타임아웃을 넉넉히 준다(스크립트들은 900초).
- 스모크 테스트를 할 때 적에게 `e.st='idle'`을 직접 넣으면 스폰 상승 연출(y -2.2)이 끝나지 않아 적이 안 보인다. 이것은 테스트 쪽 실수다.

---

## 8. 에셋 가공 도구

```bash
cd game/tools && npm install    # @gltf-transform/cli (meshoptimizer, sharp 포함)
node mobtex.mjs                 # assets/*.glb → assets/m/ 512px 세트. glb를 바꾸면 반드시 다시 돌린다.
```

- `retarget.mjs`, `build_hero.mjs`: 애니메이션 리타깃과 영웅 glb 조립
- `tint.mjs`: 톤 보정
- `cardlod.mjs`: 카드 LOD
- `tricount.mjs`, `glbinfo.mjs`: 분석
- `phdl.py`: Poly Haven 다운로드
- `sfdl.sh`: Sketchfab 다운로드. 토큰은 환경 network secret에서 주입된다. 파일에 쓰지 않는다.

**네트워크 허용 호스트 (클라우드 환경)**

- api.polyhaven.com, dl.polyhaven.org
- api.sketchfab.com, media.sketchfab.com, sketchfab-prod-media.s3.amazonaws.com
- 새 계정이나 환경이면 다시 허용해야 하고, Sketchfab 토큰도 그 환경의 secret으로 새로 등록해야 한다.
- kenney.nl과 opengameart.org는 스크립트 접근이 막혀 있다. 우회하지 말 것.

---

## 9. 플레이 가능한 빌드 배포 (아티팩트)

- 기존 아티팩트 https://claude.ai/artifact/ULeeZnbsuBEo8DXC2YgUtN 는 **원래 계정 소유**다. 다른 계정은 덮어쓸 수 없으므로 **새 아티팩트를 만들어야 한다.**
- 절차:
  1. `mkpub.sh`는 `tpl.html`, `assets/`, `lib/`가 **같은 폴더**에 있다고 가정한다. 작업 폴더에 `game/src/*`와 `game/assets`, `game/lib`를 함께 복사한 뒤 실행한다.
     ```bash
     mkdir -p W && cp -r game/src/* W/ && cp -r game/assets game/lib W/ && cd W && bash mkpub.sh
     ```
  2. `pub/`가 생긴다. `index.html`에 base64 로더가 들어가고, glb와 hdr은 `.txt`(base64)로 저장된다. 파일은 121개다.
  3. `publish_files`는 **한 번 호출에 64MiB가 한도**다. 처음에 replace 모드로 절반을 올리고, 이어서 patch 모드로 나머지를 올린다.
- 사용자는 **모바일에서 플레이해 보길 원한다.** 아티팩트 링크로 폰에서 열린다.

---

## 10. 커밋 규칙

- 브랜치 `claude/adoring-gauss-ng9gnu`에만 푸시한다(`git push -u origin claude/adoring-gauss-ng9gnu`).
- 다른 계정의 세션이면 그 세션에서 지정된 브랜치 규칙을 따르되, 이 브랜치에서 이어서 작업한다.
- 커밋 메시지는 무엇을 왜 바꿨는지 쓰고, 모델 ID는 넣지 않는다.
- 커밋 전에 문서 5개(특히 PROGRESS의 QA 로그와 NEXT_TASKS의 체크)를 갱신하고, 스크린샷은 `game/screens/`에 둔다.
