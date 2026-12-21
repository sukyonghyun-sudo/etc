# Ashen Vale — Dark Fantasy Art Direction

This is the single visual reference. Every asset, effect, light and UI element must match it. If an asset cannot be made to match, it is not used.

**Core reference:** the player character, "Knight" by sanyaork. Realistic plate over mail, worn leather, dark cloth, a heavy greatsword. Everything else must sit at that level of realism and in the same world.

## 1. Pillars

**Keywords:**
- Grim Dark Fantasy
- Gothic Medieval
- Dark Religious
- Crusader
- Brutalist Medieval Architecture
- Bloodstained Steel
- Ancient Kingdom
- Cursed World

**Story frame for Stage 1:**
- A crusade marched into Ashen Vale to burn the heretics who worshipped beneath the ossuary.
- The heretics cursed them as they burned. The crusaders rose again with the curse in their blood.
- Their commander, **the Forgotten Knight**, still keeps an oath whose meaning he has lost.
- The Stone King (an old statue) is the only friendly voice.

## 2. Palette

| Role | Value | Rule |
|---|---|---|
| Iron and steel | dark iron grey `#2b2d31` to oxidised silver `#8c9096` | Main material of the world |
| Bronze and brass | old bronze `#6b5532` | Trim, candle holders, sigils |
| Earth and wood | scorched brown `#2a211a`, dark red-brown `#3a2420` | Ground, wood, leather |
| Blood | dried-blood red `#5a1410` to `#8a1c12` | **Accent only:** blood traces, sigils, boss energy, telegraphs |
| Fire | candle gold `#ffb050` and torch amber `#ff7a2e` | Small, tight pools of light |
| Fog and void | cold grey-blue `#0a1019` | Never pure black |
| Moon | steel blue `#8ea9e0` | Key light |

**Forbidden:**
- neon
- saturated blue or green magic
- pastel
- glossy plastic
- chrome
- clean, new-looking materials

**Saturation:** only fire, blood and holy fire may be saturated. Everything else is desaturated (the ground is ×0.58 saturation, enemies are graded with `tint.mjs`).

## 3. Characters

Every enemy must:
- look realistic (no cartoon proportions)
- be graded into the palette
- have a readable silhouette from the isometric camera
- have **its own animation set** (no shared clip set across types)
- have its own hit and death behaviour

| Kind (`e.kind`) | In-game name | Role | Look | Motion |
|---|---|---|---|---|
| `templar` | Fallen Templar | Cursed soldier, common | Rusted templar mail, tabard, kite shield (grey-brown, desaturated) | Fikso set, slow measured walk, shield arm held, two sword cuts |
| `ghoul` | Grave Ghoul | Undead and rotting creature, fast | Emaciated grey flesh, long limbs | Own 22-clip set: crawl-to-stand spawn, run, bites and claws, two hit and two death clips |
| `apostate` | Hooded Apostate | Cultist or heretic, ranged | Ragged hood, hidden face, pale hands | Procedural float and sway; crimson hex orbs; dies into ash |
| `knight` | Oathless Paladin | Fallen knight, elite and heavy | Full plate, great helm | Own clip choice and speed; heavy overhead with telegraph; poise (hard to stagger) |
| `boss` | The Forgotten Knight | Boss, 3.5 m | Dark Gothic plate, tattered cloak, huge blade, red point light | Slash, overhead slam, **leap slam**, **whirlwind**, enrage; boss intro |

**Hit reactions:**
- Armoured types (`steel: true`) throw metal sparks and a "clang".
- Flesh types bleed.
- Apostates burst into ash and crimson motes.
- Elites are larger and wear a faint gold aura.

## 4. Environment (Stage 1 target)

- **Ground:** ruined battlefield. Rocky earth, mud, ash, broken stone floor near the chapel, dried blood traces. Photoscanned, desaturated.
- **Architecture:** Gothic chapel and abbey ruins, broken pillars, arches, statues (angel statues, the Stone King, the stelae knight), the ossuary altar, iron fences, cliff and rock walls at the edge.
- **Props:**
  - fire: torches, candle clusters (on altars and graves), braziers, embers
  - war debris: crusader banners (torn, dark red and bone), broken weapons stuck in the ground
  - death: chains, coffins, bones and skull piles
- **Forest:** dead and cursed trees at the edge, fading into fog.

## 5. Lighting and atmosphere

- **Three layers:**
  1. cold moon key (steel blue, casts all large shadows)
  2. warm torch and candle pools (small, tight, flickering)
  3. blue-black fog depth
- **Contrast:** strong. Deep shadows are allowed. Red appears only as accent points: boss light, sigils, telegraphs.
- **Atmosphere:**
  - exponential fog plus low ground mist
  - slow ash fall
  - embers near fires
  - distant fog banks
- **Post:**
  - ACES, exposure 0.92
  - bloom only on fire and holy fire
  - split-tone grade (teal-steel shadows, warm lights)
  - green suppression
  - vignette and grain

## 6. Combat VFX language

- **Weapon trails:** dark-steel motion smear with a thin cold silver edge. Heavy blows shed embers. Never a bright neon ribbon.
- **Impacts:** short, hot spark streaks (velocity-stretched lines), a small warm glint and a brief point light. Armour clangs.
- **Heavy impacts:** a dark dust shockwave ring with a faint hot rim, stone debris chunks with gravity and bounce, ground cracks, camera shake, hitstop.
- **Enemy attacks:**
  - a dark steel smear arc
  - heavy attacks show a **dried-blood-red ground telegraph** during the wind-up
- **Dark magic:** crimson orbs and hexes; ash on hit; never purple or blue neon.
- **Holy fire (player skill "Judgement"):** gold-to-crimson fire pillars, a burning cross scar, embers and ash. It replaces the old blue lightning.
- **Fireballs (2026-12-10 evening):** they cross the screen from the left and the right, low, with a long tail; the core stays amber, never a white blob. Dust and smoke are dark grey at night, never pale beige.
- **Fire (2026-12-10):** everything that burns uses one temperature ramp: ember red, blood orange, amber, candle gold, a pale core. A brazier, a fireball, a burning blow and the boss's slam must read as the same fire.
  - Never a white-out: a blast stays readable as flame with dark smoke and cinders around it. Flash lights stay modest.
  - Heat haze is about one pixel of fine shimmer over a fire. It must never bend a character.
  - Falling fire is announced by a thin dried-blood ring with a swelling core. No filled neon disc.
  - Nothing may cover the view: fire keeps its distance from the lens, and a reward moment (level-up) is a thin candle-gold ring with rising embers, never a bright filled disc or a flash that tints the whole ground.
  - Ground cracks are thin and die away from the centre.
- **Boss:**
  - leap slam (shockwave, debris, cracks)
  - whirlwind (steel smears, ticking damage)
  - enrage (ash burst and shockwave, red tint)

## 7. Animation and camera

- **Heavy armour feel:** slower wind-ups, follow-through, hitstop on contact, knockback by weight (`kbk`), poise for heavy enemies.
- **Camera:**
  - isometric follow
  - wheel zoom (0.62–1.3)
  - auto zoom-out for the boss and crowds
  - shake scaled by impact
  - boss intro cinematic with letterbox and title card
  - sway with sideways movement, a pull-back when a wave starts and on the leap, a short roll on heavy impacts, one beat of hard contrast when a blow lands (2026-12-10)
- **Body language (2026-12-10):** a struck body bends away through chest, neck and head and rebounds; the dodge is a tucked shoulder roll; a swing winds up slowly, strikes fast and recovers with weight.

## 8. UI direction (implemented in 3f)

- **Materials:** Gothic wrought-iron frames, dark leather panels, worn stone, aged parchment for text pages, dried-blood-red sigils and wax seals.
- **Type:**
  - Cinzel for titles
  - Cormorant Garamond for body text
  - roman numerals where it fits
- **Motion:** panels slide or fade in with an iron-gate feel; ember particles on the title screen; subtle candle flicker on highlights.
- **HUD (2026-12-10):** plates, bars and thin rules, not globes and ornament. Life and resource are bars beside a level plate; skills are square tiles with a key tab; menu buttons are small iron plates. Glow is used only for state (low life, a ready skill), never as decoration.
- **Constraint:** every button keeps its real function; no decorative fake buttons.

## 9. Audio direction (implemented in 3g)

- Heavy armour foley on movement.
- Steel-on-steel clangs on armoured hits; flesh impacts on undead.
- Distant bells, a low drone and wind.
- Crackling fire near braziers.
- Boss: a roar, armour stomps, a fire whoosh.
- All sound is synthesised or uses CC0 or CC BY sources (recorded in the CATALOG). The current build is fully synthesised.
- One shared stone-hall reverb; struck steel is built from inharmonic plate partials, bells from church-bell partials (minor-third tierce). A master limiter keeps stacked hits clean.

## 9b. Weapon rarity language

| Rarity | Colour | Drop visual | Blade edge |
|---|---|---|---|
| Common | bone `#cfc6b4` | label only | steel |
| Magic | oxidised steel `#8fa7c4` | short smoky column | blued steel |
| Rare | candle gold `#d9b45e` | taller column, turning ground sigil, slow motes | gold |
| Legendary | blood ember `#d4562e` | tallest column, brighter sigil, steady embers, a toll and a flash on drop | blood ember |

Columns are made of rising wisps, never a flat neon tube.

## 10. Budgets

| Item | Budget |
|---|---|
| Player | up to 60k triangles |
| Common enemy | up to 50k triangles |
| Boss | up to 120k triangles |
| Set piece (one of each: chapel, gate) | up to 110k triangles |
| Large prop | up to 30k triangles |
| Small prop | up to 10k triangles |
| Character textures | 1024² webp |
| Ground textures | 2048² (high quality) / 1024² (low) |
| Scene total | about 3M triangles drawn per frame including shadows (was 4.5M before the 2026-12-09 pass) |
| PC target | 60 fps at 1080p on a mid-range GPU at high quality |

- No circles, rings or warning discs on the floor (user, 2026-12-10).

## 12-21 12:07 갑옷·캐릭터 원칙 추가 (전면 검수 지시 1·7장, 조사 `DARK_FANTASY_ARMOUR_SPEC.md` 10장)
- 갑옷은 몸 위에 얹는 장식이 아니라 한 벌(흉갑+견갑+목깃+등)로 몸을 감싼다. 기본 판금은 그 밑에서 숨긴다.
- 게임 카메라가 먼저: 큰 형태·밝기 대비로 구분, 잔 장식은 근접용. 상체(투구·목깃·견갑)가 먼저.
- 견갑은 기본보다 15~35 % 넓게까지만. 등급 빛은 표면에 옅게, 후광·바닥 원 없음.
- 무기는 손잡이를 쥔다(칼날을 쥐지 않는다), 양손 무기는 두 손이 손잡이의 맞는 자리에.
- 12-21 17:10: 한 벌 갑옷은 갑옷 아래 옷을 어둡게 해 모델의 빈틈이 검은 가죽으로 읽히게 함; 뼈 견갑은 ×0.74로 어둡게(게임 카메라에서 흰 공처럼 튀지 않게).
