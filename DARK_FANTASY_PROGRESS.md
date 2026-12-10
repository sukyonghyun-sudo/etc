# Ashen Vale — Dark Fantasy Transformation: Progress

Last updated: 2026-12-09.

Branch: `claude/adoring-gauss-ng9gnu`.

Read `DARK_FANTASY_MASTER_PLAN.md` first, then this file, then `DARK_FANTASY_NEXT_TASKS.md`.

## Phase 1 — Analysis

**What stays (core systems):**
- three.js engine, post chain (GTAO, bloom, grade), dynamic resolution and quality tiers
- the arena layout, collisions (`solids`) and spawn logic
- all UI systems: HUD, inventory, skills, quests, map, shop, settings, save and load, death and victory screens
- the **player character** (the user asked for this explicitly): "Knight" by sanyaork with 11 retargeted combat clips

**What was judged low quality and is being replaced:**
- all four enemy models: zombie, orc, blue soulkeeper ghost, demon boss
- the combat VFX: bright additive blobs, neon-blue lightning, orange rings
- the generic graveyard set-dressing
- the stock UI frames
- the thin synth audio

## Phase 2 — Art direction

`DARK_FANTASY_ART_DIRECTION.md` v1 is written. It covers:
- keywords and the story frame (the cursed crusade)
- palette rules
- the per-type character spec
- environment, lighting, VFX, animation, camera, UI and audio language
- budgets

## Phase 3 — Stage 1 representative stage

### 3a. Enemy roster — rebuilt (in-game QA pending)

New roster, all CC BY, licences verified through the API (see the CATALOG). Every type has its own animation set and behaviour:

| Kind | Name | Model | Animation | HP | Behaviour |
|---|---|---|---|---|---|
| `templar` | Fallen Templar | Templar Knight (everlasting17th) | Fikso retarget, slow walk, shield arm held | 240 | Two sword cuts; steel sparks on hit |
| `ghoul` | Grave Ghoul | Nightmare Creature 1# (Mr.Prizz) | Own 22 clips | 280 | Spawns crawling up from the ground; fast runner; claw, claw and bite; two hit clips, two death clips |
| `apostate` | Hooded Apostate | Terrifying Hooded Horror Woman (Purple.Point) | Procedural float and sway | 170 | Ranged crimson hex orbs that apply the "Cursed" slow; dies into ash; wave 2+ |
| `knight` | Oathless Paladin | Paladin (DJMaesen) | Fikso retarget, its own clip choice | 820 | Three attacks, the heavy one telegraphed; poise 150; wave 2+ |
| `boss` | The Forgotten Knight | ⛨ The Forgotten Knight ⛨ (dark_igorek) | Fikso retarget at boss speeds | 3600 | Slash; telegraphed overhead; **leap slam** (4.5–11 m); **whirlwind** (2.6 s, ticking); enrage at 50%; adds at 25%; red point light |

**Asset processing:**
- Pipeline: retarget, sword fit, cleanup (removed the cape and roses), shield attach, `tint.mjs` grade, gltf-transform meshopt + webp at 1024.
- Sizes: templar 1.19 MB, knight 1.42 MB, boss 3.61 MB, ghoul 1.14 MB, apostate 0.52 MB.

**Game data updated (save-compatible):**
- `ui_sys.js`:
  - XP, enemy names, drop tables; gold ×2.2 from knights
  - the apostate kill counts for the old `wraith` quest key (`PS.wraiths` kept for saves)
  - boss texts and enrage
  - phase-2 adds
  - quests q0–q4 rewritten in the crusade lore
- `ui_hud.js`: health-bar heights, minimap colours (fallen red `#c0281a`, apostates bone `#d9c7a4`).
- `ui_panels.js`: map legend, the Stone King's lore line, the start banner "THE FALLEN RISE".
- `ui.html`: boss card "THE FORGOTTEN KNIGHT / Oathbreaker of the Crusade"; credits list the new models.

### 3b. Combat VFX — rebuilt (in-game QA pending)

New module in `game/src/tpl.html`, before the audio section:

| Function | What it does |
|---|---|
| `sparks(pos, dir, k)` | Velocity-stretched hot spark streaks (420-line pool), a warm glint, a short light, `sfx.clang` |
| `ash(pos, n, dir)` / `debris(pos, n, spd)` | Dark particle system (700 points, alpha-blended, per-particle colour, size and hardness): ash flakes with some embers; stone chunks with gravity and bounce |
| `shock(p, r, life, hot)` | Dark dust ring hugging the ground, with an optional faint hot rim |
| `smearFX` / `enemySwing(e)` | Dark steel motion arc with a thin cold edge (boss: a hot edge) |
| `telegraph(e)` | Dried-blood-red ground warning that grows during a heavy wind-up and follows the attacker |
| `judgement(p, i)` | Holy-fire pillar shader (gold to crimson), dust shock, burning cracks, ash, embers, debris |

The player skill **Thunder Slash was renamed Judgement** (new icon; no blue lightning left).

**Player sword trail:** a premultiplied dark-steel smear with a thin silver edge. Heavy blows shed embers.

**Other effects:**
- heavy hits: shock + debris + cracks
- leap slam: double shockwave, 40 debris chunks, ash, dust
- whirlwind: steel smears

**New sounds:** `clang`, `cast`, `fire`.

### 3c. Environment — Stage 1 battlefield (built, QA screenshots taken)

**Ground** (inlined in `tpl.html`; the old forest floor is gone):
- Three CC0 layers: scorched earth (`burned_ground_01`), mud and stones (`brown_mud_rocks_01`), broken flagstones (`monastery_stone_floor`) around the altar and paths.
- Height-based blending with parallax and anti-tiling kept.
- 22 procedural dried-blood pools (`gBlood`, seeded) drawn as a mask texture: darker, glossier, almost black-red.
- Wet puddles in the low areas of the earth layer; a scorched macro tint; overall saturation ×0.58.

**Set pieces and props** (seeded by `R2 = rng(4242)`; the original layout RNG `R` is untouched, so collisions, paths and spawn points are unchanged):
- North: collapsed Gothic chapel ruin with two weathered saints and wall torches.
- West: ancient stone gate ruin facing the arena.
- Edge: 14 cliffs and rock walls (kept clear of the chapel, the gate and the south path), dead trees and root clusters among the pines.
- Crusade aftermath: 6 torn crusader banners (procedural cloth with wind sway), 2 post banners, 16 swords stuck in the earth, 10 fallen shields, 3 broken coffins, 3 chains, 7 candle clusters with flickering flames, 2 torch posts with lights.
- The old props (abbey ruin, column set, headstones) are graded into the palette as well. The abbey's red cut faces and specular glare are removed.

**Removed:** the fern scatter (its RNG calls are still consumed); `fern_02`.

### 3f. UI reskin (built, QA screenshots taken)

- `ui.css` was remapped from bronze/gold to iron: hue 15–65 with saturation above 0.18 → saturation ≤ 0.09; light text kept warm. Orange glows → dried-blood `rgba(190,52,30,a)`.
- Material kit: leather panels (SVG turbulence) with a dashed seam; bone-to-iron headers; a blood-gem divider; iron buttons with a red hover glow; **parchment** for the quest page, the dialogue text and the credits (ink `#26190f`).
- Panels fade and brighten in on open.
- Globes: blood-red life, steel-blue mana. The dash icon is steel.
- Rarity colours: bone, oxidised steel, candle gold, blood ember. The skill column "Tempest" is renamed "Zeal" (Judgement lives there).
- Fixes from QA: quest rewards were unreadable on parchment (now dark ink); gold coins had turned silver in the remap (gold again).

### 3g. Audio (rebuilt, synthesised, no files)

- One shared stone-hall reverb (a generated 2.8 s impulse) fed by per-voice sends; the sends follow the effects and ambience sliders.
- A master limiter, so stacked hits never clip.
- A shared noise buffer replaces the per-sound buffer allocation.

| Sound | Design |
|---|---|
| Footsteps | Boot in mud plus a chain-mail shiver; sometimes a plate clink |
| Sword into armour | Inharmonic struck-steel partials (pitch varies every hit), a bright transient, a body thump |
| Blade on blade | Higher steel ring with a long tail |
| Player hurt | Dented plate plus a forced breath |
| Deaths | Armoured body crash, then plates settling |
| Ghoul | Formant growls |
| Boss | Roar through two vocal formants and a deep toll; a deep bell when he arrives; a dissonant low drone layer while he lives |
| Wave bell | Church-bell partials (hum, prime, minor-third tierce, quint, nominal) |
| Ambience | Wind; a low detuned drone; a far bell every 30–55 s; distant steel clashes beyond the cliffs; fire crackle near flames |

Levels were measured offline (OfflineAudioContext, `tools/qa/atest/`): every effect peaks below 1.0. Hits sit around 0.6, footsteps around 0.06.

### 3h. Weapon rarity visuals

- Drop column: a smoky shader of rising wisps, brightest where it faces the camera. It replaces the flat additive tube and is shorter.
- Rare and legendary drops also get a slowly turning ground sigil (ring, ticks, cross) and rising motes.
- Colours: magic oxidised steel, rare candle gold, legendary blood ember. The same colours are used for labels, inventory cells and tooltips.

### 3d. Tone pass (done earlier, kept)

- exposure 0.92
- moon `#8ea9e0` at 1.75
- hemisphere `#405478` / `#0e0c0a` at 0.5
- braziers `#ff7a2e`, range 11
- ground saturation ×0.58
- split-tone grade with green suppression

Wheel zoom ranges 0.62–1.3 and is saved.

## QA log

| Date | Script | Result |
|---|---|---|
| 2026-12-09 | build syntax check | OK |
| 2026-12-09 | `tools/qa/groster.js` (line-up, attacks, Judgement, leap) | 0 errors. Heights: templar 1.84, ghoul 2.05, apostate 1.87, knight 2.09, boss 3.44 m. Judgement whiteout fixed (narrow fresnel pillars, flash 70→20) |
| 2026-12-09 | `tools/qa/gview.js` (gate, centre, east, loot) | 0 errors. Fixes: flagstones scaled ×1.45; cliffs smaller and darker; shields darker; abbey glare; white headstones; spawn rings to blood red |
| 2026-12-09 | `tools/qa/gflow2.js` (full playthrough) | 0 errors. Level-up and skill learn; boss intro cinematic (letterbox, title card "The Forgotten Knight"); boss bar; phase adds (14 enemies); boss kill; quest state; save at Lv 5 / 525 gold → Continue restores it |
| 2026-12-09 | `tools/qa/gview2.js` abbey | 0 errors. `gradeProp(..., killRed=1)` repaints the red cut faces as dark stone; specular cut on the abbey |
| 2026-12-09 | `tools/qa/gui3.js` (title, HUD, 7 panels, dialogue, button audit) | 0 errors. 23 buttons, all wired (6 pause buttons use delegated `data-open`). Two readability fixes |
| 2026-12-09 | `tools/qa/atest` (offline audio levels) | 16 sounds; all peaks < 1.0 |

## Performance pass (2026-12-09)

`tools/qa/gtri.js` lists every mesh by instances × triangles. Before the pass: 4.48M triangles drawn per frame, 2.44M of them shadow casters.

| Asset | Before | After | Method |
|---|---|---|---|
| boulder_01 | 57.5k | 14.4k | permissive meshopt simplify (12% showed UV smear, so 25%) |
| dead_tree_trunk | 50.9k | 7.6k | same |
| tree_stump_01 | 20.5k | 6.1k | same |
| rock_moss_set_01 / 02 | 37.1k / 37.2k | 11.1k / 11.1k | same |
| shrub_02 (cards) | 13.6k | 8.2k | same, gentle |
| candles, cross, headstone, shield, sword, roots, dead tree, cliffs ×3, statue | 3.2k–30k each | 2–7× fewer | same; each compared side by side (`cmp2_sheet*.png`) |

- Unused environment files (`fern_02`, `shrub_03`, `shrub_04`) are no longer shipped.
- Expected scene total after the pass: about 3M triangles. The rest is mostly near pine twigs (1.06M, alpha cards; left as is for quality).

## Publish (2026-12-09)

- Artifact "Ashen Vale" republished with the new roster, props, environment and audio (78 files, 67 MB, sent in two calls: replace then patch).

## Mobile (2026-12-09)

- Phones crashed while loading: the scene held about 676 MB of GPU textures (104 textures at 1024 px).
- `tools/mobtex.mjs` builds a phone set in `game/assets/m/`: the same models, with every texture at 512 px or less (sharp, quality 82, meshopt kept).
- `MOB = (touch && !HQ) || ?mob` loads that set. Measured with `tools/qa/gmob.js` (iPhone 13 landscape emulation): 269 MB of textures, 0 errors. The touch stick and skill buttons work.
- Download on a phone: about 38 MB instead of 67 MB.

## Feel and VFX pass (2026-12-10)

User feedback: movement slow, animation clumsy, no hit impact, effects weak. Findings and fixes:

- **Slow motion on phones:** the frame loop capped game time at 1/20 s per frame, so below 20 fps the whole game slowed down. Long frames are now simulated in steps of at most 1/30 s, up to 0.1 s per frame. Measured with `tools/qa/gfx.js`: 6.3 m per real second at 12 fps.
- **Black boxes on PC (high quality):** GTAOPass hid only points and lines in its depth/normal pass. Damage numbers, sprites, the sword trail and every transient FX quad were drawn into it as solid geometry, which gave black rectangles and a screen-sized black shape on the heavy strike. The pass now also hides sprites, the FX group and transparent blended materials.
- **Orange square cards:** the trail shader's "embers" were hashed UV blocks. Removed; heavy swings now shed real spark particles from the blade tip.
- **Movement:** run 5.6 → 6.3 m/s. Acceleration 7 → 13 and turning 11 → 17. Run and idle blends are shorter. The touch stick reaches full speed at about half deflection.
- **Combat flow:** the next strike chains 0.13 s after the impact (heavy: 0.24 s) instead of after the full recovery. Movement cancels 0.18 s after the impact.
- **Impact:** hit-stop 0.06 → 0.085 s (heavy 0.1 → 0.15 s). Camera zoom punch. Knockback 4 → 5.5 (heavy 8 → 10). Enemy hit freeze longer, with dust at the feet.
- **New VFX (all shader-made, no texture files):**
  - Impact cut streak and ray star.
  - Volumetric smoke and dust billboards (`src/smoke_block.js`): fbm cloud, lit from above, eroding edges. Used for footsteps, hits, the heavy strike, the leap slam and death smoke.
  - Blood mist on flesh hits.
  - Noise-eroded sword-trail tail with a hot edge that cools to ember.
- **Rejected:** Kenney Particle Pack (CC0). The user found it too cartoonish, and kenney.nl refuses scripted downloads anyway.

## Known issues and risks

- Pine twig cards are the largest remaining cost. A card-aware LOD would be the next step if the frame rate is short on low-end GPUs.
- The repo copy of `mkpub.sh` and `build_pub.py` assumes the working layout (`game/` with `assets/` next to `tpl.html`).
- Phones still draw about 2.3M triangles (pine twig cards are most of it). A lighter tree set for phones is the next step if the frame rate is low.
- Moon shaft cards are disabled. They washed out the top-down view.
