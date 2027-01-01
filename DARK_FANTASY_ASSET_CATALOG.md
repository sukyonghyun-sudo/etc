# Ashen Vale — Asset Catalog (sources, licences, changes)

Every asset shipped in `game/assets/` is listed here. All allow commercial use, modification and redistribution.

- **Licences were verified** through the Sketchfab Data API (`license.label`) and Poly Haven on 2026-12-09.
- **Every CC BY asset** is credited in the in-game Credits panel (`game/src/ui.html`, `#p-cred`), with the note "Changes were made: models were re-meshed, compressed, re-coloured and re-animated for this game", plus a link to the CC BY 4.0 licence.
- **Sketchfab page URL:** `https://sketchfab.com/3d-models/<uid>`.

## Characters

| File | Title | Author | Licence | uid | Changes |
|---|---|---|---|---|---|
| chr2/warrior.glb (mesh) | Knight | sanyaork | CC BY 4.0 | 5a8eb53bbdee49b3906bf5decadb6c2b | **PLAYER (kept).** Retargeted to the Fikso animation set; sword re-skinned; meshopt and webp  Since 2026-12-11 worn gear recolours its parts and reshapes the blade in code (no new files) |
| chr2/warrior.glb (motion), chr3/* (motion) | Animated Warrior | Fikso | CC BY 4.0 | b554d2a933134a2788832982afae359e | Animation source for the player, templar, paladin and boss (world-space retarget) |
| chr2/heroanim.glb, m/chr2/heroanim.glb (motion only) | 14 hero clips: MG Idle, Run, Walk, Hit, Stagger, Roll, Stop, Atk1–3 (regenerated 2026-12-11), Judge, Whirl, Leap, Death (2026-12-11) | Generated with Magnific (Meshy text-to-motion, SMPL-H skeleton) on the user's Magnific Pro plan, 2026-12-10 and 2026-12-11 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference footage). Retargeted onto the hero rig with `tools/retarget_mg.mjs` + `cfgMG.json` (world-space delta, ground fix, loop closing, two-handed sword frame), resampled with gltf-transform. 4,200 credits (12-10) + 3,360 (12-11, 8 clips; one rejected) + 2,520 (12-11 03:10, 6 clips for the combo rework, none shipped: the strikes are posed in code) |
| chr3/temanim.glb, m/chr3/temanim.glb, k/chr3/temanim.glb (motion only) | 6 templar clips: TM Idle, TM Walk, TM Walk2 (spare), TM Attack1 (overhead diagonal cut), TM Attack2 (lunge thrust), TM Death (knees, then face down) | Generated with Magnific (Meshy text-to-motion, SMPL-H skeleton) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only. Retargeted onto the templar's own rig with `tools/retarget_mg.mjs` + `cfgTemMG.json` (plain mode: body tracks only; strikes trimmed and turned to face the target), resampled with gltf-transform. 2,520 credits (6 clips). Replaces the Fikso clips for Idle / Walk / Attack1 / Attack2 / Death in the game (`?tmold` shows the old set) |
| props/w_mace.glb, props/w_scythe.glb (+ m/, k/ 512 px copies) | Two-handed flanged mace, war scythe (player weapon kinds, 2026-12-11) | Generated with Magnific (concept image from our prompt, then image to 3D) on the user's Magnific Pro plan, 2026-12-11 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images). Optimised with gltf-transform (meshopt, webp 1024; phones 512). Hung on the greatsword joint in code. 5,190 credits (4 concept images 100 + two models 5,090) |
| chr3/bellringer.glb (+ m/ 512 px, k/ KTX2 copies) | 종지기 (bell-ringer) enemy: model, Meshy auto-rig (24 joints) and five clips Idle, Walk, Ring, Attack, Death (2026-12-11) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-11 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged onto one skeleton with `tools/mergeclips.mjs` (Idle/Walk/Ring/Attack in place), resampled, meshopt + webp 1024 (556 KB), phones 512 (487 KB, KTX2 746 KB). 4,140 credits (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600) |
| chr3/warden.glb (+ m/ 512 px, k/ KTX2 copies) | 묘지 파수병 (grave warden) enemy: model with tower shield and cleaver, Meshy auto-rig (24 joints) and five clips Idle, Walk, Bash, Attack, Death (2026-12-11) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-11 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged with `tools/mergeclips.mjs` (Death keeps root motion); shield bound rigidly to the left hand with `tools/rigidpart.mjs`; resampled, meshopt + webp 1024 (534 KB), phones 512 (449 KB, KTX2 702 KB). 4,140 credits (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600) |
| chr3/eater.glb (+ m/ 512 px, k/ KTX2 copies) | 시체 포식자 (corpse-eater) enemy: model, Meshy auto-rig (24 joints) and six clips Idle, Crawl, Leap, Attack, Feed, Death (2026-12-11) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-11 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged with `tools/mergeclips.mjs` (Death keeps root motion); resampled, meshopt + webp 1024 (509 KB), phones 512 (420 KB, KTX2 676 KB). Darkened in code. 4,680 credits (2 concept images 160, model 1,160, rig 120, 6 motions 2,520, applying them 720) |
| chr3/bloat.glb (+ m/ 512 px, k/ KTX2 copies) | 부푼 망자 (bloated dead) enemy: model, Meshy auto-rig (24 joints) and five clips Idle, Walk, Attack, Swell, Death (2026-12-12) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged with `tools/mergeclips.mjs` (Death keeps root motion); resampled, meshopt + webp 1024 (535 KB), phones 512 (479 KB, KTX2 743 KB). Tinted in code. 4,140 credits (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600) |
| chr3/flagellant.glb (+ m/ 512 px, k/ KTX2 copies) | 사슬 고행자 (chain flagellant) enemy: model, Meshy auto-rig (24 joints) and six clips Idle, Walk, Throw, Attack, Whip, Death (2026-12-12) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged with `tools/mergeclips.mjs` (Death keeps root motion); resampled, meshopt + webp 1024 (620 KB), phones 512 (542 KB, KTX2 799 KB). The thrown chain is drawn in code (no asset). Tinted in code. 4,680 credits (2 concept images 160, model 1,160, rig 120, 6 motions 2,520, applying them 720) |
| chr3/choir.glb (+ m/ 512 px, k/ KTX2 copies) | 합창하는 살덩이 (fused choir) enemy: model, Meshy auto-rig (24 joints) and five clips Idle, Walk, Attack, Scream, Death (2026-12-12) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged with `tools/mergeclips.mjs` (Death keeps root motion); resampled, meshopt + webp 1024 (701 KB), phones 512 (585 KB, KTX2 841 KB). The shells of sound are drawn in code (no asset); the scream is the game's own groan / roar / toll sounds pitched apart. Tinted in code. 4,140 credits (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600) |
| chr3/digger.glb (+ m/ 512 px, k/ KTX2 copies) | 무덤 파는 자 (gravedigger) enemy: model, Meshy auto-rig (24 joints) and six clips Idle, Walk, Attack, Fling, Summon, Death (2026-12-12) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged with `tools/mergeclips.mjs` (Death keeps root motion); resampled, meshopt + webp 1024 (519 KB), phones 512 (464 KB, KTX2 717 KB). The flung clods and the mound round the hero's feet are drawn in code (dodecahedrons, no asset). Tinted in code. 4,680 credits (2 concept images 160, model 1,160, rig 120, 6 motions 2,520, applying them 720) |
| chr3/hanged.glb (+ m/ 512 px, k/ KTX2 copies) | 목매단 것 (hanged thing) enemy: model, Meshy auto-rig (24 joints) and five clips Hang, Walk, Attack, Land, Death (2026-12-12) | Generated with Magnific (concept image from our prompt, Meshy image-to-3D, Meshy rig, Meshy text-to-motion applied to the rig) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images or footage). Clips merged with `tools/mergeclips.mjs` (Death keeps root motion); resampled, meshopt + webp 1024 (491 KB), phones 512 (405 KB, KTX2 670 KB). The rope it hangs from is drawn in code (a cylinder, no asset). Tinted in code. 4,140 credits (2 concept images 160, model 1,160, rig 120, 5 motions 2,100, applying them 600) |
| sfx/quake_0.mp3, sfx/quake_1.mp3 | A heavy blade breaking a stone floor, two takes (skills and the third strike, 2026-12-26) | Generated with Magnific (sound effects) on the user's Magnific Pro plan, 2026-12-26, from our own text prompt; cut and mastered with ffmpeg | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | 30 credits |
| sfx/creak_0.mp3, sfx/creak_1.mp3 | A hemp rope creaking under a hanging body, two takes (the hanged thing's warning, 2026-12-12) | Generated with Magnific (ElevenLabs sound effects) on the user's Magnific Pro plan, 2026-12-12, from our own text prompt; trimmed, faded and loudness-normalised with ffmpeg (mono 96 kbps) | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | 20 credits |
| props/h_bascinet.glb, props/h_horned.glb, props/h_crown.glb (+ m/ 512 px, k/ KTX2 copies) | Helmet models for the helmet kinds 바서닛, 뿔 달린 면갑, 텅 빈 왕관 (worn by the hero on the head joint) (2026-12-12) | Generated with Magnific (concept images from our prompts, two per kind, one picked; Meshy image-to-3D at 6,000 faces) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images). meshopt + webp 1024 (319 / 205 / 242 KB), phones 512 (178 / 131 / 145 KB), KTX2 (426 / 378 / 391 KB). Finish by rarity applied in code at 45 %. 3,960 credits (6 concept images 480, 3 models 3,480) |
| props/c_mail.glb, props/c_bone.glb, props/c_templar.glb (+ m/ 512 px, k/ KTX2 copies) | Mantle models for the cuirass kinds 사슬 갑옷 (mail cape), 납골당 갑옷 (skull and vertebrae pauldrons), 성전기사 갑주 (layered pauldrons, gorget, red-cross cloth) (worn by the hero on the chest joint) (2026-12-12) | Generated with Magnific (concept images from our prompts, two per kind, one picked; Meshy image-to-3D at 6,000 faces) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images). meshopt + webp 1024 (382 / 270 / 238 KB), phones 512 (178 / 169 / 147 KB), KTX2 (411 / 424 / 404 KB). Finish by rarity applied in code at 45 %. 3,960 credits (6 concept images 480, 3 models 3,480) |
| props/t_mail.glb (+ m/ 512 px, k/ KTX2 copies) | Whole-torso chest piece for 사슬 갑옷: mail shirt with short sleeves under a buckled brown leather vest and belt; replaces the knight's plate cuirass while worn (2026-12-12 18:50, trial) | Generated with Magnific (concept image from our prompt, one of two picked; Meshy image-to-3D at 8,000 faces) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompt only (no reference images). meshopt + webp 1024 (356 KB), phones 512 (185 KB), KTX2 (423 KB). 1,320 credits (2 concept images 160, 1 model 1,160). c_mail stays in assets, no longer loaded |
| props/g_steel.glb, props/g_bone.glb, props/b_grave.glb, props/b_steel.glb (+ m/ 512 px, k/ KTX2 copies) | Forearm bracers for the glove kinds 강철 손아귀 (spiked steel) and 뼈 주먹 (lashed bones), shin pieces for the boot kinds 무덤 장화 (linen-wrapped grave boot cuff) and 강철 각반 (winged steel greave) (worn by the hero on both forearm / shin joints) (2026-12-12) | Generated with Magnific (concept images from our prompts, two per kind, one picked; Meshy image-to-3D at 6,000 faces) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images). meshopt + webp 1024 (214 / 245 / 261 / 164 KB), phones 512 (116 / 138 / 140 / 99 KB), KTX2 (364 / 402 / 390 / 357 KB). Finish by rarity applied in code at 45 %. 5,280 credits (8 concept images 640, 4 models 4,640) |
| DARK_FANTASY_REPORTS/2026-12-12/ui_styles/img/*.jpg (report page only, not in the game) | 48 UI style concept mockups: 6 styles (단철, 성유물함, 납골당, 잉크와 재, 성당 창, 순례자 가죽) x 8 screens (HUD, inventory, skills, settings, icon kit, mobile, tooltips, title) (2026-12-12) | Generated with Magnific (Google Nano Banana 3 image model, 2k) on the user's Magnific Pro plan, 2026-12-12 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompts only (no reference images); prompts ask for an original interface and copy no existing game. Concept images for choosing a direction only: no piece is cropped into the game; the chosen style will be rebuilt as separate frame pieces and icons. Resized to 1600 px and 480 px thumbnails. 3,120 credits (48 x 65) |
| chr3/templar.glb | Templar Knight (rigged, game-ready) | everlasting17th | CC BY 4.0 | e57edad1bb8e4dbd8573f85695ceecde | Retargeted (`cfgTem.json`); cape removed; shield attached to the forearm; sword fitted; graded (sat 0.6, bright 0.7, warm) |
| chr3/knight.glb | Paladin | DJMaesen | CC BY 4.0 | 4f1c320f2cec49dc9bf38c6aad2d8ea9 | Retargeted (`cfgPal.json`); bastard sword fitted; graded (sat 0.85, bright 0.95) |
| chr3/boss.glb | ⛨ The Forgotten Knight ⛨ | dark_igorek | CC BY 4.0 | d14eb14d83bd4e7ba7cbe443d76a10fd | Retargeted (`cfgBoss.json`, ARP rig); rose meshes removed (125k triangles); sword fitted; graded (sat 0.75, bright 0.58) |
| chr3/ghoul.glb | Nightmare Creature 1# | Mr.Prizz | CC BY 4.0 | 9fb509d207d744babeb5d87a486f7de1 | Own animations kept; compressed; graded (sat 0.8, bright 0.9) |
| chr3/apostate.glb | Terrifying Hooded Horror Woman | Purple.Point | CC BY 4.0 | f59d17be392f4494a5b85d927df48ffd | Compressed; graded (sat 0.7, bright 0.85); procedural float in game |
| chr2/stelae.glb | Stelae knight | Muru | CC BY 4.0 | 0a795ae613f2496e955974ca37bf1e94 | Rendered as a stone statue (NPC decor) |
| chr2/king.glb | Armored King | Calviking073 | CC BY 4.0 | e3978fb660cf47278485d44eeba488ef | Rendered as the Stone King statue (NPC: dialogue and shop) |

The templar's rig was auto-generated with Mixamo-style bone names by its author. The model itself is CC BY by everlasting17th. No Mixamo animation data is used: all motion is retargeted from Fikso's CC BY set.

## Props

| File | Title | Author | Licence | uid |
|---|---|---|---|---|
| props/graves.glb | Grave Stone Collection | Kigha | CC BY | 216711532d5a4078b9c0d5020af01eb1 |
| props/headstone.glb | Drumgoon Hill – Old Graveyard Headstone 537 | Cavan3D | **CC0** | ae0f3420458a4ecab0d4bcf3a69eab9c |
| props/columns.glb | Broken Medieval column set | Sousinho | CC BY | 962ed874cf9a4db5bc5405584c29b664 |
| props/angels.glb | Scanned Angel Statue Collection | That's Cool Jack | CC BY | 8ac9f760bc7e4931a491d56a57986199 |
| props/cross.glb | Celtic Cross | Magicmix | CC BY | 9e48ffd35a9c44c1a42a1d49c49e1757 |
| props/arch.glb | Old broken stone arch | halkiridze | CC BY | 4a9698dc1922414bae070ad6ad9c4591 |
| props/fence.glb | Gothic iron Fence | Tiia Tuulia | CC BY | 4afaf4c5612846edb04ccee219f0afc6 |
| props/brazier.glb | Primitive Brazier (Free) | wolfgar74 | CC BY | 3b155a4948b042ffb69f1d8a4aead250 |
| props/pillar.glb | Wall_collumn_00014_ | denj666 | CC BY | b9b0702a92e8452ea245e5197493007a |
| props/abbey.glb | Sawley Abbey Pillar Ruin | looksfeels | CC BY | 383035e20b9142f48f0c9233a25c57de |
| props/skulls.glb | Pile of Skulls | Abimael Gonzalez | CC BY | 11d46d32494c44218a55192adc067e57 |
| props/altar.glb | Stone Altar | TheoClarke | CC BY | 3d4f2edb18e4424cabb41b60aa160cb5 |
| props/chapel.glb | Collapsed Gothic Chapel Ruin | Pigcraft | CC BY | 993a5bada2bd4f34846051f497eb38b3 |
| props/gate.glb | Ancient Stone Gate Ruin - Moss Covered | Pigcraft | CC BY | bb1b8cefb79b45b3b3c771cc0c61bcd7 |
| props/walltorch.glb | Medieval Wall Torch | Kigha | CC BY | 77db436da2844cbfb4dde0bb9b396835 |
| props/postbanner.glb | Wooden Post Banner (game ready asset) | Aparicio Silva 3D | CC BY | 2fd4ab61e5224563a686d8b98ecd02d0 |
| props/chain.glb | Iron chain | dabori | CC BY | 6d079f01c7c142e0be54d7f2d33b33e6 |
| props/candles.glb | Candles | thegraphicsgeek | CC BY | 92bb9f59fd9046b1beb9dca6b21489e2 |
| props/sword.glb | Weathered Sword | James Curtis | CC BY | ee124efe979b4cc9899edb4777099e3e |
| props/coffin.glb | Broken Coffin | DivyeSh PanchAl | CC BY | 715fd5c8503b4a0e8106168535c186ff |
| props/gstatue.glb | Gothic Statue | Benny Weimer (Poly Haven) | **CC0** | polyhaven.com/a/gothic_statue |
| props/shield.glb | Kite Shield | Ulan Cabanilla (Poly Haven) | **CC0** | polyhaven.com/a/kite_shield |
| props/cliff1.glb | Rock Face 01 | Dario Barresi (Poly Haven) | **CC0** | polyhaven.com/a/rock_face_01 |
| props/cliff2.glb | Rock Face 02 | Dario Barresi, Rico Cilliers (Poly Haven) | **CC0** | polyhaven.com/a/rock_face_02 |
| props/cliff3.glb | Namaqualand Cliff 01 | Jenelle van Heerden, Rico Cilliers (Poly Haven) | **CC0** | polyhaven.com/a/namaqualand_cliff_01 |
| props/deadtree.glb | Dead Tree Trunk 02 | Jenelle van Heerden, Rico Cilliers (Poly Haven) | **CC0** | polyhaven.com/a/dead_tree_trunk_02 |
| props/roots.glb | Root Cluster 01 | Jenelle van Heerden, Rico Cilliers (Poly Haven) | **CC0** | polyhaven.com/a/root_cluster_01 |

**Processing of the 2026-12-09 props:**
- gltf-transform: meshopt and webp; 1024 textures for the set pieces, 512 for the small props.
- The chapel (109k triangles) and the gate (77k) were reduced with meshoptimizer's permissive simplify (`tools/sloppy.mjs`). Normal simplify stalls on their UV seams.
- Candles, cross, headstone, shield, sword, roots, dead tree, cliffs and statue were reduced 2–7× the same way (for example candles 13.5k → 2.0k triangles, cross 30k → 4.5k). Each was compared side by side with the original before it shipped (`tools/qa/cmp2.js`).
- In the game every prop is graded into the palette at load time (`gradeProp`: desaturate, darken, optional warmth). The torn crusader banners are procedural cloth (canvas texture plus vertex sway), not a model.

## Environment, textures, fonts, code, sound

| Asset | Source | Licence |
|---|---|---|
| Ground: `burned_ground_01`, `brown_mud_rocks_01` (Rob Tuytel), `monastery_stone_floor` (Amal Kumar); packed into albedo+height and normal+rough+AO webp at 2k and 1k (`tools/pack.js`) | Poly Haven | CC0 |
| Ground blood pools, wet puddles, scorch tint | Procedural, in the ground shader | Own work |
| HDRI `misty_pines` | Poly Haven | CC0 |
| env/: pines (card LODs), rock sets, boulder, shrub, fern, stump, dead tree | Poly Haven | CC0 |
| Cinzel (Natanael Gama), Cormorant Garamond (Christian Thalmann) | Google Fonts | SIL OFL 1.1 |
| Nanum Myeongjo Regular / Bold / ExtraBold (Sandoll Communications, for NAVER), subset to the Hangul the game uses (`game/src/fonts_ko.css`, made by `game/tools/kfont.py`) | Google Fonts repository `ofl/nanummyeongjo` (github.com/google/fonts), 2026-12-11 | SIL OFL 1.1 (subsetting and embedding allowed; not sold on its own) |
| three.js r187 + add-ons | three.js | MIT |
| Sound effects, UI sounds and ambience: `assets/sfx/*.mp3`, 60 takes in 37 kinds (swings, steel on armour, flesh, clang, armoured steps, roll, falls, grunts, ghoul groans, deaths, boss tread and roar, impacts, cracks, magic, fire, fireball, bell, wind/drone/brazier/boss loops, distant battle; menu open/close/click, equip, gold, pickup, relic, deny, potion, level, quest, page) | Generated with Magnific (ElevenLabs sound effects) on the user's Magnific Pro plan, 2026-12-11, from our own text prompts; trimmed and loudness-normalised with ffmpeg | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**). 765 credits |
| Stone-hall reverb | An impulse response generated at runtime (a reverb setting, no sound of its own) | Own work |
| VFX textures (glow, shock ring, sparks, ash, debris, judgement fire) | Procedural, generated at runtime | Own work |
| UI icons | Painted procedurally on canvas (`ui_icons.js`) | Own work |

### Generated images (2026-12-11)

| Asset | Source | Licence |
|---|---|---|
| `assets/tex/fx_crack.webp` (ground fracture decal, 1024², channels: fissures / blur / thick cores) | **AI-generated**: two images made with Magnific image generation on the user's Magnific Pro plan from our own text prompt (top-down cracked stone with glowing fissures), converted to masks with PIL | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) |
| `assets/tex/fx_rocks.webp` (16 stone fragments, 512² atlas) | **AI-generated**, same as above (prompt: scattered broken stone chips on black), cut and packed with PIL | Same |
| `assets/tex/ui_logo.webp` (title wordmark "ASHEN VALE", forged iron with thorns and embers, 1400×404 with transparency) | **AI-generated**, same as above (prompt: our own game title in gothic iron lettering), black background keyed out with PIL | Same. The lettering is our own title; no font file was copied |
| `assets/ui/sk_{strike,dash,whirl,judge,leap,potion}.webp` (six octagonal forged-iron action buttons, frame and picture in one, 256² with transparency) and `assets/ui/fr_{hp,mp,lvl,btn}.webp` (life and mana bar frames, level badge, menu button frame) | **AI-generated**, same as above: two images (80 credits each, 2026-12-11 17:15) from our own prompts, no reference images; cut with PIL (octagon alpha, black background flood-filled away, transparent openings) and put in the game 17:40 at the user's request | Same. The panel frame on the same sheet is not used yet |
| `assets/ui/fr_panel.webp` (9-slice wrought-iron panel frame, rivets, trefoil corners, transparent inside, 512²), `assets/ui/fr_ibtn.webp` (9-slice iron button plate with pointed ends, 512×105), `assets/ui/gl_{strike,judge,whirl,leap,trance,exec,font,storm2,oath,iron,quake2,vigil}.webp` (stained-glass skill tree pictures, 192²); `assets/ui/sk_*.webp` repainted: stained glass inside the same iron octagons (UI style A+E, 2026-12-12 22:15) | **AI-generated** with Magnific on the user's Pro plan from our own prompts, no reference images: 8 images at 135 credits = 1,080 (icon sheets 2, passive sheets 2, panel frames 2, button plates 2; one of each pair used). Cut with PIL (luminance key, interior made transparent, octagon mask with a soft edge shade) | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) |
| `assets/ui/fr_r{0,1,2,3}.webp` (item cell frames per rarity: iron, iron, iron with gold corners, gold with red gems; transparent inside, 96²) (UI style A step 3, 2026-12-12 22:45) | **AI-generated** with Magnific on the user's Pro plan from our own prompt, no reference images: 2 sheets at 135 credits = 270 (one used). Cut with PIL (four frames from one sheet, interior made transparent) | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) |
| `game/lib/jsm/libs/basis/basis_transcoder.{js,wasm}` (Basis Universal transcoder, from three.js r187 `examples/jsm/libs/basis`) | Binomial LLC, via three.js | **Apache-2.0** — outside the CC0 / CC BY 4.0 / OFL / MIT list; the user approved it in the Slack DM 2026-12-11 17:13 after being told the licence. Keep its licence notice (in the file header) |
| `game/lib/jsm/loaders/KTX2Loader.js`, `utils/WorkerPool.js`, `math/ColorSpaces.js`, `libs/ktx-parse.module.js`, `libs/zstddec.module.js` (three.js r187 examples) | three.js authors; ktx-parse and zstddec by Don McCurdy | MIT |
| `game/assets/k/**.glb` (phone models with KTX2 textures) | Made from `assets/m/` by `game/tools/ktx_build.mjs` with the KTX-Software 4.4.2 libktx WebAssembly encoder (Khronos, Apache-2.0, a build tool only, not shipped; kept in `D:/claude-work/_tools/libktx`) | Same licences as the source models listed above |
| Not used: two painted title key-art images (knight on a rock, cathedral, red sun) | **AI-generated**, same as above | Left out at the user's request (12-11); kept only in the git-ignored work folder |

8 images, 1,080 credits (135 each).

## Removed from the game (2026-12-09 rebuild)

The user rejected these as low quality or off-style. They are no longer loaded and no longer credited:

| Asset | Author | Why removed |
|---|---|---|
| Zombie (Rigged & Animated) | Aiden Studios | Off-style, low fidelity |
| Orc Warrior (`chr2/orc.glb`) | SamThePie | Fantasy orc does not fit the crusader world |
| HellDemon Reborn (old boss) | ArtistForge16 | Off-style demon; replaced by the Forgotten Knight |
| Soulkeeper | Efarys | Blue ghost, off palette; replaced by the apostate |

## Evaluated and rejected candidates (do not retry)

| Candidate | Reason |
|---|---|
| Wooden Coffins (Free), Shaddy | Low-detail, off-style; replaced by Broken Coffin |
| Medieval banner, ejtamovic | 15 textures for one cloth; replaced by a procedural banner |
| Stone Sarcophagus with Effigy Lid, Pigcraft | Its UVs break under any simplification (patchy result) |
| Northbound Sword, Yusuf | Too clean and ornate for the battlefield; Weathered Sword used instead |
| `simplifySloppy` on scanned props | Destroys UVs; only the permissive meshopt simplify is used |
| Game-IP rips (uploads by Zorg_Sinister, "NO DONT EAT ME C", OrangeSauceu, Doctor A., DrewsDigitalDesi) | Derived from commercial games; forbidden |
| Packs that mention Mixamo animations | Adobe terms; not CC |
| MetaHuman-based models | Unreal-only licence |
| A Flagellant model | Its clips do not drive the deform bones; low quality |
| A Pale Knight model | Only the sword renders; the mesh is broken |
| Ape-like Goblin, Skeleton animated, Undead Grave-Knight | CC BY but off-style; unused |

## References studied, nothing taken (2026-12-10)

No asset file was added in the 2026-12-10 screen-quality pass. Fire, smoke, sparks and the HUD are code and CSS written for this game.

| Reference | Licence | What was done with it |
|---|---|---|
| "Fireball FX Editor", `https://haruyoshi1818.github.io/my_hobby/` (GitHub `haruyoshi1818/my_hobby`) | **None stated.** The repository holds only `README.md` and `index.html`; the GitHub API reports no licence | The user named it as the quality target for the fireball. It was read to see how the effect is built (a ray-marched volume for the head, particle pools for flame, smoke and embers, a heat-distortion pass). No code, shader text, texture or parameter set was copied: without a licence it may not be reused. The game's fire (`FIRE_GLSL`, the flame and cinder pools, the ray-marched comet, the blast and the heat haze in `game/src/tpl.html`) was written from scratch. If the page is the user's own work, its code could be used directly once they say so |

## 2026-12-12
- No new assets. Menu and HUD changes are CSS/HTML only; the skill button uses the existing painted `m-skill` icon and `assets/ui/fr_btn.webp` frame.
- Tabs across the hero screens: CSS/HTML only, no new assets.
- 12-12 diagnosis: no assets added. Asset findings (KTX2 phone set 58 MB vs WebP 25 MB, 1k uncompressed ground textures on phones) are in DARK_FANTASY_AAA_DIAGNOSIS.md §17.
- 12-12 P1: no assets.
- 12-12 P2: no assets.
- 12-12 P3: no new assets (roll charge bars are CSS).
- 12-12: assets/tex/k/monastery_stone_floor_1k_ch.ktx2 and fx_crack.ktx2 — phone copies (KTX2 / Basis UASTC) of the existing textures (same sources and licences as their WebP: Poly Haven CC0 / generated crack mask), made by game/tools/ktx_tex.mjs.
- 12-12 W1: no new files. The scythe model (w_scythe, same source and licence) has its middle side grip removed at load time and a plain leather binding (procedural cylinder and two rings, no texture) added over the joint.
- 12-12 phone reloads pass 2: no assets.
- 12-12 W1 rest (feet) and WebKit memory bisection: no assets.
- 12-12 W2 stances: no assets.
- 12-12 W3: no new assets. The mace's impact reuses the existing flesh and thud takes (assets/sfx, Magnific) at a lower pitch; the scythe's at a higher pitch.
- 12-12 W4: no assets (labels are damage-number text, the tooltip line is text).
- 12-12 W5: no assets.
- 12-12 W6: no new assets. The swap and the mace's armour sound reuse the existing clang, hit, hitH and ui_equip sounds (already catalogued) at other pitches.
- 12-12 07:20 6-hour report: no new assets (the page reuses the report images 45-58 and one UI mockup listed above).

- 12-12 11:26 Judgement crowd fix: no new assets (the shared pillar and the flames at the other targets' feet reuse the existing pillar shader and flame sprites).
- 12-12 12:05 start long-frame fix: no new assets.
- 12-12 12:41 AO / shadow cost: no new assets.
- 12-12 12:55 King's Blessing save: no new assets.
- 12-12 13:20 discard confirm: no new assets.
- 12-12 13:20 6-hour report: no new assets (the page reuses report images 59-69).
- 12-12 13:56 interface size / toast layer: no new assets.
- 12-12 14:21 wave damage: no new assets.
- 12-12 14:51 bag fit: no new assets.
- 12-12 15:55 mantles skinned / scythe turned: no new assets (c_mail, c_bone, c_templar and w_scythe as listed above, now fitted differently).
- 12-12 16:25 title gallery: no new assets (the hero's armour models, weapons and the 13 monster models already listed above, shown as they are).
- 12-12 18:20 armour swap: no new assets (g_steel, g_bone, b_grave, b_steel turned end for end and fitted closer; the knight's own vambraces / greaves / collarbone plates hidden while another kind is worn).
- 12-12 18:35 helmet size: no new assets (the knight's own helm scaled 1.3x in code; the other helmets follow its box).
- 12-12 18:50 front-view sheet: no new assets.
- 12-12 18:55 old item names: no new assets.
- 12-12 19:10 helmet refit: no new assets.
- 12-12 19:40 crown lift: no new assets.
- 12-12 18:25 bone mantle back: no new assets (c_bone's back slab left out when fitted).
- 12-12 20:50 back of the head / starting chest: no new assets; props/t_mail.glb (and m/, k/ copies) is no longer loaded (사슬 갑옷 back on c_mail), kept for a later whole-torso kind.
- 12-12 21:50 armour cut (user 20:50): props/c_mail, c_bone, c_templar, g_bone and b_grave (and m/, k/ copies) are no longer loaded (they looked worse than the knight's own plate); kept in assets, licences as listed above. g_steel, b_steel and the three helmets are still worn. Helmets fitted to 0.47 of the shoulder span. No new assets.
- 12-12 22:15 UI style A+E step 1: new fr_panel, fr_ibtn, gl_* (12) and repainted sk_* (6), listed above. 1,080 credits.
- 12-12 22:30 wide bag: no new assets (CSS / HTML / JS only).
- 12-12 22:45 rarity frames: new fr_r0..fr_r3 (listed above). 270 credits.
- 12-12 23:25 rotating bosses: no new assets (existing warden, choir and flagellant models, scaled and tinted).
- 12-12 23:50 gallery 피격 fix: no asset changes.
- 12-13 00:27 templar clips: new chr3/temanim.glb (+ m/, k/) as listed above; templar.glb unchanged.
- 12-13 00:45 scythe strike 2 gallery snap: no asset changes.
- 12-13 00:58 chr3/digger.glb (+ m/, k/) rebuilt from the same Magnific model: the spade's 243 vertices bound to the right hand (`tools/rigidpart.mjs --box`); same source and licence as listed above.
- 12-13 01:35 knock-back by weight class: no asset changes.
- 12-13 02:00 enemy attacks pushed: no asset changes (code only).
- 12-13 02:10 HUD info trimmed: no asset changes (code only).
- 12-13 02:40 bone armour worn again: c_bone (납골당 갑옷 skull pauldrons + vertebrae collar) and g_bone (뼈 주먹 bracer), already listed above, are loaded again; no new assets.
- 12-13 02:42 dual-sword plan only: no asset changes (planned: one-handed sword pair, Magnific, to be catalogued when made).
- 12-13 02:56 UI step 4: `assets/ui/bg_iron.webp` (used), `bg_leather.webp`, `bg_slate.webp` (for ?ptex comparison): seamless panel textures generated with Magnific on the user's paid plan (text to image, our prompts: sooty blackened iron plate / scorched black leather / dark slate), resized to 512 px, contrast and brightness set to a mean of 22/255, webp 23-28 KB each. Generated content, commercial use under the Magnific/Freepik plan, no third-party assets. 480 credits.
- 12-13 03:13 trap fix (collision): no asset changes.
- 12-13 03:55 `props/w_tsword.glb` (+ m/ 512 px, k/ KTX2): the templar's crusader arming sword. Generated with Magnific on the user's paid plan (3 concept images from our own prompt, 405 credits; image to 3D, 1,160 credits); our prompt only, no reference images. Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; have legal confirm before a commercial release). Optimised with gltf-transform (meshopt, WebP 1024).
- 12-13 03:55 `music/cathedral_lament.mp3`: "The Cathedral's Lament", background music. **Supplied by the user** in the Slack DM (02:25) and used at the user's request; the file's tags say it was made with Suno. Licence: not one of CC0 / CC BY 4.0 / OFL / MIT. Suno's terms allow commercial use only for songs made on a paid Suno plan — **the user should confirm the plan it was made on before any commercial release**. Re-encoded by us: 0.7 s lead-in cut, loudness -20 LUFS, 128 kbps, tags and cover removed.
| props/c_boneb.glb (+ m/ 512 px, k/ KTX2) | Bone backplate for 납골당 갑옷: spine, shoulder blades and ribs on leather straps, worn on the hero's back (2026-12-13) | Generated with Magnific (concept image from our prompt, 3 candidates, one picked; Tripo image-to-3D, 20,000 faces) on the user's Magnific Pro plan, 2026-12-13 | Generated content, Magnific/Freepik paid-plan terms (commercial use allowed for paid-plan output; **have legal confirm before a commercial release**) | — | Our prompt only. meshopt + webp 1024 (312 KB), phones 512 (242 KB), KTX2 (508 KB). 1,565 credits (3 images 405, model 1,160) |
- 12-13 04:20 chr3/hanged.glb: Attack clip replaced by a generated motion on the same rig (Magnific text-to-motion + retarget, our prompt; two takes, one kept; 1,080 credits for both). Same licence terms as the rest of the hanged thing.
- 12-13 05:18: 새 에셋 없음. c_boneb(등판)와 c_bone 목깃이 이제 흉갑 뼈대에 스킨되어 입혀짐(파일은 그대로, 게임에서 변형).
- 12-13 06:15: 새 에셋 없음(대검 자세 튐 고침은 코드만).
- 12-13 12:04: 새 에셋 없음(손목 끊어짐 고침은 코드만).
- 12-13 12:06: 새 에셋 없음.
- 12-13 12:18: 새 에셋 없음.
- 12-13 12:38: 새 에셋 없음.
- 12-13 12:43: 새 에셋 없음.
- 12-13 12:49: K11 — chr3/templar.glb bone names are `mixamorig…` (also in chr3/temanim.glb, which targets that skeleton). The author's description does not say how it was rigged; a Mixamo auto-rig cannot be ruled out. Asked the user (question 8) whether to keep it, re-rig it ourselves or replace it. No other model has Mixamo bone names.
- 12-13 13:00: 새 에셋 없음.
- 12-13 13:10: 새 에셋 없음.
- 12-13 13:25: 새 에셋 없음.
- 12-13 13:29: 새 에셋 없음.
- 12-13 13:47: 새 에셋 없음.
- 12-13 13:55: 새 에셋 없음.
- 12-13 13:59: 새 에셋 없음.
- 12-13 14:12: 새 에셋 없음.
- 12-13 14:19: 새 에셋 없음.
- 12-13 14:49: 새 에셋 없음.
- 12-13 15:09: 새 에셋 없음. 철퇴(w_mace, Tripo 생성) 손잡이에 코드로 가죽 심 원기둥 추가(모델 파일은 그대로).
- 12-13 15:27: 새 에셋 없음. 납골당 갑옷 등판(c_boneb, 기존) 높이·위치만 코드로 바꿈(모델 파일 그대로).
- 12-21 10:55: 새 에셋 없음(갤러리 재생 방식만 바꿈).
- 12-21 11:01: 새 에셋 없음. 확인: `assets/props`의 c_mail·c_templar·t_mail은 파일만 있고 불러오지 않음(12-12 결정), c_bone·c_boneb만 사용 중.
- 12-21 11:58: 납골당 갑옷 한 벌(흉갑+견갑+목깃+등) 시험 — 컨셉 이미지 2장(앞: 우리 프롬프트만, 뒤: 앞 그림을 참조)과 3D 모델 1개(Tripo, 앞·뒤 2장 입력, 18,786 삼각형)를 Magnific(사용자 Pro 플랜)으로 생성. 생성물, Magnific/Freepik 유료 플랜 약관(상용 출시 전 법무 확인). 참조 이미지는 우리가 만든 것뿐. **아직 게임에 안 넣음**: 원본은 `_qa/armour/`(커밋 안 됨), 맞춤이 통과하면 `props/`에 넣고 이 표에 정식으로 적는다. 1,305 크레딧(이미지 135×2, 모델 1,035). 그림 144.
- 12-21 12:07: 새 에셋 없음(전면 검수 지시 접수, 장부 작성).
- 12-21 17:10: 게임에 넣음 `assets/props/c_boneset.glb`(+ `m/`, `k/` 사본) — 12-21 11:58에 Magnific(Tripo)으로 만든 납골당 갑옷 한 벌을 마네킹 부분 잘라내고 몸통·목깃·왼/오른 견갑으로 나눈 것(18,089 삼각형). Magnific/Freepik 유료 플랜 약관 — 상용 출시 전 법무 확인. `?boneset`일 때만 불러옴(그때는 c_bone·c_boneb 안 불러옴).
- 12-21 17:16: `c_boneset`가 기본으로 불러와짐(예전 c_bone·c_boneb는 `?oldbone`일 때만).
- 12-21 20:42: 새 에셋 없음.
- 12-21 21:07: `assets/props/c_templset.glb`(+ `m/`, `k/` 사본) — 12-21 20:5x에 Magnific(이미지 2장 + Tripo 3D)으로 만든 성전기사 갑주 한 벌, 마네킹 목·뒤 버클을 잘라내고 몸통·목깃·왼/오른 견갑으로 나눈 것(16,646 삼각형, 포장 `--join false`). Magnific/Freepik 유료 플랜 약관(상용 출시 전 법무 확인). `&templset`일 때만 불러옴.
- 12-21 21:36: `assets/props/c_mailset.glb`(+ `m/`, `k/`) — 12-21 21:2x Magnific(이미지 2장 + Tripo 3D)으로 만든 사슬 갑옷 한 벌, 마네킹 목 잘라내고 몸통·목깃·왼/오른 견갑으로 나눈 것(18,174 삼각형, `--join false`). Magnific/Freepik 유료 플랜 약관(상용 출시 전 법무 확인). `?mailset`일 때만 불러옴.
- 12-22 01:4x: 세트 갑옷 2벌(사용자 12-22 00:43 "세트효과주고 일단 다만들어"), 모두 Magnific(사용자 Pro 플랜)으로 우리 명세(갑옷 명세 16장)대로 생성, `?sets`일 때만 불러옴. Magnific/Freepik 유료 플랜 약관 — 상용 출시 전 법무 확인 필요. 각 파일 `assets/props/` + `m/props/`(512 WebP) + `k/props/`(KTX2).
  - 세트 A 잿빛 순례: `c_setA.glb`(흉갑 앞·뒤 컨셉 → Tripo 3D, 마네킹 목 잘라내고 몸통·두건 목깃·왼/오른 견갑으로 나눔, `--join false`), `h_setA.glb`(두건 통투구, 컨셉 → Meshy 7.1 6000면), `g_setA.glb`(천 감은 토시, Meshy 7.1), `b_setA.glb`(둥근 무릎 각반, Meshy 7.1).
  - 세트 B 상복의 기사: `c_setB.glb`(흑칠·은빛 가시덩굴 흉갑, 앞·뒤 컨셉 → Tripo 3D; 한 덩어리라 삼각형 자리로 몸통·목깃·견갑 나눔, 마네킹 목 버림 — `_qa/armour/setB/mkB.mjs`), `h_setB.glb`(잠든 얼굴 가면 + 뒤로 누운 가시관, Meshy 7.1), `g_setB.glb`(손등 끝이 뾰족한 토시, Meshy 7.1), `b_setB.glb`(무릎 가시 각반, 두 번째 생성 — 첫 생성은 앞판만 있는 반쪽 껍질이라 다리에 맞지 않아 버림).
  - 쓴 크레딧(이번 세트 작업, 계정 spent로 잰 값): 726,372(00:5x) → 738,047(01:45) = 11,675 (이미지 11장 135씩, Tripo 2번 1,035씩, Meshy 7번 1,160씩; 실패한 Tripo 1번은 차감 없음). 한도 818,112 안.
- 12-22 22:0x Magnific text-to-motion (two-handed spade chop) on the gravedigger rig, 540 credits: rejected (one-handed again), not shipped; digger.glb unchanged.
- 12-22 23:0x chr3/flagellant.glb (+ m/, k/): re-weighted in place by `game/tools/addchain.mjs` — two new bones ScourgeA (under RightHand, at the handle) and ScourgeB (halfway down the strands); 1375 strand vertices moved from RightHand+RightLeg to ScourgeA, 851 blended ScourgeA→ScourgeB. Same model, same licence/source as line 22 (own Meshy generation); no new asset, 0 credits. Reason: the auto-rigger had tied the scourge strands to the right leg, so they stretched from the fist to the ankle.
- 12-23 D-007: 새 에셋 없음(코드 동작·기존 비명 껍질 효과 재사용).
- 12-23 props/w_dual.glb (+ m/ 512 px, k/ KTX2): 쌍검 한 자루(양손에 같은 모델). 출처: Magnific 이미지(컨셉 1장, 135 크레딧, 우리 프롬프트만: 고딕 한 손 검, 검게 그은 강철, 피홈, 가시 무늬 가드, 가죽 손잡이, 핏빛 석류석 폼멜, 빛 없음) → Magnific Tripo 이미지→3D(1,035 크레딧) → `bake.mjs` 원점·크기 맞춤 → gltf-transform meshopt/webp 1024. 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인**. 다른 게임 무기를 참고·복제하지 않음. 계정 spent 약 739,757(한도 818,112 안). 12-23 07:0x: 게임 안에서 칼날만 1.4배로 늘려 씀(코드 DUAL_BLADE, 파일은 그대로).

- 12-24: 새 에셋 없음. `c_mailset` `c_templset` `{c,h,g,b}_setA` `{c,h,g,b}_setB`(12-21~22 등록)가 스위치 없이 기본으로 쓰임.

- 12-25 보스 공격용 돌기둥, 해골, 쇠종, 올가미, 들보, 가시: 모두 코드로 만든 도형(`game/src/boss.js`). 새로 받은 에셋 없음.

- (12-25 04:26) 돌판·불기둥은 코드로 만든 모양(외부 에셋 없음). 돌판 무늬는 기존 바닥 텍스처를 씀.

- 12-25 05:57 `assets/chr3/waxsaint.glb`(+ `m/`, `k/` KTX2): 보스 "밀랍의 성자". 출처: Magnific 이미지 1장(135 크레딧, 우리 프롬프트만) → 이미지→3D(1,160) → 뼈대(120) → 동작 글→동작 생성 7개(7×420) + 입히기(7×120). 합계 5,195 크레딧. 걷기는 우리가 계산해 구운 것. 촛불·밀랍 웅덩이 그림은 코드로 그림. 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-25 06:36 맹세 아이콘(금 간 비석): 코드로 그림(`ui_icons.js` vow). 외부 에셋 없음. 나눔명조(OFL) 부분 글꼴을 새 글자로 다시 만듦.

- 12-25 11:33 `assets/chr3/crowwidow.glb`(+ `m/`, `k/` KTX2): 보스 "새장의 과부". 출처: Magnific 이미지 1장(135 크레딧, 우리 프롬프트만) → 이미지→3D(1,160) → 뼈대(120) → 동작 글→동작 생성 7개(7×420) + 입히기(7×120). 합계 5,195 크레딧. `assets/sfx/caw_0~1.mp3`, `flock_0~1.mp3`: Magnific 소리 생성(40 크레딧, 우리 프롬프트). 걷기는 우리가 계산해 구운 것, 새장·까마귀·깃털은 코드로 만듦. 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- (12-26 05:38) 새로 받은 에셋 없음. 이미 쓰던 무덤·천사·기둥 묶음을 낱개로 나눠 놓음(K84).

- (12-26 11:14) `columns.glb`는 이제 쓰지 않음(`?colold`로만 불러옴). 동쪽 회랑은 이미 기록된 `abbey.glb`와 `rock_moss_set`을 다시 씀. 새 에셋 없음.

- 12-26 ui/items1.webp: 아이템 아이콘 한 장(144 px 칸, 등급 넷). 게임 안의 우리 모형을 `game/tools/bake_icons.cjs`로 찍은 사진이라 새 외부 에셋 없음. 원래 모형의 출처와 라이선스는 위 표 그대로.

- 12-26 props/w_flail.glb(사슬 철퇴의 쇠공, 삼각형 6,180): Magnific 그림 TdR7xCrVNR(135) → Tripo 3D eIz4giGdqL(1,035)로 우리가 만든 것, 상용 출시 전 법무 확인. 자루는 기존 철퇴 모형(위 표)의 아래쪽, 사슬과 나머지 쇠공 모양 셋은 코드로 만듦. ui/items2.webp: 아이콘 한 장을 다시 찍음(무기 20종).

- 12-26 props/w_axe.glb(도끼, 삼각형 약 6,750): Magnific 그림 eIz4Mj8dqL(135) → Tripo 3D KLaeqXckqp(1,035)로 우리가 만든 것, 상용 출시 전 법무 확인. 쌍날과 긴 수염 머리는 같은 모형을 코드로 바꾼 것. ui/items3.webp: 아이콘 한 장을 다시 찍음(무기 23종).

- 12-27 props/w_spear.glb(창날과 창대): Magnific 그림 CqXWPGxEEy(25) → Tripo 3D w4kCpJ07EI(1,035)로 우리가 만든 것, 상용 출시 전 법무 확인. 갈래와 넓은 날 머리, 긴 창대는 같은 모형을 코드로 바꾼 것. ui/items4.webp: 아이콘 한 장을 다시 찍음(무기 26종).

- 12-27 props/w_mflange.glb(플랜지 철퇴, 삼각형 6,804): Magnific 그림 UPKEkriwny(25) → Tripo P1 Sy5CkAkUb8(1,035). props/w_mham.glb(파문의 망치, 삼각형 6,790): Magnific 그림 lJqabkXgv9(25) → Tripo P2 s7HvkEWl8e(2,290; 앞의 P1 두 번 2,070은 버림). 둘 다 우리가 만든 것, 상용 출시 전 법무 확인. 나머지 이름별 모양은 기존 w_mace·w_flail·w_scythe·w_dual을 코드로 바꾼 것(`game/src/names.js`). ui/items5.webp: 아이콘 한 장을 다시 찍음.

- 12-27 props/suit_{mail,templ,bone,king,ash,mourn,gild,crow,blood,wolf}.glb(갑옷 열 벌)와 suit_things.glb(바닥에 놓이는 모양): 우리 주인공 사진만 참고로 준 Magnific 그림 → Tripo H3.1로 우리가 만든 것, 합계 13,195 크레딧. 유료 플랜 약관, 상용 출시 전 법무 확인. 크기 줄이기와 뼈 붙이기는 `game/tools/suit_simp.mjs`, `suit_pack.mjs`, `suit_things.mjs`. ui/items6.webp·items7.webp: 아이콘 한 장을 다시 찍음.

- 12-27 props/w_bow.glb, w_xbow.glb: Magnific 그림(65씩) → Tripo H3.1(1,160씩)로 우리가 만든 것. ui/sk_*·gl_*(스킬 그림 24종): Magnific Nano Banana 3 두 장(65씩), 예전 우리 스킬 그림을 화풍 참고로 줌. 유료 플랜 약관, 상용 출시 전 법무 확인.

- 12-27 휴대폰용 모델(assets/k, assets/m): 같은 모델의 점과 삼각형만 줄인 것(`game/tools/phone_lod.mjs`), 출처와 라이선스는 원래 항목 그대로. 뼈 손, 쇠꼬챙이, 날아가는 칼날은 `arts.js`가 코드로 만듦.

- 12-27 `assets/sfx/amb_rain_0.mp3`, `thunder_0~2.mp3`: Magnific 효과음 생성(유료 플랜 약관, 상용 출시 전 법무 확인), 크레딧 190. 비, 눈, 재의 알갱이와 웅덩이는 `sky.js`와 바닥 셰이더가 코드로 그림.

- 12-27 `assets/ui/bag_stage.webp`: 우리 갤러리 무대(기사 없이)를 게임에서 직접 찍은 그림. 새로 받은 에셋 없음. 꿰뚫는 화살의 불줄기는 `bow.js`가 코드로 그림.

- 12-27 `assets/ui/map_vale.webp`(지도 그림), `assets/ui/map_marks.webp`(동전 모양 표시 6개): Magnific 이미지 생성(유료 플랜 약관, 상용 출시 전 법무 확인). 지도는 우리 게임을 위에서 찍은 그림을 바탕으로 그림(충돌 원과 약 0.7 m 안에서 맞음). 크레딧 225.

- 12-27 `assets/sfx/stbreak_0~1.mp3`(비석이 무너지는 소리), `stchip_0~1.mp3`(칼이 돌에 부딪히는 소리): Magnific 효과음 생성(유료 플랜 약관, 상용 출시 전 법무 확인), 크레딧 30.

- 12-27 22:37 `game/assets/ui/title_w.webp`, `title_l.webp`, `title_p.webp`: 우리 게임의 타이틀 장면을 찍은 사진(`_qa/k136/still.js`). 외부 에셋 없음.

- (12-28 14:03) `assets/ui/fr_ibtn_on.webp`, `fr_ibtn_red.webp`: 기존 `fr_ibtn.webp`(Magnific, 12-12)의 안쪽 색만 바꾼 것. 새 생성 없음.

- (12-28 15:00) 메뉴의 설정 그림(`m-set`)은 코드로 그린 톱니바퀴. 새 생성·내려받기 없음.

- (12-28 15:27) `game/assets/ui/mn_{char,inv,skill,quest,map,set,view,menu}.webp`: Magnific 생성(Nano Banana 3, 65 크레딧, 직접 쓴 설명과 우리 스킬 그림을 참고로 줌). 유료 플랜 약관, 상용 출시 전 법무 확인 필요.

- (12-28 K150) `game/assets/sfx/vo_open_0.mp3` 돌의 왕 독백 6줄: Magnific 음성(ElevenLabs v4, Jaewon Yoon, 74 크레딧), 7 % 낮추고 저음 보강. `game/assets/sfx/amb_dirge_0.mp3` 합창: Magnific 효과음(150). 비교용으로 만든 목소리 2개(138)는 쓰지 않음. 유료 플랜 약관, 상용 출시 전 법무 확인. `game/assets/ui/title_*.webp`는 게임 화면 사진.

- (12-28 K152) `assets/sfx/` 새 파일 `blow_0~3`, `slam_0~2`, `bowstr_0~1`, `xbstr_0~1`, 교체 `ui_legend_0, ui_level_0, ui_quest_0, ui_close_0, ui_deny_0, cast_0, fbCast_0, amb_drone_0, amb_boss_0`: Magnific 효과음 생성(우리 글 설명), 자르기·음량은 `_qa/k152/mk.py`. 유료 플랜 약관, 상용 출시 전 법무 확인. 크레딧 720.

- (12-28 K153) `assets/props/god.glb`(+ `m/`, `k/`): 매달린 신. Magnific 그림 1장(우리 글 설명) → 이미지→3D, 줄이기는 `game/tools/god_lod.mjs`. 유료 플랜 약관, 상용 출시 전 법무 확인. 크레딧 1,420(버린 그림 포함). 무기·나무·까마귀·교수대·깃발·물은 코드.

- (12-28 K154) `assets/chr3/crusader.glb`(+ `m/`, `k/`): 십자군 병사와 방패. Magnific 그림(우리 글 설명) → 이미지→3D → 뼈대. 칼은 전에 만든 `w_tsword`를 줄인 것. 유료 플랜 약관, 상용 출시 전 법무 확인. 크레딧 약 6,850(안 쓴 동작 포함).

- (12-28 K155·K156) `assets/film/open_*.mp4`, `title_*.mp4`, `assets/sfx/film.mp3`: 우리 모델로 찍은 영상. 성당의 기둥·벽·창(`_qa/k155/cath/`, 게임에는 안 들어감), 목소리와 소리는 Magnific(유료 플랜 약관, 상용 출시 전 법무 확인). 크레딧 약 5,835.

- (12-29 09:38) K169 참나무·꼰 밧줄·청동 무늬: `game/src/boss.js`가 코드로 만듦(외부 자료 없음).

- (12-29 10:30) K170 삼베 결·핏자국: 그릴 때 셰이더로 만듦(외부 자료 없음).

- (12-29 11:28) K171 올·녹·살결·나뭇결 무늬: 게임이 켜질 때 코드로 만듦(외부 자료 없음).

- (12-29 18:16) `game/assets/ui/sk_{mace,scythe,dual,flail,axe,spear,bow,xbow}_atk.webp`, `gl_…_atk.webp`: Magnific 생성(Nano Banana 3, 65 크레딧, 직접 쓴 설명과 우리 기본 공격 그림·스킬 그림을 참고로 줌). 유료 플랜 약관, 상용 출시 전 법무 확인 필요.

- 12-30 `assets/sfx/amb_moon_0.mp3`: Magnific 효과음 생성(유료 플랜 약관, 상용 출시 전 법무 확인), 크레딧 60, 900 Hz 위를 깎고 크기를 낮춤. 피 웅덩이와 핏방울은 코드로 그림.

- (12-30 K207) `assets/film/open_*.mp4`, `assets/sfx/film.mp3` 다시 만듦. 새 목소리(ElevenLabs v4, Jaewon Yoon, 60 크레딧)에서 '우리는… 군대였다', '모두가… 산이 되었다' 두 줄, 토하는 소리 2개(60). Magnific 유료 플랜 약관, 상용 출시 전 법무 확인. 진흙 `brown_mud_rocks_01`(CC0, 이미 있던 것). `assets/chr3/crusader.glb` 세 판: 걸음만 다시 구움.

## 파묻힌 신 (K216, 12-30)
- 모델 `assets/{,m/,k/}chr3/buriedgod.glb`: Magnific 이미지(135) → 3D(1,160). 우리 글로 만든 것. 뼈대·무게·부위 나누기(쇠고랑, 상처)는 우리 스크립트.
- 소리 `assets/sfx/gRoar_0~1, gMoan_0~1, gBreath_0, gEarth_0, gChain_0~1.mp3`: Magnific 효과음(130).
- 라이선스: Magnific 유료 플랜 약관, 상용 출시 전 법무 확인.

- 12-31 00:39 `assets/chr3/ghoulking.glb`(+ `m/`, `k/` KTX2): 중간 보스 '구울 군주'의 몸. 출처: Magnific 그림 1장(135 크레딧, 우리 글과 구울의 자세만 본뜬 회색 밑그림) → 네 면 그림에서 3D(Meshy, 1,160). 뼈대와 동작은 구울 것(`chr3/ghoul.glb`, Mr.Prizz, CC BY 4.0)을 그대로 쓴다 → **이 파일에도 그 뼈대가 들어 있으므로 같은 출처 표시가 필요**. 살갗 묶기와 색·굴곡 그림은 우리 스크립트(`_qa/k218/king`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 01:17 `assets/chr3/geater.glb`(+ `m/`, `k/` KTX2): 중간 보스 '땅속의 걸신'의 몸. 출처: Magnific 그림 1장(135 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 동작은 `chr3/eater.glb`의 것을 우리 스크립트(`_qa/k219/bake.mjs`)로 이 몸에 맞게 다시 계산 → 출처는 eater.glb 항목과 같음. 색·굴곡 그림은 `_qa/k219/maps3.py`. 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 01:46 `assets/chr3/ghang.glb`(+ `m/`, `k/` KTX2): 큰 보스 '교수대의 주인'의 몸. 출처: Magnific 그림 3장(225 크레딧, 우리 글과 hanged의 자세만 본뜬 회색 밑그림) → 3D(Meshy, 1,160) → 자동 뼈대(120). 동작은 `chr3/hanged.glb`의 것을 우리 스크립트(`_qa/k219/bake.mjs`)로 다시 계산 → 출처는 hanged.glb 항목과 같음. 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 02:21 `assets/chr3/abbot.glb`(+ `m/`, `k/` KTX2): 중간 보스 '피의 수도원장'의 몸. 출처: Magnific 그림 2장(150 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 뼈 이름과 구조는 `chr3/apostate.glb`의 것 → 그 항목의 출처 표시도 따른다. 자세 동작은 우리 스크립트(`_qa/k221/pose.mjs`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 02:57 `assets/chr3/gflag.glb`(+ `m/`, `k/` KTX2): 큰 보스 '피의 고행 주교'의 몸. 출처: Magnific 그림 3장(225 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 채찍·뼈 이름·동작은 `chr3/flagellant.glb`의 것 → 그 항목의 출처 표시도 따른다. 살의 때와 상처는 우리 스크립트(`_qa/k222/skin.py`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 03:42 `assets/chr3/exec.glb`(+ `m/`, `k/` KTX2): 중간 보스 '고대 처형인'의 몸과 처형검. 출처: Magnific 그림 1장(75 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 뼈대·칼자루·칼 그림·동작은 `chr3/knight.glb`의 것 → 그 항목의 출처 표시도 따른다. 넓은 칼날 모양과 살·쇠·나무 결은 우리 스크립트(`_qa/k223/`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 04:55 `assets/chr3/gdig.glb`(+ `m/`, `k/` KTX2): 중간 보스 '무덤을 파는 왕'의 몸. 출처: Magnific 그림 1장(75 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 동작 6개는 `chr3/digger.glb`의 것을 새 몸에 맞춤 → 그 항목의 출처 표시도 따른다. 무덤삽과 등의 흙덩이, 왕관 색은 우리 스크립트(`_qa/k224/`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 05:27 `assets/chr3/gbell.glb`(+ `m/`, `k/` KTX2): 큰 보스 '종탑의 심판관'의 몸. 출처: Magnific 그림 1장(75 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 동작 5개는 `chr3/bellringer.glb`의 것을 새 몸에 맞춤 → 그 항목의 출처 표시도 따른다. 손의 종과 색 보정은 우리 스크립트(`_qa/k225/`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 06:13 `assets/chr3/gbloat.glb`(+ `m/`, `k/` KTX2): 큰 보스 '역병의 어미'의 몸. 출처: Magnific 그림 1장(75 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 동작 5개는 `chr3/bloat.glb`의 것을 새 몸에 맞춤 → 그 항목의 출처 표시도 따른다. 색 보정과 붕대 결은 우리 스크립트(`_qa/k226/`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 06:58 `assets/chr3/gwarden.glb`(+ `m/`, `k/` KTX2): 큰 보스 '무덤 문지기'의 몸(관 뚜껑·식칼·철문 포함). 출처: Magnific 그림 1장(75 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 동작 5개는 `chr3/warden.glb`의 것을 새 몸에 맞춤 → 그 항목의 출처 표시도 따른다. 색 보정, 널빤지와 나뭇결은 우리 스크립트(`_qa/k227/`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- 12-31 07:37 `assets/chr3/gchoir.glb`(+ `m/`, `k/` KTX2): 큰 보스 '울부짖는 성가대'의 몸. 출처: Magnific 그림 1장(75 크레딧) → 3D(Meshy, 1,160) → 자동 뼈대(120). 동작 5개는 `chr3/choir.glb`의 것을 새 몸에 맞춤 → 그 항목의 출처 표시도 따른다. 색 보정은 우리 스크립트(`_qa/k228/`). 라이선스: Magnific/Freepik 유료 플랜 약관 — **상용 출시 전 법무 확인 필요**.

- (01-01 K288) 소리 `assets/sfx/slice_0~3.mp3`: Magnific 효과음 생성(유료 플랜 약관, 상용 출시 전 법무 확인), 크레딧 20. 잘라서 음높이 0.9배, 가운데 소리를 올리고 크기를 맞춤.

- meshoptimizer 1.2.0 `game/lib/jsm/libs/meshopt_simplifier.module.js` (Arseny Kapoulkine, MIT, https://github.com/zeux/meshoptimizer): 먼 모양을 얇게 만드는 계산(K292).
