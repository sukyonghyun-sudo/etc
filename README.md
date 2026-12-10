# etc

## Ashen Vale — a dark-fantasy action RPG (PC, browser)

A grim crusader world built on three.js. The first stage is the Ashen Vale:
- a battlefield graveyard around a collapsed Gothic chapel
- waves of fallen templars, grave ghouls, hooded apostates and oathless paladins
- the Forgotten Knight as the boss

**Run:**

```
cd game && python3 -m http.server 8766
```

Then open `http://localhost:8766/index.html` (add `?hq` for high quality).

**Rebuild after editing `game/src`:**

```
cd game/src && python3 mk.py ../index.html
```

**Handoff:** start with `DARK_FANTASY_HANDOFF.md` (Korean): current state, build/test/publish steps, open issues.

**Project documents** (read in this order):
1. `DARK_FANTASY_MASTER_PLAN.md`
2. `DARK_FANTASY_PROGRESS.md`
3. `DARK_FANTASY_NEXT_TASKS.md`
4. `DARK_FANTASY_ART_DIRECTION.md`
5. `DARK_FANTASY_ASSET_CATALOG.md`: every asset, its author and its licence. All are CC0, CC BY 4.0, SIL OFL or MIT, and all allow commercial use. CC BY authors are credited in the in-game Credits.
