// node tools/hulls.mjs : wraps every puppet's head, hair and body in a few dozen balls, so that the game can keep them out of each other. Run again after live.py and wig.py. Single loose fibres do not count.
import fs from 'fs'; import { unpack } from '../game/engine.js';
const dir = new URL('../game/3d/', import.meta.url).pathname, CELL = .62;
for (const n of process.argv[2] ? process.argv.slice(2) : ['bang', 'band', 'nubi', 'chuk', 'yeong', 'nugu', 'dani', 'button', 'oks']) {
  const f = `${dir}${n}.json`; if (!fs.existsSync(f)) continue; const d = JSON.parse(fs.readFileSync(f)), v = await unpack(d.v), s = new Int16Array(v.buffer), hs = new Int16Array((await unpack(d.hs)).buffer), hb = await unpack(d.hb), cell = {}, q = v => v / 32767 * 4;
  const add = (b, hair, p) => { const k = [b, hair, ...p.map(x => Math.floor(x / CELL + .5))].join(); (cell[k] ||= { b, hair, p: [] }).p.push(p); };
  for (let i = 0; i < v.length / 32; i++) { let b = v[i * 32 + 24], p = [0, 1, 2].map(c => q(s[i * 16 + c])); if (b === 3) b = 2; if (b === 0 || b === 1) { if (p[1] < -.4) continue; b = p[1] > 1.15 ? 1 : 0; } else if (b !== 2) continue; add(b, 0, p); }
  for (let i = 0; i < d.strands; i++) if (hb[i * 2 + 1] < 64) for (let k = 0; k < d.knots; k++) add(hb[i * 2], 1, [0, 1, 2].map(c => q(hs[(i * d.knots + k) * 4 + c])));
  d.hull = Object.values(cell).filter(c => c.p.length > (c.hair ? 12 : 3)).map(c => { const m = [0, 1, 2].map(i => { const a = c.p.map(p => p[i]); return (Math.min(...a) + Math.max(...a)) / 2; }), r = c.p.map(p => Math.hypot(...p.map((x, i) => x - m[i]))).sort((a, b) => a - b); return [c.b, c.hair, ...[...m, r[r.length * .9 | 0]].map(x => +x.toFixed(3))]; });
  fs.writeFileSync(f, JSON.stringify(d)); console.log(n, d.hull.length, 'balls', d.hull.filter(h => h[1]).length, 'of them hair');
}
