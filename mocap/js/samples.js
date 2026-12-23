// Example motions computed from scratch (no captured or third-party data). Each one is written as body landmarks,
// the same thing the tracker produces, so every clean-up, edit and export control works on it.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), { sin, cos, PI, max, min } = Math, TAU = PI * 2;
const mix = (a, b, t) => a + (b - a) * t, ease = t => { t = min(1, max(0, t)); return t * t * (3 - 2 * t); };
const HIP = .1, TORSO = .5, SH = .17, UA = .28, FA = .25, TH = .42, SN = .41, ANK = .08, STAND = .895;
const rot = (v, x, y, z) => v.applyEuler(new THREE.Euler(x, y, z, 'YXZ'));

// arm: swing forward a, away from the body b, elbow bend e
const arm = (s, a, b, e) => [a, a + e].map(t => rot(V(0, -cos(t), sin(t)), 0, 0, s * b));

// One gait covers walking and running: stance feet stay put in the world, swing feet arc forward.
function gait(t, { T, v, duty, lift, bob, low, lean, swing, elbow }) {
  const foot = o => {
    const u = t / T + o, c = Math.floor(u), p = u - c, len = v * T, z0 = (c - o) * len + len * duty * .5;
    if (p < duty) { const q = p / duty; return { z: z0, y: 0, pitch: q < .15 ? mix(.3, 0, q / .15) : q > .65 ? -.75 * ease((q - .65) / .35) : 0 }; }
    const q = (p - duty) / (1 - duty); return { z: z0 + len * ease(q), y: lift * sin(PI * q) ** 1.2, pitch: mix(-.75, .3, ease(q * 1.1)) };
  };
  const L = foot(0), R = foot(.5), w = TAU * t / T, sw = cos(w - .25);
  return { hip: V(.02 * sin(w), STAND - low + bob * cos(2 * w - 2 * TAU * duty / 2), v * t), yaw: .09 * sw, lean, twist: -.2 * sw, roll: .03 * sin(w),
    L: { p: V(HIP * .8, L.y, L.z), pitch: L.pitch }, R: { p: V(-HIP * .8, R.y, R.z), pitch: R.pitch },
    aL: arm(1, -swing * sw + .05, .13, elbow - .25 * sw), aR: arm(-1, swing * sw + .05, .13, elbow + .25 * sw) };
}
// Arm directions that put the hand at a point given in world axes from the hip centre.
function reach(s, T, yaw, out = .5) {
  const back = v => rot(v, 0, -yaw, 0), t = back(T.clone()).sub(V(s * SH, TORSO, 0)), D = min(UA + FA - .004, max(.12, t.length())), d = t.normalize(), p = V(s * out, -1, -.3); p.addScaledVector(d, -p.dot(d)).normalize();
  const c = (UA * UA + D * D - FA * FA) / (2 * UA * D), u = d.clone().multiplyScalar(c).addScaledVector(p, Math.sqrt(max(0, 1 - c * c))); return [u, d.multiplyScalar(D).addScaledVector(u, -UA).normalize()];
}
const hit = (t, at, go, stay, back) => ease((t - at + go) / go) * (1 - ease((t - at - stay) / back)), path = (t, ks) => { let i = 0; while (i < ks.length - 2 && t > ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], w = ease((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => mix(v, b[j + 1], w)); };
const fight = () => ({ L: { p: V(.1, 0, .2), pitch: 0, yaw: .15 }, R: { p: V(-.13, 0, -.24), pitch: 0, yaw: -.8 } });

const still = { L: { p: V(.12, 0, 0), pitch: 0, yaw: .15 }, R: { p: V(-.12, 0, 0), pitch: 0, yaw: -.15 } };

export const SAMPLES = {
  walk: ['걷기', 5.3, t => gait(t, { T: 1.06, v: 1.25, duty: .62, lift: .09, bob: .018, low: .035, lean: .04, swing: .42, elbow: .35 })],
  run: ['달리기', 3.5, t => gait(t, { T: .7, v: 2.9, duty: .36, lift: .3, bob: -.035, low: .05, lean: .2, swing: .75, elbow: 1.55 })],
  wave: ['인사', 4, t => {
    const up = ease(t / .7) * (1 - ease((t - 3.2) / .7)), w = sin(t * 9) * .38 * up, rest = arm(-1, .05, .16, .25), sway = sin(t * TAU / 4) * .025;
    const hi = [V(-.72, .42, .5).normalize(), V(-.12 + w, 1, .22).normalize()];
    return { ...still, hip: V(sway, STAND - .012, 0), yaw: 0, lean: .02, twist: .1 * up, roll: -.05 * up, headRoll: .13 * up, aL: arm(1, .04, .15, .25), aR: rest.map((r, i) => r.lerp(hi[i], up).normalize()) };
  }],
  jump: ['점프', 4.4, t0 => {
    const t = t0 % 2.2, air = .56, t1 = .75, t2 = t1 + air; let y = STAND, foot = 0, a = .05, e = .25, lean = .02, pit = 0;
    const crouch = q => .27 * q;
    if (t < t1) { const c = t < .5 ? ease(t / .5) : 1 - ease((t - .5) / .25); y -= crouch(c); lean += .5 * c; a = t < .5 ? mix(.05, -1, c) : mix(2.5, -1, c); pit = t > .62 ? -.8 * ease((t - .62) / .13) : 0; y += t > .62 ? .07 * ease((t - .62) / .13) : 0; }
    else if (t < t2) { const q = t - t1, h = 9.81 / 2 * q * (air - q); y += .07 + h; foot = h; const k = q / air; pit = mix(-.8, -.25, k); a = mix(2.5, 1.2, ease(k)); foot += .05 * sin(PI * k); }
    else { const q = (t - t2) / (2.2 - t2), c = q < .22 ? ease(q / .22) : 1 - ease((q - .22) / .6); y += .07 * (1 - ease(q / .1)) - crouch(c) * .85; lean += .42 * c; a = q < .22 ? 1.2 : mix(.05, 1.2, 1 - ease((q - .22) / .5)); pit = -.25 * (1 - ease(q / .1)); }
    const ft = x => ({ p: V(x, foot, 0), pitch: pit, yaw: x > 0 ? .12 : -.12 });
    return { hip: V(0, y, -lean * .22), yaw: 0, lean, twist: 0, roll: 0, L: ft(.13), R: ft(-.13), aL: arm(1, a, .2, e), aR: arm(-1, a, .2, e) };
  }],
  punch: ['주먹 지르기', 4.8, t0 => {
    const t = t0 % 2.4, j = hit(t, .6, .14, .05, .24), c = hit(t, 1.2, .16, .06, .3), yaw = -.5 - .12 * j + .85 * c, tw = -.05 - .1 * j + .2 * c, b = .008 * sin(t0 * TAU / .8), G = V(.07, .56 + b, .3).lerp(V(.02, .56, .75), j), H = V(-.07, .55 + b, .24).lerp(V(0, .56, .8), c), f = fight(); f.R.pitch = -.5 * c; f.R.yaw = -.8 + .5 * c;
    return { ...f, hip: V(0, STAND - .075 + b, .03 * j + .07 * c), yaw, lean: .1 + .06 * c, twist: tw, roll: 0, aL: reach(1, G, yaw + tw), aR: reach(-1, H, yaw + tw) };
  }],
  kick: ['발차기', 4.8, t0 => {
    const t = t0 % 2.4, [x, y, z, p] = path(t, [[0, -.13, 0, -.24, 0], [.5, -.13, 0, -.24, 0], [.74, -.09, .42, .12, -.2], [.9, -.05, .82, .92, 1.1], [.97, -.05, .82, .92, 1.1], [1.16, -.09, .42, .14, -.1], [1.5, -.13, 0, -.24, 0], [2.4, -.13, 0, -.24, 0]]), k = min(1, y / .8), yaw = -.45 + .45 * k, f = fight();
    f.R = { p: V(x, y, z), pitch: p, yaw: -.8 * (1 - k) }; f.L.yaw = .15 + .3 * k; const g = V(.09, .54, .3), h = V(-.08, .53, .24);
    return { ...f, hip: V(.05 * k, STAND - .07 + .045 * k, .02 + .13 * k), yaw, lean: .1 - .3 * k, twist: 0, roll: 0, aL: reach(1, g, yaw), aR: reach(-1, h, yaw) };
  }],
  slash: ['검 베기', 4.8, t0 => {
    const t = t0 % 2.4, [a, r, sd] = path(t, [[0, -28, .42, 0], [.4, -28, .42, 0], [.95, 118, .36, .02], [1.1, 118, .36, .02], [1.3, -48, .47, 0], [1.6, -48, .47, 0], [2.1, -28, .42, 0], [2.4, -28, .42, 0]]), [s] = path(t, [[0, 0], [1.05, 0], [1.3, 1], [1.6, 1], [2.1, 0], [2.4, 0]]), A = a * PI / 180, at = q => V(sd, .4 + q * sin(A), .04 + q * cos(A)), yaw = -.12;
    return { L: { p: V(.12, 0, -.2), pitch: -.35, yaw: .1 }, R: { p: V(-.1, 0, .18), pitch: 0, yaw: -.05 }, hip: V(0, STAND - .05 - .05 * s, .07 * s), yaw, lean: .05 + .13 * s, twist: 0, roll: 0, aL: reach(1, at(r - .13), yaw, .8), aR: reach(-1, at(r), yaw, .8) };
  }],
  spin: ['회전 베기', 4.8, t0 => {
    const t = t0 % 2.4, [tw, low, out] = path(t, [[0, 0, 0, 0], [.35, 0, 0, 0], [.7, .75, 1, .35], [1.0, .1, .6, 1], [1.35, -.35, .5, 1], [1.7, -.2, .3, .3], [2.1, 0, 0, 0], [2.4, 0, 0, 0]]), u = ease((t - .62) / .72), up = sin(PI * min(1, max(0, (t - .62) / .72)));
    const g = [V(-.35, -.55, .6).normalize(), V(.5, .5, .6).normalize()], h = [V(-1, .02 - .25 * (1 - out), .25).normalize(), V(-1, .05, .3).normalize()], w = arm(1, .3, .35, 1.2);
    return { L: { p: V(.11, 0, .12), pitch: -.45 * up, yaw: .1 }, R: { p: V(-.13, .1 * up, -.2 + .12 * up), pitch: -.3 * up, yaw: -.5 }, hip: V(.03 * up, STAND - .06 - .05 * low, 0), yaw: 0, lean: .08 + .06 * low, twist: tw, roll: 0, aL: w, aR: g.map((v, i) => v.lerp(h[i], out).normalize()), turn: -TAU * u, pivot: V(.11, 0, .15) };
  }],
  dodge: ['옆으로 피하기', 4.4, t0 => {
    const t = t0 % 2.2, one = (t, d) => { const q = min(1, max(0, (t - .25) / .42)), c = ease((t - .02) / .2) * (1 - ease((t - .26) / .12)), l = ease((t - .6) / .1) * (1 - ease((t - .75) / .3)); const x = ease(q * .8 + .1 * (q > 0) + .1 * q * q), a = i => { const p = min(1, max(0, (t - .22 - i) / .34)); return [d * .95 * ease(p), .13 * sin(PI * p)]; }; return { x: d * .95 * x, c, l, k: sin(PI * q) * d, lead: a(0), trail: a(.09) }; };
    const A = one(t, 1), B = one(t - 1.1, -1), x = A.x + B.x, dn = max(A.c, A.l, B.c, B.l), L = [A.lead[0] + B.trail[0], A.lead[1] + B.trail[1]], R = [A.trail[0] + B.lead[0], A.trail[1] + B.lead[1]], k = A.k + B.k, yaw = -.25, g = V(.08, .54, .3), h = V(-.08, .53, .26);
    return { L: { p: V(.17 + L[0], L[1], .1), pitch: -2.2 * L[1], yaw: .2 }, R: { p: V(-.17 + R[0], R[1], -.12), pitch: -2.2 * R[1], yaw: -.5 }, hip: V(x, STAND - .1 - .13 * dn + .05 * Math.abs(k), 0), yaw, lean: .14 + .14 * dn, twist: 0, roll: -.2 * k, aL: reach(1, g, yaw), aR: reach(-1, h, yaw) };
  }],
  roll: ['구르기', 5.2, t0 => {
    const c = Math.floor(t0 / 2.6), t = t0 - c * 2.6, u = min(1, max(0, (t - .72) / .75)), q = u + .06 * sin(TAU * u), z = 1.45 * (c + ease(u) * .6 + u * .4), [d, l] = path(t, [[0, 0, .05], [.25, 0, .05], [.72, 1, .95], [1.45, 1, .95], [2, 0, .05], [2.6, 0, .05]]);
    const up = sin(PI * u), y = mix(STAND - .02, .36, d), a = s => arm(s, mix(.1, 1.45 - .35 * up, d), .12, mix(.3, .4 + .9 * up, d));
    return { L: { p: V(.12, 0, z + .03), pitch: -.5 * d, yaw: .12 }, R: { p: V(-.12, 0, z - .03), pitch: -.5 * d, yaw: -.12 }, hip: V(0, y, z - .16 * d), yaw: 0, lean: l + .5 * up, twist: 0, roll: 0, headTip: .3 * up, aL: a(1), aR: a(-1), tip: TAU * q, down: true };
  }],
  fall: ['쓰러졌다 일어나기', 5.6, t => {
    // knocked back, lies still, sits up, gets to the feet
    const [tip, y, lean, a, e, b] = path(t, [[0, 0, STAND - .02, .05, .1, .3, .14], [.5, 0, STAND - .02, .05, .1, .3, .14], [.72, -.35, STAND - .12, -.12, 1.1, .5, .5], [1.12, -1.5, .84, .06, 1.2, .3, .9], [1.3, -1.5, .84, .02, .2, .25, 1], [2.5, -1.5, .84, .02, .2, .25, 1], [3.2, -1.5, .74, 1.25, .7, .3, .2], [3.9, -.1, .36, 1.0, 1.0, .4, .2], [4.7, 0, STAND - .02, .05, .1, .3, .14], [5.6, 0, STAND - .02, .05, .1, .3, .14]]), D = y;
    const back = ease((t - 2.5) / 1.4), z = D * sin(tip) * (1 - back) - .15 * back * (t < 4.7 ? 1 - ease((t - 3.9) / .8) : 0);
    const F = s => ({ p: V(s * .13, 0, z + .02 * s), pitch: 0, yaw: s * .15 });
    return { L: F(1), R: F(-1), hip: V(0, y, z), yaw: 0, lean, twist: 0, roll: 0, aL: arm(1, a, b, e), aR: arm(-1, a, b, e), tip, down: true };
  }],
  dance: ['춤', 6.4, t => {
    const B = t / .8, b = B * PI, side = sin(b), bounce = Math.abs(cos(b)), k = ease((B % 4 - 2) / .5) * (1 - ease((B % 4 - 3.5) / .5));
    const ft = s => { const u = max(0, -s * side) ** 1.5; return { p: V(s * .19, .02 * u, 0), pitch: -.5 * u, yaw: s * .3 }; };
    const pump = s => arm(s, .75 + .35 * sin(b * 2 + (s > 0 ? 0 : PI)), .3, 1.5 + .3 * cos(b * 2)), hi = s => [V(s * .8, .5 + .15 * side * s, .3).normalize(), V(s * .1 + .45 * side, 1, .2).normalize()];
    const A = s => pump(s).map((v, i) => v.lerp(hi(s)[i], k).normalize());
    return { hip: V(.1 * side, STAND - .06 - .045 * bounce, 0), yaw: .22 * side, lean: .06, twist: -.35 * side, roll: .11 * side, headRoll: -.12 * side, L: ft(1), R: ft(-1), aL: A(1), aR: A(-1) };
  }],
};

export function sampleTrack(key) {
  const [, secs, fn] = SAMPLES[key], fps = 30, n = Math.round(secs * fps), W = 720, H = 960, f = .5 * H / Math.tan(55 * PI / 360), CY = 1, CZ = 4.2;
  const o = { fps, w: W, h: H, from: 0, n, world: new Float32Array(n * 99), image: new Float32Array(n * 66), vis: new Float32Array(n * 33).fill(1), ok: new Uint8Array(n).fill(1), hands: { L: new Float32Array(n * 63), R: new Float32Array(n * 63) }, handOk: { L: new Uint8Array(n), R: new Uint8Array(n) } };
  const z0 = fn(0).hip.z, span = fn(secs).hip.z - z0;
  for (let i = 0; i < n; i++) {
    const P = fn(i / fps), pt = [], put = (k, v) => { pt[k] = v; }, body = v => rot(v, P.lean, P.yaw + P.twist, P.roll).add(P.hip), pelvis = v => rot(v, 0, P.yaw, P.roll * .6).add(P.hip);
    const hy = P.yaw * .3, head = v => rot(v, .04 + (P.headTip || 0) + (P.down ? P.lean * .8 : 0), hy, (P.headRoll || 0)).add(neck), neck = body(V(0, TORSO + .06, .01));
    put(0, head(V(0, .125, .115))); for (const [s, a] of [[1, 1], [-1, 4]]) { put(a, head(V(s * .015, .165, .1))); put(a + 1, head(V(s * .032, .167, .095))); put(a + 2, head(V(s * .05, .165, .085))); put(s > 0 ? 7 : 8, head(V(s * .075, .145, 0))); put(s > 0 ? 9 : 10, head(V(s * .025, .085, .1))); }
    for (const [s, S, A] of [[1, 'L', 'aL'], [-1, 'R', 'aR']]) {
      const d = s > 0 ? 0 : 1, turn = v => rot(v.clone(), P.lean * .3, P.yaw + P.twist, 0), [u, l] = P[A].map(turn), sh = body(V(s * SH, TORSO, 0)), el = sh.clone().addScaledVector(u, UA), wr = el.clone().addScaledVector(l, FA);
      // thumb side of the hand: forward when the arm hangs, toward the head when it is raised
      const th = V(0, 0, 1).addScaledVector(l, -l.z); if (th.lengthSq() < .1) th.set(0, 1, 0).addScaledVector(l, -l.y); th.normalize(); if (l.y > .5) th.lerp(V(-s, 0, 0).addScaledVector(l, s * l.x), ease((l.y - .5) * 2)).normalize();
      put(11 + d, sh); put(13 + d, el); put(15 + d, wr); put(19 + d, wr.clone().addScaledVector(l, .09).addScaledVector(th, .03)); put(17 + d, wr.clone().addScaledVector(l, .08).addScaledVector(th, -.035)); put(21 + d, wr.clone().addScaledVector(l, .04).addScaledVector(th, .04));
      const hp = pelvis(V(s * HIP, 0, 0)), F = P[S], yaw = (F.yaw || 0) + P.yaw * .2, fw = rot(V(0, 0, 1), -F.pitch, yaw, 0), flat = rot(V(0, 0, 1), 0, yaw, 0), up = V().crossVectors(fw, V(cos(yaw), 0, -sin(yaw)));
      // tip about the ball of the foot or the heel, whichever touches the floor
      const piv = F.pitch < 0 ? .12 : -.058, an = F.p.clone().addScaledVector(flat, piv).addScaledVector(fw, -piv).addScaledVector(up, ANK);
      const dv = an.clone().sub(hp), D = min(TH + SN - .002, dv.length()); dv.normalize(); const c = (TH * TH + D * D - SN * SN) / (2 * TH * D), q = Math.acos(min(1, max(-1, c))), kd = flat.clone().addScaledVector(dv, -flat.dot(dv)).normalize();
      put(23 + d, hp); put(25 + d, hp.clone().addScaledVector(dv, TH * cos(q)).addScaledVector(kd, TH * sin(q))); put(27 + d, an); put(29 + d, an.clone().addScaledVector(up, -ANK).addScaledVector(fw, -.058)); put(31 + d, an.clone().addScaledVector(up, -ANK).addScaledVector(fw, .182));
    }
    if (P.tip || P.turn || P.down) { // whole-body turns: tumble about the hips, spin about the standing foot, then rest on whatever touches the floor
      const pv = P.pivot || P.hip; for (const p of pt) { if (P.tip) p.sub(P.hip).applyAxisAngle(V(1, 0, 0), P.tip).add(P.hip); if (P.turn) { p.x -= pv.x; p.z -= pv.z; p.applyAxisAngle(V(0, 1, 0), P.turn); p.x += pv.x; p.z += pv.z; } }
      if (P.down) { let lo = 9; pt.forEach((p, k) => { lo = min(lo, p.y - (k < 11 ? .07 : k < 13 ? .09 : k < 15 ? .04 : k < 23 ? .02 : k < 25 ? .1 : k < 27 ? .05 : k < 29 ? .05 : 0)); }); for (const p of pt) p.y -= lo; }
    }
    const m = pt[23].clone().add(pt[24]).multiplyScalar(.5);
    for (let k = 0; k < 33; k++) { const p = pt[k], z = CZ + (span > 1 ? span : 0) - (p.z - z0); o.world.set([p.x - m.x, m.y - p.y, m.z - p.z], (i * 33 + k) * 3); o.image.set([.5 + f * p.x / z / W, .5 + f * (CY - p.y) / z / H], (i * 33 + k) * 2); }
  }
  return o;
}
