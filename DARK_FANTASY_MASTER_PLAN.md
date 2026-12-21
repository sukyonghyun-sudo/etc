# Ashen Vale — Dark Fantasy Total Visual Transformation: Master Plan

**Directive:** "PROJECT: DARK FANTASY – TOTAL AAA VISUAL TRANSFORMATION" (2026-12-09).

Keep **only the current player character**: the armoured "Knight" by sanyaork, with its retargeted animation set. Rebuild everything else in one coherent grim, Gothic, crusader world:
- enemies
- effects
- environment
- props
- lighting
- UI
- audio

**Target:** PC browser, desktop, keyboard and mouse. High quality is the default.

**Engine:** three.js r187, MIT, single-page build.

**Scope rule:** finish and polish **Stage 1 (Ashen Vale)** completely before expanding. Never make one part premium and leave the rest behind.

## 2026-12-10 master directive
The user's "PROJECT DARK FANTASY AAA" directive (target 2026-12-14) adds: weapon system as the core, armour that changes the look, wave and boss roster, daily research / report / QA with images and video in `DARK_FANTASY_REPORTS/<date>/`, Magnific up to 10,000 credits. New docs: SESSION_RESUME (read first), COMBAT_SYSTEM, ANIMATION_CATALOG, BOSS_AND_WAVE, OPTIMIZATION, DAILY_RESEARCH, DAILY_REPORT.

## Session protocol (every session, mandatory)

1. **Read all five files first:**
   - `DARK_FANTASY_MASTER_PLAN.md` (this file: protocol, layout, phases)
   - `DARK_FANTASY_PROGRESS.md` (what is done, measured state, known issues)
   - `DARK_FANTASY_ART_DIRECTION.md` (the look; every asset must match it)
   - `DARK_FANTASY_ASSET_CATALOG.md` (every asset, its source, licence and changes)
   - `DARK_FANTASY_NEXT_TASKS.md` (the exact ordered queue)
2. **Compare the docs with the real project state** (`git log`, files on disk, a build plus a screenshot). If the docs are wrong, fix them first.
3. **Take the first unchecked item** in `DARK_FANTASY_NEXT_TASKS.md`. Do not redo finished work.
4. **After every step:**
   - build
   - run the game and capture real screenshots
   - check for 0 console errors
   - update PROGRESS, NEXT_TASKS and the CATALOG
   - commit in a working state
5. **Never break gameplay, map layout, collisions, controls, save data or UI functions.** Every button stays wired to real state, with no fake data.
6. **Licences:**
   - Never use an asset whose licence is unclear.
   - Record every asset in the CATALOG and in the in-game Credits (`game/src/ui.html`).
   - CC BY needs a credit plus a "changes were made" note.
7. **Running out of context or tokens does not end the project.** Hand over through these files.

## Repository layout

| Path | What |
|---|---|
| `game/index.html` | Built game (generated; never edit by hand) |
| `game/src/tpl.html` | Main source: engine, world, enemies, combat, VFX, lighting, post |
| `game/src/old_index.html` | Legacy source. `mk.py` splices line ranges from it: scatter 185-206, base FX 249-311, input 427-445, dynamic resolution 616-620 (the ground shader now lives in `tpl.html`) |
| `game/src/ui_*.js`, `ui.css`, `ui.html`, `fonts.css` | UI: HUD, panels, menus, systems (quests, loot, skills, save) |
| `game/src/mk.py` | Build: `cd game/src && python3 mk.py ../index.html` |
| `game/src/build_pub.py`, `mkpub.sh` | Artifact build: base64 `.glb.txt` asset loaders, and a `pub/` folder holding exactly the assets the game loads |
| `game/assets/chr2/` | Player (`warrior.glb`) and NPC statues (`stelae.glb`, `king.glb`) |
| `game/assets/chr3/` | New enemy roster: `templar`, `ghoul`, `apostate`, `knight`, `boss` |
| `game/assets/props`, `env`, `tex` | Props, vegetation and rocks, ground textures and HDRI |
| `game/lib/` | three.js build and add-ons (importmap) |
| `game/tools/` | Asset pipeline: `retarget.mjs`, `build_hero.mjs`, `tint.mjs`, config JSONs, inspectors; `sloppy.mjs` (permissive simplify for scans), `tricount.mjs`, `wbox.mjs`, `pack.js` (ground texture packing), `phdl.py` (Poly Haven) and `sfdl.sh` (Sketchfab download with licence JSON) |
| `game/tools/qa/` | Playwright QA scripts: `groster` (enemies), `gview`/`gview2` (environment views, loot), `gui3` (every panel and the button audit), `gflow` (full run, save and continue), `gtri` (triangle budget per mesh), `gfoot` (foot-slide analysis), `cmp2`/`cmp3` (simplified-vs-original props), `atest/` (offline audio levels) |
| `game/screens/` | Reference screenshots |

**Run:** `cd game && python3 -m http.server 8766`, then open `/index.html`.

**URL flags:**
- `?low`, `?hq`
- `?fixed`: deterministic mode, exposes `__step(n, dt)`

**Debug:**
- `__dbg.perf()`, `__dbg.scene`
- `__dbg.spawnEnemy(kind)`
- `__dbg.press(action)`
- `__dbg.ui.*`

## Phases

| # | Phase | State |
|---|---|---|
| 1 | Analysis of the existing project (what stays, what is replaced) | Done (see PROGRESS §Analysis) |
| 2 | Art direction (`DARK_FANTASY_ART_DIRECTION.md`) | Done (v1) |
| 3 | **Representative stage, Stage 1 Ashen Vale, fully transformed** | In progress |
| 3a | Enemy roster: fallen templar, ghoul, hooded apostate, oathless paladin, the Forgotten Knight boss; distinct animation sets per type | Built; in-game QA in progress |
| 3b | Combat VFX: steel smear trails, sparks, ash, debris, dust shockwaves, red telegraphs, holy-fire Judgement | Built; QA in progress |
| 3c | Environment: battlefield ground (rock, mud, blood), Gothic chapel ruins, crusader props (banners, chains, coffins, candles, broken weapons, bones) | Todo |
| 3d | Lighting and atmosphere: torch and candle pools, cold moon, volumetric fog shafts, ash fall, embers | Partly done (tone pass); fog shafts and ash todo |
| 3e | Camera and cinematics: boss intro, heavy-hit shake, slow motion on kills | Partly done |
| 3f | UI: iron frames, leather, stone, parchment, red sigils, medieval type; HUD plus every menu, with menu animations | Todo |
| 3g | Audio: heavy armour, steel on steel, footsteps, ambience, distant bells, drone, boss | Partly done (synth); todo |
| 3h | Weapons and equipment: rarity-specific looks (common, magic, rare, legendary) | Todo |
| 3i | Performance and full QA (waves → boss → victory, every panel, 0 errors) | Todo |
| 4 | Expand to further stages (only after Stage 1 is final) | Not started |
| 5 | Final polish pass | Not started |

## Asset sourcing rules

- **Allowed:**
  - CC0: Poly Haven and others
  - CC BY 4.0, with credit and a "changes were made" note
  - SIL OFL fonts
  - MIT code
  - our own synthesised sound and procedural textures
- **Forbidden:**
  - unclear, NC (non-commercial), ND (no-derivatives) or editorial licences
  - rips from games or other IP, and fan art of franchises
  - Mixamo-derived packs (Adobe terms), MetaHuman (Unreal-only licence)
  - low-quality "free asset" spam that breaks the art direction
- **Sources:**
  - Sketchfab Data API (needs a token stored as an environment network secret, never in files)
  - Poly Haven API
- **Model pipeline:**
  1. download
  2. inspect: `tools/meshes.mjs`, `bbox.mjs`, `durs.mjs`
  3. retarget or fit, if rigged differently: `retarget.mjs` + `build_hero.mjs` with a config
  4. optimise with gltf-transform:
     ```
     gltf-transform optimize in out --compress meshopt --texture-compress webp --texture-size 1024 --join false --flatten false --simplify false
     ```
  5. grade the albedo with `tint.mjs`
  6. add it to the game
  7. add it to the Credits and the CATALOG
  8. take an in-game screenshot under the final lighting

## Retarget pipeline (enemies and player)

- **Source motion:** Fikso "Animated Warrior" (`tools/src/W.glb`, CC BY).
- **Method:** world-space delta retargeting. Target world rotation = (srcWorld · inv(srcBind)) · alignedRest, where bind = inv(IBM).
- **Config options:**
  - `hold` (freeze bones, e.g. the shield arm)
  - `remove` (drop nodes)
  - `attach` (re-parent unskinned props to bones)
  - `outs` and `keepAnims` (merge clips)
  - sword fitting with `lenMul`
- **Configs:**
  - `cfgA.json` (player)
  - `cfgTem.json` (templar)
  - `cfgPal.json` (paladin)
  - `cfgBoss.json` (Forgotten Knight)
- **Not retargeted:** the ghoul uses its own 22 clips; the apostate is procedurally animated (float and sway).

## 12-21 12:07 전면 검수 지시
- 사용자 지시 원문 `PROJECT_AUDIT_DIRECTIVE.md`가 지금의 기준. 계획·순서·문제 목록은 `DARK_FANTASY_AUDIT.md`(A 충돌·질문, B 목록, C 검수 항목, D 문제, E 순서, F 진행 중 메모).
- 12-21 17:10: 납골당 한 벌이 `?boneset` 뒤에 들어감(D-002). 기본 전환은 사용자 확인 뒤. 작업은 사용자 지시로 멈춤.
- 12-21 17:16: 납골당 한 벌 기본으로(사용자 "기본으로 바꿔").
