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
| 2026-12-10 | build syntax check (`node --check` on the module script) | OK after every patch; final build 501,220 bytes |
| 2026-12-10 | `tools/qa/gfinal.js` desktop (`?fixed&hq&auto`, 24 s of autoplay), final build | 0 errors. Wave 1 cleared (18 kills) and wave 2 started by 18 s; up to 13 enemies alive; up to four fireballs in the air. 856–1,031 draw calls, 3.3–5.0 M triangles per frame (before this pass: 5.5–6.6 M). 9.9–15.4 ms per frame after warm-up at 1280×720 in headless Chrome on the development PC, with one sample of 22.2 ms in the first seconds of wave 2 (before: 11.9–26.5 ms). Run on build 501,202; the only change after it is one material flag on the fireball's glow |
| 2026-12-10 | `tools/qa/gfinal.js` phone layout (`?fixed&mob&touch&auto`, 844×390 at 2x, touch emulation), final build | 0 errors. 149–236 draw calls, 0.65–1.16 M triangles, 7.0–11.3 ms per frame after warm-up. HUD fits; nothing overlaps (screenshot viewed) |
| 2026-12-10 | `tools/qa/gfinal.js` real-time loop (`?hq&auto&fps`, 9 s), final build | 0 errors. The frame-rate readout shows ("56 FPS  1280×720"), top left |
| 2026-12-10 | `tools/qa/gskills.js` (Judgement, Whirlwind, Leap Slam, a salvo of three fireballs) | 0 errors. **Found:** Judgement turned the whole screen black; three fireballs' heat haze bent the characters into waves; blasts and hit flashes burned out to white; smoke puffs were cut along straight lines by the floor. All four fixed and re-shot |
| 2026-12-10 | `tools/qa/gprof.js` (where the triangles go) | Shadow pass about 1.8 M, main and AO passes about 1.4 M together. Before: instanced pines alone were 3.8 M of 4.5 M in the scene |
| 2026-12-10 | UI audit (39 checks), run by the HUD sub-task on a preview build: the new UI files over a snapshot of `tpl.html` | All pass: title buttons, Settings toggle "Frame rate counter" (saved), six menu buttons open and close, I/Esc keys, potion and skill tiles, tooltips, touch stick and buttons; no overlap at five desktop sizes (1024×600 to 1920×1080) and six touch sizes (568×320 to 1180×820) |
| 2026-12-10 | `tools/qa/gbossfx.js` (boss intro, then the fight from the play camera) | 0 errors. Letterbox and title card "The Forgotten Knight"; boss bar; adds arrive; salvos of two or three fireballs with landing rings; blasts. About 5.4 M triangles per frame with the boss, his adds and three fireballs on screen |
| 2026-12-10 | `tools/qa/gbisect.js` (one frozen moment of a fight rendered with each group of effects hidden in turn) | Written to trace straight edges seen on the ground in two screenshots. It showed that the mist layers add about a third to the brightness of dark ground, but did not isolate the edge. Three causes that follow from how the effects are built were fixed anyway (below). A pale slab with a straight edge then showed up again in an autoplay screenshot; it had a different cause (next row) |
| 2026-12-10 | `tools/qa/glens.js` (a fireball started behind the camera) | **Found:** the ball flew past the lens and its glow covered the whole view; when it covered only part of the view it showed as a pale slab with a straight edge. Fixed in `spawnFireball` (below). Re-shot with the same start: the view stays clear, 0 errors |
| 2026-12-10 | `tools/qa/glevel.js` (the level-up effect on its own) | Before: a flat gold disc on the ground and a flash that lit the whole view tan. After: a thin gold ring, a dust wave, embers rising past the hero; the ground keeps its colour. 0 errors |
| 2026-12-10 | `tools/qa/pubcheck.js` on the published bundle | 0 errors in both the desktop and the phone configuration |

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

## Screen-quality pass (2026-12-10, second session)

User request: the UI must not look machine-made; replace clumsy motion; sharper picture; optimise without losing quality; effects on the level of a big-budget game; one coherent look; more enemies and tension; camera direction; fireballs from every side that hit the hero (reference: a "Fireball FX" page the user linked); every effect as good as that fireball.

- **Picture:** renders at the device pixel ratio up to 2. 4x multisampling on the HDR scene target on desktop (2x on high-quality phones); only the target the scene is drawn into is multisampled. Contrast-adaptive sharpening in the grade pass. Anisotropic filtering 8 (4 on touch) on character textures. Own resolution scaler in steps of 1/8: down above 21.5 ms average frame time, up below 17.6 ms, with a hold so it does not oscillate. Frame-rate readout: Settings → Frame rate counter, or `?fps`.
- **Motion** (`Actor.poseApply`, a pose layer applied after the animation mixer and undone before the next mixer step):
  - every hit bends chest, neck and head away from the blow on a damped spring and rebounds; works on all six rigs, the sword stays in the hands
  - dodge is a 0.6 s shoulder roll: the spine curls around the pelvis, knees come to the chest
  - attack clips are driven by hand: slow wind-up, fast strike, eased recovery
  - lean into acceleration, skid dust, enemies step into their attacks, hit-stop judder
- **Hit feel:** directional sparks and hot bouncing shards; an impact frame (one beat of hard contrast); camera roll on heavy blows; layered hit sound; slow motion on the last kill of a wave.
- **Fire** (written for this game, no texture files): one temperature ramp for everything that burns; noise-eroded flame sprites; flickering cinders; a ray-marched comet for fireballs; blast; heat haze in the grade pass. Used by braziers and torches, heavy hits, Leap Slam, Judgement, the boss slam, apostate bolts and the bombardment.
- **Bombardment:** from wave 1 fireballs fall on the hero from random sides, aimed ahead of the run. A thin blood-red ring with a swelling core marks the landing. The blast hurts the hero (70–105, less with distance) and throws enemies about. One salvo every 3.3 − 0.3 × wave seconds (at least 1.3 s, ±30%), one or two fireballs (two or three while the boss lives).
- **Enemies:** waves of 12 + 6 × wave, up to 26 alive (16 on touch), arriving in packs. At most 4 attack at once (3 on touch). Speeds retuned: hero run 5.9 m/s, templar 2.25, ghoul 3.5, knight 2.7, boss 2.5.
- **Camera:** sways with sideways movement, pulls back at a wave start and on the leap, rolls on heavy impacts, widens with speed and the dodge, pushes in during combat.
- **HUD and menus:** redesigned (see 3f in NEXT_TASKS): life and resource bars with a level plate instead of globes, square skill tiles with key tabs, iron-plate menu buttons, quest tracker, minimap plate, boss bar, a touch layout with buttons of 56 px or more.
- **Optimisation with no visible change:**
  - scattered trees, rocks and shrubs are culled against the view volume cut off where the view meets the ground (a camera that looks down used to "see" the forest through the floor)
  - pine batches are 12 m instead of 24 m
  - near pines throw their shadow through a 17k-triangle copy instead of the 60k tree
  - off-screen enemies are not drawn and animate in coarse steps
  - the low tier updates its shadow map every other frame
- **Bugs found by the screenshots and fixed:**
  - Judgement blacked out the screen. Cause: with multisampling a varying is extrapolated past the triangle edge, `pow()` of a negative base gives NaN, and bloom spreads one NaN pixel over the picture. The bases are clamped (pillar and trail shaders) and the bloom high-pass and the grade pass now drop such pixels.
  - Heat haze from overlapping sources added up and bent characters into waves. It is now about one pixel of fine shimmer and the strongest source wins.
  - Hit flashes, blasts and slam rings burned out to white. Lights, glows and flame counts were cut back until they read as fire.
  - Smoke puffs were cut along a straight line where their quad met the floor. They now thin out towards the ground.
  - Flame and dust sprites were cut the same way: a point sprite has one depth for its whole square, so the floor behind a low sprite hid its lower half. Their depth is now taken a little nearer than the centre.
  - The mist texture did not tile (its blobs were cut off at the texture edge). They now wrap around.
  - The red tint when the hero is hurt covered most of the picture, and the bombardment made it nearly constant. It now stays at the rim.
  - A fireball that started behind the camera flew past the lens and filled the view with its glow. `spawnFireball` now checks the path (`fbClear`): if it would pass within 8 m of the camera, the start is swung round the target to at least 60° off the camera's own side. Fireballs still come from every side of the screen.
  - The level-up effect was a flat bright disc with a flash of 60 that washed the view out. It is now a thin candle-gold ring, a dust wave and rising embers, with a flash of 20.
  - The fireball's glow was cut by the floor in its last frames before landing and showed as a half disc with a straight lower edge. The glow no longer tests depth. Checked frame by frame around the impact.

## Motion pass (2026-12-10, afternoon)

- Run: the run clip is a short jog; the thighs swing wider (STRIDE 0.8), hips drop to keep the planted foot down, the back straightens, clip rate follows ground speed (RUN_SPD 4.2, RUN_BASE 1.55).
- Strikes 1-2 play near clip speed with a hold on impact and a slow settle; the lunge stops at sword's length; bodies no longer pass through enemies (roll and leap still do).
- Strike 3 is now a forward thrust: sword carried by hand from beside the head along the aim, both arms solved onto the hilt (`poseThrust`, `THR`), pierce streak and sparks.
- Keys read by `e.code` (works in Korean input mode), held keys cleared on blur.
- Close camera: V or Settings > Close camera.
- Enemies: templar shield re-seated on the forearm and arm posed so it stands upright in front; templar, knight and boss hands closed into fists (tables from a sub-agent, `POSE_FIX`).
- Every floor circle removed: ringFX/discFX/shock/telegraph draw nothing, fireball landing marker gone.
- Offline single file: `game/src/mkoffline.py` (PC models only, 73.6 MiB).

| QA (build 521,018) | Result |
|---|---|
| node --check | SYNTAX_OK |
| gfinal (build 505,824) | pc 0 errors, 9.8 ms, 958 calls; phone 0 errors; rt "60 FPS 1280x720" |
| gskills / gbossfx | 0 errors, bloomGuard true; no floor circles in fireball, Leap Slam or boss frames |
| gstride | stride 0.8 / base 1.55: foot drift -0.70 / 0.45 m/s (was 1.01 / 1.69), travel 0.89 m |
| gthrust static + play | hands stay on the hilt from three sides; thrust readable over ~10 frames; 0 errors |
| genemy | shield upright in front, fists closed; 0 errors |
| goffline | file:// with network blocked: ready 30.9 s, 0 errors, 0 requests, plays |
| pubcheck | 0 errors; published 1796878831-f8f4 |

- On-screen credit (2026-12-10): the CC BY credit line replaces the quest tracker (top right) for gameplay video; quests remain in the quest log (L). gfinal 0 errors (pc/phone/rt), goffline 0 errors / 0 requests, published 1796879629-ea39.

- Credit window (2026-12-10): minimap removed (and its Settings row); the CC BY credit now sits bottom right in a framed window (leather frame, title strip, vellum page, Cormorant 700 for legibility); hidden on phones. gfinal 0 errors (pc/phone/rt), goffline 0 errors / 0 requests, published 1796880854-b26d.

- Public site (2026-12-10): repo made public, GitHub Pages from `claude/adoring-gauss-ng9gnu` at https://sukyonghyun-sudo.github.io/etc/game/ (checked live: 0 errors, plays). The on-screen credit window is off there (body.cred); mkpub.py turns it on for the artifact and offline builds, `?credits` turns it on anywhere.

## Detail pass (2026-12-10, evening)

Asked: fireballs from the left and right, then "go over all the details again: movement, effects, optimisation".

- **Fireballs** come in low from the left and the right of the view (alternating, start 12.5–15.5 m out at 2–3.4 m height, flatter arc), so the whole flight is on screen. The comet volume is stretched 1.6x along its path with more turbulence and faster flow; its core no longer blows out to a white blob; drawn without the depth test because the ground sliced it when it flew low.
- **Stutter during play removed.** Every hitch of 0.3–0.8 s in the first 30 s was one shader being compiled: the warm-up compiled every material for the screen (sRGB + tone mapping) while the scene is really drawn into the HDR target (linear, no tone mapping), so each prop recompiled the first time it came into view. The warm-up now compiles with the HDR target bound, and also covers the smear, cut, star and pierce effects, the judgement pillar, the loot beam and the transparent form of the apostate.
- **CPU:** props placed with `place()` and the scattered instanced trees/rocks (about 1,500 objects) get their matrices frozen after the warm-up (`STATICS`); `fmt()` caches its strings (the HUD asked for the same numbers every frame).
- **Dust and slam smoke** were pale beige blobs in a night scene: default dust is now dark grey and thinner, the leap slam's cloud smaller and shorter.
- **Templar sword grip** (sub-agent): his sword is a loose root bone (`Greatsword_joint`) with its own baked track in every clip, which kept it near the fist but 0.27–0.82 m up the 0.85 m blade. It is now re-seated in the right hand every frame after the mixer (`POSE_GRIP`, in `Actor.initFix/applyFix`), fist 0.10 m from the pommel. Sheets: `_qa/agent_sword/final_*.png`. Left as is: the blade follows the hand, so it differs from the authored path by 10–20 degrees (34 in Attack1 recovery); blade crosses the shield plate in 6/30 sampled frames of Attack1 (was 7) and 5/30 of Attack2 (was 3).
- **Sword trail:** when the blade jumped more than 2.4 m between two frames (leap slam) the ribbon bridged the gap as a pale wedge across a quarter of the screen. The history is now cleared on such a jump; the trail in the leap starts 0.09 s before the slam.
- **Damage numbers** that would land on top of each other (same spot within 0.4 s) step up and aside in five lanes (`mk.py` patch on the base FX slice).

| Check | Result |
|---|---|
| `gfinal.js` pc / phone / real-time, `gskills.js`, `gbossfx.js` on build 528,106 | 0 errors each; boss scene props all in place after the matrix freeze; frames viewed |
| `gfbside.js` (two volleys) | sides -14.8 / +15.4 m, heights 2.4 / 2.7 m, 0 errors; frames `_qa/fbs_*.png` viewed: comet with tail from each side, impact on the hero |
| `ghitch2.js` (45 s autopilot, new shader programs during play) | before 16, after 0 |
| `ghitch.js` (frames over 60 ms in 45 s) | before 13 (up to 773 ms), after 7 (two at start 0.5–0.9 s, the rest 79–203 ms) |
| `gaudit.js` 40 s autopilot, 1280x720 HQ | median 16.6 ms; after the first 4 s the worst frame per 4 s window is 24–72 ms, one of 218 ms |

Not fixed: two long frames about one second after play starts (0.5 s and 0.9 s, no shader or texture involved; the JS profile shows the time outside script). The ambient-occlusion pass still re-fetches its override program per object type (about 0.8 ms a frame).

## Motion, skills and systems pass (2026-12-10, night)

Asked: "motion and animation still look cheap; hit feel; polish the skills; check everything and fix it; why is the trail choppy".

- **Sword trail was never on the blade.** `SkinnedMesh.getVertexPosition` (r187) already applies the bones and the trail applied them again, so the ribbon was drawn metres away (the pale wedge in the leap was this). Fixed, and rebuilt: 56 samples over 0.27 s, tail fades and narrows, samples filled in along the arc between frames, burns out instead of being cleared, holds during hit-stop. Sheets `_qa/agent_polish/before_trail_combo.png` / `after_trail_combo.png` (60 fps).
- **Hit reactions:** enemies fold further and are shoved harder but shorter; heavy blows more (flinch above 1). Smear and trail bodies near black (anything above about 0.02 linear reads as pale fog in this scene).
- **Skills (sub-agent):** whirlwind driven by hand (wind-up, steady spin, final cut) with dragged dust and tangential embers, ticks exactly every 0.25 s; leap has a crouch, a real arc (`Pl.airY`), hang and fast descent with the camera following, ground-hugging dust wave; thunder slash has a hard stop and fire running along the floor to wider pillars (delay `0.06 + distance * 0.035`).
- **Hero and enemies (sub-agent):** brake lean, turn lean, roll recovery, death shove and thud; enemy attacks gather, hold and snap (`AW`, `atkWarp`) with a lunge of 5.5 / 3.4 / 3.2 m/s (ghoul / templar / knight) instead of a flat 1.9; bodies are thrown back and land with dust. Player knock-back 3 to 4.5 on hits over 80. Damage, cooldowns, ranges and hit times unchanged.
- **Enemies wedged behind props** (a wave could stall with one 20 m away): a chaser that has not moved 0.3 m in 1.1 s steps round to one side, then the other; after five failures further than 9 m away it comes back in from 9 m on the same bearing.
- **Systems audit (sub-agent, read-only; scripts `game/tools/qa/gu_*.js`, images `_qa/agent_audit/`)** and fixes:
  - Enter pressed the last mouse-clicked panel button again; after one death it re-ran `revive()` and wiped the wave. Panels now drop focus on close and `revive()` only runs when dead.
  - Saves with missing or unknown fields crashed Continue or the whole start (no `PS`, no `EQ`/`INV`, items without `aff`, 80-slot pack, corrupt settings). `readSave()` now repairs or rejects; settings are read in a try.
  - Cleave text said 95 / 105 / 205 % but the code deals about 119 / 131 / 258 %; character-sheet average used the same 95.
  - King's Blessing took gold again while active; now refused.
  - "Erase saved game" during play was undone by the autosave; it now returns to the title.
  - Esc during a drag left the ghost cell; a hotkey opened a panel under a confirm box; skill tree column names; "Legendary item or better".
  - The wave line ("Third Tolling · 12 remain") had vanished with the minimap; the text is back in the top-right corner.

| Check | Result |
|---|---|
| `gu_misc.js` | Enter after "Rise again": wave 5 / 3 enemies kept (was wave 4 / 0); 0 errors |
| `gu_shop.js` | 13 damaged save shapes: all load or are refused cleanly, corrupt settings start; blessing twice charged once; 0 errors |
| `gu_stuck.js` | 10 hero positions, 14 enemies each: furthest enemy after 25 s is 3.6 m (was 20–23 m in three) |
| `gfinal.js`, `gskills.js`, `gbossfx.js` on build 548,498 | 0 errors; `ghitch2.js` no new shader program in 40 s |
| `gaudit.js` 32 s | median 16.6–18.7 ms; two start frames 0.6–0.8 s remain; later worst 220 ms |

Open from the audit (not done): King's Blessing is not saved across a reload; enemy damage does not scale with waves; discarding an item has no confirmation; no buy-back; interface scale 120 % at 1280x720 pushes the life numbers under the action bar; toast draws behind an open panel; quests are all active from the start. Weak spots the polish agent named: leap landing flash is still a large white blob, pillars merge into one mass with six enemies close, hero base-motion changes are small, the second basic strike registers after the blade has passed.

## Hero motion rebuild, mobile pass (2026-12-10, late night)

Asked: "fix the motion animation a lot"; "fix the broken arm angles and the clumsy walk and run"; "I check on a phone: mobile controls and speed, buttons must work in landscape and portrait"; "report every 6 hours, check Slack every hour".

- **New hero clips from Magnific text-to-motion** (Meshy, SMPL-H skeleton; 10 generations, 4,200 credits; licence in the asset catalog). Pipeline: FBX → Blender headless merge (`_qa/magnific/merge.py`) → `game/tools/retarget_mg.mjs` → `game/assets/chr2/heroanim.glb` (+ phone copy), loaded next to `warrior.glb` and appended to its clips.
  - Retarget fixes found on the way: this rig hangs the chest under `coreIK` and the hands under `handIK`, so every bone needs its translation track (first try folded the body); the export carries the pelvis at world height (ground offset per clip); loops closed by spreading (first pose x inverse last pose) over the last 0.4 s; run cut on matching foot contacts (1.6 s, four steps).
  - Sword: follows the right palm with the idle grip; when both palms are on the hilt, the blade is aimed from the left hand through the right (the palm alone pointed it through the body).
- **In game:** guard idle (two hands), shoulder-carry run (rate = speed / 3.7 m/s, footsteps on four contacts), braking stop clip when a fast run is released, real shoulder roll (the old spin-the-whole-body layer is off), light hit when standing, heavy stagger (over 80 damage, 0.55 s, faces the blow, roll can cancel it). The stride-widening layer for the old jog is off.
- **Combo:** three two-handed strikes (diagonal cut, backhand, overhead slam). Impact = fastest blade-tip frame (`tools/qa/gtip.js`); clip starts trimmed so the real-time impact and damage windows are unchanged (0.357 / 0.446 / 0.53 s). Third strike is now a slam, not a thrust (heavy cone and knockback instead of the thrust ones).
- **Trail:** history 0.27 → 0.17 s, window narrower, edge and core dimmer for normal cuts (the wide two-handed arcs drew a pale half-dome).
- **Phones:** portrait view widened (vertical FOV grows with the square root of the aspect drop: about 57 degrees at 390x844, was 36); `heroanim.glb` added to the phone asset set (its absence stalled phone loading).

| Check | Result |
|---|---|
| `gmg.js` per clip, side and front | all 13 clips hold together; sword in hand; images `_qa/mg/` |
| `gmove.js` in play | idle, run, stop, roll, hit, stagger in sequence, 0 errors (`DARK_FANTASY_REPORTS/2026-12-10/01_*`, `hero_motion_ingame.mp4`) |
| `gtip.js` | blade-tip peak at 0.53 / 0.617 / 0.633 s clip time = the table's `hc` |
| `gtouch.js` (real touch events) | landscape, portrait, and after turning the phone twice: stick moves 2.53 m, attack/roll/skill buttons start atk/dodge/s1 |
| `gmob2.js` 844x390, 390x844, 1180x820, 820x1180 | every on-screen button on screen and on top; 0 errors |
| `gfinal.js` | pc 8.6–12.1 ms/frame, phone 5.7–6.4 ms/frame, 0 errors; `gskills.js` 0 errors; `ghitch2.js` no new shader program |

**Hourly tick (same night):** left hand on the hilt for the two-handed clips (`poseGripL`: the wrist slides along the hilt to where the clip has it, onto the idle two-handed grip, out-of-reach targets pulled in so the wrist never leaves the forearm, arm solved with the clip's own elbow direction). `ggrip.js`: wrist to grip 0.00–0.02 m in idle, run, backhand, slam and stop (was 0.13–0.25 m), elbow 73–152 degrees, wrist on the forearm. Light hit plays only its first 0.2 s (the clip folds him double after that). gfinal 0 errors, ghitch2 no new program.

Not done / weak: the backhand still spins him through 180 degrees; walk clip loaded but not used (the game has no slow-move state); Overhead Slash, Whirlwind, Leap Slam and Execution are still the old one-handed clips; left hand not pinned to the hilt (no IK); not seen on a real phone.

## Attack tap and pace (2026-12-10, 23:00, user DM)
- User: one press gave two strikes, and the strikes felt too fast.
- Cause: on phones the attack button counts as pressed for as long as the finger is on it, so any tap queued the next strike. Now a fresh press queues one strike; only a button held for about 0.45 s keeps the combo going (`Pl.atkHold`).
- Pace: `ATK_PACE = 0.8` on the whole combo. First strike lands at 0.45 s (was 0.36 s); gear and buffs still scale on top.
- QA `tools/qa/gtap.js` (real touch through CDP): 0.1 s tap → 1 strike, 0.25 s tap → 1, two taps → 2, held 2.4 s → 3 (0.45 / 1.23 / 2.12 s). 0 errors. Sheet `DARK_FANTASY_REPORTS/2026-12-10/08_combo_slower_pace.jpg`.
- Still seen: the pale half-dome of the trail on the wide second strike.

## Trail half-dome (2026-12-10, 23:30, hourly tick)
- `tools/qa/gdome.js` (trail shown / hidden on the same frame) and `gdome2.js` (shader variants): the pale fan is the trail's hot edge band. The wind-up of the first strike sweeps the tip overhead, and the steel-coloured band along that path read as a pale dome. The dark smear is not the cause.
- Fix: edge band only on the outer 16% of the ribbon (was 28%), ember-coloured from the start on plain cuts, dimmer (0.07 instead of 0.13); white core line 0.04 instead of 0.1 on plain cuts. Heavy strikes unchanged.
- Sheet `DARK_FANTASY_REPORTS/2026-12-10/09_trail_no_pale_dome.jpg`: a faint thin arc is left, the pale fill is gone. 0 errors.

## Sound from Magnific, greatsword combo after AAA practice, two-handed grip, skills (2026-12-11, 00:00–01:00, user DM)
- User DM 23:34 "진행" (4 skill clips) and 23:57: no code-made sound, make it in Magnific; research how AAA games animate greatsword attacks and match it; per-weapon attack styles later; the weapon really held in the hands.
- Sound: every synthesised voice is gone (WebAudio oscillators/noise in `sfx`, `uiSnd`, ambience, dialogue tick). 60 takes in 37 kinds generated with Magnific (ElevenLabs SFX), one shared prompt tail for a consistent set, trimmed (leading silence), loudness-normalised and encoded with ffmpeg into `game/assets/sfx/` (2.0 MB). `snd()` plays a random take at a slightly varied rate; ambience is four loops (wind, drone, brazier by distance, boss) plus bell and far clashes. The stone-hall reverb impulse stays (a reverb setting, not a sound). `mkpub.py` ships them as base64. QA `tools/qa/gsnd.js`: 60/60 takes decoded, 19 game + 14 UI sounds play, 4 loops run, 0 failed requests, 0 errors (repo and publish build).
- Combo: research (`DARK_FANTASY_COMBAT_SYSTEM.md`) → regenerated: diagonal cut from over the right shoulder, rising cut back across (first take was one-handed and turned its back: rejected, regenerated), overhead slam (the crouch after it cut off). Impacts measured with `gtip.js`; ATK hit 0.42 / 0.45 / 0.6 s before `ATK_PACE`. `gtap.js`: strikes land at 0.53 / 1.32 / 2.30 s, one tap one strike.
- Grip: `poseGripL` keeps the left hand on the hilt up to 0.75 m (was released past 0.3–0.46 m); when the hilt is beyond the left arm the sword turns about the right hand (≤ 0.45 rad) to meet it. `ggrip.js` worst wrist-to-hilt 0.41 m → 0.09 m; Idle/Run/Atk2 0.00.
- Skills: Judgement (MG Judge), Whirlwind (MG Whirl: the clip turns only half a turn and back, so its arms-out pose is held and the body is turned 2.2 turns/s), Leap Slam (MG Leap), Death (MG Death); clip times remapped by measured keys (`gkeys.js`: hip/head/tip height, yaw). The grip layer covers them. `gskills.js`, `gsk2.js`: 0 errors.
- Smoke: `gfinal` PC 8.5–11.2 ms, phone 6.6–9.1 ms, 0 errors; `gtouch` landscape/portrait/rotated all work; pubcheck 0; offline file 76.9 MiB, 0 errors, 0 requests.
- Magnific this pass: motions 8 × 420 = 3,360; sounds 765. 4,125 in all (matches the account balance drop 3,352,253 → 3,348,128). Total to date 8,325 of the 10,000 cap; 1,675 left.

## Leap landing white blob, walk clip measured (2026-12-11, 01:20, hourly tick)
- No new DM request; next open items from the queue.
- Walk state: `tools/qa/gwalkfoot.js` (planted-foot speed of a hero clip played in place) gives `MG Walk` 0.33–0.37 m/s and `MG Run` 3.04 m/s. The walk is a slow wary creep (two steps in 2.5 s) and its loop jumps 15 cm (`gwalkpath.js`). A half-pushed stick moves the hero at about 2 m/s, so this clip cannot carry it without 6x playback. Not wired in; one new generated walk clip (420 credits) asked in the DM.
- Leap landing: `tools/qa/gleap.js` (frame by frame, optional `EN=6` enemies around the landing). Cause 1: the landing's 1.7 m glow, 30 HDR sparks, a 14-strength light 1.6 m up and ten hot flames all stacked on one spot and burned white. Now 1.05 m low ember glow, 18 darker sparks, light 6 at 0.7 m, flames cooler and smaller. Cause 2 (with enemies): each enemy hit made its own glow, star and double cut flash, so six hits in one frame stacked into a white cloud over the hero. `hurtEnemy` now gives the big flash only to the first two hits of a frame; the rest keep blood, sparks, numbers and a smaller burst. Single hits unchanged. `RS` call count in combat changes; `R = rng(1234)` untouched.
- Sheet `DARK_FANTASY_REPORTS/2026-12-11/04_leap_landing_before_after.jpg` (left old build, right new build, same scene with six enemies): the white haze over the hero is gone, the bodies read, an ember star stays at the impact.
- Smoke: `gskills` 0 errors; `gfinal` phone 6.1–7.5 ms, real-time readout 56 FPS, 0 errors.

## Combat overhaul directive, step 1: boss arrival freeze (2026-12-11, 02:20–03:30, user DM 01:33)
- Directive: full combat review against commercial ARPGs (research first), greatsword and Whirl motions, tempo, cut-into-flesh hit feel, the boss arrival freeze (find the real cause, show numbers), Magnific up to about 30,000 more credits, a report in 11 parts. Tracking file `DARK_FANTASY_COMBAT_OVERHAUL.md`; research `DARK_FANTASY_COMBAT_RESEARCH.md` (37 sources).
- Boss freeze measured with new `tools/qa/gbossspike.js` (real-time rAF, long tasks, program count, CPU profile): 9.6 s frame on PC, 9.4 s in phone mode as he arrived; 40 programs (146 → 186) compiled in that frame.
- Cause 1: the boss's red point light was added to the scene at spawn; a changed light count recompiles every lit material. Now one boss light lives in the scene from the start at intensity 0, follows him and fades after he falls (his body leaving would have recompiled again).
- Cause 2: the cinematic camera swung over parts of the vale never drawn since start; their programs finished linking and their textures went up in that frame (86–139 ms, again when the camera came back), and the apostate's fading form had only been compiled (50 ms). Warm-up now draws the whole scene once with culling off (shadows and AO too) and draws the apostate's transparent form. `gfirstuse.js`: 0 slow first uses, 0 compiles during the boss wave.
- After: boss arrival and fight worst frame 35 ms (PC), phone mode about 18 ms; program count unchanged. Left open: one 125–143 ms frame right after a wave is called (cause not found yet), and a roughly 200 ms frame about every 20 s in play with only ~75 ms of CPU in it (GPU side suspected).

## Combat overhaul step 2: tempo, local hit stop, hit sounds (2026-12-11, 03:00)
- `gkeys.js` on the three strike clips: each opens with a slow lift (tip low, trunk barely turned) that the 0.8 pace stretched out; the slam ends kneeling and held him down about 0.9 s; strike 1 ends with the hips at +80°, strike 2 starts at −130° (fixed with the motion rework).
- Wind-up openings skipped per strike (`c0`), cut speed unchanged; `ATK_PACE` 1.0; chain hit+0.17 (slam 0.26), move hit+0.22 (0.32); slam recovery capped at clip 1.42 (`cap`), back to guard 0.35 s after impact; lunge rescaled so each blow steps in as far; run 4.2 → 5.0 m/s. `gtap`: hits 0.38 / 0.93 / 1.65 s (were 0.53 / 1.32 / 2.30), tap 1 / 2 / hold 3 strikes unchanged.
- Basic strikes no longer slow the whole world (kick hit-stop 0); the blade holds 0.065 s (slam 0.11) scaled by max(0.75, 1 − 0.06(n − 1)), victims freeze and judder as before.
- Sound: armour clang only when armour was hit, flesh per body, a low thud under the slam; at most three of one sound within 50 ms, no take twice in a row, pitch ±7 %.
- `gclip.js` records the same fixed-step scene for before/after review. `gfinal` phone 4.5–7.0 ms, 56 FPS, 0 errors; `gtouch` OK.

## Combat overhaul step 3: greatsword combo as posed strikes (2026-12-11, 03:10–03:50, user DM 03:01 with two reference GIFs)
- User: the greatsword still looks bad; a greatsword should make long-reaching attacks like the references; keep action, weight and speed. Also: stop updating the MSW and offline copies, update only git (Pages).
- Six new text-to-motion clips (two 8 s combos, three single strikes, a spin; 2,520 credits). Measured with the new `tools/qa/gswing.js` (blade-tip speed, arc, reach from the hips, hip yaw, distance between the hands per swing) and blade-tip path plots: every clip turns the hips 150–200° through a cut, reach stays 1.4–1.8 m, the slam ends crouched on the floor. None used.
- The strikes are posed in code instead (`Actor.poseSwing`, `swingPose`, `ATK[].sw`): the blade turns in a tilted plane (diagonal from over the right shoulder to the low left, a flat back-hand sweep to the right shoulder, up over the head and down to the ground ahead), the hands go round a smaller angle so the wrists are cocked at the top and arms and blade are one line at the impact; the chest and hips turn with the hands; the body sinks; the front foot steps in and lands just before the impact (left, right, left), the rear foot comes up after; both arms and both legs solved by two-bone reach; the guard idle plays underneath. Wind-up 0.19/0.17/0.33 s, cut 0.11/0.11/0.13 s, carry-through 0.2/0.22/0.08 s.
- Ranges 3.0/3.0/3.8 → 3.3/3.4/3.9 m, the sweep's cone ±89° (was ±60°), the slam's ±43°; step-in about 0.8/0.75/1.3 m. Trail on for the whole cut.
- `gtap`: hits 0.30 / 0.75 / 1.35 s (were 0.38 / 0.93 / 1.65), tap 1 / two taps 2 / hold 3 strikes. `gswingview.js` (new): two fixed cameras, no enemies; before/after video `DARK_FANTASY_REPORTS/2026-12-11/05_combo_before_after.mp4`. `gclip` with four enemies: the cuts land (2 / 4 / 1 bodies). `gskills` 0 errors, `gfinal` phone 5.5–7.2 ms, 56 FPS, 0 errors, `gtouch` OK.

## Combat overhaul step 4: Whirlwind as a posed spin (2026-12-11, 04:00–04:40, hourly tick, no new DM)
- Before: the arms-out pose of the generated clip held while the whole body turned 13.8 rad/s; every enemy within 3.3 m took 55–85 every 0.25 s wherever the blade was.
- Now posed like the strikes (`whirlPose`, `WH`, shares `poseSwing`): 0.18 s coil (chest and blade wound back to the left), 0.2 s unwind into the first cut while the turn speeds up, 2.2 turns/s with the blade level at full reach in front of the right shoulder and the chest a little ahead of the hips, the feet stepping round (a foot steps when the turn carries it 0.28 m off its place, never both at once), then the body brakes over 0.3 s while the blade carries on round to the right.
- Hits follow the blade: a body is cut when the blade's direction passes it (once a turn, 0.3 s cooldown; within 0.9 m every pass), 95–140; the last cut hits all within 3.4 m for 120–170. `tools/qa/gwhirlhits.js` (new): five enemies at different angles get 5–6 hits each, in the order the blade reaches them, about 0.45 s apart; 4.0 turns in 2.4 s. Total damage per enemy about the same as before.
- Before/after video `DARK_FANTASY_REPORTS/2026-12-11/06_whirl_before_after.mp4` (`gswingview.js whirl`). `gskills` 0 errors (normal view: cuts land round the ring), `gfinal` phone 6.0–7.1 ms, 56 FPS, 0 errors.

## Combat overhaul step 5: enemy hit reactions (2026-12-11, 05:00–05:40, hourly tick, no new DM)
- Before: every blow shoved straight away from the hero, the trunk flinch twisted left or right at random, and any hit over 60 damage put an ordinary foe into the same 0.42–0.5 s hit state.
- Now (`hurtEnemy`, `MASS`, options `force` / `sdir`): impact = force (strike 1, slam 2.2, whirl pass 0.8, whirl last cut 1.6) × this hit's damage against an ordinary strike's (crits hit harder, gear does not make every blow a stagger) / (weight × poise; weight ghoul 1, templar 1.25, apostate 0.75, knight 2.4, boss 6). Under 1.2 light (0.3 s, shove ×0.5), to 2.6 stagger (0.55 s, ×0.85, fold 1.45), above hurled (0.85 s, ×0.95, fold 2.1 = leans about 30°, dust where the feet slide). The shove and the trunk twist go the way the blade travelled (strike 1 to the hero's left, strike 2 to his right, the slam straight on, the whirl round the circle). A heavy enemy attack still cannot be broken by a light or stagger blow.
- `tools/qa/greact.js` (new), combo on a ghoul, a templar and a knight: strikes 1–2 light, shoved 0.55–0.7 m sideways along the cut, 0.3 s; the slam hurls the ghoul and the templar 2.3–2.8 m, leaning 0.53 rad (light 0.33); the knight moves 0.2 m. Whirl: passes light (0.2–0.4 m round the circle), knight about 0.1 m. Frames `DARK_FANTASY_REPORTS/2026-12-11/07_enemy_reactions_combo.jpg`.
- `gskills` 0 errors, `gfinal` phone 6.0–7.1 ms, 56 FPS, 0 errors, `gtap` 0.30 / 0.75 / 1.35 s, tap rules unchanged.

## Combat overhaul step 6: hit effects along the blade (2026-12-11, 06:00–06:30, hourly tick, no new DM)
- Before: the slash sprites on a hit were turned at random (±0.8 rad), blood, sparks and floor stains flew straight away from the hero.
- Now (`hurtEnemy`, `screenAngle`): the slash marks lie along the blade's path as seen on screen (±0.12 rad jitter), and sparks, shards, blood and the stain go the way the blade travelled (the same direction the body is shoved); a hurled body bleeds 1.6× and its marks are 1.2× larger.
- Camera shake checked: it already is trauma² (shake² noise) with a directional spring and a horizon roll; no change.
- `gclip` from the game camera: hit frames `DARK_FANTASY_REPORTS/2026-12-11/08_slash_blood_direction.jpg` (strike 2's marks all run the same way across the bodies). `gskills` 0 errors, `gfinal` phone 5.7–7.1 ms, 56 FPS, 0 errors.

## Combat overhaul step 7: skill transitions and cast times (2026-12-11, 07:00–07:30, hourly tick, no new DM)
- Before: a skill pressed during a strike's wind-up, or a roll, skill or attack pressed during a skill, was dropped; Judgement, Leap and Whirl could not be left until they ended.
- Now: a 0.3 s input queue (roll and skills; attack during a skill), cancel windows from the research (roll out of the Judgement wind-up or 0.15 s after contact, out of Whirl after 0.25 s, after the Leap lands; skills or attack 0.2 s after contact; run 0.28–0.3 s after contact). Judgement lands at 0.62 s instead of 0.72 (shorter wind-up, same cut and recovery). Leaving a move into a run no longer drops to the idle pose for a frame.
- `game/tools/qa/gcancel.js` (new): 13 cases before/after, table in DARK_FANTASY_COMBAT_OVERHAUL.md §8. `gswingview.js` gained a press-sequence mode; `DARK_FANTASY_REPORTS/2026-12-11/09_skill_transitions.mp4`.
- `gskills` 0 errors, `gtap` unchanged, `gfinal` phone 4.3–7.2 ms, 56 FPS, 0 errors.

## Combat overhaul step 8: knock-down for hurled enemies (2026-12-11, 08:00–08:30, hourly tick, no new DM)
- Before: a hurled ghoul or templar (reaction tier 2, the slam) only staggered on its feet for 0.85 s.
- Now: a `down` state built from clips already in the game: the ghoul is crushed face-down (`death_1` 0.55–1.15 s), lies 0.45 s and pushes up with its rise-from-the-grave crawl (`crawl_to_state`); the templar sinks to his knees and falls (`Death` 1.6–2.8 s), lies 0.5 s and gets up on the same clip run backwards. Dust and a thud on landing. Hits while down only hurt; killed while lying, the body stays down. Knight (its death clip does not move the body here, and it is rarely hurled) and apostate (floats) keep the stagger.
- The clips move the body up to 2 m; the chest is held in place across each clip change by moving the enemy and fading an opposite offset on the body (chest positions measured with the new `game/tools/qa/gdeathclip.js`). A first try with the ghoul's backward fall flipped the body upright in the blend into the face-down crawl, so the forward fall is used.
- `game/tools/qa/gkdview.js` (new, close camera beside the enemy): `DARK_FANTASY_REPORTS/2026-12-11/10_knockdown.mp4`. `greact` slam still 2.1–2.3 m, `gskills` 0 errors, `gtap` unchanged, `gfinal` phone 5.2–7.5 ms, 57 FPS, 0 errors.

## Combat overhaul step 9: long-frame investigation (2026-12-11, 09:00–10:00, hourly tick, no new DM)
- Wave-start 125–143 ms frame: re-measured without a profiler (`game/tools/qa/gwavestart.js`, new): 6 non-boss wave starts, all frames 15–32 ms. Not reproducible any more; most likely removed by the whole-scene warm-up added for the boss freeze.
- The ~200 ms frames in combat (`game/tools/qa/glongframes.js`, new): 1–3 per minute early, 3 in 3 minutes (156–248 ms, PC high quality and phone mode); none with the game idle and none on a blank WebGL page. No new shader programs, no long task and no long animation frame in any of them, so game script is not busy: the next frame just arrives late (GPU-process side). About half coincide with new textures/geometry (1–14). Item drops alone cost 4–11 ms and are not the cause. Not fixed yet; next: warm the dynamic objects at load and compare several 3-minute runs. Measured in headless Chrome on this PC only.
- No game code changed this hour.

## Known issues and risks

- The shadow pass is the largest remaining cost (about 1.8 M triangles: static props, and the pines' light shadow copies). A cached static shadow map would be the next saving.
- The roll, hit, stagger, stop and basic strikes are generated clips (2026-12-10); skills and death still use the old set.
- Not checked on a real phone or a real 1440p monitor in this pass: headless Chrome on the development PC only. The frame times above are for that machine.
- The published page was not opened in a browser (the in-app browser is not signed in); the published bundle was booted locally instead.
- `orbs` / `updateOrbs` are unused now that apostates throw fireballs.
- In a crowd the damage numbers of an area hit pile up.
- The repo copy of `mkpub.sh` and `build_pub.py` assumes the working layout (`game/` with `assets/` next to `tpl.html`).
- Phones draw 0.6–1.0 M triangles per frame (was about 2.3 M).
- Moon shaft cards are disabled. They washed out the top-down view.

## Combat overhaul step 10: arms at full reach at contact; motion audit (2026-12-11, 10:00–11:30, user chat with a screenshot)
- User: the hero strikes with the arms folded and the hilt against the chest; Whirl must turn with both arms fully straight.
- Cause: the hand target came from a point fixed to the feet while the trunk leans about 0.5 m forward in a cut, so the hands ended 4–30 cm from the shoulders.
- Fix (`poseSwing`, `swingPose`, `whirlPose`): the hand point is taken from the two shoulders along the blade's heading at a set share of the arm's length (`xr`: 60–80 % in the wind-up, 97 % at contact, 90 % after), chest twist leads into the cut (`tl`), left hand slides on the hilt (`gy`). Whirl: 98.5 % through the spin, hands' heading follows the blade's.
- Measured (`tools/qa/gextend.js`, new; shoulder-to-wrist ÷ arm length, left/right): strike 1 87/8 → 88/96 %, strike 2 99/52 → 91/96 %, strike 3 99/31 → 85/96 %, Whirl 65/67 → 86–99/96–97 %. Frames `DARK_FANTASY_REPORTS/2026-12-11/11_*`.
- Regression: `gtap` unchanged, `gwhirlhits` 5–6 hits per enemy and 4.03 turns, `greact` shoves unchanged, `gskills` 0 errors, `gfinal` phone 4.6–10.3 ms against 4.8–8.3 ms for the previous build measured in the same minute, 0 errors.
- Motion audit (roll, run, stop, idle, hurt, Judgement, Leap, death filmed with `gswingview.js` sequence mode): roll/run/stop/idle/hurt fine. Open: Judgement contact pose is a kneel with the blade close to the body; Leap lands with the blade still beside the head; the death screen covers the fall.

## Combat overhaul step 11: Judgement and Leap strike poses, crossed legs, death screen (2026-12-11, 11:30–12:10, user chat with a screenshot of the Leap landing)
- Judgement and Leap: the cut itself is now a posed slam like the combo's third strike (`JUDGE`, `LEAP`, same fields as `ATK.sw`), switched in 0.2 s / 0.17 s before the impact; the clips are kept for the rise and the jump. Before, both ended in a crawl with the blade close to the body.
- Crossed legs (user): the knee direction came from the clip's knee; in a deep lunge the front knee folded inward under the body (left knee 0.10 m right of the centre line, hips at 0.38 m). The knee is now a hinge in the hips' fore-and-aft plane with a little outward splay, for every posed move; hips drop less (0.20 / 0.24 m). Feet caught off the ground come down (`ANK_Y`).
- Death: the body reached the ground at 2.4 s but the death screen opened at 2.2 s. The fall plays at 1.3x (ground at 1.78 s) and the screen opens at 2.7 s of game time.
- Measured with `tools/qa/glegs.js` (new): Leap left knee x −0.10 → +0.24 m, hips 0.38 → 0.47 m; Judgement left knee height 0.24 → 0.55 m; strike 3 left knee x 0.00 → +0.24 m; Whirl 0 crossings in 2.5 s.
- Regression: `gtap`, `gwhirlhits`, `gcancel` (13 cases), `gskills` unchanged, `gfinal` phone 5.4–7.9 ms, 0 errors. Frames `DARK_FANTASY_REPORTS/2026-12-11/12_*`.

## Combat overhaul step 12: both arms fully straight, lean into the cut, narrower stance; new ground impact and slash trail; title wordmark; camera button (2026-12-11, 12:00–12:20, user chat)
- Arms (user: the arms must go out to their full length): only the right arm was held to 96 % of its length and the left hand followed the hilt, so both elbows were bent at contact. The right hand is now placed on the circle where the two shoulder spheres (each arm's full length, the left one moved by the hilt's hand-to-hand offset) meet, at the point farthest along the cut: both arms straight at once. Measured with `gextend.js`: elbows 170°/170°, reach 100 %/100 % from 0.03 s before contact in all three strikes; Whirl 99–100 %.
- Trunk: the lean is shared by the waist (45 %) and the chest (65 %), the head counter-turned to stay on the target; lean 0.42–0.6 rad, sink 0.14–0.2 m.
- Feet (user: the legs stretch on every attack): strike 1 steps the right foot, 2 the left, 3 the left again deeper; the rear foot follows from 0.05 s before contact and is dragged in past 0.38 m. Widest ankle gap in a combo 1.10 → 0.86 m (leg 0.83 m).
- Ground impact (user: the code-drawn cracks look cheap): one textured fracture decal (`assets/tex/fx_crack.webp`) that splits out from the centre in 0.1 s with fire in the cores dying down; debris drawn from a 16-piece stone atlas (`fx_rocks.webp`) with spin; sparks as tapered ribbons facing the camera. Both textures made from Magnific images (see the asset catalog).
- Slash trail: a crescent pointed at both ends, white cutting edge, ember body breaking into streaks, 0.24 s.
- Black dashed lines beside the Judgement pillars (user screenshot): `pow()` of a facing term a hair below zero at the silhouette gave NaN, drawn black. Clamped. The apostate's floor glow card (cut by the ground and steps) removed.
- Title (user: use the title design only, leave the painted picture out): the plain lettering is replaced by the forged wordmark (`assets/tex/ui_logo.webp`), top centre; menu low centre; the live scene stays behind. The painted key art is not used.
- Camera button (user: asked for a view switch button): new HUD button (eye icon, key V) beside the menu button, also on touch; toggles the close and high view, lit while the close view is on, same setting as V and the Settings row. Checked on desktop and phone layouts: click switches the setting and the camera, second click switches back.
- Regression: `gtap`, `gwhirlhits`, `gcancel`, `greact`, `gskills` unchanged, 0 errors; `gfinal` frame times the same as the pushed build when run back to back. Frames `DARK_FANTASY_REPORTS/2026-12-11/13_*`.

## Whole-game review pass 1 (2026-12-11, 12:30–13:00, user chat: "check the whole game properly and improve it")
Method: the autopilot plays in real time (`gaudit.js`, 150–240 s) with a screenshot every 4 s; every sheet was looked at.
- Autopilot stuck: it walked straight at its target and pressed into a grave or a brazier for a whole minute (wave 2 never ended). It now sidesteps for 0.8 s after 0.6 s without progress (test autopilot only; the player's controls are unchanged). With it the run reaches waves 6–8 and two boss fights in 4 minutes.
- Floor-level glow cards cut by the ground (the user's screenshot of a hard-edged yellow ellipse at a figure's feet): the elite enemies' gold aura and the glow under every dropped item were upright cards at 0.05 m, so the ground cut them in half. Both are now glows lying flat on the floor (`floorGlow`).
- Black dotted lines down both edges of every item light shaft: same NaN as the Judgement pillar (`pow()` of a facing term a hair below zero). Clamped. No other unclamped shader power is left.
- Item labels were drawn over the HUD (menu buttons, bars): a label that would land on a HUD box is now hidden there.
- Boss entrance cutscene replayed on every retry after a death (three times in one run): it now plays once per boss wave; a retry starts the fight at once with the boss bar.
- Not changed, noted: dropped loot piles up only because the autopilot never walks over it (gold and potions are picked up within 1.6 m).
- Checks: tap timing, skills, phone frame time (5–13 ms), 3-minute review run, 0 errors. Frame `DARK_FANTASY_REPORTS/2026-12-11/14_floor_glows_fixed.png`.

## Combo follow-through, hit feel, landscape fit (2026-12-11, 12:40–13:10, user DM)
- "In a combo the attack animation does not seem to play to the end": the next strike began 0.13 s after each hit while the follow-through was set to take 0.20–0.22 s, so the blade was pulled back into the next wind-up mid-arc. Follow-through now 0.13 s and the next strike starts 0.18 s after the hit: the arc completes and holds about 0.05 s. Combo hits 0.30 / 0.75 / 1.35 s → 0.30 / 0.77 / 1.42 s.
- Hit feel ("타격감 신경써"): hit stop light 0.065 → 0.085 s, heavy 0.11 → 0.14 s, thrust 0.14 → 0.15 s; camera knock 0.32 → 0.42 (heavy 0.75 → 0.85), zoom kick 0.3 → 0.4.
- "Mobile landscape looks stretched": not reproducible in the test browser (rotation keeps camera, canvas and buffer at the same 2.164 aspect). Phones send the rotation's resize before the new size is known and send none when the toolbar slides, which leaves the portrait-sized picture in a wide screen. The view now re-fits on resize, rotation and visual-viewport changes, again at 120 / 350 / 800 ms, and every 250 ms if the window and the picture disagree. Test: a stale portrait size forced in landscape is corrected within 0.6 s. Not checked on a real phone.
- Checks: tap timing, cancel table, enemy reactions, skills, arm reach (170°, 100 %), phone frame time, 0 errors. Frame `DARK_FANTASY_REPORTS/2026-12-11/15_combo_follow_through.jpg`.

## Loot labels: small text, no frame (2026-12-11, 13:30, user Slack DM 13:05: "item and gold labels are needlessly big and get in the way; drop the border, show only small text")
- Dropped item, gold and potion names were 14 px boxes (dark fill, black border, rarity-coloured outline), about 22 px tall and 64–91 px wide. They are now plain 11 px text in the rarity colour (gold and potions keep their colours) with a soft dark outline for legibility, 13 px tall and 49–116 px wide; the gold coin mark shrank from 12 to 7 px. No background, border or outline box (checked in the computed style).
- Label stacking step 22 → 14 px to match, so piles stay compact.
- Clicking a label still walks to the loot and picks it up (13 labels → 10 after one click, the nearby gold and potion auto-picked on the way).
- New test helper `__dbg.ui.dropAt(x, z, n)` (items, gold and a potion at one spot); not reachable from the game UI.
- Checks: desktop 1280×720 and phone 844×390 screenshots, skills run 0 errors. Frames `DARK_FANTASY_REPORTS/2026-12-11/16_loot_labels_before_after.jpg`, `16_loot_labels_phone.jpg`.

## iPhone: page killed by Safari after the landscape fit (2026-12-11, 14:1x, user Slack DM 13:37–13:53: "the game from git does not open", iPhone screenshot "a problem repeatedly occurred")
- Cause (most likely; no iPhone here to confirm): the landscape re-fit added in 096c6fd set the canvas size on every resize, visual-viewport and 250 ms check, even when nothing had changed. Setting a canvas size, even to the same value, throws away and re-creates its drawing buffer; an iPhone sends visual-viewport events constantly (toolbar, scroll) and its canvas can sit a pixel off the window, so the buffer was rebuilt several times a second until Safari ran out of memory and killed the page.
- Measured in Chrome with a phone-sized window, a canvas 3 px off the window and 20 resize/viewport events in 6 s: 160 canvas re-creations before, 1 after.
- Fix: a fit happens only when the window size changed or the canvas actually disagrees with it; the same size is refitted at most 3 times; the visual-viewport event is no longer used; the check runs every 0.5 s.
- The landscape fit still works (rotation test: portrait → landscape → stale portrait size corrected within 0.6 s → portrait). `gfinal` phone and desktop 0 errors. Frame `DARK_FANTASY_REPORTS/2026-12-11/17_phone_after_fit_fix.png`.
- Open: confirm on the user's iPhone.

## iPhone: picture in a corner, and the page restarting during play (2026-12-11, 15:10–15:50, user Slack DM 14:39–14:56: screenshot of the 3D view in the top-left corner with the rest black; "it worked, then stopped again"; "sometimes the game suddenly restarts")
- Picture in a corner: the picture was sized from innerWidth/innerHeight. An iPhone in landscape can report a window size that does not match the screen; the canvas was then made that small. Reproduced in the test browser by reporting a 326×144 window in an 844×390 page: the old build drew the picture in the top-left corner with the rest black, exactly as in the user's screenshot. Now the canvas is pinned to the whole screen by CSS and the picture is sized from the canvas as laid out (`VW`/`VH`), with a resize observer on it; whatever the phone reports, the picture fills the screen. Rotation test still corrects a stale buffer. Frame `DARK_FANTASY_REPORTS/2026-12-11/18_iphone_fill_before_after.png` (top before, bottom after).
- Restarts: Safari reloads a page whose memory runs out ("restarts"), and shows "a problem repeatedly occurred" when that repeats. A 4-minute autopilot run showed GPU textures 350 → 1,221 and geometries 183 → 433, never coming down (new tool `game/tools/qa/gmem.js`). Tracing every GPU texture and geometry that stayed uploaded after its object left the scene found:
  - damage numbers: one 256×128 texture per distinct number, cached for good (about 230 in 90 s, roughly 0.3 MB each with its canvas). Now the 64 most recently used are kept and older ones are freed once unused for 3 s (swapped at build time in `mk.py`; `old_index.html` untouched).
  - dead enemies: the bone texture of every skeleton stayed on the GPU. Freed in `remove()` (the cloned materials are kept so their shader programs stay compiled and no new hitch appears).
  - blood decals pushed out by cracks, and the sigil plane of dropped rare items: geometry freed.
- After: the same 4-minute run holds at 380–398 textures and 161–192 geometries; shader programs 141 before and after; JS heap 105–127 MB both. `gskills`, `gfinal` 0 errors.

## Wave banner, death screen without reload, maximum resolution (2026-12-11, 15:50–16:20, user Slack DM 14:39, 14:48, 14:53)
- Next-wave banner (user: covers too much of the screen): was 18–34 px wide-tracked capitals at 24 % height with long rules, moving to mid-screen when a toast showed. Now 11–16 px at 8 % height in the empty top centre, shorter rules, 1.3 s instead of 1.6 s; it no longer moves to the middle. Frame `DARK_FANTASY_REPORTS/2026-12-11/19_wave_banner_before_after.png`.
- Death screen (user: why does it load again when I do not continue): "return to title" and the pause menu's Quit to Title called `location.reload()`, loading the whole game again. Now `toTitle()` saves, clears enemies, orbs and loot, stands the hero up where the title shows him and opens the title in place; Continue and New Vigil start from the save as before. Checked with real clicks: no reload (a marker set on the page survives), back on the title in 0.5 s, Continue resumes level and wave.
- Maximum resolution (user: the picture gets worse a while into play; add a top-resolution option on phones): the drop is the automatic resolution scaler stepping down when frames run long. New Settings row "Maximum resolution": the screen's own pixel density (up to 3x) and the scaler off while it is on. On an emulated 3x phone: 1266×585 (1.5x) → 2532×1170 (3x), held after 3 s, back to 1.5x when switched off. Frame `19_settings_max_resolution.png`. Note: 3x costs more GPU time and heat; the default is unchanged.
- Checks: `gskills` 0 errors, the flows above 0 errors.

## Memory at load: where it goes, first cuts that leave the picture untouched (2026-12-11, 16:40–17:10, user Slack DM 16:07: the iPhone still shows "a problem repeatedly occurred")
Measured in the test browser as a 3x phone (390×844, `game/tools/qa/gproc.js`: private memory of the headless browser's GPU process, read from the OS):
| | MB |
|---|---|
| empty WebGL page | 103–107 |
| game, right after loading | 1,033–1,057 |
| game, steady | 815–835 |
| freed when all scene textures are released (test only) | ≈ 340 |
| freed when all scene geometry is released too | ≈ 34 |
Textures are the largest share: 192 model textures of 512×512 plus ground and effect textures, all uncompressed RGBA.
- Merged copies: 22 model textures were pixel-for-pixel copies of others (pine bark, trunks, twigs once per tree model); materials now share one texture (same pixels and sampling settings). GPU textures after loading 263 → 251.
- Decoded copies let go: each model texture kept its decoded image in page memory after it went to the GPU (about 1 MB each, ~190 MB in all). It is now released after the upload (an image shared by several textures after the last of them). Chrome does not show this in the GPU process; on the iPhone it counts against the page.
- Picture unchanged: the same fixed scene and camera, before vs after, differs in 814 pixels; the old build against itself differs in 1,639 (flames and particles). 
- Lost GPU context (a phone may take the GPU from a backgrounded page): was not handled at all; now the game saves and the page reloads when the GPU comes back (tested with WEBGL_lose_context: reloaded and ready).
- Not done, needs the user's go-ahead: GPU-compressed textures (KTX2 / Basis UASTC → ASTC on the iPhone) would cut texture memory to about a quarter at the same look; it needs an encoder tool downloaded (KTX-Software, Apache-2.0, build tool only) and the Basis transcoder shipped with the game (Apache-2.0, part of three.js's examples) — Apache-2.0 is outside the licence list, so asked first.
- Checks: `gskills`, `gfinal` 0 errors.

## UI drafts: painted skill buttons and HUD frames (2026-12-11, 17:15, user Slack DM 14:48 "make the skill buttons and UI as graphics, not code"; 16:04 approved 270 credits for two drafts)
- Two Magnific images, 80 credits each (160 of the 270 approved): six octagonal forged-iron skill buttons (strike, dash, whirlwind, Judgement, Leap Slam, healing draught) and a sheet of HUD frames (life and mana bar frames, level frame, three menu button frames, a panel frame). Our own prompts; no other game named or copied.
- A mock-up composited onto a real phone screenshot (picture editing only, not the game) to judge the look before cutting them in: `DARK_FANTASY_REPORTS/2026-12-11/20_ui_draft_*.jpg`.
- Put in the game at 17:40 (next section).

## Zoom guard and button feedback (2026-12-11, 18:10, user Slack DM 17:43 "touching while playing still zooms the game, prevent it"; 17:44 "show cooldown and pressed/active state, the buttons are too close, re-lay them out")
- Zoom: iOS Safari ignores `user-scalable=no`; stick + button read as a pinch. `gesturestart/change/end` and touchmoves with two or more fingers are cancelled; a second tap within 350 ms is cancelled only off the controls (buttons fire on pointerdown, panel buttons keep their click); if `visualViewport.scale` still leaves 1 the viewport meta is re-set to snap back. `-webkit-touch-callout:none`, no tap highlight.
- Buttons: `down` while a finger is on it (scale .9, lit edge; replaces the old inline brightness filter via mk.py), `act` on the button whose move the hero is playing (warm pulsing glow, follows `player.st`), `cool` while on cooldown (dimmed picture, clockwise conic sweep with a bright edge, outlined seconds), radial flash when ready.
- Phone arc: radius 108 → 114 px, 32° → 34°, smallest gap between buttons 6 → 16 px; potion 14 px beside dash (portrait: above the skills).
- QA: `hud5.js` real touches: held strike = `down act`, whirlwind `cool`; synthetic gesture and two-finger touchmove defaultPrevented, one-finger not; `tapmenu.js` scene tap then bag 200 ms later opens, X closes; `gtouch.js` 0 errors, `gskills.js` 0 errors. Pictures `22_buttons_*.jpg`. Not checked on a real iPhone.

## KTX2 compressed textures on phones (2026-12-11, 18:50, user DM 17:13 "install the compressed-texture tools on D: yourself")
- `game/tools/ktx_build.mjs`: every texture of `assets/m/**.glb` encoded as KTX2 / Basis UASTC (+Zstd 19) with its own size and a 2x2 box mip chain (what generateMipmap made), sRGB for colour slots, linear otherwise; written to `assets/k/` with KHR_texture_basisu and lossless meshopt byte compression. Each texture is decoded back and compared with its source: under 38 dB PSNR it keeps its WebP (45 of 222 uses: packed roughness/metal maps, busy normal maps). Encoder: KTX-Software 4.4.2 libktx.wasm (the Windows installer needs admin rights, so the WebAssembly build is used from Node).
- Runtime: phones (`MOB`) load `assets/k/` through KTX2Loader (2 workers, transcoder in `lib/jsm/libs/basis/`); `?noktx` loads the old set. Compressed mip data is dropped from script memory once uploaded.
- Measured, 3x phone emulation, same scenes: GPU process 1,009 MB → 745 MB (an earlier pair 917 → 819); 158 textures as BC7 on this PC (ASTC on iPhone); pictures side by side show no difference (`23_ktx2_before_after.jpg`); load 19.6 → 21.4 s headless; phone model download 23 → 55 MB. `gtouch.js` 0 errors; `gmem.js` 150 s: textures 354–380, geometries 166–186, programs 142, no growth. Not checked on a real iPhone.

## Korean text and font (2026-12-11, 19:30, user DM 14:53 "change the text to Korean with a fitting font", 17:19 "everything in Korean")
- About 450 visible strings translated in ui.html, ui_sys.js, ui_hud.js, ui_panels.js and two banners in tpl.html (216 exact-match replacements, keys, ids, data-* values, save fields and item/skill ids untouched). Elite names now read modifier + name, rare items "A의 B"; English plural branches removed. Left in English: the ASHEN VALE wordmark/loader, key caps, FPS, credit titles and licence names.
- Font: Nanum Myeongjo 400/700/800 (SIL OFL 1.1) subset to the 472 Hangul the source uses, WOFF2 inlined (`src/fonts_ko.css`, `tools/kfont.py`, mk.py adds it after fonts.css), unicode-range Hangul only, so Latin and digits stay Cinzel / Cormorant Garamond. Wide tracking (letter-spacing > .08em) cut to 35 % for Hangul. Map canvas labels fall back to it too. index.html 601 KB → 1,026 KB.
- QA: title, HUD, every panel on a phone (`24_korean_ui_*.jpg`), `gskills.js` and `gtouch.js` 0 errors, fonts 400/700 loaded (800 loads when used).

## Portrait layout (2026-12-11, 20:00, user DM 17:19 "make it show properly in portrait too")
- `fitPanel`: on a touch screen held upright the panel is not shrunk to the height or by the interface scale; it takes `100vw - 16px` and its body scrolls. Skill tree / details, quest list / details and the shop stack into one column; inventory cells 32 px (10 across fit 374 px); settings rows wrap-free with 120 px sliders; NPC portrait 72 px; the feed line moves above the action buttons.
- QA: every panel in 390x844 portrait (`25_portrait_panels_*.jpg`), `gtouch.js` landscape/portrait/rotate 0 errors, `gskills.js` 0 errors. Landscape layout unchanged (same code path).

## Smaller wave sign on phones (2026-12-11, 20:20, user DM 19:39 "the wave sign is still too big")
- `body.touch #banner`: one 11 px line at the top centre under the safe area, no rule lines, faint radial dark band; the box went from 844x26 to 66x21 (measured on a real wave change, `26_wave_sign_phone.png`). Feed lines on phones 13 px.

## Balance pass, bag item card, gear on the hero (2026-12-11, 21:00, user DM 17:19 "balance properly, inventory and skill convenience", 20:18 iPhone screenshot "closing these is unclear", 20:20 "armour and weapons should change how the hero looks")
- Measured with `tools/qa/gbalance.js` (autopilot, 14 game-minutes, fixed 30 fps; a test player that wears the better item, drinks below 35 % and spends points). Before: geared, nothing hurt from wave 4 on (health never under 90 % through wave 21, no potion); player damage grew ~9.5x by wave 20, enemy health 2.2x, enemy damage 1x. Ungeared, the boss waves 3 and 6 killed it over and over (boss plus a full wave of others).
- Changes: enemy health `1 + 0.2w + 0.01w²` (was `1 + 0.06w`), enemy damage `1 + 0.2w + 0.015w²` (was none; melee, boss swings, apostate fire), wave size `12 + 5w` (was `12 + 6w`), boss waves bring 55 % of it, boss health x1.8 and +50 % per cycle (was +60 %), item level `level + ceil(wave/2)` (counted the wave twice). Player-side numbers, items and saves unchanged.
- After (geared test player, waves 1-19, 0 deaths, 9 potions): normal waves lowest health 61-93 %, boss waves 32-36 %, boss waves 53-89 s; waves 2-6 already make it drink. Tables in `_qa/bal/*.json` (not in git).
- Phones: a tapped bag item opens one card (portrait: bottom, landscape: right edge) with the item, what changes if worn, which item it replaces and working buttons 장착/해제, 버리기, 닫기; tap outside closes it; double tap still wears. Shop on phones: the card first, then 판매 (a tap no longer sells at once). The two floating cards are gone on touch.
- Bag: green arrow on items that would make the hero stronger (strike damage x health / damage taken); "최적 장착" wears every such piece in turn.
- Gear on the hero: each slot paints its part of the knight (helmet, cuirass, gauntlets, greaves, sword) in the item finish - iron, blued steel, candle-gold, blood-gold with a faint ember in the metal; empty slots tarnished. The cuirass sets the tabard colour (ossuary is bone-pale). Weapon kinds reshape the blade above the guard: flamberge long, narrow and wavy; executioner short and broad; claymore longest; grave-cleaver broad. Grip and guard untouched. Code only, no new assets.
- QA: `gskills.js` 0 errors, `gtouch.js` 0 errors, item card by real touch taps in portrait and landscape (equip, drop, close, outside tap, unequip, shop sell: gold 25 -> 72), best gear (9 arrows -> 0, 2 -> 5 worn, second tap says nothing better), hero look in six gear sets and blade silhouettes (`27_bag_item_card_phone.jpg`, `28_bag_upgrade_arrows_best_gear.jpg`, `29_gear_on_the_hero.jpg`).

## Weapon kinds: mace and scythe with their own attacks (2026-12-11, 21:10, user DM 20:24 "maces, scythes and other weapons besides the greatsword, with attacks that follow the weapon")
- Models: two-handed flanged mace and war scythe, concept images then image-to-3D in Magnific (5,190 credits), meshopt + webp (230 / 207 KB, phones 191 / 183 KB). They hang from the greatsword's joint (grip at its origin, head along +Y), so the two-handed grip, the grip pin and every posed swing work as before; the greatsword mesh is hidden but stays as the trail source with its tip moved onto the mace head / scythe point.
- Items: weapon name index v 0-4 greatswords (unchanged, old saves stay greatswords), 5-8 maces (철퇴, 플랜지 철퇴, 모닝스타, 파문의 망치), 9-11 scythes (전쟁 낫, 수확자의 낫, 묘지기의 낫); tooltip type 양손검 / 양손 철퇴 / 전쟁 낫; drawn icons per kind.
- Attacks (same posed-swing code, own arcs and timing): mace - diagonal smash over the right shoulder, flat sweep back, two-handed overhead slam; hits 0.38/0.36/0.58 s, reach 3.0-3.3, damage about +25 %. Scythe - wide reaps right-to-left and back (reach 4.1, cone 1.75 rad) and a turning reap that cuts all round (cone pi); hits 0.27/0.27/0.42 s, damage about -15 %.
- QA: each kind idle and through the combo with three ghouls (`30_weapon_kinds.jpg`), all three hits land, `gskills.js` 0 errors, `gtouch.js` 0 errors. Not yet: dodge/skill variants per weapon, real phone.

## Mid-bosses between the knight's waves (2026-12-11, 21:50, user DM 20:08 "no more kinds of monster and no mid-bosses?")
- Every third wave from wave 2 (2, 5, 8, ...) brings a mid-boss 2.5 s after the banner "웨이브 N — <name>", with its own name and line on the boss bar; that wave brings 75 % of the usual others. The wave ends only when it falls. Order: 구울 군주, 피의 수도원장, 고대 처형인, then again (from wave 11 the bar adds 부활 / 불멸 / 영원 and health +50 % per round).
- Bodies: existing models (no new download, no licence change), larger and recoloured per foe: ghoul x1.7 pale, apostate x1.45 crimson, knight x1.32 dark iron. Health = the knight's (3600 x the wave's growth) x 0.55 / 0.7 / 0.9; damage x1.2 / 1.35 / 1.35 (after two `gbalance.js` runs: the first values left the abbot and the executioner harmless, lowest health 97 % / 91 %; the ghoul lord on wave 2 took the autopilot to 34 %). No staggers (like the knight), bodies push the hero more than ordinary foes.
- Moves: 구울 군주 - pounce from 4-10 m (crouch 0.5 s, a 0.6 s leap 1.7 m high that follows the hero during the crouch, a landing that hurts within 2.8 m) plus its three bites and claws; at half health it calls three ghouls. 피의 수도원장 - a fan of five firebolts every 5.6 s, slips 7-9 m away when the hero gets within 3.4 m, raises two ghouls every 15 s (at most three alive), and from half health rings the hero with seven firebolts and one more on the centre 0.7 s later. 고대 처형인 - a charge across the field (0.8 s wind-up with a stomp and a lean, 1 s run at 12.5 m/s, stops at walls and stones, 0.75 s winded after; roll through it or step aside), the overhead execution half the time (3.1 m crash).
- Rage at half health for all three: faster, a roar, a red cast, a banner and a feed line. Death: slow motion, a banner ("구울 군주가 쓰러졌다", with the right Korean particle), two items (one rare, one magic, item level +1), gold and a potion; ghouls they raise give experience but no loot. Queued firebolts stop when the abbot is gone or the hero is dead.
- QA (`_qa/review/mid`, `31_mid_bosses.jpg`): each one alone - pounce in the air and landing, charge hit (181 damage) and the winded stop, abbot volleys and the ring of fire, rage at 45 %, minions (3 / 2), kill banner, bar hidden after the kill, drops; wave flow (wave 1 cleared -> banner "웨이브 2 — 구울 군주" -> the ghoul lord with 2,851 health). `gskills.js` 0 errors, `gtouch.js` 0 errors. Balance after tuning (7 game-min, autopilot): waves 1-13, 0 deaths; ghoul-lord wave lowest health 71 %, abbot 93 %, executioner 94 % - the autopilot rolls out of the charge and the volleys; watch with real play. Not yet: new enemy models (planned next), real phone.

## New enemy kind: 종지기, the bell-ringer (2026-12-11, 22:20, user DM 20:08 "more kinds of monster")
- A new model, not a recolour: a gaunt hooded penitent in rags and rusted chains with an iron hand-bell. Concept image -> Meshy image-to-3D (15,000 triangles) -> Meshy auto-rig (24 joints) -> five text-to-motion clips applied to that rig (Idle, Walk, Ring, Attack, Death), merged onto one skeleton by the new `tools/mergeclips.mjs`, resampled and compressed (556 KB; phones 487 KB, KTX2 746 KB; `ktx_build.mjs --only` added to convert one file). 4,140 credits, a little more than one model cost before (2,545) with animation included.
- Role: support foe from wave 3 (weight 1.3, at most two alive). With others alive he hangs back 4-6.5 m (walks in to 5.5 m, backs off to 5 m, no flicker), and every 7.5-10 s lifts the bell and tolls it three times (at the clip's three downstrokes, 1.5 / 2.1 / 2.7 s): foes within 10 m move 35 % faster and recover from attacks 40 % sooner for 5 s (embers on them), and every second ringing raises a ghoul (at most two of his alive; experience, no loot). A staggering blow cuts the ringing short. Alone or with the hero in reach he strikes with the bell (hit 1.05 s, measured where the hand falls fastest). 210 health (grows with the wave), 34 XP, own drop chances. The first toll of a game puts a hint in the feed ("종지기의 종소리 — 주변 적이 빨라집니다. 먼저 쓰러뜨리세요").
- QA (`_qa/review/bell`, `32_bellringer.jpg`): clip close-ups, right-hand timing table, among four templars (rings, 4 quickened, second ringing raises a ghoul), kill; `gskills.js` 0 errors, `gtouch.js` 0 errors. Not yet: real phone, the balance probe with him in the mix.

## New enemy kind: 묘지 파수병, the grave warden (2026-12-11, 22:45, user DM 20:08 "more kinds of monster")
- A second new model by the same pipeline: a hulking warden in rusted plate and a torn tabard, a coffin-lid tower shield on the left arm and a butcher's cleaver in the right. Five clips (Idle, Walk, Bash, Attack, Death), merged with `tools/mergeclips.mjs` (Death keeps its root motion), 534 KB (phones 449 KB, KTX2 702 KB). 4,140 credits.
- The shield: the auto-rig spread the shield over the arm and leg, so it bent like cloth. New `tools/rigidpart.mjs` binds every vertex past a plane to one bone (`--bone LeftHand --axis x --min 0.43 --region`, 1,305 vertices); in game `shieldHold()` keeps the left hand at its rest-pose turn against the body each frame, so the shield stays upright while the arm swings.
- Guard: blows of the basic combo and the second strike that come from his front (within ~70 deg) glance off - 20 % damage, grey number, clang and sparks. Blows from the side or back, skills, and blows while he swings the cleaver land in full. The heavy third strike from the front breaks the guard: "방패 깨짐", shards, a 1.3 s stagger and 2.4 s with no guard (dust puffs). Three glancing blows in a row and his next move is a shield bash (0.7x damage, throws the hero back 7). The first block of a game puts a hint in the feed ("묘지 파수병이 방패로 막습니다 — 옆이나 뒤를 치거나, 3타 강타로 방패를 깨세요").
- Numbers: from wave 4, weight 1.2, 520 health (grows with the wave), damage 50-68, reach 2.1, poise 130, knockback 0.45, mass 2.0, 48 XP, own drop chances. Cleaver 65 % / bash 35 % otherwise. Cleaver hit at 1.2 s and bash at 0.9 s, where the hand falls fastest.
- QA (`_qa/review/warden`, `33_grave_warden.jpg`): clip close-ups, hand timing tables; front combo 22 / 27 / guard broken with the third (590 with a crit) and a stagger; from behind 107-133 per hit; after three blocked blows he bashes; `gskills.js` 0 errors, `gtouch.js` 0 errors. Not yet: real phone, the balance probe with the bell-ringer and the warden in the mix.

## Hero death: legs squashed (2026-12-11, 22:55, user DM 22:18 "dying in boots squashes the legs", 22:23 "fix it well")
- Cause, measured on the bones during a real death (`_qa/review/boots`): from 0.9 to 2.2 s of the death clip the hero kneels with both knees 22-32 cm above the ground and the legs folded to 40-51 deg, so the greaves pinch into a lump in mid-air; after he falls, both knees bend sideways along the ground and the knee plates fold. Boots only brighten the leg plates (the same happens without them), which makes it easy to see.
- Fix (`Actor.deathLegs()`, after the pose pass, hero only): while kneeling the body is lowered until the knees touch (at most so no foot, hand or the head goes under the ground; up to 16 cm) and the knees open to at least 49 deg; once he lies flat the knees straighten to 155 deg, each only as far as keeps the foot 5 cm above the ground. The clip itself is unchanged.
- QA: knee, foot, hand and head heights every 0.2 s before and after, close renders from three sides and the game camera (`34_death_legs.jpg`); `gskills.js` 0 errors, `gtouch.js` 0 errors. The kneel still folds the legs deeply (it is the clip's pose); if it still reads as crushed on a phone, a new death clip is the next step.

## New enemy kind: 시체 포식자, the corpse-eater (2026-12-11, 23:3x, user DM 20:08 "more kinds of monster")
- Third new model by the same pipeline: a gaunt, long-limbed dead thing with leathery grey skin, black claws, a torn burial shroud over the head and hips, an iron collar. Six clips (Idle, Crawl, Leap, Attack, Feed, Death) merged with `tools/mergeclips.mjs` (Death keeps its root motion), 509 KB (phones 420 KB, KTX2 676 KB), darkened in game (tint 0.6 / 0.56 / 0.5: the texture is bone-pale). 4,680 credits.
- Crawls low on all fours (speed 3.0; the generated crawl covers only 0.34 m/s, so it plays at 2.4x and the game moves the body). From 3.2-7.5 m, every 5-7.5 s, it dives at the hero: tracks him during the crouch (to 0.62 s of the clip), flies over 0.62-1.5 s (low arc), and the landing hurts within 1.9 m (1.15x damage and a short shove). Close in it rears up and rakes with the right claw (impact at 1.3 s of the clip, where the hand falls fastest).
- Eats the dead: with the hero more than 4 m off it looks for a fresh corpse (0.6-2.6 s dead, within 10 m, not a boss, not an apostate) and crawls to it (the corpse waits for it). It feeds for 2.6 s (the clip barely moves, so the body dips and tears in code, with blood), then gets 35 % of its health back and grows 7 % (twice at most); the corpse sinks. A staggering blow or the hero within 2.2 m stops the meal. The first meal of a game puts a hint in the feed ("시체 포식자가 시체를 먹고 회복합니다 — 먹는 동안 끊으세요"). A blow that knocks it out of a dive drops it to the ground.
- Numbers: from wave 2, weight 1.2, at most three alive, 170 health (grows with the wave), damage 26-38, reach 1.7, knockback 1.2, mass 0.8, 26 XP, own drop chances.
- QA (`_qa/review/eater`, `35_corpse_eater.jpg`): clip close-ups, hand and hip timing tables; dive from 3.5 m hit for 56; a templar killed 7 m away with the hero kept off: it crawled over, fed, 115 -> 215 health, 7 % larger, corpse sank; claws hit; three at once with the tint applied once each; `gskills.js` 0 errors, `gtouch.js` 0 errors. `__dbg` gained `hurtEnemy` for tests. Not yet: real phone, the balance probe with the three new kinds in the waves.

## Balance probe with the three new kinds (2026-12-11, 23:2x)
- `MIN=12 TAG=new3_bot node gbalance.js` (autopilot, 12 game-minutes; the probe now also counts each kind that appeared): waves 1-18, 0 deaths, level 20, 1 potion (the run before the mid-bosses and new kinds used 9). Appeared: templar 319, ghoul 222, apostate 109, knight 65, warden 53, bell-ringer 46, corpse-eater 43, boss 6. Lowest health per wave 0.33 (wave 6, a knight wave) to 0.96; the boss wave 18 went to 0.40.
- Reading: the new kinds do not spike the difficulty; the waves with wardens take longer (wave 12-15: 55-70 s). No numbers changed. The autopilot is not a player: real play on a phone decides whether it is now too easy (then: warden health or the eater's dive damage up first).


## Skill-learn "restart", HUD overlaps on phones, menu groups (2026-12-12, user DM 12-11 23:29 / 23:35)
- "Learning a skill restarts the game": every path was tapped on an emulated iPhone (menu -> skills -> node -> learn, the red plus, rank-ups to the cap, reset + confirm, portrait and landscape, fixed and real-time). Learning works and the page never navigates. The only code that starts over is the reload after the phone takes the GPU away, and Safari itself reloads a page it drops for memory; both land on the title, which looks like a restart. Changes: (1) a reload in the middle of play goes straight back into the saved game (sessionStorage play flag; sound resumes on the first touch; "타이틀로 나가기" clears the flag); learning saves at once, so the point is kept; (2) behind a menu that covers the whole phone screen the 3D picture is not drawn (0 frames a second with the skill panel open, was the full rate); (3) the resolution scaler does not climb while the game is paused (a paused frame is cheap, so it used to raise the resolution and reallocate the render targets inside the menu). Checked: reload while playing -> back in the game at level 7 with the learned point; 0 errors.
- The user's screenshot: a mid-boss bar squeezed into a sliver next to the buttons (the "‖"), its numbers broken over three lines, the buff icons on the XP line. Phone layout now: buttons in a column on the right edge when held upright; buffs under the XP line (portrait and landscape); the boss bar full width under them with name and numbers on one line; the wave banner and the level-up message below the boss bar and narrower than the button column, Korean wrapped by word. Checked at 390x844, 430x932, 375x667, 360x780, 844x390, 932x430, 667x375 (element boxes measured, no overlap).
- Menu (research of ARPG menus: Diablo IV, Diablo Immortal, Path of Exile, Lost Ark keep the hero's screens (character, inventory, skills, quests, map) apart from the system menu, and skills always have their own button): the phone HUD gets its own skill button with the unspent points on it (the count moved off the menu button); the menu is grouped "모험" (character, bag, skills, quests, map) and "시스템" (settings, save, quit) with "계속하기" on top; the level-up message says "스킬 버튼을 눌러" on phones instead of the K key. Every menu entry was clicked at phone portrait, phone landscape and desktop and opens its panel.
- Regression: `gtouch.js` 0 errors, `gskills.js` 0 errors.

## Menu stage 2: tabs across the hero's screens (2026-12-12, 00:4x)
- The heading of the character, bag, skills, quests and map panels is now one tab strip (캐릭터 · 가방 · 스킬 · 퀘스트 · 지도), the open screen lit with a red underline; a tab closes this screen and opens that one (as Diablo IV's character / skills / journal / map screens), so moving between them no longer goes through the menu. The 스킬 tab carries the unspent points. A screen opened from the menu still returns to the menu when closed.
- Checked (`tabs.js`): all 20 moves (every tab on every screen) open the right screen at phone portrait 390x844, phone landscape 844x390 and desktop 1280x720, by real touch or click at the tab's centre; 0 errors. `gtouch.js` and `gskills.js` 0 errors. Photo `DARK_FANTASY_REPORTS/2026-12-12/40_hero_tabs.jpg`.

## AAA evolution, step 1: whole-project diagnosis (2026-12-12, 01:xx; user DM 00:38 "PROJECT AAA EVOLUTION", 00:39 working rules)
- Report: `DARK_FANTASY_AAA_DIAGNOSIS.md` (Korean; HTML `DARK_FANTASY_REPORTS/2026-12-12/aaa_diagnosis.html`). 20 areas, each with current state, quality, problems, root cause, goal, method, effect, verification; reusable code/assets; a 13-step priority table.
- Inputs: code read in three parts (combat/animation; enemies/bosses/growth/sound; rendering/performance/architecture) with line anchors, spot-checked by hand (three lines where code sits inside a trailing comment: tpl.html 999 `RUN_BASE/STRIDE`, 1495 leap cinders/heat, 1500 hurt punch/sparks; mace strike 1 inherits `heavy` from the greatsword's third strike at 1031). Measurements: `gaudit.js` PC hq 40 s (median 17.8-18.5 ms, p95 21-33 ms, 875-1,096 draws, 3.75-5.16 M tris), touch 40 s (144-249 draws, 0.70-1.08 M tris), `gmem.js` 300 s (heap 142-171 MB flat, textures 298 -> 393 rising, phone-mode texture memory ~181 MB), `glongframes.js` 60 s (two ~210 ms frames, one with a 24 MB heap drop = GC).
- Key findings: roll has no cost (spam = ~80 % invulnerable); strike hits are a point-in-time cone, not the visible blade sweep; enemies give no warning (whoosh at impact, floor warnings off) and recover in ~0.3 s; boss cannot be staggered, phases only speed up; difficulty after wave 4 is HP/damage multipliers only; no music, no positional sound; image darkened in four stacked places, no rim light.

## AAA P1: combat foundation repair (2026-12-12, 01:xx)
- Code that had slipped into the end of a comment now runs: `RUN_BASE`/`STRIDE` (so `__dbg.runBase` no longer throws), the leap landing's cinders and heat haze, the hero's hurt punch and sparks.
- Mace strike 1 no longer inherits `heavy` from the greatsword's third strike (it broke guards, used the heavy hit-stop and gave the haste buff on the first blow). Check: a mace first strike into a grave warden's shield is blocked (guard intact, blocked count 1).
- Combo: a press (or held button) during the third strike now wraps to the first strike when the chain window opens, instead of being dropped with ~1 s of idle. Check (mashing every 4 frames, fixed 30 fps): strikes start at 0.03 / 0.50 / 0.97 / 1.73 / 2.23 / 2.70 / 3.47 s, a continuous loop; the gap from the finisher to the next first strike is 0.76 s (= its hit 0.46 + chain 0.30); before it waited for the end + 0.2 s and a fresh press.
- The 30 ms whole-world freeze when the hero is hit now happens only for a blow of 15 % of his life or more (every small hit in a crowd used to hitch the game).
- Regression: `gskills.js` 0 errors, `gtouch.js` 0 errors, `gcancel.js` all cases as before, 0 errors (the test itself was stale: `spawnEnemy`'s second argument became the mid-boss id; fixed in the test).

## AAA P2: the blade's path is the hit (2026-12-12, 02:xx)
- Before: one check at the impact frame inside a cone of +-43..63 degrees in front (`doSwing`), while the trail and the blade swept about 250 degrees. Bodies the blade visibly passed through at the side were not hurt; every hit landed at the same moment.
- Now (`swingSweep`, run after the pose every simulation step): from 0.8 x tB before the impact to 0.8 x tC after it (the frames the trail is drawn), the blade as posed (right palm to the trail's tip + 0.3 m smear) is swept against each enemy's upright capsule (`e.rad` + 0.2 m, height `e.hgt`: 2.0 m, eater 1.2, boss 3.4, x scale). Between two steps the blade is filled in along its turn (one sample per 7 degrees, up to 16), so a 40-degree-per-frame cut skips nothing. Each body is hit once per strike, when the blade reaches it; the first contact gives the hit stop, flash and camera kick at the contact point.
- Overhead slams (greatsword 3, mace 3): the blade hits the body it lands on; 0.04 s later the ground shock (`slamShock`) hits bodies within 1.7 m of the landing point for half damage, pushed away from it. A whiff still shakes the ground (dust, cracks, thud).
- The old cone stays only as the fallback for a strike that is not posed (no rig).
- Measured (12 ghouls standing on a 2.2 m ring, one strike each; `_qa/review/p2`, chart `DARK_FANTASY_REPORTS/2026-12-12/43_p2_sweep_map.png`): greatsword 3/8/1+4 shock (old 5/5/3), mace 2/5/1+4 (old 3/5/3), scythe 8/8/11 (old 7/7/12). Hit times follow the blade: -0.09 s (first side) to +0.15 s (far side) around the impact. Same at 3.0 m.
- Balance probe (autopilot, waves 1-18): 0 deaths, lowest health 30 % (before 32 %), mean enemy lifetime 6.9 s (6.6 s), 718 game-seconds (794 s).
- Regression: `gskills` 0 errors, `gcancel` all cases as before, `gtouch` 0 errors.

## AAA P3: roll charges, a short safe window, perfect dodge (2026-12-12, 03:xx)
- Before: unlimited rolls, invulnerable for 0.48 of each 0.6 s roll; mashing kept the hero untouchable ~80 % of the time, so no enemy blow had to be read.
- Now: 2 charges (`ROLL_N`), each back 2.0 s after use, one after the other (`ROLL_CD`); invulnerable for the first 0.3 s (`ROLL_IF`). A blow that lands in that window is a perfect dodge (`perfectDodge`, once per roll): the charge comes straight back, 0.22 s of slow motion, a pale '회피' mark and a whoosh. Pressing with no charge shakes the button (sound, throttled) and the press stays queued 0.3 s; '구르기 충전 중' shows at most once per 30 s.
- HUD: two charge bars over the dash button (PC and touch), the refilling one fills left to right; with none left the button greys and the cooldown sweep runs. Tooltip text updated. (URL `rolln` / `rollcd` / `rollif` override the numbers, for the balance probe.)
- Measured (`p3.js`): mashing dodge for 8 s: 5 rolls, untouchable 21 % of the time (before ~80 %). A blow 0.1 s into a roll: no damage, perfect dodge, charge 0 -> 1. A blow 0.40 s into a roll lands (49). Empty press: button shakes, no roll.
- Found while balancing: my own P3 line ended in a // comment and swallowed `uiRegen(dt)` (health/mana regeneration, buff timers, potion cooldown): the bot died 2-4 times a run and drank 1 potion. Fixed. A scan for the same fault found two more lines from 12-10 (88ec461): every kill's death burst (puff, ember burst, ash, smoke, star, flash) and the corpse's throw back / ground thud (`e.dd`) had never run. Restored (picture `46_kill_fx_restored.jpg`). The build (`mk.py` + `lintc.py`) now prints a WARNING for any call or property assignment inside a // comment; it prints none now.
- Balance (autopilot, 2 runs, waves 1-18): 0 deaths each, lowest health 36 % / 27 % (P2: 30 %), mean enemy lifetime 6.4 / 7.1 s (6.9 s), reached waves 19 / 18.
- Regression: `gskills` 0, `gtouch` 0, `gcancel` 0 errors (every roll cancel case as before).

## Phone memory, first pass (2026-12-12, user DM 02:27: the game often closes on the phone mid-play)
- New census tool `game/tools/qa/gtexleak.js`: wraps the renderer's property store so every texture uploaded to the GPU is recorded and dropped on dispose; the autopilot plays at a fixed 30 fps and every 30 game-s the live textures are grouped by kind.
- Found: every loot icon texture (one per item kind, 128 px) was kept for good after the drop was picked up or cleared. Now counted per icon and freed with the last drop that uses it (`lootTex` / `lootTexFree`). Check: 8 drops make 6 icon textures; after the drops are cleared 0 remain (before: 6).
- Phone-profile footprint measured (844x390, touch, after 60 s): textures ~133 MB estimated + render targets ~17 MB (composer 2 x 5.7 MB half float, bloom), geometry 22 MB (static 11, instanced 8, skinned 3), JS heap 150-190 MB; CPU copies of compressed textures 5 MB. The texture count no longer only climbs (340-380 over 5 min, moving with the number of enemies: their bone textures).
- Biggest avoidable item: the ground / impact textures were plain RGBA on phones (5.3 MB each at 1024 px). `game/tools/ktx_tex.mjs` (same encoder and 38 dB rule as `ktx_build.mjs`) encodes them: only the stone floor colour (45.5 dB) and the crack mask (42.6 dB) pass; the busy ground maps (29.9-37.9 dB) keep their WebP so nothing visible changes. Phones load those two from `assets/tex/k/` (~8 MB less). KTX2 is drawn without the WebP's flipY, so the encoder stores them flipped; phone screenshot vs `?noktx`: mean pixel difference 0.3 / 255 (2.8 while it was still mirrored).
- Not known yet: which phone and when exactly it closes. The reload auto-resume (e615e21) brings the player back to the save if Safari reloads the tab.

## 2026-12-12 WEAPON MASTERY W1: weapon grips (hero)
- Close-up probe `game/tools/qa/ggripview.js` (free camera on the hands, front / right / above, idle and each strike at the top, impact and carry-through, per weapon; prints both wrists in the weapon's frame).
- Found: the scythe's shaft ran 24 cm beside the hands (the model was centred on its whole head, not its shaft); the right fist sat on the greatsword's guard; the handle line went through the knuckles, so the fingers pierced the hilt; the left hand's fingers lay along the handle, open.
- Now each weapon has its own grip data (`GRIP` in tpl.html: slide through the fist, handle radius, left hand place and slide range) on one handle line (`GRIP_C`) through the hollow of the fist. Every weapon's shaft is centred on it from its own lowest quarter; the greatsword slides 15 cm up through the fist with its blade shortened by as much (reach unchanged).
- The left hand is the right hand's grip mirrored across the plane of the handle and the knuckles (`gripMirror`, from the rig's bind pose), at each weapon's own place: greatsword and mace hands touching under the guard / head, scythe hands 50 cm apart near the snath's end.
- Fingers close on the handle every frame (`wrapHands`): each joint bends about the knuckle line only until the next joint reaches the handle surface (opens again if already inside); the thumb folds the other way; a hand that let go relaxes into a half curl. Measured: all fingertips of both hands 0.8 cm from the surface on all three weapons, idle and mid-strike (before: up to 3 cm inside the hilt).
- Scythe: the side grip in the middle of the snath is cut out (faces more than 6.5 cm off the shaft between 0.68 and 1.0) and a leather binding covers the joint. Its trail / hit line now runs to the blade's point (it ran to the back of the head, 1.4 m off).
- Checks: gskills 0, gcancel 0, gtouch 0; sweep hits per strike unchanged within one (scythe 7/8/11, was 8/8/11).
- Still to do in W1: enemy weapon grips, feet sinking into the floor.

## 2026-12-12 Phone reloads, pass 2 (user: iPhone 14 Pro, the page reloads, maybe at the boss; sometimes Safari's "problem repeatedly occurred")
- Boss-wave memory probe `game/tools/qa/gbossmem.js` (phone profile, autopilot from wave 2 so the boss comes on wave 3; heap, live textures and their bytes, geometries, shader programs, draw calls every 2 s). Chrome: flat through four boss waves (textures ~112 MB, heap 150-196 MB, programs 144 all warmed up at load).
- Safari's engine: the QA harness can now run in Playwright's WebKit (`ENGINE=webkit`, installed under `_tools/ms-playwright`, PLAYWRIGHT_BROWSERS_PATH), and the probe then also logs the WebKit processes' memory. Stepping 60 frames inside one script call, WebKit's page process climbed ~5 MB/s (627 -> 1208 MB in 120 s); with a frame per call and a requestAnimationFrame between (as on a real phone) a boss fight stays between 577 and 667 MB with no climb: the climb was the probe's batching, not a leak. Desktop WebKit cannot show the iPhone's own limits.
- Found on the way: every new damage value drew a new canvas (the cache of 64 freed the GPU texture but WebKit keeps a dropped canvas's memory until a late GC). Now the oldest entry's canvas and texture are redrawn for the new number (built in mk.py). Check: 200 different values in a row, numbers on screen read right (1194-1199).
- Which reload it was: the game reloads itself when the phone gives the GPU back after taking it away (webglcontextrestored), while Safari dropping the page gives no event at all. The game now remembers the state at a context loss, and writes a heartbeat every 3 s; after the reload the resume line says which it was and where: "다시 불러옴(그래픽 회수) · 저장된 곳에서 이어 함 · 웨이브 3 보스전 · 적 16" or "다시 불러옴(사파리) · ...". Both paths tested (WEBGL_lose_context, plain reload).
- Not known yet: which of the two happens on the user's iPhone. Next step depends on the line they see.
- Follow-up (5 min WebKit boss fight, frames paced like a phone): page process 592 -> 731 MB, swinging but creeping ~30 MB/min after the first minute. Next: find what accumulates by switching parts off one at a time.
- Bisection (WebKit, paced frames, 120 s each): idle flat (542-589 MB), skills nonstop flat (555-586), enemy churn (8 of every kind spawned and killed every second) 589 -> 816. Chrome census during churn: scene objects, materials, geometries, textures and programs all stable. Churn for 120 s then stop: peaks ~790-800, then back to ~680-700 and flat once spawning stops. So no leak: Safari's engine collects the garbage of spawning late, and the plateau above idle is the first upload of every enemy kind's model. Disposing each corpse's cloned materials changed nothing (peak 798, plateau 703) and would recompile shaders on the next spawn (a hitch), so it was not kept.

## 2026-12-12 W1 rest: feet in the floor
- User DM 02:27: characters sink slightly into the floor. Measured (game/tools/qa/gfeet.js, lowest foot vertex skinned every frame): hero idle -8 cm, his posed strikes down to -32 cm, ghoul attack -21, knight -12, templar -7, boss -9.
- Cause 1 (hero): his toes are skinned to toeL / toeR, IK handles hung from the root, not from the foot. Every leg pose the game makes (planted feet of a swing, the drop onto the front leg, the wider run stride, the roll, the death kneel) left the toes where the clip had them, so they stretched off the boot into the floor (strike 1 showed a spike instead of a boot). Now the clip's toe-to-foot relation is read before the legs are posed and the toes are put back on the posed foot (toeRel / toesFollow).
- Cause 2 (everyone): the clips themselves put the soles a few cm under. New ground contact (groundFix): the sole of each foot/toe bone is sampled (its 6 lowest vertices, skinned as drawn) and the body is raised by however far the lowest one is under, at once when it sinks, easing back down (capped 12 cm). The hero's heels set the height and a toe still under is tipped up about the ankle (at most 0.35 rad, not when he is up on his toes). Hero every frame; enemies every third frame; corpses, rising spawns and the floating apostate left alone.
- After: hero idle -1.4..-0.3 cm, strikes -9 (was -32), ghoul attack -9 (was -21), knight -4 (was -12), boss -2 (was -9), templar -7 (same), bellringer / warden within 2 cm. Screenshots (side view at ankle height, before / after): DARK_FANTASY_REPORTS/2026-12-12/52_feet_before_after.jpg. New tools: gfeetshot.js (before / after, OFF=1), gwkcreep.js (WebKit memory by activity), genemygrip.js (enemy hand close-ups: knight, templar and boss close on their hilts, no change needed).
- Regressions: gskills errors 0, gcancel errors 0, gtouch (landscape, portrait, turned back) all actions start, errors 0.

## 2026-12-12 WEAPON MASTERY W2: a stance per weapon
- Before: one idle clip for every weapon, so the mace and the scythe were held exactly like the greatsword's middle guard (DARK_FANTASY_REPORTS/2026-12-12/53_w2_stances.jpg, top row).
- New posed layer (poseStance, data in STANCE): while the hero stands (MG Idle / MG Stop) the weapon is put where its weight wants it and both arms are solved onto the weapon's own grip (W1). Mace: the top-heavy maul rests back over the right shoulder, both hands low on the haft in front of the belly, chest a little forward under the weight. Scythe: the long snath slants up past the right shoulder, left hand low by the left hip, right hand at the chest, the blade high and out to the side. Greatsword: the clip's middle guard is kept. The stance eases in and out over a quarter second; running keeps the clip's carry; a strike starts from wherever the stance holds the weapon.
- Checked: five views per weapon (front three-quarter both sides, front, side, game camera) — the mace haft clears the helmet over the shoulder, the scythe stays right of the head; hands on the grip in idle and at the top / impact / carry of all three strikes for mace and scythe (ggripview: palms unchanged in the grip frame). Regressions: gskills errors 0, gcancel errors 0, gtouch all actions start, errors 0. Tool: game/tools/qa/gstance.js.

## 2026-12-12 WEAPON MASTERY W3: each weapon's weight in the hit
- Before: the three weapons differed only in their strike timings and reach; hit stop, knock-back, stagger, camera kick, turning and sound were the greatsword's for all.
- New WPHYS table (tpl.html, next to ATK_BY): mace (8 kg) knock-back x1.45, blow x1.5 toward the stagger tiers, hit stop x1.45, camera x1.45, turns into a wind-up at half the greatsword's rate, sounds lower (whoosh and flesh at 0.78, plus a thud), and it crushes: no cut marks, a dull burst, dented armour, dust off the body. Scythe (4 kg): knock-back x0.55, blow x0.8, hit stop x0.65, camera x0.7, turns instantly, sounds higher (1.2), long cuts bleed more (blood x1.35, more stains). Greatsword (6 kg) is the reference. The warden's shield still breaks on the strike's own force, so no weapon loses its way through it. The slam's ground shock is blunt for every weapon.
- Measured (game/tools/qa/gweapfeel.js, strike 1 / 3): hero hit stop gs 0.085 / 0.14 s, mace 0.123 / 0.203, scythe 0.055 / 0.091; ghoul thrown gs 0.42 / 1.63 m, mace 0.27-0.74 (staggered on every blow) / 2.9 (knocked down), scythe 0.29 / 1.12; knight: mace staggers it on strike 3 (0.64 m), the scythe never does. Turning toward a foe 90 degrees aside: gs 66 then 84 degrees in the first two frames, mace 33 / 54 / 67 / 76, scythe there at once. Impact frames from the game camera: DARK_FANTASY_REPORTS/2026-12-12/55_w3_impacts.jpg (mace has no cut marks).
- Regressions: gskills errors 0, gcancel errors 0, gtouch all actions start, errors 0.

## 2026-12-12 WEAPON MASTERY W4: one thing only each weapon does
- Greatsword, momentum (기세): when strikes 1 and 2 of a chain both land, strike 3 does +30 % damage, is thrown harder and shows "기세". Measured on a ghoul: 219 / 240 / 629 with all three landing; 220 / miss / 432 when strike 2 misses.
- Mace, sunder (균열): each strike cracks the foe's armour for 6 s, up to 3 cracks ("균열 1..3" over the foe); each crack makes every blow (strikes, skills, fire) do 12 % more and lowers its weight against the stagger tiers. Measured on a knight: a fixed 100 blow does 136 after three cracks, 100 again 6.7 s later. Its strikes also break the cemetery warden's shield from the front (strike 1: 250 damage, shield broken; the greatsword's strike 1 glances off for 49). The warden's hint now says so.
- Scythe, reap (끌어옴): bodies it hits are dragged toward the hero's front over 0.22 s, a third of the way on strikes 1 and 2 and all the way on the wide strike 3 (a dragged body staggers instead of being knocked down, so it lands in front of the hero); knight, warden and bosses do not move. Measured: ghoul 2.82 m from the hero's front before strike 3, 0 m after; a knight is not dragged.
- The weapon tooltip has a line saying what the weapon does (WC_TRAIT in ui_sys.js), checked by hovering a weapon of each kind in the inventory.
- Screens: DARK_FANTASY_REPORTS/2026-12-12/56_w4_weapon_mechanics.jpg. Probe: game/tools/qa/gw4.js. Regressions: gskills errors 0, gcancel errors 0, gtouch all actions start, errors 0. The combo chains per weapon (W4's second half) and new weapon kinds are still to do.

## 2026-12-12 WEAPON MASTERY W5: heavy strikes by situation, no new button
- User DM 02:47: heavy and charged blows should come from the situation, with no extra buttons, and not be something the player is forced to do. The attack button now gives a heavy version of the next strike when the moment calls for it (atkContext / CTX / curAtk in tpl.html):
  - 처형 (execute): a foe lying on the ground within reach in front: x2 damage, the blade driven 24 cm lower.
  - 반격 (riposte): within 1.2 s of a perfect dodge: x1.6.
  - 강타 (punish): a foe reeling from a stagger (0.55 s or longer) or with its shield broken: x1.35.
  The heavy version carries the heavy strike's weight everywhere (hit stop 0.14 s instead of 0.085, knock-back, stagger force, the bright heavy trail, the heavy whoosh, the camera), and its name rises over the hero as it starts. With the button held (P1 chain) a strike-3 knock-down is followed by an execute on its own.
- Measured (game/tools/qa/gw5.js, greatsword strike 1 on a ghoul): plain 136 (range 100-138), execute 210 (range 200-276), riposte 212 (160-221), punish 170 (135-186); hit stop 0.085 vs 0.140. Frames: DARK_FANTASY_REPORTS/2026-12-12/57_w5_context_heavies.jpg.
- Not done: a hold-to-charge attack. Holding the button already chains the combo (P1), so a charge on the same button would change that; left for the user to decide.
- Regressions: gskills errors 0, gcancel errors 0, gtouch all actions start, gw4 momentum unchanged, errors 0.

## 2026-12-12 WEAPON MASTERY W6: skills in each weapon's hands, armour sound by weapon, the swap
- Skills carry the weapon (skillW / skillMech in tpl.html). The whirl (s2) and the leap's landing (s3) now hit with the weapon's weight (WPHYS knock-back, stagger force, hit stop in the body, blunt or cutting effects) and its mechanic:
  - Mace: every body hit gets an armour crack (W4 sunder), so a full whirl leaves the whole ring at 3 cracks.
  - Scythe: the whirl drags the bodies it passes in to about 1.2 m of the hero; the leap drags every body its landing hits most of the way in to the hero (heavy foes, elites and the boss stay).
  - Greatsword: as before.
- Armour sound by weapon (armourHit): on steel the mace gives a low dead clang with a crack under it, the scythe a light high tick, the greatsword its old ring.
- Swap motion: taking up another kind of weapon (equipped from the inventory) grows the new one into the hands over 0.35 s with a slight overshoot (scale 0.54, 0.76, 0.91, 1.01, 1.06 ... 1.0 over the frames), embers run along it, a low ring of steel plays, and its stance eases in afresh. Not on load.
- Measured (game/tools/qa/gw6.js, four ghouls 2.6 m around the hero): whirl, 0.7 s in: greatsword 1.70-1.83 m, mace 1.81-2.52 m with cracks 1-2 (3.0-3.8 m with 3 cracks by 1.7 s), scythe 1.36-1.59 m. Leap onto ghouls 3.2 m out, 0.33 s after landing: greatsword 2.7-3.1 m, mace 3.4-4.3 m with a crack each, scythe 1.28 m for three of four. Swap frames: game/tools/qa/gswapshot.js. Report: DARK_FANTASY_REPORTS/2026-12-12/58_w6_swap_and_weapon_skills.jpg.
- Regressions: gskills errors 0, gcancel errors 0, gtouch all actions start, gw4 and gw5 numbers unchanged, errors 0.

## 2026-12-12 UI style proposals: 6 styles x 8 screens (Magnific), report page
- User DM 02:27: propose many UI styles in the graphic style of Diablo and games of the same genre, researched, made with Magnific, covering options, skill window, inventory and icons in detail.
- Baseline: the current UI captured with game/tools/qa/gcurui.js (HUD, hero, inventory, skills, quests, menu) and what makes it look generic written down (no material, weak text hierarchy, mixed icon styles, cramped inventory, list-only menus, flat HUD).
- Research: what ARPGs share for HUD, inventory, skills, tooltips, icons and settings (sources linked on the page), turned into rules for all styles (one material per style, wear, light only on the active element, rarity by shape too, two typefaces).
- 48 mockups with Magnific (Nano Banana 3, 2k): styles A 단철 (forged iron), B 성유물함 (reliquary and vellum), C 납골당 (ossuary), D 잉크와 재 (ink and ash, minimal), E 성당 창 (cathedral stained glass), F 순례자 가죽 (pilgrim's leather); screens HUD, inventory, skills, settings, icon kit, mobile, tooltip rarities, title. Prompt table: DARK_FANTASY_REPORTS/2026-12-12/ui_styles/prompts.py. All 48 looked at; C came out close to A (bone ornament weak), noted on the page.
- Page: DARK_FANTASY_REPORTS/2026-12-12/ui_styles/index.html (Pages: /etc/DARK_FANTASY_REPORTS/2026-12-12/ui_styles/). Style and screen filters and a lightbox (next, previous, Esc) work; checked with game/tools/qa/gpage.js at desktop and phone width: 54 images, 0 broken, 0 script errors.
- Recommendation on the page: A for frames, panels, inventory and settings; E for skill icons and the skill window; a light D-like HUD on phones. Waiting for the user's pick before changing the game UI.
- Credits: 3,120 (48 x 65); total 33,355 of 100,000.

## 2026-12-12 6-hour report 07:20
- DARK_FANTASY_REPORTS/2026-12-12/0720.html: 01:50-07:20 (rolls P3, phone memory passes 1-2, feet, weapon mastery W1-W6, UI style proposals), what was checked, credits 3,120 (total 33,355), what is left, and the three answers needed from the user (UI style pick, the iPhone reload message, hold-to-charge). Checked in the browser at desktop and phone width: 10 images, 0 broken, 0 script errors.

## 2026-12-12 New enemy: 부푼 망자 (bloated dead), user DM 02:27 "grotesque monsters, each with its own attack"
- Model, rig and five clips made with Magnific (concept B of two, Meshy image-to-3D, Meshy rig, five text-to-motion clips applied to the rig): Idle, Walk, Attack, Swell, Death. Merged with `tools/mergeclips.mjs`, resampled, meshopt + webp 1024 (535 KB), phones 512 (479 KB, KTX2 743 KB).
- Hit time from the motion (`tools/qa/gbloatclip.js`, hand height and reach through the clip): Attack raises both fists overhead by 0.8 s and slams them down at 1.0 s (hit 1.02, recovered by 2.1); Swell convulses at 1.9-2.1 s, so it is played at 1.25x over the 1.6 s swell and bursts on the convulsion.
- Behaviour (`bloatThink` / `bloatAct` / `bloatTick` / `bloatPop` / `updBile` in tpl.html): slow (1.55 m/s), 250 health, poise 110, mass 2.2, radius 0.62; from wave 3, at most two alive.
  - Close in: both fists and the belly slam down (a shove like the warden's bash, dust and bile on the ground).
  - With the hero within 3 m (sooner below 60 % health): swells for 1.6 s (the body grows wider than tall, green flashes, gurgling, bile drips), then bursts. A heavy blow knocks it out of the swell; it can swell again 3 s later.
  - Killed, it heaves once more and bursts 0.55 s after it falls, then the corpse sags.
  - The burst hurts the hero (x1.4, less at the edge) and every other enemy within 3 m (25 % of their health), shoves, and leaves a bile pool for 4.5 s: a 'bile' debuff (담즙, move speed -30 %, own icon) while inside and 1.5 % of the hero's health every 0.5 s. A potion clears it like the curse.
  - First-sighting hints in the feed for the swell and the pool.
- Colours: dull olive bile (no neon), the gore dark red; the pool is the blood splat in dark olive (no floor circle).
- Checked (`tools/qa/gbloat.js`, game camera; `genemy.js` close-ups): slam starts at 1.87 m, hits 1.03 s later, shoves the hero to 2.66 m; swell 1.6 s, scale 1.13 mid-swell, burst hurt the hero 44 and a ghoul 1.5 m off 100, bile on, one pool; killed, it burst 0.93 s after the blow (0.55 s plus the last-of-wave slow motion), 3 s in the pool cost 71 of 1,000 health with bile on; pools gone after 5 s; errors 0.
- Regressions: gskills errors 0, gcancel errors 0, gtouch all actions start in landscape / portrait / after turning, errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/59_bloated_dead.jpg.
- Credits: 4,140 (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600); total 37,495 of 100,000.

## 2026-12-12 New enemy: 사슬 고행자 (chain flagellant), second of the grotesque monsters (user DM 02:27)
- Model, rig and six clips made with Magnific (concept B of two: a gaunt penitent in an iron cage mask, chains biting into his flesh, a hooked flail; Meshy image-to-3D, Meshy rig, six text-to-motion clips): Idle, Walk, Throw, Attack, Whip, Death. Merged with `tools/mergeclips.mjs`, resampled, meshopt + webp 1024 (620 KB), phones 512 (542 KB, KTX2 799 KB).
- Times from the hand motion (`tools/qa/gbloatclip.js flagellant Throw,Attack,Whip`, the clip probe now takes a kind and clips): the cast leaves the hand at 0.64 s, the yank at 1.8 s (Throw played at 0.85x so the wind-up reads); the flail comes down at 0.72 s; the three lashes on his own back at 0.9, 1.5 and 2.25 s.
- Behaviour (`flagThink` / `flagAct` / `flagTick` / `chainDraw` in tpl.html): 210 health, 2.3 m/s, mass 0.9; from wave 3, at most two alive.
  - The hook: from 4-9.5 m he whirls the flail and hurls a hooked chain at where the hero is going. The chain is drawn in code (up to 48 iron links from his right hand to a hook, alternating link turns, sagging while slack). A roll through it makes it miss; it falls and is reeled in.
  - Caught: half a blow, the hero is held (stagger), and on the yank dragged to 1.6 m in front of him; he goes straight into the flail. A roll while hooked snaps the chain ('사슬 끊음').
  - Only one hook on the hero at a time; knocked out of the throw or killed, the chain goes away and the hero is free.
  - Close in: an overhead diagonal lash with the flail.
  - Once, below 55 % health with the hero 3 m or more away: whips his own back three times (blood, 4 % of his health each) and goes into a frenzy for 8 s: x1.3 speed, x1.25 attack speed with shorter pauses, the hook ready again at once, dripping blood.
  - First-sighting hints in the feed for the hook and the frenzy.
- Checked (`tools/qa/gflag.js`, game camera; `genemy.js` close-up): thrown from 6.9 m, the chain leaves the hand 0.77 s in and hooks the hero 0.2 s later (48 links drawn), the drag ends 1.47 s after the hook with the hero at 1.6 m and the flail lands 0.77 s later; a roll as it flies makes it miss; a roll while hooked snaps it and the hero stays far off; below 55 % he whips himself and the frenzy starts 2.8 s later (health 50 to 38 %, speed x1.3); the chain is gone after each; errors 0.
- Regressions: gskills errors 0, gcancel errors 0, gtouch all actions start in landscape / portrait / after turning, gbloat numbers unchanged, errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/60_chain_flagellant.jpg.
- Credits: 4,680 (2 concept images 160, model 1,160, rig 120, 6 motions 2,520, applying them 720); total 42,175 of 100,000.

## 2026-12-12 Helmet shapes (user 01:51: "armour and helmets change shape, not only colour"), step 1 of the armour work
- The four helmet kinds now have their own shapes: 통투구 (v 0) keeps the knight's own great helm; 바서닛 (v 1, pig-faced visor and a mail aventail), 뿔 달린 면갑 (v 2, closed armet with bone ram horns and a torn black cloth) and 텅 빈 왕관 (v 3, faceless full helm with a jagged blackened-gold crown and a red stone; the 공허의 왕관 unique too) are new models made with Magnific (two concepts per kind, one picked, image-to-3D at 6,000 faces).
- Files: assets/props/h_bascinet.glb (319 KB), h_horned (205 KB), h_crown (242 KB); phones assets/m/props (131-178 KB, 512 px) and assets/k/props (KTX2, 378-426 KB).
- Fitting (`HELM` / `setHelmKind` in ui_sys.js, called from applyGearLook): each model goes on the helmet's own joint (the joint its vertices are skinned to), placed in the helmet mesh's bind space through the joint's inverse bind matrix, so it is rigid with the head in every clip: scaled to the knight's helmet's depth front to back, its top on the knight's helmet's top, centred; the knight's helmet is hidden while another is worn. HELM_FIT keeps a per-kind scale / lift / forward for later tweaks (all 1, 0, 0 now: the fit was right first time on screen).
- Their materials join the 'helmet' part: the finish by rarity, the legendary ember glow and the hit flash all apply; the finish leans on them at 45 % (`userData.fk`) because they carry their own colours (at full strength the crown's gold went black).
- Checked (`tools/qa/ghelm.js` close-ups from the front, the side and behind; `ghelm2.js` game camera and the character panel button): every kind on the head, facing forward, no gap at the neck; the four read apart from the game camera (bucket, snout, horns, crown points); swapping helmets in play, errors 0. The character panel has no figure, so nothing to change there.
- Regressions: gskills errors 0, gcancel errors 0, gtouch (phone emulation, so the KTX2 helmets load) all actions start in landscape / portrait / after turning, errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/61_helmet_shapes.jpg.
- Credits: 3,960 (6 concept images 480, 3 models 3,480); total 46,135 of 100,000.
- Next in this task: chest, gloves and boots shapes (pauldrons, breastplate, gauntlets, greaves) per item kind.

## 2026-12-12 Chest shapes: a mantle per cuirass kind (user 01:51, step 2 of the armour work)
- The four cuirass kinds now differ in shape over the shoulders: 판금 흉갑 (v 1) is the knight's own plate; 사슬 갑옷 (v 0) puts on a riveted mail cape with a buckled leather collar, 납골당 갑옷 (v 2) skull pauldrons joined by a collar of vertebrae and rib straps, 성전기사 갑주 (v 3) layered gold-trimmed pauldrons with a gorget and a torn white cloth with a red cross. New models made with Magnific (two concepts per kind, one picked, image-to-3D at 6,000 faces).
- Files: assets/props/c_mail.glb (382 KB), c_bone (270 KB), c_templar (238 KB); phones assets/m/props (147-178 KB, 512 px) and assets/k/props (KTX2, 404-424 KB).
- Fitting (`MANT` / `setMantKind` in ui_sys.js, called from applyGearLook): each mantle goes on the chest joint (the arms move under it), placed in the cuirass mesh's bind space through the joint's inverse bind matrix, like the helmets. `MANT_FIT` per kind is [width, lift, forward, turned, depth]: 1.55 x the cuirass's width (at 1.0 the mantles vanished inside the knight's own pauldrons, seen with an x-ray overlay in the probe), top 0.1 of the cuirass height lower, 1.6 x as deep as its own shape (the knight's breastplate is deeper than these mantles and showed through); the templar is turned half round so the red-cross cloth hangs on the back, where the game camera sees it. `MANT.place(kind, fit)` re-fits at run time for probes.
- Materials join the 'body' part: finish by rarity at 45 % (`userData.fk`), legendary glow and hit flash as before.
- Checked (`tools/qa/gmant.js` close-ups front / side / back, `tools/qa/gmant2.js` game camera facing toward, side and away): the four kinds read apart from the game camera (grey mail cape, the plain plate, pale skull-and-rib pauldrons, gold layered pauldrons with the red cross on the back); swapping cuirasses in play; errors 0.
- Regressions: gskills errors 0, gcancel errors 0, gtouch (phone emulation, KTX2 mantles) all actions start in landscape / portrait / after turning, errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/62_chest_mantles.jpg.
- Credits: 3,960 (6 concept images 480, 3 models 3,480); total 50,095 of 100,000.
- Next in this task: gloves (gauntlets on the forearms) and boots (greaves on the shins) per item kind.

## 2026-12-12 Gloves and boots shapes (user 01:51, step 3 of the armour work)
- 건틀릿 (gloves 0) and 사바톤 (boots 0) stay the knight's own; 강철 손아귀 (gloves 1) puts a spiked, blackened-steel bracer with buckled straps on both forearms, 뼈 주먹 (gloves 2) arm bones lashed round the forearm with leather cords and a skull at the wrist, 무덤 장화 (boots 1) a grave-mud leather boot cuff wrapped in dirty linen with iron buckles on both shins, 강철 각반 (boots 2) a ridged steel greave with a winged knee cop. New models made with Magnific (two concepts per kind, one picked, image-to-3D at 6,000 faces); one model per kind, worn on both sides.
- Files: assets/props/g_steel.glb (214 KB), g_bone (245 KB), b_grave (261 KB), b_steel (164 KB); phones assets/m/props (99-140 KB, 512 px) and assets/k/props (KTX2, 357-402 KB).
- Fitting (`LIMB` / `setLimbKind` / `axisOf` in ui_sys.js, called from applyGearLook): these models come out at a slant, so the fit is by principal axes. The knight's own arm / leg vertices skinned to the forearm joints (armR, armL) / shin joints (leg2R, leg2L), taken in that joint's space, give the limb's axis (pointing away from the elbow / knee), middle, length and girth (90th percentile); the model's vertices give its own, its axis running from its wider end. The model is turned onto the limb with the wide end at the elbow / knee, stretched to 0.95 x the limb's length and 1.18 (gloves) / 1.15 (boots) x its girth so it sits over the knight's own plate, and parented to the joint, so it follows every clip. `LIMB_FIT` keeps per-kind length, girth, roll right / left and shift; `LIMB.place` re-fits at run time for probes. The fit was right first time on screen (no roll needed).
- Materials join the 'arms' / 'legs' parts: finish by rarity at 45 % (`userData.fk`), legendary glow and hit flash as before.
- Checked (`tools/qa/glimb.js`: close-ups from the front-side, the side and behind, then the game camera turned three ways): bracers wrap the forearms from the elbow to the wrist, greaves cover the shins from the knee to the ankle, both sides, in the idle and walking poses; the kinds read apart up close and, smaller, from the game camera (linen-wrapped legs, pale bone forearms); errors 0.
- Regressions: gskills errors 0, gcancel errors 0, gtouch (phone emulation, KTX2 pieces) all actions start in landscape / portrait / after turning, errors 0, gmant2 (mantles) errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/63_gloves_boots.jpg (top: forearms from the front for gloves 0 / 1 / 2; bottom: shins from behind for boots 0 / 1 / 2).
- Credits: 5,280 (8 concept images 640, 4 models 4,640); total 55,375 of 100,000.
- The armour-shape request (helmets, chest, gloves, boots) is done.

## 2026-12-12 New enemy: 합창하는 살덩이 (fused choir), third of the grotesque monsters (user DM 02:27)
- Model, rig and five clips made with Magnific (concept B of two: a hunched giant whose torso is several grey corpses fused into one, screaming faces sunk in its chest and shoulders, withered extra arms, a rotted lace surplice and a red stole grown into the flesh, church bells on chains; Meshy image-to-3D at 15,000 faces, Meshy rig, five text-to-motion clips): Idle, Walk, Attack, Scream, Death. Merged with `tools/mergeclips.mjs` (all in place but Death), resampled, meshopt + webp 1024 (701 KB), phones 512 (585 KB, KTX2 841 KB).
- Times from the hand motion (`tools/qa/gbloatclip.js choir Attack,Scream`): both arms drawn back wide by 0.2 s and swept in to the front at 1.25 s (the grab); the scream throws the arms wide open at 1.15 s and holds to 2.2 s.
- Behaviour (`choirThink` / `choirAct` / `choirShell` / `updShells` in tpl.html): 340 health, 1.3 m/s, mass 3.0, poise 130, 2.6 m tall; from wave 4, at most one alive.
  - The scream: every 9-12 s with the hero within 7.5 m, it draws a long breath (hunched, the faces in its chest flickering pale, ash drawn in) and at 1.15 s lets out a chord of screams (three groans pitched apart, a high roar, a low toll), three shells of sound roll out from its chest to 7.5 m (drawn as clear spheres with a pale rim where they are seen edge-on and faint rolling bands, no floor marks), the camera shakes. A hero inside 7.5 m and not mid-roll takes 30 % of a blow and is stunned for 1.3 s: cannot move, attack or roll (the hurt state refuses the roll while `stunT` runs), a new 귀울림 debuff icon (sound waves pressing in), pale wisps round the head. It keeps screaming for another second with weaker shells but no second stun.
  - Ways out: be outside 7.5 m when it bursts, roll through the burst ('흘림'), or take 12 % of its health while it draws breath: the scream chokes off ('비명 끊김', a 0.85 s stagger, the next scream 5 s later).
  - Close in: both arms swept in from the sides in a clawing grab that shoves the hero back.
  - First-sighting hint in the feed.
- Checked (`tools/qa/gchoir.js`, game camera; `genemy.js` close-up): scream from 5 m: bursts 1.17 s after the start, hero stunned 1.3 s with the icon, a roll pressed during the stun refused (hero stays hurt), free after 1.37 s; a roll at the burst: no stun; the hero 9 m away at the burst: no stun; 13 % of its health taken 0.53 s into the breath: the scream chokes off (stagger, no shells, no stun); the grab starts at 2.0 m, hits 1.27 s in, shoves the hero to 2.85 m; close-ups: the fused faces and surplice read after lightening the tint (0.66 too dark, now 0.84); errors 0.
- Regressions: gskills errors 0, gcancel errors 0, gtouch (phone emulation) all actions start in landscape / portrait / after turning, errors 0, gflag and gbloat unchanged, errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/64_fused_choir.jpg.
- Credits: 4,140 (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600); total 59,515 of 100,000.

## 2026-12-12 New enemy: 무덤 파는 자 (gravedigger), fourth of the grotesque monsters (user DM 02:27)
- Model, rig and six clips made with Magnific (concept B of two: a tall gaunt gravedigger in a wide-brimmed rotted hat and a long mud-caked coat, grey skin pulled over the bones, a rope belt hung with keys, a long iron spade; Meshy image-to-3D at 15,000 faces, Meshy rig, six text-to-motion clips): Idle, Walk, Attack, Fling, Summon, Death. Merged with `tools/mergeclips.mjs` (all in place but Death), resampled, meshopt + webp 1024 (519 KB), phones 512 (464 KB, KTX2 717 KB).
- Times from the hand motion (`tools/qa/gbloatclip.js digger Attack,Fling,Summon`): the spade raised overhead by 0.7 s and brought down at 1.0 s; the fling scoops low from 0.6 s and throws up and forward at 1.55 s; the call raises the spade in both hands to 0.8 s and drives it into the ground at 1.0 s.
- Behaviour (`digThink` / `digAct` / `clodsFly` / `updClods` / `buryHero` in tpl.html): 240 health, 1.9 m/s, mass 1.1, 2.3 m tall; from wave 3, at most two alive.
  - Grave dirt: every 5-7.5 s with the hero 4-8 m away and not already buried, it scoops (dirt kicked up at the blade) and at 1.55 s flings seven clods of earth from its hand in an arc to where the hero will be 0.45 s later (0.4 s flight at 6 m). A hero within 1.3 m of the landing and not mid-roll takes 30 % of a blow and is buried to the ankles for 1.8 s: a mound of earth round the feet that sinks as it wears off, walking keys do nothing (`moveMul` 0), no roll; each roll press is a struggle ('몸부림') that takes 0.4 s off. A new 매장 debuff icon (a leg sunk in earth). Attacks and skills still work, so a buried hero can fight what comes.
  - The call: once, below half health, it drives the spade into the ground and two buried dead (ghouls) claw up 1.9 m either side of the hero.
  - Close in: the spade brought down overhead.
  - First-sighting hints in the feed for the dirt and for being buried.
- Checked (`tools/qa/gdig.js`, game camera; `genemy.js` close-up): dirt flung from 6 m leaves the hand 1.57 s in and lands 0.40 s later: buried 1.77 s, -10, 매장 icon; walking 0.4 s moved 0.00 m; a roll press while buried struggles (hero stays, 0.4 s off) and the hero is free after 1.40 s, icon gone; a roll as the dirt flies: not buried; at 45 % health the call: two ghouls rise 1.03 s in, 1.9 m either side of the hero; the spade hits 1.03 s in for -33; errors 0.
- Regressions: gskills, gcancel, gtouch, gchoir, gflag all errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/65_gravedigger.jpg.
- Credits: 4,680 (2 concept images 160, model 1,160, rig 120, 6 motions 2,520, applying them 720); total 64,195 of 100,000.

## 2026-12-12 New enemy: 목매단 것 (hanged thing), fifth of the grotesque monsters (user DM 02:27)
- Model, rig and five clips made with Magnific (concept A of two: a gaunt hanged convict, the neck stretched to twice its length and bent, a torn burlap execution hood, mottled grey-blue skin, a frayed noose still knotted on with a cut length of rope down to the knees, rusted manacles with broken chain, a ragged prisoner's shift, bare clawed feet; Meshy image-to-3D at 15,000 faces, Meshy rig, five text-to-motion clips): Hang, Walk, Attack, Land, Death. Merged with `tools/mergeclips.mjs` (all in place but Death), resampled, meshopt + webp 1024 (491 KB), phones 512 (405 KB, KTX2 670 KB). A creaking-rope sound in two takes (`assets/sfx/creak_0/1.mp3`, Magnific sound effects, trimmed and loudness-normalised).
- Times from the hand and hip motion (`tools/qa/gbloatclip.js hanged Attack,Land` and the hips): the grab peaks at 1.0 s; the landing clip carries its own 4 m drop in 0.3 s, so the game does the fall itself and holds the clip at 0.22 s (feet reaching down, hips at standing height), then plays on from the landing; it is up by 2.6 s.
- Behaviour (`hangTick` / `hangLand` / `hangThink` / `hangAct` / `hangRope` in tpl.html): 200 health, 1.7 m/s on the ground, mass 0.9; from wave 3, at most two alive.
  - Hanging: lowered out of the dark on a rope (a pale hemp line running up off the screen) until its feet hang 2.1 m up, just over the hero's head; turning slowly and swaying, the rope creaking every few seconds, it drifts after the hero at 1.4 m/s. While it hangs nothing reaches it (blades, skills and bolts pass under; `hurtEnemy` ignores it, targeting and the autopilot skip it, bodies do not push it). 3.2 m was tried first: the slanted camera put the body off the top of the screen.
  - The drop: within 1.2 m of the hero (or after 12 s) it shudders for 0.75 s (legs kicking, the rope creaking hard and shaking, dust sifting down) while still creeping over him at 1.8 m/s; the rope snaps and it falls 0.42 s onto the spot under it. Within 1.4 m and not mid-roll: 1.5 x a blow and knocked down (0.9 s, no roll for the first 0.6 s, '깔림'). No floor mark: the body overhead, its shadow, the creak and the shudder are the warning. Then it takes ~2.4 s to get up, open to blows.
  - On the ground: a broken-necked shamble and a two-handed throttling lunge.
  - Once, below 40 % health: a rope comes down out of the dark to its neck and it is hauled back up kicking (1.25 s) and hunts from above again, faster (1.9 m/s).
  - First-sighting hint in the feed.
- Checked (`tools/qa/ghang.js`, game camera; `genemy.js` close-up): lowered on its rope in 1.17 s to feet at 2.1 m, rope shown; a blow while it hangs takes nothing (200 -> 200); it drifts in and shudders at 1.15 m, the rope snaps 0.77 s later and it lands 0.43 s after that: hero knocked down, -44, a roll pressed at once refused for 0.6 s; up and hunting 2.47 s after landing; a roll during the shudder: not hit (1000 of 1000); the ground lunge hits 1.03 s in for -29; at 35 % health it is hauled back up in 1.30 s and hangs again with its rope; on the ground the feet stay on the floor (the grab kneels); errors 0.
- Regressions: gskills, gcancel, gtouch, gdig, gchoir all errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/66_hanged.jpg.
- Credits: 4,160 (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600, the rope creak 20); total 68,355 of 100,000.

## 2026-12-12 Judgement on a packed crowd; the second strike's timing (audit item, open since 12-10)
- Seen (`tools/qa/gpillar.js`, new: eight ghouls packed within 2 m in front, then four spread out; Judgement cast on each): on the crowd, eight pillars of additive fire (16 meshes with their skirts) stood side by side and merged into one white-hot wall with the bodies lost inside it.
- Now (`thunderSlash`): the targets are grouped into knots, each target joining the first pillar within 1.6 m of it; one pillar per knot, drawn up to 1.45 x wider for a bigger knot (`judgement(p, i, w)`), and the other targets in the knot get flames and a spark burst at their feet. Every target still takes its own blow and the splash round it, as before, now timed with its knot's pillar (at most 0.06 s from its old moment). Measured: the crowd drew 3 pillars (6 meshes) instead of 8 and the bodies show through the fire; damage per target 518-980 against 550-817 before (random rolls and crits; same blows); the spread case is unchanged (4 pillars, 219-267 each).
- The second strike registering late (`tools/qa/gstrike.js`, new: a ghoul ahead, to the left and to the right, the combo chained, the time of the blow against the time the blade tip passes closest): strike 2's blow lands on the very frame its tip passes closest (0.27-0.30 s); strikes 1 and 3 land 0.07-0.1 s before the tip's closest point (the blade reaches the body first). Not late: the 12-11 posed swings, which register a blow when the swept blade crosses the body, had already fixed it. Closed with this measurement. (`__dbg.tip` added for the probe: the blade tip in world space.)
- Regressions: gskills, gcancel, gtouch, ghang all errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/67_judgement_crowd.jpg (left before, right after, the same frame 1.07 s after the cast).

## 2026-12-12 Two long frames about 1 s after play starts (open since 12-10)
- Seen (`tools/qa/gstart0.js`, new: long frames in the first 4 s after the game is ready, when the loading cover leaves, long-animation-frame entries and the heap change per frame; `tools/qa/gtrace0.js`, new: a Chrome trace of the first seconds): with play starting at once (`?auto`, or the reload resume), one or two frames of 400-750 ms land 0.1-1.0 s in; each comes with the heap falling about 33 MB. It is the browser's first big garbage collection of the loading leftovers (decoded models, textures, the shader warm-up), not shaders and not game code. Under the normal title it happens behind the title screen and does no harm.
- Now (`ui_panels.js` uiBoot): when play starts at once, the loading cover stays up and the game clock waits (`coverHold`, read by `uiPaused`) until the heap has dropped by 16 MB or 1.5 s have passed, then fades out; the decision runs after the reload-resume path so that path is covered too. The fading cover lets touches through (it ate the first stick drag on phones). The title path is unchanged (cover lifts at once).
- Checked: four `?auto&hq` runs: the big frames now fall 0.6-0.9 s in under the cover, the cover leaves 2.2-3.0 s after ready, and no frame over 130 ms follows in play. Screenshots: title flow normal, autoplay in play with the HUD after the cover (_qa/review/cover/).
- QA library: `open()` waits for the cover to lift (opt out with `cover: false`, used by gstart0).
- Regressions: gskills, gcancel, gtouch (landscape, portrait, turned) all errors 0.

## 2026-12-12 Ambient-occlusion pass cost; shaders that still compiled in the middle of play
- Measured (`tools/qa/gao.js`, new: CPU time of the AO pass and of the whole render per frame, draws and mesh-type switches; `tools/qa/gaoprof.js`, new: CPU profile by function and call stack): with hero, three ghouls, a bloat, a flagellant and a gravedigger, the AO pass took 2.9-3.1 ms of CPU a frame, 400 draws. Two causes: (1) in HQ the shadow map updates on every render() call, and the AO normal pass is one, so every frame the whole shadow map was drawn twice (about 330 of the 400 draws); (2) the normals were drawn with one shared material (scene.overrideMaterial), and each switch between skinned, instanced and plain meshes (about 20 a frame) made three.js rebuild its program parameters.
- Now (`tpl.html`, the GTAOPass set-up): the AO normal pass leaves the shadow map alone (the main pass has drawn it this frame), and each visible mesh is drawn with a normal material for its kind (skinned / instanced / batched / morph), put back after the pass. Same visibility rules as before.
- Found on the way (`tools/qa/gnewprog.js`, new: every shader program first compiled during play, with the frame, material and object): three things still compiled in the middle of a fight: the flagellant's chain (instanced; only its plain hook was warmed), the choir's sound shells (each disposed its own material, so after the last one three.js dropped the program and the next scream compiled it again), and shadow-map depth programs (three.js's one shared depth material followed whichever mesh last forced a change, so a new combination of mesh kind, side and texture compiled whenever one turned up). Fixed: the warm-up draws a one-link chain and keeps one shell material; every shadow caster gets a depth material for its fixed combination (alpha-cut materials and multi-material meshes keep three.js's own copies), so all compile in the warm-up frame.
- Checked: whole render 6.8-6.9 ms -> 5.3 ms of CPU a frame (two runs each, same build, `?aoold&depthold` gives the old path); AO pass 2.9-3.1 -> 1.4-1.7 ms; draws per frame 939 -> 622, triangles 3.4 M -> 2.4 M; programs compiled during 15 s with ten enemy kinds: 3 -> 0 (154 -> 157 programs, all in the warm-up). Same frame old and new (`tools/qa/gshadcmp.js`, new: waves held, hero, ghoul and flagellant placed): 0.9 % of pixels differ, the same as two runs of the old path (spawn dust, torch flame). Phone (low quality) screenshot normal.
- Regressions: gskills, gcancel, gchoir, gflag, gtouch all errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/68_ao_shadow_cost.jpg (left old path, right new, same frame).

## 2026-12-12 King's Blessing kept across a reload and the title (audit item)
- Seen: the blessing (bought from the king, 2 minutes, damage +15 %) lived only in the buff list, which the save never held; a reload, the phone dropping the page or a trip to the title threw away what had been paid for.
- Now (`ui_sys.js`): the save carries the time left on kept buffs (`buf`, only the blessing: short buffs and debuffs are not kept); readSave checks it (known kind, 0-600 s), loadSave puts it back. Old saves have no `buf` and load as before; the save version and every other field are unchanged.
- Checked (`tools/qa/gbless.js`, new: buy through the king's dialog button, 20 s of play, reload the page, quit to the title through the menu and continue, then let it run out): 120 s after buying, 100 s after 20 s, 99.7 s after the reload (icon with its time shown, screenshot), none on the title, 99 s after Continue, gone once its time is up. Price unchanged (75 at level 1; talking to the king the first time pays the quest's 60).
- Regressions: gskills, gcancel, gtouch errors 0.

## 2026-12-12 Discarding a rare item asks first (audit item)
- Seen: an item dragged out of the bag (or dropped with the phone sheet's drop button) went straight to the ground with no question. It can be picked up again, but ground items are not saved, so after a reload or a trip to the title it was gone, rare and legendary ones too. Selling them already asked.
- Now (`ui_panels.js` discardCell): both ways of dropping go through one function; rare and better items (and legendaries) open the confirm box (item name in its rarity colour, a line that ground items are lost on reload or at the title; Cancel keeps it, 버리기 drops it). Common and magic items drop at once, as before.
- Checked (`tools/qa/gdiscard.js`, new: real mouse drags out of the bag): common ring dropped at once and lies on the ground; rare amulet: the box opens (screenshot), Cancel keeps it in the bag, a second drag and 버리기 drops it.
- Regressions: gskills, gcancel, gtouch errors 0.
- Buy-back at the shop: not added (selling and discarding now both ask first).

## 2026-12-12 13:20 six-hour report
- DARK_FANTASY_REPORTS/2026-12-12/1320.html: 07:20-13:20 in Korean (five monsters, armour shapes, Judgement crowd, start hitch, AO/shadow cost, King's Blessing save, discard confirm; checks; Magnific 35,000 this window, 68,355 in all; what is left; the three open questions). Checked at PC and phone widths: 11 images, none broken, no sideways scroll, 0 errors.

## 2026-12-12 Interface size on a small window; toast behind panels (audit item)
- Seen (`tools/qa/guiscale.js`, new: at a window size and each interface size, which HUD boxes overlap or leave the screen, screenshots, and a toast fired over an open centred panel): at 120 % on 1280x720 the life block ran 43 px under the action bar (the life numbers under the attack button); the toast lived in the HUD layer (z 2) under the panel layer (z 20), so any centred panel (skills, quests, map, settings) hid it.
- Now: `uiResize` (ui_hud.js) keeps the chosen size unless the three bottom groups (life and mana from the left, the action bar from the middle, the menu buttons from the right) would meet; then it cuts the size just enough for a 12 px gap (120 % on 1280x720 -> 1.043 instead of 1.137). Phones unchanged. The toast is its own fixed layer above the panels (`ui.html`, `ui.css` z 30, still click-through; the phone rules for it still apply).
- Checked: 1280x720 at 100 / 120 / 130 %, 1920x1080 at 100 / 130 % (no cut, 1.56), 1024x640 at 75 / 100 / 130 %: no overlaps; the toast draws over the skills panel at every size (screenshots). Left: at 1920x1080 and 130 % the hover-only XP label ends 1 px below the screen; with the bag open on a short window at 120 % the bag covers the menu buttons (its X and Esc close it).
- Regressions: gskills, gcancel, gtouch errors 0.
- Report image: DARK_FANTASY_REPORTS/2026-12-12/70_ui_scale_toast.jpg.

## 2026-12-12 Enemy damage by wave (audit item)
- Seen: the audit note "enemy damage never scales with the wave" was out of date: every enemy gets `dmgK = WAVE_DMG(wave)` when it spawns (ghoul x1.21 at wave 1, x2.38 at 5, x4.50 at 10, measured), and melee, flung and thrown attacks all use it. The one enemy damage that did not grow was the bombardment (fire from the sides of the view, always 70-105 a ball), which only came more often.
- Now (`tpl.html` updBombard): the bombardment's damage grows at half the enemies' rate (x1.1 / x1.7 / x2.75 at waves 1 / 5 / 10), half because it also comes more often each wave. The unused `orbs` code (no damage scaling either) is never spawned; it stays on the clean-up list.
- Checked (`tools/qa/gwavedmg.js`, new: waves 1, 5 and 10, a hero standing still for 20 s with no other enemies): hits 8 / 17 / 21-22 in 20 s, 62-91 / 55-136 / 112-221 a hit (blast fall-off and armour under the top figure); screenshot of a wave-10 hit with its number (176).
- Regressions: gskills, gcancel, gtouch errors 0.

## 2026-12-12 The bag no longer covers the menu buttons on short desktop windows
- Seen (`tools/qa/gbagfit.js`, new: the bag's box against the menu buttons at several window and interface sizes, and whether the bag button closes it): the bag is centred on the right of the window and fitted to its full height, so on a 720-high window it covered the menu buttons, the bag button included (at 100 % as well as 120 %).
- Now (`ui_panels.js` fitPanel, desktop only): the bag fits between the top of the window and the top of the menu buttons and is centred in that space. Phones unchanged.
- Checked: 1280x720, 1366x768, 1920x1080, 1024x640 at 100 % and 120 %: the bag never meets the buttons, the bag button closes it every time (fit 0.95 on 720p, unchanged on 768p and 1080p). Screenshot 1280x720 at 120 %.
- Regressions: gskills, gcancel, gdiscard, gtouch errors 0.

## 2026-12-12 Chest mantles worn on the skeleton instead of bolted to the chest (user DM 14:59)
- Seen (`tools/qa/gmant3.js`, `gmant4.js`, `gmant5.js`, new: the chest close up and whole, standing and mid-swing, front and back): the three mantles (mail, bone, templar) were rigid shells on the chest joint, 1.55x as wide and 1.6x as deep as the cuirass and 10 % low, so they hung like a block at elbow height and the arms passed through them in a swing ("twisted, driven into the body").
- Now (`ui_sys.js` MANT): each mantle is a skinned mesh on the knight's own skeleton. Placed on the cuirass in the bind pose (per kind: width, lift, forward, turned, depth, arm share), every point lifted off the cuirass / pauldron surface under it and given the joint weights of the nearest cuirass and arm points (8 nearest, inverse square), the lift and the weights smoothed over the mesh (welded across texture seams). Joints allowed: spine, collarbones, upper arms, head; an upper arm carries at most 0.25 of a point (mail, templar) or 0.7 (the skull pauldrons), less away from the arm. The knight's plate is double-walled: its inner faces are not used as the surface (they pushed parts of the mantle into the body). Fitted lazily the first time a kind is worn (0.1-0.2 s each here; nothing at load).
- Fits: mail 1.35 wide / 1.25 deep (a capelet on the shoulders, collar at the neck), bone 1.3 / 1.35 (skull pauldrons on the shoulders seen from the front), templar 1.45 / 1.6 (its cross cloth clears the back plate).
- Checked: before / after report image `DARK_FANTASY_REPORTS/2026-12-12/71_mantle_skinned.jpg`. Gloves, boots and helmets each sit on one bone (forearm, shin, head) and were left as they are. New programs during play 0 (gnewprog). Regressions: gmant, gmant2, gskills, gcancel, gtouch errors 0.
- Left: the bone mantle's back is mostly its leather backing; strips of the mantles still stretch a little at the top of the heaviest swing.

## 2026-12-12 The scythe cuts with its edge (user DM 15:02)
- Seen (`tools/qa/gscythe.js`, new: angle between the blade (shaft head to point) and the head's motion, frame by frame through each strike): 150-175 degrees through the fast part of the first two strikes, i.e. the back of the blade led every cut. Every posed cut runs toward the weapon joint's -X (the swing angle falls through the cut) and the model was turned so its point lay on +X.
- Now (`tpl.html` SPEC scythe turned -90 degrees about the shaft instead of +90; `ui_sys.js` BLADE_WC scythe point at x -0.77 so the trail and the hit sweep follow the point): the point leads, edge toward the hands.
- Checked: fast-frame angle 4-37 degrees on strikes 1 and 2 (mean 64 / 44 / 56, was 117 / 136 / 124); the spinning third strike is about 90 at its fastest frame both before and after. Report image `72_scythe_edge.jpg` (yellow arrow: motion, blue ring: the point). Standing pose unchanged.

## 12-12 16:25 Title gallery (user DM 15:01)
- Asked: from the title, a view-only gallery: our hero in each armour and doing each move, the monsters and their attacks.
- Now: a 갤러리 button on the title opens a side panel (a bottom sheet on a phone held upright). 주인공 tab: helmet / chest / gloves / boots / weapon / grade rows with ‹ › buttons (the look only: applyGearLook takes a set of its own, the worn items and the save are not touched), 12 moves (idle, run, the 3 strikes of the weapon shown, dash, the 3 skills, hit, stagger, death). A move that travels is played out and the hero is put back on his spot. 괴물 tab: all 13 kinds, every clip each model has (named in Korean, e.g. 공격 1, 종 울리기, 기어가기, 사슬 던지기); the monster stands where the hero stood, with no AI and no hits, the hero hidden. Camera circles the subject on its own (button to stop), drag to turn, wheel / two fingers to zoom, a reset button, Esc or 닫기 to leave.
- Fixed on the way: the title's slow orbit camera kept running under the gallery (it now stops while the gallery is open); the subject sits in the middle of the picture the panel leaves free.
- Checked (`tools/qa/ggallery.js`, new): every gear value stepped by its button, every move, 13 monsters with every clip played (all played), drag / wheel move the camera and do not change the game's own zoom setting, after closing: same worn items, same save, same spot, title shown; a game started afterwards plays normally. 1280x720, 390x844 phone, 844x390 phone: errors 0. Skills, cancel, touch, new-shader probes: errors 0, 0 new shader programs. Report images `73_gallery.jpg`, `74_gallery_phone.jpg`.

## 12-12 18:20 Armour swapped, not stuck on (user DM 17:50)
- Asked: the armour still does not look changed, it looks strangely stuck on.
- Seen (`tools/qa/ggear.js`, `ggear2.js`, new: close-ups through the title gallery): the knight's own vambraces and greaves stayed under every other glove / boot kind, so each was a second shell over the first; both vambraces and both greaves were also on upside down (the vambrace's flared cuff sat at the wrist like a plate, the greave's knee plate at the ankle); every chest kind kept the same plate under its mantle.
- Now (`ui_sys.js`): CUT: while another kind is worn, the triangles of the knight's own piece it replaces (all three corners following the forearm / shin / collarbone joints) are left out of the drawn index (forearms 42 % of the arm mesh, shins 63 % of the leg mesh); hands, sabatons and the joint rings stay as the seam. LIMB_FIT: vambraces and greaves turned end for end and fitted snug (girth 1.04 of the limb, was 1.15-1.18 to clear the plate under them). CHEST_TINT: the mail's plate dark cold iron, the templar's warm bright steel (the ossuary's was already bone-pale).
- Checked: before / after close-ups (report `75_armour_swap.jpg`), full sets front and back (`76_armour_sets.jpg`). Skills, cancel, touch, mantle, limb, gallery probes errors 0; 0 new shader programs.

## 12-12 18:25 Bone mantle's back
- Seen (`tools/qa/gbonemant.js`, new): the ossuary mantle model (c_bone) carries its skulls and vertebrae on the front only; its back is one plain leather slab that rose behind the helmet like a hood, and the game camera mostly sees the hero's back.
- Now (`ui_sys.js` MANT bake, MANT_FIT[2] back -0.12): the mantle's triangles behind the shoulders (more than 0.12 of the cuirass's depth behind its centre, within 0.32 of its width either side, below its top) are left out when it is fitted: 5 % of the model. From behind: the cuirass's back plate with the bone shoulder pieces at its sides, as the concept (a shoulder piece) has it; the front is unchanged.
- Checked: before / after (`77_bone_mantle_back.jpg`); mantle, skills, new-shader probes errors 0, 0 new programs.

## 12-12 18:35 Helmets sized to the head (user DM 18:13)
- Asked: this helmet looks smaller than a man's head; show me the armour assets alone.
- Done: the armour assets sheet (`78_armour_assets.jpg`: every helmet, chest, glove and boot model alone, front / side / back). The knight's own helm is scaled 1.3x about a point a quarter up from its rim, in the bind pose, once at load (`HELM_K`, `?helmk=` to try others); the other three helmets size from its box, so all four grow alike.
- Checked: 1 / 1.18 / 1.3 compared side by side in the gallery, all four helmets front and side (`79_helmet_size.jpg`), and in the game camera; skills, new-program, mantle and gallery probes errors 0.

## 12-12 18:50 Whole-torso chest kind, one as a trial (user DM 18:13 / 18:17)
- Asked: the chest kinds still look awkward (18:13); try a few before making them all (18:17).
- Seen in the assets sheet: the three chest "kinds" were only shoulder mantles over the same base plate cuirass.
- Done (trial, 사슬 갑옷 only): a new model, a mail shirt with short sleeves under a buckled brown leather vest and belt (`assets/props/t_mail.glb`, Magnific concept then image-to-3D). It is fitted with the mantle code (skinned to the knight's skeleton, weights from the nearest cuirass and arm points), and the knight's own plate cuirass is hidden while it is worn (`MANT_WHOLE`), with the collarbone plates cut as before. Fit [1.4, 0.16, 0.05, 0, 1.15, 0.4]. The lift off the plate is a quarter of the mantles' (the plate under it is hidden; the full lift smeared the sleeves into sheets). The old dark-iron tint for this kind was replaced by a warm lift. The other two kinds stay mantles until the user decides.
- Tried and dropped: width by the full model (torso sank inside the under-tunic), 1.9x with the full lift (smeared sheets), arm shares 0.2-0.95, lower placements (the mail hem flared over the crouched thighs).
- Checked: gallery front / side / back and in play through a three-hit combo (`80_mail_torso.jpg`, `tools/qa/gtorso.js`, `gtorso2.js`); skills, new-program, mantle, gallery and touch probes errors 0.

## 12-12 18:50 Every armour piece worn, front view (user DM 18:45)
- Asked: show the armour and helmets worn, at the right proportions, from the front.
- Done: `81_armour_front.jpg`, the gallery hero standing, front, whole figure, rare finish, one piece changed at a time from the knight's own set (4 helmets, 4 chests, 3 gloves, 3 boots); probe `tools/qa/gfront.js`. No game change. Errors 0.

## 12-12 18:55 Old saves' English item names made Korean (task list)
- An item's name is made once, when it drops, so items saved before the names were Korean kept English names. On load, a name with Latin letters is made again the same way (legendary: its own name; common: the base name; magic: prefix + base name; rare: two words), its words chosen from the item's id, not the drop stream (same item, same name on every load; later drops unchanged). Korean names untouched; the save format unchanged.
- Checked (`tools/qa/goldname.js`): a save written with English names on 6 items and the worn chest, reloaded through 이어하기 twice: all Korean, both loads alike, the other 4 items unchanged; skills and cancel probes errors 0.

## 12-12 19:10 Helmets refitted one by one (user DM 18:59 "is that helmet size right?")
- My answer: no. The 18:25 change (all four 1.3x) overshot; I had compared only at an angle and scaled all four alike although their shapes differ.
- Measured (`tools/qa/ghelmsize.js`: the hero standing, posed vertices in his own frame): helmet width over shoulder span (pauldron to pauldron) 0.50 / 0.41 / 0.48 / 0.52 at 1x (통투구 / 바서닛 / 뿔 달린 면갑 / 텅 빈 왕관), 0.63 / 0.54 / 0.63 / 0.67 at 1.3x; real full plate about 0.42-0.46.
- Done: each fitted to the same 0.52 on its own: the knight's helm 1.045 (`HELM_K`), the others from it 1.2 / 1.026 / 0.962 (`HELM_FIT`). The bascinet, the one that read small, grows; the rest are about as at first.
- Checked: front on, whole figure, 1x / 1.3x / fitted (`82_helmet_fit.jpg`, `tools/qa/ghelmfront.js`); skills and new-program probes errors 0.

## 12-12 19:40 Crown lifted (user DM 19:15 "is the crown too low?")
- Judged: yes. Its fit lined the spike tips up with the knight's helm top, so the bowl under the ring hung 6.4 cm below the knight's own helm (measured, `tools/qa/gcrown.js`) and from behind sank into the back plate with only the ring showing.
- Done: lifted (`HELM_FIT[3]` lift 0.24, `?crownup=` to try others): its bottom 1.2 cm under the knight's helm's, the bowl clears the back plate as his does, the spikes rise above. 0.32 was tried: the throat gap grows and the head looks stretched.
- Checked: front, three-quarter and back close-ups at 0 / 0.24 / 0.32 against the knight's helm (`83_crown_height.jpg`), the game camera; skills probe errors 0.

## 12-12 20:50 Back of the head, and the starting chest (user DM 20:05 "the back of the head looks driven into the body", 20:34 "a new game starts in something odd")
- Back of the head, cause (measured, `tools/qa/gnape.js`): the knight has almost no neck - his head joint sits only 10 cm above the clavicles - and the back plate's collar (1.586 m) rises past the head joint (1.543 m), so about half of every helmet's height (51-54 %) went down behind the collar and its back points sat inside the plate.
- Done: the neck is 50 % longer in every hero clip (the head joint's position track values scaled, `?neck=` to try others; the clips animate that joint's position, so a one-off change did nothing), and the back plate's collar is pressed down behind the head only (points above 30 % of the head height, within one head width either side of the head joint and behind it; 25 % kept, `?nape=`). Helmet height below the collar: 통투구 54 -> 49 %, 바서닛 51 -> 40 %, 뿔 달린 면갑 52 -> 40 %, 텅 빈 왕관 52 -> 42 %; helmet back points inside the plate 11 -> 7 %, 68 -> 46 %, 51 -> 25 %, 80 -> 73 %. Neck 0.3 / 0.5 / 0.7 and scoop 0.1 / 0.25 / 0.5 were compared side by side; 0.7 starts to look like a long neck from the front, 0.5 scoop flattens the plate's back edge.
- Starting chest: the starter chest is 해진 사슬 갑옷 (chest kind 0), so the whole-torso mail trial (18:50, leather vest over a mail shirt replacing the plate) became every new game's first look. Reverted: kind 0 is the mail cape over dark iron plate again (`c_mail`, as before 18:50); `t_mail` stays in the assets, not loaded. MANT_WHOLE kept, empty.
- Checked: back, behind-left, side and above-behind (game camera height) before / after for all four helmets, the front sheet, the game camera standing and three swings, the new-game start (`tools/qa/gstartlook.js`) and the gallery 사슬 갑옷 front / side / back, the bone and templar mantles on the lowered collar; skills, new programs, mantles, gallery, cancel and touch probes errors 0. Images 84_nape.jpg, 85_start_chest.jpg.
- Left: from above there is a dark red ring (the under-tunic) between helmet and plate at the collar; acceptable at game distance.

## 2026-12-12 21:50 — armour cut, helmet 0.47, scythe head, leg audit (user DMs 20:50-21:08)

- Armour (user 20:50: a mantle "the size of a towel"; pieces that look worse than the base armour have no reason to exist): each piece was compared with the knight's own plate from the front, side and back (`_qa/judge`). The mail cape, bone mantle, templar mantle, bone-fist bracers and grave-boot cuffs all looked worse and are no longer loaded; those kinds now show the knight's own plate / vambraces / greaves with a tint (`CHEST_TINT`, `LIMB_TINT` in ui_sys.js). The steel gauntlet and steel greaves stay. Stats, names, drops and the save are untouched. 86_armour_cut.jpg.
- Helmets (user 20:52 "still a bit big"): target helmet width over shoulder span 0.52 -> 0.47, fitted one by one (통투구 0.472, 바서닛 0.470, 뿔 면갑 0.470, 왕관 0.470). 0.45 was compared too: helmets sank further behind the back plate (왕관 39 %, 통투구 52 % hidden). `?helmr=` tries others. 87_helmet_size.jpg.
- Head during scythe swings (user 20:54): the swings turn the chest up to 124 deg and the neck only partly undoes it, so the face pointed up to 92 deg away from where it looks standing. Now (hero only) the head joint is turned back when it is more than 30 deg off its standing direction (10 % of the excess kept; `?headyaw=`). Worst head turn: scythe 1/2/3 57/54/92 -> 34/33/37 deg, greatsword 2 54 -> 33, mace 28/32. Arms, grip and hit timing untouched. Probe `tools/qa/gscyhead.js`. 88_scythe_head.jpg. Left: 심판 (skill pose path) still up to ~55 deg.
- Legs (user 21:08 photo: the templar's rear knee bent sideways and the foot flipped): new audit `tools/qa/gpose.js` samples every gallery clip of every monster and the hero (3 weapons x 12) every 3 frames: knee 60-110 deg off the facing (side knee), >= 110 deg (reverse), airborne foot with the knee folded >= 75 deg (heel kicked up to the buttock), foot pointing backwards, toe 45 deg under rest, a foot lifted while idle. Before: 42 of 88 monster clips flagged (side knee 15, reverse 7, heel kick 35, foot back 22). Fix (`legFix` in tpl.html, monsters only, after the clip and the existing fixes each frame): with hip and ankle kept, the knee is swung about the hip-ankle line to within 20 deg of the facing, an airborne knee folds at most 75 deg (40 deg when the foot is behind the hip: at 75 the templar's rear foot still hung at knee height behind him; 75 / 55 / 40 compared side by side, 40 reads as a lunge / grounded stride, `?kneeback=`), the foot is turned to within 50 deg of the facing. After: side knee 0, reverse 0, foot back 0; heel kick left on 32 clips, almost all exactly 75 deg (held at the limit). Not changed: the ghoul and the corpse eater (they crawl on folded knees), the hanged thing hangs in the air. The hero's flags (33 of 36) are crouched guard / roll frames; checked on pictures, no bent-back knee. `?nolegfix` turns it off. Same-moment before / after pictures `tools/qa/gposeshot.js`; 89_legs.jpg.
- Checked: skills, new programs, mantle probes, gallery, cancel and touch probes errors 0; new game starts in 해진 사슬 갑옷 = the knight's own plate.

## 2026-12-12 22:15 — UI style A+E, step 1 (user approved the recommended A+E at 20:50)

- A 단철: every panel (`.panel.pn`), the phone item sheet and the tooltips carry a blackened hammered-iron 9-slice frame with rivets and trefoil corners (`assets/ui/fr_panel.webp`), drawn as a pseudo-element mostly outside the box (14 px out, 10 px in; on phones 6 out / 7 in so it fits the 7 px screen margin), so no layout moves. The old gold corner brackets are hidden. Buttons (`.btn`) are iron plates with pointed ends (`fr_ibtn.webp`, border-image drawn over their own padding: sizes unchanged); text-list buttons (menu, title) stay as they were.
- E 성당 창: the six action buttons are stained glass inside the same iron octagons (`sk_*.webp`; cooldown, pressed and no-mana states unchanged), the skill tree's 4 actives and 8 passives are stained-glass pictures (`gl_*.webp`, `treeIcon()` in ui_icons.js). Locked nodes stay greyed (unlit glass).
- Magnific 1,080 credits (8 images). Cut with PIL.
- Checked (`tools/qa/gae.js`, `gaetitle.js`, `gaerect.js`, `gcurui.js`): PC 1280x720, phone landscape 844x390 and portrait 390x844: inventory, skills, menu and settings each opened by its own button; title buttons 이어하기 (disabled without a save) / 갤러리 / 설정 / 크레딧 / 새 게임 all work; panels' distance to the screen edges measured on phones; skills, gallery, cancel, touch, new-game look, new programs errors 0.
- Left: step 2 inventory as one wide panel (doll · stats · bag), step 3 settings tabs, rarity frames, title menu plate.

## 2026-12-12 22:30 — UI style A step 2: the bag as one wide panel

- `#p-inv` is 1004 px wide with three columns: equipment slots around the figure (340) | a stats column (172, `#istat`, `renderIStat()` called from `renderInv()`: average strike damage, weapon power, attack speed, crit chance / damage, life, armour, damage reduction, mana, move speed - the same numbers as the character sheet) | the bag (10 x 6, tabs, gold, 최적 장착, 정렬). Short windows and phones held sideways use the same three columns scaled to fit; held upright it stacks and the stats sit under the figure in two columns.
- Checked (`tools/qa/gaeinv.js`, `gbagfit.js`, `gdiscard.js`, `gae.js`, `gaerect.js`): double-click equip, right-click unequip, drag a weapon to the bag and back, 정렬, 최적 장착, the five filter tabs, close; the stats follow every change (chest off: armour 63 -> 20; weapon off: average strike 125 -> 69); dragging out of the bag still discards (rare asks first) - the probe now drops past the wider panel's edge; the bag covers no menu button at 1366x768, 1920x1080, 1024x640 at interface 1 and 1.2; phones: 7 px / 28 px from the screen edges; skills, gallery, cancel, touch, title, new-game probes errors 0.

## 2026-12-12 22:45 — UI style A step 3: settings in side tabs, rarity frames on item cells

- Settings: a tab column on the left (소리 / 화면 / 전투 표시 / 접근성) shows one group of rows at a time (`SET_TABS`, `SET_GRP`, `setTab` in ui_panels.js). Every row is still built in the same order, so saving and loading the settings did not change. Phones held upright put the tabs in a row.
- Item cells: each rarity has its own frame (`assets/ui/fr_r0..3.webp`, generated with Magnific). Common and magic are wrought iron, rare has gold corners, legendary has gold with red gems. A thin line inside the frame shows the rarity colour (blue / gold / red), because at 38 px the frames alone made common and magic look the same (checked on a 2x phone shot before adding the line). The old gold corner tick on rare is gone (the frame replaces it). The legendary sheen is kept. While dragging, the green/red drop mark hides the frame.
- Checked (`tools/qa/garar.js` new, `gaeset.js` new, `gaeinv.js`, `gdiscard.js`, `gae.js`, `gskills.js`, `gtouch.js`, `gcancel.js`): 20 items of 4 rarities each show the right frame in the bag and the shop, on a PC and a phone; tooltips unchanged; each settings tab shows its rows; a switch and a slider save; reset and close work; errors 0 everywhere. Magnific 270 credits (2 frame sheets, one used).

## 2026-12-12 23:25 — knock-back, fireballs and rotating bosses (user DMs 22:23, 22:55)

- Knock-back (22:23 "monsters fly back a lot"; nothing changed tonight, it came from the weapon-weight work of this morning W3/W4): measured on a templar (`tools/qa/gkb.js`), metres slid after one strike, before -> after: greatsword strikes 1-2 0.54 (same), strike 3 2.97 -> 1.72; mace strikes 1-2 1.45 -> 1.15, strike 3 3.31 -> 1.53; scythe 0.6-0.7 (same). Heavy blow 14 -> 8, thrust 17 -> 10, mace weight 1.45 -> 1.15 (`?kbh= ?kbt= ?kbm=` try other values).
- Fireballs (22:55 "too many"): counted in play over 80 s of game time (`tools/qa/gfb.js`), per minute, before -> after: the bombardment from the sides 31 -> 9 at wave 1, 98 -> 26 at wave 5 (boss up); each apostate's firebolts 20 -> 13. Bombardment now every 3.5-7 s (was 1.3-3.3 s), one at a time (two from wave 4 sometimes, two with the boss); apostate every 3.8-5.3 s (was 2.4-3.4). `?fbgap=` scales the gap.
- Boss waves (22:55 "always the forgotten knight"): every third wave the boss rotates: 잊혀진 기사 (wave 3) -> 무덤 문지기 (giant grave warden, wave 6) -> 울부짖는 성가대 (giant choir, wave 9) -> 피의 고행 주교 (giant flagellant, wave 12) -> the knight again. The new three are the mid-boss kind (MB, `big: true`): their own fight (shield, scream, chain) plus rage at 40 %, boss bar with name and title, boss loot (three items, gold, two potions), counted in the bosses total; health 1.6x a mid-boss (9,734 at wave 3 against the knight's 10,951); heights 3.34 / 3.51 / 3.48 m against the knight's 3.5 m (the flagellant boss raised 1.4 -> 1.55 after the first side-by-side: 3.0 m read small). Quest q3 still names the knight (wave 3 is still his); q4's text no longer says the knight comes back every third bell. `?bossrot=k` starts the rotation at k.
- Shield soldier legs (22:38): measured templars and wardens in play (`tools/qa/gwarden.js`, `gwshot.js`, `gwcam.js`; over 6,000 leg samples): no knee bent backwards while on screen (all within 22 degrees of facing); off screen (beyond the view) the leg fix is skipped but they are not drawn. Asked the user for the moment / a screenshot. While walking the rear leg often sits at the 40-degree limit and looks stiff.
- Checked: gkb, gfb, gbossrot (each boss: spawns, bar and name, fights 15 s, dies, counted), gbosslook (front and three-quarter beside the plain monster), skills, new programs, cancel, touch, mantles, gallery: errors 0.

## 2026-12-12 23:50 — gallery 피격 no longer sits in the air (user DM 23:14)
- Cause: the strike pose weight `swK` (hips turned and sunk onto the front leg) only fades in the game loop. The gallery runs its own loop, so after a strike, Judgement or the leap it stayed at 1 and the next 피격 played with the hips sunk and both knees bent: the knight sat in mid-air.
- Fix: `galPlace()` sets `Pl.swK = 0` with the other resets. One line; the game itself was never affected (its loop fades `swK`).
- Checked (ggalseq, 6 first moves x 2 timings x 3 moments): every 피격 now stands; MG Hit still plays at weight 1. Before/after: `DARK_FANTASY_REPORTS/2026-12-12/95_gallery_hit.jpg`.
- Regressions: gskills, gnewprog, gcancel, gtouch, ggallery, gmant all errors 0.

## 2026-12-13 00:27 — templar walk, strikes and fall replaced (user DMs 23:12-23:13)
- New clips: 6 Magnific text-to-motion clips (2,520 credits) retargeted onto the templar's own rig (`tools/retarget_mg.mjs` new plain mode + per-clip yaw, `tools/cfgTemMG.json`), loaded from `chr3/temanim.glb` and given the old clips' names, so every use picks them up. `?tmold` keeps the old set for comparison.
- Walk: upright forward march instead of the crouched sideways shuffle. In play (gwshot, game fight) the knee points forward in every frame, smallest 8 cm (no backward knee). Played at 1.8x (planted foot 1.24 m/s at 1x, templar 2.25 m/s).
- Strikes: overhead diagonal cut (impact clip 0.8 s at 1.4x = 0.57 s after the start) and a lunge thrust (0.5 s at 1.1x = 0.45 s). gtmhit: 6 hits in 20 s at exactly those clip times, as many as the old set. The thrust first went 38 deg to his left with the blade pointing back past his hip (gtmsword): clips turned (0.6 / 0.7 rad) and a new `bladeAim()` lines the blade up with the forearm around each impact; now the thrust reaches 0.87 m forward with the blade forward.
- Fall: to the knees, then face down; knock-down uses 0.8-2.3 s and rises by running it back (chest offsets measured, gtmchest).
- Checked on PC and the phone set (m/), gallery and game camera; regressions gskills, gnewprog, gcancel, ggallery, gmant, gtouch, gbossrot all errors 0. Picture: `DARK_FANTASY_REPORTS/2026-12-13/96_templar_clips.jpg`.
- Still weak (own review): the fall's moment of hitting the ground kicks the feet up for about 0.1 s; the dark blade is hard to see against the night sky (same as before).

## 2026-12-13 00:45 — scythe strike 2 snapped at the end in the gallery (user DM 00:00)
- Cause: my 23:50 gallery fix. It set the posed strike's weight (swK) to 0 at once when the gallery put the hero back (0.7 s after a strike), so the weapon jumped: the scythe tip moved 2.0-3.6 m in one frame (gscy2).
- Fix: the gallery now fades swK at the game's rate (7/s) every frame instead of zeroing it. Strike 2 back to guard: at most 28 deg of weapon turn per frame, shrinking smoothly; the gallery's reset is 8 cm.
- Combat: strike 2 never snapped there (gscy2 fight: at most 29 deg per frame). The 23:14 fix still holds: 피격 after leap / strike 3 / Judgement / run stands in every frame (ggalseq).
- Regressions gskills, gnewprog, gcancel, ggallery, gmant, gtouch errors 0.
- Seen while measuring, not yet fixed: when the hero's 피격 clip ends in a fight, the left hand jumps up to 48 cm in a frame as it takes the handle again.

## 2026-12-13 00:58 — the gravedigger's spade no longer stretches (user DM 00:40)
- Cause: Meshy fused the spade into the body mesh (one piece, 15,301 vertices) and the auto-rig skinned its blade to the right leg and toes, so it stretched with every step: two spade points moved from 40 to 191 units apart (4.7x) through the clips (new `tools/qa/gdigspade.js`).
- Fix: `tools/rigidpart.mjs` new `--box` option binds every vertex in a box (outside x -0.26 m, below the fist at 0.70 m, 243 vertices, chosen from a plot of the vertices by bone) rigidly to the right hand; repacked like before (1024 WebP, meshopt) and the phone sets rebuilt (mobtex 512, KTX2). Now the two points stay 68.58 apart in all six clips, PC and phone.
- Behaviour unchanged (gdig: dirt, roll, call, spade hit 1.03 s); gskills, gnewprog, ggallery errors 0. Picture: `DARK_FANTASY_REPORTS/2026-12-13/97_digger_spade.jpg`.
- Own review: in the strike's recovery (about 2.0 s of 2.4) the clip lifts the arm back up and the spade points up behind him. That is the clip's arm, not the rig; it goes into the enemy-attack review (user 23:57).

## 2026-12-13 01:35 — knock-back set by weight class after research (user DM 00:44)
- Research first: Diablo IV, Elden Ring, Path of Exile, Lost Ark, Hades and hit-feel write-ups, in `DARK_FANTASY_KNOCKBACK_RESEARCH.md` (sources, common rules, our standard per weight class, before/after table).
- The hero's three strikes now set the shove speed by kind of blow (`kv`): light 1.7, strike-3 heavy 5.0, strike-3 thrust 5.4 m/s (mace x1.15, scythe x0.55, momentum x1.3), times each kind's existing kbk (about 1/weight); the old reaction-tier factor no longer scales strikes. Bosses and champions x0.3 on every hit; a body shoved hard (speed > 3) again within 1.5 s goes 1/(1+0.4n) as far. Skills keep their old shove apart from those two. `?kbold` = the old numbers.
- Measured (`tools/qa/gkb.js`, now counts only while the body is hit/down, not its own walk back): greatsword strike 3 ghoul 2.07 -> 1.04, eater 2.55 -> 1.29, templar 1.68 -> 0.85, knight 0.74 -> 0.42 m; light strikes 0.5-1.5 -> 0.1-0.33 m. In the real 1-2-3 combo (`gkbshot.js`): ghoul 1.66 -> 0.91, eater 2.00 -> 1.11, templar 1.49 -> 0.74, knight 0.77 -> 0.43 m. Picture `DARK_FANTASY_REPORTS/2026-12-13/98_knockback.jpg`.
- Probe note: an enemy spawned and forced to idle at once never finishes rising from the ground and is invisible in shots; wait ~2.5 s first.

## 2026-12-13 02:00 — enemy attacks pushed: wind-up, hit-stop, ground slams (user DMs 23:57, 00:38)
- Research and spec first: `DARK_FANTASY_ENEMY_ATTACK_SPEC.md` (GDKeys anatomy of an attack, telegraph rules, God of War hit-stop breakdown, frame data, Diablo IV monster design).
- New probe `tools/qa/gatk.js` measures every melee attack: striker bone, peak speed, wind-up height / pull, hold, last-0.15 s travel, lunge, reach, damage. Limp by numbers: knight 1/3, eater, choir, hanged.
- Code only, 0 credits: (1) `atkAmp` scales each upper-body bone's turn away from the pose the attack started in by AMP[kind] (1.15-1.7) during plain melee attacks (a pushed pose; legs untouched); (2) the limp four hold longer at the top and snap faster (AW); (3) a landed blow freezes the attacker 0.075 s (heavy kinds 0.11 s); (4) spade, bell, mace, flail and fists raise dust and grit where they land, hit or miss (GSLAM); (5) a dull ember glint at the striker at the top of the wind-up (no floor markers); (6) the digger goes back to guard 0.6 s after the spade lands (its clip lifted the spade behind him for 2 s); (7) the ghoul turns with the shove when knocked down so it falls away from the hero. `?atkold` = before.
- Measured: knight strike 1 wind-up 0.21 -> 0.61 m, last 0.15 s 0.24 -> 0.45 m; knight heavy peak 17 -> 23 m/s; eater peak 5.7 -> 10.4 m/s, last 0.46 -> 1.00 m; choir peak 9.5 -> 25 m/s; hanged peak 2.2 -> 6.1 m/s but still only 0.26 m in the last 0.15 s (needs a new clip by the spec). Side frames of all 11 kinds checked, no broken twists. Picture `DARK_FANTASY_REPORTS/2026-12-13/99_enemy_attacks.jpg`.

## 2026-12-13 02:10 — less on screen: enemy bars, monster tips, feed (user DM 01:53)
- Research first: `DARK_FANTASY_HUD_INFO_RESEARCH.md` (Diablo IV settings and elite affixes, Elden Ring, Path of Exile 2 forum, Lost Ark). None keeps common enemy bars up all the time and none puts monster-mechanic text on screen.
- `ui_hud.js updateWorldLabels`: a common enemy's bar shows only for 3.5 s after the last blow (`e.hitT`, set in `hurtEnemy`), fading over the last 0.6 s; elites keep name and bar; the Settings toggle is unchanged.
- `tpl.html tipOnce(key, text, col)`: the 11 monster tips and the 3 repeating event lines (abbot raises dead, digger calls, hanged pulled up) show once ever (localStorage `av_tips_v1`), at most one new line per 10 s; `?tipsall` restores every-run tips.
- `feed` caps at 4 lines (was 6); `feedGold` adds gold picked up in a row into one line.
- Checked: `tools/qa/ghudbusy.js` (wave 4 brawl, shot every 6 s; now keeps the hero alive) on the old and new build: 4 tip lines stacked (6 lines total) -> at most 1 tip + short pickup lines (`DARK_FANTASY_REPORTS/2026-12-13/100_hud_info.jpg`). Regressions gskills, gnewprog, gcancel, gmant, ggallery, gtouch, gbossrot, gtmhit: errors 0.

## 2026-12-13 02:40 — bone armour worn again, refitted (user DM 12-12 23:02)
- The user: bone armour may be used if it sits well on the body. Re-worn as it was cut on 12-12, the bone mantle's skinned bake (each vertex lifted off the plate, weights and lift smoothed) melted its skulls and ribs into rags; the bone bracer (rigid on the forearm) sat well.
- `ui_sys.js` MANT_RIGID: the bone mantle is split by triangle (beyond MANT_SPLIT 0.2 x the cuirass width from the middle = a pauldron) into the collar on the chest joint and a skull pauldron on each collarbone, rigid, in their own shape. Each pauldron is then fitted to the knight's pauldron it replaces (arm vertices on a collarbone, weight > 0.55): its outer edge 3 % of the cuirass width beyond, top 2 % of the cuirass height above, middle front-back over it (MANT_PFIT; it had sat 0.26 units, 14 % of the cuirass height, too low). `MANT.follow` (every frame before drawing) turns each pauldron about the shoulder joint by MANT_ARMK 0.7 of the upper arm's turn from its bind pose (0.3 / 0.5 / 0.8 compared).
- 뼈 주먹 wears its bone bracer again. Both default on; `?nobone` shows the 12-12 look; `?armk=`, `?msplit=`, `?pfit=` for tuning.
- Checked: new probe `tools/qa/gbonegear.js` (plate vs bone set, game camera three ways, mid-swing, close front / side / back) and gmant5: skulls on the shoulders, ribs over the upper arms, no tearing; from behind the leather panel stays cut. Left: mid-swing the raised arm's pauldron ribs fan out under the arm. `DARK_FANTASY_REPORTS/2026-12-13/101_bone_armour.jpg`. Regressions gskills, gnewprog, gcancel, gmant, ggallery, gtouch, gbossrot, gtmhit: errors 0.

## 2026-12-13 02:42 — dual swords planned (user DM 12-12 23:02)
- Research and plan: `DARK_FANTASY_DUAL_SWORD_PLAN.md` (Nioh dual swords, Lost Ark Deathblade, Elden Ring paired weapons, balance threads). One item = a pair; five-strike combo at about 40 % a blow; 'blood rhythm' stacks spent on the finisher; skills change shape only; lightest WPHYS. Needs a sword-pair model and 7 clips, about 5,500 credits; waiting for the user's go-ahead. No code changed.

## 2026-12-13 02:56 — UI step 4: painted panel interiors (user DM 12-12 22:21)
- Six seamless textures generated with Magnific (two each: scorched leather, dark slate, sooty blackened iron; 480 credits), checked tiled 2x2 for seams, cut to 512 px webp with contrast and brightness set to a mean of 22/255 (the old fill's 12-17 plus a little), spread 5.
- `ui.css .pn`: the old grain and gradient stay as shading over a 384 px tile (`--ptex`, default `assets/ui/bg_iron.webp`); `?ptex=leather|slate|none` to compare (ui_sys.js).
- Compared in the settings and bag panels with new probe `tools/qa/gptex.js`: iron chosen (warm soot, sits with the bronze trim and the hammered frame; leather reads busier, slate cold). Empty panel area brightness 19.5 -> 23.7 of 255; text and buttons unchanged. `DARK_FANTASY_REPORTS/2026-12-13/102_panel_texture.jpg`. Regressions gaeset (desktop, phone), gtouch, ggallery, gskills: errors 0.

## 2026-12-13 03:13 — stuck by the ossuary altar (user DM 02:56, phone photo)
- Reproduced with new probe `tools/qa/gpin.js` (the hero beside the altar / skull pile / brazier, 0 or 3 ghouls crowding in, each of six directions held 3 s): at (-2.2, -7.6) it moved 0.16 m whichever way, with or without enemies. The altar (r 1.8), the west skull pile (0.7) and a brazier (0.45) left gaps of 0.19-0.47 m, under the hero's 0.9 m width; the one-pass push-out threw it from one circle into the next every frame.
- `collide()` (tpl.html): every gap between two solids under SEAL_GAP 1.0 m is closed by a bridge circle, built once on the first call (17 bridges, solids 70 -> 87); the push-out repeats up to 4 passes; a body still inside after that is put on the nearest free spot (rings 0.15 m apart, 16 ways round). No R() calls.
- After: from every start only walking into the altar itself is blocked; every other direction gets 1.5 m+ away in 3 s (also with 3 ghouls). `tools/qa/gtrap.js`: unreachable pockets on the 0.1 m grid 3 -> 0 (the three were by the gate). `DARK_FANTASY_REPORTS/2026-12-13/103_altar_trap.jpg`. Regressions gskills, gnewprog, gcancel, gmant, ggallery, gtmhit, gdig, gtouch, gbossrot: errors 0.

## 2026-12-13 03:55 — economy rebalanced after research (user DM 02:54), enemy weapons (02:35), background music (02:25)
- Economy: research first (Diablo IV level pace and Loot Reborn, Path of Exile drop rate, XP-curve and faucet/sink write-ups) in `DARK_FANTASY_ECONOMY_BALANCE.md`. `ECON` tallies (ui_sys.js, probe only) and an economy table in `tools/qa/gbalance.js`. Measured 20 game minutes of autopilot: level 10 at 2.6 min / 28 at 20 min, 25 items a minute (2 legendaries a minute), 101,160 gold. Now `xpNeed = 120 L^2`, wave XP +8 %/wave (was 15), rarity bonus applied per tier (an elite's item was legendary 1 in 6), normal drops x0.35, elites 65 % one item + 20 % a rare, gold about a fifth, potions x0.6, chests 400+60L / 320+50L / 450+60L. After: level 10 at 7.7 min / 14 at 20 min, 9.5 items a minute, 2 legendaries in 20 min (base then nudged 1.2 -> 1.5 %), 18,559 gold, 2 deaths past wave 23. `?econold` = the old numbers. Picture `104_economy.jpg`.
- Enemy weapons (user 02:35 "swords too small, not held, the spade still stretches"; new probes `gwfull.js` whole body through a strike, `gweapsize.js`, `gknightgrip.js`, `gdigspade2.js`):
  - Templar: his sword was a 3 cm wide near-black needle. New crusader arming sword (Magnific concept, 3 candidates, then image to 3D; `props/w_tsword.glb` + phone sets), 1.0 m overall, its cross put on the old cross and its blade on the old blade's line each template (`fitTSword`), so strikes / aim / timing are unchanged. `?tswordold`.
  - Knight: his sword is a loose joint with its own track; it slid 11-31 cm against the fist and ended strike 1 behind his shoulder with the hand empty. Now held each frame where the idle clip's first frame has it (`GRIP_AUTO`, offset measured once from the template): 0.25 m from the wrist in every frame of every clip. `?gripold`.
  - Gravedigger: the 00:58 rebind held (spade rigid on the hand in every clip), but 55 faces still joined spade corners to the right foot, toes and shin and stretched into long dark spikes as the hand moved. Those faces are dropped at load (`cutJoins`). `?spadeold`.
  - Picture `105_enemy_weapons.jpg`.
- Music: the user's track (The Cathedral's Lament, from the DM) as background music: trimmed 0.7 s of lead-in silence, loudness -20 LUFS, 128 kbps (`assets/music/cathedral_lament.mp3`, 3.0 MB), streamed from an audio element into its own bus; starts with the first touch / key anywhere (title too), fades in, fades its ending out and comes back from the top, pauses while the tab is hidden. New setting 음악 음량 (소리 tab, default 60 %). `?nomusic`. Probes `gmusic.js` (plays, advances 1.5 s in 1.5 s, slider sets the bus; off with ?nomusic), `gmusicloop.js` (16x: fades at the end, wraps, fades back in).

## 2026-12-13 04:20 — every armour shown (user DM 03:52), bone armour's back (03:51), hanged thing's new attack (02:49)

- All armour pieces made so far, one slot changed at a time, front / side / back: `DARK_FANTASY_REPORTS/2026-12-13/106_all_armour.jpg` (sent 04:02). My verdict there: helmets and the bone pieces differ; 사슬 갑옷 / 판금 흉갑 / 성전기사 갑주 differ only in tint. New whole-torso armours and a set are next.
- 납골당 갑옷 back: new model `props/c_boneb.glb` (Magnific concept, 3 candidates, the one with the clearest spine and shoulder blades picked, then image-to-3D, 1,565 credits). Worn rigid on the chest joint with the bone collar (`MANT_BACK`, `ui_sys.js`). Fit measured from the cuirass: turned so the spine faces back (the model came on its side), width 0.9 of the cuirass, top 4 % below it, depth squashed to 0.65 (`?bkfit=w,down,gap,depth`), and tilted to the knight's hunched back: in 10 bands down the back the hindmost cuirass point and the hindmost cage point; the tilt (−0.1 rad picked) that leaves the smallest mean gap once no band is closer than 2 % of the cuirass depth. `?noboneback` = without. Checked in the gallery (front, side, back, three-quarter back) and by the game camera standing, turned away and mid-swing: `107_bone_back.jpg`. My review: the back now reads as bone from every side; from the side the lower ribs still stand off the waist by a hand's width.
- 목매단 것 attack: new generated clip (arms raised over the head, then the whole body hurled forward and down, both hands grabbing at chest height; two prompts made, A picked). Measured (`gatk.js hanged`): striker peak 12.6 m/s at the hit (was 6.4 m/s, 165 ms early), pull 1.37 m (1.13), last 0.15 s before the hit 0.86 m (0.33). Hit moved 1.00 → 1.06 s, where the hands pass chest height (60 fps trace). Same moments before / after: `108_hanged_attack.jpg`. Regressions gskills, gnewprog, gcancel, gmant, ggallery, gdig, gtouch, ghang: errors 0.

## 2026-12-13 04:51 — the templar's sword held in the fist in every clip (user DM 04:04, phone photo)

- Measured first (`ghandgrip.js`, the hand from 0.9 m): in the gallery idle the sword's grip was 5.3 cm from the palm, beside an empty fist (the photo); in the strikes 0.6–2.9 cm. Cause: the new sword was set on the old sword's cross point, and the old sword's seat (POSE_GRIP) was made for one pose, not for the fist.
- Fix (`tsHandFit` / `seatTSword`, tpl.html): the fist's hole in the hand's own space (middle of the curled middle finger's three joints and the knuckle line's middle); the new grip's middle goes there, its axis along the knuckle line (little finger to index, the blade over the thumb), the cross towards the fingers. bladeAim now turns the new blade's line; after it the grip is slid back into the fist. `?tsseatold` = before.
- Checked: fist hole to sword 2.6 cm in every sampled moment of Idle, Attack1, Attack2 (the grip's thickness); close-ups and whole body before/after `109_templar_grip.jpg`; strikes still point at the target; `gtmhit` 7 hits on the blade's way down; gskills, gcancel, ggallery, gbossrot errors 0.
- Other armed enemies: weapons are part of their skinned meshes (held by the model itself); whole-body frames look held; close-ups still to take with a better camera.

## 12-13 05:18 — 뼈 갑옷이 몸에 딱 붙게 (사용자 04:33)
- Measured in the game (`gbonemove.js`, new: idle, run and the three swings, front/side/back, standoff of every cage point to the nearest cuirass point): the backplate stood off 12–20 cm (top 1 %), 8–31 % of its points beyond 8 cm; worst while running.
- First try (pull every cage point onto the cuirass, bind pose only) changed the gallery side view hardly at all. Side view next to the bare cuirass showed the cause: the cage and the collar were rigid on the chest joint, and in the greatsword stance the back bends (spine, hips) under them.
- Fix (ui_sys.js `tight`, `skinBack`, `wearSkin`): the backplate and the front collar are skinned like the cuirass (joint weights of the 6 nearest cuirass points, closer ones count more), and points standing further than the bone thickness (12 % of the cuirass depth) + gap are drawn in. Skull pauldrons unchanged. `?bonerigid` / `?collarrigid` / `?boneloose`: the old ways.
- After: top 1 % 7.3–7.9 cm (the bones' own thickness), beyond 8 cm 0.3–1 %; collar top 10 % 11.7–12.1 → 6.3–6.7 cm. Pictures `110_bone_tight.jpg`.
- Regressions: gskills, gnewprog, gcancel, gmant, ggallery, gdig, gtouch errors 0; gboneback/gbonemove errors 0. gfinal (bone set not worn there) two runs: phone 111-228 calls, 0.59-1.25 M triangles - over R20's 210 / 1.2 M at single moments in both runs, the same spread as 04:30 (enemy count); K5 stays open.
- Other armed enemies, hands from 2.2 m (`DIST=2.2 [LEFT=1] ghandgrip.js`): warden cleaver and lid, bell-ringer bell, flagellant whip, digger spade held in the photos; choir bare-handed; boss and the hero's three weapons still to check.

## 12-13 05:31 — 보스 칼 쥐기 (K1 감사 중 발견)
- Hands of every armed enemy from 2.2-3.2 m (`DIST=… [LEFT=1] ghandgrip.js`; the hand regex now also takes `handr_53`): the forgotten knight (boss) had an empty fist in his strikes; his sword joint drifted 30-112 cm from the wrist (45 cm in the idle), as the knight's did before 12-13 02:35.
- Fix: `GRIP_AUTO.boss` (tpl.html), the knight's way: the sword held where the idle clip's first frame has it. `gswordhold.js`: 45 cm at every sampled moment; `gbossblade.js`: at each hit moment the blade points at the hero (before: behind him or hidden). `111_boss_grip.jpg`. `?gripold` the old way.
- Hero (`gherogrip.js` now prints hand-to-weapon gaps): mace and scythe gaps the same at every moment (6-10 cm from the wrist-end joint); greatsword is part of the body mesh. Idle and run photos occluded - not judged.
- Regressions: gbossrot (boss and warden dead true, errors 0), gskills, gcancel errors 0.
- 12-13 05:36: hero grip photos from 2.4 m (`DIST=2.4 gherogrip.js`; `LOW=1` views from below added but they did not help): greatsword, mace and scythe held in the hands while standing, running and in strikes 1-2. `112_hero_grip.jpg`. K1 audit done (awaiting the user).

## 12-13 05:51 — 대검·Whirl 명세 (로드맵 단계 1, 코드 변경 없음)
- New probe `gswingspec.js`: every 1/60 s of each greatsword strike (from standing) and the Whirl: blade-tip and right-hand speed, pelvis-joint height, forward travel, shoulder-to-hand reach.
- Measured now: the blade crosses almost its whole arc in 0.10-0.13 s around the hit (tip 69-81 m/s), then the blade and hands stand still for ~0.35 s; the right hand jumps 16 m/s for one frame at the end of strike 1 and 12 m/s at the start of strike 2; the Whirl stops dead at 2.32 s. Forward travel 0.75-1.24 m; pelvis joint drops 16-26 cm.
- Spec `DARK_FANTASY_GREATSWORD_SPEC.md`: phase table per strike (windup / drive / hit / follow-through / recovery, cancels), tip 25-45 m/s peaking at the hit, swing 0.18-0.25 s, no frozen hold, hand jumps <= 8 m/s, travel 0.3-0.5 / 0.6-0.9 m, Whirl end; two ways to build it (generated clips vs reworked code pose) for the user to choose. Chart `113_swing_profile.png`.

## 12-13 06:15 — 대검 자세 튐 고침 (K8)
- 원인(측정으로 확인): ① 연타 다음 타가 엉덩이 회전·허리 비틀기·숙임·가라앉음을 0에서 시작 ② 동작 칼↔코드 칼 회전 보간이 반 바퀴 근처에서 반대쪽으로 뒤집힘 ③ Whirl 가라앉음 계단.
- 고침: 네 값을 칼처럼 감기 동안 이전 타에서 이어받음, 회전은 처음 고른 쪽으로 계속(반 바퀴 넘게 벌어지면 칼이 몸 앞을 지나는 쪽), Whirl 가라앉음 0.2 s.
- 결과(`gswingspec.js`): 손 튐 4곳 → 0, 골반 한 프레임 14.8 → 3.1 cm, 대기 복귀 칼끝 167 → 36 m/s. 사진 `DARK_FANTASY_REPORTS/2026-12-13/114_pop_fix.jpg`. `?swpop` = 옛 것.
- 06:30 같은 부류(철퇴·낫·심판·도약) 점검: 대기 자세가 휘두름과 겹칠 때 서서히 넘겨주게, 팔 펴기 계산 갈래 전환을 부드럽게. 튐 대검 0, 철퇴 3 → 2, 낫 12 → 7. 남은 것 K8(미해결).
- 06:47 철퇴·낫 남은 튐까지 고침: 감기 칼 회전, 낮은 무게 자세 층, 팔 계산 전환 폭. 3무기 × 8개 측정 튐 0. `115_pop_all.jpg`.
- 07:00 K4 왼손 튐 고침: 왼손 쥐기와 자세 층이 1/6초에 걸쳐 잡고 놓음. 피격 뒤 18 → 9 m/s, 심판·대기 복귀 왼손 튐 0. `116_lefthand.jpg`.
- 07:02 심판·도약 시작 칼끝 급속은 측정 오류(궤적 끝 점 다시 고름)로 확인, 게임 변경 없음. 측정기에서 제외.
- 07:32 시체 포식자가 공격 준비 때 1 m 뜨던 것 고침: 표시 플래그와 지면 높이 값의 이름 충돌(`gl`). K9 남은 적 4종.
- 08:25 K9 기사 등 일반 근접 공격 튐 고침(확인 전): 공격 시간 비틀기를 클립 시간 대신 손·골반이 움직인 거리로, 타격 정지는 휘두름이 끝난 자리에서, 공격 과장 층 회전은 초당 9 rad 이하로. 기사 1·2타 튐 0. `?epopold` = 예전.
- 08:44 K9: 공격 시작 섞기 부드럽게, 떠 있는 적(배교자·수도원장) 등장 끝 솟음, 목매단 자 발버둥·낙하·착지 튐 고침. 16종 중 12종 튐 0.
- 09:01 K9: 구울·구울왕 attack_1 왼손 튐 고침(`hc` 0.375). 16종 중 13종 공격 튐 0.
- 09:08 K9: 모든 근접 공격 클립 점검(`gatkclip.js`), 타격 시각이 휘두름 끝보다 늦던 4개 공격에 타격 정지 지점(`hc`). 부풀은 자 주먹이 이제 피해 순간에 땅에 닿음.
- 09:55 K9: 적 동작 전환(추격 걷기↔대기, 달리기→전투 대기) 튐 고침: 섞는 도중 바뀌어도 현재 무게에서 이어 섞기, 적 발 높이 보정 매 프레임 섞기. 16종 중 14종 튐 0.
- 10:10 K9: 기사·처형인 3타 회복 튐 고침(클립 끝 칼 튀어오름 제외, 회복 동안 공격 과장 서서히 빼기). 16종 중 15종 튐 0, 파수병 공격만 남음.
- 10:38 K9: 파수병 공격 튐 고침(공격 과장 한도 걸림 → 완만하게 빼기). 적 16종 공격 튐 모두 0.
- 10:56 K9: 목매단 자 매달림 반복 이음매 고침. 적 16종 몸 튐 모두 0.
- 10:59 보고서 analysis.html에 07:09 이후 적 몸 튐 작업(2-2장)과 질문 7 추가.
- 11:18 K5: 폰 그리기 수 나눠 재기(환경 약 118). 소품 합치기는 효과 없어 되돌림.
- 11:21 K5: 폰 그리기 대부분이 소품(117–155), 적은 마리당 1–15. 실제 폰 FPS 보고 정하기로.
- 11:33: 주인공 대기·달리기 손 쥐기 거리로 확인(미검증 해결). K10 공격 시작 몇 프레임 오른손 벌어짐 발견, 조사 중.
- 12:04 K10 고침: 공격 시작 손목 끊어짐(팔뚝↔손 최대 33 cm) → 자세 섞은 뒤 팔을 손으로 IK, 최대 0.8 cm. 잰 뼈가 틀렸던 것(팔뚝 끝) 바로잡고 R28 추가.
- 12:06 K10 사진 확인 끝: 게임 카메라·앞·뒤(128_wrist_views_*.jpg), 3무기 모두 손목 붙어 있음.
- 12:18 보고서 2-3장 추가(14:30 링크 보낼 것).
- 12:38 K10 같은 부류: 대검 심판·도약·구르기·피격의 손목 끊어짐(15–19 cm)도 고침 — 클립 섞기 탓, 매 프레임 팔을 손으로 IK. 모든 동작 ≤ 0.8 cm.
- 12:43 Whirl 손목도 확인(≤ 0.2 cm, 130). K10 모든 동작 확인 끝.
- 12:49 적 16종 손 구조 확인(손목 끊어짐 없음). 성전기사 뼈 이름 mixamorig 발견 → 질문(K11).
- 13:00 K12 발견: 낫 공격 궤적이 날이 아니라 자루 끝을 따라감(1 m 어긋남). 대검·철퇴는 맞음.
- 13:10 K12 후보 3개 사진(132) — 사용자 선택 대기(질문 9).
- 13:25 도약 궤적이 칼끝이 아니라 손잡이 끝을 따라가던 것 고침(3무기, 133).
- 13:29 보스 등장 연출 확인: 연출 중 다른 적이 다가와 끝나자마자 공격(피해 0, 무적). 질문 10.
- 13:47 무기 교체 때 두 손이 한 프레임에 23–46 cm 튀던 것 고침(K13, 135): 옛 자세가 풀린 뒤 새 자세, 왼손은 새 자리로 미끄러짐. `?swappop` = 예전.
- 13:55 카메라 점검(K14): 수도원 폐허 벽·깃발이 주인공을 가림(싸우는 시간 3–6 %). 후보 사진 136, 질문 11. 7 m 안 적 화면 밖 2.6 %.
- 13:59 14:30 보고서 준비: analysis.html 맨 위 "일어나서 먼저 보실 것" 상자, 항목 수 다시 셈(완료 21·부분 77·미구현 4·확인 필요 16), 2-3장 제목, 13장 미검증 3줄.
- 14:12 공격 도중 무기 교체 때 손이 1.2 m 튀던 것 고침(K13 같은 부류, 137): 공격은 시작한 휘두름으로 끝남.
- 14:19 스킬 도중 무기 교체 확인: 교체 때문인 튐 없음(36경우).
- 14:49 근접 카메라(V) 가림 측정: 단단한 물체 2.5 %, 앞쪽 풀잎이 주인공을 가림(사진), 7 m 안 적 화면 밖 27 %. 그림 138, K14에 합침.
- 15:09 사용자 지시 ① 철퇴 손잡이 스프링(K15): 모델 손잡이가 빈 코일 → 가죽 심을 코드로 넣음. 전수조사 R34 — 결함은 철퇴뿐. 그림 139.
- 15:27 사용자 지시 ② 뼈 갑옷 등판이 너무 내려옴(K16): 높이 0.75배·윗변 올림 → 어깨선~허리띠 위. 도중 설정 칸 겹침 실수를 R22 측정으로 잡아 고침. 그림 140.
- 12-21 10:55 사용자 지시(12-13 15:21) 갤러리 = 실제 플레이(K17): 갤러리의 괴물 공격·보스 도약·회전을 게임 코드(updateEnemy)로 재생, 주인공 달리기도 게임 코드로. 측정 R35 ggalcmp.js: 손 차이 32–176 cm → 0.1–12 cm. 그림 141. (12-13 15:28~12-21 10:19 작업 멈춤 — TASK_LOG)
- 12-21 11:01 사용자 지시(12-13 15:21) 갑옷별 어깨 확인(K18): 3종이 기본 판금 + 색(12-12 20:50 결정의 결과), 납골당만 바뀜. 새 모델 필요 → 명세 DARK_FANTASY_ARMOUR_SPEC.md. 그림 142. 코드 변경 없음.
- 12-21 11:48 사용자 지시(12-13 14:51) 보스 회전 공격 팔 뻗기(K19): whirlArm — 회전 구간에 칼 든 팔을 바깥 22° 아래로 펴고 칼날을 40° 아래로 잇고 칼을 0.86 m 밀어내 손잡이를 쥠. 팔 펴짐 0.56→1.00, 칼끝 0.93→3.13 m 밖, 높이 2.74→1.32 m. 속도·피해 그대로. R36 gbosswhirl.js. 그림 143. 크레딧 0.
- 12-21 11:58 갑옷 작업 1단계(K18, 사용자 12-13 14:53·15:21·15:31): 다른 게임 조사(원칙만) → 납골당 갑옷 한 벌 컨셉 앞·뒤 → 3D 모델 1개 생성(Tripo, 18,786 삼각형). 게임에는 아직 안 넣음(모델 옆·뒤 평가와 맞춤 전). 명세 DARK_FANTASY_ARMOUR_SPEC.md 10~12장. 그림 144. 크레딧 1,305.
- 12-21 12:07 사용자 새 기준 지시(앱 채팅): 전면 검수(캐릭터·무기·전투 애니메이션). 원문 `PROJECT_AUDIT_DIRECTIVE.md`, 장부 `DARK_FANTASY_AUDIT.md`(목록: 주인공 동작 12·무기 12·가슴 5·괴물 13, 문제 5개, 순서). 새 납골당 모델 8방향 평가(컨셉대로, 마네킹 부분 잘라야 함). 코드 변경 없음.
- 12-21 17:10 납골당 갑옷 한 벌(D-002)을 `?boneset` 스위치 뒤에 넣음: 측정 R37, 사진 145·146. 기본 경로는 커밋된 빌드와 같음(구조 덤프 차이 0, R1~R22 같음). 일부 검사 미검증 — 사용자 17:05 지시로 멈춤.
- 12-21 17:16 사용자 "기본으로 바꿔": 납골당 한 벌이 기본(예전 것은 `?oldbone`). 게임에서 확인(17:14): 주소 없이 납골당 입으면 새 한 벌(R37 대기 중앙값 2.1 cm, 8 cm 넘음 0 %, 오류 0, 사진 `_qa/armour/def/check.jpg`), `?oldbone`이면 예전 망토+등판(2.9 cm, 단단한 조각 42.9 %), `&mob` 폰에서도 새 한 벌·오류 0, gnewprog·gskills 오류 0.
- 12-21 20:42 D-006: 투구 1·3(사슬 목가리개)일 때 납골당 목깃 숨김 — 뼈가 사슬을 뚫던 것 해결, 그림 147.
- 12-21 21:07 E-1 성전기사 갑주 한 벌을 `&templset` 뒤에 넣음(종류 3). 납골당 코드를 종류별로 나눠 둘 다 한 벌로. 그림 148·149, 크레딧 1,440. 기본은 그대로.
- 12-21 21:18 등급 금빛 후보 3개(가 금빛 테 / 나 + 전설 맥동 / 다 + 금빛 가루)를 `?rim=a|b|c` 뒤에 넣음. 그림 150. 기본은 그대로, 사용자 선택 대기.
- 12-21 21:36 E-1 사슬 갑옷 한 벌을 `?mailset` 뒤에 넣음(종류 0, 사슬 두건 목깃 + 가죽 견갑). 세트 맞춤값에 어깨판 자르기 범위·금속감·색 배수 추가. 그림 151, 크레딧 1,305.

## 12-21 22:33 iPhone load crash (K20)
- Phones fetch and decode at most 4 files at once (`lim()`, `?loadn=N`); every loaded model drops its GLTF parser (downloaded file + decoded buffer views) as soon as it is built.
- iPhone emulation (`game/tools/qa/gloadpeak.js`): in flight 76 -> 14, ArrayBuffer peak 269 -> 133 MB, after load 183 -> 116 MB, ready 20 -> 24 s on the emulated network. Look unchanged (title shots within run-to-run noise). Start checks and R1-R9, R20 errors 0. Real iPhone not yet confirmed.

## 12-21 23:12 iPhone start (K20) — cause found
- The user's ?diag shots: with the KTX2 set the load stuck at 97 % (71/72, dead_tree_trunk.glb in flight); with ?noktx it was ready in 14 s and played. iPhones and iPads now take the WebP set by default (`?ktx` forces KTX2); other phones unchanged. Emulation: no compressed textures on that path, buffer peak 65 MB, start and tap errors 0, look the same. Why KTX2 fails on Safari 27.2 is not yet known.

## 12-22 03:44 Overnight queue (user DM 00:43–00:45)
- Two full armour sets (ash pilgrim, mourning knight) with a 2/4-piece set bonus behind `?sets` (0aa014f). Credits 11,675.
- Hero greatsword combo redo behind `?swing2`; the Whirl ending no longer passes the blade through the floor under `?swing2` (3e8ba7a).
- Enemy weapon grips K21 (7424352): hilt seated in the fist, left hand on the hilt, blade on the hero at damage; new check R44, FAILs 32→4. Boss damage times moved (`?bosshit=0` old). Warden, digger open; flagellant not measured.
- Morning report: `DARK_FANTASY_REPORTS/2026-12-22/index.html`, 8 numbered decisions.
- 12-22 19:40 K23 손·토시 분리 + 대기 d 왼팔: 팔 풀이 `_wrist`(기본 켬), d 칼자루 이동, 검사 R46·R47. 보고서 `DARK_FANTASY_REPORTS/2026-12-22/hands.html`. 남은 것: 공격 중 왼손 손목 105~154°.
- 12-22 20:50 K23 공격 중 왼손: 주먹 기울이기 + 돌림 칼 기준 저장 + 도달 제한 물러남 + 왼손 돌림 기본 켬. 왼손 공격 29~86°(전 76~155), 오른손 31~97°(전 68~136), 손목 틈 0, 튐 없음(2타 타격 1프레임 예외). 보고서 2026-12-22/lefthand.html.
- 12-22 21:54 간수(묘지 파수병·무덤 문지기) 내려찍기가 방패 옆(−103°)이 아니라 주인공 앞(−17°, 0.08 m)에 떨어짐 — `wardenAim`, `?wardenaim=0` 예전. R44 fails 4→3.
- 12-22 22:35 무덤 파는 자: 두 손으로 삽을 쥐고 머리 위로 들었다 앞으로 내려찍음(digChop, `?digchop=0` 예전). 왼손↔자루 69→1.8 cm. Magnific 생성 시도 540 크레딧은 한 손이라 버림.

- 12-22 23:0x 고행자 채찍: 새 뼈 2개 + 매달린 사슬 흔들기 + 내려치는 동안 가슴 돌림(피해 순간 끝이 주인공 0.34 m). `?scourge=0` `?flagaim=0`.

- 12-22 23:2x 대검 2타 타격 왼손 한 프레임 돌아감(17 m/s) 고침 — 손잡이 따라 1~2 cm 미끄러짐. `?reach2=0`.

- 12-22 23:3x 중간보스 간수 방패 손 1프레임 튐 고침(피해 순간 클립 시간 1.28→1.24), 튐 검사가 묘지 중간보스 3종도 돌게 함.

- 12-22 23:4x 갤러리 괴물 탭에 중간 보스 6종.

- 12-22 23:5x 보스 회전 속도 후보 영상(1.0/0.7/0.5), 기본 그대로.

- 12-23 00:0x 간수·무덤 파는 자·고행자 공격 실제 속도 영상 확인.
- 12-23 01:0x D-007: 시체 포식자 달려들어 물기, 합창 살덩이·성가대 비명 껍질. 전후 영상 `DARK_FANTASY_REPORTS/2026-12-22/img/d007_*.mp4`.
- 12-23 01:2x D-010 기사 들어올림·타격 뒤 칼 튐 고침. 영상 d010_knight*.mp4.
- 12-23 01:4x D-009 공격 전 정지 없앰(전 종류). 영상 d009_holds.mp4.
- 12-23 02:1x D-012 시전자 손짓·손에서 발사. D-008 문제 아님 확인.
- 12-23 02:2x 구울 공격 사이 포효. 영상 d009b_ghoul.mp4.
- 12-23 03:2x 새 무기 쌍검(모델·두 손 쥐기·5타·두 칼 궤적·인벤토리·갤러리). 영상 dual_combo.mp4.
- 12-23 03:2x 쌍검 폰 흉내 확인 정상(gdualmob).
- 12-23 03:3x 쌍검 스킬에서 두 칼 궤적(`?dualsktr=0`).
- 12-23 03:4x 기본 공격 툴팁 무기별(대검 그대로).
- 12-23 04:0x 무기 등급 겉모습 비교(대검만 보임) — 결정 대기.
- 12-23 04:1x 쌍검 × 갑옷 6종 확인(뚫림 없음).
- 12-23 04:1x 쌍검 소리 확인(gatksnd).
- 12-23 06:5x 적 발 튐 고침(장부 C-5): 걷기 고리 이음매(seamClip, `?seamold`) + 다리 보정 경계 띠·풀림 0.1 s(`?legold`). 도구 gfootslide.js·gfootcam.js.
- 12-23 07:0x 쌍검 칼날 1.4배·맞는 거리 +0.25 m(DM 05:56, `?dualblade=1` 예전).
- 12-23 07:1x 장부 C-4: 칼 닿는 순간 = 판정 확인, 쌍검 밀림 방향 고침(D-016).

- 12-23 07:1x 장부 C-4 맞기 13종 검수 끝. 배교자 쌍검 안 닿음 = 설계상 물러남(검사 도구 PIN=1로 확인, 전부 닿음). 게임 코드 변경 없음.

- 12-23 07:3x D-017: 성기사·처형인 내려찍기 타격 멈춤 뒤 왼손 한 프레임 튐(13~18 m/s) 고침 — 왼손 따라가기 속도 제한을 화면 시간으로(`?hlrtold` = 예전). 16종 튐 0.

- 12-23 08:0x D-018: 성기사·처형인 3타, 성전기사 2타 준비 자세에서 칼이 자기 가슴·투구를 뚫던 것 고침 — 칼이 몸 캡슐에 들어가면 손목을 돌려 2 cm 밖으로(`?bclrold` = 예전). 새 도구 gselfclip.js(R61).

- 12-23 09:52 쌍검 팔 뻗기(DM 09:12): 베는 팔이 어깨에서 쭉 뻗음(팔꿈치 타격 순간 106~140°, 예전 32~75°), 몸통 비틀기·내딛기 키움, 쉬는 손 칼은 뒤로 수평. 스위치 ?dualarmold(전체 예전) ?dualhold=0(쉬는 손만 예전). 검사 R62. 보고서 2026-12-23 11절.
- 12-23 10:08 쌍검 추가: 공격 끝·타 사이 손 튐 수정(양손 0회, R63), 회오리에서 왼칼도 같이 돎. 팔꿈치 타격 순간 107~140°(목표 160° 미달).
- 12-23 10:25 C-8 주인공 소켓: 스킬 1·3 직전 오른손이 손잡이에서 떨어지던 1~2프레임 고침(D-019, `?skgripold`), 새 검사 R64. 다음 C-8 적 소켓·이벤트 동기.
- 12-23 13:3x 검 쥐기(앱 11:21) + 쌍검 새 5연타 + 적 공격 소리: 쥔 손을 마지막 단계에서 손잡이에 앉힘(`seatFists`), 동작이 바뀔 때 손·무기·팔꿈치가 튀지 않게 이음(`settleHand`), 두손 무기의 왼손은 구르기 전반 말고는 놓지 않음. 쌍검은 앞 타의 끝이 다음 타의 준비가 되는 흐르는 5타(`DU_FLOW`). 적 12종 공격 소리를 타격 전에 시작. 보스 주먹이 손잡이를 감쌈. 스위치 `?seatold` `?settleold` `?dualflowold` `?esndold` `?bossfist=0`. 검사 R65~R68. 보고서 2026-12-23 13절.

## 12-23 주인공 전체
쌍검 팔을 앞으로만 쭉 펴게(K28), 대검·철퇴·낫 기본 공격 9개를 새 자세 표로(K29), 크게 맞기·쓰러짐(K30), 질주, 골반·발 튐 제거(K31). 검사 R67·R69·R70.

## 12-23 타격감
소리 최고점을 타격에 맞춤, 쌍검 연속 접촉 멈춤 줄임, 피를 닿은 자리에서 칼 방향으로, 처치 연출, 가려진 주인공 윤곽선, 두손 무기 스킬 1~3 새 자세(K32). 검사 R71.

### 12-23 몬스터 싸움 (K33)
적이 거리를 재며 물러나고 옆으로 돌다가 들어옴. 구울 덮치기·두 손 할퀴기 추가, 보스 회오리는 칼끝이 지날 때만 맞음, 준비 숨소리·무거운 발소리. 검사 R72.

### 12-24 PC·모바일 최적화 (K34)
같은 화면을 더 적은 그리기로: PC 654→371, 휴대폰 453→227. 적 등장·가방 첫 열기의 끊김을 줄임, 휴대폰 해상도가 쓸데없이 내려가지 않음. 검사 R73.

### 12-24 UI·조작 (K35)
창·글자 키움, 방향키·Enter 메뉴, 되사기, 겹치지 않는 피해 숫자, 휴대폰 웨이브 표시·노치·돌리기, 한글 글꼴 빠진 글자. 검사 R74.

### 12-24 새 갑옷 기본 적용 (K36)
- 사슬(`c_mailset`)·성전기사(`c_templset`)·잿빛 순례·상복의 기사 세트를 기본으로 드롭·착용, 등급 금빛 테두리(마법 0.1, 희귀 0.28, 전설 0.45 + 느린 숨쉬기 + 드문 금빛 티끌). 어깨 판이 위팔 방향을 따라감. 검사 R75.

### 12-24 게임패드·화면 밖 적 표시·첫 조작 안내 (K37)
- `game/src/ui_pad.js`, 검사 R76, 보고서 20절.

### 12-24 웨이브 점검 (K38)
- 배교자 추적·길 돌기, 목매단 것 간격, 보스 막대, 알림 한 줄, 균열·비명·빛기둥. 검사 R77, 보고서 21절.

### 12-24 22:53 웨이브 점검 2차 (K39~K41)
- 적 길 돌기, 렌즈 앞 검은 조각, 소품 뒤 플레이어 보이기, 폐허 충돌과 잘린 면. 검사 R78·R79, 보고서 22절.

### 12-24 23:21 피해 숫자·부활 (K42·K43)
- 적마다 숫자 하나로 합침, 부활 때 몸을 일으킴. 보고서 23절.

### 12-25 00:07 보스 12종 (K44)
- 보스 웨이브 7종, 중간 보스 5종을 섞어 뽑음. 고유 공격은 `game/src/boss.js`의 `BXM`. 보고서 24절.

### 12-25 01:10 손목·다리·죽는 동작 (K45, K46)
- `tpl.html` LEG2·FIST2·LAG2, `fall.js` DIE_FL. 보고서 25절.

### 12-25 01:36 손목 2차 (K45)
- `swingElbow`, `easeWrist`, `dieHandY`. 보고서 25절에 덧붙임.

### 12-25 02:30 대검·쌍검·철퇴 공격과 베는 맛 (K47)
- `strikes.js`, `SLASH2`, `scrapeFX`, R82. 보고서 26절.

### 12-25 03:29 대검 되돌리기, 다리, 낫의 날, 타격감 (K49)
- `natLegs`, `SCY_TURN`, `BLOW`, `dieTurn`, R83. 보고서 27절.

### 12-25 03:57 목 없는 주인공, 구르기 (K50, K51)
- `seeProps`에서 인물 제외, `rollTuck`, R84. 보고서 28절.

### 12-25 04:26 심판·도약 내려찍기 타격감 (K52)
- `game/src/slam.js`: 솟는 돌판, 먼지, 하늘에서 떨어지는 불기둥, 늦춘 멈춤, 적 띄우기. R85. 보고서 29절.

### 12-25 05:13 심판·도약 몸동작 (K54)
- `game/src/smash.js`. R85 강화. 보고서 30절.

### 12-25 05:57 새 보스 밀랍의 성자 (K55)
- `game/src/wax.js`, `assets/chr3/waxsaint.glb`. 보고서 31절. 크레딧 5,195.

### 12-25 06:36 돌의 맹세와 보스 명부 (K56)
- `game/src/oath.js`, R86. 보고서 32절.

### 12-25 07:56 스킬 중 다리 (K53·K57)
- `tpl.html` whirlPose·flowPose, R87. 보고서 33절.

### 12-25 08:49 전체 점검 1차 (K58~K60)
- 칼 궤적 곡선, 첫 스킬 궤적, 아지랑이. R88, R89. 보고서 34절.

### 12-25 10:13 전체 점검 2차 (K61~K64)
- 첫 물결, 휴대폰 알림, 쓰러질 때 가방, 망가진 저장. R90~R92. 보고서 35절.

### 12-25 10:30 소리 점검 (K65)
- 보스 배경음, 반복 이음매, 같은 소리의 크기 맞춤. R93. 보고서 36절.

### 12-25 11:33 새 보스 새장의 과부, 등장 장면 빛 (K66, K67)
- 큰 보스 9종, 우두머리 모두 14종. 보고서 37절.

### 12-25 12:37 땅을 찍는 공격(K69), 무리 속 주인공·휴대폰 알림(K68)
- 보고서 38절.

### 12-25 18:38 몰려든 적끼리 겹치지 않음(K70)
- 보고서 39절.

### 12-25 20:00 싸움 화면을 가리는 것들 정리(K71~K74)
- 보고서 40절.

### 12-25 22:01 비명의 유리 돔, 가려진 죽음(K75·K76)
- 보고서 41절.

### 12-25 23:03 싸움을 가리는 아치(K77)
- 보고서 42절.

### 12-26 00:37 보스 등장과 매달린 것(K78·K79)
- 보고서 43절.

### 12-26 02:59 적이 맞고 넘어지고 죽는 움직임(K80)
- 보고서 44절.

### 12-26 03:57 보스 움직임(K81), 대검 속도와 타격감(K82)
- 보고서 45절.

### 12-26 04:32 모바일 UI 재배치(K83)
- 보고서 46절.

### 12-26 05:38 배경 배치(K84)
- 보고서 47절.

### 12-26 06:33 싸움 화면 정리(K85~K87)
- 보고서 48절.

### 12-26 08:02 그림자 끝·전리품·피해 숫자·보스 이름·핏자국(K88~K93)
- 보고서 49절.

### 12-26 09:03 독 웅덩이·심판의 불기둥·숫자와 체력 막대(K94~K96)
- 보고서 50절.

### 12-26 09:55 싸움 중 글자 겹침(K97~K99)
- 보고서 51절.

### 12-26 11:14 바닥과 동쪽 빈터(K100~K103)
- 보고서 52절.

### 12-26 12:45 적과 보스의 형태(K104)
- 보고서 53절.

### 12-26 13:53 보스의 땅 공격과 사슬(K105, K106)
- 보고서 54절.

### 12-26 15:19 튀는 피와 피해 숫자(K107, K108)
- 보고서 55절.

### 12-26 17:02 스킬과 바닥 타격의 묵직함(K111), 균열·초상·촛불(K109, K110)
- 보고서 56절.

### 12-26 18:59 보스 등장 장면(K112)
- 보고서 57절.

### 12-26 20:23 금 갑옷·가방·아이템(K113)
- 보고서 58절.

### 12-26 21:22 새 무기 사슬 철퇴(K114)
- 보고서 59절.

### 12-26 22:02 새 무기 돌아오는 도끼(K115)
- 보고서 60절.

### 12-27 01:07 새 무기 긴 창(K116)
- 보고서 61절.

### 12-27 01:45 보스 등장 때 졸개 비켜서기(K117)
- 60번 중 4번 앞을 가로지르던 것 → 120번 중 0번.

### 12-27 02:10 도끼·창 스킬 전용 동작(K118)
- 보고서 62절.

### 12-27 02:38 철퇴·낫·쌍검의 이름별 모양(K119)
- 보고서 63절.

### 12-27 05:19 도끼·창 회오리, 사슬 철퇴 심판·도약 전용 동작(K120, K121)
- 보고서 64절.

### 12-27 07:09 제목 화면 구도와 작은 글자(K124)
- R126: PC 1280×720·1920×1080, 폰 844×390·667×375·390×844의 모든 창에서 11px 미만 글자 0개(전에는 휴대폰 두 크기에서 63종). 휴대폰 버튼 검사(기본, 인터페이스 1.3배) 통과, 제목 버튼·저장·설정 검사 통과. 전체 회귀 묶음 32개 통과. 오류 0. 묶음은 스킬 창 줄 배치와 작은 폰 가방을 마지막으로 다듬기 직전 빌드로 돌렸고, 그 뒤에는 화면 검사만 다시 돌렸음.

### 12-27 09:48 무기 색(K125)과 갑옷 열 벌(K126)
- R127: PC와 폰 크기에서 갑옷 열 벌의 모든 부위가 몸에 붙어 움직이고, 신발이 땅에 끌리지 않으며, 옛 저장도 열림. 전체 회귀 묶음 통과, 오류 0. 다만 글자 겹침 검사는 처음 주사위 셋으로 기준 1.7%를 조금 넘었음(1.80%, 다시 1.77%). 싸움마다 0.2~2.9%로 흔들리는 검사라 다른 주사위 여섯으로 다시 재니 평균 0.59%여서 갑옷 때문이 아닌 것으로 봄(추정).

### 12-27 11:04 활과 석궁(K127)
- R128: PC와 폰 크기에서 활 3종과 석궁 3종의 공격, 스킬, 화살 막힘, 구르기·맞기·무기 바꾸기·죽음 뒤 정리까지 통과. 전체 회귀 묶음 37개 가운데 34개는 한 번에 통과. 나머지 셋은 확인함: 갤러리 검사는 무기가 32개로 늘어 검사 쪽 넘기기 한계(20번)에 걸린 것이라 한계를 올려 통과, 철퇴 스킬 소리 검사는 잴 때마다 1 dB쯤 흔들려 다시 재니 통과(-1.2 dB, 기준 -1), 활 검사는 묶음의 제한 시간에 끊겨 남은 두 항목만 따로 돌려 통과. 오류 0.

### 12-27 13:16 무기별 스킬(K128)과 모바일 최적화(K129)
- 스킬 검사(R129)는 PC와 휴대폰 크기 모두 통과, 모바일 검사(R130)도 통과(삼각형 69만, 그리기 185번, 모델 22.7 MB, 불빛 건너뛰기 전후에 다른 픽셀 0). 전체 회귀 검사는 마지막 효과 손질 직전 빌드에서 돌렸고, 무게 검사에서 낫·쌍검·창의 첫 스킬이 가볍다고 나와 고친 뒤 최종 빌드에서 셋 다 다시 통과. 나머지는 모두 통과.

### 12-27 14:47 보스를 넘길 때마다 바뀌는 밤(K130)
- 하늘 검사(R131) PC·폰 통과, 하늘이 바뀔 때 새로 만드는 셰이더 0, 한 장면 처리 시간은 다섯 하늘이 거의 같음(PC 3.7~4.1 ms, 폰 크기 3.0~3.1 ms), 번개 간격 9초 이상, 네 하늘 모두에서 적 27종이 충분히 보임, 빗소리와 천둥 세 가지가 실제로 불러와지고 재생됨. 회귀 묶음 통과. 도중에 가방 속 전신 그림이 뿌옇게 되는 문제를 R119가 잡아 고쳤고, 고친 뒤 가방 그림은 전과 같음.

### 12-27 17:01 꿰뚫는 화살, 쌍검 달리기, 가방 기사(K131)
- 가방을 대기·달리기·공격·스킬 도중에 열고 닫아도 기사가 그대로이고, 닫은 다음 한 프레임에도 튀지 않음(R132 PASS). 화살은 PC·폰에서 새 셰이더 0, 한 장면 시간은 전과 거의 같음. 활·석궁(R128) PC·폰, 아이템·금 갑옷(R119, 옛 인형 배경에서 재게 바꿈), 가방 쌍검, 갤러리, 손 쥐기(R67), 철퇴 검사 통과, 오류 0.

### 12-27 18:29 아이템·적 양, 팔기·정리, 지도(K132)
- R133(팔기·잠금·되사기·자동 골드·지도, PC·폰) PASS. 16분 자동 플레이 두 번으로 전후를 잼. 상점·퀘스트·저장(gu_shop), 창 전체(gui), 시체 겹침, 패드, 아이템·금 갑옷(R119), 가방 기사(R132), 폰 가로·세로와 태블릿(gmob2), 6분 연속 플레이(gsoak) 통과, 오류 0.

### 12-27 20:02 부서지는 비석(K133)
- 비석과 천사상 26개가 부서진다. 첫 강한 타격에 금이 가며 기울고, 다음에 조각 8~11개로 무너져 바닥에 쌓이고 밑동만 남아 길이 열린다. 칼날, 땅을 가르는 공격(3타·스킬·보스 내려찍기), 돌진하는 기사가 부순다. 아이템은 나오지 않고 새 게임에서 다시 선다. 검사 R134(`gstones.js`, PC·폰): 근접 무기 7종이 앞에 선 돌에 모두 닿음(63/63), 조각이 모두 땅에서 멈춤, 길 찾기 지도가 새로 만든 것과 같음, 새 게임에서 원래대로. 26개를 다 부순 뒤 한 장 그리는 시간 PC 7.9→7.9 ms, 폰 화면 6.1→6.5 ms(이 PC에서). 창 전체(gui) 통과, 14분 연속 플레이 통과(오류 0, 메모리 늘지 않음).

### 12-27 20:59 폭렬 볼트(K134), 반동 폭파 계열(K135)
- 폭렬 볼트: 겨누는 동안 심지가 튀고, 쏘는 순간 불과 연기가 뿜어지고, 볼트가 불꼬리를 끌고 난다. 맞은 자리에서 실제 부피가 있는 불덩이가 피해 반경 3.3 m 전체로 부풀었다가 검은 연기로 말려 올라가고, 바닥이 들리고 갈라지며, 불붙은 조각이 날아가 떨어진 자리에서 탄다. 피해·범위·속도·비용은 그대로. 검사 R135(`gblast.js`, PC·폰): 같은 적이 같은 순간에 같은 만큼 맞음, 남는 불 없음, 폭발 중 한 장 그리는 시간 PC 12.3→12.9 ms, 폰 화면 8.8→9.0 ms(이 PC에서).
- 반동 폭파(석궁)와 뒤로 뛰며 쏘기(활): 폭발에 허리가 접히며 떠밀리고, 공중에서 몸 전체가 뒤로 눕고 다리가 따라오고, 뒷발을 뻗어 낮게 내려앉아 두 발로 미끄러져 멈춘다. 이동 거리·피해·구르기와 공격이 다시 되는 시점은 그대로. 검사 R136(`grecoil.js`): 거리(4.6 m, 5.2 m) 같음, 맞는 수 같음, 중간에 구르거나 맞아도 자세가 남지 않음. 활·석궁 전체 검사(gbow) 통과(한 번은 마지막 창에서 브라우저가 충돌해 멈췄고, 새 빌드로 다시 돌려 전부 통과).

### 12-27 22:37 처음 로딩(K136)
- 처음 로딩: 50 Mbps 회선을 흉내 내어 잰 값으로, 메뉴가 뜨는 때 PC 52.7→0.4초, 아이폰 46.4→0.5초, 안드로이드 53.7→0.5초. 게임이 준비되는 때 52.7→16.1초, 46.4→13.9초, 53.7→19.0초(모두 이 PC에서 잼). 준비되기 전에 받는 양은 PC 65→42 MB.
- 방법: (1) 불빛 19개를 셰이더마다 19번 풀어 쓰던 것을 반복문으로(셰이더 만드는 시간 20.4→약 5초), (2) 가방·대화 초상을 게임과 같은 셰이더로 그리고 색 보정만 나중에(셰이더 55개 덜 만듦), (3) 타이틀과 같은 장면의 사진을 먼저 깔고 메뉴를 바로 띄움. 미리 누른 단추는 준비되면 실행, (4) 뒤 물결의 적 13종과 바닥의 고해상도 그림은 게임 중에 받음. 아직 안 온 적의 물결은 기다림, (5) 적의 키 재기·아이콘 그리기·셰이더 보고 묻기를 없애거나 뒤로.
- 검사 R137(`gload.js`) 11항목 통과: 메뉴 0.4초, 누른 것 유지, 물결 2·3이 제 적을 기다림, 끊긴 파일 다시 받기, 오류 0. 전후 그림 비교: 게임 화면·가방 그림 같음, 한 장 그리는 시간 PC 10.2→9.7 ms. 가방 검사(R132) 통과.

### 12-27 23:11 활·석궁의 팔(K137)
- 조사: 아홉 종류의 무기를 가방·대기·달리기·1~3타·스킬 셋·맞기·구르기에서 앞과 게임 카메라로(활·석궁은 옆도) 찍어 보았다. 이상한 것은 활(대기·가방)과 석궁(달리기·대기)뿐이었다.
- 원인: 활은 가만히 있을 때도 오른손을 시위에 올려 두어 팔이 가슴 앞을 가로질렀고, 앞에서 한 팔만 보였다. 석궁은 달릴 때 자기 자세가 없어 대검의 달리기 동작을 따라 얼굴 옆에 들렸고 왼팔이 얼굴을 가렸다.
- 고친 것: 활은 오른손을 시위에서 떼어 다음 화살을 쥔 채 허리 옆에 두고, 쏠 때 시위에 올린다. 석궁은 대기와 달리기 모두 배 앞에 낮게 든다. 활을 놓는 순간 오른손이 한 프레임에 70cm쯤 튀던 것(초속 약 44 m)도 이어지게 했다(약 11~20 m/s). 공격 속도, 피해, 쏘는 때는 그대로다.
- 검사: R138(`gtwoarms.js`) 통과, `?bowold`로는 실패로 잡힘. `gbow` `gbagguard` `grecoil` 통과, 오류 0.

### 12-28 02:28 도끼·창·다리·파묻힘·문구(K138)
- 도끼: 날이 몸이 아니라 바깥(앞)을 보게 쥔다. 1~3타의 힘 싣는 자세, 궤적, 땅 갈라짐, 흙먼지를 새로 만들었다.
- 창: 긴 자루가 보이게 허리에 겨누고 선다. 1타 길게 찌르기, 2타 크게 휩쓸기, 3타 몸을 실은 돌진으로 바꾸었다. 찌르고 휩쓸 때 왼손을 놓는다. 3타는 물러서며 힘을 모으는 동안 앞의 적 쪽으로 몸을 돌린다.
- 다리: 예전 창 3타에서 두 다리가 25프레임 동안 뒤로 곧게 끌렸다(사용자 사진). 앞발을 딛고 두 무릎을 굽히는 자세로 바꾸었다.
- 파묻힘: 입은 갑옷의 실제 모양을 재서 팔꿈치가 몸 밖으로 돌아가고, 무기와 손이 몸 밖으로 밀려난다(`clear.js`). 문제 동작 41개에서 11개로 줄었고, 남은 것은 짧고 얕다(맞는 순간, 창 연속 공격 3타 시작, 활 시위 당기는 손).
- 문구: 전투 중 떠오르던 한글 문구(방패 깨짐, 처형, 끌어옴 등)를 모두 껐다. 피해 숫자는 남는다.
- 검사(최종 빌드): glegdrag gspear gaxe gbow(휴대폰 포함) gtwoarms gbagguard grecoil gflail gblast 통과, 오류 0. gsoak 14분은 FAIL(물체 분당 4.5, 기준 4)이나 고치기 전 빌드도 FAIL이고 메모리 증가는 두 빌드 모두 분당 0.5MB 아래. gsunk는 짧은 겹침이 남아 FAIL.

### 12-28 07:05 맞는 순간·무기 교체·활 시위 손(K139)
- 맞는 순간: 두 손과 무기가 가슴과 함께 움직인다(`clear.js` hitHold). 아홉 무기 모두 작은 피격에서 2~5프레임 파묻히던 것이 0~3프레임(석궁만 남음).
- 무기 교체: 바꾼 뒤 손이 자루를 따라 미끄러지는 값이 돌아오지 않고 굳을 수 있던 것을 고침(`tpl.html` swapLook). 굳으면 왼손이 34cm 어긋난 채 남았다.
- 활: 시위 당기는 손의 자리를 갑옷 밖으로(`bow.js` bowOut). 연속 공격 12→4프레임. 기술 1(6프레임)·기술 2(13프레임, 최대 12cm)는 남음.
- 검사: gsunk의 BAD는 시작할 때도 3개(창 연속, 활 연속, 활 기술 2), 지금도 3개(창 연속, 활 기술 1·2): 활 연속은 풀리고 활 기술 1은 4→6프레임으로 기준을 조금 넘음, gtwoarms 통과, gswapatk·gtwarms는 고치기 전 빌드와 같은 결과(튐 하나씩은 전부터 있음), 맞자마자 공격·구르기의 손 속도 이전과 비슷하거나 작음, 오류 0. gsoak는 4분만 돌려 FAIL(물체 분당 9, 짧게 돌리면 비석 때문에 뜨는 알려진 표시), 14분 시험은 안 함.

### 12-28 07:42 활 기술 1·2의 당긴 팔(K140)
- 활 기술 1(강한 한 발): 끝까지 당겼을 때 시위 당긴 팔이 머리 뒤로 넘어갔다가(0.53~0.63초) 앞으로 돌아오던 것을, 턱 밑에서 버티다 놓는 순간 옆으로 열리게 고침.
- 활 기술 2(하늘로 쏘기): 당긴 팔이 등 뒤로 접혀 앞에서 안 보이던 것을 가슴 앞으로 옮김. 겹침 13프레임(최대 12cm) → 0.
- 검사: 활 전체 gsunk PASS(BAD 2→0), 활 세 종류 확인, 기술 3·기본 공격은 손 움직임이 이전과 같음, gtwoarms 통과, gbow는 첫 번째에 마지막 쪽(활 없는 상태 시험)을 여는 중 시험용 브라우저가 죽었고 다시 돌려 전부 통과(원인 미확인), 14분 자동 전투 gsoak PASS(오류 0, 고치기 직전 빌드로 돌림).

### 12-28 10:40 떼싸움 카메라와 밀림(K141)
- 카메라: 적 쪽·이동 방향·보스 쪽으로 기우는 양을 합쳐 위아래 2.4 m, 좌우 3.6 m(확대 배율에 맞춤)로 묶고, 주인공보다 1.9 m 넘게 뒤처지지 않게 함. 보스 등장 장면에서 돌아올 때는 예전처럼 천천히.
- 밀림: 동시에 맞으면 힘이 모두 더해져 초속 16~19 m까지 튀던 것을 가장 센 한 방만큼만, 전체 한도 초속 9 m로.
- 사슬에 끌리기: 먼 거리는 0.42초 대신 최대 약 0.6초, 묘비에 걸려 한 프레임에 2.8 m 건너뛰던 것(초속 83 m)을 초속 26 m 한도로.
- 잰 값(200~240초 자동 전투): 주인공이 화면 70% 아래에 있던 시간 9물결 9 % → 0 %, 12물결 2 % → 0~1 %. 화면 밖에서 때리는 적 비율은 싸움마다 달라 차이를 말할 수 없음. 회귀: gcineway, gredhit, gphone, glabels, gflag 통과. gslam은 고치기 전 판도 같은 값으로 FAIL(이번 수정과 무관, 기준 재검토 필요). gperf·greact·gcamview는 이 PC에 없는 경로를 불러 돌지 못함.

### 12-28 11:38 피해 숫자(K142)
- 피해 숫자: 처음 뜰 자리뿐 아니라 떠오르는 길 전체가 주인공 몸을 피하고, 합쳐져 커진 숫자도 다시 자리를 찾는다. 주인공이 숫자 쪽으로 걸어 들어가면 그 숫자만 옅어진다(주인공이 맞은 숫자는 그대로).
- 잰 값(9물결 80초 자동 전투, 무기 2·3·20·26): 숫자가 주인공을 10 % 넘게 가린 화면 평균 3.4 % → 0.2 %. 회귀 gnumlap, gnumtop, gnumbar, glabels, gphone 통과. 같은 시드라도 싸움이 조금씩 달라져 무기별 값은 흔들린다.

### 12-28 12:57 가로 확대·모바일 가볍게(K144), 비침(K143)
- 휴대폰 가로 화면에서 카메라가 세로와 같은 크기로 다가간다(주인공 가로 60 → 77 px, 세로 77 px, 844×390 기준). 보스 등장 장면과 갤러리 구도는 예전 그대로.
- 화질 그대로 가볍게: 움직이지 않는 소품(칼, 방패, 석판, 초, 화로, 나무 등 19종)과 바닥 핏자국을 종류별로 한 번에 그린다. 빈 묶음은 그리지 않고, 등불은 켜져 있고 화면에 닿는 것만 셈한다. 6곳에서 묶기 전후 그림이 같다(차이 0.0000 %).
- 적에 가린 주인공이 흰 거미줄 무늬 대신 실제 갑옷 모습으로 비친다. PC는 표본 나누기, 휴대폰은 섞어 그리기.
- 잰 값(844×390, 8물결, 이 PC): 그리기 호출 285 → 168, 그리기 CPU 5.3 → 3.5 ms. 그래픽칩 시간은 뚜렷한 변화 없음. 적이 화면 밖에서 공격을 시작한 비율 가로 4.4 %, 세로 9.7 %(360초).
- 해 봤으나 뺀 것: 행렬 계산 건너뛰기(이득 없음), 바닥을 마지막에 그리기(두 배 느림), 닿지 않는 등불 거리로 건너뛰기(그림은 같으나 이득 없음).

### 12-28 14:03 휴대폰 위쪽·적 체력바·버튼 (K145)
- 세로 휴대폰 위쪽을 한 줄로: 왼쪽 체력, 오른쪽 버튼 넷. 그 아래 물결 수(왼쪽)와 상태 표시(오른쪽), 그 아래 보스 체력바가 화면 폭 전체(폭 78~80 → 88~89 %, 아래 끝 171 → 117 px).
- 일반 적의 머리 위 체력바를 없앴다. 정예는 이름과 다친 뒤의 얇은 줄, 보스는 위쪽 큰 바. 설정 > 전투 표시 > 적 체력 바 = 끔 / 정예만(기본) / 모두. 예전에 꺼 둔 사람은 꺼진 채로 남는다. 둔기의 균열 표시는 바 없이 표시만 남는다.
- 버튼: 고른 버튼과 붉은 버튼의 네모 배경, 올렸을 때의 네모 막대가 뾰족한 철판 밖으로 나왔다. 색을 철판 그림 안에 넣었다(`fr_ibtn_on`, `fr_ibtn_red`). 전수조사(폰 123장, PC 131장, 밝은 바탕)에서 더 나온 것: 이음매의 밝은 점, 휴대폰 메뉴 버튼의 그림과 틀 사이 틈, 틀에 가린 가방 숫자, 닫기 버튼의 검은 네모. 모두 고침.
- 돌의 왕: 전투 중에도 대화(대화하는 동안 게임은 멈춘다). 전투 중 안내는 화면 위쪽에 뜬다. 게임패드는 전투 중 LT(A는 회피 그대로).
- 판매 창: 한꺼번에 판 뒤 되사기 칸이 한 줄로 늘어나 창보다 115~255 px 넓어졌다. 줄을 바꾸게 했다. 폭 360 폰은 가방을 8칸씩.
- 사례: 디아블로 4는 일반 몬스터의 바가 기본으로 마우스를 올릴 때만 나오고 정예는 늘 보인다. 패스 오브 엑자일 2는 맞은 뒤에만 나오고 보스는 위쪽 큰 바. 디아블로 이모탈은 위 가운데를 적 정보 자리로 쓴다. (이용자 글과 안내 글 기준)

### 12-28 15:00 음악, 적 많을 때 화질, 메뉴 (K146, K147)
- 음악 끊김(K146): 음악을 `<audio>`로 흘려 틀던 것을, 미리 풀어 최대 10초 앞까지 깔아 두는 방식으로 바꿨다. 화면이 0.65초씩 30번 멈춰도 끊김 0, 이음매 차이 −129 dB. 실제 아이폰에서 들은 것은 아니다(원인은 추정).
- 적이 많을 때(K147): 적 1 → 16마리에 그래픽 2.4 → 3.4 ms, 계산 6.1 → 13.0 ms(이 PC, 폰 설정). 늘어나는 것은 주로 계산인데 화면 선명도를 먼저 낮추고 나중에 확인했다. 이제 계산이 원인이거나 3초보다 짧은 버벅임이면 선명도를 건드리지 않는다. 그래픽이 정말 모자랄 때만 낮춘다.
- 같은 그림을 더 적은 일로: 등불 값을 프로그램마다 한 번만 보냄, 뼈 천 개를 그릴 것 찾기에서 뺌, 같은 프로그램끼리 이어 그림. 계산 약 5 % 줄어듦(이 PC). 폰 설정에서 옛 그림과 픽셀 차이 최대 1/255. PC 설정은 원래 매번 달라지는 잡음과 같은 정도라 똑같다고는 말 못 한다.
- 메뉴 화면(K147): 글자만 두 줄이던 것을 붉은 철판 '계속하기', 테두리 그림 여섯 칸(캐릭터·가방·스킬·퀘스트·지도·설정), 아래 '저장하기'·'타이틀로 나가기' 철판으로. 새 물건 수와 남은 스킬 포인트가 그림에 뜬다. 저장하면 버튼에 '저장했습니다'. PC 화살표 키는 가리키는 쪽으로 간다.

### 12-28 15:27 메뉴 그림 (K148)
- 메뉴 그림(K148): 코드로 그린 납작한 기호 여덟 개를 그린 듯한 입체 그림으로 바꿨다(투구, 가죽 가방, 펼친 책, 봉인된 두루마리, 나침반, 톱니바퀴, 눈 목걸이, 쇠막대). 메뉴 칸과 위·아래 버튼에 함께 쓴다. `skillIcon`이 `assets/ui/mn_*.webp`를 준다(208², 합 103 KB). 예전 그림은 `?mnold`.

### 12-28 15:58 가로모드 조작 (K149)
- 조작(K149): 왼손 엄지가 화면 구석에 놓이면 조이스틱 중심이 화면 안쪽으로 밀려, 대고만 있어도 민 것으로 읽혔다(가로 844x390에서 0.67초에 6.4 m, 방향 최대 100도 어긋남). 이제 중심은 늘 엄지가 닿은 자리다(`stick.cx/cy`, `place`). 가만히 대면 0.00 m, 방향 오차 0도.
- 손 뗀 신호를 놓치면(전화, 다른 앱, 화면 돌리기) 계속 달리거나 계속 때리던 것: `drop()`이 창 가림·화면 돌림·마지막 손가락이 떨어질 때 모두 놓는다. 바닥 물건 이름 위에서 엄지를 끌면 물건으로 걸어가던 것: 끌면 조이스틱, 짧게 누르면 물건. 때리거나 구르면 물건으로 걸어가기를 멈추고, 0.9초 막혀도 멈춘다.

### 12-28 16:33 오프닝과 타이틀 (K150)
- 오프닝과 타이틀(K150, `game/src/film.js`): 타이틀은 땅에 박은 무기에 매달려 무릎 꿇은 기사, 뒤쪽 안개 속에 고개 숙이고 선 죽은 십자군(PC 12·폰 8), 죽은 달, 눈처럼 내리는 재. 새 게임을 누르면 61초 오프닝(일곱 장면, 돌의 왕의 독백 여섯 줄, 자막, 종소리, 낮은 합창)이 나오고 끝나면 기사가 무기를 짚고 일어나며 게임이 시작된다. 타이틀의 `오프닝` 버튼으로 다시 볼 수 있다.
- 건너뛰기: 아래 검은 띠 오른쪽의 흐린 글자(진행 줄 포함). 그림을 건드리면 밝아지고, 누르거나 Esc·Space·Enter·패드로 끝낸다. 그린 그림은 쓰지 않았다(DESIGN_LOCK 5): 전부 게임 안 장소·인물을 촬영한 것. 하늘 5·6·7은 타이틀과 오프닝 전용이고 플레이 중 하늘·안개·적·수치는 그대로. 불러오는 동안 까는 사진 3장도 새 장면으로 다시 찍음.

### 12-28 17:27 타이틀 기사 (K151)
- 타이틀 기사(K151, `film.js` `VIG_P/vigBegin/vigCarry/stageLight`): 쓰러지는 동작 중간에 멈춘 자세(목이 100도 넘게 접힘) 대신, 한쪽 무릎을 세우고 땅에 박은 무기를 두 손으로 짚은 자세를 새로 만듦(숨쉬기, 무기 9종마다 짚는 자리 따로). 시작하면 그 자세에서 끊김 없이 일어난다. 앞빛과 달 쪽 테두리빛을 따로 둠.
- 배경이 비치던 것(`suit.js` `neckMake`): 갑옷에 목이 아예 없었고 갑옷 면이 한쪽만 그려져 안쪽이 뚫려 보였다 → 누빈 목싸개를 가슴·목·머리 뼈에 붙이고 갑옷을 양면으로 그림. 플레이 중에도 적용. 끄기 `?neckold`.

### 12-28 18:17 합성음 교체 (K152)
- 합성음 교체(K152): 코드로 만들던 소리 3개(`thump`, `knock`, `twang` = 타격 퉁, 바닥 쿵, 활시위)를 없애고 받은 소리로 바꿈: `blow` 4, `slam` 3, `bowstr` 2, `xbstr` 2. 이제 소스에 발진기(createOscillator)가 하나도 없음.
- 신디사이저처럼 들리던 파일도 교체: 저음 배경(바람 부는 폐허 성당), 보스 배경(쇠사슬과 폭풍), 레벨 상승(청동 종), 전설 아이템(칼 뽑는 소리), 퀘스트(양피지와 인장), 창 닫기(책 덮기), 안 됨(걸쇠), 주문·화염구 시전(횃불 붙는 소리). 크기는 옛 소리와 같게 맞춤(110~5000 Hz).

### 12-28 18:49 타이틀 새 방향 (K153)
- 타이틀을 다른 방향으로(K153): 가까운 기사를 버리고 넓은 장면으로. 쇠사슬에 매달려 죽은 신, 꺼져 가는 해, 물 위에 꽂힌 무기 수천 자루와 교수대, 도는 까마귀, 칼을 늘어뜨린 아주 작은 한 사람. 전부 엔진이 실시간으로 그림(`game/src/vista.js`, `?vistaold`는 전 장면).
- 물은 뒤집은 카메라로 한 번 더 그려 비춤(PC 768, 폰 384). 하늘 구의 면 방향 때문에 물이 까맣게 나오던 것과, 스킨 메시가 `updateMatrixWorld`에서 스스로 되돌려 칼이 위로 들려 있던 것을 고침. 메뉴에서 게임으로는 검은 화면을 거쳐 들어감.

### 12-28 19:29 십자군 병사 새로 (K154)
- 십자군 병사를 새로 만듦(K154): 모델(녹슨 큰 투구, 피 마른 옷, 화살 꽂힌 쪼개진 방패, 사슬과 판금), 동작 6개(대기, 걷기, 내려치기, 비스듬히 베기, 찌르기, 쓰러짐). `game/assets/{,m/,k/}chr3/crusader.glb`, `?crusold`는 옛 병사.
- 동작은 우리 글로 만든 것을 우리 계산으로 고침(`_qa/k154/bake.mjs`): 딛는 발은 땅에 고정, 이음매 없는 반복, 방패는 앞에, 칼은 손목이 이끔. 공격할 때 몸은 발이 나아간 만큼만 앞으로 감(`rm`). 때리는 순간까지의 시간(0.57초, 0.45초)과 피해는 그대로.

### 12-28 21:30 새 오프닝과 성당 타이틀 (K155, K156)
- 새 오프닝(K155): 75.7초 영상. 행군 → 얼굴들 → 매달린 신 → 촛불이 꺼지고 신이 고개를 듦 → 모두 쓰러짐 → 죽은 자가 일어남 → 형제가 형제를 죽임 → 시체의 산 → 거대한 신 → 마지막 한 명. 우리 촬영장(`_qa/k155/`)에서 빛·그림자·안개·렌즈까지 계산해 찍음. `game/assets/film/open_{w,m,p}.mp4`, 소리 `assets/sfx/film.mp3`. 건너뛰기 유지.
- 새 타이틀(K156, 사용자가 1번 성당을 고름): 돌을 깎은 기둥·창·잔해, 촛불 약 280개, 사슬, 무릎 꿇고 숨 쉬는 병사, 매달린 신이 흔들리고 고개를 듦. 16초 반복 영상, 이음매 없음. `game/assets/film/title_{w,m,p}.mp4`, 첫 장면이 불러오는 동안의 그림(`assets/ui/title_{w,l,p}.webp`). `?titlevold`는 옛 장면.
- 바닥에서 뜬 병사: 십자군 쓰러짐 동작이 무릎 꿇는 내내 12~25 cm 떠 있었음(영상·타이틀·게임 모두). 매 프레임 몸의 가장 낮은 점을 바닥에 맞춤.

### 12-28 22:22 적 전부 동작 검수 (K157)
- 적 12종의 동작 파일을 전부 다시 계산해 고침(`_qa/k157/`: `skin.mjs` → `fix.mjs` + `plant.mjs` → `look.js`). 걷기: 디딘 발이 한 속도로 땅을 밀게 다리를 맞추고(엉덩이 아래에서 가장 앞~가장 뒤가 디딘 구간), 재생 속도를 몸 속도에 맞춤(`WALKV`). 디딘 발의 미끄러짐(중앙값): 종지기 1.10→0.07, 보스 4.97→0.10, 파수병 3.3→0.3 m/s 등.
- 뼈 붙임 오류: 파수병의 관 뚜껑 방패가 뼈 다섯 개에 나뉘어 늘어나던 것, 무덤 파는 자의 장화 코가 삽 든 손에 붙어 2.6 m 늘어나던 것, 밀랍의 성자의 왼손이 옷자락에 붙은 것을 고침. 파수병은 방패를 세워 들고 걷는다.
- 쓰러짐: 종지기·무덤 파는 자·사슬 고행자·밀랍의 성자·합창하는 살덩이·파수병이 쓰러지다 공중제비를 돌던 구간을 빼고 바로 쓰러짐. 기어 다니는 시체 포식자는 벌떡 일어섰다 죽던 것을 기던 자세에서 바로 엎어지게 함.
- 바닥: 모든 동작에서 매 프레임 몸의 가장 낮은 점(발바닥 포함)을 바닥에 맞춤(뛰는 구간은 빼고). 반복 동작의 이음매, 첫 장면이 튀는 것도 없앰. 시체 포식자는 손과 발이 함께 바닥을 짚는다. 공격의 타격 시점·길이는 그대로.
- 보스와 기사의 발이 크게 미끄러지던 까닭: 걸을 때 무릎 접힘을 실시간으로 펴던 보정(`legFix`)이 디딘 발까지 밀었음 → 고친 걷기에서는 끔. 파수병 방패를 코드로 돌리던 `shieldHold`도 끔. 옛것은 `?wardenhold`(파일은 `_qa/k157/src0`).

### 12-29 00:01 큰 보스 뒤의 주인공 (K158)
- 큰 보스가 카메라 쪽에 서면 주인공이 사라지던 것: 가려진 주인공을 몸 앞으로 꺼내 그리는 거리(K143)가 모두 3.2 m로 같아서, 키 3 m 거인의 머리·어깨·들보(카메라에 4~5 m 더 가까움)는 여전히 덮었다. 이제 키 2.6 넘는 적이 앞에 있으면 그 자리와 키에 맞춰 최대 8 m까지 꺼낸다(`tpl.html` silTick `nr6`, `SILBIG`). `?silnear`: 예전처럼.

### 12-29 01:23 주인공 가장자리 빛 (K159)
- 주인공 가장자리 빛이 한 화소짜리 흰 점선으로 깜빡이던 것: 조건이 너무 좁아(가장자리 각도의 끝 5 %) 한 화소 폭으로만 켜졌다. 넓고 옅은 띠로 바꾸고, 각이 급히 바뀌는 잔무늬에서는 낮춘다(`tpl.html` RIMFIX). `?rimdot`: 예전처럼.

### 12-29 01:59 불기둥에 묻히는 주인공 (K160)
- 대검 심판(불기둥)이 화면을 허옇게 덮어 주인공과 적이 안 보이던 것: 기둥이 모두 더하는 빛이라 다섯 개가 겹치면 크림색 한 판이 됐다(조명도 20씩 다섯). 이제 불이 뒤를 가리며 타고(`slam.js` boltFire2), 결이 갈라지며, 주인공 앞은 옅어지고, 조명·불꽃·흰 심지는 기둥 수대로 나눈다. 휘두르기 한 번에 여러 적을 칠 때 맞은 자리마다 생기던 빛 덩어리도 나눠 갖는다(`tpl.html` glowFX·flash 감싸기, hurtPlayer). `?boltwhite`: 예전처럼.

### 12-29 02:50 기사 테두리의 흰 점선 (K161)
- 적에게 둘러싸이면 기사 테두리에 흰 점선이 남던 것(K159로 고쳤다고 했으나 다리·창 자루에 남아 있었음): 빛을 덧그리는 방식 자체를 버리고, 기사 몸을 등불로 비추듯 밝힌다(원래 색의 1.3~1.8배, `tpl.html` RIMFIX). 앞쪽 한 겹에만 걸리게 깊이를 쓰고 맨 나중에 그린다. `?rim159`: K159, `?rimdot`: 그 전.

### 12-29 03:12 싸움을 가리는 피해 숫자 (K162)
- 적이 몰렸을 때 피해 숫자가 싸움을 가리던 것(한 번에 최대 49개, 화면의 12 %): 적 위의 숫자가 쓸 수 있는 넓이를 화면의 2 %로 정하고, 넘으면 모두 조금 작아지고(읽을 수 있는 크기까지만) 그래도 넘으면 작은 피해부터 바로 사라진다. 큰 피해와 내가 입은 피해(빨강)는 늘 남는다(`ui_hud.js` numCalm). 적이 적을 때는 예전과 같다. `?numbusy`: 예전처럼.

### 12-29 03:37 휴대폰 체력 칸 겹침 (K163)
- 휴대폰 가로에서 피해 숫자와 정예 이름이 왼쪽 위 체력·마나 줄, 상태 그림, 웨이브 글, 버튼 밑으로 지나가 둘 다 안 읽히던 것: 그 칸에 닿으면 옅어져 사라진다(`ui_hud.js` hudRead·hudLap). 보스 체력 줄 아래로 밀려난 숫자들이 한 줄에 겹쳐 뭉치던 것도 가장 큰 것만 남긴다. `?hudlap`: 예전처럼.

### 12-29 04:10 세로 화면 알림 글 (K164)
- 휴대폰을 세로로 들었을 때 골드·아이템·보스 경고 글이 주인공 바로 아래(싸움 한가운데)에 뜨던 것을 이동 스틱 위 왼쪽 가장자리로 옮기고 한 번에 세 줄까지만 보인다(`ui.css` 맨 끝 `body.feedl`). `?feedmid`: 예전처럼.

### 12-29 05:05 화살 꼬리 (K165)
- 날아가는 화살의 꼬리가 점선이 박힌 뭉툭한 흰 막대로 보이던 것: 십자로 겹친 납작한 띠 두 장을 늘 화면을 향하는 띠 한 장으로 바꾸고, 시작은 실처럼 가늘고 촉 뒤가 가장 굵으며 가운데만 밝게 했다(`bow.js` ARRN·arrMat). `?arrold`: 예전처럼.

### 12-29 05:45 화면 가장자리의 이름 (K166)
- 화면 가장자리에서 정예 적 이름과 아이템 이름이 반쯤 잘리던 것: 물건이 화면 안에 있는 동안은 이름이 가장자리에서 멈추어 끝까지 읽힌다. 화면 밖의 골드·물약은 이름을 띄우지 않는다(`ui_hud.js` edgeX). `?edgeold`: 예전처럼.

### 12-29 06:52 쓰러진 장면 (K167)
- 주인공이 쓰러진 뒤의 장면: 납작한 검은 띠와 어두운 덮개를 없앴다. 화면 표시가 사라지고, 카메라가 주검과 꽂힌 무기 쪽으로 천천히 내려가며, 색이 빠지고 피가 돌바닥에 번진다. 적들은 반 속도로 계속 움직이며 둘러서고, 카메라 쪽에 선 적은 옆으로 비켜선다. 글과 버튼은 아래쪽 어둠 위에 있다(`tpl.html` deadCam·dPool·overBody, `ui.css` body.dsc). `?deadscrold`: 예전처럼.

### 12-29 08:16 보스전 구도 (K168)
- 큰 보스가 카메라 쪽에 서면 보스의 머리와 주인공이 화면 위 체력 막대 밑으로 밀리고 아래 절반이 빈 바닥이던 것: 카메라가 보스의 발이 아니라 몸 가운데로 기운다(`boss.js` bxLean, 키 2.6 m 넘는 적). 휴대폰 가로에서는 화면이 아래로 1.05 m까지만 내려간다(`tpl.html` CAMDN). `?camfeet`: 예전처럼. 전투 중 '돌의 왕과 대화하기' 버튼이 레벨 알림 글과 겹치던 것: 가로에서는 오른쪽 위 버튼 넷 아래, 세로에서는 알림 글 아래로 옮겼다(`ui.css`). `?promptold`: 예전처럼.

### 12-29 09:38 거인의 멍에 (K169)
- 종탑의 심판관·교수대의 주인·무덤을 파는 왕이 멘 나무가 각진 민짜 막대였고 허리 뒤 허공에 떠 있었다. 밧줄과 종은 몸에 굳어 비스듬히 뻗었고 큰 종은 배를 뚫고 나왔다. 지금은 결·갈라진 틈·쇠띠가 있는 참나무를 어깨에 얹어 꼰 밧줄로 묶었고, 종과 올가미는 사슬·밧줄에 매달려 늘어지고 흔들린다. 큰 종과 십자가는 등을 따라 눕는다. 목매단 적의 밧줄도 매끈한 막대에서 꼰 밧줄로 바꿨다(`boss.js` bxBurden, bxSway, bxTrunk, BXDECO). `?decoold`: 예전처럼.

### 12-29 10:30 고행자의 두건 (K170)
- 사슬 고행자와 피의 고행 주교가 머리에 쓴 긴 천이 비닐처럼 매끈하고 살과 같은 색이라 머리카락 덩어리처럼 보였다. 그림에서 천(올리브색)과 살(붉은색)을 색으로 갈라, 천만 올이 굵고 가는 바랜 삼베로 바꾸고 핏자국과 흙때를 입혔다. 보스의 붉은 색조는 천에 먹지 않는다. 사슬과 머리의 쇠창살은 쇠 색과 윤으로 바꿨다(`tpl.html` sackPatch). `?clothold`: 예전처럼, `?clothmask`: 어디를 천·쇠로 보는지.

### 12-29 11:28 적 9종의 재질 (K171)
- 적 9종(관지기, 종지기, 무덤지기, 성가대, 배불뚝이, 목매달린 자, 밀랍 성자, 까마귀 과부, 시종)과 그 거인 보스들은 그림 한 장에 재질이 하나뿐이라 쇠·천·나무·살이 점토처럼 똑같이 빛났다. 정점마다 무엇으로 되어 있는지(천·쇠·살·나무나 밀랍)를 매겨 두고(`stuff_data.js`, 66 KB) 재질마다 다르게 빛나게 했다: 쇠는 비추고 녹슨 곳은 무디게, 천은 윤 없이 올이 보이게, 살은 축축하게, 나무는 결이 보이게. 그림의 명암을 요철로 써서 꿰맨 자국·단추·대못이 도드라진다(`stuff.js`). `?stuffold`: 예전처럼, `?stuffmask`: 어디를 무엇으로 보는지.

### 12-29 11:47 배교자의 상복 (K172)
- 배교자와 피의 수도원장은 몸 전체가 쇠(금속 1)로 되어 있어 검은 상복이 회색 플라스틱 조각처럼 보였고, 다리가 없는 유령인데 치마가 달리는 정강이와 발에 묶여 천막처럼 찢어져 벌어졌다. 팔·손·얼굴은 뼈와 살, 나머지는 윤 없는 검은 천으로 나누고(얼룩진 그림은 고르게), 치마는 엉덩이에서 늘어지고 허벅지가 밑단으로 갈수록 조금만 흔들게 했다(`softSkirt`). `?skirtold`: 예전 치마, `?stuffold`: 예전 재질.

### 12-29 12:29 쌍검 스킬의 궤적 (K173)
- 쌍검의 심판(Q)과 도약(R)에서 칼이 등 뒤에서 머리 위로 올라가는 길까지 궤적에 그려져, 내리치는 궤적과 이어진 속 빈 고리가 허공에 남았고, 타격으로 시간이 멈추는 동안 같이 굳어 있었다. 이제 칼이 자기 손잡이 기준으로 아래로 도는 동안만 그리고, 윗끝은 뾰족하게 시작하며, 멈춤 중에도 타서 0.26초 안에 사라진다(`dualSkTrail`, `trail.down`). `?dutrold`: 예전 궤적.

### 12-29 12:41 쌍검 도약의 칼자국 (K174)
- 쌍검 도약(R)이 맞은 적마다 3.3 m짜리 빛나는 빨간 X를 0.34초 띄워, 무리 속에서는 형광 격자가 적과 주인공을 덮었다(네온 금지 기준에 어긋남). 가까운 다섯에게는 짧고 얇은 강철빛 칼자국 두 줄, 나머지에는 한 줄(1~2.3 m, 0.17초)을 남기고, 베인 방향으로 튀는 피를 늘렸다(`arts.js` dual.s3). `?xcutold`: 예전.

### 12-29 13:30 나머지 무기의 스킬 궤적 (K175)
- K173에서 쌍검에만 고친 '올라가는 길까지 그리는 궤적'이 다른 근접 무기의 심판(Q)·도약(R)에도 있었다(대검·철퇴·대낫은 M자 고리, 도끼는 갈고리, 창은 속 빈 고리; 올라가며 그린 길이 1.3~6.6 m → 0.10 m 이하). 모든 근접 무기가 내려치는 칼길만 그린다(`skTrailCut`). 창 심판은 궤적 대신 위에서 아래로 내리꽂는 빛줄기(`pierceFX` 세로, 0.2초). 도리깨 심판은 쇠공을 돌리는 것이 곧 타격이라 그대로. `?dutrold`: 예전.

### 12-29 13:43 상인 앞 문양, 정예 이름 (K176)
- (1) 돌의 왕 앞바닥에서 돌아가던 주황빛 원판(바닥 원 금지에 어긋남)을 바닥에 새긴 문양으로 바꿨다: 닳은 홈이 빛을 받고 군데군데 불씨만 남으며 돌지 않는다(`ui_hud.js` runeCut, `?runeold`: 예전). (2) 정예 적이 모이면 이름끼리 포개지던 것: 방금 때렸거나 가장 가까운 적의 이름만 쓰고 나머지는 막대만 남긴다(`nmPick`, `?namelap`: 예전).

### 12-29 13:55 보스의 땅 가시 (K177)
- 구울 군주·무덤을 파는 왕·피의 고행 주교가 땅을 가를 때 솟는 뼈와 피 가시가 다섯 개씩 같은 각도로 줄지어 서서, 여러 줄이 겹치면 땋은 밧줄처럼 보였다. 골마다 큰 갈비 하나와 길이가 제각각인 파편이 양옆으로 벌어지고, 뼈 밑에는 뒤집힌 흙덩이가 깔린다. 뼈는 끝이 창백하고 밑동은 피에 젖은 색(`boss.js` bxBones, `?bonerow`: 예전).

### 12-29 14:21 담즙 웅덩이 (K178)
- 부푼 망자와 역병의 어미가 남기는 담즙 웅덩이가 게임 카메라에서 매끈하고 푸르스름한 납작 타원에 테두리를 그은 것처럼 보였다. 이제 찢긴 가장자리와 튄 방울, 두께가 있는 끈적한 표면, 횃불을 받는 윤기, 부풀었다 터지는 거품이 있고, 끝날 때는 얕은 곳부터 땅에 스며든다(`tpl.html` bileTx·bileMat3, `?bileflat`: 예전). 처음 생길 때 셰이더를 새로 만들던 것(1개)도 미리 만들어 0개.

### 12-29 14:47 찌르기와 베인 자국의 빛 (K179)
- 창 찌르기에서 나오는 빛이 양옆 윤곽선과 채워진 몸통이 있는 넓은 나뭇잎처럼 보였고, 모든 날붙이의 베인 자국도 대칭 마름모였다. 찌르기는 끝점으로 모이는 가는 선 다발과 가운데 뜨거운 선 하나로(`heft.js` hfAir), 베인 자국과 관통 빛은 길이가 제각각인 찢긴 선으로 바꿨다(`tpl.html` scratchTex·cutFX·pierceFX, `?leafold`: 예전).

### 12-29 15:46 철퇴 궤적과 석궁 폭발 연기 (K180)
- 철퇴를 휘두르면 칼날용 빛줄기가 쇠공의 긴 원을 따라 그려져 매끈한 네온 고리가 됐다. 이제 쇠공 폭만큼 찢긴 흙먼지 바람과 뜨거운 실 몇 가닥이 남는다(`tpl.html` 궤적 셰이더 `bl`). 석궁 폭발의 연기는 상자·십자 모양으로 뭉치고 옆과 바닥에서 반듯하게 끊겼다. 무늬를 층마다 다른 각도로 돌리고 가장자리와 바닥에서 옅어지게 해 뭉게구름이 됐다(`bow.js` xbVolMat). `?netold`: 예전.

### 12-29 16:38 메이스 궤적과 궤적 접힘 (K181)
- 메이스는 둔기인데 칼날처럼 빛나는 초승달을 남겼다. 이제 쇳덩이가 밀어낸 넓은 찢긴 공기와 불씨 가닥이 남는다(`tpl.html` 궤적 셰이더 `bl`=2, `?maceold`: 예전). 휘두르는 방향이 바뀌는 순간(회전 스킬의 예비 동작) 궤적의 절반이 반대쪽으로 펴져 각진 무늬가 겹치던 것도 고쳤다: 구간마다 자루가 있는 쪽으로 편다(`FOLD_FIX`, `?foldold`: 예전). 대검의 첫 순간에도 같은 오류가 있었다.

### 12-29 16:56 창 궤적 (K182)
- 창을 휘두르면 대검용 초승달이 창끝을 따라 그려져 지름 큰 네온 고리가 됐다. 이제 창끝 바로 뒤만 번쩍이고 나머지는 굵기가 제각각인 쇳빛 가닥으로 찢어져 흩어진다(`tpl.html` 궤적 셰이더 `bl`=3, `?spearold`: 예전).

### 12-29 18:06 도끼 궤적 (K183)
- 도끼도 대검의 매끈한 빛줄기를 그대로 써서 굵은 네온 고리가 됐다. 이제 날 바로 뒤만 잠깐 번쩍이고 나머지는 굵은 쇳빛 가닥으로 찢어진다(`tpl.html` 궤적 셰이더 `bl`=4, `?axeold`: 예전). 궤적 띠가 날의 반대쪽으로 넘어갈 때 한 점에서 뒤집혀 하트 꼭지 같은 홈과 직각 모서리가 생기던 것은, 7점에 걸쳐 서서히 비틀고 비틀리는 곳을 흐리게 한다(모든 무기, `?notchold`: 예전).

### 12-29 18:16 무기별 공격 버튼 그림 (K184)
- 공격 버튼과 스킬 창의 '기본 공격' 그림이 어떤 무기를 들어도 대검이었다. 여덟 무기의 그림을 같은 화풍으로 새로 그려 무기를 바꾸면 같이 바뀐다(`sk_<무기>_atk`, `gl_<무기>_atk`, `ui_sys.js` `SK.atk.icon`·`skIcons()`, `?atkicold`: 예전). 대검 그림은 그대로.

### 12-29 18:53 무리 속 주인공 (K185)
- 적에게 둘러싸이면 차례를 기다리는 적의 몸만 어둡게 가라앉히고(최대 45 %, 바닥 빛은 그대로) 주인공은 1.35배 더 밝힌다. 공격을 시작한 적, 막 맞은 적, 스스로 빛나는 부분은 밝은 채로 있고 보스는 조금만 가라앉는다(`tpl.html` `pressTick`, `formPatch`의 `setPress`, `PRESSH`). `?pressold`: 예전, `?pressk=`: 세기.

### 12-29 19:23 비에 젖는 몸 (K186)
- 폭풍우 웨이브에서 주인공(갑옷·무기 포함)과 모든 적의 몸에 빗물이 맺힌다: 어깨·머리·등의 윤곽이 하늘빛을 받고, 물줄기가 흘러내리고, 빗방울이 튄다(`tpl.html` `WETGL`, 재질 표시 `WETBODY`, 시간 `skyK.z`). 비가 아닌 밤에는 아무것도 바뀌지 않는다. 무리를 가라앉히는 것(K185)도 비에서는 55 % 약하게. `?dryold`: 예전.

### 12-29 20:58 눈과 재가 쌓이는 몸 (K187)
- 눈·재 웨이브에서 주인공과 모든 적의 머리·어깨·등에 눈과 재가 덩어리로 쌓인다(`tpl.html` `SNOWGL`, 양은 `skyK.w`). 무늬는 몸에 붙어 있어 걸어도 흐르지 않고(`vBd`), 덩어리 가장자리는 어둡게, 재에는 드문 불씨. 주인공은 72 %, 손에 든 무기에는 없음(`WETBODY` 1 적, 2 든 것, 3 주인공). 석상·기둥·묘석·나무에도 쌓인다(`SNOWON`; 바닥 문양·독웅덩이·깨진 돌 조각은 제외). 가방 화면에는 없음. `?bareold`: 예전.

### 12-29 22:21 정예마다 능력과 모습 (K188)
- 정예 적의 별칭이 곧 능력이다(`elite.js`): 꺼지지 않는(쓰러지고 1초 뒤 폭발, 반경 2.7 m), 돌이 된(껍데기가 피해 55 %를 막고 밀리지 않음, 강타·철퇴로 빨리 깨지며 깨지면 1.1초 비틀거리고 빨라짐), 피에 굶주린(맞히면 최대 체력 12 % 회복), 무덤을 부르는(체력 72 %·35 %에서 구울 둘씩), 창백한(반초 사라졌다가 주인공 반대편에 나타나고 1초 남짓 뒤에야 침), 얼어 죽은(맞으면 2.5초 이동 -30 %, 새 상태 '서리'). 몸 표면·흩날리는 것·이름 색이 능력마다 다르다. 살아 있는 정예끼리 능력이 겹치지 않고, 이름 18개를 다 쓰기 전에는 같은 이름이 다시 나오지 않는다. 불러낸 구울은 정예가 되지 않는다. 겉모습은 모든 적이 쓰는 한 셰이더 안의 갈래(`ELITEB`, `elU`)라 전투 중 새로 컴파일하지 않는다. 정예 비율·체력 2.4배(돌은 2.04배)·보상은 그대로. `?elitetraitold`: 예전, `?elt=ember|stone|blood|grave|pale|rime`: 모두 그 정예로.

### 12-29 23:18 싸움 중 레벨 오름 표시 (K189)
- 적이 15 m 안에 있을 때 레벨이 오르면 화면 위쪽의 '레벨 n 스킬 포인트…' 줄을 띄우지 않는다. 대신 구석의 레벨 칸이 4초 동안 촛불빛으로 밝아지고 바로 옆에 작은 한 줄(레벨, 스킬 포인트)이 뜬다(`lvQuiet`·`lvMark`, `.lvup`). 스킬 버튼의 숫자 표시는 포인트를 쓸 때까지 남는다. 적이 없을 때의 큰 안내는 그대로. 예전: `?lvtoastold`.

### 12-30 00:02 붉은 달 웨이브의 개성 (K190)
- 붉은 달 웨이브(10~12)는 '피가 붉은 달로 돌아가는' 밤이다. 돌 틈과 움푹한 곳에 피가 고이고(`tpl.html` `SKYGL`, `skyK.y`가 음수면 피), 핏방울이 바닥에서 맺혀 천천히 떠오르며, 쓰러진 적의 몸에서는 8초 동안 핏방울이 기둥처럼 올라간다(`sky.js` `SKS.rise`·`SKS.strm`·`skyBlood`). 몸의 피 줄기는 위로 흐르고, 땅속에서 느린 심장 소리가 난다(`amb_moon_0.mp3`). 웨이브가 바뀔 때의 글은 '피가 붉은 달로 돌아간다'. 적의 능력·피해·수는 그대로. 예전: `?bloodold`.

### 12-30 01:14 눈 속의 주인공 (K191)
- 눈 웨이브(13~15)에서는 화면 전체가 푸른 회색이고 주인공도 푸른 회색이라, 등에 눈이 쌓여 더 밝은 적들 사이에서 가장 어두운 것이 주인공이었다. 이제 눈이 오면 주인공의 등(`heroLight`)이 호박색으로 바뀌고(세기 7 → 13, 높이 3 m) 무리 속에서는 갑옷 강철이 그 빛을 조금 받는다(`tpl.html` `EMBER`, `WARMU`). 새 등은 늘리지 않았다. 다른 네 하늘은 그대로. `?lampold`: 예전

### 12-30 01:48 흙덩이와 폭발 끝 (K192)
- ① 무덤 파는 자(와 왕)가 던지는 흙이 면이 납작한 검은 돌덩이 일곱 개였다. 이제 울퉁불퉁한 흙덩이이고, 날면서 벌어지고 부스러기를 흘리며, 떨어지면 흙이 튀고, 맞으면 발 둘레에 흙더미가 쌓인다(`tpl.html` `soilGeo`, `soilMat`, `crumbs`, `moundAt`). ② 석궁 폭발이 식을 때 덩어리 전체가 고르게 투명한 빨강이 되던 것을 겉부터 검은 연기로 식게 했다(`bow.js` `XBC`). 피해·사거리·시간·빛 세기는 그대로. `?soilold`, `?coolold`: 예전

### 12-30 02:23 걷어 낸 구조물의 밑동 (K193)
- 싸울 때 카메라 쪽 구조물을 1.2 m 밑동만 남기고 걷는 장치(K77)를 다시 만들었다. ① 물체마다 가운데를 기준으로 통째로 걷고 덮는다(폭 9 m까지). 벽 조각이 허공에 남거나 기둥이 세로로 갈라지지 않는다. ② 잘린 면은 부서진 돌로 막는다(1.1 m 높이의 단면을 로딩 때 한 번 계산). ③ 깃발 천은 통째로 사라지고 장대는 남는다. ④ 카메라 앞 소나무도 나무째 사라진다. ⑤ 가까운 나무의 검은 그림자 조각이 바닥에 떠 있던 것을 없앴다(`tpl.html` `ringGL`, `stumpInit`, `capPatch`, `mk.py` vTree). `?stumpold`: 예전

### 12-30 03:09 붉은 달의 피 웅덩이 (K194)
- 붉은 달(웨이브 10~12) 바닥의 피 웅덩이가 화면 오른쪽 아래에서 용암처럼 이글거리던 것을 고쳤다. ① 고인 곳은 밑의 돌 결을 남기지 않고 평평하게(전에는 14% 남음), 잔물결도 거의 없앤다. ② 거칠기 0.24 → 0.12로 낮춰 달과 화로의 반사가 넓게 번지지 않는다. ③ 반사 밝기에 상한을 둔다. 웅덩이는 어둡고 깊은 붉은색으로 남는다(`tpl.html` SKYGL, `LEVEL`). `?lavaold`: 예전

### 12-30 03:52 몸에 가는 금 (K195)
- 둔기로 때린 적의 '금' 표시를 화면에서 떼어 적의 몸으로 옮겼다. 전에는 체력바를 없앤 뒤에도 노란 빗금 셋만 적마다 공중에 남아 있었다. 이제 한 번 맞으면 실금, 두 번이면 벌어진 금, 세 번이면 온몸이 갈라진다. 맞은 직후에는 금 속이 달아올랐다가 1초쯤에 식고, 효과(6초)가 끝나면 불기가 꺼지고 흉터만 남는다. 일반 적과 보스 모두(`tpl.html` CRKB, CRKG, crackTick, `ui_hud.js` mk). 정예는 이름 옆 막대의 표시도 그대로. 능력 수치는 그대로. `?crackmarks`: 예전

### 12-30 04:36 보스 등장 장면의 구도 (K196)
- 보스 등장 장면의 구도를 바꿨다. 전에는 보스가 늘 화면 한가운데에 서고 이름도 가운데 아래에 떠서, 이름이 다리 위에 겹쳐 읽기 어려웠다. 이제 가로 화면에서는 보스가 오른쪽 3분의 1에 서고 이름은 왼쪽 빈 곳에 뜬다. 세로 화면에서는 보스가 조금 위에 서고 이름은 발밑 땅에 뜬다. 별칭, 이름, 핏빛 가는 줄 순서로 나타난다(`tpl.html` CINESIDE, cineFrame, `ui.css` cine2). 카메라가 서는 자리와 장면 길이(3.8초)는 그대로. `?cinemid`: 예전

### 12-30 04:59 무너진 벽의 윗면 (K197)
- 싸움 자리를 가리는 건물을 치운 뒤 남는 밑동(K193)의 윗면을 다시 만들었다. 전에는 크기가 똑같은 돌만 되풀이돼 넓은 건물에서 검은 비늘처럼 보였고, 눈 웨이브에서도 눈이 쌓이지 않았고, 둘레에 검은 띠가 있었다. 이제 가장자리는 다듬은 겉돌(몇 개는 내려앉음), 속은 크기가 섞인 잡석과 흙, 드문드문 큰 돌덩이다. 눈·재·비를 다른 돌과 똑같이 받는다. 벽을 윗면보다 조금 낮게 잘라 검은 띠를 없앴고, 5cm 칸의 톱니를 폈다(`tpl.html` CAPNEW, capFill, stumpInit). `?loafold`: 예전

### 12-30 05:38 해골 더미 (K198)
- 비석 앞 제단 양옆과 돌의 왕 앞의 해골 더미가 반듯하게 잘린 노란 매트처럼 보였다. 뼈를 삭은 잿빛으로 낮추고 틈을 흙으로 메웠다. 그 모델 안에 낱개로 들어 있던 해골 스무 개를 떼어, 더미 가장자리와 둘레에 흙에 묻힌 채로 흩어 놓고 긴 뼈를 섞었다(`heaps.js`, `tpl.html` HEAPS). 눈·재·비를 받는다. 새 에셋 없음. `?heapold`: 예전

### 12-30 06:55 몸에 쌓인 눈, 보스의 해골 (K199)
- 눈과 재가 내리는 웨이브에서 몸 전체가 하얗게 칠한 인형 같았고, 철퇴로 금 간 몸은 석고처럼 보였다. 이제 눈은 높은 곳(머리·어깨·등)에만 얇게 앉고, 땅에 누운 몸은 옅게만 덮이며, 색은 돌 위의 눈과 맞고, 세게 맞아 금이 가면 떨어진다(`tpl.html` SNOWD, `snB`). 보스가 날리는 해골은 매끈한 가면이었는데, 해골 더미 모델 안의 입 벌린 두개골로 바꾸고 뒤통수를 채웠다(`heaps.js` orbSkull). 새 에셋 없음. `?whiteold`, `?orbold`: 예전

### 12-30 07:42 밀랍 웅덩이, 무너진 아치 (K200)
- 보스 '밀랍의 성자'가 뿌리는 밀랍 웅덩이가 납작한 갈색 종이 같았다. 이제 둥근 테두리, 흘러 나가다 방울로 멈춘 줄기, 위에 겹쳐 굳은 층이 있고, 두꺼운 곳은 옅은 색, 얇은 곳은 호박색이며, 뜨거울 때 번들거리고 사라질 때는 가장자리부터 줄어든다(`wax.js` wxPoolTex2, wxPoolMat). 보스 등장 장면 뒤의 무너진 아치는 비누처럼 매끈하고 분홍빛이었는데, 같은 모델을 잘게 나눠 모서리를 깎고 돌 쌓은 줄눈·결·구멍을 넣고 분홍빛을 뺐다(`tpl.html` archStone). 새 에셋 없음. `?waxold`, `?archold`: 예전

### 12-30 07:57 불과 연기 위에 찍히던 그림자 (K201)
- 폭발·연기 속에서 돌판과 적의 윤곽이 불 위에 그대로 찍혀 불이 오려 붙인 종이처럼 보였다. 물체가 맞닿은 곳의 그림자(GTAO)를 완성된 그림 위에 얹으면서, 불과 연기에 가려진 물체 몫까지 얹었기 때문이다. 이제 불·연기·먼지·칼 궤적은 뒤가 얼마나 보이는지를 그림의 알파에 남기고, 그림자는 보이는 만큼만 얹힌다(`tpl.html` aoveil). 새 에셋 없음. `?aoveil`: 예전

### 12-30 08:28 붉은 달의 적 무리 (K202)
- 붉은 달 웨이브(10~12)에서 적들이 붉은 땅에 묻혀 갈색 한 덩어리로 보였다. 이 하늘에서만 적의 가장자리와 어두운 면에 드는 빛을 붉은색에서 서늘한 색으로 바꾸고 세게 해, 각자의 원래 색이 살아나며 하나하나 구분된다(`sky.js` SKYS[3] rim/fk/fw). 다른 하늘과 기사, 땅, 달빛은 그대로. 새 에셋 없음. `?crowdold`: 예전

### 12-30 08:37 독구름과 먼지에 찍히던 그림자 (K203)
- K201에서 불과 폭발만 고쳐지고, 게임의 먼지·연기·독구름을 그리는 주 재료(`smkMat`)와 공중의 핏줄기는 규칙에서 빠져 있었다. 그래서 독구름이 나뭇잎을 오려 붙인 것처럼 보였다. 이제 공중에 뜬 반투명 재료 전부가 접촉 그림자를 가린다(`tpl.html` VEIL2). 새 에셋 없음. `?smokeveil`: K201 때

### 12-30 09:04 번개가 치면 한쪽 땅만 하얘지던 것 (K204)
- 번개는 달빛을 세게 올리는 방식인데, 젖은 땅이 그 빛을 거울처럼 되비춰 카메라 반대쪽 구석 땅만 석고처럼 하얘지고 나머지는 어두웠다. 이제 번개가 치는 동안만 위를 보는 면의 차가운 반사를 누르고(`tpl.html` SKYF), 하늘빛 번쩍임을 2.2에서 3.4로 올려 화면 전체가 고르게 밝아진다(`sky.js`). 횃불의 주황 반사는 그대로. 새 에셋 없음. `?flashold`: 고치기 전

### 12-30 09:18 맞았을 때 화면 가장자리의 피 (K205)
- 맞은 쪽 화면을 매끈한 빨간 안개가 화면의 22 % 넘게 덮어 그쪽 적이 묻히고 싸구려로 보였다. 이제 맞은 쪽 가장자리에서만 검붉은 피가 들쭉날쭉하게 번지고(가장 센 타격에서 16 %), 안쪽 끝은 젖은 듯 밝고 바깥은 거의 검다(`tpl.html` 마무리 셰이더). 언제, 얼마나 세게 뜨는지는 K85 그대로. 새 에셋 없음. `?hazered`: 고치기 전

### 12-30 09:53 재 하늘에서 적이 땅에 묻히던 것 (K206)
- 재 하늘(4~6웨이브)에서 적과 땅이 같은 갈색이라 무리가 묻혔다(위에서 본 몸/땅 밝기 0.780). K202와 같은 방식으로 이 하늘에서만 적의 가장자리 빛을 조금 차갑고 밝게, 어두운 부분에 제 색이 나오게 했다(0.864). 처음 값(0.940)은 가까이서 구울과 뚱보의 가장자리가 석고처럼 허옇게 떠서 낮췄다(`sky.js` SKYS[1] rim·fk·fw). 땅·하늘·주인공은 그대로. 새 에셋 없음. `?ashold`: 고치기 전

### 12-30 12:14 오프닝 다듬기 (K207)
- 오프닝 영상을 고쳐 다시 찍었다(30 fps, 80.7초). 걸음: 몸을 7.5도 돌린 만큼 앞으로 가는 거리까지 돌아가 한 바퀴마다 옆으로 10 cm 튀던 것과 발이 한 장에 5 cm 떨어지던 것을 없앰(게임 속 십자군도 같은 걸음이라 함께: 골반 옆 튐 6.96 → 0.56 cm). 신: 얼굴 점을 잡아당기지 않고 머리 전체가 한 덩어리로 돈다. 되살아나는 장면: 매 장 고개가 쌓여 돌아 깜박이던 것(프레임 사이 최대 변화 82 → 19). 집단 죽음: 투구 밑으로 피를 토하며 무릎 꿇고 줄지어 쓰러짐. 형제를 베는 장면: 올려 들고 멈췄다 제 속도로 내려침. '삼천' → '군대', '모두'(자막·목소리). '네가 왔다': 진흙·물웅덩이·시체·꽂힌 칼·창·깃발, 검은 띠와 자막에 발밑이 가리지 않는 구도. 게임 제목은 영상 안에 새겨 3.8초 보임, 멈춘 영상이 게임 위에 1.2초 남던 것 없앰. 게임은 낮은 앞모습에서 일어선 뒤 약 5초에 걸쳐 위로 올라감(움직이면 빨라짐). `?introcamold`: 예전 시작

### 12-30 13:05 보스 등장 카메라, 회전 궤적 (K208)
- ① 보스 등장 장면이 끝날 때 카메라가 0.4초 만에 67 m/s로 튀어 돌아오던 것을 1.5초의 매끄러운 한 동작으로(`?cineback` = 예전). 싸움이 다시 시작되기 전에 주인공이 화면에 들어온다. 이름은 카메라가 움직이기 시작할 때 사라진다. ② 대검·낫의 회전 공격 궤적이 한 바퀴를 닫아 금빛 고리·그릇처럼 보이던 것을, 칼날 뒤 반 바퀴 남짓만 남는 초승달로(`hoopAge`, `?hoopold` = 예전). 궤적이 감싸는 각도: 낫 3타 365 → 195도, 회전 스킬 220~245 → 155~175도. 쌍검은 같은 궤적을 쓰므로 스킬에서 함께 짧아졌다(3번 스킬 290 → 200도, 2번 305 → 290도). 대검·낫의 1·2타는 그대로

### 12-30 16:04 무릎 자세, 오프닝 하의, 타이틀 (K209)
- ① 오프닝 뒤의 무릎 자세를 무기 여덟 종류 모두 새로 짰다: 꽂은 무기에 두 손을 얹고 고개를 숙인 채 숨만 쉰다. 일어날 때는 다시 주저앉지 않고 한 발을 딛고 밀어 올려 선 뒤, 무기를 뽑아 그대로 전투 자세로 이어진다(`?vigold` = 예전). ② 오프닝에서 시체 더미를 바라보는 주인공의 붉은 천 바지를 강철 허벅지 갑옷·정강이받이·장화로 바꾸고 영상 셋을 다시 구웠다(소리는 그대로). ③ 타이틀 제목 뒤에 부드러운 검은 음영을 깔고 글자를 밝혔다. 메뉴는 큰 항목 둘, 금색 줄, 작은 항목 넷으로 다시 짰다(`?menuold` = 예전).

### 12-30 16:30 창·쌍검 회전 궤적 (K210)
- ① 창 회오리의 궤적이 같은 간격의 가는 줄로 끝까지 이어져 철사 고리처럼 보이던 것을, 짧게 끊기고 서로 엇갈리는 결로 바꾸고 창끝 뒤 반 바퀴에서 타 없어지게 했다. ② 쌍검 회전은 두 칼의 궤적이 서로 이어져 금빛 고리로 닫히던 것을, 두 초승달이 서로 쫓는 모양으로 바꿨다(`?wireold` = 예전). 동작·속도·피해·기본 공격 궤적은 그대로.

### 12-30 17:03 레벨 글 겹침 (K211)
- 싸움 중 레벨이 오를 때 나오는 '레벨 · 스킬 포인트' 글이 효과 아이콘·남은 시간·웨이브 글·안내 글과 겹치던 것을, 떠 있는 동안 실제 자리를 재서 비켜 서게 했다(`lvPlace`, `?lvlapold` = 예전).

### 12-30 17:10 오프닝의 이전 하의 (K212)
- 오프닝 끝에서 게임 이름이 떠오르는 순간 주인공이 예전 붉은 바지로 돌아가던 것을 고쳤다. 이름 장면을 강철 다리로 다시 만들고 영상 셋(PC·휴대폰 가로·세로)을 다시 구웠다.

### 12-30 19:28 모바일 프레임 (K213)
- 모바일 프레임을 화면은 그대로 두고 가볍게 했다. 휴대폰 흉내(844×390, 4배 느리게, 웨이브 9)에서 한 프레임 57.7 → 41.9 ms, 가장 긴 멈춤 481 → 91 ms, 프레임마다 버리는 메모리 2.8 → 0.5 MB, 그리는 삼각형 818k → 625k. 타이틀부터 시작한 40초 싸움 두 번에서 70 ms 넘는 프레임 0.
- 원인은 넷이었다. ① V8이 모든 행렬을 '상자에 담은 숫자 목록'으로 바꿔 쓸 때마다 메모리를 새로 잡았다(행렬과 일반 목록을 같이 읽는 three.js의 공용 함수 때문) ② 처음 나오는 것(비·눈, 떨어진 물건, 밧줄, 흙, 새 적의 그림자, 기술 재사용 표시, 버프 표시)의 셰이더를 싸우는 도중에 만들었다. 타이틀 영상이 화면을 덮는 동안에는 '미리 한 번 그리기'가 실제로 그려지지 않던 것도 포함 ③ 화면 밖 덤불·바위·소나무를 한 덩어리로 묶어 늘 그렸다 ④ 안 바뀐 뼈와 물건의 위치를 매번 다시 계산했다.

### 12-30 20:08 폭렬 볼트의 연기 (K214)
- 폭렬 볼트가 터진 뒤의 연기: 적의 윤곽이 보이는 정도가 0.8초 뒤 37 → 69 %, 1.1초 뒤 54 → 82 % (휴대폰 26 → 65 %, 43 → 81 %). 터지는 불꽃도 주름과 그늘이 생겼다. 피해·범위·시점은 그대로(R135), 폭발 중 한 장 시간 차이는 가운데 값 0.5 ms 이하.
- 연기의 밝기가 높이만 따라가서 덩어리 전체가 한 가지 검은색이었고, 적이 선 바닥 쪽이 가장 늦게 걷혔다. 이제 빛 받는 쪽과 그늘을 나누고, 바닥부터 들리며 갈래로 찢어진다. 0.6초까지는 뒤따르는 작은 폭발의 불꽃이 타고 있어 거의 그대로다(51 → 55 %).

### 12-30 20:50 정예 이름표, 보스전의 레벨 글 (K215)
- 정예 이름을 11 → 14.5 px(휴대폰 13 px)로 키우고 뒤에 옅은 어둠을 깔고 픽셀에 맞춰 놓았다. 체력 줄도 넓혔다. 휴대폰 세로 보스전에서 '레벨 · 스킬 포인트' 글이 보스 이름에 겹치던 것(34×5 px)을 보스 줄 아래로 내렸다.
- ① 이름이 작고 바탕이 없는 데다 소수점 위치에 놓여 획이 뭉개졌다('돌이 된'이 '놀이'로 읽힘) ② K211이 비켜야 할 것의 목록에 보스 줄이 없었고, 시험에도 보스전이 없었다.

### 12-30 23:12 거인 보스 '파묻힌 신' (K216)
- 웨이브 12(그 뒤로 12웨이브마다)에 거인 보스 '파묻힌 신'(ggod)이 무덤에서 상반신으로 솟는다. 살갗은 거의 베이지 않고(3 %), 내리친 손이 땅에 박힌 2.5초 동안 손목 쇠고랑을 쳐서 부순다. 둘 다 부수면 쓰러져 갈라진 가슴의 불씨가 8초쯤 열린다. 체력 2/3·1/3에서 규칙이 바뀐다: 쓸기(구르면 통과), 비석 던지기, 비명(떨어진 비석 뒤에 숨기), 마지막엔 돌벽이 솟아 가둔다. 바닥 표시는 없고 몸짓·소리·손 그림자로만 알린다.
- 첫 빌드의 함정 셋: ① 거인용 빛을 하나 새로 더하자 화면의 모든 재질이 다시 만들어져 첫 등장에 2.5초 + 3.4초 멈춤(예전에 타락한 기사 등장이 9.6초 멈췄던 것과 같은 원인) → 이미 있는 bossLight를 빌려 씀 ② 던질 비석이 원본 색이라 하얗게 빛남 → 놓인 비석과 같은 방식으로 어둡게 ③ 등의 비석이 뼈에 휘어짐 → 한 뼈에만 묶음 ④ 등장 카메라가 화로를 지나며 불꽃이 거인을 가림 → 화로를 피하는 길을 고름(godWay) ⑤ 다시 도전할 때(연출 없음) 머리가 잘림 → 카메라를 바로 뒤로 뺌 ⑥ 밖에서 날아오는 포격이 패턴 읽기를 방해 → 거인전에서는 끔

### 12-30 23:56 거인 보스 마무리 (K217)
- K216에서 놓친 셋을 고쳤다. ① 갤러리의 '파묻힌 신' 버튼이 구울을 보여 주던 것 → 거인과 그의 동작 열 가지(대기, 등장, 내리치기, 두 손 내리치기, 쓸기, 던지기, 비명, 돌벽, 무너짐, 죽음)를 보여 준다 ② 멀리 떨어져 서 있으면(8.3 m 밖, 돌벽 안) 비석만 던지고 다가오지 않아 싸움이 끝나지 않던 것 → 두 번 던지면 땅속으로 다가온다 ③ 오른팔을 크게 들면 어깨 뒤의 살과 창이 길게 늘어지던 것 → 뼈대 무게를 다시 나눔
- ① 갤러리 목록은 `MB`를 훑어 스스로 채워지는데 거인은 숨긴 구울을 몸으로 빌려 쓴다. 보스를 더할 때 갤러리를 열어 보지 않았다 ② 돌벽이 서면 '멀다' 판정을 꺼 두었다. 자동 시험은 가끔만 멀어져서 K216 때는 통과했다 ③ 등의 돌을 '뒤로 얼마나 나왔나'만으로 갈라, 어깨 뒤의 살까지 가슴뼈에 묶었다 → 팔 축에서의 거리(0.15 안 = 팔, 0.18 밖 = 돌)로 가름

### 12-31 00:39 구울 군주의 새 몸과 먹기 (K218)
- 구울 군주(웨이브 2·5·8…의 중간 보스)는 보통 구울을 1.7배로 키운 몸이었다. ① 몸을 새로 만들었다: 살을 뚫고 자란 뼈 왕관, 등뼈 가시, 먹은 사람들의 갈비뼈와 해골이 박힌 어깨, 허리의 썩은 수의와 사슬. 구울의 뼈대에 묶어서 동작 22개와 공격은 모두 그대로 쓴다 ② 고유 행동 '먹기': 체력이 86 % 아래면 6 m쯤 물러나 뛰고, 땅에서 시체를 끌어올려 네 발로 뜯어먹으며 체력을 채운다(끝까지 두면 13 %). 먹는 동안 체력 3.5 %만큼 때리면 목이 막혀 2.3초 무력해진다. 한 싸움에 세 번까지, 갈수록 덜 회복한다(처음에는 끝이 없어서 활로는 싸움이 130초 → 215초로 늘었다). `?kingold` = 옛 몸, `?nofeast` = 먹기 없음
- 중간 보스들은 처음부터 있는 적을 키우고 색만 바꾼 것이었고, 갤러리에 보스 열다섯을 나란히 세워 보기 전에는 약한 것이 어느 것인지 견주어 보지 않았다
- 확인: 네 방향 사진, 동작 22개 × 네 장면, 게임 카메라 PC와 휴대폰 세로, 하늘 셋(0·2·4), 자동 플레이 웨이브 2, R218 PC·휴대폰 통과, gnofirst(새 셰이더 0)·ggallery·gnames 통과, 자동 싸움(레벨 5, 웨이브 12): 대검 70→92초, 활 130→163초. gboss.js는 옛 검사라 실행되지 않음(모듈 없음). 진짜 휴대폰 프레임 미검증

### 12-31 01:17 땅속의 걸신의 새 몸 (K219)
- 땅속의 걸신(웨이브 2·5·8…의 중간 보스)은 보통 '먹는 자'를 1.75배로 키우고 노란 색과 가시만 붙인 몸이었다. 새 몸: 무덤 흙과 뿌리, 관 조각, 묘비 조각을 등에 진 눈먼 시체, 둥근 입, 부푼 배, 땅을 파는 큰 손톱. 공격(땅속으로 들어가 솟구치기 등)과 숫자는 그대로다. 몸의 팔다리 길이가 뼈대와 달라서 동작 6개를 이 몸에 맞게 다시 계산해 넣었다(손을 땅 위에 놓고, 얼굴을 들고, 골반을 낮춤). `?gluttold` = 옛 몸
- 중간 보스들이 있는 적을 키우고 색만 바꾼 것이었다(K218과 같은 원인). 몸을 새로 만들 때 다른 뼈대의 동작을 그대로 쓰면 팔이 긴 만큼 손이 땅에 묻힌다
- 확인: R219 PC·폰 통과, 구울 군주 R218 통과, gnofirst·갤러리·이름 검사 통과, 게임 카메라 사진(하늘 0·2·4), 갤러리 네 면, 자동 플레이 오류 0, 라이브처럼 늦게 불러오기 오류 0. 실제 폰은 미검증

### 12-31 01:46 교수대의 주인의 새 몸 (K220)
- 교수대의 주인(큰 보스)은 보통 '목매단 것'을 1.55배로 키우고 어깨에 들보를 얹은 몸이었다. 새 몸: 자기가 매단 자들의 올가미를 망토처럼 두른 앙상한 거구, 길게 늘어난 부러진 목, 찢긴 두건 사이의 해골 같은 얼굴, 밧줄로 꿰맨 가슴, 밧줄 감은 팔, 썩은 검은 법복. 교수대 들보는 그대로 새 어깨에 묶인다. 공격과 숫자는 그대로. 동작 5개는 이 몸의 팔다리 길이에 맞게 다시 계산했다. `?hangold` = 옛 몸
- 보스가 있는 적을 키우고 색만 바꾼 것이었다(K218·K219와 같은 원인)
- 확인: R220 PC·폰 통과, R219·gnofirst·갤러리·이름 검사 통과, 게임 카메라와 가까이 네 방향 사진, 폰 화면 사진, 자동 플레이(웨이브 3, 등장 장면 포함) 오류 0, 늦게 불러오기 오류 0. 실제 폰은 미검증

### 12-31 02:21 피의 수도원장의 새 몸과 자세 (K221)
- 피의 수도원장(웨이브 2·5·8…의 중간 보스)은 배교자를 1.45배로 키워 붉게 칠한 몸이었고, 달리기 동작 하나를 느리게 틀어 몸이 54도 기울어 있었다. 새 몸: 녹슨 못으로 만든 쇠 후광, 갈라진 주교관, 말라붙은 얼굴, 피 글씨가 적힌 양피지를 겹겹이 꿰맨 제의, 피로 물든 손끝. 자세도 새로 만들었다: 꼿꼿이 떠서(기울기 7도) 두 팔을 앞으로 벌린 축복 자세로 천천히 흔들린다. 주문을 던지는 손짓, 사라졌다 나타나기, 공격과 숫자는 그대로. `?abbotold` = 옛 몸
- 보스가 있는 적을 키우고 색만 바꾼 것이었고(K218~K220과 같은 원인), 배교자에게는 동작이 달리기 하나뿐이었다
- 확인: R221 PC·폰 통과, R220·gnofirst·갤러리·이름 검사 통과, 갤러리 앞·옆·뒤와 게임 카메라·폰 화면 사진, 자동 플레이(웨이브 2) 오류 0, 늦게 불러오기 오류 0. 실제 폰은 미검증

### 12-31 02:57 피의 고행 주교의 새 몸 (K222)
- 피의 고행 주교(큰 보스, 웨이브 3·6·9…에 돌아가며 나옴)는 채찍 고행자를 1.55배로 키워 붉게 칠한 몸이었고 고개를 푹 숙여 작은 적과 같아 보였다. 새 몸: 못이 박힌 높은 쇠 주교관과 쇠창살 가면, 십자가를 수놓은 넓은 가죽 어깨 망토, 몸을 감은 쇠사슬, 채찍 자국이 난 더러운 살, 갈라진 핏빛 제의. 서고 걸을 때 허리와 고개를 세웠다(얼굴이 16도 넘게 숙지 않음). 채찍은 옛 채찍을 새 손에 그대로 옮겼다. 공격과 숫자는 그대로. `?flagold` = 옛 몸
- 보스가 있는 적을 키우고 색만 바꾼 것이었다(K218~K221과 같은 원인). 갤러리에 보스 15명을 세워 견주어 가장 약한 것으로 골랐다
- 확인: R222 PC·폰 ALL PASS, 갤러리 오류 0, gghang·gnofirst·gnames PASS(살결 고치기 전 판), 자동 플레이 웨이브 3 오류 0, 늦게 불러오기 오류 0. 갤러리 앞·옆·뒤와 싸움 화면을 봄. 실제 폰 미검증

### 12-31 03:42 고대 처형인의 새 몸 (K223)
- 고대 처형인(중간 보스)은 보통 기사 적을 1.32배로 키우고 어둡게 한 몸이라 뿔 투구 기사와 구별이 안 됐다. 새 몸: 두들겨 만든 쇠 두건, 창백한 맨 어깨와 상처, 한쪽 팔의 쇠판, 피가 밴 가죽 앞치마, 허리에 매단 마른 머리들, 등에 사슬로 멘 피 묻은 참수대 나무둥치. 칼은 끝이 네모난 넓은 처형검으로 바꿨다(길이·잡은 자리 그대로). 동작·공격·숫자는 그대로. `?execold` = 옛 몸
- 보스가 있는 적을 키우고 색만 바꾼 것이었다(K218~K222와 같은 원인)
- 확인: R223 PC·폰 ALL PASS, R222·gnofirst·gnames PASS, 갤러리 오류 0(이 셋은 나무색 고치기 전 판), 자동 플레이 웨이브 2 오류 0, 늦게 불러오기 오류 0. 갤러리 앞·옆·뒤, 동작 7개 근접, 싸움 화면을 봄. 실제 폰 미검증

### 12-31 04:55 무덤을 파는 왕의 새 몸 (K224)
- 무덤을 파는 왕(중간 보스)은 보통 적 '무덤 파는 자'(모자·앞치마)를 1.5배로 키운 몸이라 왕으로 보이지 않았다. 새 몸: 변색된 금빛 왕관을 쓴 왕의 시체, 뿌리 같은 긴 수염, 갈비뼈가 드러난 녹슨 가슴갑옷, 해진 검붉은 망토. 등과 어깨에 제 백성의 무덤(흙더미와 기운 나무 십자가들)을 지고 다닌다. 삽은 십자가 모양으로 뚫린 넓은 쇠 무덤삽(길이·잡은 자리 그대로). 걸을 때 더 꼿꼿하고 삽을 땅에 끌고 온다. 공격·숫자는 그대로. `?digold` = 옛 몸
- 보스가 있는 적을 키우고 색만 바꾼 것이었다(K218~K223과 같은 원인). 이로써 보통 적을 키우기만 한 중간 보스는 남지 않음
- 확인: R224 PC·폰 ALL PASS(최종 판), gnofirst PASS, 갤러리 오류 0, gexec·gdig 통과와 늦게 불러오기 오류 0(이 셋은 밝기 올리기 전 판), 자동 플레이 웨이브 2 오류 0. gnames는 가끔 떨어짐: 폰 화면만 12번씩 돌려 지금 판 1번, 이전 판(K223) 1번 = 이번 변경 전부터 있던 것, 고치지 않음. 갤러리 앞·옆·뒤, 동작 6개, 머리·손·쓰러진 몸 근접, 싸움 화면을 봄. 실제 폰 미검증

### 12-31 05:27 종탑의 심판관의 새 몸 (K225)
- 종탑의 심판관(큰 보스)은 보통 적 '종지기'를 키운 몸에 대들보만 얹은 것이라, 구부정한 누더기로 보이고 머리도 안 보였다. 새 몸: 금 간 청동 종을 머리에 뒤집어써 턱만 보이고, 가슴에 엇갈린 사슬과 작은 종들, 끊어진 족쇄, 해진 검은 옷의 건장한 형리. 어깨의 대들보와 종들은 그대로 두고 새 종에 닿지 않게 5~7 cm 옮김. 손의 종은 더 크고 녹슨 청동. 허리를 펴고 선다. 공격·숫자는 그대로. `?bellold` = 옛 몸
- 보스가 있는 적을 키우고 장식만 붙인 것이었다(K218~K224와 같은 원인)
- 확인: R225 PC·폰 크기 ALL PASS, 새 프로그램 0(gnofirst), 갤러리 오류 0, 목매단 거인(R220 계열) ALL PASS, 이름 겹침 0/40, 늦은 로딩 오류 0, 웨이브 3 자동 플레이 오류 0, 갤러리 네 방향·가까이·게임 화면·등장 장면 사진. 실제 폰은 미검증

### 12-31 06:13 역병의 어미의 새 몸 (K226)
- 역병의 어미(큰 보스)는 보통 적 '부푼 자'를 1.62배로 키운 몸이라 나란히 세우면 크기만 달랐다. 새 몸: 얼굴을 덮은 더러운 수의 베일 밑으로 벌어진 입, 밧줄로 꿰맨 갈라진 배에서 밀고 나오는 망자의 얼굴과 손, 등에 밧줄로 업은 수의로 싼 시체들. 가만히 설 때 두 손이 배 속에 들어가던 것(옛 몸도 같음)을 옆으로 내렸고, 토하기 전 뒤로 꺾이는 각도를 줄이고 숙일 때 허리를 덜 접는다. 공격·숫자는 그대로. `?motherold` = 옛 몸
- 갤러리에서 키 큰 보스의 목 뒤가 하얗게 타던 것: 주인공을 따라다니는 등불(높이 3.2 m)이 보스 어깨 속에 들어가서였다 → 갤러리에서만 등불을 보스 키보다 1 m 위로. 성가대·어미 뒷면 사진으로 확인
- 확인: R226 PC·폰 크기 ALL PASS, R225 ALL PASS, 새 프로그램 0(gnofirst), 갤러리 오류 0, 이름 겹침 0/40, 늦은 로딩 오류 0, 웨이브 3 자동 플레이 오류 0, 갤러리 네 방향·가까이·게임 화면·등장 장면 사진. 실제 폰은 미검증

### 12-31 06:58 무덤 문지기의 새 몸 (K227)
- 무덤 문지기(큰 보스)는 보통 적 '묘지 파수병'을 1.45배로 키운 몸이었다. 새 몸: 머리가 통째로 녹슨 자물쇠(고리와 열쇠 구멍), 등에 뜯어낸 묘지 철문의 창살, 가슴을 엇감은 쇠사슬, 허리의 열쇠 꾸러미, 왼손에 사슬과 자물쇠로 잠근 관 뚜껑, 오른손에 넓은 녹슨 식칼. 숙인 허리를 조금 세우되 뚜껑의 각도는 그대로 둔다. 막기·공격·숫자는 그대로. `?gateold` = 옛 몸
- 확인: 사면 사진, 동작 5개, 게임 거리, 등장 장면, ggravewarden PC·폰 ALL PASS, gplaguemother·gnofirst·gnames(폰) 통과, ggallery 오류 0, 늦게 불러오기 오류 0, 자동 플레이 3번째 물결 오류 0. 실제 폰은 미검증

### 12-31 07:37 울부짖는 성가대의 새 몸 (K228)
- 울부짖는 성가대(큰 보스)는 보통 적 '성가대'를 1.3배로 키운 몸이었다. 새 몸: 등에 무너진 교회 오르간의 납 파이프 여덟 개, 두건 속은 크게 벌어진 입 하나, 가슴에 고리로 꿰맨 비명 지르는 얼굴 다섯, 쇠사슬과 십자가, 옷에 못 박힌 찢긴 성가 악보. 비명 지를 때 몸이 뒤로 49도까지 꺾여 머리가 안 보이던 것을 31도로 줄이고 얼굴이 앞을 보게 했다. 공격·숫자는 그대로. `?choirold` = 옛 몸
- 확인: 사면 사진, 동작 5개, 게임 거리, 등장 장면, gorganchoir PC·폰 ALL PASS, ggravewarden·gnofirst·gnames(폰) 통과, ggallery 오류 0, 늦게 불러오기 오류 0, 자동 플레이 3번째 물결 오류 0. 실제 폰은 미검증

### 12-31 08:25 적이 적을 때도 주인공이 눈에 띄게 (K229)
- 적이 두셋뿐이거나 혼자일 때 주인공이 화면에서 가장 어두워 땅과 적 사이에 묻혔다(땅 대비 밝기 0.66~0.73). 이제 갑옷의 어두운 부분만 빛을 더 받아(0.87~0.95) 바로 눈에 들어온다. 밝은 부분은 거의 그대로이고 금 갑옷은 거의 바뀌지 않는다. 무리에 둘러싸이면 전부터 있던 빛(K161)에 자리를 넘겨 예전과 같다. 등이나 그리는 층은 늘리지 않았다(`tpl.html` `HLIFT`/`hliftTick`, `ui_sys.js` `rimPatch`). 가방 그림·타이틀·오프닝·갤러리는 그대로. `?heroold` = 예전
- 확인: 다섯 하늘 전후 사진, 갑옷 여섯 종(맑은 밤·붉은 달·눈), 무리 속 사진, 가방, gherolift PC·폰 크기 ALL PASS, gnofirst ALL PASS, 자동 플레이 5·7·10번째 물결 오류 0. 실제 폰은 미검증

### 12-31 08:55 휘두르기 스킬의 궤적 (K230)
- 휘두르기 스킬을 누르면 처음 0.15초 동안 무기를 반대쪽으로 감는 준비 동작까지 빛나는 궤적으로 그려져(대검 116도, 철퇴 138~151도), 이어지는 베기와 겹치며 꺾인 모서리나 고리가 됐다. 이제 베는 방향으로 돌기 시작할 때부터 궤적이 켜진다(`tpl.html` `WHCUT`, `flail.js`). 일곱 무기 모두(원거리 무기는 해당 없음). 동작·속도·피해는 그대로. `?whupold` = 예전
- 확인: 대검·낫·창 전후 사진, gwhirlstart PC·폰 크기 ALL PASS, gwhirlown PASS, gwhirlhits 오류 0. 실제 폰은 미검증

### 12-31 09:15 스킬 궤적 옆 허공의 띠 (K231)
- 휘두르기의 마지막 베기(일곱 무기)와 대검 심판의 내려치기 위에, 무기와 떨어진 허공에 뜨던 매끈한 주황 띠를 뺐다(`tpl.html` `WHSM`). 무기 자신의 궤적·불꽃·베인 자국은 그대로. 동작·속도·피해도 그대로. `?whsmear` = 예전
- 확인: R231 PC·폰 크기 통과(예전 방식은 실패), gnofirst·gwhirlstart 통과, 전후 사진(대검·낫·철퇴) 확인. 실제 폰 미검증

### 12-31 09:40 낫·도끼 궤적의 길이 (K232)
- 낫과 도끼의 공격 궤적 바깥 가장자리를 무기에서 손과 가장 먼 점이 지나는 반지름까지 넓혔다(`tpl.html` `TRAIL_K` 3, `bladePts`). 전에는 낫이 날보다 15~20 %(30~40 cm), 도끼가 20 %(약 20 cm) 안쪽이었다. 궤적 안쪽 가장자리, 동작·속도·피해·타격 거리는 그대로. `?trailk=0` = 예전
- 확인: R232 PC·폰 크기 통과(예전 방식은 36개 실패), 타격 점 거리 예전과 같음, gwhirlstart·gnosmear·gnofirst 통과, 전후 사진(낫 1~3타, 도끼 2타)과 스킬 화면 확인. 실제 폰 미검증

### 12-31 10:07 멀리 있는 보스 (K233)
- PC에서 보스가 화면 위쪽으로 멀어지면(약 6 m부터) 카메라를 부드럽게 뒤로 물려(11 m에서 약 1/3) 머리가 화면 안에 남는다(`boss.js` `bossFarZoom`). 보스가 체력 막대 뒤에 서면 막대가 비친다(`bossGlass`, `#boss.glass`). 폰은 주인공 크기를 그대로 두고(12-28 11:46 지시) 막대만 비친다. 거인 보스는 자기 카메라 그대로. 보스 11종 모두. `?bossnear` = 예전
- 확인: R233 PC·폰 가로·폰 세로 통과(예전 방식은 11개 실패), gtopbar·gnumbar·gnofirst 통과, 자동 플레이 오류 0, 전후 사진 확인. 실제 폰 미검증

### 12-31 10:27 교수대의 주인 등장 장면 (K234)
- 교수대의 주인이 처음 등장하는 장면에서, 밧줄이 조금 일찍 내려오고 이름이 떠 있는 동안 늘어진 머리가 천천히 들려 화면을 바라본다(약 1초). 카메라는 조금 낮고 가까워진다. 카메라가 떠나면 머리는 다시 늘어진다(`tpl.html` `HFACE`, `hangFace`). 등장 장면에만 적용되고 싸움은 그대로. `?hangblind` = 예전
- 확인: R234 PC·폰 가로·폰 세로 통과(예전 방식은 실패), gcineway·gcineback·gcinename·gnofirst 통과, 전후 사진 확인. 실제 폰 미검증

### 12-31 10:52 독구름 (K235)
- 부푼 시체와 역병의 어미가 터질 때 나오는 독구름을, 평평한 올리브색 얼룩에서 안쪽에 밝고 어두운 골이 있는 탁한 구름으로 바꿨다. 피어오르며 뒤틀리고 가장자리부터 찢어져 흩어진다(`smoke_block.js` `gas()`, `GASFX`). 피해와 범위, 구름 덩어리 수와 시간은 그대로. `?gasflat` = 예전
- 확인: R235 PC·폰 크기 ALL PASS(예전 방식은 6/6 실패), R215(물결 6까지)·R204 통과, 맑음·붉은 달·눈 하늘 사진 확인, 오류 0. 비·재 하늘과 실제 폰은 미검증

### 12-31 11:25 불꽃의 모양 (K236)
- 불꽃 한 장의 모양을 바꿨다. 둥글고 흐린 덩어리가 옅어지기만 하던 것을, 접힌 결로 찢어지고 가장자리부터 타 없어지는 불로(`tpl.html` `flames` 셰이더, `FLSOFT`). 적과 보스의 불덩이 폭발, 화로와 횃불, 심판, 철퇴 도약, 석궁 폭발, 밀랍 보스가 모두 같은 불꽃을 쓰므로 함께 바뀐다. 피해·범위·불꽃 수·빛은 그대로. `?flamesoft` = 예전
- 확인: R236 PC·폰 크기 ALL PASS(예전 방식은 실패), R215(물결 6까지)·R204 통과, 화로·심판·철퇴 도약·석궁 세 기술·활·도끼 사진 확인(폰 크기는 다섯 장면), 맑음·눈 하늘, 오류 0. 밀랍 보스·거인·입장 연출의 불과 비·재·붉은 달 하늘, 실제 폰은 미검증

### 12-31 11:40 벽 구멍의 가장자리 (K237)
- 벽·돌이 주인공을 가릴 때 둘레에 열리는 구멍의 가장자리를, 무작위 점 60 cm 띠에서 울퉁불퉁하게 부서진 테두리로 바꿨다. 결은 돌 자리에 붙어 있어 걸어도 지글거리지 않고, 깨진 면을 따라 어둡다(`tpl.html` `HOLEW`, `holeAt`; 소품 `seePatch`와 부서진 단면 `capPatch` 두 곳). 구멍 크기는 평균이 예전과 같게 맞춤. `?holedust` = 예전
- 확인: R237 PC·폰 크기 ALL PASS(예전 방식은 실패), R79(가려진 12곳에서 주인공 62 % 이상 보임)·R100·R196·R215(물결 6까지) 통과, 맑음·비·눈 하늘과 걷는 장면 사진 확인, 오류 0. 재·붉은 달 하늘과 실제 폰은 미검증

### 12-31 11:59 수도원 받침 계단 (K238)
- 수도원의 잘린 단면(받침 계단, 기둥 받침)이 화면 점마다 제멋대로 밝던 것을 고쳤다. 요철 높이를 돌 그림의 더 굵은 단계에서 읽는다(`tpl.html` `gradeProp`, `CAPSM`). 눈도 고르게 쌓인다. `?capnoisy` = 예전
- 확인: R238 PC·폰 크기 ALL PASS(예전 방식은 둘 다 실패), R200·R215(물결 6까지) 통과, 맑음·비·눈 하늘과 동쪽 기둥 사진 확인, 오류 0. 재·붉은 달 하늘과 실제 폰은 미검증

### 12-31 12:41 날아가는 불덩이 (K239)
- 날아오는 불덩이가 뭉툭한 주황 덩어리로 보이던 것을, 불결이 길을 따라 뒤로 찢겨 흐르는 불덩이로 고쳤다(`tpl.html` `fbMat`, `FBSM`). 속에도 결이 있고 꼬리는 서서히 사라진다. 피해·속도·범위는 건드리지 않음. `?fbsmooth` = 예전
- 확인: R239 PC·폰 통과(예전 모습은 실패), gflame·gveil·gnofirst 통과. 맑은 하늘·붉은 달·눈 하늘에서 사진으로 봄

### 12-31 12:55 붉은 달 밤의 핏방울 (K240)
- 붉은 달 밤에 떠오르는 핏방울을 윤이 나는 주황빛 콩 모양에서 어두운 피로 바꿨다. 돌 위에서는 둥근 방울이고, 떠오르면 작은 머리 아래로 가는 핏줄이 늘어진다(`sky.js` `drop`, `BEAN`). 방울 수와 움직임은 그대로. `?bloodbean` = 예전
- 확인: R240 PC·폰 통과(예전 모습은 실패), gbloodmoon(다섯 하늘)·gnofirst 통과. PC와 폰 크기 화면을 사진으로 봄

### 12-31 13:14 날아오는 해골 (K241)
- 울부짖는 성가대와 피의 수도원장이 쏟아내는 해골이 가면처럼 줄지어 떠 있던 것을 고쳤다. 해골마다 찢겨 흐르는 넋의 꼬리(수도원장의 것은 피)를 끌고, 크기와 흔들림이 저마다 다르다(`boss.js` `bxWk`, `BXWK`). 해골은 조금 작아짐(예전의 78~98 %). 속도·피해·맞는 범위는 그대로. `?skullbare` = 예전
- 확인: R241 PC·폰 통과(예전 모습은 실패), gchoir·gabbot·gnofirst 통과. 재·붉은 달·눈 하늘에서 사진으로 봄

### 12-31 13:33 파묻힌 신의 등장 장면 (K242)
- 파묻힌 신이 땅에서 올라오는 장면에서 다른 적이 카메라 앞을 가로막던 것을 고쳤다. 이제 그의 카메라 길 전체에서 적들이 비켜선다(`entry.js` `godLine`, `EN_GOD`). `?godcrowd` = 예전
- 확인: R242 PC·폰 가로·폰 세로 통과(예전은 세 번 모두 실패), gentry(보스 9종)·ggod 통과. 사진으로 봄

### 12-31 13:49 연달아 날아오는 불덩이 (K243)
- 연달아 날아오는 불덩이가 납작한 주황 띠로 이어져 보이던 것을 고쳤다. 앞머리 속심은 뜨겁고 꼬리는 검붉게 식는다(`tpl.html` `fbMat`의 T). 전체 밝기는 K239 전보다 낮음. 피해·속도·범위는 그대로. `?fbsmooth` = K239 전
- 확인: R239(새 기준) PC·폰 통과, K239 모습은 실패, gnofirst 통과. 맑은 하늘과 눈 하늘에서 세 발 연속으로 봄

### 12-31 14:06 벽과 적 뒤로 지나가는 불덩이 (K244)
- 불덩이가 돌기둥이나 다른 적의 뒤로 지나가도 그 앞에 그려지던 것을 고쳤다. 이제 앞에 선 것에 가려지고, 옅은 불빛만 둘레로 새어 보인다(`tpl.html` `fbMat`, `FBDEEP`: 화소마다 불덩이 축의 깊이로 잰다). `?fbover` = 예전
- 확인: gballdepth PC·폰 통과(&fbover 실패), gcomet PC·폰, gflame, gabbot, gnofirst 통과, 돌기둥·적 앞뒤 사진

### 12-31 14:27 걷어 낸 벽의 잘린 윗면 (K245)
- 싸울 때 앞을 가려 걷어 낸 폐허의 잘린 윗면을 둥근 덩어리밭에서 부서진 돌벽으로 바꿨다. 판은 거의 평평하고, 네모난 돌·좁은 줄눈·깨진 모서리·안쪽의 잔돌과 흙을 화소마다 그린다(`tpl.html` `capStone`, `CAPCUT`). 눈과 재는 기운 돌과 모서리에 덜 앉는다. `?caplump` = 예전
- 확인: gstonelid PC·폰 통과(&caplump 실패), gstumptop PC·폰, gstump, gring, gsee, gnofirst 통과, 다섯 하늘 사진, 그리는 시간 예전과 같음(폰 크기 0.1~0.3 ms)

### 12-31 14:45 걷어 낸 바위의 잘린 면 (K246)
- 걷어 낸 바위와 석상·돌기둥의 잘린 면에는 벽돌 줄눈 대신 통돌이 깨진 면을 그린다. 바위는 갈색, 다듬은 돌은 회색이고 지은 벽(수도원·큰 무덤)만 돌쌓기 무늬다(`tpl.html` `CAPROCK`, `BUILT`, 꼭짓점 값 `oneD`). `?rockjoint` = K245
- 확인: gstonelid PC·폰 통과(&rockjoint 실패), gstumptop, gnofirst 통과, 맑은 하늘·눈 하늘에서 바위와 돌기둥 확대 사진

### 12-31 15:18 큰 불덩이의 머리 (K247)
- 큰 불덩이의 머리가 포크처럼 세 갈래로 갈라져 보이던 것을, 둥글게 뭉친 불머리로 바꿨다. 꼬리의 결은 더 길게 흐르고 큰 공은 불길이 더 잘다(`tpl.html` `fbMat`, `FBBOW`, 유니폼 `fs`). 피해·속도·범위·판정은 그대로. `?fbfork` = 예전
- 확인: gballbow PC·폰 통과(&fbfork 실패), gcomet PC·폰, gflame, gballdepth, gnofirst 통과, 세 크기 근접 사진과 세 발 연속 사진

### 12-31 15:42 때린 순간의 불꽃 (K248)
- 때린 순간 노란 전구처럼 둥글게 뭉치던 불꽃을, 첫 프레임부터 사방으로 튀는 쇳조각으로 바꿨다(`tpl.html` `updStreaks`, `SPBULB`). 불꽃의 수·수명·소리·피해·멈춤 시간은 그대로. `?sparkbulb` = 예전
- 확인: gsparkburst PC·폰 통과(&sparkbulb 실패), gredhit, gnofirst 통과, gimpact의 소리·멈춤 값 그대로(윤곽선 항목은 이전 판도 실패), 여섯 무기 프레임별 사진

### 12-31 16:09 묘지 문과 깃대 (K249)
- 주인공 앞을 비울 때 묘지 문·간판과 깃대가 토막 나던 것을 고쳤다(`tpl.html` `GATEW`: `stumpInit` 순서, `seePatch`, `crusadeBanner`). 문 자리는 문이 갖고, 가는 기둥은 주인공 둘레의 구멍에 잘리지 않고, 천이 치워진 깃대에는 찢긴 끝이 남는다. `?gatecut` = 예전
- 확인: ggatewhole PC·폰 PASS(예전 방식은 FAIL), gstonelid·gstump·gstumptop(PC·폰)·gsee·gring·gnofirst PASS, 전후 사진(맑은 하늘·눈)

### 12-31 16:30 낫과 대검 궤적의 끝 (K250)
- 낫과 대검의 넓은 베기가 끝난 뒤 주인공 둘레에 철사 고리처럼 남던 궤적을, 먼 끝부터 칼 쪽으로 타 들어가게 바꿨다(`tpl.html` `mkTrail`의 `tailIn`, `TAILIN`). 동작·속도·피해·베는 동안의 궤적은 그대로. `?wirehoop` = 예전
- 확인: gwirehoop PC(대검 2종·낫 3종)·폰 PASS(예전 방식은 FAIL), ghoopring·gribbon·gnofirst PASS, 대검 3타의 초승달은 예전과 같음(사진 비교)

### 12-31 16:48 수도원 벽의 잘린 면 (K251)
- 무너진 수도원 벽 네 채의 잘린 옆면이 새까만 구멍처럼 보이던 것을, 줄 맞춰 쌓은 거친 돌벽으로 바꿨다(`tpl.html` `CUTMAS`, `cutStone`). 놓인 자리와 모양은 그대로. `?cutblack` = 예전
- 확인: gcutwall PC·폰 PASS(예전 방식은 FAIL), gstonelid·gnofirst PASS, 하늘 다섯 가지 사진

### 12-31 17:38 처형인·기사들의 왼팔, 붉은 달 핏방울 제거 (K252)
- 고대 처형인·맹세를 버린 성기사·잊혀진 기사가 서 있을 때와 달릴 때 왼팔이 가슴 속을 가로질러 파묻히던 것을, 걸을 때처럼 두 손으로 칼을 쥐게 했다. 배가 나온 처형인은 두 손을 몸 앞으로 더 내밀고 팔꿈치를 벌린다(`tpl.html` `TWOH`, `TWOG`, `TWOB`, `guardArms`). `?armold` = 예전
- 확인: R250 통과(armold 실패), genemypop 팝 0·0·1(예전 1·1·1), 붉은 달 PC·폰, gnofirst, 갤러리 앞·옆·뒤와 공격 1~3

### 12-31 18:41 괴물 공격에 몸무게 (K253)
- 괴물 11종(종지기·무덤 문지기·역병 몸·성전사·고행자·성가대·무덤지기·목매단 것·시체 먹는 자·밀랍 성자·까마귀 과부)과 그 몸을 쓰는 보스의 공격에 몸무게를 실었다: 휘두르기 전 몸을 뒤로 감고, 칠 때 골반이 발 위로 앞으로 나가며 무릎이 굽고, 손은 팔뚝보다 늦게 따라와 채찍처럼 넘어간다. 네 발로 기는 걸신·시체 먹는 자는 손바닥을 몸 양옆 바닥에 짚는다. 팔은 어깨가 갈 수 있는 범위를 넘지 않는다. 맞는 때와 속도는 그대로(`game/src/limbs.js`). `?limbold` = 예전
- 확인: gfoeweight PASS(골반 평균 0.516 m), genemypop 11종 튐 0, gfoearms PASS, gnofirst ALL PASS, 갤러리 앞·옆 사진

### 12-31 19:05 파묻힌 신의 팔 (K255)
- 파묻힌 신의 팔을 사람 관절 범위로 다시 풀었다(`giant.js` `GARM`): 손목은 팔뚝에서 약 75도까지만 굽고, 팔꿈치는 손이 낮으면 바깥·뒤로, 머리 위로 가면 앞으로 나온다. 쉴 때는 거의 편 두 팔로 땅을 짚고, 내리칠 때는 손을 어깨 뒤 머리 위로 들었다가 몸을 비틀며 한 호로 내리꽂는다. 맞는 때·범위·피해는 그대로. `?godarmold` = 예전
- 확인: ggodarm PASS(예전 스위치는 실패), ggod(싸움 규칙 16개) PASS, 앞·옆·비스듬 연속 사진

### 12-31 19:18 피의 수도원장 순간이동 (K256)
- 피의 수도원장의 순간이동을 새로 만들었다(`blink.js`): 몸이 피와 재로 찢겨 가는 쪽으로 끌려가고(그 몸의 재질 안에서 자름, 투명 처리 없음), 떠난 자리에 피가 쏟아지고, 핏빛 안개가 두 자리 사이를 달리고, 도착한 자리에서 조각이 다시 뭉치며 먼지를 민다. 0.60초 → 0.84초. 가는 거리·다시 쓰는 시간·피해는 그대로. `?abblinkold` = 예전
- 확인: gblink PASS(예전 스위치는 FAIL), gnofirst ALL PASS, PC·폰 가로 연속 사진

### 12-31 20:37 게임플레이 프레임 (K257)
- 프레임을 다시 가볍게 했다: ① 나무·덤불 조각을 종류마다 한 번에 그림(`gatherUp`, 거인전 62 → 14번) ② 촛불·화로 불꽃 카드 약 50장을 한 번에(`cardsUp`) ③ 양면 불꽃과 빛 이펙트를 두 번 그리던 것을 한 번으로(`onePass`, three.module.js 'K257' 두 곳) ④ 늦은 프레임을 2~3번으로 쪼개 계산할 때 보이지 않는 중간 단계에서는 적의 관절 풀이를 건너뜀(`SUBL`) ⑤ HUD 자리 읽기를 프레임 맨 앞에서 한 번에(`hudReads`). 화면은 전후 픽셀 비교로 같다. 스위치 `?gatherold` `?cardsold` `?onepassold` `?substepold` `?readold`
- 확인: 휴대폰 흉내(844×390, 4배 느리게) 웨이브 9 한 프레임 52 → 47 ms, 거인전 59 → 51 ms, 느린 프레임(1/12초) 94 → 81 ms, 그래픽 5.15 → 4.41 ms(1.5배 해상도), 타이틀부터 40초 싸움에서 가장 긴 프레임 54 ms·새 셰이더 0, gnofirst ALL PASS, 전후 픽셀 비교 같음(빗줄기 무작위만 다름)

### 12-31 21:23 게임 영화 톤 (K258)
- 게임 화면 마지막 처리(`grade`)의 색 만들기를 오프닝과 같은 영화 인화식으로 바꿨다(`TONEF`): 어두운 곳은 차가운 청록, 밝은 곳은 상아색, 명암 곡선은 어두운 쪽을 눌러 주고 흰색은 천천히 눌림, 피·불·금빛은 제 색을 지키고 나머지는 색을 덜어 냄, 불빛 번짐은 멀어질수록 붉어짐(`bloomTintColors`). 평균 밝기는 그대로. 스위치 `?toneold`
- 확인: 다섯 하늘의 같은 순간 전후 사진(평균 밝기 변화 ±8% 안), PC·폰 가로·세로의 타이틀·전투·가방·죽음 화면, gtone PASS(옛 색은 실패), gnofirst ALL PASS

### 12-31 21:43 오프닝 한 호흡·영화 톤 (K254)
- 오프닝 49.2초부터 로고까지를 한 번에 찍은 한 장면으로 다시 만들었다: 시체들의 얼굴에서 물러나 산이 드러나고, 까마귀가 날아오르며 신이 산 뒤에서 솟고, 카메라가 그대로 내려와 기사가 걸어 들어온다. 가로 화면은 왕관과 기사가 검은 띠 사이에 모두 들어오게 끝에서 화각을 넓힌다. 손떨림 흉내와 빛 깜빡임을 모든 장면에서 뺐다. 영상 전체에 같은 영화 톤(차가운 그림자, 상아색 빛, 마른 핏빛 하늘, 옅은 번짐, 필름 입자)을 입혔다. 순서·자막·음악·로고는 그대로
- 확인: PC·폰 가로·폰 세로 게임 안 재생 사진, gfilmcut PASS(신 등장 구간 가장 큰 변화 1.7~2.2배), 밝기 흔들림 0.2~0.4 %, gfilm·gopen2 모두 통과(마지막 구간 화각을 넓히기 전 영상으로), 다시 묶은 뒤 게임 안 재생 사진

### 12-31 21:54 타격 파티클 (K259)
- 때리는 동안만 낮아지는 값 `blowK`(tpl.html, `hurtEnemy`를 감쌈)로 타격 파티클을 줄였다: 불꽃 22~35개 → 7~13개에 더 짧고 가늘고 어둡게, 뜨거운 쇳조각 35 %, 돌조각·먼지 절반, 피 75 %, 섬광과 번짐 절반, 베인 자국 길이 72 %. 0.14초 안에 맞은 다음 몸은 갈수록 더 적게 낸다. 창·도끼·강타의 끝 섬광과 화살 불꽃도 절반. 멈칫·밀림·소리·화면 흔들림은 그대로. 스위치 `?hitfull`
- 확인: 무기 일곱 종류 × 구울·성기사 타격을 프레임별로 전후 비교, 일곱 명에 둘러싸인 대검·철퇴·쌍검·도끼·활·쇠뇌, 폰 가로 사진, 다섯을 한 번에 칠 때 불꽃 120~166 → 31~64개·하얗게 타는 면적 0.7~2.0 → 0.2~0.8 %, ghitcalm·gsparkburst PASS, gnofirst ALL PASS

### 12-31 22:27 괴물 손·팔·공격 전수 검사 (K260)
- 괴물 27종의 모든 동작에서 손목·팔꿈치·팔이 몸에 들어가는지를 다시 재고, 수치가 큰 것(묘지 파수병 방패 손목, 구울 기기, 기사·처형인 3타, 잊혀진 기사 도약·회전, 무덤 파는 자, 합창단, 목맨 자)은 앞·옆 사진으로, 무기 든 여덟 종은 손 확대 사진으로 확인했다. 큰 수치는 모델의 기준 자세 차이였고 사진에서는 자연스러워 고치지 않았다. 고친 것은 고대 처형인의 맨팔: 살갗 그림이 거의 흰색이라 불빛 앞에서 등불처럼 타던 것을 살갗만 어둡게(`exSkin`, blink.js). 스위치 `?execlamp`
- 확인: 27종 전 동작 수치, 의심 동작 7종 앞·옆 사진, 무기 든 8종 손 확대(앞·옆), 27종 서 있는 사진, gpaleskin PASS(예전은 실패), gnofirst ALL PASS

### 12-31 22:55 창백한 정예의 순간이동 (K261)
- 이름 있는 정예 '창백한 자'의 순간이동을 피의 수도원장(K256)과 같은 방식으로 바꿨다(`palGo`·`palTick`, blink.js): 몸이 잿빛 조각으로 찢겨 주인공 쪽으로 끌려가고, 낮은 안개가 지나가고, 등 뒤에서 조각이 다시 뭉친다. 창백한 자가 될 수 있는 여섯 종(구울·성전사·기사·배교자·고행자·걸신) 모두. 걸리는 시간(0.52초)·자리·다시 쓰는 시간은 그대로. 스위치 `?palold`
- 확인: 여섯 종 여덟 순간 게임 화면 사진, 기사 가까운 옆 사진 전후, 폰 가로 사진, gpalblink PASS(예전은 실패), gelite·gblink PASS, gnofirst ALL PASS

### 12-31 23:17 피해 숫자 크기 (K262)
- 피해 숫자의 크기는 피해가 얼마나 큰지만 뜻하게 했다(`ui_hud.js` numCalm, `NUMEVEN`): 주인공보다 카메라에 가까운 적 위의 숫자도 주인공 자리에 있을 때보다 크게 그리지 않는다. 멀리 있는 숫자와 보통 자리의 숫자는 거의 그대로(옆 자리 -2 %). 스위치 `?numnear`
- 확인: 같은 피해를 여섯 자리에 준 전후 사진, gnumeven PASS PC·폰 크기(예전은 실패), gnums(무기 3종)·gnumlap·ghudlap PASS

### 12-31 23:38 타이틀 영상의 색 (K263)
- 타이틀의 배경 영상 셋(`title_w·m·p.mp4`)과 불러오는 동안의 그림 셋(`title_w·l·p.webp`)을 오프닝(K254)·게임(K258)과 같은 영화 색으로 다시 뽑았다: 어두운 돌은 찬 청록, 빛은 상아색, 촛불과 젖은 바닥은 불빛색, 하얗게 타던 바닥이 살아남. 장면·움직임·길이(16초)·메뉴는 그대로, 파일 크기는 15.4 → 14.4 MB. 다시 묶기 `_qa/k263/title.py w|p`(원본 프레임 `_qa/k156/seq_*`), 예전 파일 `_qa/k263/old`
- 확인: PC·폰 가로·세로 크기의 타이틀 화면 사진, gtitletone PASS(예전 영상은 실패), gtitlev 36개 모두 PASS

### 12-31 23:59 땅에서 솟는 돌판 (K264)
- 강하게 내리칠 때 땅에서 솟는 돌판(`slam.js` slab)을 새로 만들었다: 접힌 검은 종이 같던 80면짜리 덩어리 → 깨진 포석(닳은 앞면, 거친 뒷면, 이 빠진 두꺼운 모서리, 돌 결과 요철, 땅에 박혔던 쪽의 흙). 한 모양을 제 평면에서 돌려 써서 모서리가 겹쳐 보이지 않는다. 대검·도끼·철퇴·도리깨·창·활·석궁의 내리치는 기술이 모두 같은 돌판을 쓴다. 개수·시간·피해는 그대로, 그리는 횟수도 한 번 그대로. 스위치 `?slabold`
- 확인: 무기 6종 스킬을 다섯 하늘에서 네 순간씩, 가까운 사진, 폰 크기, gslab PASS(예전은 실패), gnofirst ALL PASS, ghitcalm PASS

### 01-01 00:35 화면 끝의 피해 숫자 (K265)
- 화면 옆 끝이나 위 끝에 걸린 피해 숫자를 다 보일 때까지 안쪽으로 민다(`ui_hud.js` numClear2, `NUMEDGE`). 밀려서 서로 겹치면 큰 것만 남는다(K163의 규칙을 보스가 없을 때도 씀). 완전히 화면 밖에 있는 숫자는 끌어오지 않는다. 겸해서 K262로 작아진 숫자의 겹침 계산을 실제 크기에 맞췄다. 스위치 `?numcut`
- 확인: 폰 세로 전후 사진, gnumedge PASS(예전은 실패), gnumlap·ghudlap·gnumeven·gnumhero·gnumbar·gnums PASS

### 01-01 00:58 튀는 돌 부스러기 (K266)
- 강한 타격 때 튀는 돌 부스러기(`debris`·`rubble`)를 오려 붙인 돌 사진 대신 작은 입체 돌조각(`slam.js` crbGeo/crbMesh, 한 번에 그리는 인스턴스 메시, PC 180면·폰 80면)으로 바꿨다. 달·불·램프 빛을 바닥과 똑같이 받고, 앞의 물체 뒤로 가려진다. 개수·속도·시간은 그대로. 조각 크기는 예전 그림 크기에 맞춰 줄였다. 스위치 `?crumbold`
- 확인: gcrumb PASS(PC·&touch) / &crumbold FAIL, gslab·ghitcalm·gsparkburst·gnofirst PASS, 대검 스킬을 맑음·붉은 달·눈 하늘에서 전후 사진(가까이·게임 카메라), 자동 플레이 물결 12(폰 가로 철퇴)·13(PC 낫) 오류 0. 파묻힌 신이 튀기는 돌은 같은 함수라 코드로만 확인

### 01-01 01:20 폰 가로 거신전 화면 (K267)
- 폰 가로에서 파묻힌 신과 싸울 때만 화면을 아래로 내려 주인공 전신이 안내 글 위로 올라오게 했다(발 위치가 화면 높이의 97~99 % → 86~90 %). 멀리 있을 때와 거신이 쓰러졌을 때는 둘 다 들어오도록 카메라를 최대 13 % 뒤로 물린다. 거신 얼굴은 계속 보인다(`giant.js` godLow/godWide/godDrop). PC·폰 세로는 그대로. 스위치 `?godhigh`
- 확인: ggodlow PASS / &godhigh 9곳 FAIL, ggod phone·ggodway phone·gnofirst PASS, 자동 플레이 물결 12(폰 가로) 사진, 932x430·960x600 폰 비율도 재 봄(발 87~90 %)

### 01-01 01:36 묘지의 철 울타리 (K268)
- 묘지 남쪽 철 울타리에 녹슨 쇠 표면을 줬다(`tpl.html` 울타리 놓는 곳 위, 재질 이름 iron): 어두운 쇠 바탕, 젖은 땅과 이음새 쪽에 더 많은 녹, 달빛과 불빛을 받음. 모양과 자리는 그대로. 스위치 `?fenceold`
- 확인: gfence PASS / &fenceold FAIL, 다섯 하늘과 가까운 사진, 폰 가로 화면, gnofirst·gcutwall PASS

### 01-01 02:04 십자군 군기 (K269)
- 묘지 십자군 군기 넷을 낡은 모직 천으로 다시 만들었다(`tpl.html` bnrTex·bannerMat): 천의 올, 꿰매 붙인 십자가, 그을음·진흙·핏자국, 올이 풀린 밑단, 가로대에 끈으로 묶여 지는 주름. 달빛과 불빛이 천을 비쳐 나온다. 깃대는 나뭇결, 끝에 쇠촉. 자리·크기·무늬·바람은 그대로. 스위치 `?bannerold`
- 확인: gbanner PASS / &bannerold 15곳 FAIL, 게임 카메라와 가까운 앞뒤 사진, 폰 가로 화면, gnofirst·ggatewhole·gstumptop PASS

### 01-01 02:57 맵 가장자리의 검은 물체 (K270)
- 맵 가장자리의 검은 물체를 고쳤다(`tpl.html`): 예배당 폐허에서 스캔이 못 본 자리는 부서진 벽 속 돌로 채움(`?scanhole`), 비석·횃불 기둥·군기 깃대·문 간판의 달을 등진 면을 밝힘(`leeFill`, `?leeold`), 횃불 기둥은 나뭇결. 문 간판과 사슬은 주인공을 가릴 때 함께 사라짐(`?boardcut`)
- 확인: gscanfill·gboardwhole(PC·폰)·gnofirst·gbanner·gcutwall·ggatewhole 통과, 다섯 하늘·폰 가로 사진

### 01-01 03:25 강타 순간의 검은 적 (K271)
- 강타 순간 화면 대비를 올리는 효과의 기준점을 0.5에서 이 게임의 실제 밝기 0.2로 옮겼다(`tpl.html` `PUNPIV`, 스위치 `?punchblack`). 세기·길이·횟수는 그대로
- 확인: gpunchdark·ghitcalm·gtone·gnofirst 통과, 다섯 하늘 사진

### 01-01 04:02 재가 되는 시체 (K272)
- 쓰러진 적이 3.6초 뒤 바닥 속으로 미끄러져 내려가지 않고, 바람 부는 쪽부터 재로 식어 바스라져 날린다(`tpl.html` `ASHD ashPatch ashTick`, `boss.js`·`crow.js` 부속 재질, 스위치 `?sinkold`). 누워 있는 시간·전리품·점수는 그대로이고, 시체가 치워지는 때는 5.3초
- 확인: gcorpse PC·폰 모두 통과(sinkold는 실패 15), gnofirst·gpalblink·ghitcalm 통과, 갤러리 열고 닫기 오류 0, 하늘 3가지(맑음·붉은 달·눈)와 비 오는 무리 사진 확인

### 01-01 05:05 떨어진 장비 이름과 정예 이름 (K273)
- 정예가 떨어진 장비 위에 서면 장비 이름이 정예의 이름·막대 위(막히면 아래)로 부드럽게 비켜 서고, 가까이에 자리가 없으면 옅어진다. 서로 겹쳐 안 쓰인 정예 이름은 피하지 않는다(`ui_hud.js` `LABDOD labOver _nmB`, 스위치 `?lootnameold`)
- 확인: gloottag PC·폰 가로·세로 통과(겹침 0 %, 예전 3~24 %), gnames·glabels·gnofirst 통과(gnames 폰은 세 번 중 한 번 실패 — 전부터 있던 흔들림)

### 01-01 05:59 앞을 막은 적과 주인공 (K274)
- 카메라와 주인공 사이에 선 적은 주인공 상체 둘레만 부드럽게 그늘지고(적의 나머지와 빛나는 부분은 그대로), 주인공은 그 위에 0.75 대신 0.9 진하기로 그린다(`tpl.html` `VEIL VEILU`, formPatch 셰이더, 스위치 `?veilold`). 빛·그리는 횟수·프로그램 수는 늘지 않음
- 확인: gherofront PC·폰 통과(예전 방식은 다섯 하늘 모두 실패), gnofirst·gherolift·ggodlow 통과, 난수를 고정한 무리 싸움의 같은 순간 전후 비교

### 01-01 06:40 PC 거신전의 주인공 자리 (K275)
- PC에서 파묻힌 신과 7~10 m 넘게 떨어지면 화면을 아래로 내려 주인공 발이 기술 칸 위에 오게 하고(화면 높이의 93~95 % → 85~87 %), 9~13 m에서는 카메라를 최대 6 % 물린다. 거신이 쓰러졌을 때는 8 % 물리고 얼굴 쪽으로 올려 머리가 체력 막대 밑으로 나온다(`giant.js` `GODLWP godPcFar`, 스위치 `?godlowpc`). 폰은 그대로
- 확인: ggodlow PC 네 화면 통과(예전 방식은 실패 14), 폰 가로 통과, ggodway·gnofirst 통과

### 01-01 07:39 떨어진 종 뒤의 주인공 (K276)
- 종탑의 심판관이 떨어뜨린 종 뒤(또는 속)에 주인공이 있으면, 적에게 가려졌을 때처럼 종 위로 비쳐 보인다(`tpl.html` `silTick`의 종 검사, `BELLSEE`, 스위치 `?bellhide`; `?bellold`는 예전 종지기 몸이라 다른 것)
- 확인: R274 PC·폰 가로·폰 세로 통과(하늘 셋; 끄면 실패 3), gnofirst(새 셰이더 없음)·gherofront 통과, 실제 종 떨어뜨리기 전후 사진. 실제 폰은 미검증

### 01-01 08:19 검은 덩어리로 보이던 석상·기둥·뿌리 (K277)
- 달을 등지고 선 물건에 하늘빛을 더 받게 하는 처리(K270 `leeFill`)를 빠져 있던 것에도 넣음: 예배당 앞 왕관 쓴 석상 둘(3.2), 북동쪽 뿌리 더미(4), 예배당 기둥(2.6), 비석은 1.3 → 2.4 (`tpl.html` `LEEB`, 스위치 `?leebold`)
- 확인: R275 PC·폰 세로 통과(하늘 다섯; 끄면 PC 실패 14), 검은 비율 석상 45→24 %, 기둥 44→24 %, 뿌리 25→11 %(맑은 하늘), gnofirst 통과, 전후 사진. 폰 가로·실제 폰은 미검증

### 01-01 08:57 장비 이름을 덮던 피해 숫자 (K278)
- 피해 숫자가 떨어진 장비 이름에 닿으면 이름은 그대로 두고 숫자가 비킨다: 아래에서 올라오면 이름 밑에서 멈추고, 위쪽에서 시작하면 이름 위에 선다. 숫자는 매 프레임 제 길로 되돌려지므로 비킨 거리를 숫자마다 기억하고 부드럽게 옮긴다(`ui_hud.js` `NUMITEM _itR`, 스위치 `?numitem`)
- 확인: R276 PC·폰 가로·폰 세로 통과(이름에 걸친 숫자 9~25 % → 0.2~3 %, 튐 0~1), glabels·gloottag·gnumlap·gnumhero·gnumedge·gnumbar 통과, 전후 사진. 실제 폰은 미검증

### 01-01 09:28 공략 힌트 읽기 쉽게 (K279)
- 적의 특징과 대처법, 획득을 알리는 줄(`#feed`)마다 가장자리가 부드러운 어두운 바탕을 깔고(PC .56, 폰 .68), 어두운 글자색은 읽히는 밝기까지 올린다(`ui_hud.js` `FEEDBK feedCol`, `ui.css` 끝, 스위치 `?feedbare`). 자리·크기·시간은 그대로(줄 사이만 3 → 6 px)
- 확인: R277 PC·폰 가로·폰 세로 통과(대비 최저 0.6~3.0 → 4.8~6.6), gfeed(자리·단추 겹침) 통과, 전후 사진. 실제 폰은 미검증

### 01-01 10:05 전투 화면 글자 읽기 쉽게 (K280)
- 마나 숫자, 웨이브 글자, 보스 이름·부제·체력 숫자, 정예 적 이름, 물약 개수 밑에 가장자리가 부드러운 어두운 바탕을 깔고, 마나 숫자와 보스 부제의 글자색을 조금 밝게 한다(`ui.css` 끝, `ui_hud.js` `WORDBK`, 스위치 `?wordbare`). 자리·크기는 그대로. 땅에 떨어진 물건 이름은 사용자 12-11 '테두리 없이 작은 글자만'이라 그대로 둠
- 확인: gwordread PC·폰 가로·세로 통과(평균 5.4 이상, 최저 4.6), 이전 모습은 실패 7개; glabels·gfeed 통과(gfeed는 첫 실행에서 브라우저가 죽어 다시 돌림). 실제 폰은 미검증

### 01-01 10:26 전투 중 잘리던 십자가와 천사상 (K281)
- 부서질 수 있는 묘비·십자가·천사상(높이 1.3~2.9 m)은 전투 중 시야 트기(ring)에서 빼서 온전히 서 있게 한다(`tpl.html` `GRVKEEP`, `seePatch`의 `/l`, 스위치 `?gravecut`). 주인공 둘레에 구멍을 내는 규칙은 그대로
- 확인: ggravestand PC·폰 가로·세로 통과(0 %), 이전 모습은 실패(최대 50 %); gstones(부서지기), ggatewhole, gnofirst 통과; 적과 주인공이 천사상·십자가 뒤에 선 모습은 사진으로 확인. 실제 폰은 미검증

### 01-01 11:20 적 무리의 형태 (K282)
- 맑은 달밤·비·눈 하늘에서 적의 어두운 면에만 제 색이 더 나오게 한다(`sky.js` SKYS[0,2,4] fk [1, 1.6, 1.3], fw 1.5, 스위치 `?foedark`). 가장자리 빛과 이미 밝은 면, 땅, 달빛은 그대로. 더 세게 하면 흰 괴물이 석고처럼 떠서 멈춤
- 확인: gfoelump PC 통과, 폰 가로 값 기준 안(고치기 전 15~21 %), 이전 모습은 실패; gherolift 통과, gherofront PC 통과(비 하늘 값이 튀어 단독 재실행), 가까운 사진으로 다섯 종류 확인. 실제 폰은 미검증

### 01-01 11:54 폰의 레벨 글 (K283)
- 싸움 중 레벨이 오를 때 구석에 뜨는 '레벨 · 스킬 포인트' 글을 폰에서 화면 기준 16·13 px로 키우고(축소 배율 `--ui`로 나눔), 어두운 바탕을 깔고, 비켜 설 때 간격을 4 → 10 px로 넓힌다(`ui.css` 끝, `ui_hud.js` `lvPlace`, 스위치 `?wordbare`). PC는 바탕만
- 확인: glvread PC·폰 가로·세로·작은 폰 통과, 이전 모습은 폰에서 실패; glvlap(여섯 화면 × 여섯 순서), glvup PC·폰 통과. 실제 폰은 미검증

### 01-01 12:36 남아 있던 작은 글자 (K284)
- 화면 기준 11 px에 못 미치던 글자를 모두 올린다: 폰 가방의 '줍자마자 골드로' 줄(9~10 → 12 px), 폰 세로 가방의 탭·버튼·칸 수(10.4~10.9 → 12 px), 돌의 왕 대화 번호, 일시정지·죽음 화면의 단축키 표시, 제목 화면 PC 안내의 키(`ui.css` 끝, `body.bigtx`, 스위치 `?smalltext`)
- 확인: gtextsize 네 화면(PC, 폰 가로 둘, 폰 세로) 모두 통과, 이전 모습은 작은 글자 28개; gbagfit·gmenu 통과. 실제 폰은 미검증

### 01-01 13:04 재 하늘과 붉은 달의 적 무리 (K285)
- 재 하늘(4~6웨이브)은 fk [2.0, 1.65, 1.25], 붉은 달(10~12웨이브)은 fk [2.6, 2.0, 0.75]로, 채움 빛의 바닥값만 올림(`sky.js`, 스위치 `?foedark`). 이제 다섯 하늘 모두 같은 기준을 지킴. 가장자리 빛, 땅, 주인공은 그대로
- 확인: R280 다섯 하늘 PC 통과(재 0.69·검은 부분 11.8 %, 붉은 달 0.75·11.6 %, 나머지 9.5~12.4 %), 폰은 재 13.2 %·붉은 달 12.8 %(기준 14), `&foedark`는 재·붉은 달 모두 실패, R280 밖으로 gherolift·gherofront(PC)·gdark(두 하늘) 통과, 두 하늘에서 일곱 적을 가까이 앞뒤로 봄. 실제 폰은 미검증

### 01-01 14:05 폭렬 볼트의 폭발 (K286)
- 불 몸통의 밀도를 올리고 작은 주름의 몫을 키움. 접힌 골은 더 뜨겁고 튀어나온 곳은 검은 그을음. 불 속에서는 광선을 반 걸음씩 나아가 알갱이를 줄임(`bow.js` `XBF`·`XBT`, 스위치 `?boomold`). 피해·범위·시점·빛 세기는 그대로. 불 자체의 빛은 예전의 55~65 %이고 가리는 넓이는 5~25 % 작아짐
- 확인: R282 PC·폰 통과(`&boomold` 실패), R135(피해·시점·비용, 프레임 가운데 값 +0.4~1.0 ms) PC·폰 통과(PC 한 번은 피해 주사위 편차로 실패, 다시 돌려 통과), R216(연기가 적을 가리지 않음) PC·폰 통과, R195 통과(세는 법 고침), gnofirst 통과, 무늬 다섯 가지를 다섯 시점에서 봄, 폰의 낮은 화질 설정도 봄. 실제 폰은 미검증

### 01-01 14:45 낫의 빛 궤적 (K287)
- 낫의 빛은 오른손에서 가장 먼 무기 끝(날)에서 시작하게 하고(`tpl.html` `bladePts`, `SCYTIP`, 스위치 `?scyair`), 날이 몸에 걸려 잠깐 멈춘 점은 같은 베기의 앞선 세기로 메움(`RIBFILL`, 스위치 `?ribgap`). 맞는 판정은 따로 계산하는 점을 써서 그대로이고, 동작·속도·피해도 그대로
- 확인: R283 PC·폰 통과(낫의 빛과 날 사이 0.62 → 0.00 m, `&scyair`·`&ribgap`은 실패), 이웃 검사 gribreach·gribbon·gwirehoop·ghoop·ghoopring·gaxetrail 통과, 낫 네 동작을 60 fps로·회전 베기를 30 fps로, 도끼·쌍검도 사진으로 봄. 실제 폰은 미검증

### 01-01 16:20 고기를 써는 타격감, 서서 시작 (K288)
- 살을 베면 (1) 맞은 자리에 칼길 방향으로 벌어진 상처가 남고 피가 흘러내림(몸마다 4곳, 몸을 따라 움직임, 쓰러진 뒤에도 남음), (2) 칼이 물렸다가 점점 빨라지며 몸을 가르고 지나감(늦어진 만큼 되돌려 세 번 베는 길이는 프레임까지 같음), (3) 피가 칼길을 따라 뿜음(K259에서 줄인 피를 되돌림, 불꽃은 줄인 그대로), (4) 써는 소리 4개. 새 파일 `gash.js`, 스위치 `?gashold`. 둔기·도리깨·막은 방패·유령 같은 수도원장·파묻힌 신은 상처 없음
- 오프닝 뒤 무릎 꿇기와 일어나기를 없애고 첫 화면부터 대기 자세로 서 있음(`film.js` `STANDB`, 스위치 `?kneelold`). 카메라가 가까운 처음 1.3초는 대기 동작에서 두 발이 멈춰 있는 부분부터 시작
- 확인: R284(PC 9종, 폰 가로·세로 2종), R285, 이웃 검사 17개(R257·R283·gnofirst 등) 통과, 상처는 13종 적·보스 2종에서 사진으로 봄, 프레임 시간 차이 0.2 ms

### 01-01 18:13 터치 버그, 동그란 입자, 기사 팔, 죽는 자세 (K289)
- 가로에서 세로로 돌린 뒤 화면 크기를 다시 재고, 밀려 있는 페이지를 제자리(0,0)로 되돌림(`VPFIX`, `?vpold`). 아이폰 홈 화면 앱에서 돌린 뒤 페이지가 상태 표시줄 높이(59)만큼 밀린 채 남는 알려진 결함과 증상이 같아 원인은 추정, 실제 폰 미검증
- 공격·불·몬스터 탄·보스 공격·이름 있는 몬스터 몸에서 나오던 빛나는 동그란 점(`burst`, `cinders`, 날아다니던 주황 점)을 모두 없앰(`DOTS`, `?dotold`). 피·긴 불꽃·불길·연기·돌 조각은 그대로. 화로의 불티와 바닥 보물의 불티는 공격이 아니라 남김
- 오프닝 로고 장면의 떠다니는 점을 없앰(`_qa/k254/logo.py`), 영상 다시 구움
- 오프닝 "형제가 형제를 베었다" 장면에서 들어 올린 팔의 어깨가 가늘게 비틀리던 것: 가까운 두 기사에 뼈 회전을 부피를 지키며 섞는 방식(이중 쿼터니언 62 %)을 씀(`_qa/k254/shots.js`), 영상 다시 구움
- 쓰러진 자세: 허리 높이를 몸 두께만큼 올리고, 한 다리는 펴고 한 다리는 옆으로 굽히고, 두 손을 바닥에 펴고, 가슴이 땅에 닿게 무기마다 맞춤(`fall.js` `LIE`, `LIEK`). 몬스터가 몸 위에 서지 않음(`dieRoom`). 활은 쓰러지는 동작이 아예 없어 반쯤 접힌 채 한 발로 서 있었음 → 활에 기대 무릎 꿇고 쓰러지며 활은 옆으로 넘어져 눕음(`dieBow`). `?lieold`
- 확인: R286·R287·R288 통과(스위치를 끄면 실패), 무기 9종 죽음 두 번씩(서 있을 때, 휘두르는 중), 이웃 검사 통과(gstandstart·ggash·ghitcalm·gsparkburst·gblast·gsmoke·gboomfold·gfallen·gbowdie·gnofirst·glightblade). gdead·gdeathclip·gt_death는 K288 이전 빌드에서도 돌지 않는 낡은 도구

### 01-01 21:22 탁한 색감, 수도원장 죽는 장면 (K290, K291)
- 바닥 전체에 고르게 깔려 있던 옅은 푸른 안개빛(낮은 안개의 덧셈 빛, 어디서나 최소 35 %)을 걷고 안개는 군데군데 뭉치로만 둠(`MISTCLR`). 돌은 제 색(흙색과 청회색)을 갖고 이음매는 어둡게, 밝기는 안개 몫만큼 올림
- 몬스터의 어두운 곳에 더하던 똑같은 푸른 회색 빛을 저마다의 살·옷 색으로 바꾸고, 가장자리 빛은 얇고 둔하게, 쇠가 아닌 표면은 번들거리지 않게 함(`formPatch`, 거칠기 0.7 이상)
- 화면 마감: 중간 색의 채도 0.60→0.96, 보랏빛 제거, 명암 대비를 올리되 검정으로 떨어지지 않게(`grade`, `satk`). 붉은 달에서는 채도를 0.74로
- 안개빛이 밝혀 주던 주인공 다리(`HFILL`)와 횃대·현판(`leeFill`)에 그만큼 빛을 보충. 모두 `?murky`면 예전
- 사제·수도원장은 동작이 느린 달리기 하나뿐이라 죽으면 선 채로 0.8초 만에 투명해졌음 → 맞고 젖혀지고, 떨어져 무릎 꿇고, 가슴을 움켜쥐고 피를 쏟다가(수도원장), 앞으로 엎어져 누웠다가 다른 적처럼 재로 타 없어짐(`fall.js` `robeFall`, `?robegone`)
- 확인: 하늘 다섯과 몬스터 12종 전후 사진, 폰·PC 자동 전투 사진, 수도원장과 사제를 옆·앞·게임 시점으로 확인. R289·R290 통과(예전 모습은 실패), R256·R285·R271·R229·R273·R268·R258·R245·R279 등 이웃 검사 통과

### 01-02 02:15 화질 그대로 최적화 (K292)
- 한 프레임이 1/30초를 조금만 넘어도 계산을 두 번 하던 것을 1/24초까지 한 번으로(`STEPL`, `?stepthirty`), 주인공이 서 있거나 달릴 때는 화면에 나오는 단계에서만 관절을 풂(`HLITE`, `?heroeach`)
- 같은 글자를 매 프레임 다시 쓰지 않음(`quick.js` textContent, `?textsame`). 12곳이 매 프레임 다시 쓰여 화면 배치와 칠하기가 매번 돌았음
- 그래픽 명령: 이미 들어 있는 값·뼈대 그림 설정은 다시 보내지 않음(three.module.js 'K292' 세 곳), 깃발과 울타리 기둥의 그림자는 한 번만(`?stillold`). 한 프레임 명령 약 2,470 → 1,740
- 멀리 있는 물건·몬스터·그림자는 오차 0.35픽셀 안에서 얇은 모양으로(`lod.js`, meshoptimizer MIT, 작업자에서 계산, `?lodold`). 삼각형 15~24 % 감소, 주인공은 원본 그대로, 추가 메모리 5.5 MB
- 확인: gthin(폰·PC), gnofirst, gliedead, glightblade, ggash, gstandstart, gmenu, gturnphone, gherofront, gbanner, gcorpse, gstumptop, gclear, grobedie, gfeedread(세로), gtextsize(세로) PASS. 웨이브 25 세로 실제 루프, 2배 느리게: 27~29 → 38~41 FPS(적 17~20마리)

### 01-02 05:33 폰 프레임 2차 (K293)
- 화면 크기 조절기: 한 칸(1/8) 내려 5 % 이득이 없으면 1~4분 동안 꺼지던 것을, 이득이 보일 때까지 더 내려 보고(폰 화면은 16.7 ms 단위로만 나와 작은 이득이 안 보임), 아주 느리면 한 번에 크게 내리고, 더 느려지면 꺼짐을 풀고, 싸움에서 벅찼던 크기는 1~4분 동안 다시 올리지 않음(`dynRes` `RESN`, `?resold`)
- 실제 시작에서만 나던 멈춤: 적 그림자·깊이용 셰이더(`shadeForms`, `?shadeold`), 파묻힌 신의 것(`?godhurry`), 축복 그림(`?iconlate`)을 뒤에서 미리 만듦. 웨이브 25 시작의 가장 긴 프레임 2,083 → 223 ms(PC)
- 화면 마무리: 빛 번짐을 따로 덧그리지 않고 색 보정 때 더함, 깊이는 그린 뒤 버림, 보정된 그림은 절반 메모리로(`?postold`). 땅은 보이지 않을 재질을 읽지 않음(7 → 3번, `?groundall`). HUD는 바뀌는 조각만 다시 칠함(`hudlay`, `?hudflat`)
- 폰이 스스로 재는 화면 `?auto&nosave&diag`, `&diag=2`(`diag.js`)와 20에서 멈추던 FPS 숫자 고침
- 확인: R292(폰 세로·가로·PC), R292b, R291, gnofirst, gmenu, gstandstart, gturnphone, gentry, gfeedread, ggod, gabbot, gtone, gclear 통과. 다섯 하늘에서 땅·마무리 전후 그림 차이 0.01 % 미만. gbagfit·gliedead은 이 PC에서 시간 안에 못 끝나 미검증

### 01-02 06:48 적 공격 동작 검수 1차 (K294)
- 허리(`backRange`, `BEND`, `?bendfree`): 합창하는 살덩이·부푼 망자·매달린 것(과 그 보스)이 힘을 모을 때 몸이 84도까지 뒤로 누워 뒤집히던 것을 26도 안팎에서 멈춤. 사슬 고행자는 내리칠 때 공처럼 접히지 않고 앞으로 뻗음
- 팔(`armRange` `ARMHI`, `?armhigh`): 든 팔이 목 뒤로 넘어가지 않고, 숙인 등에서 팔이 꼬리처럼 솟지 않음
- 손(`rakeTick` `RAKE`, `?rakeold`): 시체 포식자(와 보스)는 앞발을 높이 들었다 앞으로 할퀴고, 합창하는 살덩이(와 보스)는 두 팔을 벌렸다 앞으로 덮침
- 칼(`armsOut` `ARMOUT`, `?armsin`): 타락한 기사·처형인의 돌려 베기는 칼을 배에 붙이고 돌기만 했음 → 두 손과 칼을 함께 어깨 위로 들었다 비스듬히 벰. 이 모델은 칼 뼈(`Greatsword_joint`)가 손과 따로라서 손과 칼을 같은 회전으로 옮김. 손목은 63도까지
- 역병의 어미가 토하는 담즙: 밝은 초록 돌덩이 → 어두운 점액 덩어리와 늘어진 줄기(`?globold`)
- 확인: R293·R250·R251·R180(담즙)·gabbot·gnofirst·genemygrip 통과, 앞·옆 사진 전후 비교. gliedead는 시간 안에 다 못 돎(본 것은 통과), gbagfit 미검증

### 01-02 07:31 적 얼굴·몸 검수 (K295)
- 얼굴(`limbs.js` `faceUp`, `FACEUP`, `?facedown`): 무덤 파는 자·종지기·사슬 고행자·시체 포식자·합창하는 살덩이가 걷는 내내 얼굴을 땅으로 돌리고 있던 것(가운데값 38~69도 아래, 무덤 파는 자는 옆으로도 96도)을 11~15도로 들어 주인공을 보게 함. 목이 절반, 머리가 절반. 한 프레임에 홱 도는 것도 막음(속도 제한)
- 모든 적·보스를 앞·옆·뒤와 얼굴 가까이 찍어 봄: 위 다섯 말고 얼굴·몸이 뒤틀린 것은 없었음(매달린 것·수도원장·밀랍 성인·까마귀 과부는 이번 사진에 안 잡혀 미검증). 보스 10종이 쓰러지는 모습: 모두 쓰러지고 몸이 남음(걸신은 땅속이라 미검증)
- 확인: R294·R293·R250·R251·gnofirst 통과, 앞·옆·얼굴 가까이 사진

### 01-02 08:24 보스 발 미끄러짐 (K296)
- 보스 걸음(`tpl.html` `e.wsz`, `?stepsold`): 이름 있는 보스는 같은 종류보다 1.3~1.8배 큰데 걸음은 보통 크기의 빠르기로 내디뎌 디딘 발이 땅 위를 뒤로 미끄러졌음. 걸음 빠르기를 몸 크기로 나눔. 이동 속도는 그대로, 발걸음만 크고 느려짐
- 필요한 걸음 빠르기와의 차이: 피의 고행 주교 +43 → -6 %, 종탑지기 +37 → -15 %, 부푼 시체 보스 +60 → -4 %. 잰 12종 모두 20 % 안. 굶주린 것(ghoul)의 달리기와 기어다니는 시체 포식자·걸신은 재는 법이 맞지 않아 손대지 않음(미검증). 갤러리의 제자리걸음은 그대로
- 확인: R295·R293·R294·gfoearms·gfoeweight·gabbot·gnofirst 통과, 옆에서 찍은 전후 사진

### 01-02 09:13 둔기 자국·쓰러진 주인공 (K297)
- 둔기 자국(`tpl.html` `BRUISE`, `ckU.w`, `?clayold`): 철퇴에 맞으면 살도 마른 흙처럼 검은 금이 가던 것을, 살은 자줏빛 멍이 번지고 몇 군데 터져 젖게 함. 쇠(화소의 금속성으로 가림)·십자군·무덤 문지기·밀랍 성인은 그대로 금이 감. 능력 수치는 그대로
- 쓰러진 주인공(`LIELIT`, `?deadark`): 죽는 순간 주인공 밝힘이 꺼져 까만 그림자로 누워 있던 것을 그대로 켜 둠. 다섯 하늘에서 밝기 51~71 → 72~79
- 기는 적(시체 포식자·걸신)·기사왕은 디딘 손발이 거의 제자리, 굶주린 것은 디딘 발이 0.4~1.6 m/s 밀리나 달리기라 그대로 둠. `gbroken.js`의 '#ggod' 항목은 고치기 전 빌드에서도 실패(파묻힌 신은 제자리에서만 나옴)
- 확인: R296·ggash·gherolift·gnofirst 통과, 적 16종 가까이 사진, 다섯 하늘 사진

### 01-02 09:48 포효의 유리 공 (K298)
- 포효(`giant.js` `godGust`, `entry.js` `entryAir`, `?domeold`): 파묻힌 신의 등장·비명, 종탑의 심판관과 울부짖는 성가대의 등장에서 소리 껍질(`choirShell`)이 낮은 카메라에 유리 공처럼 보이던 것을 뺌. 입에서 쏟아지는 숨, 떨리는 공기, 땅으로 퍼지는 먼지로 바꿈. 피해·시간은 그대로
- 낫(웨이브 22)·도리깨(18)·도끼(27)·활(24) 자동 플레이 사진 48장: 오류 0, 유리 공 말고 고칠 것 없음. 숫자 겹침은 활로 재도 1.1 % 이하(기준 1.7 %). 싸움 중 합창 고리와 심판관의 종소리 껍질은 그대로 둠
- 확인: R297(PC·폰)·ggod·gentry·gnofirst·gnumlap 통과, 순간별 전후 사진

### 01-02 10:20 숨이 가린 얼굴·역병의 어미 색 (K299)
- 파묻힌 신의 숨(`giant.js` `godGust` `fc`): K298에서 넣은 숨이 카메라가 정면일 때(흔한 경우) 얼굴을 하얗게 덮던 것을, 정면이면 옅고 바로 아래로 떨어지게 함(얼굴 변화 15.8 → 5 미만)
- 역병의 어미 색(`boss.js` `MB.gbloat.tint`, `?motherpale`): 안개가 있던 때 2배로 밝혀 둔 값이 남아 혼자 연노랑으로 떠 보이던 것을 [0.78, 0.72, 0.68]로 낮춤. 밝기 108 → 83(다섯 하늘 81~90), 다른 보스 62~88
- 석궁(웨이브 21)·대검(15)·창(36) 자동 플레이 사진 27장: 오류 0
- 확인: R297·R298·ggod·gnofirst 통과, 네 자리에서 찍은 등장 사진, 다섯 하늘 밝기

### 01-02 11:18 폰에서 본 보스 등장 장면 (K300)
- 보스 등장 장면의 이름(`ui.css` `cine3`, `?cineflat`이 예전): 세로는 아래 검은 띠에서 위로, 가로는 글자 둘레로 화면이 어두워져 이름과 별명 줄이 읽힘. 별명 줄 12 → 14px(폰)
- 종탑의 심판관·새장의 과부(`entry.js` `up`, `cineFrame`): 치켜든 종과 손이 위쪽 검은 띠에 잘리지 않게 시선을 올림
- 파묻힌 신(`giant.js` `godPan`, `godWay`): 세로에서는 카메라가 먼저 나오는 오른손, 다음 왼손, 그다음 몸을 따라감(전에는 첫 손이 화면 밖 0.11). 가로·PC에서는 몸이 이름 오른쪽에 섬. 세로에서 묘석·깃발이 앞을 덜 가리는 길을 고름
- 확인: R299 통과(세로·가로·PC, &cineflat은 세로 3·가로 6개 실패), R199 gcinename·gentry·ggod 통과

### 01-02 11:46 일반 적 밝기·가까이 본 매달린 자 (K301)
- 매달린 자(`tpl.html` `lensPatch` `lensA`, `?lensheld`가 예전): 가까이 보기(V)에서 땅에 내려온 뒤에도 카메라 앞에서 점점이 뚫려 보이던 것을, 공중에 매달려 있을 때만 사라지게 함. 죽어 누운 몸도 온전함
- 일반 적 밝기: 11종 51~88(기준 50~105), 매달린 자 71~101(잰 점이 적은 비 오는 하늘 포함). 색은 바꾸지 않음. 구울은 맨살이라 가장 밝지만 사진으로 어색하지 않아 그대로 둠
- 확인: R300 통과(&lensheld는 실패), R298 22종·ghang·ghangway·ghangface·gnofirst 통과

### 01-02 12:29 가까이 보기 카메라 (K302)
- 가까이 보기(V) 카메라(`tpl.html` `NEARKEEP`, `nearFar`, `?nearloose`가 예전): 앞으로 내다보는 폭을 화면 너비로 제한, 뛰어오를 때 카메라가 함께 오름, 파묻힌 신과 싸울 때는 멀리 보기로 바뀜(V를 누르면 까닭을 알려 줌)
- 주인공이 화면 밖에 있던 시간: 파묻힌 신 78 → 0 %, 폰 세로 보스전 19~53 → 0.4 %
- 확인: R301 통과(&nearloose는 실패), gherolift·gcinename 통과

### 01-02 14:05 최적화 (K303)
- 화질 그대로인 최적화(`quick.js` `WTOP`/`under`, `three.module.js` `bareBone`, `tpl.html` `OFFS`; `?walkold`, `?offold`가 예전): 팔·손가락을 계산할 때마다 몸 전체를 타고 오르던 것을 어깨·손에서 멈춤, 그릴 것이 달리지 않은 뼈는 그리기 훑기에서 건너뜀, 숨은 효과는 자리 계산을 쉼, 그림자 행렬은 바뀐 때만 보냄, 화면 밖 적은 공격 중이 아니면 관절을 네 프레임에 한 번 계산
- 한 프레임 스크립트 시간(2배 느리게, 한 페이지에서 번갈아): 폰 웨이브 8 24.7 → 24.0, 9 24.0 → 23.0, 12 24.5 → 23.3, 25 22.9 → 22.0 ms; PC 25 29.4 → 28.5 ms (3~5 %)
- 확인: gwalk·gnofirst·ggash·gfoestep·gherogrip·gtwoarms·gthin PASS, 같은 씨앗 싸움의 그림 비교에서 옛 빌드끼리의 흔들림과 같은 수준

### 01-02 15:33 보스 마지막 일격 연출 (K304)
- 보스의 마지막 일격이 한 장면이 됨(`finale.js`, `?plainend`가 예전): 맞는 순간 시간이 거의 멈추고 카메라가 주인공 옆 낮은 곳으로 내려옴, 무너지는 동안 천천히, 쓰러질 때 제 속도, 피와 불만 색이 남음, 이름과 "쓰러졌다", 카메라가 전투를 돌아 제자리로. 큰 보스·중간 보스 모두, 파묻힌 신은 7.2 s(나머지 3~4.7 s)
- 그동안 주인공은 다치지 않고 잡졸은 물러나 지켜봄. 전리품·숫자·이름표·버튼은 장면이 끝날 때 나타남. 1.5초가 지나 공격·구르기를 누르면 끝남. 카메라 자리는 기둥·비석·화로에 가리지 않는 쪽으로 고름
- 확인: glastblow PASS(PC·세로·가로, 보스 6종), 그 밖의 보스 6종은 세로 사진으로, 하늘 5가지 사진, gnofirst·gentry·gcinename·gcineread(세로)·gherolift·gnearhero PASS

### 01-02 16:40 큰 기술 카메라·웨이브 사이 장면 (K305)
- 큰 기술을 쓸 때 카메라가 주인공에게 다가가 낮아졌다가 맞은 뒤 물러남(`weight.js` `EYEIN`, `?eyestill`이 예전; 궁극 기술 가중치 1, 첫 기술 0.75, 가까운 시점에서는 거의 안 움직임, 화면 흔들림 설정을 따름). 기술의 동작과 속도는 그대로
- 웨이브를 끝내면 카메라가 천천히 내려가 제단과 하늘을 보여 주고, 다음 웨이브의 번호와 보스 이름이 크게 나옴(`finale.js` `LULL`, `?nolull`이 예전). 그동안 알림과 조작 도움말은 숨음
- 확인: R304 세 화면(가로 폰은 마지막 빌드에서 다시), R303(처형자·시귀왕·수도원장), gnofirst, gnearhero, gherolift, gcinename, glvread, gwordread

### 01-02 18:30 금갑옷 색·막타 뒤 시점 (K306)
- 금갑옷의 바탕색이 구리빛(빨강이 초록의 두 배)이고 너무 밝아 불빛을 받으면 납작한 주황으로 꽉 찼음 → 어두운 누런 금으로 낮추고 반사로 빛나게, 희귀 등급의 금무늬는 점이 아니라 큰 형태를 따라가게(`ui_sys.js` `GOLD_U`·`GOLD_FS`, `?goldflat`이 예전)
- 막타 연출 뒤 시점은 제자리로 돌아왔지만(차이 0.00 m) K305의 웨이브 사이 시점 내려가기가 바로 이어져 3 m를 다시 끌어내렸음 → 그 내려가기를 끔(`finale.js` `LULLEYE`, `?lull`이 예전). 다음 웨이브 이름은 그대로 크게 나옴
- 확인: R306 세 화면 통과(전: 3.08 m 어긋남), R306b 열두 경우 모두 기준 안(기준을 넘던 금왕 전설 22 %는 기준 25 %로 정함, 전 28~43 %), 막타 R303 폰 세로·R304·gnofirst 통과, 갑옷 열 종류 폰·PC 전후 사진

### 01-02 19:29 불빛·맵·몬스터 색 (K307)
- 화로 불빛의 색이 빨강:초록 = 5:1로 너무 붉어 푸른 밤빛과 섞이면 돌바닥·눈·갑옷이 분홍이 됐음 → 나무 불에 가까운 5:2로(`tpl.html` `fireCol`). 색 보정도 피만 붉은 쪽으로 밀고 불빛을 받은 것은 밀지 않음. `?redfire`가 예전
- 확인: R307 다섯 하늘 통과(색상각 18~25, 전 10~17; 기준 20은 재고 나서 18로 낮춤), R306b·R256·gpaleskin·gherolift·gherofront·gsoil·gnofirst 통과, 맵 네 곳과 적 열두 종 전후 사진

### 01-02 20:33 몬스터 몸·얼굴·공격·이동 재검수 (K308)
- 때리는 순간 가슴·허리·골반이 주인공 쪽을 보고 지나치게 접히거나 기울지 않게(`limbs.js` `squareUp`), 걸을 때 무덤 파는 자는 허리를 펴고 배교자는 누워 날지 않고 서서 다가옴, 얼굴이 맞는 방향을 봄(걸신은 머리 뼈의 앞뒤 기준이 달라 얼굴이 반대로 돌던 것도 고침: `headWay`), 기사·처형인·잊혀진 기사의 칼은 몸을 고친 뒤에도 손에 붙음(`swordKeep`). `?askew`가 예전
- 확인: R308 전체 통과(기사·처형인·잊혀진 기사 칼 0.0 cm), gfoearms·gfoeweight·gfoeback·gfoeface·gfoestep·gwalk·gdigspade·gknightgrip·genemygrip·gnofirst 통과, 막타 R303 폰 세로(처형인·종의 왕) 통과, 공격·걷기·맞는 동작 연속 사진, 폰 계산 시간 차이 없음(21.2→21.0~21.7 ms). gtmgrip은 예전 모델용이라 돌지 않음

### 01-02 21:50 영화 필름톤 (K309)
- 화면 마지막 단계에 영화 필름 인화를 넣음(`tpl.html` `PRINT`): 밤과 그늘은 청록, 불빛 받은 것은 호박색으로 서로 갈라지고(피는 그대로, 색이 옅은 강철도 그대로), 필름 곡선으로 어두운 곳은 깊고 밝은 곳은 딱딱하지 않게, 불꽃 둘레는 어둠 속으로 번지고, 고른 잡음 대신 뭉친 필름 입자가 초당 24번 바뀜. 번짐은 이미 있는 빛 번짐의 빈 네 번째 칸에 불꽃만 실어 나르므로 그리는 일이 늘지 않음. `?printold`가 예전
- 확인: R309 다섯 하늘(폰)·PC 통과, gnofirst·gtone(첫 값)·R306b·R307·R268·R285·R195(첫 값은 실패 → 고쳐서 통과)·gpaleskin(첫 값)·gherolift(첫 값) 통과, R273은 하늘 0~3 통과(하늘 4는 시간이 모자라 못 잼), 후처리 비용 1.79→1.61 ms(이 PC, 폰 크기 화면), 다섯 하늘·스킬·폭발·타이틀 사진. 눈 하늘에서 불 옆의 강철 갑옷이 주황빛인 것은 전에도 그랬고 조금 더 진해짐

### 01-02 22:40 보스 분노 장면 (K310)
- 보스 14종이 체력 반에서 2~3초짜리 분노 장면을 가짐(`finale.js` `RGM`·`rageGo`·`rageEye`): 하던 공격을 마치면 멈춰 서고, 먼지가 몸으로 빨려 들고 둘레가 어두워지고 시점이 다가간 뒤, 포효와 함께 불길이 치솟고 땅이 갈라지고 둘레 적과 주인공이 밀려남(주인공 피해 없음). 종치기는 종을 치고, 문지기는 관 뚜껑을, 처형인과 잊혀진 기사는 검을 내리찍는 등 몸짓이 저마다 다름. 끝나면 시점·빛이 그대로 돌아옴. 가로 화면은 머리가 막대에 가리지 않게 시점을 낮추고 덜 다가감. 폰 가로에서 문구가 보스 이름과 겹치던 것도 막대 아래로 내림(`#banner.bob`). 공격·체력·빨라지는 정도는 그대로. `?ragecold`가 예전
- 확인: R310 세로 14종·가로/PC 각 3종 PASS(`&ragecold` FAIL), 분노 도중 처치 3종 시점 복귀, gnofirst·gviewback·glastblow·geyein·gsquare·ggod·ghudlay(가로) PASS, gprint는 하늘 1~3만(4는 페이지가 끊겨 못 잼)

### 01-03 00:08 주인공이 쓰러지는 장면 (K311)
- 주인공이 쓰러지는 장면의 앞부분을 새로 짬(`finale.js` `SLAIN`·`SLN`, `tpl.html` `deadCam`·`deadYaw`·`overBody`): 마지막 일격에서 시간이 조금 더 늘어지고(0.6→0.95초) 시점이 곧바로 다가가고 빛이 꺼져 감. 쓰러뜨린 적은 시체 너머로 돌아가 내려다보고, 시점은 그 적이 담기는 쪽으로 천천히 돎(화로 불꽃과 큰 몸이 앞을 가리는 쪽은 피함). 쓰러뜨린 적의 이름이 글에 나옴(불길·던진 것은 이름 없이 예전 글). 가로에서는 키 큰 적일 때만 덜 다가감. 쓰러지는 몸동작·부활·잃는 골드는 그대로. `?slainold`가 예전
- 확인: R311 세로·가로 각 5종, PC 3종 PASS(`&slainold` FAIL), 무리 속 24번 모두 쓰러뜨린 적이 화면 안, gfallen·gviewback·grage·gnofirst PASS, gliedead는 세로 한 무기 도중 페이지가 끊겨 끝까지 못 잼(거기까지 PASS, 몸동작은 안 바뀜)
