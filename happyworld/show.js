// One episode, live. The script says who speaks and what goes wrong; whoever is playing is the voice in their ears and has a few seconds to decide.
import { BIT } from './puppets.js';
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const WAYS = { laugh: ['웃긴다', '눈치는 그대로'], cover: ['덮는다', '지금은 조용해진다'], sing: ['노래시킨다', '눈을 돌린다'], truth: ['사실대로 말한다', '시청률이 뛴다'] };
const HEAT = { laugh: 0, cover: -1, sing: -1, truth: 2 }, RATING = { laugh: 2.3, cover: .4, sing: 1.3, truth: 4.6 }, FULL = 6;
// ---------------------------------------------------------------- things: each hangs on a spring and either is here or is not
const HIDE = { cloth: [0, 9, 1.5], phone: [0, 7, 0] };   // the rest grow out of where they stand
class Things {
  constructor(parts) { this.all = {}; this.duck = 0; for (const k in parts) if (k !== 'cord') this.all[k] = { name: k, at: parts[k].slice(2), on: false, x: 1, v: 0, a: 0, w: 0, m: new Float32Array(16) }; }
  set(k, on) { const o = this.all[k]; if (o && o.on !== on) { o.on = on; o.v = on ? -.2 : .4; } }
  kick(k) { const o = this.all[k]; if (o) { o.w += (Math.random() < .5 ? -1 : 1) * 2.6; o.beat = .9; } if (k === 'legs') this.kick('blooms'); }
  clear() { for (const k in this.all) Object.assign(this.all[k], { on: false, x: 1, v: 0, a: 0, w: 0 }); }
  update(dt, t, ringing) {
    const out = []; for (const o of Object.values(this.all)) {
      const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n, f = o.name === 'phone' ? 5 : o.name === 'cloth' ? 6 : 9; for (let i = 0; i < n; i++) { o.v += (((o.on ? 0 : 1) - o.x) * f * f - 2 * .58 * f * o.v) * h; o.x += o.v * h; if (o.beat > 0) { o.beat -= h; o.w += Math.sin(t * 34 + i) * 34 * h; } if (o.name === 'phone' && ringing) o.w += Math.sin(t * 70 + i) * 46 * h; o.w += (-o.a * 90 - 5 * o.w) * h; o.a += o.w * h; }
      if (!o.on && o.x > .97) continue; const H = HIDE[o.name] || [0, 0, 0], x = clamp(o.x, -.12, 1), y = HIDE[o.name] ? 1 : 1 - x, w = HIDE[o.name] ? 1 : .55 + .45 * Math.min(1, y), a = clamp(o.a, -.4, .4) + (o.name === 'phone' ? Math.sin(t * 1.1) * .03 : o.name === 'hand' && o.on ? Math.sin(t * 2.3) * .16 : 0), c = Math.cos(a), s = Math.sin(a), up = o.name === 'phone' ? 10 : 0;   // turn about the foot, or about the cord
      o.m.set([c * w, s * w, 0, 0, -s * y, c * y, 0, 0, 0, 0, w, 0, o.at[0] + H[0] * x + s * up, o.at[1] + H[1] * x + up - c * up - (o.at[0] < -2.5 ? this.duck : 0), o.at[2] + H[2] * x, 1]); out.push(o); if (o.name === 'phone') { const m = o.m, q = this.cord ||= { name: 'cord', m: new Float32Array(16) }; for (let i = 0; i < 12; i++) q.m[i] = m[i] * 4; q.m[15] = 1; for (let i = 0; i < 3; i++) q.m[12 + i] = m[12 + i] + m[4 + i] * 1.3; out.push(q); }
    } return out;
  }
}
// ---------------------------------------------------------------- the show
export class Show {
  constructor(ep, X) { this.ep = ep; this.X = X; this.things = new Things(X.parts); this.on = false; this.cue = null; this.log = []; }
  start(from) {
    if (from) Object.assign(this, { heat: Math.min(from.heat, FULL - 2), used: { ...from.used }, keep: [...from.keep], flags: { ...from.flags }, rate: from.rate, picks: [...from.picks] }); else Object.assign(this, { heat: 1, used: {}, keep: [], flags: {}, rate: 3.1, picks: [] });
    this.on = true; this.after = null; this.over = false; this.air = false; this.ring = false; this.shot = 'wide'; this.cut = true; this.now = 0; this.until = .6; this.things.clear(); if (from) for (const k of from.things) this.things.set(k, true); this.scene(from ? from.n : 0, from); if (from) { this.air = from.air; this.queue = this.queue.slice(-1); } this.X.state(this);
  }
  scene(n) { this.n = n; const s = this.ep.scenes[n]; this.queue = s.lines.filter(l => !l.d?.need || this.flags[l.d.need]).map(l => ({ l })); if (s.cue) this.queue.push({ cue: s.cue });
    const said = q => q ? [...q.lines, ...(q.cue ? [...q.cue.opts.flatMap(o => o.lines), ...q.cue.none] : [])] : []; this.X.soon([...said(s), ...(this.ep.scenes[n + 1]?.lines || []), ...this.ep.fail].map(l => l.v)); }
  stop() { this.on = false; this.cue = null; this.air = false; this.ring = false; this.line = null; this.things.clear(); }
  update(dt, t) {
    if (!this.on) return []; this.now += dt; if (this.gaze && this.now > this.gaze) this.gaze = 0;
    if (this.cue) { if (this.X.timed()) { this.left -= dt; if (this.left <= 0) this.choose(-1); } else this.left = this.cue.secs; }
    else if (this.held && this.now >= this.held.at) { const h = this.held; this.held = null; this.say(h.l); } else if (!this.held && this.now >= this.until && !this.over) this.next();
    { const q = this.held?.l || !this.cue && this.queue[0]?.l, at = this.held ? this.held.at : this.until; if (q && at - this.now < .20 && at > this.now) this.X.who[q.w]?.breath?.(); }
    if (this.after && this.now >= this.after.at) { const { w, big } = this.after; this.after = null; const X = this.X, s = X.who[w]; let n = 0; for (const k of [...X.order].sort(() => Math.random() - .5)) { const o = X.who[k]; if (k === w || o.say || n >= 3) continue; o.cue(n === 0 && big ? BIT.gasp(o, s) : BIT.take(o, s)); n++; } }
    return this.things.update(dt, t, this.ring);
  }
  next() {
    this.line = null; const q = this.queue.shift(); if (!q) { if (this.failed) return this.finish(false); if (this.n + 1 < this.ep.scenes.length) { this.scene(this.n + 1); return this.next(); } return this.finish(true); }
    if (q.cue) return this.ask(q.cue); const l = q.l; if (!this.X.ready(l) && (this.late = (this.late || 0) + 1) < 30) { this.queue.unshift(q); this.until = this.now + .1; return; } this.late = 0; const d = l.d || {}; this.stage(d); if (d.c) this.look(d.c); if (d.pre) { this.held = { l, at: this.now + d.pre }; this.X.caption(null); } else this.say(l);
  }
  stage(d) { // what happens as the line begins
    const X = this.X; for (const k of [].concat(d.on || [])) this.things.set(k, true); for (const k of [].concat(d.off || [])) this.things.set(k, false); if (d.kick) this.things.kick(d.kick); this.ring = d.sfx === 'ring'; if (d.sfx) X.sfx(d.sfx, this); if (d.air !== undefined) { this.air = !!d.air; X.state(this); }
    if (d.gaze) { const s = 1.6 + (d.pre || 0) + (d.p || 0); this.gaze = this.now + s; for (const n of X.order) { const w = X.who[n]; w.cue(BIT.gaze(w, X.who[d.gaze] || d.gaze, s)); } }
    if (d.do) for (const n in d.do) { const w = X.who[n]; w.cue(BIT[d.do[n]](w, X.troupe)); } if (d.sing) { X.sfx('song', this, d.sing); for (const n of X.order) { const w = X.who[n]; w.cue(BIT.sing(w, d.sing)); } }
  }
  say(l) {
    const d = l.d || {}; this.line = l; const s = this.X.speak(l, d) || Math.max(1.2, l.t.length * .13); this.until = this.now + s + (d.p || 0) + .10; this.spoken = this.now + s; this.after = (d.p || 0) >= .45 && !d.gaze && !d.do && !d.sing && this.X.who[l.w] ? { at: this.spoken - .12, w: l.w, big: l.e === 'smug' || l.e === 'sly' || l.e === 'scold' } : null; this.X.caption(l); this.log.push(l.v);
    if (d.gaze && this.X.who[l.w]) { const w = this.X.who[l.w], o = this.X.who[d.gaze] || d.gaze; w.cue(BIT.gaze(w, o, s)); } if (d.sing && this.X.who[l.w]) { const w = this.X.who[l.w]; w.cue(BIT.sing(w, d.sing)); } if (d.do?.[l.w]) { const w = this.X.who[l.w]; w.cue(BIT[d.do[l.w]](w, this.X.troupe)); }
  }
  look(c) { if (c !== this.shot) this.cut = true; this.shot = c; }
  skip() { if (!this.on || this.cue || this.over || this.now < (this.guard || 0)) return; this.guard = this.now + .15; this.X.quiet(); if (this.held) { const h = this.held; this.held = null; this.say(h.l); } else this.until = this.now; }
  ask(c) {
    c.secs = c.last ? 14 : 12; this.cue = c; this.left = c.secs; this.look('wide'); this.save = { n: this.n, heat: this.heat, used: { ...this.used }, keep: [...this.keep], flags: { ...this.flags }, rate: this.rate, picks: [...this.picks], air: this.air, things: Object.values(this.things.all).filter(o => o.on).map(o => o.name) };
    for (const n of this.X.order) { const w = this.X.who[n]; w.cue(BIT.gaze(w, 'you', 1.4)); } this.X.caption(null); this.X.ask(c, this);
  }
  choose(i) {
    const c = this.cue; if (!c) return; this.cue = null; const o = c.opts[i]; let lines;
    if (o) { const again = this.used[o.k] || 0; this.used[o.k] = again + 1; if (this.air) this.heat = clamp(this.heat + (o.heat ?? HEAT[o.k]) + (again ? 1 : 0), 0, FULL); this.rate += RATING[o.k] / (1 + again * .5); this.keep.push(o.keep); if (o.flag) this.flags[o.flag] = true; this.picks.push(o.k); lines = o.lines; }
    else { lines = c.none; if (this.air) this.heat = clamp(this.heat + 2, 0, FULL); this.rate += .2; this.picks.push(null); }
    this.queue = lines.map(l => ({ l })); this.until = this.now + .12; this.X.chosen(this); this.X.state(this);
    if (this.heat >= FULL && !c.last) { this.failed = true; this.queue.push(...this.ep.fail.map(l => ({ l }))); } else this.failed = false;
  }
  finish(ok) { this.over = true; this.line = null; this.X.caption(null); this.air = false; this.X.state(this); this.X.end(this, ok); }
}
