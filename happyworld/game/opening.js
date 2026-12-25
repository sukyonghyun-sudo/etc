// The titles. The band sets the clock: everybody comes up, shouts, holds and drops on its beats, and nobody is allowed to stop smiling until it is over.
import { BIT } from './puppets.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pick = a => a[Math.floor(Math.random() * a.length)], Z = 3.5;
const RISE = { band: 2, chuk: 2.5, yeong: 3, nubi: 3.25, bang: 3.5, nugu: 4.62 };   // bars; the last one misses it, as he has for 22 years
const HIT = 30, TIRED = { nugu: 31.05, band: 31.3, yeong: 31.55, chuk: 31.8, nubi: 32.1, bang: 32.35 }, END = 35.7;
export class Opening {
  constructor(J, X) { this.J = J; this.X = X; this.bar = 240 / J.bpm; this.on = false; this.things = { all: {}, duck: 0 }; }
  start() { const X = this.X; Object.assign(this, { on: true, now: 0, spoken: 0, i: 0, cut: true, shot: 'wide', card: null, line: null, was: '', c: { x: 1, v: 0, a: 0, w: 0 }, G: {}, done: new Set() }); X.caption(null); X.state({ air: false, heat: 0 }); for (const n of X.order) { const w = X.who[n]; w.sink = 0; this.G[n] = this.rise(w, RISE[n]); w.cue(this.G[n], true); } X.music(0); }
  stop() { this.on = false; this.line = null; this.X.hushed(); }
  get b() { return this.now / this.bar; }
  once(k, at) { if (this.b < at || this.done.has(k)) return false; this.done.add(k); return true; }
  // ---- what a hand in a glove does with four beats
  beat(half) { const q = this.bar / (half ? 8 : 4), k = Math.floor(this.now / q + .02) + 1; return [Math.max(.03, k * q - this.now), k]; }
  *rise(p, at) { p.arms('hang', 'hang'); p.set({ ry: -5.8 }); while (this.b < at) yield .02; p.look('you'); p.set({ ry: .34 }); p.kick({ ry: 9, arms: 8 }); p.arms('up', 'up'); this.X.sfx('pop'); yield .32; p.rest(); this.G[p.n] = null; }
  *groove(p) {
    const fast = p.n === 'nubi', stiff = p.n === 'band', lazy = p.n === 'chuk', lost = p.n === 'nugu'; if (!stiff) p.arms(pick(['beg', 'hip', 'loose']), pick(['beg', 'hip', 'loose'])); p.quick = 1.6; p.look('you');
    while (true) { const [t, k0] = this.beat(fast); if (lost) yield .13; const k = lazy ? k0 >> 1 : k0, s = k % 2 ? 1 : -1; if (lazy && k0 % 2) { yield t; continue; }
      p.set({ ry: stiff ? (s > 0 ? .07 : -.05) : s > 0 ? .19 : -.12, lean: stiff ? 0 : s * (fast ? .10 : .15), roll: (stiff ? .05 : -.20) * s, twist: stiff ? 0 : s * .22, rx: p.home + (stiff ? 0 : s * .10), pitch: stiff ? (s > 0 ? .12 : -.02) : 0 });
      if (k0 % 8 === 0) { p.hand(pick(['up', 'wave', 'out', 'beg']), pick([null, 'up', 'hip'])); p.look(Math.random() < .3 ? pick([-.6, .6]) : 'you'); } yield Math.max(.05, t); } }
  *hide(p, until) { p.arms('hang', 'hang'); p.set({ ry: -5.8 }); while (this.b < until) yield .05; p.set({ ry: .25 }); p.kick({ ry: 5, arms: 5 }); yield .25; p.rest(); this.G[p.n] = null; }
  *freeze(p) { p.quick = 2.2; p.arms('up', 'up'); p.look('you', 1); p.set({ ry: .22, lean: 0, roll: 0, twist: 0, bow: 0, rx: p.home, pitch: -.16 }); p.flap = true; p.set({ jaw: .72 }); p.kick({ ry: 5, arms: 6 }); while (this.b < TIRED[p.n]) yield .04; p.quick = .7; p.set({ jaw: .0, ry: -.10, bow: .10, pitch: .10 }); p.arms('hang', 'hang'); while (!this.done.has('smile')) yield .03; yield .05; p.quick = 2.4; p.arms('up', 'up'); p.set({ jaw: .72, ry: .22, bow: 0, pitch: -.16 }); p.kick({ ry: 4, arms: 7 }); while (true) yield 1; }
  // ----
  say(l) { const X = this.X; this.line = l; const s = X.shout(l) || 1.4; if (!l.all) this.G[l.w] = null; this.spoken = this.now + s; if (!l.all || l.w === 'bang') { X.caption(l); this.gone = this.now + Math.max(s, 1.5) + .35; } if (l.w === 'nugu' && l.at < 18) this.gone = Math.min(this.gone, 18 * this.bar); }
  look(c) { if (c === this.shot) return; this.shot = c; this.cut = true; }
  update(dt) {
    if (!this.on) return []; const X = this.X, L = this.J.lines, T = X.clock(); this.now += dt; if (T !== null) { const d = T - this.now; this.now += Math.abs(d) > .2 ? d : d * .15; } const b = this.b;
    if (this.once('lamp', 1)) { X.lamp(true); X.state({ air: true, heat: 0 }); }
    while (this.i < L.length && L[this.i].at <= b) { const l = L[this.i++]; if (b - l.at < .6) this.say(l); if (l.at > 33) this.done.add('smile'); }
    if (this.line && this.now > this.gone) { this.line = null; X.caption(null); }
    const C = this.J.cards.find(c => b >= c.a && b < c.b), on = b >= HIT ? 'far' : b >= 26 ? 'wide' : C ? C.on === 'crew' ? C.k : C.on : 'wide'; this.look(on); const k = C?.k || null; if (k !== this.card) { if (this.line && b - this.line.at > .8) { this.line = null; X.caption(null); } this.card = k; Object.assign(this.c, { x: 1, v: 0, a: 0, w: Math.random() < .5 ? -1.6 : 1.6 }); }
    if (this.once('nubi', 9.95)) X.who.nubi.cue(this.G.nubi = this.hide(X.who.nubi, 14.2), true); if (this.once('nubi2', 21.8)) X.who.nubi.cue(this.G.nubi = this.hide(X.who.nubi, 26), true); if (this.once('hit', HIT)) { X.sign(); X.sfx('hit'); X.caption(null); for (const n of X.order) { X.who[n].shut(); X.who[n].cue(this.G[n] = this.freeze(X.who[n]), true); } } if (b > END) { this.stop(); X.fin(); return []; }
    for (const n of X.order) { const w = X.who[n]; if (w.say || this.G[n] && w.play === this.G[n]) continue; if (b >= HIT && !this.G[n]) { this.G[n] = this.freeze(w); w.cue(this.G[n], true); } else w.cue(this.G[n] = this.groove(w), true); }
    if (!C) return []; const c = this.c, m = Math.max(1, Math.ceil(dt * 120)), h = dt / m, off = b > C.b - .16; for (let i = 0; i < m; i++) { c.v += (((off ? 1 : 0) - c.x) * 130 - 2 * .62 * 11.4 * c.v) * h; c.x += c.v * h; c.w += (-c.a * 120 - 5 * c.w) * h; c.a += c.w * h; }
    const [x, y, s] = this.at(C), t = clamp(c.a, -.2, .2) + Math.sin(this.now * 2.1) * .012, co = Math.cos(t) * s, si = Math.sin(t) * s; return [{ name: C.k, m: new Float32Array([co, si, 0, 0, -si, co, 0, 0, 0, 0, s, 0, x + si * 2.4, y - 3.6 * clamp(c.x, -.2, 1.2), Z, 1]) }];
  }
  get kit() { return 'c_' + (this.card || 'family'); }
  crew(k) { return { direct: .2, fluff: -2.3, clothes: 2.7, coach: -.7, created: .2 }[k]; }
  at(C) { const X = this.X; if (C.on === 'wide') return [this.slim ? .5 : .2, 2.35, 1.1]; if (C.on === 'crew') return [this.crew(C.k), this.slim ? 2.3 : 2.72, this.slim ? .74 : .88]; if (C.on === 'pair') return [-2.5, 2.75, this.slim ? .80 : .88]; const w = X.who[C.on]; return [w.spot[0] * .93, w.spot[1] + w.C[1] - 1.62, .74]; }
  get pan() { const b = this.b; return b < 3.1 ? -2.4 : b < 26 ? .5 : -2.2 + clamp((b - 26.4) / 3.2, 0, 1) * 4.6; }   // a tall screen cannot hold all six: the camera goes along them
  where(c, slim) {
    this.slim = slim; const X = this.X, x = this.crew(c); if (c === 'wide') return slim ? { p: [this.pan, 3.25, 0], wide: 10.4, still: true } : null; if (c === 'far') return slim ? { p: [.2, 5.6, 0], wide: 10.8 } : { p: [.2, 5.5, 0], size: 8.4 }; if (x !== undefined) return { p: [x, c === 'created' && !slim ? 2.98 : 3.3, .8], size: c === 'created' && !slim ? 5.2 : 4.6, still: slim }; if (c === 'pair') return { p: [-2.5, 3.35, -.5], size: slim ? 5.2 : 5.0, still: slim };
    const w = X.who[c]; return w ? { p: [w.spot[0] * .97, w.spot[1] + w.C[1] - .92, w.spot[2]], size: slim ? 3.7 : 4.1 } : null;
  }
  skip() { if (!this.on) return; const X = this.X; if (this.b < HIT - .1) { this.now = HIT * this.bar; while (this.i < this.J.lines.length && this.J.lines[this.i].at < HIT) this.i++; X.hushed(); this.line = null; X.caption(null); X.lamp(true); this.done.add('lamp'); this.done.add('nubi').add('nubi2'); X.state({ air: true, heat: 0 }); X.music(this.now); } else { this.stop(); X.fin(); } }
}
