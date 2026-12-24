// The last broadcast, from inside the sixth friend. The script (tools/last.py) is a row of steps: most are lines, the rest wait for a hand.
import { BIT, spell } from './puppets.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), ease = u => u * u * (3 - 2 * u), CUP = ['band', 'nubi', 'chuk', 'bang', 'yeong', 'nugu'], KEY = 'hlw_last';
export const SLOT = { band: -4.92, nubi: -2.72, chuk: -1.95, bang: .58, yeong: 2.46, nugu: 4.98 }, Z = 2.44, TOP = 1.325, POISON = 'pink';
const HOME = { band: 'blue', nubi: 'green', chuk: 'yellow', bang: 'red', yeong: 'pink', nugu: 'cream' };
export class Table { // six cups, and a cosy for each: where everything is, and how it gets somewhere else
  constructor() { this.all = {}; for (const c of Object.values(HOME)) this.all[c] = { x: 0, y: TOP, z: Z, a: 0, tilt: 0 }; this.cosy = 0; this.cosyT = 0; this.powder = this.hand = 0; this.powderT = this.handT = 0; this.M = {}; this.reset(); }
  reset(at) { this.at = { ...(at || HOME) }; this.go = []; this.cosy = this.cosyT = 0; this.hand = this.handT = 0; this.powder = this.powderT = at ? 1 : 0; this.held = null; this.grip = null; this.duck = 0; for (const s in this.at) Object.assign(this.all[this.at[s]], { x: SLOT[s], y: TOP, z: Z, a: .5, tilt: 0 }); }
  slot(c) { return CUP.find(s => this.at[s] === c); }
  swap(a, b, secs = .9) { // one goes round the front, the other round the back; over the cake and the toaster they are lifted
    if (a === b) return; const p = this.at[a], q = this.at[b]; this.at[a] = q; this.at[b] = p; const wide = (l, r) => [['chuk', 'bang'], ['yeong', 'nugu'], ['band', 'nubi']].some(([m, n]) => SLOT[l] <= SLOT[m] && SLOT[r] >= SLOT[n]), [l, r] = SLOT[a] < SLOT[b] ? [a, b] : [b, a], hop = wide(l, r) ? 1.55 : .16;
    this.go.push({ c: p, from: this.all[p].x, y0: this.all[p].y, z0: this.all[p].z, to: SLOT[b], t: 0, secs, hop, side: .22 }, { c: q, from: this.all[q].x, y0: this.all[q].y, to: SLOT[a], t: 0, secs, hop: hop > 1 ? hop * .52 + .5 : .34, side: -.24 });
  }
  get busy() { return this.go.length > 0; }
  update(dt, t, who) {
    for (const g of this.go) { g.t += dt; const u = clamp(g.t / g.secs, 0, 1), e = ease(u), o = this.all[g.c], s = Math.sin(Math.PI * u); o.x = g.from + (g.to - g.from) * e; o.y = TOP + (g.y0 - TOP) * (1 - e) + Math.min(1, s * 1.5) * g.hop; o.z = Z + ((g.z0 ?? Z) - Z) * (1 - e) + g.side * s; o.tilt = (g.to > g.from ? -1 : 1) * s * .12; if (u >= 1) { o.y = TOP; o.z = Z; o.tilt = 0; o.set = 1; } } this.go = this.go.filter(g => g.t < g.secs);
    const near = (v, to, k) => v + clamp(to - v, -dt * k, dt * k); this.cosy = near(this.cosy, this.cosyT, 1.5); this.powder = near(this.powder, this.powderT, 2.2); this.hand = near(this.hand, this.handT, 1.3);
    if (this.held) { const o = this.all[this.held.c], k = 1 - Math.exp(-dt * 16); o.x += (this.held.x - o.x) * k; o.y += (TOP + .85 - o.y) * k; }
    if (this.grip) { const G = this.grip, o = this.all[G.c], w = who[G.n], A = w.A[G.k], P = A.p[2]; if (!G.back) A.hold = G.hold; G.u = clamp(G.u + dt / .55 * (G.back ? -1 : 1), 0, 1); const e = ease(G.u), x = SLOT[G.n]; o.x = x + (P[0] - x) * e; o.y = TOP + (P[1] - (G.high || .30) - TOP) * e; o.z = Z + (P[2] + .42 - Z) * e; o.tilt = 0; o.nod = G.tip * e; if (G.back && !G.u) { this.grip = null; o.nod = 0; o.y = TOP; o.z = Z; o.x = x; } }
    const out = [], put = (name, x, y, z, a, tilt, nod, w, h = w) => { const m = this.M[name] ||= { name, m: new Float32Array(16) }, c = Math.cos(a), s = Math.sin(a), T = Math.cos(tilt), S = Math.sin(tilt), N = Math.cos(nod || 0), Q = Math.sin(nod || 0), X = [c, 0, -s], Zz = [s, 0, c]; const R = v => { let [p, q, r] = v;[p, q] = [p * T - q * S, p * S + q * T];[q, r] = [q * N - r * Q, q * Q + r * N]; return [p, q, r]; }, A = R(X), B = R([0, 1, 0]), C = R(Zz); m.m.set([...A.map(v => v * w), 0, ...B.map(v => v * h), 0, ...C.map(v => v * w), 0, x, y, z, 1]); out.push(m); };
    CUP.forEach((s, i) => { const c = HOME[s], o = this.all[c]; put(c, o.x, o.y, o.z, o.a, o.tilt, o.nod, 1); if (c === POISON && this.powder > .01) put('powder', o.x, o.y, o.z, 0, o.tilt, o.nod, this.powder); if (this.cosy > .01) put('cosy' + i, o.x, o.y + (1 - ease(this.cosy)) * 5.4, o.z, 0, o.tilt, 0, 1); });
    if (this.hand > .01) { const e = ease(this.hand), dip = this.handT && this.powderT ? Math.sin(t * 13) * .05 : Math.sin(t * 2.3) * .03; put('hand', SLOT.yeong + .52, -1.75 + e * 2.35, 3.02, .2, .16 + dip, -.10, .92); }
    return out;
  }
}
const ROOM = { // once he is dead they make room: whoever has the rods has to see him, and so does his husband
  3: { nubi: [-2.95, -.80, .58], bang: [1.50, -.50, .40], yeong: [3.15, -.36, -.52] }, 4: { nubi: [-3.05, -1.0, .55], chuk: [-1.0, .86, -.70], bang: [1.62, -.55, .35], yeong: [3.25, -.36, -.52] }, 5: { nubi: [-5.15, -.75, .60], band: [-3.10, .72, -.75], chuk: [-.80, .86, -.70], bang: [1.85, -.60, .30], yeong: [3.45, -.36, -.52] } };
export class Last {
  constructor(ep, X) { this.ep = ep; this.X = X; this.on = false; this.cue = null; this.table = new Table(); this.things = { all: {}, duck: 0 }; this.kit = 'tea'; this.log = []; }
  static saved() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }
  start(from) {
    Object.assign(this, { lump: 0, told: 0, cup: null, moved: null, last: null, spoke: false, grin: 0, heat: 1, rate: 3.1 }, from?.s || {}); this.on = true; this.over = false; this.air = from?.n > 1 && from.n !== 4; this.shot = 'wide'; this.cut = true; this.now = 0; this.until = .8; this.step = null; this.line = null; this.under = this.dead = false; this.pull = { lift: 0, yaw: 0, arm: 0, wave: 0 }; for (const n of this.X.order) { const w = this.X.who[n]; w.dead = false; w.held = false; w.sink = 0; }
    this.seats ||= Object.fromEntries(this.X.order.map(n => [n, [...this.X.who[n].spot]])); this.table.reset(from?.at); this.scene(from?.n || 0, from); this.X.state(this);
  }
  scene(n, from) { // a new scene is a place to come back to
    this.n = n; const s = this.ep.scenes[n]; this.queue = [...s.lines]; const said = q => q ? this.flat(q.lines).map(l => l.v) : []; this.X.soon([...said(s), ...said(this.ep.scenes[n + 1])]); this.stage(s.stage, from); this.X.title?.(s.title); try { n ? localStorage.setItem(KEY, JSON.stringify({ n, at: this.table.at, s: { lump: this.lump, told: this.told, cup: this.cup, moved: this.moved, last: this.last, rate: this.rate } })) : 0; } catch { }
    if (n >= 4) this.die(true); if (n >= 5) this.crawl(true);
  }
  flat(q) { const o = [], go = x => { if (!x || typeof x !== 'object') return; if (x.w && x.v) return o.push(x); for (const y of Object.values(x)) go(y); }; go(q); return o; }
  stage(k) { for (const n of this.X.order) { const w = this.X.who[n]; if (n !== 'nugu') w.sink = k === 'alone' ? -5.4 : 0; } }
  die(at) { const w = this.X.who.chuk; if (w.dead) return; this.dead = true; w.dead = true; w.pull = this.pull; w.arms('limp', 'limp', 0); Object.assign(this.pull, { lift: 0, yaw: 0, arm: 0, wave: 0 }); }
  crawl(on) { this.under = on; this.X.who.nugu.sink = on ? -5.4 : 0; this.X.rods(on ? this : null); }
  stop() { this.on = false; this.step = null; this.line = null; this.X.close(); this.X.rods(null); for (const n of this.X.order) { const w = this.X.who[n]; w.dead = false; w.sink = 0; w.held = false; if (this.seats) w.spot = [...this.seats[n]]; } this.seats = null; }
  update(dt, t) {
    if (!this.on) return []; this.now += dt; { const R = ROOM[this.n] || {}, k = 1 - Math.exp(-dt * 1.9); for (const n of this.X.order) { const S = this.X.who[n].spot, T = R[n] || this.seats[n]; for (let c = 0; c < 3; c++) S[c] += (T[c] - S[c]) * k; } } const p = this.pull; if (this.dead) { if (this.under && !this.head) { p.lift += ((this.raised ? .58 : 0) - p.lift) * Math.min(1, dt * 1.6); p.yaw += (-.10 * (this.raised ? 1 : 0) - p.yaw) * Math.min(1, dt * 2); } if (!this.arm && !this.act) { p.arm *= Math.exp(-dt * 2.4); p.wave *= Math.exp(-dt * 4); } if (this.act) this.act(dt); }
    this.gulp(dt); if (this.step) this.run(dt, t); else if (this.now >= this.until && !this.over && !this.table.busy) this.next();
    return this.table.update(dt, t, this.X.who);
  }
  next() {
    this.line = null; const q = this.queue.shift(); if (!q) { if (this.n + 1 < this.ep.scenes.length) { this.scene(this.n + 1); return; } return this.finish(); }
    if (q.do) return this.begin(q); if (!this.X.ready(q) && (this.late = (this.late || 0) + 1) < 30) { this.queue.unshift(q); this.until = this.now + .1; return; } this.late = 0; this.say(q);
  }
  say(l) {
    const d = l.d || {}, X = this.X, T = this.table, who = X.who; if (d.c && d.c !== this.shot) { this.cut = true; this.shot = d.c; } this.line = l; if (d.sfx) X.sfx(d.sfx, this); if (d.air !== undefined) { this.air = !!d.air; X.state(this); }
    if (d.on === 'hand') T.handT = 1; if (d.on === 'powder') T.powderT = 1; if (d.off === 'hand') T.handT = 0; if (d.swap) { if (this.lifted) { this.lifted = false; T.grip = null; } T.swap(...d.swap); this.reach(l.w, d.swap); } if (d.fix) this.fix(); if (d.lift) this.lift('band'); if (d.drink) this.lift('chuk', true); if (d.dead) { if (T.grip) T.grip.back = true; this.sip = null; this.die(); X.sfx('flop', this); } if (d.under) this.crawl(true); if (d.act) this.finale(d.act);
    const s = X.speak(l, d) || Math.max(1.3, l.t.length * .125); this.spoken = this.now + s; this.until = this.spoken + (d.p || 0) + .12; X.caption(l); this.log.push(l.v);
    if (d.gaze) for (const n of X.order) { const w = who[n]; if (n !== l.w && !w.dead) w.cue(BIT.gaze(w, who[d.gaze] || d.gaze, s + (d.p || 0))); } if (d.do) for (const n in d.do) who[n].cue(BIT[d.do[n]](who[n], X.troupe));
  }
  skip() { if (!this.on || this.step || this.over || this.now < (this.guard || 0)) return; this.guard = this.now + .15; this.X.quiet(); this.until = this.now; }
  // -------------------------------------------------------------- hands on the cups
  reach(n, [a, b]) { const w = this.X.who[n]; if (w && !w.dead) { const x = SLOT[a] + SLOT[b] > w.X * 2 ? 'r' : 'l'; w.arms(x === 'l' ? 'over' : 'loose', x === 'r' ? 'over' : 'loose'); w.look(x === 'r' ? .5 : -.5); } }
  lift(n, drink) { const w = this.X.who[n], k = w.good, T = this.table; w.held = true; const hold = { p: drink ? [w.A[k].s * .34, 2.40, 1.06] : [w.A[k].s * .52, 2.12, 1.02], k: 1, f: [-w.A[k].s * .5, .5, .3] }; T.grip = { c: T.at[n], n, k, u: 0, tip: 0, hold }; this.lifted = true; w.cue(BIT.gaze(w, 'you', 9), true); if (drink) { this.sip = { w, k, t: 0 }; T.grip.high = .02; } }
  gulp(dt) { const s = this.sip, G = this.table.grip; if (!s || !G) return; s.t += dt; if (s.t > .9 && !G.back) { G.tip += (-.62 - G.tip) * Math.min(1, dt * 3.2); s.w.set({ pitch: -.30, roll: 0 }); if (s.t > 2.9) { G.back = true; s.w.set({ pitch: .04 }); } } }
  fix() { const T = this.table, s = T.slot(POISON); T.cosyT = 0; if (s !== 'band') T.swap(s, 'band', 1.1); else T.swap('nubi', 'chuk', .8); this.reach('band', ['band', s === 'band' ? 'nubi' : s]); }
  // -------------------------------------------------------------- waiting for the player
  begin(q) {
    const X = this.X; this.step = q; this.left = q.limit = q.do === 'say' ? 9 : q.do === 'cups' ? 30 : q.do === 'smile' ? 99 : q.do === 'pick' ? q.secs || 16 : q.do === 'rod' ? q.secs : 99; this.t = 0; this.talk = null; this.press = false; X.caption(null); this.cue = q.do === 'watch' ? null : q; if (q.do === 'say' || q.do === 'smile') { const w = X.who.nugu; w.held = true; w.rest(); w.arms('loose', 'beg'); w.cue(BIT.gaze(w, q.do === 'say' && !q.final && this.n > 0 ? X.who.band : 'you', 60), true); } if (q.do === 'say') { this.look('nugu'); if (q.final) { this.raised = true; X.rods(null); this.X.who.nugu.sink = 0; } } if (q.do === 'cups' || q.do === 'watch') { this.look('table'); this.table.cosyT = 1; this.j = 0; } if (q.do === 'smile') { this.look('nugu'); this.grin = .3; this.good = 0; } if (q.do === 'rod') { this.look('chuk'); this.seen = { nod: 0, shake: 0, wave: 0, up: 0 }; this.turn = { nod: [0, 0], shake: [0, 0], wave: [0, 0] }; this.from = { ...this.pull }; } if (q.do === 'pick') this.look(q.secs ? 'chuk' : 'nugu'); X.open(q, this);
  }
  utter() { // the button: what he has been meaning to say, from the beginning, until it is over or somebody else begins
    const q = this.step, X = this.X; if (q?.do !== 'say' || this.talk) return; X.pressed(); if (q.final) { this.spoke = true; X.sfx('ding', this); return this.done(q.out); }
    const secs = X.speak(q.me, q.me.d || {}) || q.secs, at = spell(X.track(q.me.v) || '5'.repeat(Math.round(q.secs * 30)), q.t); this.talk = { t0: this.now, secs, at, cut: q.cut ? at[Math.min(at.length - 1, Math.round(q.cut * at.length))] : 1e9 };
  }
  look(c) { if (c !== this.shot) this.cut = true; this.shot = c; }
  done(lines) { const q = this.step; if (q.do === 'say' || q.do === 'smile') { const w = this.X.who.nugu; w.held = false; w.play = null; w.wait = .2; w.flap = false; } this.step = null; this.cue = null; this.talk = null; this.press = false; this.X.close(); this.queue.unshift(...(lines || [])); this.until = this.now + .12; }
  swallow() { this.lump = Math.min(6, this.lump + 1); this.told++; this.X.lump(this); this.X.sfx('gulp', this); }
  run(dt, t) {
    const q = this.step, X = this.X, w = X.who.nugu; this.t += dt; if (q.do !== 'watch' && X.timed() && !this.talk) this.left -= dt;
    if (q.do === 'say') {
      const k = this.talk; if (!k) { if (this.left <= 0) { this.swallow(); this.done(q.none); } return; } const s = this.now - k.t0; X.spelt(k.at.filter(x => x <= s).length);   // pressed once, he says it: voice, mouth and letters are one tape
      if (s >= k.cut) { X.quiet(); this.swallow(); return this.done(q.by); } if (s >= k.secs + .25) { this.swallow(); this.done(q.out); }
    } else if (q.do === 'watch') { const T = this.table; if (T.cosy < 1 || T.busy || this.t < 1.6) return; const m = q.moves[this.j++]; if (!m) return this.t > this.end ? this.done() : 0; T.swap(...m, Math.max(.52, 1.0 - this.j * .07)); this.reach('nubi', m); X.sfx('slide', this); this.end = this.t + 1; }
    else if (q.do === 'cups') { if (this.table.busy) return; if (this.moved || this.left <= 0) { this.table.held = null; this.done(this.moved ? [] : []); } }
    else if (q.do === 'smile') { const pull = .34 + .05 * this.lump; this.grin = clamp(this.grin + (this.press ? 1.0 : -pull * 1.6) * dt * .62, 0, 1); const ok = this.grin > .42 && this.grin < .78; this.good += ok ? dt : 0; w.J.jaw.t = this.grin * .5; w.flap = true; X.fill(this.grin, this, ok); if (this.t >= q.secs) { w.flap = false; const g = this.good / q.secs > .45; if (!g) this.rate -= .4; this.done(g ? q.good : q.bad); } }
    else if (q.do === 'rod') { const got = this.watchRod(dt), g = q.want === 'any' ? ['nod', 'shake', 'wave'].find(k => this.seen[k] >= 1) : this.seen[q.want] >= q.n ? q.want : null; if (g) { if (g === 'up') this.raised = true; this.rate += .9; return this.done(q.by?.[g] || []); } if (this.left <= 0) { this.raised = true; return this.done(q.late); } }
    else if (q.do === 'pick' && this.left <= 0) this.choose(0);
  }
  watchRod(dt) { // a nod is down and up again, a shake is side to side, a wave is the arm up and moving
    const p = this.pull, S = this.seen, turn = (k, v, amp) => { const m = this.turn[k]; if (v > m[1] + amp && m[0] <= 0) { m[0] = 1; m[1] = v; S[k] += .5; } else if (v < m[1] - amp && m[0] >= 0) { m[0] = -1; m[1] = v; S[k] += .5; } if (m[0] > 0) m[1] = Math.max(m[1], v); else if (m[0] < 0) m[1] = Math.min(m[1], v); };
    if (this.head) { turn('nod', p.lift, .30); turn('shake', p.yaw, .55); if (p.lift > .72) S.up += dt * 1.6; } if (this.arm && p.arm > .5) turn('wave', p.wave, .5); if (S.nod && S.shake) S[S.nod > S.shake ? 'shake' : 'nod'] = Math.min(S.nod, S.shake) * .5;
  }
  choose(i) { const q = this.step; if (!q || q.do !== 'pick') return; const o = q.opts[i]; this.last = q.secs ? o[0] : this.last; this.done(o[2]); }
  take(s) { if (this.step?.do !== 'cups' || this.table.busy || this.moved) return; const T = this.table; if (!T.held) { T.held = { c: T.at[s], s, x: SLOT[s] }; this.X.sfx('pick', this); return; } if (T.held.s === s) { T.held = null; T.go.push({ c: T.at[s], from: T.all[T.at[s]].x, y0: T.all[T.at[s]].y, to: SLOT[s], t: 0, secs: .3, hop: 0, side: 0 }); return; } const { c, s: from } = T.held; T.held = null; this.cup = c; this.moved = { from, to: s, right: c === POISON }; T.swap(from, s, .7); this.X.sfx('pick', this); }
  drag(x) { const T = this.table; if (T.held) T.held.x = clamp(x, -5.4, 5.4); }
  finale(k) { const p = this.pull; let u = 0; this.act = k === 'nod' ? dt => { u += dt; p.lift = .74 - .5 * Math.max(0, Math.sin(Math.min(u, 2.2) * 5.7)); } : k === 'hold' ? dt => { u += dt; p.arm += (.55 - p.arm) * Math.min(1, dt * 3); p.wave += (-1.2 - p.wave) * Math.min(1, dt * 3); p.lift += (.62 - p.lift) * Math.min(1, dt * 2); } : dt => { p.lift = Math.max(0, p.lift - dt * 4); this.raised = false; p.arm = 0; }; this.X.rods(null); this.head = this.arm = false; if (k === 'hold') { const w = this.X.who.band; w.arms('loose', 'over', 0); } }
  finish() { this.over = true; this.line = null; this.X.caption(null); this.air = false; this.X.state(this); this.X.rods(null); try { localStorage.removeItem(KEY); } catch { } this.X.end(this, true); }
  where(c, slim) { const T = this.table, o = T.all[POISON]; if (c === 'chuk' && this.n === 5) return { p: [-2.15, 3.30, -.6], size: 5.0 }; if (c === 'chuk' && this.under) return { p: [-.85, 3.30, -.6], size: 3.7 }; return c === POISON ? { p: [o.x, o.y + .75, o.z - .3], size: 2.5 } : c === 'table' ? slim ? { p: [clamp(T.held ? T.held.x : -2.17, -2.17, 2.6), 2.9, 1.2], wide: 6.5, still: true } : { p: [.05, 2.45, 1.2], wide: 13 } : c === 'under' ? { p: [this.X.who.chuk.X, 3.0, .2], size: 4.4 } : null; }
}
