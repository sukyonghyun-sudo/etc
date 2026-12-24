// The big room: people get up from the sofa, go up the stairs and are gone. The steps are the ones STAIR in tools/places.py builds.
export const STAIR = { x0: -1.0, run: 1.0, rise: .80, z: -4.32, foot: -2.35, gone: 8.75 };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, rnd = (a, b) => a + Math.random() * (b - a);
export const tread = x => { const u = (x - STAIR.x0 + .28) / STAIR.run; if (u <= 0) return 0; const i = Math.floor(u); return STAIR.rise * (i + smooth((u - i) / .62)); };   // a foot is lifted, put down, and then the weight follows
export class House {
  constructor(who) { this.who = who; this.trip = null; this.up = new Map(); }
  get busy() { return !!this.trip; }
  go(n, o = {}) { // n leaves the sofa and goes upstairs; if already up there, comes down again
    if (this.trip) return false; const w = this.who[n], down = this.up.has(n), seat = down ? this.up.get(n) : [...w.spot]; this.trip = { n, w, down, seat, t: 0, step: 0, look: o.look ?? .5, seen: false }; w.held = true; w.shut(); w.play = null; w.flap = false; w.cue(this.walk(this.trip), true); return true;
  }
  *walk(q) { // the hands and the head of it: where the arm goes is in update()
    const w = q.w, side = q.down ? -1 : 1; if (!q.down) { w.look('floor'); w.arms('hang', 'hang'); w.set({ ry: .12 }); yield .22; w.set({ ry: -5.8 }); yield .75; q.step = 1; while (q.step < 2) yield .05; w.set({ ry: 0, twist: .5 }); w.look(.95); w.arms('loose', 'loose'); yield .7; q.step = 3; } else { w.arms('loose', 'loose'); w.set({ ry: 0, twist: -.5 }); w.look(-.95); q.step = 3; }
    let i = 0; while (q.step < 4) { w.set({ lean: side * -.05 + (i % 2 ? .07 : -.07), roll: i % 2 ? .06 : -.06, bow: q.down ? .02 : .10 }); if (q.stop) { w.look('you', 1); w.set({ twist: 0, bow: 0 }); while (q.stop) yield .05; w.look(side * .95); w.set({ twist: side * .5 }); } i++; yield .26; }
    if (q.down) { w.set({ twist: 0, lean: 0, roll: 0, ry: -5.8 }); yield .75; q.step = 5; while (q.step < 6) yield .05; w.set({ ry: .1 }); w.look('you'); w.hand('up'); yield .45; w.rest(); } q.step = 9;
  }
  update(dt) {
    const q = this.trip; if (!q) return; q.t += dt; const w = q.w, S = STAIR, base = q.seat[1] - .25; const put = (x, y, z) => { w.spot[0] = x; w.spot[1] = y; w.spot[2] = z; w.X = x; };
    if (q.step === 1) { put(S.foot, base, S.z); q.step = 2; }
    if (q.step === 3) { q.x ??= q.down ? S.gone : S.foot; q.v = (q.v || 0) + ((q.stop ? 0 : q.down ? 2.3 : 1.9) - (q.v || 0)) * Math.min(1, dt * 6);
      if (!q.seen && q.look && (q.down ? q.x < 3.4 : q.x > 2.6)) { q.seen = true; if (Math.random() < q.look) q.stop = rnd(.9, 1.5); } if (q.stop) q.stop = Math.max(0, q.stop - dt);
      q.x += q.v * dt * (q.down ? -1 : 1); put(q.x, base + tread(q.x), S.z); if (q.down ? q.x <= S.foot : q.x >= S.gone) q.step = 4; }
    if (q.step === 5) { put(...q.seat); q.step = 6; }
    if (q.step === 9) { this.trip = null; w.play = null; w.wait = .1; if (q.down) { this.up.delete(q.n); w.held = false; } else { this.up.set(q.n, q.seat); w.held = true; w.cue(this.away(), true); } }
  }
  *away() { while (true) yield 1; }   // nobody has to act where nobody can see
  clear() { for (const [n, s] of this.up) this.home(n, s); if (this.trip) this.home(this.trip.n, this.trip.seat); this.up.clear(); this.trip = null; }
  home(n, s) { const w = this.who[n]; w.spot = [...s]; w.X = s[0]; w.held = false; w.play = null; w.wait = .1; w.set({ ry: 0, twist: 0, lean: 0, roll: 0, bow: 0 }); }
}
