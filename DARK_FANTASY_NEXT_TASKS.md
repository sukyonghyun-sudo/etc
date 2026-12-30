# Ashen Vale — Dark Fantasy: Next Tasks (ordered queue)

Take the first unchecked item. When it is done:
- tick it
- add the result to `DARK_FANTASY_PROGRESS.md`
- commit

Each item lists what "done" means.

## Master directive (2026-12-10) — animation and mobile first

- [x] Hero locomotion and reactions from generated clips: guard idle, run, stop, roll, light hit, heavy stagger
- [x] Two-handed three-hit combo, impact timing measured, damage windows unchanged
- [x] One tap = one strike on phones (held button keeps the combo); combo pace slowed to 0.8 (user, 2026-12-10)
- [x] Pale half-dome of the trail on the wide strike (edge band thinner, ember, dimmer)
- [x] All sound from Magnific (no synthesised voices): 60 takes, game + UI + ambience (user, 2026-12-11)
- [x] Greatsword combo regenerated after AAA practice (research in COMBAT_SYSTEM.md), left hand kept on the hilt (sword turns to meet it)
- [x] Skills (Judgement, Whirlwind, Leap Slam) and Death on two-handed generated clips
- [ ] Per-weapon movesets when weapon classes land (research → generate → measure, see COMBAT_SYSTEM.md)
- [ ] Whirlwind: a real looping spin clip (now a held pose turned by code)
- [x] Phone: portrait view widened; buttons checked in landscape, portrait and after turning the phone
- [x] Skills on two-handed clips: Overhead Slash, Whirlwind, Leap Slam, Execution (done 2026-12-11 with MG Judge / Whirl / Leap / Death)
- [x] Left hand pinned to the hilt (two-bone IK) for the two-handed clips (2026-12-10, hourly tick)
- [x] Light hit: only the first snap of the clip plays (0.2 s), then back to guard
- [ ] Backhand (second strike): less spin
- [ ] Walk state for a half-pushed stick. Blocked: `MG Walk` is a wary creep at 0.33 m/s planted-foot speed (`tools/qa/gwalkfoot.js`; run 3.04 m/s) and its loop jumps 15 cm; a half-pushed stick moves at about 2 m/s, so it would need 6x playback. Needs one new generated walk clip (420 credits, asked in the DM 2026-12-11)
- [ ] Enemy motion pass with the same pipeline (templar, paladin, boss share the hero's retarget path)
- [x] Weapon system foundation: weapon kind on items (mace, scythe), model on the sword joint, per-kind move table (2026-12-11, user DM 20:24)
- [ ] More weapon kinds (one-handed sword + shield, axe, spear) and per-kind skill/dodge variants
- [x] Armour and weapons change the look: finish per rarity on each part, tabard per cuirass, blade shape per weapon kind (2026-12-11, user DM 20:20)
- [ ] Gear look 2: helmet shapes per helm kind (horns, crown, crest), pauldrons; check on a real phone
- [x] Mid-bosses between the boss waves: 구울 군주 (pounce, pack), 피의 수도원장 (volleys, blink, raised dead, ring of fire), 고대 처형인 (charge, execution) (2026-12-11, user DM 20:08)
- [x] New enemy kind with its own model and moves: 종지기 bell-ringer (support: tolls quicken foes, raises ghouls), Magnific/Meshy model + rig + 5 clips (2026-12-11, user DM 20:08)
- [x] Second new enemy kind: 묘지 파수병 grave warden (tower shield blocks light blows from the front; side/back hits land, the heavy third strike breaks the guard; shield bash) (2026-12-11, user DM 20:08)
- [x] Third new enemy kind: 시체 포식자 corpse-eater (crawls, dives, eats the dead to heal and grow) (2026-12-11, user DM 20:08)
- [x] Balance probe with the bell-ringer, the grave warden and the corpse-eater in the waves (2026-12-11 23:2x: 0 deaths to wave 18, lowest health 33 %; no change)
- [x] Hero death: legs squashed (kneeling in mid-air with the greaves pinched, knees bent sideways lying down) - corrected in code (2026-12-11, user DM 22:18/22:23)
- [ ] Hero death 2: if the kneel still looks crushed on a phone, generate a new death clip that falls without sitting on the heels (~420-840 credits)
- [x] Balance pass measured with `tools/qa/gbalance.js` (2026-12-11): enemy health and damage grow with the wave, smaller boss waves, item level fixed
- [x] Bag on phones: item card with equip/drop/close, shop card with sell; upgrade arrows and "best gear" (2026-12-11, user DM 17:19, 20:18)
- [ ] Skill convenience: recommended next point, reset cost shown, one-tap learn on phones
- [x] Skill learn "restarts the game" (DM 12-11 23:29): reload mid-play resumes the saved game; no 3D drawing behind full-screen menus; no resolution climb while paused (12-12)
- [ ] Confirm on a real iPhone that the reload no longer happens when learning skills; if it still does, cut texture memory further
- [x] Phone HUD overlaps (DM 23:35 screenshot): boss bar, buffs, banner, level-up text laid out for portrait and landscape (12-12)
- [x] Menu structure (DM 23:29): own skill button on phones, menu grouped 모험 / 시스템 (12-12)
- [x] Menu stage 2: tabs across the hero screens (character / bag / skills / quests / map) to move between them without the menu (12-12 00:4x)
- [ ] Cleaner UI options: research examples and present several (user DM 17:15)
- [ ] Phone: panel text size in portrait; check on a real phone

## Combat overhaul (user DM 2026-12-11 01:33, tracking `DARK_FANTASY_COMBAT_OVERHAUL.md`)
- [x] Research commercial ARPG combat into `DARK_FANTASY_COMBAT_RESEARCH.md` (sources, per-topic application, priorities)
- [x] Boss arrival freeze: persistent boss light (light count never changes), whole-scene warm-up draw, apostate fade form drawn (9.6 s → no hitch, measured)
- [x] Wave-start 125–143 ms frame: no longer reproduces (12-11 09:30, `gwavestart.js`, 6 wave starts at 15–32 ms; most likely removed by the whole-scene warm-up of the boss fix)
- [ ] The ~200 ms gaps in combat (2–3 per 1–3 min, PC and phone mode): not game code (no long task, no long animation frame, no new shader), not in an idle game; GPU-process side, mostly the first minutes, often with new textures/geometry. Next: warm loot / sigil / decal / damage-number draws at load and re-measure several 3-minute runs (`glongframes.js`)
- [x] Tempo pass 1: wind-up openings skipped (c0), pace 0.8 removed, chain/move windows, slam recovery capped, run 5.0 m/s (hits 0.38/0.93/1.65 s)
- [x] Skill transitions and cast times (12-11 07:20: 0.3 s input queue, roll/skill/attack/run cancel windows out of strikes and skills, Judgement contact 0.72 → 0.62 s; `gcancel.js`)
- [x] Localised hit stop (attacker slowed, victim frozen; world keeps running), one per swing, scaled down with many targets
- [x] Camera shake as trauma² with rotation noise (checked 12-11 06:20: already shake² noise + directional spring + horizon roll; light strike 0.32, slam 0.75)
- [x] Enemy hit reactions: impact = force × damage against an ordinary strike / (weight × poise) → light (0.3 s, short shove), stagger (0.55 s), hurled (0.85 s, leaning far over, dust); shove and trunk twist follow the blade's travel; knight and boss barely move
- [x] Knock-down for the hurled tier: ghoul and templar fall, lie and get up (12-11 08:20, existing clips, no credits; knight and apostate keep the stagger)
- [x] Greatsword combo rebuilt as posed strikes (user DM 03:01: long-reaching wide cuts like the two reference GIFs, action, weight and speed): wide arcs at full reach, wrists cocked at the top, trunk and hips turn with the blade, the front foot steps in and plants on the impact, each cut starts where the last ended (hits 0.30 / 0.75 / 1.35 s). 6 regenerated clips (2,520 credits) tried first and rejected (hips spin 150°, blade close to the body, slam collapses to the floor)
- [x] Slash marks, sparks, blood and floor stains follow the blade's travel (12-11 06:20)
- [ ] Combo follow-ups: watch it in play for wrist twist and foot sliding
- [x] Arms at full reach at contact (12-11 11:00, user chat): 3-hit combo right arm 8/52/31 → 96 % of arm length, Whirl both arms 65/67 → 86–99/96–97 % (`gextend.js`)
- [x] Judgement contact pose, Leap landing strike, death screen timing; knees no longer fold inward in a deep lunge (12-11 12:00, `glegs.js`)
- [x] Ground-impact effects rebuilt with a textured fracture decal, a stone-fragment atlas and ribbon sparks; slash trail as a crescent (12-11 12:20)
- [x] Both arms fully straight at contact, lean from the waist, narrower stance (12-11 12:20, `gextend.js`, `glegs.js`)
- [x] Black dashed lines beside the Judgement pillars (NaN in the pillar shader) and the apostate's cut floor glow (12-11 12:20)
- [x] Camera view button on the HUD, desktop and touch (12-11 12:20)
- [ ] HUD, skill buttons and system panels: polish so they do not look generated (user chat 12-11)
- [x] Title: forged wordmark in place of the lettering, without the painted key art (user chat 12-11)
- [x] Whole-game review pass 1 (12-11 13:00): autopilot stuck on props, ground-cut floor glows (elite aura, loot), NaN dots on item beams, labels over the HUD, boss cutscene on every retry
- [x] Combo strikes finish their follow-through before the next one; firmer hit stop; landscape re-fit (12-11 13:10, user DM)
- [ ] Check the landscape fit on a real phone (user DM 12-11)
- [x] Loot labels as small frameless text (user Slack DM 12-11 13:05; done 13:30)
- [x] iPhone page killed by Safari (canvas re-created over and over by the landscape fit) fixed (user Slack DM 12-11 13:51; 14:1x). Confirm on the user's iPhone
- [x] iPhone: picture filling only a corner in landscape; page restarting during play (GPU memory growing without end: damage-number textures, dead enemies' bone textures) (user Slack DM 12-11 14:39–14:56; 15:50). Confirm on the user's iPhone
- [x] Next-wave banner small and high (DM 14:39), no reload when returning to the title (DM 14:48), Maximum resolution setting (DM 14:53) (16:20)
- [x] Korean text and a fitting Korean font, OFL only (DM 14:53, 17:19): ~450 strings, Nanum Myeongjo subset (19:30)
- [x] Items in old saves keep their English names (names are made when an item drops): renamed on load (18:55, `koName`, from the item's id, the drop stream untouched)
- [x] Phone portrait: full-width scrolling panels, stacked two-column panels, message line above the buttons (20:00)
- [x] UI and skill buttons as painted art (DM 14:48, 17:12 "put them in, lay the buttons out nicely, smaller top buttons"): six painted buttons, bar/level/menu frames, arc layout on phones (17:40)
- [x] No page zoom while playing on iPhone (DM 17:43): gesture events, multi-finger moves and off-button double taps cancelled, zoom snaps back (18:10)
- [x] Pressed / in use / cooldown shown on the buttons, wider button spacing (DM 17:44) (18:10)
- [ ] Painted panel frame (inventory, character, skills, settings) from the same sheet; cleaner, more intuitive UI options after researching examples (DM 17:15)
- [ ] Game balancing pass; inventory and skill convenience features; portrait layout pass; everything in Korean (DM 17:19)
- [x] Memory map at load (GPU process 1,033–1,057 MB on a 3x phone, textures ≈ 340 MB); merged duplicate textures; decoded copies released; lost GPU context handled (16:40–17:10)
- [x] KTX2 / Basis UASTC textures for the phone models (assets/k/), 177 of 222 texture uses; GPU process -26 % in the 3x phone test (18:50)
- [ ] KTX2 follow-ups: desktop set (assets/ full-size) if wanted; terrain WebP textures (tex/*_1k) not converted yet; phone download grew 23 → 55 MB
- [ ] Quality-preserving optimisation with before/after numbers (DM 14:54, 15:03 directive): baseline on one scene and camera, FPS avg and 1 % low, frame time, memory, draw calls, before/after pictures
- [ ] Whole-game review pass 2: menus and panels one by one, phone layout in play, a full run by hand-driven inputs
- [x] Whirlwind rebuilt as a posed spin: coil back to the left, unwind into the first cut, 2.2 turns/s with the blade level at full reach, chest ahead of the hips, feet stepping round, brake with the blade carrying on; each body cut when the blade passes it (once a turn, 0.3 s cooldown) instead of everyone in reach on a timer; last cut hits all
- [x] Hit sounds layered by weight and material, no immediate repeats, voice cap
- [ ] Magnific visual pass (enemy surfaces, hit and blood textures, weapon material) where it measurably helps
- [ ] Walk clip for a half-pushed stick (420 credits, now inside the overhaul budget)
- [ ] Repeated playtests, before/after video, HTML report in 11 parts

## Motion pass follow-ups (2026-12-10)

- [x] Run stride, attack timing, thrust third strike, key handling, close camera
- [x] Templar shield and fists (templar, knight, boss); floor circles removed
- [x] Offline single-file build
- [x] Templar sword grip: hand on the hilt in every clip (`POSE_GRIP`)
- [ ] Templar: blade still crosses his own shield for a few frames in both attacks; Attack1 bends him double and turns his back in recovery (authored clip)
- [x] Fireballs from left and right, longer tail, calmer core (2026-12-10 evening; brightness kept low because the user found the light too strong)
- [x] Shader stutter during play removed; static prop matrices frozen; darker dust
- [x] Two long frames about 1 s after play starts (0.5 s and 0.9 s): the first big garbage collection of loading leftovers (~33 MB); the loading cover now holds up to 1.5 s for it when play starts at once (12-12 12:05)
- [x] Ambient-occlusion pass re-fetches its override program per object type (about 0.8 ms a frame): it also redrew the whole shadow map; now one normal material per mesh kind and no shadow redraw, render CPU 6.9 -> 5.3 ms; three mid-fight shader compiles (chain, choir shells, shadow depth) moved to the warm-up (12-12 12:41)
- [ ] Ask whether the Fireball FX reference page is the user's own work

## From the systems audit (2026-12-10 night), open
- [x] King's Blessing is lost on reload (buffs are not saved): its time left is saved and restored (12-12 12:55)
- [x] Enemy damage never scales with the wave (only count and life do): enemies already did (WAVE_DMG); the bombardment now grows at half their rate (12-12 14:21)
- [x] Discarding an item by dragging it out has no confirmation; no buy-back at the shop: rare and better items now ask first, both ways of dropping (12-12 13:20); buy-back not added
- [x] Interface scale 120 % at 1280x720: life numbers slide under the action bar; toast draws behind an open panel: size cut only as far as the bottom row needs; toast above the panels (12-12 13:56)
- [x] Short window at 120 %: the open bag covers the menu buttons (X and Esc still close it): the bag now fits above them (12-12 14:51); left: the hover XP label ends 1 px below a 1080p screen at 130 %
- [x] Leap landing flash was a large white blob (2026-12-11: landing glow, sparks, light and flames toned down; big hit flashes capped at two per frame)
- [x] (12-12 11:26: one pillar per knot of targets within 1.6 m, wider, every target still hit as before; strike 2 measured landing on the frame its blade passes closest, already fixed by the 12-11 posed swings) Judgement pillars merge with many enemies close; second basic strike registers late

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
- [x] Slow motion on the last kill of a wave (0.55 s). Heavy blows get an impact frame and a camera roll instead.
- [ ] Boss kill: confirm its slow motion (not re-checked on 2026-12-10).
- [x] Camera direction (2026-12-10): sway with sideways movement, pull-back at wave start and on the leap, roll on heavy impacts, field of view with speed.

## Phase 3f — UI reskin (HUD and every menu)

- [x] `ui.css` material kit: wrought-iron frame borders (CSS or SVG), leather panel texture (procedural canvas), parchment for quest, dialogue and credits text, red sigil accents, wax-seal buttons.
- [x] HUD redesigned (2026-12-10): life and resource bars with a level plate (the globes are gone), square skill tiles with key tabs, iron-plate menu buttons, quest tracker, minimap plate, boss bar with phase ticks, touch layout with buttons of 56 px or more. 39 UI checks pass.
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

- [x] `__dbg.perf()` at high and low quality recorded in PROGRESS (2026-12-10): 3.3–4.5 M triangles on desktop (was 5.5–6.6 M), 0.6–1.0 M on phones. Scatter culling and light shadow copies for the pines are in.
- [ ] Texture budget not re-checked. Static shadow map cache not done (the shadow pass is about 1.8 M triangles).
- [x] Full playthrough: waves → boss → victory; every panel and button; settings persistence; 0 errors. Final screenshot set in `game/screens/`.
- [x] Publish the artifact and commit.

## Phase 3j — Screen-quality pass (2026-12-10)

- [x] Sharper picture: pixel ratio up to 2, 4x multisampling on the scene target, sharpening, anisotropic filtering, own resolution scaler, frame-rate readout.
- [x] Pose layer: spring hit reactions on all six rigs, shoulder roll with tuck, hand-driven attack timing.
- [x] Fire system (flame sprites, cinders, ray-marched fireball, blast, heat haze) used by every burning effect.
- [x] Fireball bombardment from every side, with a landing marker.
- [x] Bigger waves in packs, attack tokens, speed tuning.
- [x] Screenshot QA of every skill, the fireball, the boss and the level-up; visual bugs found and fixed (black screen on Judgement, heat wobble, white-outs, smoke and sprites cut by the floor, a fireball passing the lens, the level-up wash-out).
- [x] Published and committed.
- [ ] Play it on a real phone and a real 1440p monitor and tune from that.
- [ ] Ask the user whether the "Fireball FX" reference page is their own work. It has no licence, so nothing was taken from it; if it is theirs, its shader could be used directly.
- [ ] Replace the procedural roll and hit reactions with authored clips if clips with a usable licence turn up.
- [ ] Remove the unused `orbs` code.
- [x] Thin out stacked damage numbers on area hits (lanes, 2026-12-10 evening).

## Phase 4/5

- [ ] Stage 2 only after Stage 1 is final.

## AAA evolution (user DM 2026-12-12 00:38), order from DARK_FANTASY_AAA_DIAGNOSIS.md §22
- [x] Step 1: whole-project diagnosis report (12-12 01:xx)
- [x] P1 combat foundation repair (12-12 01:xx): code inside comments (tpl 999, 1495, 1500), mace strike-1 heavy flag, combo wraps after strike 3, hurt world-freeze only on big hits
- [x] P2 (12-12 02:xx) blade sweep = hit detection for basic strikes
- [x] P3 (12-12 03:xx) dodge cost: 2 roll charges, i-frames 0.3 s, HUD charges
- [x] (12-12 09시 50분: helmets, chest, gloves, boots all done) USER 12-12 01:51: armour and helmets change shape, not only colour: helmet models per helmet kind on the head bone, then rigid armour pieces (pauldrons, chest plate, gauntlets, greaves, cloak) per chest/glove/boot item (Magnific 3D, checked on screen)
- [x] (12-12 09시: helmets — 바서닛, 뿔 달린 면갑, 텅 빈 왕관 models on the head joint, 통투구 the knight's own; 3,960 credits) Helmet shapes per helmet kind
- [x] (12-12 09시 반: chest — 사슬 갑옷 mail cape, 납골당 갑옷 skull/vertebrae pauldrons, 성전기사 갑주 layered pauldrons with a red-cross cloth, on the chest joint; 판금 흉갑 the knight's own; 3,960 credits) Chest shapes per cuirass kind
- [x] (12-12 09시 50분: gloves — 강철 손아귀 spiked steel bracer, 뼈 주먹 bone bracer; boots — 무덤 장화 linen-wrapped grave boot cuff, 강철 각반 winged steel greave; on the forearm / shin joints of both sides, fitted by principal axes; 5,280 credits) Gloves and boots shapes
- [x] (12-12 09시 50분: done in three steps below) Armour shapes: rigid pieces per chest (사슬 갑옷, 판금 흉갑, 납골당 갑옷, 성전기사 갑주), gloves (건틀릿, 강철 손아귀, 뼈 주먹) and boots (사바톤, 무덤 장화, 강철 각반) kind — pauldrons and breastplate on the chest / shoulder joints, gauntlets on the forearms, greaves on the shins (Magnific 3D, checked on screen)
- [ ] P4 enemy warnings, recovery windows, ring slots
- [ ] P5 boss fairness: stagger gauge/break, whirl wind-up, floor warnings, new move per phase
- [ ] P6 scripted wave compositions, behaviour-based difficulty (cap HP/damage growth)
- [ ] P7 hit-reaction clips, light-hit stun rule, poise
- [ ] P8 readability and materials: rim light, metal IBL, LUT, vignette, combat text, fixed shadow camera
- [ ] P9 sound: positional, ducking, music (explore/combat/boss/stingers)
- [ ] P10 weapons: axe, spear, sword+shield, per-weapon dodge/skills
- [ ] P11 growth: skill-changing legendaries, affix tiers, tree choices, reroll
- [ ] P12 tech: load retry/two-stage load, instancing, phone light cap, GC/DOM writes, split files
- [ ] P13 animation clips: 3-strike combo, walk, turn in place
- [ ] Ask the user for a real-iPhone `?fps` screenshot

## WEAPON MASTERY (user DM 12-12 02:37 + 02:47; replaces the old 'more weapon kinds' item)
- [ ] Phone reloads (iPhone 14 Pro): the resume line now says which reload it was (그래픽 회수 / 사파리) with wave, boss fight and enemies; act on what the user reports (GPU: cut render-target / texture memory on phones; Safari: cut the page's memory)
- [~] W1 grip sockets per weapon (hero done 12-12: per-weapon GRIP data, mirrored left hand, finger wrap, scythe side grip removed, scythe trail on its point; enemy grips checked OK; feet sinking fixed 12-12 04시: toes follow the posed foot, ground contact for every character): handle position and length, both hands' places and spacing, wrist angle, fingers wrapped; scythe without the middle handle (long snath held two-handed); hands stay on the grip through every swing and skill (frame checks, several camera angles). Enemy weapon grips checked the same way. Feet sinking into the floor fixed.
- [x] W2 stance per weapon (12-12 04시 반: mace shoulder rest, scythe slanted high port, greatsword middle guard; standing only — a per-weapon run carry is left for later)
- [x] (12-12 05시: WPHYS kb / blow / hit stop / camera / turn / sound pitch / blunt vs deep cuts; swing timings were already per weapon) W3 physical values per weapon (weight, length, centre of mass, turning inertia, acceleration, deceleration, impact energy, recoil, reach, recovery) wired to the posed swing timing, hit stop, knock-back, stagger, sound and effects
- [~] (12-12 05시 반 done: unique mechanic each — greatsword momentum, mace sunder + shield break, scythe reap; left: per-weapon combo chains, new weapons) W4 per-weapon combo and one unique mechanic each (mace: breaks guards and armour; scythe: drags enemies in; greatsword: ...); new weapons (axe, spear, sword and shield, twin blades) on the same data
- [x] (12-12 06시: execute / riposte / punish by context on the same button; hold-to-charge left out because holding already chains the combo — ask the user) W5 heavy / charge attacks without extra buttons: hold attack to charge, a heavy finisher by context (staggered target, end of the chain)
- [x] (12-12 06시 반: whirl and leap carry the weapon's weight and mechanic — mace cracks, scythe drags in; armour sound by weapon; swap motion with embers, ring and stance ease-in) W6 per-weapon skills, hit sounds by weapon and material, equip / swap motion
- [ ] Phone crash follow-up: waiting for the user's phone model and when it closes (asked 03:4x)
- [x] (12-12 07시: 6 styles x 8 screens, 48 Magnific mockups, page DARK_FANTASY_REPORTS/2026-12-12/ui_styles/; waiting for the user's pick) UI style proposals (research + Magnific, HTML page)
- [x] (12-12 07:20) 6-hour report page DARK_FANTASY_REPORTS/2026-12-12/0720.html; next one due about 13:20
- [ ] Apply the chosen UI style: 9-slice frame pieces, 12 skill icons + 6 rarity frames in one style, OFL serif for titles, inventory as one wide panel, settings with vertical tabs + accessibility, HUD and mobile buttons; every button verified on PC and phone
- [ ] Queue: new grotesque monsters with their own attacks (Magnific 3D), armour / helmet shapes
- [x] (12-12 08시: 부푼 망자 — slam, swell-and-burst, bursts on death, bile pool and debuff; 4,140 credits) First new grotesque monster
- [ ] Next grotesque monsters: a chain flagellant that drags the hero in, then others with their own attacks; armour / helmet shapes
- [x] (12-12 08시 반: 사슬 고행자 — hooked chain that drags the hero in (roll to dodge or snap it), flail lash, self-whipping frenzy; 4,680 credits) Second grotesque monster
- [ ] More grotesque monsters (ideas: a crawling choir of fused bodies that screams to stun, a gravedigger that buries the hero's feet, a hanged thing that drops from above); armour / helmet shapes
- [x] (12-12 10시: 합창하는 살덩이 — a chord of screams that stuns the hero within 7.5 m (roll through, step out, or hurt it 12 % during the breath to choke it off), a two-armed clawing grab; 4,140 credits) Third grotesque monster
- [ ] More grotesque monsters (ideas: a gravedigger that buries the hero's feet, a hanged thing that drops from above)
- [x] (12-12 10:32: 무덤 파는 자 — flung grave dirt buries the hero's feet 1.8 s (roll away from where it lands; roll presses struggle out faster), calls two buried dead once below half health, an overhead spade blow; 4,680 credits) Fourth grotesque monster
- [ ] More grotesque monsters (ideas: a hanged thing that drops from above)
- [x] (12-12 11:07: 목매단 것 — hangs out of reach over the hero's head and drifts after him, shudders and drops on him (roll away during the shudder), knocked down 0.9 s, a throttling lunge on the ground, hauled back up once below 40 %; 4,160 credits) Fifth grotesque monster
- [ ] More grotesque monsters if wanted (ideas: a swarm of crawling hands, a weeping penitent that mirrors the hero's attacks)

## User DM 2026-12-12 14:59-15:02
- [x] Armour looks twisted and driven into the body: chest mantles skinned to the skeleton and refitted (15:55). Left: bone mantle's back reads as a leather patch.
- [x] Scythe swings with its back: blade turned to lead the cut (15:55)
- [x] (16:25) Title gallery: view-only mode from the title screen — the hero with every armour kind (helmet, chest, gloves, boots, weapon) and his actions, the monsters and their attacks / moves, orbit camera
- [x] (18:20, user 17:50) Armour still looked stuck on: the knight's own vambraces / greaves / collarbone plates hidden under other kinds, vambraces and greaves turned end for end and fitted snug, chest plate tinted per kind. The bone mantle's back (a leather hood) cut away 18:25.
- [x] (18:35, user 18:13) Helmets looked smaller than the head: all four 1.3x (too big; 19:10, user 18:59: refitted one by one to helmet width 0.52 of the shoulder span). (19:40, user 19:15: crown lifted 6 cm, it sank behind the back plate.) Armour assets sheet sent. Waiting: the user's answer on full cuirass models per chest kind (Magnific, about 4-5k credits) to replace the shared base plate.
- [x] (20:50, user 20:34 "a new game starts in something odd": the starter chest is 사슬 갑옷, so the trial was everyone's first look; reverted to the mail cape) (18:50, user 18:17 "try a few first") 사슬 갑옷 as a whole torso replacing the plate (trial). Waiting: the user's verdict; if good, the same for 납골당 갑옷 (rib-cage cuirass) and 성전기사 갑주 (plate under a white surcoat), about 1,300 credits each. If not, back to the mantle (c_mail is still in assets).
- [x] (18:50, user 18:45) Front-view sheet of every armour piece worn (81_armour_front.jpg).
- [x] (20:50, user 20:05) Back of the head driven into the body: neck 50 % longer, back plate collar lowered behind the head (84_nape.jpg).
- [x] (21:50, user 20:50 "armour worse than our base armour has no reason to exist") Cut: 사슬 갑옷 mail cape, 납골당 bone mantle, 성전기사 mantle, 뼈 주먹 bracers and 무덤 장화 cuffs no longer worn; those kinds show the knight's own pieces, tinted. Kept: 강철 손아귀, 강철 각반, the three helmets (86_armour_cut.jpg).
- [x] (21:50, user 20:52 "helmets still a bit big") Helmet width / shoulder span 0.52 -> 0.47, each helmet on its own (`?helmr=` to try others; 87_helmet_size.jpg).
- [x] (21:50, user 20:54) Head turned away during scythe swings: head held within 30 deg of where it looks standing (92 -> 37 deg on strike 3; 88_scythe_head.jpg). Left: 심판 (skill pose) not limited yet, head up to ~55 deg.
- [x] (21:50, user 21:08 "legs bent like that, audit everything") Leg audit of every monster and hero clip (`tools/qa/gpose.js`) and a leg fixer for monsters (knee kept to the front, airborne knee folded at most 75 deg (40 behind the hip), foot within 50 deg of facing; 89_legs.jpg).
- [ ] Hero legs: the audit flags crouched / rolling frames only (checked on pictures); revisit if the user sees a bad hero leg.
- [ ] UI style A (wrought-iron frames) + E (cathedral-window skill icons), the user chose the recommendation
  - [x] (22:15) Step 1: iron frame on every panel, the item sheet and tooltips; iron plate buttons; stained-glass action buttons (6) and skill tree (12); thinner frame on phones (90_ui_ae.jpg, 91_ui_ae_phone.jpg)
  - [x] (22:30) Step 2: the bag as one wide panel (equipment and figure · stats the gear gives · bag), stacked when a phone is upright (92_bag_wide.jpg)
  - [x] (22:45) Step 3: settings in side tabs (소리 / 화면 / 전투 표시 / 접근성; there are no key settings yet, so no controls tab), rarity frames on item cells (4 rarities, not 6) (93_settings_rarity.jpg)
  - [ ] Optional: title menu on an iron plate
  - [x] Step 4 (user 22:21): painted panel interiors in place of the CSS gradients
    - [x] (12-13 02:56) done: painted iron panel tile under every panel (102_panel_texture.jpg)
- [x] (12-13 06:15) Greatsword pose pops (K8): chained-strike body pop, blade flip back to the guard, Whirl sink step — fixed, R25 pops none (114_pop_fix.jpg). 06:47 mace / scythe pops fixed too (all weapons, no pops). 07:00 K4 left hand after a hit fixed. Left for the swing rework: Whirl end hold 0.15 s, Leap landing drop (32 cm a frame).
- [ ] (12-13 K9) Enemy body pops: eater fixed 07:32; knight Attack1/2 + generic melee warp fixed 08:25 (pose-travel warp, hc, amp rate limit). 08:44 also attack-start eased cross-fade, float rise, hanged drop. 09:55: clip-switch pops fixed (chase walk/idle carry blend, enemy ground lift eased). 10:10: knight/exec Attack3 recovery fixed (end 0.93, AMP fades in recovery). 10:38: warden fixed (AMP taper). 10:56: hanged Hang loop ping-pong. All 16 kinds 0 in genemypop. K9 done pending user look. Done = `genemypop.js` all 0 + side/front photos + `gatk.js` last-0.15 s travel not lower
- [x] (12-13 03:13, user 02:56 photo) Hero stuck by the ossuary altar: narrow gaps sealed, push-out repeated, unstick fallback (103_altar_trap.jpg)
- [x] (23:25) Knock-back cut (greatsword strike 3 3.0 -> 1.7 m, mace 1.45 -> 1.15 m), fireballs cut to about a quarter, boss waves rotate four bosses (user 22:23, 22:55)
- [x] (23:50) Gallery 피격 sat in the air after a strike / leap: strike pose weight now reset when the gallery puts him back (user 23:14)
- [x] (12-13 00:27) Templar walk / strikes / fall replaced with new generated clips; knee forward in every in-play frame; blade lined up with the forearm at impact (user 23:12-23:13)
- [x] (12-13 00:45) Scythe strike 2 snap in the gallery (my 23:50 swK reset): swK now fades in the gallery (user 00:00)
- [x] (12-13 00:58) Gravedigger's spade bound rigidly to the hand (was skinned to the leg, stretched 4.7x) (user 00:40)
- [x] (12-13 01:35) Knock-back by weight class after researching other games (`DARK_FANTASY_KNOCKBACK_RESEARCH.md`): strike 3 about half as far, light strikes ~0.2 m, bosses x0.3, repeat shoves shorter (user 00:44)
- [x] (12-13 02:00) Enemy attacks pushed (research + spec `DARK_FANTASY_ENEMY_ATTACK_SPEC.md`): upper-body push 1.15-1.7, longer hold + faster snap for knight/eater/choir/hanged, hit-stop on a landed blow, ground-slam dust, wind-up glint, digger quick recovery, ghoul falls away (user 23:57, 00:38)
- [ ] Hanged thing's attack still limp (slow two-arm reach, 0.26 m in the last 0.15 s): a new clip per the spec (~420 credits) - ask/propose first
- [x] (12-13 02:10) Too much on screen (user 01:53): research `DARK_FANTASY_HUD_INFO_RESEARCH.md`; common enemy bars only 3.5 s after the last blow, monster tips once ever and one per 10 s, repeating event lines once, feed 4 lines, gold pickups merged
- [x] (12-13 02:40, user 12-12 23:02) Bone armour worn again: bone mantle as three rigid pieces (collar on the chest, a skull pauldron on each collarbone fitted to the knight's pauldron it replaces, turning 70 % with the upper arm); bone fists back (101_bone_armour.jpg)
- [ ] Bone pauldron mid-swing: the ribs of the raised arm's pauldron fan out under the arm (seen from the front); try a lower follow on the raise or trim the lowest ribs
- [x] (12-13 02:42, user 12-12 23:02) 4th weapon plan: dual swords (`DARK_FANTASY_DUAL_SWORD_PLAN.md`) sent
- [ ] Dual swords: build after the user's go-ahead (~5,500 credits: sword pair model + 7 clips)
- [ ] Optional: enemy bars for the targeted enemy only (a setting), if the fights still read busy
- [x] Ghoul knock-down uses a forward fall: now turned with the shove so it falls away from the hero (12-13 02:00)
- [ ] Hero 피격 end in a fight: left hand jumps up to 48 cm in one frame when it takes the handle again (seen 12-13 00:40, gscy2)
- [x] (12-13 03:55) Economy rebalanced after research (user 02:54): `DARK_FANTASY_ECONOMY_BALANCE.md`, 104_economy.jpg
- [ ] Economy follow-up: a gold sink worth wanting (upgrade / reroll an item), and an eye on deaths past wave 20 (soften late enemy health if it is too hard)
- [x] (12-13 03:55) Enemy weapons (user 02:35): templar's new arming sword, knight's sword held in every frame, spade faces joined to the foot removed (105_enemy_weapons.jpg)
- [ ] Other enemy weapons by the same check (warden cleaver, bellringer bell, flagellant chains) at the game camera
- [x] (12-13 03:55) Background music: the user's track (user 02:25), 음악 음량 setting
- [ ] Shield soldier legs (user 22:38): no reversed knee measured on screen; waiting for the moment / screenshot from the user
- [x] (12-13 04:20, user 03:51) 납골당 갑옷 back: bone backplate (spine, shoulder blades, ribs) fitted to the hunched back. Left: the lower ribs stand off the waist a little from the side.
- [x] (12-13 04:20, user 02:49) 목매단 것 new attack clip, measured against the enemy attack spec.
- [ ] (user 02:49 / 03:52) New whole-torso armours that look clearly different (not tints of the knight's plate) + a 4-piece set with a set bonus; concepts side by side first, fit checked front/side/back/game camera.
- [ ] (user 02:49) Dual swords (approved): per-clip spec, pair model, clips, combo.
- [ ] (12-13 11:18 K5) Phone draw calls peak 233 (> R20 210). Env alone ~118. Prop merge by material tried: no gain, reverted. 11:21: per-enemy draws 1 (knight 6, boss 15) -> merging them gains little; env 117-155 within 30 m is the bulk. Wait for real phone FPS (question 3) before cutting props / atlas work.
- [x] (12-13 11:33 K10, fixed 12:04) Not the hand leaving the weapon: the wrist tore (forearm end up to 33 cm from the palm, the bone the hand mesh follows) while swLo eased palm and arm apart. Arms now IK'd to the eased palm; max 0.8 cm. Game-camera/front/back photos checked 12:06 (128_wrist_views_*). 12:38: same fault in clip cross-fades (gs Judgement/Leap/roll/hit 15-19 cm) fixed with per-frame armsToPalms (129).
- [ ] (12-13 12:49 K11) Templar rig uses mixamorig bone names (possibly Mixamo auto-rig: rule forbids Mixamo-derived data). Waiting for the user: keep / re-rig ourselves in Blender / replace.
- [ ] (12-13 13:00 K12) Scythe slash trail follows the shaft top, not the blade (1 m off the blade tip; gs 0, mace 0.4 cm). Build candidates behind a query option and show side by side.
- [ ] (12-13 13:10 K12) Candidates built behind ?trailk=1|2 (drawing only; hit sweep unchanged). Waiting for the user's pick (question 9).
- [x] (12-13 13:25 K12 same kind) Leap trail followed the pommel on all weapons (tip picked by distance from a chest point at ground + 1.3 m); now the end farther from the right hand. `?trailold` = old.
- [ ] (12-13 13:29) Boss entrance cutscene: the boss holds its spawn pose, but other enemies walk in during it and are attacking 0.75 s after it ends (no damage: 4 s invulnerability). Ask the user whether to freeze them during the cutscene (question 10).
- [x] (12-13 13:47 K13) Weapon swap popped both hands 23-46 cm in one frame (stance weight zeroed; left grip spot changed at once). Now the old stance lets go first and the left hand slides over 0.3 s. `?swappop` = old. Not done: no draw/sheathe clip (master doc mentions a natural transition only).
- [ ] (12-13 13:55 K14) Camera: scenery (abbey ruin wall x 15 z -12.5, banners) hides the hero 3-6 % of a fight; nothing fades occluders. Candidates in 136 (fade occluder / silhouette / leave). Waiting question 11. Enemies within 7 m off screen 2.6 % (behind the hero, bottom edge / under HUD) - small, left.
- [x] (12-13 13:59) analysis.html refreshed for the 14:30 report (top summary box, status recount 21/77/4/16, unverified list).
- [x] (12-13 14:12 K13 same kind) Weapon swap mid-strike jumped the hands up to 1.2 m in a frame (ATK swapped under the running strike). A strike now keeps its own spec (`Pl.atkA`). Not checked: swap during skills.
- [x] (12-13 14:19) Weapon swap during skills (Judge, Whirl, Leap): no jumps caused by the swap (36 cases). Leap landing frame 8 m/s is there without a swap too.
- [ ] (12-13 14:49 K14) Close camera (V): foreground grass covers the hero (photo 138; transparent materials are not in the ray count), 27 % of enemies within 7 m off screen. Fold grass into the occluder fade once question 11 (DM 8) is answered.
- [x] (12-13 15:09 K15, user 14:51) Mace grip was a hollow coil (generated model) - leather core added in code (`fillMaceGrip`, `?macecoil` = old). Survey R34 ghollow.js: only the mace was a defect.
- [ ] (12-13 user 14:50-14:53) Queue: ② bone armour back hangs too low ③ boss Whirl arms ④ freeze others in boss entrance (Q10) ⑤ hidden-hero silhouette incl. grass (Q11 나) ⑥ scythe trail best (Q9) ⑦ enemy attack motions overall ⑧ 3 motion-shape changes + before/after (Q6) ⑨ greatsword finer (Q2) ⑩ templar Blender re-rig (Q8) ⑪ flashy armours + sets + rarity gold glow.
- [x] (12-13 15:27 K16, user 14:52) Bone armour back plate hung past the belt - height 0.75x about its top, top raised 2 % (`MANT_BACK_FIT[5]`, `?bklow` = old). Slot clash with the tight-pull thickness [4] caught by R22 and fixed. Next: ③ boss Whirl arms.
- [x] (12-21 10:55 K17, user 12-13 15:21) Gallery shows the motion of play: enemy blows, boss leap and whirl run through updateEnemy (shared starters atkGo/leapGo/whirlGo), hero run through updatePlayer, bare clips marked '클립'. R35 `ggalcmp.js`. `?galraw` = old.
- [ ] Gallery: special moves (bell, eater leap/feed, bloat swell, flagellant throw/whip, choir scream, digger fling/summon, hanged drop), hit reactions and deaths still bare clips; mid-bosses not listed; boss glow / cinders and the hero's hit-stop not shown.
- [ ] (12-21 11:01 K18, user 12-13 14:53 / 15:21 / 15:31) Armour sets: cuirass + pauldrons + back plate as ONE design replacing the knight's own plate (not laid on top); order ossuary -> templar -> mail -> new sets; rarity gold glow candidates. Spec: DARK_FANTASY_ARMOUR_SPEC.md. Research other games first (not done).
- [x] (12-21 11:48 K19, user 12-13 14:51) Forgotten Knight whirl: sword arm stretched out (22 deg below level), blade on outward (40 deg), sword let out 0.86 m so he holds the handle; tip 3.13 m out at 1.32 m (was 0.93 m at 2.74 m). Spin speed, hits, timing unchanged. R36 gbosswhirl.js. Not checked: real-time video, death or stagger mid-whirl.
- [ ] (K19 follow-up, part of 7) Boss Attack1/Attack2/Leap: sword tip reach against hit range (he holds the sword by the base of the blade in every clip).
- [ ] (12-21 11:58 K18 step 2) Ossuary set model `_qa/armour/s_bone_raw.glb`: look at it from front/side/back/top, cut the mannequin neck and base off, split torso / left pauldron / right pauldron, attach rigidly (torso on the chest joint, pauldrons on clavicle + upper arm), hide the knight's own cuirass and pauldrons (MANT_WHOLE + cutRegion), measure R22, compare with the present ossuary armour side by side; pauldron width within +15..35 % of the base.
- [ ] (12-21 12:07) FULL AUDIT (PROJECT_AUDIT_DIRECTIVE.md): work in the order of DARK_FANTASY_AUDIT.md section E; every item needs game-camera + close + front/side/back photos before it is marked passed. Open questions Q1 (replace the hero model?) and Q2 (attacks that do not exist yet / new buttons) are in section A.
- [ ] (12-21 17:10) Ossuary set behind `?boneset`: ask the user whether it becomes the default for kind 2 (figures 145, 146); finish the unverified checks (R25, GLB count, set-on regressions, phone, helmet vs collar D-006, raised-arm close-ups).
- [x] (12-21 17:16) Ossuary set is now the default for kind 2 (user "기본으로 바꿔"); old look with `?oldbone`. Still open: D-006 helmets vs collar, set-on gswingspec/gcancel/ggallery, raised-arm close-ups.

- (12-21 22:33) 사용자 아이폰 재시도 결과 대기(K20). 그래도 죽으면: (22:37 확인: 로딩 뒤 116 MB는 아직 안 치운 쓰레기 포함 — 강제 GC 뒤 58 MB, 실제로 붙든 큰 것은 형상 31·KTX 8 MB 등) GPU 쪽 줄이기(처음 해상도 낮추기, 셰이더 미리 컴파일 나눠 하기, 질감 크기).

- (12-22 03:44) 보고서 결정 8개 답 대기(세트 기본, 세트 효과 수치, swing2 기본, 보스 타격 시각, 성전기사·사슬·금빛, 폰 플레이). 남은 일: 간수·땅파기 새 클립(K21), 고행 주교 사슬 측정, 처형인 왼손 8.07 m/s, 철퇴·낫 swing2, 세트 아이콘, 세트가 게임 카메라에서 어둡게 읽힘.
- 12-22 19:40 (K23 남은 것) 공격 중 왼손 손목 105~154°: 왼손 주먹 돌리기가 poseGripL과 얽혀 튀는 원인 찾기 / 오른손 1타 끝 136° / d 2타 시작 오른손 14 m/s 튐.
- 12-22 20:50 위 항목 해결(lefthand.html). 남은 것: 2타 타격 1프레임 왼손 17 m/s, 오른손 2타 타격 97°, 머리 위 순간 팔 가림, `?stance=d` 손목(1타 위 오른손 127°).
- (12-22 21:54) 간수 내려찍기 끝(wardenAim). 다음: 무덤 파는 자 두 손 클립, 고행자 사슬 끝, 대검 2타 손, genemypop gwarden TypeError.
- (12-22 22:35) 무덤 파는 자 두 손 끝(digChop). 다음: 고행자 사슬 끝, 대검 2타 손.

- (12-22 23:0x) ② 고행자 사슬 끝. 남음: ④ 대검 2타 타격 왼손 1프레임·오른손 97°; gflag 단독 R44 0.63 m(기준 0.6).

- (12-22 23:2x) ④ 2타 왼손 끝. 남음: 오른손 2타 타격 비틀림 86°(원인 미확인), 3타 끝 오른손 꺾임 103°(gpalmfore s2@36), gflag R44 0.63 m.

- (12-22 23:3x) 간수 hc 1.24, genemypop 중간보스. 남음: 오른손 2타 비틀림(클립 손 놓임 추정), 3타 끝 오른손 꺾임 103°, gflag R44 0.63 m.

- (12-22 23:4x) 갤러리 중간 보스 추가. 남음: 갤러리 특수 동작을 게임 코드로(D-004), 보스 회전 속도(D-003).

- (12-22 23:5x) 결정 대기 추가: 보스 회전 속도 1.0 / 0.7 / 0.5 (`img/whirl_cmp.mp4`).

- (12-23 00:0x) 새 확인 거리: 내려친 뒤 적이 주인공에 겹치도록 붙음(무덤 파는 자 심함).
- (12-23 01:0x) D-007 끝. 다음 D-010 기사 들어올림·칼 튐 → D-009 → D-008 → D-011 → D-012.
- (12-23 01:2x) D-010 끝. 다음 D-009 → D-008 → D-011 → D-012.
- (12-23 01:4x) D-009 앞 절반 끝(공격 전 정지). 남음: 공격 뒤 굳음. 다음 D-008.
- (12-23 02:1x) 다음: 보스 회전 칼 뒤집힘, 구울 공격 뒤 굳음.
- (12-23 02:2x) 다음 후보: 보스 회전 몸 기울이기, 템플러, 부풀은 자.
- (12-23 03:2x) 쌍검 끝. 다음 후보: 폰 실제 플레이 확인, 쌍검 전용 스킬 모양, 장착 칸 이름. 그 뒤 밤샘 큐 ②③(사용자 결정 대기).
- (12-23 06:5x) 발 튐 고침. 남은 것: 디딘 발 미끄러짐 속도 재기(도구 판정 개선), 파수병 걷기 1.5~1.7 s 뒷정강이 끌림, 목매단 것 내려앉기 첫 프레임 무릎. 그다음 장부 C-4(맞는 반응), C-7, C-8.
- (12-23 07:1x) C-4 7종 확인·D-016 고침. 남은: C-4 나머지 6종(종지기·먹는 자·채찍질꾼·무덤 파는 자·목매단 것·배교자), C-7, C-8.

- 12-23 09:52 쌍검 팔 뻗기(DM 09:12): 베는 팔이 어깨에서 쭉 뻗음(팔꿈치 타격 순간 106~140°, 예전 32~75°), 몸통 비틀기·내딛기 키움, 쉬는 손 칼은 뒤로 수평. 스위치 ?dualarmold(전체 예전) ?dualhold=0(쉬는 손만 예전). 검사 R62. 보고서 2026-12-23 11절.
- 12-23 10:08 쌍검 추가: 공격 끝·타 사이 손 튐 수정(양손 0회, R63), 회오리에서 왼칼도 같이 돎. 팔꿈치 타격 순간 107~140°(목표 160° 미달).
- 12-23 10:25 C-8 주인공 소켓: 스킬 1·3 직전 오른손이 손잡이에서 떨어지던 1~2프레임 고침(D-019, `?skgripold`), 새 검사 R64. 다음 C-8 적 소켓·이벤트 동기.

## 12-23 (사용자 앱 채팅 10:31~11:21) 순서
- [x] 쌍검 동작 새로 만들기
- [x] 검을 제대로 안 쥐는 것 모두 고치기(주인공 네 무기, 무기 든 적)
- [ ] 주인공 전체: 이동·공격(대검·철퇴·낫)·구르기·피격 방향·쓰러짐
- [ ] 타격감: 멈춤·피와 힘 방향·카메라·휘두르기 소리 시점, 큰 적 사이에서 주인공이 보이게
- [ ] 몬스터: 공격·움직임·소리
- [ ] PC·모바일 최적화(화질 그대로)
- [ ] UI·UX
- [ ] 전체 점검
- 12-23 15:3x 주인공 전체 끝(K28~K31). 다음: 타격감 → 몬스터 → 최적화 → UI → 전체 점검. 남은 것: 두손 무기 스킬 1~3의 팔.
- 12-23 타격감 끝(K32). 다음: 몬스터(공격·움직임·소리) → 최적화 → UI → 전체 점검.
- 12-23 몬스터 끝(K33). 다음: PC·모바일 최적화 → UI → 전체 점검.

- 12-24 최적화 끝(K34). 다음: UI·조작 → 전체 점검.

- 12-24 UI·조작 끝(K35). 다음: 새로 만든 갑옷 적용(DM 20:32) → 전체 점검.

- 12-24 새 갑옷 적용 끝(K36). 다음: 게임 전체 점검.

- [x] 12-24 게임패드·화면 밖 적 표시·첫 조작 안내
- [ ] 전체 점검 계속: 실제 웨이브 진행(시작·중간·보스·죽음) 보고 흠 고치기

- (12-25 00:07) 보스 12종 완료. 다음: 새 보스 전용 모델 1~2종 검토.

- (12-25 01:10) 손목·쌍검 다리·죽는 동작 완료. 다음: 구르기 때 손, 새 보스 모델.

- (12-25 02:30) 낫 기본 공격을 K47 기준으로, K48 손목, 대검 구르기 왼손.

- (12-25 03:29) K48 낫 쓰러짐 손목(드묾), 대검·낫 구르기 왼손, 새 보스 모델.

- (12-25 03:57) 심판·도약 내려찍기 타격감(DM 03:44).

- (12-25 04:26) 심판·도약 끝. K53 쌍검 무릎 1°, K48, 새 보스 모델.

- (12-25 05:13) 두 스킬 동작 끝. 새 보스 밀랍의 성자, K48.

- (12-25 05:57) 밀랍의 성자 끝. 다음: 두 번째 새 보스, K48, 마지막 퀘스트 뒤, 전체 점검.

- (12-25 06:36) 마지막 퀘스트 뒤 끝. 다음: 전체 점검, 두 번째 새 보스, K48.

- (12-25 07:56) 스킬 중 다리 끝. 다음: 전체 점검, 두 번째 새 보스, K48.

- (12-25 08:49) 전체 점검 1차 끝. 다음: 2차(창 화면, 첫 5분), 두 번째 새 보스, K48.

- (12-25 10:13) 전체 점검 2차 끝. 다음: 새로고침 순간 메모리, 두 번째 새 보스, 소리, K48.

- (12-25 10:30) 소리 점검 끝. 다음: 두 번째 새 보스, K48.

- (12-25 11:33) 새장의 과부 끝. 다음: K48, 게임 전체 다듬기 계속.

- (12-25 12:37) K68·K69 끝. 다음 후보: K48, 무리에서 적끼리 겹침, 종지기가 5초 서 있는 것.

- (12-25 18:38) K70 끝. 다음 후보: K48, 전투를 다시 찍어 보고 흠 찾기.

- (12-25 20:00) K71~K74 끝. 다음 후보: K48, 다른 구역의 전투를 다시 찍어 보고 흠 찾기.

- (12-25 22:01) K75·K76 끝. 다음 후보: K48, 웨이브 17 이상과 다른 무기의 전투를 찍어 보고 흠 찾기.

- (12-25 23:03) K77 끝. 다음 후보: K48, 우두머리별로 싸움을 찍어 보고 흠 찾기.

- (12-26 00:37) K78·K79 끝. 다음 후보: K48, 보통 적 종류별로 찍어 보고 흠 찾기.

- (12-26 02:59) K80 끝. 다음 후보: K48, 우두머리도 R103 방식으로 재기.

- (12-26 03:57) K81·K82 끝. 다음: 모바일 UI 재배치, 배경 오브젝트 재배치.

- (12-26 04:32) K83 끝. 다음: 배경 오브젝트 재배치.

- (12-26 05:38) K84 끝. 다음: K48, 동쪽 빈터 디테일.

- (12-26 06:33) K85~K87 끝. 다음: K88, K48, 동쪽 빈터 디테일.

- (12-26 08:02) K88~K93 끝. 다음: K94, K48, 동쪽 빈터 디테일.

- (12-26 09:03) K94~K96 끝. 다음: K48, 동쪽 빈터 디테일, 철퇴·대검의 높은 물결.

- (12-26 09:55) K97~K99 끝. 다음: K48, 동쪽 빈터 디테일.

- (12-26 11:14) K100~K103 끝. 다음: K48, 높은 물결 전투를 다시 찍어 흠 찾기.

- (12-26 12:45) K104 끝. 다음: K48, 물결 전투를 다시 찍어 흠 찾기.

- (12-26 13:53) K105·K106 끝. 다음: K48, 물결 전투를 다시 찍어 흠 찾기.

- (12-26 15:19) K107·K108 끝. 다음: K48, 물결 전투를 다시 찍어 흠 찾기.

- (12-26 17:02) K109~K111 끝. 다음: 사용자의 묵직함 의견, K48.

- (12-26 18:59) K112 끝. 다음: K48, 사용자의 의견.

- (12-26 20:23) K113 끝. 다음: K114 사슬 철퇴와 새 무기들(DM 18:45), K48.

- (12-26 21:22) K114 끝. 다음: K115 다른 새 무기, K48.

- (12-26 22:02) K115 끝. 다음: 도끼의 심판·도약 전용 동작, 긴 찌르기 창, K48.

- (12-27 01:07) K116 끝. 다음: 도끼의 심판·도약, 창의 심판 전용 동작, 이름별 무기 모양, K48.

- (12-27 02:10) K118 끝. 다음: 철퇴·낫·쌍검의 이름별 모양, K48.

- (12-27 02:38) K119 끝. 다음: 도끼·창 회오리 전용 동작, K48.

- (12-27 05:19) K120~K123 끝. 다음: 1280×720 제목 메뉴·작은 글자, K48.

- (12-27 07:09) 제목 메뉴 겹침과 작은 글자(K124) 끝. 다음은 스트와 번갈아.

- (12-27 09:48) 무기 색과 갑옷(K125, K126) 끝. 다음은 활·석궁, 무기별 스킬, 모바일 최적화.

- (12-27 11:04) 활·석궁(K127) 끝. 다음은 무기별 스킬(K128), 모바일 최적화.

- (12-27 13:16) 무기별 스킬(K128), 모바일 최적화(K129) 끝. 다음은 전체 다듬기.

- (12-27 14:47) 바뀌는 밤(K130) 끝. 다음은 전체 다듬기.

- (12-27 17:01) K131 끝. 다음: 아이템·적 양 재고 조정, 팔기·정리 편의, 미니맵, 부서지는 비석.

- (12-27 18:29) K132 끝. 다음: 부서지는 비석.

- (12-27 20:02) K133 끝. 다음 후보: 돌기둥·관·난간도 부서지게, 스트와 번갈아.

- (12-27 20:59) K134·K135 끝. 다음: 스트 19:22 지시.

- (12-27 22:37) K136 끝. 다음: 활 쥔 팔과 모든 무기 자세 전수 조사.

- (12-27 23:11) K137 끝. 다음: [스트] 19:22 지시의 나머지.

- (12-28 02:28) K138 끝. 다음: [스트] 19:22 지시의 나머지. 애쉬: 맞는 순간과 활 시위 손의 짧은 겹침.

- (12-28 07:05) K139 끝. 다음: 활 기술 1·2의 짧은 겹침, 맞을 때 젖힘 크기(답 대기).

- (12-28 07:42) K140 끝. 다음: 스트 다듬기, 맞을 때 젖힘 크기(답 대기).

- (12-28 10:40) K141 끝. 다음: 스트 다듬기, 피해 숫자가 주인공을 가리는 것, 맞을 때 젖힘 크기(답 대기).

- (12-28 11:38) K142 끝. 다음: 스트 다듬기, gslam 기준, 맞을 때 젖힘 크기(답 대기).

- (12-28 12:57) K143·K144 끝. 다음: 스트 다듬기, gslam 기준, 맞을 때 젖힘 크기(답 대기).

- (12-28 14:03) K145 끝. 다음: 적이 많을 때 최적화.

- (12-28 15:00) K146·K147 끝. 다음: 스트 뛰는 동작.

- (12-28 15:27) K148 끝. 다음: 불꽃 스프라이트 묶어 그리기, 주인공 뼈 갱신 줄이기.

- (12-28 15:58) K149 끝. 다음: 오프닝 시네마틱과 타이틀.

- (12-28 16:33) K150 끝. 남은 후보: 플레이 중 하늘마다 안개 색도 맞추기(보이는 게 바뀌므로 먼저 물을 것).

- (12-28 17:27) K151 끝. 다음: 합성음, 십자군 병사, 오프닝 2판, 적 모션 전수 검수.

- (12-28 18:17) K152 끝. 다음: 타이틀 새 방향.

- (12-28 18:49) K153 끝. 다음: 십자군 새 모델(K154).

- (12-28 19:29) K154 끝. 다음: 타이틀 후보 3장 → 오프닝 2판 → 적 모션 전수 검수.

- (12-28 21:30) K155·K156 끝. 다음: K157 적 전부 동작 검수.

- (12-28 22:22) K157 끝. 다음: 스트 움직임·현실감 계속.

- (12-29 00:01) K158 끝. 다음: 두 게임 번갈아 다듬기.

- (12-29 01:23) K159 끝. 다음: K160 불빛에 묻히는 주인공.

- (12-29 01:59) K160 끝. 다음: 스트.

- (12-29 02:50) K161 끝. 다음: K162 피해 숫자.

- (12-29 03:12) K162 끝. 다음: K163 휴대폰 이름표.

- (12-29 03:37) K163 끝. 다음: 스트.

- (12-29 04:10) K164 끝. 다음: 스트.

- (12-29 05:05) K165 끝. 다음: 스트.

- (12-29 05:45) K166 끝. 다음: 스트와 번갈아.

- (12-29 06:52) K167 끝. 다음: 스트와 번갈아.

- (12-29 08:16) K168 끝. 다음: 스트와 번갈아.

- (12-29 09:38) K169 끝. 다음: 스트와 번갈아.

- (12-29 10:30) K170 끝. 다음: 스트와 번갈아.

- (12-29 11:28) K171 끝. 다음: 스트와 번갈아.

- (12-29 11:47) K172 끝. 다음: 스트와 번갈아.

- (12-29 12:29) K173 끝. 다음: 피해 숫자 겹침 살피기, 스트와 번갈아.

- (12-29 12:41) K174 끝. 다음: 스트 t46.

- (12-29 13:30) K175 끝. 다음: 스트 t47.

- (12-29 13:43) K176 끝. 다음: K177 구울 군주의 할퀸 자국.

- (12-29 13:55) K177 끝. 다음: 스트 t47.

- (12-29 14:21) K178 끝. 다음: 웨이브 11·18 사진.

- (12-29 14:47) K179 끝. 다음: 스트 t48.

- (12-29 15:46) K180 끝. 다음: 스트 t49.

- (12-29 16:38) K181 끝. 다음: 스트 t50, 애쉬 K182.

- (12-29 16:56) K182 끝. 다음: 스트 t50, 애쉬 K183.

- (12-29 18:06) K183 끝. 다음: 애쉬 K184, 스트 t51.

- (12-29 18:16) K184 끝. 다음: 스트 t51, 애쉬 K185.

- (12-29 18:53) K185 끝. 다음: 스트 t52, 애쉬 K186.

- (12-29 19:23) K186 끝. 다음: 스트 t52, 애쉬 K187.

- (12-29 20:58) K187 끝. 다음: 스트 t53, 애쉬 K188.

- (12-29 22:21) K188 끝. 다음: 스트 t54, 애쉬 K189(레벨 오름 표시).

- (12-29 23:18) K189 끝. 다음: 애쉬 K190(붉은 달 웨이브), 스트 t55.

- (12-30 00:02) K190 끝. 다음: 스트 t55, 애쉬 K191.

- (12-30 01:14) K191 끝. 다음: 스트 t56, 애쉬 K192.

- (12-30 01:48) K192 끝. 다음: 스트 t57, 애쉬 K193.

- (12-30 02:23) K193 끝. 다음: 스트 t57, 애쉬 K194.

- (12-30 03:09) K194 끝. 다음: 스트 t58, 애쉬 K195.

- (12-30 03:52) K195 끝. 다음: 스트 t58, 애쉬 K196.

- (12-30 04:36) K196 끝. 다음: 애쉬 K197, 스트 t59.

- (12-30 04:59) K197 끝. 다음: 스트 t59, 애쉬 K198.

- (12-30 05:38) K198 끝. 다음: 스트 t60, 애쉬 K199.

- (12-30 06:55) K199 끝. 다음: 스트 t62, 애쉬 K200.

- (12-30 07:42) K200 끝. 다음: 스트 t63, 애쉬 K201.

- (12-30 07:57) K201 끝. 다음: 스트 t63, 애쉬 K202.

- (12-30 08:28) K202 끝. 다음: 스트 t63, 애쉬 K203.

- (12-30 08:37) K203 끝. 다음: 스트 t63, 애쉬 K204.

- (12-30 09:04) K204 끝. 다음: 애쉬 K205, 스트 t64.

- (12-30 09:18) K205 끝. 다음: 애쉬 K206, 스트 t64.

- (12-30 09:53) K206 끝. 다음: 스트 t64, 애쉬 K207.

- (12-30 12:14) K207 끝. 다음: 스트 t65, 애쉬 K208.

- (12-30 13:05) K208 끝. 다음: 스트 t65, 애쉬 K209(gwhirlown 창 실패 원인).

- (12-30 16:04) K209 끝. 스트 끝. 다음: 애쉬 K210(gwhirlown 창 실패 원인).

- (12-30 16:30) K210 끝. 다음: K211 휴대폰 가로의 레벨 글 겹침.

- (12-30 17:03) K211 끝. 다음: K212 오프닝 이전 바지, K213 모바일 최적화.

- (12-30 23:12) K216 뒤 남은 것: 거인을 갤러리에 넣기, 실제 휴대폰에서 프레임 확인, 거인 전용 전리품·장부 항목(사용자에게 물어볼 것).
