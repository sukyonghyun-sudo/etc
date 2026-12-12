// Leg pose audit (12-12 user DM 21:08 "legs still bent like that ... can't you tell a strange pose? check them all"): every monster's every gallery clip and
// the hero's every move with each weapon kind, sampled through the gallery (the game's own update path, pose fixes included). For each leg, each sample:
// hip H, knee K, ankle A, toe T (world). Standards:
//  reverse knee  - the knee bent at least 25 degrees and pointing more than 110 degrees off his facing (not in falls or crawls): a leg bent backwards
//  side knee     - bent at least 25 degrees, the knee 60-110 degrees off his facing
//  high heel kick- a foot off the ground with its knee folded past 75 degrees (heel kicked up, sole to the sky)
//  toe down      - the foot pitched more than 45 degrees further toes-down than in the rig's rest pose (not in falls)
//  foot back     - the foot turned to point backwards against the body's facing (toe . facing <= -0.3; not in falls or crawls)
//  idle lift     - in a standing idle, one ankle more than a quarter of the hip height above the other
// usage: node gpose.js outDir [kinds comma list|all] [hero:1] [extra query]
const { open } = require('./lib'); const fs = require('fs'); const [, , O, KS, HERO, XQ] = process.argv; fs.mkdirSync(O, { recursive: true });
const MEASURE = () => { const D = __dbg, T = D.THREE, g = D.gal;
  const legsOf = m => { if (m._legs) return m._legs; const by = {}; m.traverse(o => { if (o.isBone) by[o.name.replace(/^mixamorig/, '').replace(/_\d+$/, '')] = o; });
    const pick = a => a.map(n => by[n]).find(Boolean); const out = [];
    for (const [s, Sd, l] of [['L', 'Left', 'l'], ['R', 'Right', 'r']]) {
      const H = pick([Sd + 'UpLeg', 'Upper_leg' + s, s + '_leg', 'thigh_stretch' + l, 'leg' + s]), K = pick([Sd + 'Leg', 'Bottom_low_leg' + s, s + '_knee', 'leg_stretch' + l, 'leg2' + s]),
        A = pick([Sd + 'Foot', 'Foot' + s, s + '_ankle', 'foot' + l, 'foot' + s]), To = pick([Sd + 'ToeBase', 'Toe' + s, s + '_toes', 'toes_01' + l, 'foot' + s + '_end']);
      if (H && K && A && To) { let p0 = 0; m.traverse(o => { if (!o.isSkinnedMesh || p0) return; const sk = o.skeleton, ia = sk.bones.indexOf(A), it = sk.bones.indexOf(To); if (ia < 0 || it < 0) return;
          const pa = new T.Vector3().setFromMatrixPosition(sk.boneInverses[ia].clone().invert()), pt = new T.Vector3().setFromMatrixPosition(sk.boneInverses[it].clone().invert()).sub(pa); p0 = Math.asin(pt.y / pt.length()) * 57.3 || 1e-3; });
        out.push({ s, H, K, A, T: To, p0 }); } }
    return m._legs = out; };
  window.__poseM = (actor, ry) => { const m = actor.model; m.updateMatrixWorld(true); const L = legsOf(m); const P = b => new T.Vector3().setFromMatrixPosition(b.matrixWorld);
    const f = new T.Vector3(Math.sin(ry), 0, Math.cos(ry)); const res = [];
    for (const l of L) { const H = P(l.H), K = P(l.K), A = P(l.A), To = P(l.T); const ax = A.clone().sub(H), axl = ax.length(); ax.normalize();
      const hk = K.clone().sub(H), ka = A.clone().sub(K); const th = hk.angleTo(ka) * 57.3; const n = hk.clone().addScaledVector(ax, -hk.dot(ax)); const nl = n.length(); if (nl > 1e-4) n.multiplyScalar(1 / nl);
      const t = To.clone().sub(A); const tl = t.length(); const tp = t.clone().addScaledVector(ax, -t.dot(ax)).normalize(); const sd = new T.Vector3().crossVectors(ax, tp);
      const kf = nl > 1e-4 ? n.dot(tp) : 1, ks = nl > 1e-4 ? Math.abs(n.dot(sd)) : 0, pitch = Math.asin(Math.max(-1, Math.min(1, t.y / tl))) * 57.3;
      const th2 = new T.Vector3(t.x, 0, t.z); const fb = th2.length() > 0.4 * tl ? th2.normalize().dot(f) : 1;
      const d = f.clone().addScaledVector(ax, -f.dot(ax)); const dl = d.length(); const kd = nl > 0.04 * axl && dl > 0.35 ? Math.acos(Math.max(-1, Math.min(1, n.dot(d.normalize())))) * 57.3 : 0;
      res.push({ s: l.s, th: +th.toFixed(1), kf: +kf.toFixed(2), ks: +ks.toFixed(2), kd: +kd.toFixed(0), pitch: +(pitch - l.p0).toFixed(0), fb: +fb.toFixed(2), ay: +A.y.toFixed(3), hy: +H.y.toFixed(3) }); }
    return res; }; };
(async () => { const { b, p, errs, step } = await open({ query: '?fixed&hq' + (XQ || ''), width: 900, height: 800 });
  await step(8); await p.click('#tgal'); await step(10); await p.addStyleTag({ content: '#gal{opacity:0!important;pointer-events:none!important}' }); await p.evaluate(MEASURE); await p.evaluate(() => { __dbg.gal.auto = false; });
  const report = [];
  const judge = (who, clip, S, standing, fall, crawl) => { const flags = {}; let worst = {};
    S.forEach((legs, i) => { for (const l of legs) {
      const add = (k, v, info) => { if (!flags[k] || v > flags[k].v) flags[k] = { v, i, info }; };
      if (!fall && !crawl && l.th >= 25 && l.kd >= 110) add('reverse knee', l.th * l.kd / 90, `${l.s} bend ${l.th} knee ${l.kd} deg off his facing`);
      else if (!fall && !crawl && l.th >= 25 && l.kd >= 60) add('side knee', l.th * l.kd / 90, `${l.s} bend ${l.th} knee ${l.kd} deg off his facing`);
      if (!fall && l.th >= 75 && l.ay - Math.min(...legs.map(q => q.ay)) > 0.12 * (l.hy - l.ay)) add('high heel kick', l.th, `${l.s} foot off the ground, knee folded ${l.th}`);
      if (!fall && l.pitch <= -45) add('toe down', -l.pitch, `${l.s} pitch ${l.pitch} from rest`);
      if (!fall && !crawl && l.fb <= -0.3) add('foot back', -l.fb, `${l.s} facing ${l.fb}`); }
      if (standing && legs.length === 2) { const d = Math.abs(legs[0].ay - legs[1].ay), hh = (legs[0].hy + legs[1].hy) / 2 - Math.min(legs[0].ay, legs[1].ay); if (d > 0.25 * hh) { const v = d / hh; if (!flags['idle lift'] || v > flags['idle lift'].v) flags['idle lift'] = { v, i, info: `ankles ${legs[0].ay} / ${legs[1].ay}, hip height ${hh.toFixed(2)}` }; } } });
    const r = { who, clip, n: S.length, flags }; report.push(r); console.log(who, '|', clip, '|', S.length ? (Object.keys(flags).length ? Object.entries(flags).map(([k, f]) => `${k} @${f.i} (${f.info})`).join('; ') : 'ok') : 'NO LEGS'); return r; };
  const shoot = async (name, sampleIdx, replay, getActorRy) => { await replay(); for (let i = 0; i <= sampleIdx; i++) await step(3);
    for (const [v, dy] of [['side', Math.PI / 2], ['front', 0.3]]) { await p.evaluate(dy => { const G = __dbg.gal; G.yaw = G.ry + dy; G.pitch = 0.12; G.sx = G.sy = 0; const cp = Math.cos(G.pitch), s = (G.mon || __dbg.player).pos, h = G.h || 2; const look = new __dbg.THREE.Vector3(s.x, h * 0.5, s.z); const c = __dbg.camera; c.position.set(look.x + Math.sin(G.yaw) * cp * G.dist, look.y + Math.sin(G.pitch) * G.dist, look.z + Math.cos(G.yaw) * cp * G.dist); c.lookAt(look); c.updateMatrixWorld(); __dbg.composer.render(); }, dy); await p.screenshot({ path: O + name + '_' + v + '.png', clip: { x: 150, y: 50, width: 600, height: 700 } }); } };
  // monsters
  const tabs = await p.$$eval('[data-gt]', bs => bs.map(b => b.dataset.gt)); const mt = tabs.find(t => t !== 'hero');
  await p.evaluate(t => document.querySelector(`[data-gt="${t}"]`).click(), mt); await step(5);
  let kinds = await p.$$eval('[data-gk]', bs => bs.map(b => [b.dataset.gk, b.textContent])); if (KS && KS !== 'all') kinds = kinds.filter(([k]) => KS.split(',').includes(k));
  for (const [k, kl] of kinds) { await p.evaluate(k => document.querySelector(`[data-gk="${k}"]`).click(), k); await step(5);
    const clips = await p.$$eval('[data-gc]', bs => bs.map(b => [b.dataset.gc, b.textContent]));
    for (const [ci, cl] of clips) { const play = async () => { await p.evaluate(ci => document.querySelector(`[data-gc="${ci}"]`).click(), ci); await step(6); };
      await play(); const dur = await p.evaluate(() => { const e = __dbg.gal.mon; const a = e.tp.g.animations.find(c => c.name === e.curName); return a ? a.duration : 3; });
      const N = Math.min(60, Math.ceil(Math.min(dur, 10) * 10)); const S = [];
      for (let i = 0; i < N; i++) { await step(3); S.push(await p.evaluate(() => window.__poseM(__dbg.gal.mon, __dbg.gal.mon.root.rotation.y))); }
      const fall = /쓰러짐|death/i.test(cl), crawl = k === 'ghoul' || k === 'eater', standing = cl === '대기' && k !== 'hanged';
      const r = judge(k + ' ' + kl, cl, S, standing, fall, crawl);
      if (Object.keys(r.flags).length) { const w = Object.values(r.flags).sort((a, b) => b.v - a.v)[0]; await shoot(`${k}_${ci}`, w.i, play); r.shot = `${k}_${ci}`; } } }
  // the hero
  if (HERO) { await p.evaluate(() => document.querySelector('[data-gt="hero"]').click()); await step(5);
    const setTo = async (k, l) => { for (let i = 0; i < 14; i++) { const v = await p.$eval(`#gbody .g-row:has([data-gs="${k}"]) .g-v`, e => e.textContent); if (v === l) return; await p.evaluate(k => document.querySelector(`[data-gs="${k}"][data-d="1"]`).click(), k); await step(1); } throw new Error('no ' + l); };
    for (const wl of ['대검', '철퇴', '전쟁 낫']) { await setTo('weapon', wl);
      const moves = await p.$$eval('[data-gm]', bs => bs.map(b => [b.dataset.gm, b.textContent]));
      for (const [m, ml] of moves) { const play = async () => { await p.evaluate(m => document.querySelector(`[data-gm="${m}"]`).click(), m); await step(2); };
        await play(); const S = []; const N = m === 'idle' || m === 'run' ? 30 : 36;
        for (let i = 0; i < N; i++) { await step(3); S.push(await p.evaluate(() => window.__poseM(__dbg.player, __dbg.player.root.rotation.y))); }
        const r = judge('hero ' + wl, ml, S, m === 'idle', m === 'death', false);
        if (Object.keys(r.flags).length) { const w = Object.values(r.flags).sort((a, b) => b.v - a.v)[0]; await shoot(`hero_${wl}_${m}`, w.i, play); r.shot = `hero_${wl}_${m}`; }
        await p.evaluate(() => document.querySelector('[data-gm="idle"]').click()); await step(20); } } }
  fs.writeFileSync(O + 'report.json', JSON.stringify(report, null, 1)); console.log('errors', errs.length, errs.slice(0, 3)); await b.close(); })();
