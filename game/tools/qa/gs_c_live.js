// the built game through its real loop and its own camera: a fresh templar walks up to the hero and attacks
const L = 'D:/claude-work/ashen-vale/game/tools/qa/gs_lib.js'; delete require.cache[require.resolve(L)]; const { sheet, OUT } = require(L); const rows = [], files = [], zooms = [];
await p.evaluate(() => { const G = __gt; G.unstudio(); G.hud(true); for (const e of __dbg.enemies.splice(0)) e.remove(); __dbg.setWave(0); const P = __dbg.player; P.maxHp = P.hp = 1e7; P.pos.set(2, 0, 4);
  const e = __dbg.spawnEnemy('templar'); e.pos.set(P.pos.x - 4.5, 0, P.pos.z + 0.6); window.__e2 = e; });
await step(30); const seen = {};
for (let i = 0; i < 160; i++) { await step(2); const s = await p.evaluate(() => { const e = window.__e2, T = __dbg.THREE; const m = __gt.meas(e); const v = new T.Vector3().setFromMatrixPosition(e.grip[1].matrixWorld).project(__dbg.camera); return { st: e.st, clip: e.curName, t: +e.cur.time.toFixed(2), s: m.s, off: m.off, x: (v.x + 1) * 640, y: (1 - v.y) * 360, hp: e.hp }; });
  rows.push(s.st + '/' + s.clip + '@' + s.t + ' s=' + s.s + ' off=' + s.off); const key = s.clip + (s.st === 'atk' ? '_' + Math.floor(s.t / 0.2) : ''); if (seen[key] || files.length >= 12) continue; seen[key] = 1;
  const f = OUT + 'raw/live_' + String(i).padStart(3, '0') + '_' + s.clip + '_' + s.t + '.png'; await shot(f); files.push([s.clip + ' t' + s.t, f]);
  const z = OUT + 'raw/livez_' + String(i).padStart(3, '0') + '.png'; await shot(z, { x: Math.max(0, Math.min(980, s.x - 150)), y: Math.max(0, Math.min(420, s.y - 150)), width: 300, height: 300 }); zooms.push([s.clip + ' t' + s.t, z]); }
const bad = rows.filter(r => !/s=0\.10\d off=0\.0[01]/.test(r));
return sheet('final_4_live_game_camera.png', 4, 0.5, files) + sheet('final_4b_live_game_camera_zoom.png', 6, 1, zooms) + 'frames ' + rows.length + ', frames where the fist is not on the hilt: ' + bad.length + ' ' + bad.slice(0, 5).join(' | ') + '\nstates: ' + [...new Set(rows.map(r => r.split('@')[0]))].join(' ');
