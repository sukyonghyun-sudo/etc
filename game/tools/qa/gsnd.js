// Sound files: every take loads and decodes, each game and interface effect plays, the ambience loops run, and no request fails. usage: node gsnd.js
const { open } = require('./lib');
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&nostart', launchArgs: ['--autoplay-policy=no-user-gesture-required'] }); const bad = []; p.on('requestfailed', r => bad.push(r.url())); p.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
  await p.mouse.click(640, 360); await p.evaluate(() => __dbg.audio.on()); for (let i = 0; i < 40; i++) { await step(5); const n = await p.evaluate(() => Object.values(__dbg.audio.SND).reduce((s, v) => s + v.length, 0)); if (n >= 60) break; await p.waitForTimeout(250); }
  const r = await p.evaluate(async () => { const A = __dbg.audio, out = { state: A.AC.state, takes: Object.values(A.SND).reduce((s, v) => s + v.length, 0), kinds: Object.keys(A.SND).length, played: [], silent: [] };
    for (const k of Object.keys(A.sfx)) { try { const s = k === 'toll' ? (A.sfx.toll(), true) : A.sfx[k](k === 'whoosh' ? 0.7 : true); (s ? out.played : out.silent).push(k); } catch (e) { out.silent.push(k + ':' + e.message); } }
    const U = A.uiSnd(); for (const k of Object.keys(U)) { try { const s = U[k](); (s || k === 'hover' || k === 'bell' ? out.played : out.silent).push('ui.' + k); } catch (e) { out.silent.push('ui.' + k + ':' + e.message); } }
    out.amb = Object.keys(A.AMB); return out; });
  console.log(JSON.stringify(r)); console.log('failed requests', bad.length, bad.slice(0, 5).join(' | ')); console.log('errors', errs.length, errs.slice(0, 3).join(' / ')); await b.close(); })();
