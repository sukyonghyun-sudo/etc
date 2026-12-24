// audit helpers: open the private snapshot, start a new game, small DOM/state probes
const { open } = require('./lib'); const path = require('path');
const OUT = path.resolve(__dirname, '../../../_qa/agent_audit');
async function boot({ query = '?fixed&hq', width = 1280, height = 720, begin = true, hold = true, pre = null } = {}) {
  const h = await open({ query, width, height, page: process.env.AV_PAGE || 'game/index.html' }); const { p, step } = h;
  if (pre) { await p.evaluate(pre); await p.reload(); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); }
  await step(5); await p.waitForTimeout(1000); await step(2);
  if (begin) { await p.click('#tnew'); await step(10); if (hold) await p.evaluate(() => __dbg.holdWaves()); await step(30); await p.waitForTimeout(900); await step(3); }
  h.log = (...a) => console.log(...a);
  h.open_ = () => p.evaluate(() => [...document.querySelectorAll('.panel.open')].map(e => e.id.slice(2)));
  h.S = () => p.evaluate(() => { const u = __dbg.ui, P = __dbg.player; return { lvl: u.PS.level, xp: u.PS.xp, gold: u.PS.gold, pot: u.PS.potions, pts: u.PS.pts, hp: Math.round(P.hp), maxHp: P.maxHp, mana: Math.round(P.mana), inv: u.INV.filter(Boolean).length, eq: Object.fromEntries(Object.entries(u.EQ).map(([k, v]) => [k, v && v.name])), wave: __dbg.wave, st: P.st, pos: [+P.pos.x.toFixed(2), +P.pos.z.toFixed(2)] }; });
  h.shotO = n => h.shot(OUT + '/' + n + '.png');
  h.wait = async (ms = 300) => { await p.waitForTimeout(ms); await step(2); };
  return h;
}
module.exports = { boot, OUT };
