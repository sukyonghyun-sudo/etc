import { BEAT } from './motion.js';
import { OPT } from './ui.js';
// Every sound is a recording (sounds/all.bin, see CREDITS.md): real strings for the waltz, real stone, cloth, breath and glass for the rest.
// Only the bell and the echo of the nave are computed.
const A = (n, k) => Array.from({ length: k }, (_, i) => n + (i + 1)), rnd = (a, b) => a + Math.random() * (b - a), st2 = n => Math.pow(2, n / 12), cl = v => Math.max(-1, Math.min(1, v || 0));
const NOTE = { C: 0, Cs: 1, D: 2, Ds: 3, E: 4, F: 5, Fs: 6, G: 7, Gs: 8, A: 9, As: 10, B: 11 };
const STEP = A('step', 6), WET = A('wet', 3), WADE = A('wade', 4), SHARD = A('shard', 3), AIR = A('air', 3), SCRAPE = A('scrape', 5), RIP = A('rip', 4), CRACK = A('crack', 3), SPLAT = A('splat', 3), FALL = A('fall', 3), PAGE = A('page', 3), EFFORT = A('effort', 4), HIT = A('hit', 3);

const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1;

export class Music {
  constructor() {
    this.tense = 0; this.fire = 0; this.on = false; this.decay = 0; this.sag = 0; this.bare = 0; this.hush = 0; this.i = 0; this.B = {}; this.O = {}; this.inst = {}; this.last = {};
    this.pack = fetch((window.asset || (u => u))('./sounds/all.bin')).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(e => { console.warn('sound', e.message); return null; });
  }
  start() {
    if (this.ac) { this.touch(); this.level(); return; } if (!this.build()) return; this.unpack(); setInterval(() => this.tick(), 40);
    // Put away or locked, a phone takes the sound device from the page, and may hand back one that says it runs and stays silent.
    // So: ask for it again on return, and on the first touch after that build a new one wherever the old cannot be trusted.
    const back = () => { if (!document.hidden && this.away) this.ac.resume().catch(() => {}); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.away = true; this.ac.suspend().catch(() => {}); } else back(); }); addEventListener('pagehide', () => { this.away = true; }); for (const e of ['pageshow', 'focus']) addEventListener(e, back);
    for (const e of ['touchend', 'mousedown', 'keydown', 'click']) addEventListener(e, () => this.touch(), true);
  }
  // Loudness: `k` is the scene's own wish, the rest is the player's.
  level(k = 1) { this.k = k; if (!this.m) return; this.m.gain.value = .62 * k * (this.dk ?? 1) * OPT.vol; this.od.gain.value = 2.35 * OPT.mus; this.ow.gain.value = 1.55 * OPT.mus; }
  duck(k) { this.dk = k; this.level(this.k); }
  // Called from inside a tap or key press, the only moment a phone lets sound begin.
  touch() {
    if (document.hidden) return; const now = performance.now(), dead = now - this.moved > 700, st = this.ac.state;
    if (this.ready && (st == 'closed' || this.away && (IOS || dead) || dead && now - (this.asked ?? now) > 700)) { const old = this.ac; this.build(); if (old.state != 'closed') old.close().catch(() => {}); this.asked = null; }
    else if (dead) this.asked ??= now; else this.asked = null;
    this.away = false; if (this.ac.state != 'running') this.ac.resume().catch(() => {});
  }
  // The whole chain from instruments to ear. The recordings are kept, so it can be built again at any time.
  build() {
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    const ac = this.ac = new C(), m = this.m = ac.createGain(), cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = .004; cp.release.value = .22; m.gain.value = .5;
    const sat = ac.createWaveShaper(), W = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 1.6, a = Math.abs(x); W[i] = Math.sign(x) * (a < .6 ? a : .6 + .33 * Math.tanh((a - .6) / .33)); } sat.curve = W; const pre = ac.createGain(); pre.gain.value = 1 / 1.6; m.connect(cp).connect(pre).connect(sat).connect(ac.destination); // nothing ever clips
    const cv = this.rv = ac.createConvolver(), w = ac.createGain(); if (this.ir?.sampleRate != ac.sampleRate) this.ir = this.nave(); cv.buffer = this.ir; w.gain.value = .5; cv.connect(w).connect(m);
    // The orchestra plays at the far end of the hall, so it is softer and duller than what happens beside you.
    const o = this.orch = ac.createBiquadFilter(), od = ac.createGain(), ow = ac.createGain(); o.type = 'lowpass'; o.frequency.value = 5200; this.od = od; this.ow = ow; this.level(this.k); o.connect(od).connect(m); o.connect(ow).connect(cv);
    this.next = this.tn = ac.currentTime + .1; this.mur = this.fb = null; this.nf = []; this.ct = -1; this.moved = performance.now(); return true;
  }
  async unpack() {
    const b = await this.pack; if (!b) return; const n = new DataView(b).getUint32(0, true), T = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n)));
    await Promise.all(Object.entries(T).map(([k, [at, len, on, cents = 0]]) => new Promise(done => {
      const ok = q => { this.B[k] = q; this.O[k] = [on, cents]; const t = /^([vcbh])([A-G]s?)(\d)$/.exec(k); if (t) (this.inst[t[1]] ??= []).push([12 * (+t[3] + 1) + NOTE[t[2]], k]); done(); };
      this.ac.decodeAudioData(b.slice(4 + n + at, 4 + n + at + len), ok, () => { console.warn('sound', k); done(); });
    }))); this.pack = null; this.ready = true;
  }
  // Echo of a stone nave: a few hard early returns, then a tail whose highs die first.
  nave() {
    const ac = this.ac, r = ac.sampleRate, L = r * 3.6 | 0, ir = ac.createBuffer(2, L, r);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0, z = 0; for (let i = 0; i < L; i++) { const t = i / r, k = .06 + .62 * Math.exp(-t * 2.6); y += ((Math.random() * 2 - 1) - y) * k; z += (y - z) * .012; d[i] = (y - z) * Math.exp(-t * 1.75) * Math.min(1, t / .035) * 1.5; } for (const [t, v] of [[.013, .5], [.021, .42], [.034, .36], [.047, .28], [.071, .22]]) { const i = (t + c * .0031) * r | 0; for (let k = 0; k < 60; k++) d[i + k] += v * Math.exp(-k / 12) * (Math.random() * 2 - 1); } }
    return ir;
  }
  get live() { return this.ac?.state == 'running' && this.ready; }
  // One recording. v volume, rate speed, pan side, wet echo, lo/hi filters, off/len part of it, fade.
  play(k, { t = 0, v = 1, rate = 1, pan = 0, wet = .35, lo = 0, hi = 0, off = 0, len = 0, att = 0, rel = .06, to = this.m, loop = false, vary = .05, bend = 0 } = {}) {
    if (!this.live) return null; if (Array.isArray(k)) { let n; do n = k[Math.random() * k.length | 0]; while (k.length > 1 && n == this.last[k[0]]); this.last[k[0]] = n; k = n; }
    const a = this.ac, b = this.B[k]; if (!b) return null; const s = a.createBufferSource(), g = a.createGain(), at = Math.max(a.currentTime, t || a.currentTime); s.buffer = b; const r = rate * (1 + (Math.random() - .5) * 2 * vary); s.playbackRate.setValueAtTime(r, at); s.loop = loop; if (bend) s.playbackRate.linearRampToValueAtTime(r * bend, at + (len || b.duration / r));
    let n = s; const f = (type, q) => { const x = a.createBiquadFilter(); x.type = type; x.frequency.value = q; n.connect(x); n = x; }; if (lo) f('highpass', lo); if (hi) f('lowpass', hi); n.connect(g); n = g; if (pan && a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = cl(pan); n.connect(p); n = p; }
    n.connect(to); if (wet) { const w = a.createGain(); w.gain.value = wet; n.connect(w).connect(this.rv); }
    if (att) { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + att); } else g.gain.setValueAtTime(v, at); if (len) { g.gain.setValueAtTime(v, Math.max(at + att, at + len - rel)); g.gain.exponentialRampToValueAtTime(.0006, at + len); }
    s.start(at, off); if (len) s.stop(at + len + .02); s.g = g; return s;
  }
  // A note on a real instrument: the nearest recorded pitch, started early enough that it speaks on the beat.
  note(p, n, t, d, v, { det = 0, wet = 0, to = this.orch, att = 0, rel = .22, hi = 0, bend = 0 } = {}) {
    const L = this.inst[p]; if (!L || !this.live) return; let b = L[0]; for (const q of L) if (Math.abs(q[0] - n) < Math.abs(b[0] - n)) b = q; const [on, ct] = this.O[b[1]], o = Math.min(on, .25), rate = st2(n - b[0] + (det - ct) / 100);
    return this.play(b[1], { t: Math.max(this.ac.currentTime, t - .012), v, rate, off: Math.max(0, o - .02), len: d, rel: Math.min(rel, d * .6), att: att || (p == 'h' ? .001 : .014), wet, to, hi, vary: 0, bend });
  }
  tick() {
    if (this.ac.currentTime != this.ct) { this.ct = this.ac.currentTime; this.moved = performance.now(); }
    if (!this.live) { this.next = this.ac.currentTime + .08; return; } if (!this.mur) this.room(); const now = this.ac.currentTime;
    this.mur?.gain.setTargetAtTime(this.on && !this.hush ? .17 : 0, now, this.on && !this.hush ? 1.2 : .10); this.fb?.gain.setTargetAtTime(this.fire * .75, now, .8); this.dread();
    if (!this.on) { this.next = now + .08; return; }
    const CH = [[38, 57, 62, 65], [38, 57, 62, 65], [43, 58, 62, 67], [45, 57, 61, 64], [38, 57, 62, 65], [34, 58, 62, 65], [43, 58, 62, 67], [45, 57, 61, 67]];
    const ME = [[74, 77, 81], [82, 81, 77], [79, 82, 86], [85, 0, 81], [86, 81, 77], [74, 77, 82], [81, 79, 76], [73, 76, 79], [77, 76, 74], [81, 0, 86], [87, 86, 82], [81, 85, 88], [89, 86, 81], [82, 77, 74], [76, 79, 76], [74, 0, 0]];
    while (this.next < now + .15) {
      const b = this.i / 3 | 0, k = this.i % 3, c = CH[b % 8], t = this.next, m = ME[b % 16][k], q = BEAT * this.beat(), D = this.decay, sour = () => (Math.random() - .5) * 60 * D - 38 * D - 170 * this.sag, hum = () => rnd(-.007, .009);
      if (!k) { this.note('b', c[0], t, q * 1.9, .50, { det: sour() * .5 }); this.note('h', c[0] + 12, t, q * 2.4, .16, { det: sour() }); if (b % 2 == 0) this.note('c', c[2] - 12, t, q * 2.9, .13, { att: .12, rel: .4, det: sour() }); }
      else if (!this.bare) for (const n of c.slice(1)) this.note('h', n, t + hum(), q * 1.1, k == 1 ? .20 : .16, { det: sour() * .6 });
      if (m && !this.bare) { const hold = ME[b % 16][k + 1] === 0 ? 1.9 : 1.02; this.note('v', m, t + hum(), q * hold, (k ? .20 : .25) * rnd(.9, 1.1), { det: sour(), rel: .16 }); if ((b >> 4) % 2) this.note('c', m - 12, t + hum(), q * hold, .17, { det: sour(), rel: .18 }); }
      this.next += (BEAT + (k == 1 ? .012 : -.006)) * (1 + D * .3 * (Math.random() - .3)) * this.beat(); this.i++;
    }
  }
  // Under the dark: 1 is low strings that never resolve, 2 is running. Three knocks of the old door keep time in both.
  dread() {
    const now = this.ac.currentTime; if (!this.tense || !(this.ti >= 0)) { this.tn = now + .05; this.ti = 0; if (!this.tense) return; } if (this.tn < now - .5) this.tn = now; const room = { to: this.m, wet: .5 };
    while (this.tn < now + .15) {
      const t = this.tn, i = this.ti++;
      if (this.tense == 1) {
        if (i % 4 == 0) { this.note('b', 26, t, 3.1, .34, { ...room, att: .7, rel: 1.4 }); this.note('c', 32 + (i % 8 ? 1 : 0), t, 2.5, .15, { ...room, att: .8, rel: 1.2 }); }
        if (i % 8 < 3) { this.play('door', { t, v: .32, rate: .62, hi: 700, wet: .8 }); this.play('hit1', { t, v: .16, rate: .7, hi: 400, wet: .5 }); }
        if (i % 5 == 3) this.note('v', [93, 92, 94][i % 3], t, 2.3, .035, { ...room, att: 1.0, rel: 1.1, wet: .9, bend: .985 }); this.tn += .62;
      } else {
        const P = [38, 38, 41, 38, 44, 43, 38, 37]; this.note('c', P[i % 8], t, .17, i % 4 ? .30 : .42, { ...room, wet: .25, rel: .08 }); if (i % 2 == 0) this.note('b', P[i % 8] - 12, t, .2, .34, { ...room, wet: .2, rel: .08 });
        if (i % 8 == 0 || i % 8 == 3 || i % 8 == 6) this.play('hit2', { t, v: .55, rate: .62, hi: 900, wet: .5 }); if (i % 16 > 9) this.note('v', P[i % 8] + 48, t, .15, .14, { ...room, rel: .06, det: rnd(-30, 30) }); this.tn += .158;
      }
    }
  }
  // A dull blow on wood or flesh; f0 says how dull.
  thud(t, v, f0 = 420) { this.play(f0 < 500 ? ['hit1', 'hit2'] : 'wood', { t, v: Math.min(1, v * .7), rate: f0 < 500 ? .72 : 1, hi: f0 * 5, wet: .5 }); }
  // Breath: in or out. kind 0 quiet, 1 ragged, 2 his, through the cloth, close by.
  breath(inn, v, kind = 0, pan = 0) {
    if (!v) v = .5; if (kind == 2) { this.play('air4', { v: Math.min(.9, v * 2.6), rate: rnd(1.15, 1.4), hi: 1500, lo: 160, pan, wet: .25 }); return; }
    this.play(AIR, { v: v * (inn ? .75 : 1.05), rate: (kind ? 1.12 : .94) * (inn ? 1.14 : .88), lo: inn ? 700 : 260, hi: inn ? 7000 : 3600, wet: .06, vary: .07 });
  }
  // A knife dragged along stone somewhere to one side.
  scrape(pan, v) { this.play(SCRAPE, { v: Math.min(1, v * 2), rate: rnd(.82, 1.04), pan, len: rnd(1.4, 2.8), rel: .6, wet: .75, hi: 7000 }); }
  // How long a beat lasts just now: the rate set by the scene, and slower while the ball misbehaves.
  beat() { return (this.rate || 1) * (1 + .5 * this.sag); }
  // Beats played so far, so the dancers' feet land with the music.
  pos() { return this.on && this.live && this.next ? this.i - (this.next - this.ac.currentTime) / (BEAT * this.beat()) : null; }
  // Soles on stone, heels for the ladies; water and blood answer differently.
  foot(k, v, pan = 0, lady = false) {
    if (!this.live || v < .02) return; const t = this.ac.currentTime; if ((this.nf = (this.nf || []).filter(q => q > t - .25)).length > 7) return; this.nf.push(t); const o = { pan, wet: .3 };
    if (k == 'water') this.play(WADE, { ...o, v: v * .9, rate: rnd(.8, 1) }); else if (k == 'wet') this.play(WET, { ...o, v: v * .9, rate: .9 }); else if (k == 'glass') { this.play(SHARD, { ...o, v: v * .7, wet: .5 }); return; }
    this.play(STEP, { ...o, v: v * (k == 'water' ? .3 : k == 'wet' ? .6 : 1), rate: lady ? 1.32 : .9, lo: lady ? 500 : 0, vary: .06 });
  }
  // The room itself: air in the vault, a fire waiting, and the murmur of guests that dies with the music.
  room() {
    const a = this.ac, bus = v => { const g = a.createGain(); g.gain.value = v; g.connect(this.m); return g; }; this.play('vault', { v: .34, loop: true, wet: 0, vary: 0 });
    this.mur = bus(0); this.fb = bus(0); const w = a.createGain(); w.gain.value = .9; this.mur.connect(w).connect(this.rv); this.play('crowd', { v: 1, loop: true, wet: 0, hi: 1100, lo: 160, to: this.mur, rate: .94, vary: 0 }); this.play('fire', { v: 1, loop: true, wet: 0, to: this.fb, vary: 0 });
  }
  scream(lady, v = .85) { this.play(lady ? ['womanA', 'womanB', 'womanC'] : ['manA', 'manB', 'manC', 'manD'], { v, wet: .75, vary: .04 }); }
  hit(kind, x) {
    if (!this.live) return; const a = this.ac, t = a.currentTime + .02, P = (k, o) => this.play(k, { t, ...o });
    if (kind == 'get') [74, 81, 86, 93].forEach((n, i) => this.note('h', n, t + i * .085, 1.6, .5 - i * .08, { to: this.m, wet: .7 }));
    if (kind == 'warn' || kind == 'knock') for (let i = 0; i < 3; i++) { const q = t + .05 + i * .46 + rnd(-.012, .012); this.play('door', { t: q, v: .95, rate: .74, hi: 2600, wet: .9, vary: .02 }); this.play('hit1', { t: q, v: .55, rate: .62, hi: 420, wet: .6, vary: .02 }); } // three knocks on the old door
    if (kind == 'tick') { P('hit1', { v: .34, rate: .62, hi: 900, wet: .7 }); }
    if (kind == 'door') P('door', { v: .9, rate: .8, hi: 2200, wet: .5, vary: .04 });
    if (kind == 'grunt') { P(EFFORT, { v: .5, rate: 1.02, wet: .15 }); P('meat1', { v: .28, rate: .8, hi: 1600, wet: .1 }); }
    if (kind == 'grab') { P('hit2', { v: .9, wet: .3 }); P('meat2', { v: .5, rate: .8 }); P('groan2', { v: .30, rate: .72, hi: 1500, wet: .3 }); }
    if (kind == 'shove') { P('hit3', { v: .8 }); P('fall1', { t: t + .10, v: .5 }); P(STEP, { t: t + .22, v: .5 }); P(STEP, { t: t + .40, v: .4 }); }
    if (kind == 'creak') P(['creak1', 'creak2'], { v: .55, rate: rnd(.7, .85), wet: .8 });
    if (kind == 'crash') { P('chain', { v: .5, rate: .8, wet: .6 }); P('slam', { v: .8, rate: .55, hi: 2200, wet: .7 }); P('iron1', { v: .9, rate: .72, wet: .8 }); P('smash1', { v: 1, rate: .84, wet: .9 }); P('smash2', { t: t + .05, v: .7, wet: .8 }); P('smash3', { t: t + .20, v: .6, rate: .9, wet: .8 }); P('iron2', { t: t + .26, v: .5, rate: .8, wet: .8 }); for (let i = 0; i < 9; i++) this.play(['tinkle', ...SHARD], { t: t + .35 + Math.pow(Math.random(), 1.6) * 1.9, v: rnd(.12, .34), pan: rnd(-.8, .8), rate: rnd(.85, 1.25), wet: .7 }); }
    if (kind == 'bell') { // partials of a cast bell, each a slowly beating pair, and the clapper
      const f0 = 98; P('slam', { v: .22, rate: .8, wet: .8 }); P('iron1', { v: .06, rate: .6, wet: .9, hi: 2600 }); for (const [r, v, d] of [[1, .16, 9], [2, .20, 7], [2.38, .16, 5.6], [3.01, .10, 4.6], [4.02, .13, 3.6], [5.03, .05, 2.6], [5.42, .05, 2.2], [6.05, .045, 1.8], [8.1, .03, 1.2], [10.6, .018, .8]]) for (const e of [-1, 1]) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f0 * r * (1 + e * .0011); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .5, t + .004 + .02 / r); g.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(g); g.connect(this.m); g.connect(this.rv); o.start(t); o.stop(t + d); }
    }
    if (kind == 'paper') { P(PAGE, { v: .55, wet: .2 }); }
    if (kind == 'match') { P('tear', { v: .4, rate: 1.7, lo: 1800, wet: .2, len: .22 }); P('flame', { t: t + .12, v: .75, rate: 1.15, wet: .25 }); }
    if (kind == 'stop') { this.note('v', 81, t, .42, .5, { to: this.m, wet: .8, bend: .62, rel: .1 }); this.note('v', 86, t, .34, .34, { to: this.m, wet: .8, bend: .7, rel: .1 }); [26, 32].forEach(n => this.note('b', n, t + .1, 3.0, .42, { to: this.m, wet: .7, att: .05, rel: 1.8 })); [38, 39].forEach(n => this.note('c', n, t + .1, 2.4, .26, { to: this.m, wet: .7, att: .05, rel: 1.5 })); }
    if (kind == 'kill') { this.scream(x); P('meat1', { v: .7, wet: .3 }); P(CRACK, { t: t + .06, v: .35, wet: .3 }); P(FALL, { t: t + 1.15, v: .8, rate: .85 }); P('hit2', { t: t + 1.15, v: .45, rate: .7, hi: 900 }); }
    if (kind == 'gore') { P(['meat1', 'meat2'], { v: .6, rate: .9 }); P([...RIP, ...SPLAT], { t: t + .03, v: .62, wet: .25 }); if (Math.random() < .5) P(CRACK, { t: t + .05, v: .3 }); }
    if (kind == 'heart') P('heart', { v: .62, wet: 0, hi: 420, rate: 1.08, vary: .02 });
    if (kind == 'thunder') { P(['thunder1', 'thunder2'], { v: rnd(1.7, 2.3), rate: rnd(.74, .96), wet: .5 }); P('hit2', { v: .7, rate: .42, hi: 260, wet: .9 }); }
    if (kind == 'swell') [38, 44, 50, 56, 62, 68].forEach((n, i) => { for (const q of [0, 1.9, 3.8]) this.note(n < 60 ? 'c' : 'v', n + q * .28, t + q + i * .04, 2.4, .05 + .035 * q, { to: this.m, wet: .8, att: .9, rel: 1, det: rnd(-14, 14), bend: 1.02 }); });
    if (kind == 'shriek') [86, 87, 92, 93].forEach((n, i) => this.note('v', n, t + i * .012, 1.15, .42, { to: this.m, wet: .8, rel: .8, bend: 1.03, det: rnd(-25, 25) }));
    if (kind == 'chop') { P(['blade1', 'blade2'], { v: .55, wet: .5 }); P('bone', { t: t + .10, v: 1, wet: .4 }); P('splat3', { t: t + .14, v: .8, wet: .3 }); P(FALL, { t: t + .72, v: .8 }); }
    if (kind == 'step') P(STEP, { v: .5, rate: .82, wet: .6 });
    if (kind == 'groan') P(['groan1', 'groan2', 'manD'], { v: .42, rate: rnd(.86, .98), wet: .5 });
    if (kind == 'end') [38, 50, 57, 62, 66, 69, 74].forEach((n, i) => { this.note('h', n, t + i * .22, 2.8, .5, { to: this.m, wet: .8 }); if (i < 4) this.note(i < 2 ? 'b' : 'c', n, t + i * .22, 2.6, .18, { to: this.m, wet: .7, att: .4, rel: 1.4 }); });
  }
}
