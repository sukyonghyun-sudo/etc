// Set pieces: the opening shots, the chandelier that comes down, the fire of the last act, and what is behind the door.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { U, rr, canvas, paintMat } from './paint.js';
import { HX, HZ, tables } from './hall.js';
import { RECALL } from './story.js';
import { look, readT } from './film.js';

const ss = T.MathUtils.smootherstep, near = (a, b, k) => a + (b - a) * Math.min(1, k), v = new T.Vector3(), w = new T.Vector3(), m4 = new T.Matrix4(), up = new T.Vector3(0, 1, 0);

// Flames as upright sheets of moving noise, seeded along the walls, the nailed door and the feast.
export class Fire {
  constructor(S) {
    const P = []; for (const s of [-1, 1]) for (let z = -19; z < 20; z += 1.55) P.push([s * (HX - .55 + rr(-.2, .1)), 0, z + rr(-.5, .5), rr(1.1, 2.3)]); for (let x = -3.4; x < 3.5; x += .85) P.push([x, 0, HZ - .7 + rr(-.1, .1), rr(1.6, 3)]); for (const [a, b] of tables.filter(t => t[3] > 2)) for (let i = 0; i < 4; i++) P.push([a + rr(-.5, .5), .95, b + rr(-2, 2), rr(.7, 1.3)]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.push([s * (6.9 + i * .75), 0, -HZ + .5 + rr(-.1, .1), rr(1.7, 2.9)]);
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aF', new T.InstancedBufferAttribute(new Float32Array(P.flat()), 4)); g.setAttribute('aS', new T.InstancedBufferAttribute(new Float32Array(P.map(() => Math.random())), 1)); g.instanceCount = P.length; this.P = P;
    this.u = { ...U, grow: { value: 0 } }; const o = this.o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'attribute vec4 aF;attribute float aS;uniform float grow;varying vec2 v;varying float s,k;void main(){v=uv;s=aS;k=smoothstep(aS*.75,aS*.75+.25,grow);vec3 c=aF.xyz,r=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));vec3 p=c+r*position.x*aF.w*(.9+.3*k)+vec3(0.,1.,0.)*(position.y*aF.w*1.9*(.25+.75*k)-.06);gl_Position=projectionMatrix*viewMatrix*vec4(p,k<.01?0.:1.);}',
      fragmentShader: 'varying vec2 v;varying float s,k;uniform float uT;uniform sampler2D uBr;void main(){float n=texture2D(uBr,vec2(v.x*.42+s*7.,v.y*.30-uT*.42+s*3.)).g,n2=texture2D(uBr,vec2(v.x*.9-s*5.,v.y*.55-uT*.85)).g;float x=(v.x-.5+.16*(n2-.5)*v.y)*2.;float f=1.05-v.y*1.15-abs(x)*(.75+.5*v.y)+(n-.5)*1.25*(.35+v.y)+(n2-.5)*.7;f*=smoothstep(1.,.75,abs(x))*smoothstep(1.,.8,v.y);float a=smoothstep(.05,.55,f)*smoothstep(0.,.09,v.y-.10*abs(x)-.08*(n2-.3));vec3 c=mix(vec3(.55,.045,.004),vec3(1.05,.30,.035),smoothstep(.15,.6,f));c=mix(c,vec3(1.7,.85,.22),smoothstep(.6,1.05,f));gl_FragColor=vec4(c*a*k*.72,1.);}' })); o.frustumCulled = false; o.visible = false; o.renderOrder = 3; S.add(o);
  }
  set(k) { this.u.grow.value = k; this.o.visible = k > .002; }
}

// The chandelier near the door: the chain gives, it falls as iron does, rings, settles crooked.
export class Lustre {
  constructor(H) { this.H = H; this.L = H.lustres[1]; this.reset(); }
  reset() { this.t = -1; const o = this.L.o; o.visible = true; o.position.y = 6.9; o.rotation.set(0, 0, 0); this.L.rope.position.y = 0; this.L.rope.visible = true; this.vy = 0; this.down = false; const i = tables.indexOf(this.box); if (i >= 0) tables.splice(i, 1); this.H.fs.forEach((f, i) => { if (i >= this.L.f0 && i < this.L.f1) f.out = false; }); }
  // As it lies when a kept night is taken up again.
  fell(C) { this.t = this.t0 = 0; this.down = true; this.L.rope.visible = false; this.H.fs.slice(this.L.f0, this.L.f1).forEach(f => f.out = true); tables.push(this.box = [0, this.L.z, 1.75, 1.75]); this.update(3, C); }
  drop(C) { if (this.t < 0) { this.t = 0; C.music.hit('creak'); } }
  update(dt, C) {
    if (this.t < 0) return; const t = this.t += dt, o = this.L.o, st = C.st(), { me } = C, fl = this.H.fs.slice(this.L.f0, this.L.f1);
    if (t < 1.5) { o.rotation.z = .05 * Math.sin(t * 17) * t; o.rotation.x = .04 * Math.sin(t * 13) * t; st.shake = Math.max(st.shake || 0, .05 * t); }
    else if (!this.down) { this.vy -= 9.8 * dt; o.position.y += this.vy * dt; o.rotation.z += dt * .28; this.L.rope.visible = false; if (o.position.y < .55) { o.position.y = .55; this.down = true; this.t0 = t; fl.forEach(f => f.out = true); C.music.hit('crash'); C.music.hit('thunder'); st.flash = .8; const d = Math.hypot(me.x, me.z - this.L.z); st.shake = Math.max(st.shake || 0, 1.6 / (1 + d * .16)); for (let i = 0; i < 6; i++) C.sparks(rr(-1.6, 1.6), .5, this.L.z + rr(-1.6, 1.6), 26); tables.push(this.box = [0, this.L.z, 1.75, 1.75]); if (d < 2.3 && !st.safe) { st.wounds = (st.wounds || 0) + 1; st.gore = .8; C.music.hit('gore'); me.x += (me.x < 0 ? -1 : 1) * 1.6; C.say('쇳덩이가 어깨를 스치고 떨어졌다.', 4000); } else C.say('샹들리에를 묶은 사슬이 잘려 있었다. 누군가 톱으로 썰어 둔 것이다.', 5500); } }
    else { const u = t - this.t0, e = Math.exp(-u * 3.4); o.position.y = .34 + .30 * Math.abs(Math.cos(u * 9)) * e; o.rotation.z = .34 * (1 - e) + .1 * Math.sin(u * 17) * e; o.rotation.x = -.10 * (1 - e) + .08 * Math.sin(u * 13) * e; }
    if (!this.down) fl.forEach((f, i) => { f.position.y = (f.y0 ??= f.position.y) + o.position.y - 6.9; });
  }
}

// What lies outside: first light over a snowfield, the bell tower, forty-seven small crosses, and those who walked out.
const outside = () => { const t = new T.CanvasTexture(canvas(768, 1100, c => {
  const g = c.createLinearGradient(0, 0, 0, 760); for (const [k, v] of [[0, '#3d5478'], [.45, '#8a9dbb'], [.78, '#e6c3b0'], [1, '#ffe9d2']]) g.addColorStop(k, v); c.fillStyle = g; c.fillRect(0, 0, 768, 760); const r = c.createRadialGradient(430, 735, 0, 430, 735, 330); r.addColorStop(0, 'rgba(255,246,225,1)'); r.addColorStop(.12, 'rgba(255,232,196,.85)'); r.addColorStop(1, 'rgba(255,214,176,0)'); c.fillStyle = r; c.fillRect(0, 300, 768, 460);
  c.fillStyle = '#8b97ae'; c.beginPath(); c.moveTo(0, 735); for (let x = 0; x <= 768; x += 12) c.lineTo(x, 716 - 12 * Math.sin(x * .011) - 5 * Math.sin(x * .043) - rr(0, 5)); c.lineTo(768, 770); c.lineTo(0, 770); c.fill();
  const s = c.createLinearGradient(0, 745, 0, 1100); s.addColorStop(0, '#f2dfd2'); s.addColorStop(.25, '#c3cbdc'); s.addColorStop(1, '#8794b2'); c.fillStyle = s; c.fillRect(0, 745, 768, 355);
  c.fillStyle = '#28303f'; c.fillRect(164, 330, 84, 425); c.beginPath(); c.moveTo(150, 334); c.lineTo(206, 140); c.lineTo(262, 334); c.fill(); c.fillRect(203, 104, 6, 44); c.fillRect(194, 116, 24, 5); c.fillStyle = '#e9c9b2'; for (const x of [180, 214]) { c.beginPath(); c.arc(x + 9, 382, 9, Math.PI, 0); c.fillRect(x, 382, 18, 44); c.fill(); } c.fillStyle = '#28303f'; c.beginPath(); c.arc(206, 400, 11, 0, 7); c.fill();
  c.strokeStyle = '#2b3240'; const tree = (x, y, a, l, w) => { if (l < 7) return; const X = x + Math.sin(a) * l, Y = y - Math.cos(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(X, Y); c.stroke(); for (const d of [-1, 1]) tree(X, Y, a + d * rr(.22, .6), l * rr(.62, .8), w * .66); }; tree(650, 780, -.06, 92, 11); tree(52, 760, .08, 60, 7);
  let n = 0; for (let q = 0; n < 47; q++) for (let i = 0; i < 8 && n < 47; i++, n++) { const k = 1 + q * .42, y = 772 + q * q * 5.2 + q * 12, x = 384 + (i - 3.5 + (q % 2) * .5) * 74 * k + rr(-5, 5), h = 17 * k; c.fillStyle = 'rgba(92,106,140,.4)'; c.fillRect(x - h * .7, y, h * .8, 2 * k); c.fillStyle = '#303848'; c.save(); c.translate(x, y); c.rotate(rr(-.09, .09)); c.fillRect(-1.6 * k, -h, 3.2 * k, h); c.fillRect(-h * .30, -h * .76, h * .6, 3 * k); c.restore(); }
  for (const [x, y, h, w] of [[356, 822, 92, 1], [418, 806, 78, 0], [470, 798, 70, 1], [318, 792, 66, 0]]) { c.fillStyle = '#1d2431'; c.beginPath(); c.arc(x, y - h * .93, h * .065, 0, 7); c.fill(); c.beginPath(); c.moveTo(x - h * .10, y - h * .84); c.lineTo(x + h * .10, y - h * .84); c.lineTo(x + h * (w ? .10 : .22), y); c.lineTo(x - h * (w ? .09 : .22), y); c.fill(); c.fillStyle = 'rgba(70,84,118,.35)'; c.beginPath(); c.ellipse(x - h * .3, y + 3, h * .42, 4, .06, 0, 7); c.fill(); }
})); t.colorSpace = T.SRGBColorSpace; return t; };
// Cold daylight and snow, kept behind the nailed door until someone earns it.
export class Dawn {
  constructor(S) {
    const g = new T.PlaneGeometry(3.7, 5.3).rotateY(Math.PI).translate(0, 2.68, HZ - .42); this.m = new T.Mesh(g, new T.MeshBasicMaterial({ map: this.tx = outside(), fog: false })); this.m.visible = false; S.add(this.m); this.l = new T.SpotLight('#dfe9ff', 0, 60, .62, .8, .9); this.l.position.set(0, 4.2, HZ - .8); this.l.target.position.set(0, 0, -4); S.add(this.l, this.l.target);
    const N = this.N = 500, p = this.p = new Float32Array(N * 3), b = new T.BufferGeometry(); for (let i = 0; i < N; i++) p.set([rr(-1.8, 1.8), rr(0, 5), HZ - rr(0, 9)], i * 3); b.setAttribute('position', new T.BufferAttribute(p, 3)); this.s = new T.Points(b, new T.PointsMaterial({ color: new T.Color(2, 2.1, 2.4), size: .066, map: new T.CanvasTexture(canvas(32, 32, c => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(.3, 'rgba(255,255,255,.5)'); g.addColorStop(.62, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); })), transparent: true, opacity: .8, depthWrite: false })); this.s.visible = false; this.s.frustumCulled = false; S.add(this.s);
  }
  moon(z, i) { const l = this.l; l.intensity = i; l.position.set(2.2, 5.2, HZ + 4); l.target.position.set(0, 1.4, z); }
  set(k, dt = 0) { this.l.position.set(0, 4.4, HZ + 1.6); this.l.target.position.set(0, 0, -4); this.m.visible = this.s.visible = k > .001; const o = Math.min(1, Math.max(.004, k)), b = 1.15 + 1.6 * Math.max(0, k - 1); this.m.scale.x = o; this.tx.repeat.x = o; this.tx.offset.x = .5 - o / 2; this.m.material.color.setRGB(b, b, b * 1.06); this.l.intensity = 95 * k; if (k > 0) { for (let i = 0; i < this.N; i++) { this.p[i * 3 + 2] -= dt * (1.1 + (i % 5) * .3); this.p[i * 3 + 1] -= dt * (.35 + (i % 3) * .15); this.p[i * 3] += Math.sin(i + this.p[i * 3 + 2]) * dt * .3; if (this.p[i * 3 + 1] < 0 || this.p[i * 3 + 2] < HZ - 10) { this.p[i * 3 + 2] = HZ - .5; this.p[i * 3 + 1] = rr(.5, 5); this.p[i * 3] = rr(-1.8, 1.8); } } this.s.geometry.attributes.position.needsUpdate = true; } }
}

// The same door from the other side: two leaves that close on the burning hall, a board across them, and what comes after.
export class Shut {
  constructor(S) {
    this.o = new T.Group(); this.o.position.z = this.z = HZ - 3.1; this.o.visible = false; S.add(this.o); const box = (w, h, d, x, y, z) => new T.BoxGeometry(w, h, d).translate(x, y, z), wood = paintMat({ pbr: 'wood', ps: .5, pn: 1.2, pg: 1.5, color: '#6a5346', s: .8, streak: .7, fleck: .03, rough: .8 }), iron = paintMat({ color: '#2a2a30', col2: '#0c0c10', s: 2, streak: .4, fleck: .1, rough: .45, metal: .7 });
    this.L = [-1, 1].map(q => { const g = new T.Group(), P = [], I = []; g.position.x = q * 1.98; for (let i = 0; i < 6; i++) P.push(box(.302, 5.6, .09, -q * (.17 + i * .328), 2.8, .012 * (i % 2))); for (const y of [.8, 2.7, 4.5]) { I.push(box(1.8, .13, .04, -q * .98, y, .07)); for (let i = 0; i < 6; i++) I.push(new T.SphereGeometry(.034, 8, 6).translate(-q * (.2 + i * .31), y, .1)); } I.push(new T.TorusGeometry(.12, .02, 7, 22).translate(-q * 1.72, 1.35, .1)); g.add(new T.Mesh(mergeGeometries(P), wood), new T.Mesh(mergeGeometries(I), iron)); this.o.add(g); return g; });
    this.B = new T.Mesh(box(2.7, .26, .06, 0, 0, 0), paintMat({ pbr: 'wood', ps: .5, pn: 1.2, pg: 1.5, color: '#b79a78', s: .8, streak: .7, fleck: .03, rough: .8 })); this.N = [-1, 0, 1].map(q => { const n = new T.Mesh(new T.CylinderGeometry(.034, .034, .1, 10).rotateX(Math.PI / 2), iron); n.position.set(q * 1.02, .02 * q, .06); this.B.add(n); return n; }); this.o.add(this.B);
    this.o.add(new T.Mesh(mergeGeometries([box(4, 9, .5, -4, 4.5, 0), box(4, 9, .5, 4, 4.5, 0), box(4, 4, .5, 0, 7.6, 0)]), paintMat({ pbr: 'wall', ps: .3, color: '#77726c', s: 1, streak: .5, fleck: .04, rough: .9 })));
  }
  // k: how far closed. b: nails driven home (0 to 3). j: how hard they are beating on the other side.
  set(k, b, j) { this.o.visible = true; this.L.forEach((g, i) => { const q = i ? 1 : -1; g.rotation.y = q * (1 - k) * 1.62 + q * j * .028; }); this.B.visible = b > 0; this.B.position.set(0, 1.62, .15 + .02 * j + .5 * Math.max(0, 1 - b * 5)); this.B.rotation.z = .07; this.N.forEach((n, i) => { const p = Math.min(1, Math.max(0, b - i)); n.visible = p > 0; n.position.z = .13 - .085 * p; }); }
}

// What the papers bring back: the door from the inside, at a child's height, and the waltz going on behind the wall.
const RC = [0]; for (const [i, l] of RECALL.entries()) RC.push(RC[i] + Math.max(4.8, readT(l) + .9));
export class Recall {
  constructor(C) { this.C = C; const st = C.st(); this.t = 0; this.n = -1; this.k = 0; this.f0 = st.fire; this.hand = 0; this.me = false; this.B = C.G().filter(g => g.beast).map(g => ({ g, p: g.o.position.clone(), r: g.o.rotation.y })); C.music.rate = .72; C.music.hit('knock'); }
  update(dt) {
    const { C } = this, { cam, P, music, me } = C, st = C.st(), t = this.t += dt, u = P.u, E = RECALL.length - 1, n = Math.min(E, RC.findLastIndex(a => t >= a)), k = t - RC[n], L = RC[n + 1] - RC[n], q = ss(k / L, 0, 1);
    if (n != this.n) { this.n = n; C.say(RECALL[n], 0); if (n == 3) this.out(true); if (n == E) { this.home(); music.hit('stop'); C.big('나였다', 3400); } } u.fade.value = n < E ? Math.max(n == 4 ? 0 : 1 - k * 1.7, n == 3 ? 0 : ss(k, L - .45, L)) : Math.max(0, 1 - k * 1.7); u.dof.value = n < E ? .8 : Math.max(0, 1 - ss(k, 2.8, 4.4));
    if (n < 2) { st.fire = n ? .55 : .9; this.B.forEach(({ g }, i) => { g.o.visible = n == 1; g.o.position.set(i ? 1.75 : -1.75, 0, 18.7); g.o.rotation.set(0, Math.PI, 0); }); }
    if (n == 0) { const T = [.7, 1.16, 1.62, 3.0, 3.46, 3.92][this.k]; if (t > T) { this.k++; this.hand = 1; st.mash = 1; st.shake = .34; music.thud(music.ac.currentTime, 1.2, 320); } this.hand *= Math.exp(-dt * .8); st.mash = (st.mash || 0) * Math.exp(-dt * 8); look(cam, .10 * Math.sin(t * 2.1), .96 + .02 * Math.sin(t * 5), 18.3 + .5 * q, .05, 2.2 - .5 * q, 21, .05 * Math.sin(t * 1.3)); u.foc.value = 2; }
    if (n == 1) { this.hand = 0; look(cam, .5 - .8 * q, .92, 14.9 + .9 * q, 0, 1.55, 19, -.03); u.foc.value = 3.8 - .8 * q; }
    if (n == 2) { st.fire = 0; const a = C.G().filter(g => g.mate && !g.dead && !g.mate.dead)[0], p = a ? a.o.position : { x: 0, z: 4 }, l = Math.hypot(p.x, p.z - 2) || 1; look(cam, p.x - p.x / l * 2.7, .95, p.z - (p.z - 2) / l * 2.7, p.x, 1.35 + .1 * q, p.z, .03); u.foc.value = 2.7; }
    // Outside, in the snow, going away from it: they knock so that nobody hears him run.
    if (n == 3 || n == 4) {
      const D = C.SET.shut, e = t - RC[3], z = D.z + 1.05 + 1.2 * ss(e, 0, RC[5] - RC[3]); st.fire = 1; u.burn.value = .32; C.SET.dawn.moon(D.z, 44); if ((this.kn = (this.kn ?? .9) - dt) < 0) { this.kn = (this.b = (this.b || 0) + 1) % 3 ? .5 : 1.25; st.pj = 1; music.hit('door'); music.thud(music.ac.currentTime, Math.max(.35, 1.1 - e * .06), 320); }
      st.pj = (st.pj || 0) * Math.exp(-dt * 8); D.set(1, 3, st.pj); look(cam, .16 * Math.sin(e * 2.6), 1.02 + .05 * Math.abs(Math.sin(e * 2.6)), z, 0, 1.5, D.z, .03 * Math.sin(e * 2.6)); u.foc.value = z - D.z;
    }
    if (n == E) { me.pitch = near(me.pitch, -.16, dt * 3); u.foc.value = .55 + 3 * ss(k, 2.2, 4.2); }
    if (t > RC[E + 1]) { u.fade.value = u.dof.value = 0; return true; } return false;
  }
  next() { if (this.t - RC[this.n] > .8) this.t = Math.max(this.t, RC[this.n + 1] - .4); }
  out(on) { if (!!this.o == on) return; this.o = on; const { C } = this; for (const g of C.G()) g.o.visible = !on; this.hand = 0; if (!on) { C.SET.shut.o.visible = false; C.SET.dawn.set(0); C.P.u.burn.value = 0; C.st().pj = 0; } }
  home() { if (this.me) return; const { C } = this; this.out(false); this.me = true; this.hand = 0; C.st().fire = this.f0; C.st().mash = 0; C.music.rate = 1; this.B.forEach(({ g, p, r }) => { g.o.visible = true; g.o.position.copy(p); g.o.rotation.set(0, r, 0); g.ft = null; }); }
  skip() { this.home(); this.n = RECALL.length - 1; this.t = RC[this.n + 1]; this.C.say(RECALL[this.n], 5000); }
}
