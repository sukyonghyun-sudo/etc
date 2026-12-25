// R93 (12-25 K65): the sound set. Every take of one sound within 2.5 dB of its mates as played, the ambience loops without a step where they start over, and the boss's low bed on while any big boss lives.
//   node game/tools/qa/gsound.js [query]     "&sndold" must FAIL
const { open } = require('./lib'); const X = process.argv[2] || '';
(async () => { let bad = 0; const ck = (n, ok, v) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'BAD ', n, JSON.stringify(v)); };
  const { b, p, errs, step } = await open({ query: '?fixed&hq&nomusic' + X }); await step(5); await p.click('#tnew'); await step(10);
  await p.waitForFunction(() => { const S = __dbg.SND; return S.whoosh && S.whoosh.length === 3 && S.step && S.step.length === 4 && S.ui_page && __dbg.AMB.amb_boss; }, null, { timeout: 60000 }); await p.waitForTimeout(1500);
  const R = await p.evaluate(() => { const S = __dbg.SND, ld = (d, i0, n) => { let a = 0; for (let i = i0; i < i0 + n; i++) a += d[i] * d[i]; return 10 * Math.log10(a / n + 1e-9); };
    const loud = b => { const d = b.getChannelData(0), n = Math.floor(b.sampleRate * 0.01), E = []; for (let i = 0; i + n <= d.length; i += n) E.push(Math.pow(10, ld(d, i, n) / 20)); E.sort((x, y) => y - x); const m = Math.max(1, E.length >> 2); return 20 * Math.log10(E.slice(0, m).reduce((x, y) => x + y) / m); };
    const takes = {}; for (const k in S) if (S[k].length > 1) { const v = S[k].map((b, i) => loud(b) + 20 * Math.log10(__dbg.sndEq(S[k], i))); takes[k] = +(Math.max(...v) - Math.min(...v)).toFixed(1); }
    const seam = {}; for (const k of ['amb_wind', 'amb_drone', 'amb_fire', 'amb_boss']) { const b = S[k][0], d = b.getChannelData(0), a = b._loop ? 0 : Math.floor(b.sampleRate * 0.06), e = d.length - a, n = Math.floor(b.sampleRate * 0.2); seam[k] = [+(ld(d, a, n) - ld(d, e - n, n)).toFixed(1), +Math.abs(d[a] - d[e - 1]).toFixed(3)]; }
    return { takes, seam, n: Object.keys(S).length }; });
  ck('takes within 2.5 dB', Object.values(R.takes).every(v => v <= 2.5), R.takes); ck('loops: under 6 dB and no jump over 0.05 at the seam [dB, jump]', Object.values(R.seam).every(v => Math.abs(v[0]) < 6 && v[1] < 0.05), R.seam);
  const bed = () => p.evaluate(() => +__dbg.AMB.amb_boss.gain.value.toFixed(2)); ck('no boss: bed silent', await bed() < 0.05, await bed());
  await p.evaluate(() => __dbg.setWave(2)); let big = null; for (let i = 0; i < 200 && !big; i++) { await step(5); big = await p.evaluate(() => { __dbg.player.iframe = 999; const e = __dbg.enemies.find(e => e.alive && e.mb && e.mb.big); return e ? document.getElementById('bn').textContent : null; }); }
  await p.waitForTimeout(5000); ck('a big boss lives: bed on', big && await bed() > 0.4, [big, await bed()]); ck('errors 0', !errs.length, errs.slice(0, 2)); console.log(bad ? 'FAIL ' + bad : 'PASS'); await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
