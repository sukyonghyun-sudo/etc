// Rotating boss waves (12-12 user DM 22:55 "always the same boss"): with ?bossrot=k, wave 3 brings boss k; it is shot through the game camera and close
// from the front, fights the hero for 15 s, is killed, and the loot, the bosses count and the next wave are checked. usage: node gbossrot.js outDir rot[,rot...]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, RS0] = process.argv; fs.mkdirSync(O, { recursive: true });
(async () => { for (const rot of (RS0 || '0,1,2,3').split(',')) { const { b, p, errs, step } = await open({ query: '?fixed&hq&bossrot=' + rot, width: 1280, height: 720 }); await step(6);
    await p.evaluate(() => { __dbg.ui.begin(false); const P = __dbg.player; P.maxHp = P.hp = 1e9; __dbg.setWave(2); for (const e of __dbg.enemies.splice(0)) e.remove(); }); await step(40);
    for (let i = 0; i < 40; i++) { await step(5); await p.evaluate(() => { for (const e of __dbg.enemies) if (!e.mb && !e.boss && e.alive) { e.hp = 0; } }); }
    const info = await p.evaluate(() => { const B = __dbg.enemies.find(e => e.boss || e.mb); const P = __dbg.player; return B ? { wave: __dbg.wave, kind: B.nm, name: B.mb ? B.mb.n : '잊혀진 기사', hp: Math.round(B.maxHp), scale: +B.root.scale.x.toFixed(2), d: +B.pos.distanceTo(P.pos).toFixed(1), bar: document.getElementById('boss').style.display, bn: document.getElementById('bn').textContent, bosses: __dbg.ui.PS.bosses } : { wave: __dbg.wave, none: true }; });
    console.log('rot', rot, JSON.stringify(info));
    await p.screenshot({ path: `${O}r${rot}_game.png` });
    await p.evaluate(() => { const B = __dbg.enemies.find(e => e.boss || e.mb); const P = __dbg.player; P.pos.set(B.pos.x + Math.sin(B.root.rotation.y) * 5, 0, B.pos.z + Math.cos(B.root.rotation.y) * 5); }); await step(20);
    for (let i = 0; i < 30; i++) { if (i % 6 === 3) await p.evaluate(c => __dbg.strike(c), i % 3); await step(15); }
    await p.evaluate(() => { const B = __dbg.enemies.find(e => e.boss || e.mb); const c = __dbg.camera, ry = B.root.rotation.y, h = 2.2 * B.root.scale.x; c.position.set(B.pos.x + Math.sin(ry) * h * 2.4, h * 0.75, B.pos.z + Math.cos(ry) * h * 2.4); c.lookAt(B.pos.x, h * 0.5, B.pos.z); c.updateMatrixWorld(); __dbg.composer.render(); });
    await p.screenshot({ path: `${O}r${rot}_front.png` });
    const after = await p.evaluate(() => { const B = __dbg.enemies.find(e => e.boss || e.mb); const hp = B.hp, mx = B.maxHp; B.hp = 1; return { hpLeft: +(hp / mx).toFixed(2), enraged: !!B.enraged }; });
    for (let i = 0; i < 12; i++) { await p.evaluate(() => { const B = __dbg.enemies.find(e => (e.boss || e.mb) && e.alive); if (B) __dbg.hurtEnemy(B, 50, __dbg.player.pos); }); await step(10); const dead = await p.evaluate(() => !__dbg.enemies.some(e => (e.boss || e.mb) && e.alive)); if (dead) break; }
    await step(30); const end = await p.evaluate(() => ({ dead: !__dbg.enemies.some(e => (e.boss || e.mb) && e.alive), bosses: __dbg.ui.PS.bosses, loot: __dbg.LOOT ? __dbg.LOOT.length : 'n/a' }));
    for (let i = 0; i < 40; i++) { await step(5); await p.evaluate(() => { for (const e of __dbg.enemies) if (e.alive) e.hp = 0; }); }
    console.log('rot', rot, 'after 15 s of fight', JSON.stringify(after), 'killed', JSON.stringify(end), 'wave now', await p.evaluate(() => __dbg.wave), 'errors', errs.length, errs.slice(0, 2)); await b.close(); } })();
