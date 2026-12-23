// Murder staging: collapsing victims, displayed corpses, blood spray, and the cloaked killer who walks in the dark.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { Shade } from './guests.js';
import { canvas, paintMat, rr, pick } from './paint.js';
const ss = T.MathUtils.smoothstep;
// A carving knife along +y, its handle centred on the origin, the edge toward +x: hollow-ground blade, bolster, oval grip with three rivets.
function knife(L, w) {
  const P = [], n = 18, y0 = .074, S = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = ss(t, .62, 1), e = .56 * w * (1 - .16 * t) * (1 - k * k) + .10 * w * k * (1 - t) * 3, b = -.44 * w + .30 * w * k * k, h = .0024 * (1 - .75 * t) + .0002; return [y0 + L * t, b, Math.max(b + .0004, e), h]; });
  const tri = (a, b, c) => P.push(...a, ...b, ...c), quad = (a, b, c, d) => { tri(a, b, c); tri(a, c, d); }; for (let i = 0; i < n; i++) { const [y, b, e, h] = S[i], [Y, B, E, H] = S[i + 1], m = b + (e - b) * .62, M = B + (E - B) * .62; for (const s of [1, -1]) { const q = (...v) => s > 0 ? quad(...v) : quad(...v.reverse()); q([b, y, h * s], [m, y, h * .8 * s], [M, Y, H * .8 * s], [B, Y, H * s]); q([m, y, h * .8 * s], [e, y, 0], [E, Y, 0], [M, Y, H * .8 * s]); } quad([b, y, -h], [b, y, h], [B, Y, H], [B, Y, -H]); }
  const blade = new T.BufferGeometry(); blade.setAttribute('position', new T.Float32BufferAttribute(P, 3)); blade.computeVertexNormals();
  const oval = (R, z) => new T.LatheGeometry(R.map(q => new T.Vector2(...q)), 18).scale(1, 1, z), metal = mergeGeometries([oval([[.001, .058], [.0135, .058], [.0145, .064], [.0125, .072], [.008, .080], [.001, .081]], .62), oval([[.001, -.078], [.0125, -.076], [.0165, -.070], [.0145, -.062], [.001, -.061]], .7), ...[-.036, 0, .036].map(y => new T.CylinderGeometry(.0032, .0032, .0212, 8).rotateX(1.5708).translate(0, y, 0))]);
  return [blade, metal, oval([[.001, -.064], [.0135, -.063], [.0145, -.045], [.0125, -.02], [.0135, .01], [.0140, .035], [.0128, .060], [.001, .060]], .70)];
}
export const STYLE = { stab: '칼 다섯 자루가 꽂혀 있다', fork: '처형인의 대검이 몸을 꿰뚫고 바닥에 박혀 있다', head: '목이 잘려 은쟁반에 올려져 있다', hang: '발목이 사슬에 묶여 거꾸로 매달려 있다', puppet: '손목과 목을 꿴 붉은 실에 매달려 아직도 왈츠를 춘다' };

export class Gore {
  constructor(S, G) {
    this.S = S; this.G = G; this.order = [];
    // A pool as it really spreads: one thick body with a thinner rim, fingers where the floor dips, and drops thrown past the edge.
    const bt = new T.CanvasTexture(canvas(512, 512, c => {
      const I = c.createImageData(512, 512), D = I.data, S0 = rr(1, 6), ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
      const drops = Array.from({ length: 70 }, () => { const a = rr(0, 6.283), d = rr(.60, .97); return [Math.cos(a) * d, Math.sin(a) * d, rr(.004, .05) * (1.25 - d), Math.cos(a), Math.sin(a), 1 + rr(0, 4) * (d - .5)]; });
      for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
        const u = x / 256 - 1, v = y / 256 - 1, a = Math.atan2(v, u), n = .5 * Math.sin(u * 9 + S0 + 2 * Math.sin(v * 5)) * Math.sin(v * 8 - S0) + .25 * Math.sin(u * 21 + 3 * v) * Math.sin(v * 19 + S0 * 2);
        let f = .56 + .11 * Math.sin(a * 2 + S0) + .09 * Math.sin(a * 3 - 1) + .06 * Math.sin(a * 5 + 2) + .035 * Math.sin(a * 9 + S0) + .05 * n - Math.hypot(u, v);
        if (f < 0) for (const [p, q, z, ca, sa, e] of drops) { const X = u - p, Y = v - q; if (Math.abs(X) < .12 && Math.abs(Y) < .12) f = Math.max(f, z - Math.hypot((X * ca + Y * sa) / e, Y * ca - X * sa)); }
        const th = ss(0, .16, f + .03 * n), k = (y * 512 + x) * 4; D[k] = 150 - 88 * th; D[k + 1] = 9 - 7 * th; D[k + 2] = 13 - 8 * th; D[k + 3] = 255 * ss(-.004, .010, f) * (.86 + .14 * th);
      }
      c.putImageData(I, 0, 0);
    })); bt.colorSpace = T.SRGBColorSpace; bt.anisotropy = 4;
    this.pm = new T.MeshStandardMaterial({ map: bt, color: '#8a7070', roughness: .06, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    this.pg = new T.PlaneGeometry(3.4, 3.4).rotateX(-Math.PI / 2);
    const steel = paintMat({ color: '#b4b8be', col2: '#5a0810', s: 3, streak: .4, fleck: .02, rough: .22, metal: 1 }), gold = paintMat({ color: '#8e7040', col2: '#2a1008', s: 1.6, streak: .5, fleck: .02, rough: .38, metal: .9 }), meat = paintMat({ color: '#5a0408', col2: '#a82a2a', s: 6, fleck: 0, rough: .15, relief: 2 });
    const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z);
    const forkG = mergeGeometries([box(.17, 1.75, .035, 0, .85, 0), box(.05, 1.6, .055, 0, .85, 0), box(.85, .09, .09, 0, 1.76, 0), box(.06, .5, .06, 0, 2.05, 0), box(.13, .13, .13, 0, 2.36, 0)]);
    const blood = '{float bl=smoothstep(.47,.55,b2.g+.55*(vO.y-.20)+.12*(b1.r-.5));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.15,.003,.008),bl);oM=mix(oM,0.,bl);oR=mix(oR,.14,bl);}', edge = e => paintMat({ color: '#c3cad4', col2: '#7c8490', s: 5, streak: .3, fleck: 0, rough: .2, metal: 1, relief: .05, side: T.DoubleSide, emissive: e, body: blood }), brass = paintMat({ color: '#a58448', col2: '#3a2410', s: 6, streak: .3, fleck: 0, rough: .3, metal: 1 }), wood = paintMat({ color: '#3a1f12', col2: '#120806', s: 9, streak: .8, fleck: 0, rough: .45 }), bright = edge('#04060a');
    const KG = knife(.30, .038), whole = (G, m) => { const k = new T.Group(); [m, brass, wood].forEach((q, i) => { const o = new T.Mesh(G[i], q); o.castShadow = true; k.add(o); }); return k; };
    this.chain = mergeGeometries(Array.from({ length: 92 }, (_, i) => new T.TorusGeometry(.07, .02, 5, 8).rotateY(i % 2 * 1.57).translate(0, i * .13, 0)));
    for (const g of G) {
      const f = g.fx = {}; const add = (o, p = S) => { p.add(o); o.visible = false; return o; };
      f.pool = add(new T.Mesh(this.pg, this.pm)); f.pool.receiveShadow = true; f.pool.rotation.y = rr(0, 6);
      f.knives = add(new T.Group(), g.o); for (let i = 0; i < 5; i++) { const k = new T.Group(); const w = whole(KG, bright); w.rotation.set(-Math.PI / 2, rr(0, 6), 0); w.position.z = rr(.05, .10); k.add(w); k.position.set(rr(-.13, .13), rr(.85, 1.35), .13); k.rotation.set(rr(-.5, .4), rr(-.5, .5), 0); f.knives.add(k); }
      f.fork = add(new T.Mesh(forkG, steel)); f.fork.castShadow = true;
      f.chain = add(new T.Mesh(this.chain, gold));
      f.strings = add(new T.Group()); for (let i = 0; i < 3; i++) f.strings.add(new T.Mesh(this.strG ??= new T.CylinderGeometry(.013, .013, 1, 5).translate(0, .5, 0), this.strM ??= new T.MeshBasicMaterial({ color: '#8a0510' })));
      f.plate = add(new T.Mesh(new T.LatheGeometry([[.001, .012], [.20, .012], [.215, .018], [.27, .034], [.30, .046], [.312, .052], [.318, .046], [.30, .036], [.21, .004], [.001, 0]].reverse().map(p => new T.Vector2(...p)), 40), bright)); f.plate.castShadow = true;
      f.stump = add(new T.Mesh(new T.SphereGeometry(.075, 12, 8).scale(1, .45, 1).translate(0, g.neckY - .015, .0), meat), g.o);
    }
    // One carving knife per guest for the execution, held point-down in a closed fist.
    for (const g of G) { g.blade = whole(KG, bright); g.blade.visible = false; g.put(g.blade, true, true); }
    // Spray
    const N = this.N = 900; this.p = new Float32Array(N * 3).fill(-50); this.v = new Float32Array(N * 3); this.k = 0; const bg = new T.InstancedBufferGeometry(), at = (a, n) => new T.InstancedBufferAttribute(a, n); bg.instanceCount = N;
    // Drops drawn out along the way they fly: a wet bead at the front, a thin tail behind.
    bg.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); bg.setIndex([0, 1, 2, 0, 2, 3]); bg.setAttribute('aP', this.pa = at(this.p, 3)); bg.setAttribute('aV', this.va = at(this.v, 3)); bg.setAttribute('aS', at(this.sz = Float32Array.from({ length: N }, () => .005 + .016 * Math.pow(Math.random(), 3)), 1)); bg.setAttribute('aK', this.ka = at(this.kd = new Float32Array(N), 1));
    this.pts = new T.Mesh(bg, new T.ShaderMaterial({ vertexShader: `attribute vec3 aP,aV;attribute float aS,aK;varying vec2 q;varying float vK,vL;void main(){q=position.xy;vK=aK;vec4 c=viewMatrix*vec4(aP,1.);vec2 d=(viewMatrix*vec4(aV,0.)).xy;float l=length(d);d=l<.01?vec2(0.,1.):d/l;float w=aS*(1.+.12*max(0.,-c.z-2.))*clamp(-c.z*.62,.12,1.),L=w*(1.+min(l,5.)*(aK>.5?.35:.6));vL=L/w;c.xy+=d*(position.y*L-L*.6)+vec2(d.y,-d.x)*position.x*w;gl_Position=aP.y<-1.?vec4(2.,2.,2.,1.):projectionMatrix*c;}`,
      fragmentShader: `varying vec2 q;varying float vK,vL;void main(){float y=q.y*vL,h=vL-1.,r=y>h?length(vec2(q.x,y-h)):abs(q.x)/max(.12,(y+vL)/(h+vL));if(r>1.)discard;float s=smoothstep(.30,.0,length(vec2(q.x+.3,(y-h)-.25)));gl_FragColor=vec4(vK>.5?mix(vec3(.55,.34,.12),vec3(2.4,1.6,.7),s):mix(vec3(.13,.002,.004),vec3(.05,.0008,.002),r*r)+vec3(.24,.10,.085)*s,1.);}` })); this.pts.frustumCulled = false; S.add(this.pts);
    // The killer: only the hat gives him away.
    const sh = this.shadow = new T.Group(); sh.visible = false; S.add(sh); const fg = this.fig = new Shade(); sh.add(fg.o);
    const glint = new T.MeshBasicMaterial({ color: new T.Color(1.5, .42, .12) }); for (const [x, z, r] of [[-.292, .790, .013], [.300, .812, .019]]) fg.face.add(new T.Mesh(new T.SphereGeometry(r, 8, 6).translate(x, .03, z), glint)); // candlelight in his eyes
    this.mine = whole(knife(.34, .042), paintMat({ color: '#2c3036', col2: '#14161a', s: 5, streak: .3, fleck: 0, rough: .5, metal: .35, relief: .05, side: T.DoubleSide, body: blood }));
    fg.put(whole(knife(.40, .046), edge('#141d2a')), true, true); this.kn = { position: { y: 1.2 } };
  }
  reset() { this.task = null; this.order = ['stab', 'fork', 'hang', 'head', 'puppet'].sort(() => Math.random() - .5); for (const g of this.G) { g.dead = false; g.dt = 0; g.seen = false; g.gore.value = 0; g.cut.value = 0; g.head.visible = true; for (const k in g.fx) g.fx[k].visible = false; if (g.prop) this.S.remove(g.prop); g.prop = null; g.o.visible = true; g.arms(false); } this.shadow.visible = false; this.fig.gore.value = .48; this.p.fill(-50); }
  cloak(killer, right = 1) { this.fig.wear(killer.hat); this.fig.o.scale.x = right ? 1 : -1; } // a left-handed man is the same man in a mirror
  burst(x, y, z, n = 150, up = 3, kind = 0) { for (let i = 0; i < n; i++) { const j = this.k = (this.k + 1) % this.N, a = rr(0, 6.283), s = rr(.2, 2.6); this.kd[j] = kind; this.p.set([x + rr(-.05, .05), y + rr(-.05, .05), z + rr(-.05, .05)], j * 3); this.v.set([Math.cos(a) * s, rr(.2, 1) * up, Math.sin(a) * s], j * 3); } this.ka.needsUpdate = true; }
  // `fell`: 1 brought to his knees by the crowd and only then thrown on his back, 2 the same in one breath.
  kill(g, style, fell = 0) {
    const p = g.o.position; let s = style || this.order.shift(); this.order.push(s); if (p.y < -.1 && s != 'hang' && s != 'puppet') s = 'stab';
    this.fig.gore.value = Math.min(.82, this.fig.gore.value + .045); g.dead = true; g.dt = 0; g.style = s; g.fell = fell; g.fold = 0; g.spot = { x: p.x, y: p.y < -.1 ? -.32 : p.y, z: p.z, r: g.o.rotation.y, side: pick([-1, 1]), water: p.y < -.1 }; g.sh.visible = false; this.burst(p.x, p.y + 1.4, p.z, 190, 3.6);
    if (s == 'head') { g.cut.value = 1; g.head.updateWorldMatrix(true, true); for (const q of [...g.mask.fine, g.mask.eyes]) if (q) q.visible = true; g.prop = g.head.clone(); g.head.matrixWorld.decompose(g.prop.position, g.prop.quaternion, g.prop.scale); g.from = g.prop.position.clone(); g.fq = g.prop.quaternion.clone(); g.head.visible = false; this.S.add(g.prop); g.fx.stump.visible = true; }
  }
  update(dt, look) {
    if (this.shadow.visible) { this.fig.up = T.MathUtils.clamp((this.kn.position.y - 1.0) / .9, 0, 1); this.fig.aim = this.task?.at; this.fig.crouch = this.task?.c || 0; this.fig.pose(this.task ? 'stab' : this.grab ? 'grab' : 'prowl', this.ft = (this.ft || 0) + dt, null, dt); const w = this.grab ? 5.2 : 2.1; this.fig.cloth.breath.value = .35 + .65 * Math.sin(this.ft * w); }
    for (const g of this.G) if (g.dead) {
      const f = g.fx, s = g.spot, o = g.o, t = g.dt += dt; g.gore.value = Math.min(1, t * .45); g.pose(g.style == 'puppet' && t > 1.6 ? 'puppet' : 'die', t, null, dt); if (g.mask) { g.mask.fx.grin.value += (-.5 - g.mask.fx.grin.value) * Math.min(1, dt * 2); g.mask.fx.open.value += ((t < 2.5 ? 1.5 : .8 + .2 * Math.sin(t * .7)) - g.mask.fx.open.value) * Math.min(1, dt * 8); g.mask.fx.sw.value += (1.0 * g.spot.side - g.mask.fx.sw.value) * Math.min(1, dt * .25); }
      const fall = ss(t, .25, 1.5), e = fall * fall, dx = -Math.sin(s.r), dz = -Math.cos(s.r); let px = s.x + dx * .9, pz = s.z + dz * .9, r = 1;
      if (g.style == 'hang') {
        const up = ss(t, 1.2, 4.2), h = 4.2 - (g.lord ? 0 : .3), sw = Math.sin(t * .9 + g.i) * .10 * up, flip = ss(t, .5, 2.4); o.position.set(s.x + sw, s.y * (1 - up) + (.25 + flip * 1.5) * (1 - up) * flip + h * up, s.z + Math.cos(t * .7) * .06 * up); o.rotation.set(0, s.r + .35 * Math.sin(t * .33), Math.PI * flip + sw, 'YXZ');
        f.chain.visible = flip > .5; f.chain.position.copy(o.position); f.chain.rotation.z = -sw * .4; px = s.x; pz = s.z; r = .9; if (t > 2 && Math.random() < dt * 14) this.burst(o.position.x + rr(-.1, .1), Math.max(.3, o.position.y - 1.7), o.position.z + rr(-.1, .1), 1, 0);
      } else if (g.style == 'puppet') {
        const up = ss(t, 1.3, 3.6), q = t * 1.3 + g.i; o.position.set(s.x + .35 * Math.sin(q) * up, s.y - .45 * fall * (1 - up) + (.04 + .05 * Math.sin(q * 2)) * up, s.z + .35 * Math.cos(q * .8) * up); o.rotation.set(.12 * Math.sin(q), s.r + t * .5 * up, .14 * Math.sin(q - .5) * up, 'YXZ'); px = s.x; pz = s.z; r = 1.05;
        f.strings.visible = up > .1; o.updateMatrixWorld(true); f.strings.children.forEach((c, i) => { g.hands[i].getWorldPosition(c.position); this.tv ??= new T.Vector3(); this.tv.set(s.x + (i == 0 ? -1 : i == 1 ? 1 : 0) * 1.1, 13.4, s.z).sub(c.position); c.scale.y = this.tv.length() * up; c.quaternion.setFromUnitVectors(this.uv ??= new T.Vector3(0, 1, 0), this.tv.normalize()); }); if (Math.random() < dt * 9) this.burst(o.position.x + rr(-.3, .3), o.position.y + rr(.2, 1.2), o.position.z + rr(-.3, .3), 1, 0);
      } else {
if (g.fell) {
          const q = g.fell > 1, kn = q ? ss(t, 0, .35) : ss(t, 0, .55), k = q ? ss(t, .25, 1.0) : ss(t, 1.55, 2.35), top = k * k, sway = (kn - k) * (.05 * Math.sin(t * 5.3) + .10 * (g.jolt || 0)), th = -1.52 * top - sway, h = .46 * kn, off = q ? .45 : 0, y = s.r + .10 * s.side * top, bump = k >= 1 ? .03 * Math.exp(-(t - (q ? 1 : 2.35)) * 9) : 0; g.fold = kn * (1 - ss(top, .35, 1));
          const fz = -Math.sin(th) * h; o.position.set(s.x + dx * off * top + Math.sin(y) * fz, s.y + .02 * kn + .13 * top + bump - Math.cos(th) * h, s.z + dz * off * top + Math.cos(y) * fz); o.rotation.set(th, y, .06 * s.side * top, 'YXZ'); px = s.x + dx * (off + .65); pz = s.z + dz * (off + .65);
        } else { o.position.set(s.x, s.y + .15 * e + (s.water ? .03 * Math.sin(t * 1.4) : 0), s.z); o.rotation.set(-1.52 * e, s.r + .3 * e * s.side, .12 * s.side * e, 'YXZ'); }
        if (g.style == 'stab') f.knives.visible = true;
        if (g.style == 'fork') { const k = ss(t, 1.3, 1.75), q = s.r + .3 * s.side; f.fork.visible = t > 1.25; f.fork.position.set(s.x - Math.sin(q) * 1.12, s.y + 5 * (1 - k) + .02, s.z - Math.cos(q) * 1.12); f.fork.rotation.set(.13 * s.side, q, .16 + .05 * Math.exp(-(t - 1.75) * 2) * Math.sin(t * 38) * (k >= 1 ? 1 : 0)); if (k >= 1 && !g.hit) { g.hit = 1; this.burst(f.fork.position.x, s.y + .4, f.fork.position.z, 120, 3); } }
        if (g.style == 'head') { const k = ss(t, .1, 2.0), q = s.r + .3 * s.side + .35, X = s.x - Math.sin(q) * 2.25, Z = s.z - Math.cos(q) * 2.25, y = s.y + .3; g.prop.position.set(T.MathUtils.lerp(g.from.x, X, k), T.MathUtils.lerp(g.from.y, y, k) + Math.sin(k * Math.PI) * .7, T.MathUtils.lerp(g.from.z, Z, k)); g.prop.rotation.set((1 - k) * 9 - .6, look ? Math.atan2(look.x - X, look.z - Z) + (1 - k) * 4 : 0, .1 * s.side, 'YXZ'); f.plate.visible = t > .6; f.plate.position.set(X, s.y + .056 + g.i * .0012, Z); px = s.x - Math.sin(q) * 1.6; pz = s.z - Math.cos(q) * 1.6; r = 1.25; }
      }
      f.pool.visible = t > .9; const gr = 1 - Math.exp(-Math.max(0, t - .9) * .28); f.pool.scale.setScalar((.18 + .95 * gr) * r); f.pool.position.set(px, (s.water ? -.08 : Math.max(0, s.y)) + .034 + g.i * .0012, pz);
    } else g.hit = 0;
    const p = this.p, v = this.v; for (let i = 0; i < this.N; i++) { const j = i * 3; if (p[j + 1] < -1) continue; v[j + 1] -= 9.4 * dt; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; if (p[j + 1] < .02 && (p[j + 1] < -.32 || this.dry(p[j], p[j + 2]))) p[j + 1] = -50; } this.pa.needsUpdate = this.va.needsUpdate = true;
  }
}
