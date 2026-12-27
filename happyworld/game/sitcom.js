// The sitcom. The script (tools/sit1.py) is a row of scenes; which of them are played, and what is said in them, hangs on what has been answered so far.
import { BIT, Troupe, spell } from './puppets.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = u => u * u * (3 - 2 * u), KEY = 'hlw_sit', $ = i => document.getElementById(i), near = (v, to, k) => v + clamp(to - v, -k, k);
export const SPOT = [-4.92, -2.28, .58, 1.555, 2.53, 4.98], TOP = 1.325, Z = 2.44, ITEMS = ['beer', 'fluff', 'mass', 'photo', 'brush', 'toast'];
const BX = 3.80, BZ = 3.10, LOW = -.42, SMALL = .88, STAND = { choose: 4.4, hand: 4.0, wide: 4.5, pair: 4.30, two: 4.4, trio: 4.5, yeong: 4.5, nugu: 3.3 }, LAUGH = [0, .45, 1.3, 2.15];
const put = (name, kit, x, y, z, o = {}) => { // one piece of cloth, somewhere, leaning somehow: yaw, then pitch, then roll
  const { yaw = 0, pitch = 0, roll = 0, w = 1, h = w } = o, c = Math.cos(yaw), s = Math.sin(yaw), T = Math.cos(roll), S = Math.sin(roll), N = Math.cos(pitch), Q = Math.sin(pitch), R = ([p, q, r]) => { [p, q] = [p * T - q * S, p * S + q * T];[q, r] = [q * N - r * Q, q * Q + r * N]; return [p * c + r * s, q, -p * s + r * c]; }, A = R([1, 0, 0]), B = R([0, 1, 0]), C = R([0, 0, 1]);
  return { name, kit, m: new Float32Array([...A.map(v => v * w), 0, ...B.map(v => v * h), 0, ...C.map(v => v * w), 0, x, y, z, 1]) };
};
const at = (m, p) => [0, 1, 2].map(i => m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]);
class Betty { // the landlady: small, slow, and on this side of the table. Everybody is afraid of her
  constructor(p, X) {
    this.p = p; this.X = X; this.on = this.to = 0; this.dizzy = 0; this.chew = 0; this.spin = 0; this.x = [BX, 0, BZ, 0]; this.gx = BX; this.gz = BZ; this.step = 0; this.T = new Troupe([p]); this.T.nextStill = 1e9; this.T.taste = 'glance glance glance glance nod shake fuss stare scratch';
    this.T.others = () => X.order.map(n => X.who[n]); this.T.loud = () => this.T.others().find(q => q.say); this.T.next = () => this.T.others()[Math.floor(Math.random() * 6)]; Object.assign(p, { k: SMALL, wall: 5.0, cheat: 8.2, near: [] }); this.under();
  }
  get at() { return this.p.at; } get spot() { return this.p.spot; } get J() { return this.p.J; } get C() { return [0, this.p.C[1] * SMALL, 0]; }
  get mouth() { return at(this.p.head, [0, -.34, .86]); }
  under() { const p = this.p; for (const [k, v] of [['ry', -5.4]]) { p.J[k].x = p.J[k].g = v; p.J[k].v = p.J[k].gv = 0; } p.shut(); p.play = null; p.wait = .2; }
  look(o) { this.p.look(o); }
  move(x, now) { this.gx = x; if (now) { this.x[0] = x; this.x[1] = 0; } }
  peek(x) { const p = this.p, d = Math.sign(x - this.x[0]), q = { at: [x, 0, Z], spot: [x, -.9, Z], C: [0, 2.6, 0], J: { ry: { x: 0 } } }; p.cue((function* () { p.look(q); p.set({ lean: -d * .06 }); p.arms(d < 0 ? 'over' : null, d > 0 ? 'over' : null); { const A = p.A[d < 0 ? 'l' : 'r']; A.hold = { p: [d * 1.45, 2.62, .30], k: 1, f: [d * .9, -.2, -.2] }; } yield .9; p.look(q); yield .7; p.look('you'); yield .5; p.rest(); p.arms('hang', 'hang'); })()); }
  update(dt, t, calm) {
    const p = this.p, was = this.on; this.on = near(this.on, this.to, dt * 1.5); if (this.on < .001 && !this.to) { if (was) this.under(); this.seen = false; return []; } this.seen = true; const X = this.x, n = Math.max(1, Math.ceil(dt * 150)), h = dt / n, w = 3.4; for (let i = 0; i < n; i++) { X[1] += ((this.gx - X[0]) * w * w - 2 * w * X[1]) * h; X[0] += X[1] * h; X[3] += ((this.gz - X[2]) * w * w - 2 * w * X[3]) * h; X[2] += X[3] * h; }
    const v = Math.min(1, Math.abs(X[1]) * .8); this.step += dt * (3 + 7 * v) * (v > .04 ? 1 : 0); p.spot[0] = p.X = X[0]; p.spot[1] = LOW; p.spot[2] = X[2]; p.sink = -(1 - ease(this.on)) * 5.4 - Math.abs(Math.sin(this.step)) * .10 * v; if (v > .3 && !p.say) p.J.yaw.t = clamp(X[1] * .5, -.9, .9);   // she walks along the table, and it takes her a while
    if (this.chew > 0) { this.chew -= dt; p.flap = true; p.J.jaw.t = (.5 - .5 * Math.cos(t * 22)) * .56; if (this.chew <= 0) p.flap = false; } this.T.update(dt, t, calm); const d = this.dizzy; if (d > .02) { p.J.roll.t = d * Math.sin(t * 1.35) * .30; p.J.yaw.t = d * Math.sin(t * 1.1) * .42; p.J.pitch.t = d * (Math.sin(t * 1.7) * .13 - .10); p.J.lean.t = d * Math.sin(t * .9) * .09; }
    const out = []; if (d > .02) swirl(p, this.spin += dt * 5, d, out); return out;
  }
}
const swirl = (w, spin, k, out) => w.d.eye.forEach((e, i) => { // two felt rounds on his eyes; they are put on again when he has finished moving, or they come after him
  const x = w.d.axis?.[i], on = () => { const h = w.head, p = at(h, x ? [0, 1, 2].map(c => e[c] + x[c] * e[3] * .74) : [e[0], e[1], e[2] + e[3] * 1.05]), s = Math.hypot(h[8], h[9], h[10]) || 1; return put(i ? 'swirl1' : 'swirl', 'betty', ...p, { yaw: Math.atan2(h[8], h[10]), pitch: Math.atan2(-h[9], Math.hypot(h[8], h[10])), roll: spin * (i ? 1 : -1), w: e[3] / .150 * k * s }); }, q = on(); q.pin = () => Object.assign(q, on()); out.push(q); });
const NOTES = [...'QeeQQ QeeH QeeQQ QeeH QeeQQ eeQQQ QeeQQ QQj'].reduce((a, c) => { const d = { Q: 1, e: .5, H: 2, j: 1.5 }[c]; if (d) { a.push([a.at, d]); a.at += d; if (c === 'j') a.at += .5; } return a; }, Object.assign([], { at: 0 })); // how long each note of the song is held (tools/stings.py)
const lips = b => { b = (b % 32 + 32) % 32; const n = NOTES.findLast(n => n[0] <= b), u = (b - n[0]) / n[1]; return u > .92 ? 0 : clamp(u * 9, 0, 1) * (1 - .55 * u); };
export class Sitcom {
  constructor(ep, X) { this.ep = ep; this.X = X; this.on = false; this.cue = null; this.things = { all: {}, duck: 0 }; this.kit = 'sit'; this.betty = new Betty(X.who.oks, X); this.desk(); }
  get guest() { return this.on && this.betty.seen ? this.betty.p : null; }
  static saved() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
  static save(o) { try { localStorage.setItem(KEY, JSON.stringify({ ...Sitcom.saved(), ...o })); } catch { } }
  fits(n) { return !n || (typeof n[0] === 'string' ? n.slice(1).includes(this.ans[n[0]]) : n.every(q => this.fits(q))); }
  start(from) {
    Object.assign(this, { ans: { ears: 0 }, fun: 0, marks: [] }, from ? { ans: { ...from.ans }, fun: from.fun, marks: (from.marks || []).slice() } : {}); Object.assign(this, { on: true, over: false, shot: 'wide', cut: true, now: 0, until: .9, step: null, line: null, ear: null, bite: null, pops: [], pan: 0, dark: 0, prev: null, high: null, spoken: 0 });
    const X = this.X; this.unhug(); this.seats ||= Object.fromEntries(X.order.map(n => [n, { s: [...X.who[n].spot], X: X.who[n].X }])); this.items = Object.fromEntries(ITEMS.map((k, i) => [k, { slot: i, up: 0, hat: 0, hop: 0, t: 0 }])); this.shuffle(); this.paper = 0; this.keys = 0; this.betty.to = this.betty.on = 0; this.betty.dizzy = 0; this.betty.under(); for (const n of X.order) { const w = X.who[n]; w.held = false; w.dead = false; }
    this.tries = 0; this.gone = new Set(); this.miss = 0; X.crowd(null); this.scene(from ? from.n : 0, from?.at); this.score(); if (!from) this.react('clap', 0);
  }
  shuffle() { const S = [0, 1, 2, 3, 4, 5]; for (let i = 5; i; i--) { const j = Math.floor(Math.random() * (i + 1));[S[i], S[j]] = [S[j], S[i]]; } ITEMS.forEach((k, i) => { this.items[k].slot = S[i]; }); }
  all(x) { const o = [], go = x => { if (!x || typeof x !== 'object') return; if (x.w && x.v) return o.push(x.v); for (const y of Object.values(x)) go(y); }; go(x); return o; }
  scene(n, at = 0) {
    const S = this.ep.scenes; while (n < S.length && !this.fits(S[n].need)) n++; if (n >= S.length) return this.finish(); this.n = n; const s = S[n]; this.queue = s.lines.slice(at).map((l, i) => l.do ? { ...l, at: at + i } : l); this.X.soon([...this.all(s), ...S.slice(n + 1).filter(q => q.id[0] !== 'z' || this.ans.truth).slice(0, 5).flatMap(q => this.all(q))]); this.sc = s; if (at === 0) Sitcom.save({ go: { n, ans: this.ans, fun: this.fun, marks: this.marks } });
    const fresh = s.cut || at || !this.prev, set = () => { this.lay(s); this.prev = s; if (s.stage === 'home') { this.betty.to = 0; } else if (s.hand || at) this.betty.to = 1; if (s.stage !== 'home' && !(s.id === 'c' && !at)) for (const k of ITEMS) { const q = this.items[k]; q.up = 1; q.hat = this.ans.eat && k === 'toast' ? 0 : 1; if (this.ans.eat && k === 'toast') q.up = 0; } this.paper = s.paper ? 1 : 0; this.high = s.dizzy || null; if (this.high !== 'hand') this.betty.dizzy = 0; };
    if (s.cut && !at && this.prev) { this.X.lamp(false); this.X.sting(s.cut); this.dark = .62; this.after = () => { set(); this.shot = 'wide'; this.cut = true; this.X.lamp(true); this.X.title(s.title); }; this.until = this.now + (s.cut === 'title' ? 5.4 : 1.7); if (s.cut === 'title') this.X.board(this.ep); } else { set(); if (fresh) this.X.title(s.title); this.until = Math.max(this.until, this.now + .3); }
  }
  lay(s) { // who stands next to whom
    const X = this.X, h = s.id === 'z4' ? 'ben' : ['a', 'b', 'c'].includes(s.id) ? 'home' : this.ans.hus || 'home', L = { home: ['band', 'chuk', 'nubi', 'bang', 'yeong', 'nugu'], josh: ['band', 'chuk', 'nubi', 'bang', 'yeong', 'nugu'], ben: ['nubi', 'bang', 'chuk', 'band', 'yeong', 'nugu'], max: ['nubi', 'bang', 'band', 'chuk', 'yeong', 'nugu'] }[h], x = [-4.78, -2.98, -.86, .96, 2.60, h === 'home' ? 5.0 : 5.85], z = { band: -.80, chuk: -1.10, nubi: .55, bang: .40, yeong: -.45, nugu: -.60 }; if (this.laid === L.join()) return; this.laid = L.join();
    L.forEach((n, i) => { const w = X.who[n], S = this.seats[n].s; w.spot = [x[i], S[1], z[n]]; w.X = x[i]; w.home = 0; w.J.rx.x = w.J.rx.t = w.J.rx.g = 0; w.off = [0, 0, 0]; w.aim = [0, 0, 0]; for (const A of [w.A.l, w.A.r]) { A.w = null; A.g = null; } w.play = null; w.wait = Math.random() * .4; w.rest(); }); X.troupe.row.sort((a, b) => a.X - b.X);
  }
  stop() { this.on = false; this.unhug(); this.shut(); this.X.crowd(null); this.X.buzz(0); this.betty.on = this.betty.to = 0; for (const n of this.X.order) { const w = this.X.who[n]; w.held = false; if (this.seats) { w.spot = [...this.seats[n].s]; w.X = this.seats[n].X; } } this.X.troupe.row.sort((a, b) => a.X - b.X); this.seats = this.laid = null; }
  mark(q) { const k = this.marks.findIndex(m => m.id === q.id); if (k >= 0) this.marks.splice(k); this.marks.push({ id: q.id, n: this.n, at: q.at, ans: { ...this.ans }, fun: this.fun, marks: this.marks.slice(), shut: ITEMS.length }); }
  // -------------------------------------------------------------- every picture
  update(dt, t) {
    if (!this.on) return []; this.now += dt; this.T = t; if (this.dark > 0 && (this.dark -= dt) <= 0) { this.dark = 0; const f = this.after; this.after = null; f?.(); } this.betty.dizzy = near(this.betty.dizzy, this.high === 'hand' ? 1 : 0, dt * .8);
    if (this.tally && this.now >= this.tally) { this.tally = 0; this.score(); } this.stood(); if (this.ear) this.lend(dt); if (this.step) this.run(dt, t); else if (this.now >= this.until && !this.over && !this.dark && !this.after) this.next(); if (this.hug) this.reach(dt); return this.props(dt, t);
  }
  stood() { // the hand has a mark for every camera, and moves to it while nobody is looking
    let c = this.shot; if (c === 'wide' && this.slim && this.line && /yeong|nugu/.test(this.line.w)) c = this.line.w; if (c === this.was0) return; this.was0 = c; const x = c === 'it' ? clamp((this.itx ?? 0) + (this.itx > 3 ? -1.25 : 1.25), -4, 4.6) : c === 'table' ? this.step?.do === 'guess' ? 3.55 : 3.6 : STAND[c] ?? 4.2, B = this.betty; B.move(x, this.cut);
  }
  props(dt, t) {
    const out = [], calm = this.X.calm(); ITEMS.forEach(k => { const q = this.items[k], x = SPOT[q.slot], step = this.step?.do; q.t += dt; q.up1 = near(q.up1 ?? q.up, q.up, dt * 3.2); q.hat1 = near(q.hat1 ?? q.hat, q.hat, dt * (q.hat ? 6.5 : 3.4)); q.hop = Math.max(0, q.hop - dt * 2.3); const jump = Math.sin(Math.PI * q.hop) * .34, shake = (k === 'mass' && this.X.hum() ? Math.sin(t * 71) * .030 * this.X.hum() : 0) + (step === 'guess' && k === 'toast' && t % 2.6 < .5 && !calm ? Math.sin(t * 34) * .025 : 0) + (step === 'guess' && k === 'mass' && t % 3.1 < .3 && !calm ? Math.sin(t * 60) * .015 : 0);
      if (q.up1 > .01) out.push(put(k, 'sit', x + shake, TOP + jump * .6, Z, { w: ease(q.up1), h: ease(q.up1) * (1 + jump * .2), yaw: (q.slot % 2 ? -.18 : .16) }));
      if (q.hat1 > .005) { const u = 1 - q.hat1, a = ease(Math.min(1, u * 1.02)); out.push(put('cosy' + q.slot, 'sit', x + shake + (q.side || 1) * a * a * 1.1, TOP + (q.peek ? ease(q.peek) * .95 : 0) + a * 3.6 + jump * .5, Z + (q.peek ? .10 * q.peek : 0), { roll: -(q.side || 1) * a * 1.5 - (q.peek || 0) * .35, pitch: 0, w: u > .97 ? (1 - u) / .03 : 1 })); }
      if (q.lift !== undefined) q.peek = near(q.peek || 0, q.lift, dt * 3); });
    this.lean = near(this.lean || 0, this.paper, dt * 2.4); if (this.lean > .01) { const u = ease(this.lean); out.push(put('lease', 'sit', -.62, TOP + .10 + .56 * u, 2.98 + .10 * (1 - u), { pitch: -.20, yaw: .05, w: .5 + .5 * u })); out.push(put('pencil', 'sit', .02 - .02 * u, TOP + .20 * u, 3.0, { roll: -.24, pitch: -.12, w: u })); }
    if (this.keys) { this.kt = near(this.kt || 0, 1, dt * 2.5); out.push(put('key', 'sit', 4.62, TOP + .30 + (1 - ease(this.kt)) * 1.3, 3.10, { roll: .12, pitch: -.10, yaw: -.15, w: ease(this.kt) * 1.7 })); } else this.kt = 0;
    const B = this.betty.update(dt, t, calm); out.push(...B); this.eat(dt, t, out); if (this.high === 'band') swirl(this.X.who.band, this.spin = (this.spin || 0) + dt * 5, 1, out); return out;
  }
  eat(dt, t, out) { // the slice goes from its plate to whoever is having it, and gets shorter
    const b = this.bite; if (!b) return; b.t += dt; const m = b.who === 'hand' ? this.betty.mouth : at(this.X.who.band.head, [0, -.36, .98]); if (!m) return; const u = ease(clamp(b.t / .8, 0, 1)), n = b.t < 1.0 ? 0 : Math.min(3, 1 + Math.floor((b.t - 1.0) / .55)); if (n > (b.n || 0)) { b.n = n; this.X.sfx('crunch', this); if (b.who === 'hand') this.betty.chew = .5; else { const w = this.X.who.band; w.kick({ pitch: 2 }); } } if (n >= 3) { this.bite = null; return; } const w = [1, .74, .46][n]; out.push(put('bite', 'sit', b.x + (m[0] - b.x) * u, b.y + (m[1] - b.y) * u + Math.sin(Math.PI * u) * .5, Z + (m[2] - Z) * u, { yaw: (this.betty.J.yaw.x || 0) * u * (b.who === 'hand' ? 1 : .2), pitch: -.3 + u * .9, w }));
  }
  // -------------------------------------------------------------- lines
  next() {
    this.line = null; const q = this.queue.shift(); if (!q) { if (this.end) return this.finish(); return this.scene(this.n + 1); }
    if (q.need && !this.fits(q.need) || q.d?.need && !this.fits(q.d.need)) return this.next(); if (q.do === 'then') { q.f(); return this.next(); } if (q.do === 'ear') { this.lendTo(q); return this.next(); }
    if (q.do) { if (this.ear && this.ear.t < 3.4) { this.queue.unshift(q); this.until = this.now + .2; return; } return this.begin(q); } if (!this.X.ready(q) && (this.late = (this.late || 0) + 1) < 40) { this.queue.unshift(q); this.until = this.now + .1; return; } this.late = 0; this.say(q);
  }
  say(l, off = 0) {
    const d = l.d || {}, X = this.X, who = X.who, B = this.betty; if (d.c && d.c !== this.shot && !off) { this.cut = true; this.shot = d.c; } this.line = l; if (d.pre) this.react(d.pre, 0); if (d.sfx) X.sfx(d.sfx, this); if (d.hand !== undefined) B.to = d.hand; if (d.show) ITEMS.forEach((k, i) => { const q = this.items[k]; q.hat = q.hat1 = 0; q.up1 = 0; q.up = 1; q.hop = .6 + i * .12; }); if (d.buzz !== undefined) X.buzz(d.buzz ? .55 : 0); if (d.eat) { const q = this.items.toast; q.up = q.up1 = 0; q.hat = q.hat1 = 0; q.lift = q.peek = 0; this.bite = { who: this.ans.eat === 'ben' ? 'band' : 'hand', t: 0, x: SPOT[q.slot], y: TOP + .35 }; } if (l.t.startsWith('열쇠는')) { this.keys = 1; X.sfx('pick', this); }
    const old = l.w === 'oks', to = d.gaze && d.gaze !== 'down' ? d.gaze === 'hand' ? B : who[d.gaze] : null, s = X.speak(l, { ...d, wire: d.wire, off }) || Math.max(1.2, l.t.length * .125); 
    const w = who[l.w]; if (old) { w.to = to && to !== B ? to : d.c === 'pair' ? who.yeong : who[X.order[Math.floor(Math.random() * 6)]]; if (d.wire) w.shut(); else w.look(w.to); } else if (w) { w.to = to || (B.on > .5 && Math.random() < .6 ? B : w.to); if (d.gaze === 'down') w.look('floor'); if (B.on > .5 && !B.p.say) B.p.cue(BIT.gaze(B.p, w, s * .8)); }
    this.spoken = this.now + s; const lol = d.lol || 0, wait = (LAUGH[lol] || 0) * (.88 + Math.random() * .24) + (d.aud ? { gasp: .75, ooh: 1.0, aww: 1.2, clap: 2.0 }[d.aud] : 0); this.until = this.spoken + Math.max(wait, d.p || 0) + .10; X.caption(l, this); if (lol || d.aud) this.react(lol || d.aud, s - (lol ? .10 : .02)); if (lol) { this.fun += lol; this.tally = this.spoken; }
    if (d.gaze && d.gaze !== 'down') for (const n of X.order) { const q = who[n]; if (n !== l.w && n !== d.gaze && !q.held) q.cue(BIT.gaze(q, old || d.gaze === 'hand' ? to : Math.random() < .5 ? to : w || B, s + (d.p || 0))); } else if (old && !d.wire) for (const n of X.order) if (Math.random() < .55 && !who[n].held) who[n].cue(BIT.gaze(who[n], B, s * .8));
  }
  react(k, secs) { const [kind, size] = typeof k === 'number' ? ['laugh', k] : [k, 2]; this.X.crowd(kind, size, Math.max(0, secs)); }
  skip() { if (!this.on || this.step || this.over || this.dark > 0 || this.after || this.now < (this.guard || 0)) return; this.guard = this.now + .15; if (this.ear && this.ear.t < 1.2) return; this.X.quiet(); this.until = this.now; }
  score() { this.X.laughs(this); }
  // -------------------------------------------------------------- somebody has his hand up
  lendTo(q) { this.ear = { q, t: 0, left: 7 }; const w = this.X.who.nugu; w.held = true; w.rest(); w.arms('loose', 'up', 0); w.cue(BIT.gaze(w, 'you', 60), true); this.X.sfx('pop', this); $('ear').hidden = false; }
  lend(dt) { const e = this.ear, w = this.X.who.nugu; e.t += dt; w.A.r.wig = [.10, .05, 9]; if (e.t > e.left && !this.step) this.lower(); }
  lower() { if (!this.ear) return; this.ear = null; const w = this.X.who.nugu; w.held = false; w.play = null; w.wait = .1; w.arms('hang', 'hang'); $('ear').hidden = true; }
  hear() { const e = this.ear; if (!e || this.step) return; this.lower(); this.X.sfx('click', this); this.ans.ears++; this.queue.unshift(e.q.q, ...e.q.a); this.until = Math.min(this.until, Math.max(this.now, this.spoken) + .1); }
  // -------------------------------------------------------------- waiting for the player
  begin(q) {
    const X = this.X, w = X.who[q.w]; this.lower(); if (q.do === 'say') q.me ||= q.out?.[0]?.v; this.step = q; this.t = 0; this.run0 = 0; this.press = false; q.limit = this.left = { pick: q.secs, arm: q.secs, stash: q.secs, drown: q.secs }[q.do] || 0; this.cue = null; if (q.do !== 'punch' && q.do !== 'hold') { X.caption(null); this.line = null; }
    if (q.do === 'pick') { if (q.id !== 'name' && q.id !== 'object') this.mark(q); this.look({ hus: 'choose', eat: 'hand', truth: 'two', name: 'nugu', object: 'choose' }[q.id] || 'wide'); }
    if (q.do === 'punch') { this.saved = this.step; this.step = null; this.say(q.setup); this.step = q; this.end0 = this.spoken; this.look(q.setup.d?.c || 'wide'); }
    if (q.do === 'stash') { this.look('table'); this.next0 = .5; for (const k of ITEMS) this.items[k].hat = 0; this.pace = 1.15; }
    if (q.do === 'guess') { this.look('table'); this.tries ??= 0; for (const k of ITEMS) this.items[k].hat = 1; }
    if (q.do === 'arm') { this.look('pair'); w.held = true; w.cue(BIT.gaze(w, 'you', 99), true); const s = w.at; this.hug = { k: 'r', p: [s[0] + .95, s[1] + 2.0, s[2] + 1.5], free: true }; this.reach(); }
    if (q.do === 'drown') { this.look('wide'); this.good = 0; X.song(true); this.sung = 0; }
    if (q.do === 'hold') { this.look('trio'); w.held = true; w.cue(BIT.gaze(w, 'you', 99), true); this.u = .18; this.breath = 1; this.o = 0; this.until = 0; }
    if (q.do === 'say') { this.look('band'); w.held = true; w.rest(); w.arms('loose', 'beg'); w.cue(BIT.gaze(w, 'you', 99), true); this.talk = null; }
    this.open(q);
  }
  look(c) { if (c !== this.shot) this.cut = true; this.shot = c; }
  done(lines) { const q = this.step, w = this.X.who[q.w]; if (w && q.do !== 'arm') { w.held = false; w.play = null; w.wait = .1; w.flap = false; } this.step = null; this.press = false; this.shut(); this.queue.unshift(...(lines || [])); this.until = this.now + .12; }
  run(dt, t) {
    const q = this.step, X = this.X, w = X.who[q.w]; this.t += dt; if (X.timed() && this.left) this.left -= dt; const over = q.limit && X.timed() && this.left <= 0; $('actleft').style.transform = `scaleX(${q.limit ? clamp(this.left / q.limit, 0, 1) : 0})`;
    if (q.do === 'pick' && over) return this.choose(q.none || 0);
    if (q.do === 'punch') { const d = this.now - this.end0; this.ring(d); if (d > (X.timed() ? 1.05 : 1e9)) return this.beat('late'); }
    if (q.do === 'stash') return this.stash(dt, over); if (q.do === 'arm') { if (over) return this.drop(true); this.grabAt(); }
    if (q.do === 'drown') { this.left -= X.timed() ? 0 : dt; const lv = .50 + .20 * Math.sin(this.t * 1.15) + .08 * Math.sin(this.t * 2.9); this.run0 = clamp(this.run0 + (this.press ? .82 : -.62) * dt, 0, 1); const ok = Math.abs(this.run0 - lv) < .17; this.good += ok ? dt : 0; X.buzz(.35 + lv * .6); X.song(true, .15 + this.run0 * .95); this.gauge(this.run0, lv - .17, .34, ok); if (this.t > this.sung) { this.sung = this.t + 3.4; for (const n of X.order) if (!X.who[n].say) X.who[n].cue(BIT.sing(X.who[n], 1)); } for (const n of X.order) X.who[n].J.jaw.t = this.run0 > .06 ? (.35 + this.run0 * .65) * lips(X.beat() ?? this.t * 2.3) : 0; if (this.left <= 0) { X.song(false); X.buzz(0); return this.done(this.good / q.limit > .45 ? q.good : q.bad); } }
    if (q.do === 'hold') { const grip = this.press && this.breath > 0 && !this.slip; if (this.slip) { this.slip -= dt; if (this.slip <= 0) this.slip = 0; } this.breath = clamp(this.breath + (grip ? -dt / 3.0 : dt / 1.5), 0, 1); if (this.breath <= 0) { this.slip = .7; X.sfx('pop', this); } this.u = clamp(this.u + (grip ? -.42 : .17) * dt, 0, 1); w.J.jaw.t = grip ? 0 : this.u > .5 ? (.5 - .5 * Math.cos(t * 26)) * this.u * .8 : 0; w.flap = true; w.arms(null, null); if (grip !== this.was) { this.was = grip; w.arms(grip ? 'cheek' : 'loose', grip ? 'cheek' : 'loose', 0); } if (this.u > .55) w.kick({ yaw: Math.sin(t * 40) * .35 * this.u, roll: Math.cos(t * 37) * .25 * this.u }); this.gauge(this.u, .78, .22, this.u < .78, this.breath); if (this.u >= 1) { X.quiet(); return this.done(q.bad); }
      if (this.now >= this.until) { const l = q.over[this.o++]; if (!l) return this.done(q.good); const s = this.step; this.say(l); this.look('trio'); this.step = s; this.u = Math.min(.97, this.u + .24); } }
    if (q.do === 'guess' && this.tries > 1 && t % 2 < dt) this.items.toast.hop = .7;
    if (q.do === 'say') { const k = this.talk; if (!k) return; const s = this.now - k.t0; this.spelt(k.at.filter(x => x <= s).length); if (s >= k.cut) { X.quiet(); $('act').classList.add('lost'); this.done(q.by); } }
  }
  utter() { // one press and he is off; whoever cuts in cuts the tape
    const q = this.step, X = this.X; if (q?.do !== 'say' || this.talk) return; $('press').classList.add('on'); if (q.final) { X.sfx('ding', this); return this.done(q.out); }
    const l = this.meant ||= this.ep.scenes.flatMap(s => s.lines).flatMap(x => x.out || []).find(x => x.v === q.me), at = spell(X.track(l.v) || '5'.repeat(240), l.t); X.speak(l, {}); this.talk = { t0: this.now, at, cut: at[Math.round(q.cut * q.t.length)] };
  }
  spelt(n) { const L = $('actsay').children; if (n !== this.nth) { this.nth = n; for (let i = 0; i < L.length; i++) L[i].classList.toggle('on', i < n); } }
  choose(i) { const q = this.step; if (q?.do !== 'pick') return; const o = q.opts[i]; this.ans[q.id] = o[0]; if (q.id === 'truth') this.verdict(); this.done(o[2]); if (q.id === 'object') this.ans.object = o[0]; }
  verdict() { for (const e of this.ep.ends) if (this.fits(e.need)) { this.ans.end = e.id; break; } this.X.soon([...this.all(this.sc), ...this.ep.scenes.filter(s => s.id === 't' || s.end === this.ans.end).flatMap(s => this.all(s))]); }
  beat(k) { const q = this.step; if (k !== 'late' || this.X.timed()) $('hit').classList.add(k); if (k === 'early') this.X.quiet(); if (k === 'hit') this.X.sfx('ding', this); const L = q[k]; this.X.hits(k); this.done(L); this.until = this.now + (k === 'late' ? .25 : .02); }
  pressed() { const q = this.step; if (q?.do !== 'punch') return; const d = this.now - this.end0; if (this.t < .35) return; this.beat(d < -.22 ? 'early' : d <= .62 || !this.X.timed() ? 'hit' : 'late'); }
  // -------------------------------------------------------------- hats
  stash(dt, over) {
    const q = this.step, X = this.X, all = ITEMS.map(k => this.items[k]); this.next0 -= dt; this.left -= X.timed() ? 0 : dt; const u = this.t / q.limit; if (this.next0 <= 0) { const on = all.filter(i => i.hat && i.hat1 > .98 && i.t > .7); if (on.length && all.filter(i => !i.hat).length < 4) { const i = on[Math.floor(Math.random() * on.length)]; i.hat = 0; i.side = Math.random() < .5 ? -1 : 1; i.hop = 1; i.t = 0; X.sfx('pop', this); } this.next0 = (1.10 - u * .45) * (.7 + Math.random() * .6); }
    for (const i of all) if (!i.hat && i.hop <= 0 && Math.random() < dt * 1.2) i.hop = .8; if (this.left <= 0) { const open = all.filter(i => !i.hat).length; for (const i of all) if (!i.hat) { i.hat = 1; } X.sfx('thump', this); this.done(open < 2 ? q.good : q.bad); }
  }
  tap(slot) {
    const k = ITEMS.find(k => this.items[k].slot === slot), q = this.items[k], s = this.step; if (s?.do === 'stash') { if (q.hat) { q.hop = .5; return; } q.hat = 1; q.hat1 = Math.max(q.hat1 || 0, .35); q.t = 0; this.X.sfx('thump', this); const h = this.X.who.bang; h.kick({ arms: 3 }); h.look(clamp((SPOT[slot] - h.X) * .3, -1, 1)); return; }
    if (s?.do === 'guess') { if (this.gone.has(k)) { q.hop = .5; return; } this.X.sfx('pick', this); this.items[k].lift = 1; this.itx = SPOT[slot]; this.betty.peek(this.itx); const L = s.items[k]; this.tries++; const back = { do: 'then', f: () => { this.items[k].lift = 0; } }; if (k === 'toast') { this.done(L); return; } const again = { ...s, at: s.at, items: { ...s.items } }; this.gone.add(k); this.done([...L, back, again]); }
  }
  // -------------------------------------------------------------- his hand on her shoulder
  reach(dt = 0) { // pull him by the hand and the rest of him comes along; let go of it and it stays on her, wherever she moves
    const h = this.hug, X = this.X, w = X.who.band, A = w.A[h.k], b = w.at; A.wig = h.free ? [.012, .012, 31] : [0, 0, 0]; if (h.rel) { const m = X.who.yeong.head, u = 1 - Math.exp(-dt * 7); h.p = h.p.map((v, i) => v + (m[12 + i] + h.rel[i] - v) * u); }
    if (dt) { h.home ??= [...w.spot]; w.spot[2] = near(w.spot[2], .62, dt * 1.6); h.go = clamp((h.go || 0) + clamp(h.p[0] - (A.p?.[2]?.[0] ?? h.p[0]) - .06, -.5, .5) * dt * 3, 0, .85); w.spot[0] = h.home[0] + h.go; } A.hold = { p: [h.p[0] - b[0], h.p[1] - b[1], h.p[2] - b[2]], k: 1, f: h.rel ? [.75, h.rel[1] < -.4 ? -.7 : -.3, -.45] : [.9, -.25, .1] };
  }
  palm() { const w = this.X.who.band, A = w.A[this.hug.k], [, e, v] = A.p, d = v.map((q, i) => q - e[i]), l = Math.hypot(...d) || 1; return v.map((q, i) => q + d[i] / l * .26); }
  unhug() { const h = this.hug; if (!h) return; this.hug = null; const w = this.X.who.band; if (h.home) w.spot = h.home; w.held = false; w.play = null; w.wait = .1; w.arms('hang', 'hang'); }
  drag(dx, dy) { const h = this.hug; if (!h?.free) return; const b = this.X.who.band.at; h.p[0] = clamp(h.p[0] + dx, b[0] - .4, this.X.who.yeong.at[0] + .6); h.p[1] = clamp(h.p[1] + dy, b[1] + .9, b[1] + 4.6); this.reach(); }
  grabAt() { const W = this.palm(), [x, y] = this.X.at(W); $('grab').style.transform = `translate(${x}px,${y}px)`; }
  drop(end) { const h = this.hug, q = this.step; if (q?.do !== 'arm') return; const y = this.X.who.yeong, H = at(y.head, [0, 0, 0]), W = this.palm(), dx = W[0] - H[0], dy = W[1] - H[1]; let k = null; if (dx > -1.25) k = dy > .55 ? 'head' : dy > -.42 ? 'face' : dy > -2.0 ? 'shoulder' : null; if (!k) { if (!end && (this.miss = (this.miss || 0) + 1) < 3) { this.X.sfx('pop', this); return; } k = 'none'; } h.free = false; this.X.sfx('pick', this); y.kick({ ry: 1.5, roll: 1.5 }); this.done(q[k]); if (k === 'none') return this.unhug(); h.rel = { shoulder: [-.66, -.98, .95], head: [-.52, .86, 1.02], face: [-.42, .02, 1.30] }[k]; const w = this.X.who.band; w.play = null; w.held = true; w.cue(BIT.gaze(w, 'you', 14), true); this.queue.splice(q[k].length, 0, { do: 'then', f: () => this.unhug() });
  }
  finish() { if (this.over) return; this.over = true; this.line = null; this.X.caption(null); this.shut(); this.X.crowd('clap', 3, 0); const e = this.ep.ends.find(e => e.id === this.ans.end) || this.ep.ends[0], S = Sitcom.saved(), seen = [...new Set([...(S.seen || []), e.id])]; Sitcom.save({ go: null, seen }); this.X.end(this, { ...e, seen: seen.length, all: this.ep.ends.length }); }
  where(c, slim) {
    this.slim = slim;   // on a phone held upright a wide shot is a shot of whoever speaks: she must not stand before him
    const w = this.X.who, X = n => w[n].X, B = this.betty.at; if (c === 'hand') return this.betty.on > .3 ? { p: [B[0] - .30, 2.72, 1.7], size: 3.7 } : { p: [0, 3.1, 0], size: 4.9 }; if (c === 'two') { const d = Math.abs(X('band') - X('chuk')); return { p: [(X('band') + X('chuk')) / 2, 3.35, -.6], size: Math.max(4.1, d * 1.15 + 2.1) }; } if (c === 'pair') { const h = { ben: 'band', max: 'chuk', josh: 'bang' }[this.sc?.id === 'z4' ? 'ben' : this.ans.hus] || 'band'; return { p: [(X(h) + X('yeong')) / 2 + .1, 3.2, -.2], size: slim ? 5.4 : 4.9 }; } if (c === 'choose') return slim ? { p: [w[this.step?.w]?.X ?? 0, 3.3, 0], size: 4.0 } : { p: [0, 3.2, 0], size: 6.4 }; if (c === 'trio') return { p: [(X('band') + X('yeong')) / 2, 3.2, -.2], size: slim ? 5.6 : 6.0 };
    if (c === 'key') return { p: [5.15, 2.75, 1.6], size: 3.5 }; if (c === 'it') return { p: [((this.itx ?? 0) + (this.betty.gx ?? 0)) / 2, 2.75, 1.9], size: 3.9 }; if (c === 'table') { if (slim) { const hot = this.step?.do === 'stash' ? ITEMS.map(k => this.items[k]).filter(i => !i.hat).sort((a, b) => b.t - a.t)[0] : null; if (hot) this.pan = near(this.pan, clamp(SPOT[hot.slot], -3.2, 3.2), .09); return { p: [clamp(this.pan, -3.4, 3.4), 3.5, 1.2], wide: 5.3, still: true }; } return { p: [.05, 2.45, 1.2], wide: 13 }; } return null;
  }
  // -------------------------------------------------------------- the desk: what the player's hands are on
  shut() { for (const i of ['act', 'hit', 'pads', 'grab', 'ear', 'swing']) $(i).hidden = true; $('act').classList.remove('lost'); if (this.ear) this.lower(); this.talk = null; }
  gauge(u, a, w, ok, b) { const G = $('gauge'); G.children[0].style.left = a * 100 + '%'; G.children[0].style.width = w * 100 + '%'; G.children[1].style.left = u * 100 + '%'; G.children[1].style.background = ok ? '#fff7e4' : '#e2543a'; if (b !== undefined) $('press').style.setProperty('--b', b); }
  ring(d) { const s = $('hit'), k = clamp(-d / 1.6, 0, 1); s.style.setProperty('--r', 1 + k * .85); s.classList.toggle('now', d > -.2 && d < .62); }
  open(q) {
    const X = this.X, name = X.names[q.w] || ''; $('rod').textContent = `지금 조종: ${name}`; $('rod').classList.add('on'); const A = $('act'), P = $('press'), slim = ['stash', 'guess', 'arm'].includes(q.do); $('actfuse').hidden = !q.limit || !X.timed() || q.do === 'drown'; $('gauge').hidden = !['drown', 'hold'].includes(q.do); $('gauge').classList.toggle('bad', q.do === 'hold'); P.hidden = !['drown', 'hold', 'say'].includes(q.do); P.classList.remove('on'); P.style.removeProperty('--b'); P.textContent = { drown: '꾹 눌러서 크게 부른다', hold: q.say, say: '말한다' }[q.do] || ''; $('opts').replaceChildren(); $('actsay').replaceChildren(); A.classList.remove('lost');
    if (q.do === 'punch') { const h = $('hit'); h.className = ''; h.hidden = false; h.querySelector('b').textContent = q.say; h.querySelector('small').textContent = q.first ? '앞사람 말이 끝나는 순간에 누른다' : `${name} 차례`; this.ring(-9); if (X.keys()) h.focus({ preventScroll: true }); return; }
    A.hidden = false; A.className = slim ? 'slim' : ''; $('actask').textContent = q.do === 'say' ? `${name}, 이번에는 끝까지 말할 수 있을까?` : q.ask; if (q.do === 'say') $('actsay').replaceChildren(...[...q.t].map(c => Object.assign(document.createElement('span'), { textContent: c }))), this.nth = -1;
    if (q.do === 'pick') { $('opts').replaceChildren(...q.opts.map((o, i) => { const b = document.createElement('button'); b.textContent = o[1]; b.onclick = () => { X.sfx('click', this); this.choose(i); }; return b; })); X.sfx('pop', this); } if (q.do === 'stash' || q.do === 'guess') { $('pads').hidden = false; $('swing').hidden = q.do !== 'guess'; } if (q.do === 'arm') $('grab').hidden = false;
    if (X.keys()) (q.do === 'pick' ? $('opts').firstElementChild : !P.hidden ? P : q.do === 'arm' ? $('grab') : $('pads').firstElementChild)?.focus({ preventScroll: true });
  }
  place(cw, ch) { // the buttons over the hats follow them
    if ($('pads').hidden) return; const P = $('pads').children; SPOT.forEach((x, i) => { const a = this.X.at([x - .50, TOP + 1.05, Z]), b = this.X.at([x + .50, TOP - .12, Z + .3]), s = P[i].style, w = Math.max(30, b[0] - a[0]); s.transform = `translate(${(a[0] + b[0]) / 2 - w / 2}px,${a[1]}px)`; s.width = w + 'px'; s.height = Math.max(44, b[1] - a[1]) + 'px'; }); $('swing').classList.toggle('need', cw < 700);
  }
  desk() {
    const live = () => this.on && !this.X.paused(); $('hit').onpointerdown = e => { e.preventDefault(); if (live()) this.pressed(); }; $('hit').onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); e.stopPropagation(); if (live()) this.pressed(); } }; $('ear').onclick = e => { e.stopPropagation(); if (live()) this.hear(); };
    $('pads').replaceChildren(...SPOT.map((_, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', `${i + 1}번째 모자`); b.onpointerdown = e => { e.preventDefault(); if (live()) this.tap(i); }; b.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); if (live()) this.tap(i); } }; return b; }));
    [...$('swing').children].forEach((b, i) => { b.onclick = () => { this.pan = clamp(this.pan + (i ? 3.1 : -3.1), -3.2, 3.2); }; });
    const P = $('press'), on = v => { if (!live() || !this.step || !['say', 'drown', 'hold'].includes(this.step.do) || this.press === v) return; this.press = v; if (this.step.do === 'say') { if (v) this.utter(); return; } P.classList.toggle('on', v); }; P.addEventListener('pointerdown', () => on(true)); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur', 'keyup']) P.addEventListener(k, () => on(false)); P.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') on(true); });
    const g = $('grab'); let s = null; g.onpointerdown = e => { if (!live()) return; e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch { } s = { x: e.clientX, y: e.clientY }; g.classList.add('on'); }; g.onpointermove = e => { if (!s) return; const k = this.X.unit(this.X.who.band.at[2] + 1); this.drag((e.clientX - s.x) / k, -(e.clientY - s.y) / k); s = { x: e.clientX, y: e.clientY }; }; g.onpointerup = () => { if (!s) return; s = null; g.classList.remove('on'); if (live()) this.drop(); }; g.onpointercancel = () => { s = null; g.classList.remove('on'); }; g.onkeydown = e => { const d = { ArrowLeft: [-.14, 0], ArrowRight: [.14, 0], ArrowUp: [0, .14], ArrowDown: [0, -.14] }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); this.drag(...d); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.drop(); } };
  }
}
