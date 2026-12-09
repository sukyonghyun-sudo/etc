# Ashen Vale — Dark Fantasy: Next Tasks (ordered queue)

Take the first unchecked item. When it is done:
- tick it
- add the result to `DARK_FANTASY_PROGRESS.md`
- commit

Each item lists what "done" means.

## Phase 3a/3b — Enemy roster and combat VFX (in progress)

- [x] Build the new roster (templar, ghoul, apostate, knight, boss) with per-type animation sets, grading and optimisation.
- [x] Rewrite the enemy AI per type in `tpl.html`:
  - attack objects, telegraphs, poise and hit reactions
  - apostate floating caster
  - boss leap and whirl
- [x] VFX module:
  - spark streaks, dark particles (ash, embers, debris), dust shockwave, steel smear, red telegraph
  - Judgement holy-fire pillars
  - metallic player trail
  - leap-slam rework
- [x] UI data for the new kinds: names, XP, drops, quests, boss texts, minimap and legend colours, health-bar heights, the Judgement skill and icon, the Cursed debuff, credits.
- [x] **In-game QA of the roster** (`tools/qa/groster.js`). Done means:
  - 0 page errors
  - line-up screenshot reviewed
  - heights correct
  - each type attacks and dies correctly
  - telegraph, smear, sparks, Judgement and leap visuals confirmed in screenshots
  - fixes applied
- [x] Walk-speed sync per type (no foot sliding). `tools/qa/gfoot.js` measures the planted-foot speed of each walk clip. Results: templar 1.05 (ideal 1.07), knight 1.05 (1.07), ghoul 0.78 (0.73), boss 0.75 (0.73).
- [x] Boss intro cinematic check:
  - title card "THE FORGOTTEN KNIGHT / Oathbreaker of the Crusade"
  - boss light
  - leap and whirl
  - enrage ("HIS OATH BURNS")
  - phase-2 adds (templars and a ghoul)
- [x] Sync to the repo (`sync_repo.sh` with `chr3` and the new configs and tools), commit and push, then publish the artifact.

## Phase 3c — Environment (Stage 1 battlefield)

- [x] Ground: replace or blend the forest-floor layers with rocky battlefield earth, mud and gravel. Use CC0 Poly Haven textures, for example `rocky_trail`, `brown_mud`, `aerial_rocks`, a cobblestone floor near the chapel. Add dried-blood decal patches (procedural). Keep the parallax, anti-tiling and desaturation.
- [x] Chapel ruin set-piece (north, behind the altar): Gothic walls, broken pillars, arches, a statue niche. Use existing props plus new CC BY or CC0 Gothic ruin pieces.
- [x] Crusader props:
  - torn banners (dark red and bone, procedural cloth sway)
  - broken swords and spears stuck in the ground
  - chains, coffins, skull and bone piles
  - candle clusters on graves and the altar
  - torches on posts

  Each needs a collision check and must not block paths.
- [x] Edge: cliffs and rock walls plus dead, cursed trees mixed into the pine line; fade into fog.
- [x] Verify collisions, paths and spawn points are unchanged (the layout RNG `R` is untouched; new props use `R2` and `freeAt`). Screenshots: `env1_*`, `env2_*`.

## Phase 3d — Lighting and atmosphere

- [ ] Candle and torch point-light budget: pooled lights and flicker.
- [x] Ash fall with rising embers (replaces the cyan wisps); low drifting ground mist (height fog with noise in three's fog chunks). Moon shaft cards are left off: they washed out the top-down view.
- [ ] Re-tune the grade and bloom after the environment changes. Red only as accents.

## Phase 3e — Camera and cinematics

- [x] Boss intro: camera move and letterbox. Wave banners.
- [ ] Kill slow motion only on heavy finishers and the boss kill.

## Phase 3f — UI reskin (HUD and every menu)

- [x] `ui.css` material kit: wrought-iron frame borders (CSS or SVG), leather panel texture (procedural canvas), parchment for quest, dialogue and credits text, red sigil accents, wax-seal buttons.
- [ ] HUD: globes in an iron housing, a skill bar in an iron frame, boss bar with a Gothic frame and red sigil.
- [x] Panels: inventory, skills, quests, map, shop, settings, pause, death, victory, title. Add open and close animations.
- [x] Re-run the UI QA (`tools/qa/gui3.js`: 10 screens, 23 buttons wired, 0 errors).

## Phase 3g — Audio

- [x] Armour foley (footsteps with metal jingle), steel-on-steel clang variants, flesh impacts.
- [x] Ambience: wind, distant bells, low drone, distant steel; fire crackle by braziers.
- [x] Boss: roar with toll, arrival bell, low dissonant drone while alive (synthesised).

## Phase 3h — Weapons and equipment rarity

- [x] Item visuals by rarity (drop columns, ground sigils, motes, labels, cells; the player-sword tint is still open):
  - common: plain iron
  - magic: blued steel
  - rare: bronze-gilded
  - legendary: blood-gold with an ember glow

  Apply them to icons, drop beams (subtle, no neon) and the equipped-weapon tint on the player sword.

## Phase 3i — Performance and full QA

- [ ] Run `__dbg.perf()` at high and low quality and record the numbers. Instance repeated props. Cull shadow casters. Check the texture budget.
- [x] Full playthrough: waves → boss → victory; every panel and button; settings persistence; 0 errors. Final screenshot set in `game/screens/`.
- [x] Publish the artifact and commit.

## Phase 4/5

- [ ] Stage 2 only after Stage 1 is final.
