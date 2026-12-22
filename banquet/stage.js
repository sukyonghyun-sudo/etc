// Set pieces: the opening shots, the chandelier that comes down, the fire of the last act, and what is behind the door.
import * as T from 'three';
import { U, rr, canvas } from './paint.js';
import { HX, HZ, tables } from './hall.js';
import { INTRO, RECALL } from './story.js';

const ss = T.MathUtils.smootherstep, near = (a, b, k) => a + (b - a) * Math.min(1, k), v = new T.Vector3(), w = new T.Vector3(), m4 = new T.Matrix4(), up = new T.Vector3(0, 1, 0);

// Flames as upright sheets of moving noise, seeded along the walls, the nailed door and the feast.
export class Fire {
  constructor(S) {
    const P = []; for (const s of [-1, 1]) for (let z = -19; z < 20; z += 1.55) P.push([s * (HX - .55 + rr(-.2, .1)), 0, z + rr(-.5, .5), rr(1.1, 2.3)]); for (let x = -3.4; x < 3.5; x += .85) P.push([x, 0, HZ - .7 + rr(-.1, .1), rr(1.6, 3)]); for (const [a, b] of tables.filter(t => t[3] > 2)) for (let i = 0; i < 4; i++) P.push([a + rr(-.5, .5), .95, b + rr(-2, 2), rr(.7, 1.3)]); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) P.push([s * rr(5, 8.6), 5.6 + rr(0, 1.2) * 0, -HZ + .5, rr(1.4, 2.4)]);
    const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1).translate(0, .5, 0); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); g.setAttribute('aF', new T.InstancedBufferAttribute(new Float32Array(P.flat()), 4)); g.setAttribute('aS', new T.InstancedBufferAttribute(new Float32Array(P.map(() => Math.random())), 1)); g.instanceCount = P.length; this.P = P;
    this.u = { ...U, grow: { value: 0 } }; const o = this.o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
      vertexShader: 'attribute vec4 aF;attribute float aS;uniform float grow;varying vec2 v;varying float s,k;void main(){v=uv;s=aS;k=smoothstep(aS*.75,aS*.75+.25,grow);vec3 c=aF.xyz,r=normalize(cross(vec3(0.,1.,0.),cameraPosition-c));vec3 p=c+r*position.x*aF.w*(.9+.3*k)+vec3(0.,1.,0.)*(position.y*aF.w*1.9*(.25+.75*k)-.06);gl_Position=projectionMatrix*viewMatrix*vec4(p,k<.01?0.:1.);}',
      fragmentShader: 'varying vec2 v;varying float s,k;uniform float uT;uniform sampler2D uBr;void main(){float n=texture2D(uBr,vec2(v.x*.42+s*7.,v.y*.30-uT*.42+s*3.)).g,n2=texture2D(uBr,vec2(v.x*.9-s*5.,v.y*.55-uT*.85)).g;float x=(v.x-.5+.16*(n2-.5)*v.y)*2.;float f=1.05-v.y*1.15-abs(x)*(.75+.5*v.y)+(n-.5)*1.25*(.35+v.y)+(n2-.5)*.7;f*=smoothstep(1.,.75,abs(x))*smoothstep(1.,.8,v.y);float a=smoothstep(.05,.55,f)*smoothstep(0.,.06,v.y);vec3 c=mix(vec3(.55,.045,.004),vec3(1.05,.30,.035),smoothstep(.15,.6,f));c=mix(c,vec3(1.7,.85,.22),smoothstep(.6,1.05,f));gl_FragColor=vec4(c*a*k*.72,1.);}' })); o.frustumCulled = false; o.visible = false; o.renderOrder = 3; S.add(o);
  }
  set(k) { this.u.grow.value = k; this.o.visible = k > .002; }
}

// The chandelier near the door: the chain gives, it falls as iron does, rings, settles crooked.
export class Lustre {
  constructor(H) { this.H = H; this.L = H.lustres[1]; this.reset(); }
  reset() { this.t = -1; const o = this.L.o; o.visible = true; o.position.y = 6.9; o.rotation.set(0, 0, 0); this.L.rope.position.y = 0; this.L.rope.visible = true; this.vy = 0; this.down = false; const i = tables.indexOf(this.box); if (i >= 0) tables.splice(i, 1); this.H.fs.forEach((f, i) => { if (i >= this.L.f0 && i < this.L.f1) f.out = false; }); }
  drop(C) { if (this.t < 0) { this.t = 0; C.music.hit('creak'); } }
  update(dt, C) {
    if (this.t < 0) return; const t = this.t += dt, o = this.L.o, st = C.st(), { me } = C, fl = this.H.fs.slice(this.L.f0, this.L.f1);
    if (t < 1.5) { o.rotation.z = .05 * Math.sin(t * 17) * t; o.rotation.x = .04 * Math.sin(t * 13) * t; st.shake = Math.max(st.shake || 0, .05 * t); }
    else if (!this.down) { this.vy -= 9.8 * dt; o.position.y += this.vy * dt; o.rotation.z += dt * .28; this.L.rope.visible = false; if (o.position.y < .55) { o.position.y = .55; this.down = true; this.t0 = t; fl.forEach(f => f.out = true); C.music.hit('crash'); C.music.hit('thunder'); st.flash = .8; const d = Math.hypot(me.x, me.z - this.L.z); st.shake = Math.max(st.shake || 0, 1.6 / (1 + d * .16)); for (let i = 0; i < 6; i++) C.sparks(rr(-1.6, 1.6), .5, this.L.z + rr(-1.6, 1.6), 26); tables.push(this.box = [0, this.L.z, 1.75, 1.75]); if (d < 2.3) { st.wounds = (st.wounds || 0) + 1; st.gore = .8; C.music.hit('gore'); me.x += (me.x < 0 ? -1 : 1) * 1.6; C.say('쇳덩이가 어깨를 스치고 떨어졌다.', 4000); } else C.say('샹들리에를 묶은 사슬이 잘려 있었다. 누군가 톱으로 썰어 둔 것이다.', 5500); } }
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
    const N = this.N = 500, p = this.p = new Float32Array(N * 3), b = new T.BufferGeometry(); for (let i = 0; i < N; i++) p.set([rr(-1.8, 1.8), rr(0, 5), HZ - rr(0, 9)], i * 3); b.setAttribute('position', new T.BufferAttribute(p, 3)); this.s = new T.Points(b, new T.PointsMaterial({ color: new T.Color(2, 2.1, 2.4), size: .05, map: new T.CanvasTexture(canvas(32, 32, c => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 15); g.addColorStop(0, '#fff'); g.addColorStop(.35, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); })), transparent: true, opacity: .8, depthWrite: false })); this.s.visible = false; this.s.frustumCulled = false; S.add(this.s);
  }
  set(k, dt = 0) { this.m.visible = this.s.visible = k > .001; const o = Math.min(1, Math.max(.004, k)), b = 1.15 + 1.6 * Math.max(0, k - 1); this.m.scale.x = o; this.tx.repeat.x = o; this.tx.offset.x = .5 - o / 2; this.m.material.color.setRGB(b, b, b * 1.06); this.l.intensity = 230 * k; if (k > 0) { for (let i = 0; i < this.N; i++) { this.p[i * 3 + 2] -= dt * (1.1 + (i % 5) * .3); this.p[i * 3 + 1] -= dt * (.35 + (i % 3) * .15); this.p[i * 3] += Math.sin(i + this.p[i * 3 + 2]) * dt * .3; if (this.p[i * 3 + 1] < 0 || this.p[i * 3 + 2] < HZ - 10) { this.p[i * 3 + 2] = HZ - .5; this.p[i * 3 + 1] = rr(.5, 5); this.p[i * 3] = rr(-1.8, 1.8); } } this.s.geometry.attributes.position.needsUpdate = true; } }
}

const look = (cam, px, py, pz, x, y, z, roll = 0) => { cam.position.set(px, py, pz); m4.lookAt(v.set(px, py, pz), w.set(x, y, z), up); cam.quaternion.setFromRotationMatrix(m4); if (roll) cam.rotateZ(roll); };
const AX = -3.0; // where she stands, clear of what will fall later
const CUT = [0, 5.2, 11, 17], KILL = 25.4, OPEN = 28.2; export const INTRO_END = 31.5;
// Four shots, then the reason you are here dies in front of you.
export class Intro {
  constructor(C) { this.C = C; const st = C.st(), g = this.g = st.first; this.t = 0; this.n = -1; this.fl = 0; g.f0 ??= g.f; g.f = () => [AX, 0, 13.4, 0]; g.o.position.set(AX, 0, 13.4); g.o.rotation.set(0, 0, 0); g.ft = null; }
  // Returns true when the player may open their eyes.
  update(dt) {
    const { C, g } = this, { cam, P, X, music } = C, st = C.st(), t = this.t += dt, u = P.u, n = t < CUT[1] ? 0 : t < CUT[2] ? 1 : t < CUT[3] ? 2 : 3, k = t - CUT[n], L = (CUT[n + 1] ?? KILL) - CUT[n], q = ss(k / L, 0, 1);
    const L0 = C.pts[0]; if (n != this.n) { this.n = n; C.say(INTRO[n], 0); L0.position.set(...[[0, 6.6, 13.8], [0, 6.6, 13.8], [-2.6, 2.5, 16.2], [AX + 1.5, 2.7, 15.3]][n]); L0.i0 = [60, 60, 34, 17][n]; } u.fade.value = n < 3 ? Math.max(1 - k * 1.4, ss(k, L - .5, L)) : t > 27.4 ? 1 : Math.max(0, 1 - k * 1.4); u.dof.value = this.back ? Math.max(0, 1 - Math.max(0, t - OPEN - .8) / 1.6) : 1;
    if (n == 0) { look(cam, -3.4 + 1.2 * q, 3.6 + 1.5 * q, -10.6 - 1.6 * q, 0, 6.5, -17.4, -.05); u.foc.value = 8.4 - 1.8 * q; }
    if (n == 1) { const a = C.G()[4].o.position, b = C.G()[5].o.position, x = (a.x + b.x) / 2, z = (a.z + b.z) / 2, l = Math.hypot(x, z - 2) || 1, dx = -x / l, dz = (2 - z) / l; look(cam, x + dx * 2.5 + dz * (1.1 - 2.0 * q), Math.max(1.35, C.ground(x, z) + 1.35), z + dz * 2.5 - dx * (1.1 - 2.0 * q), x, 1.45, z, .03); u.foc.value = 2.5; }
    if (n == 2) { look(cam, -2.2 + 2.0 * q, 1.0 + .7 * q, 15.4 + 1.5 * q, .1, 2.4 - .3 * q, HZ, .04 * (1 - q)); u.foc.value = 4.6 - 1.2 * q; if (k > 2.2 && !this.kn) { this.kn = 1; music.hit('knock'); st.shake = .15; } }
    if (n == 3) {
      const e = ss(t, 17, 22.5); look(cam, AX + .35 - .3 * e, 1.62, 16.6 - 1.15 * e, AX, 1.60, 13.4); u.foc.value = 3.1 - 1.15 * e; st.speak = t < 21.6 ? g : null;
      if (t > 21.8 && !this.stop) { this.stop = 1; music.on = false; music.hit('stop'); music.hit('knock'); st.black = 1; C.say('', 1); X.shadow.visible = true; X.shadow.position.set(AX + .1, 0, 11.4); X.shadow.rotation.set(0, 0, 0); X.fig.ft = null; X.kn.position.y = 1.2; }
      if (this.stop) { const s = ss(t, 23.0, 24.6); X.shadow.position.z = 11.4 + 1.25 * s; X.kn.position.y = 1.2 + .75 * ss(t, 24.3, 24.9) - 1.0 * ss(t, KILL - .12, KILL); const F = [22.9, 24.2, KILL, 26.4]; if (this.fl < 4 && t > F[this.fl]) { this.fl++; st.flash = 1.1; music.hit('thunder'); if (this.fl == 2) music.hit('shriek'); } }
      if (t > KILL && !this.kill) { this.kill = 1; this.done(); st.gore = .9; st.shake = 1.1; }
    }
    if (t > 27.6 && !this.back) this.wake(); if (t > OPEN) { u.fade.value = 0; u.lid.value = 1 - ss(t, OPEN, OPEN + 1.1) * .7 + .55 * ss(t, OPEN + 1.1, OPEN + 1.4) * (1 - ss(t, OPEN + 1.4, OPEN + 1.8)) - .3 * ss(t, OPEN + 1.6, OPEN + 2.4); if (u.lid.value < .02) u.lid.value = 0; }
    return t > INTRO_END;
  }
  done() { const { C, g } = this; if (g.dead) return; g.f = g.f0; C.die(g, 'head'); }
  wake() { const { C } = this, st = C.st(); this.back = 1; C.say('', 1); C.X.shadow.visible = false; st.black = 0; st.gore = 0; st.speak = null; C.P.u.dof.value = 0; C.music.on = true; C.pts[0].position.set(0, 6.6, 13.8); C.pts[0].i0 = 60; C.music.hit('match'); this.eye = 1; }
  skip() { if (this.t < 27.5) { const { C } = this; this.stop = this.kill = 1; this.fl = 4; this.done(); C.X.update(1.2); for (let i = 0; i < 30; i++) C.X.update(.2); C.X.p.fill(-50); C.st().flash = 0; C.P.u.fade.value = 1; this.t = OPEN - .05; if (!this.back) this.wake(); } }
}

// What the papers bring back: the door from the inside, at a child's height, and the waltz going on behind the wall.
const RC = [0, 5.4, 10.6, 15.8, 20.4];
export class Recall {
  constructor(C) { this.C = C; const st = C.st(); this.t = 0; this.n = -1; this.k = 0; this.f0 = st.fire; this.hand = 0; this.me = false; this.B = C.G().filter(g => g.beast).map(g => ({ g, p: g.o.position.clone(), r: g.o.rotation.y })); C.music.rate = .72; C.music.hit('knock'); }
  update(dt) {
    const { C } = this, { cam, P, music, me } = C, st = C.st(), t = this.t += dt, u = P.u, n = t < RC[1] ? 0 : t < RC[2] ? 1 : t < RC[3] ? 2 : 3, k = t - RC[n], L = RC[n + 1] - RC[n], q = ss(k / L, 0, 1);
    if (n != this.n) { this.n = n; C.say(RECALL[n], 0); if (n == 3) { this.home(); music.hit('stop'); C.big('나였다', 3400); } } u.fade.value = n < 3 ? Math.max(1 - k * 1.7, ss(k, L - .45, L)) : Math.max(0, 1 - k * 1.7); u.dof.value = n < 3 ? .8 : Math.max(0, 1 - ss(k, 2.8, 4.4));
    if (n < 2) { st.fire = n ? .55 : .9; this.B.forEach(({ g }, i) => { g.o.visible = n == 1; g.o.position.set(i ? 1.75 : -1.75, 0, 18.7); g.o.rotation.set(0, Math.PI, 0); }); }
    if (n == 0) { const T = [.7, 1.16, 1.62, 3.0, 3.46, 3.92][this.k]; if (t > T) { this.k++; this.hand = 1; st.mash = 1; st.shake = .34; music.thud(music.ac.currentTime, 1.2, 320); } this.hand *= Math.exp(-dt * .8); st.mash = (st.mash || 0) * Math.exp(-dt * 8); look(cam, .10 * Math.sin(t * 2.1), .96 + .02 * Math.sin(t * 5), 18.3 + .5 * q, .05, 2.2 - .5 * q, 21, .05 * Math.sin(t * 1.3)); u.foc.value = 2; }
    if (n == 1) { this.hand = 0; look(cam, .5 - .8 * q, .92, 14.9 + .9 * q, 0, 1.55, 19, -.03); u.foc.value = 3.8 - .8 * q; }
    if (n == 2) { st.fire = 0; const a = C.G().filter(g => g.mate && !g.dead && !g.mate.dead)[0], p = a ? a.o.position : { x: 0, z: 4 }, l = Math.hypot(p.x, p.z - 2) || 1; look(cam, p.x - p.x / l * 2.7, .95, p.z - (p.z - 2) / l * 2.7, p.x, 1.35 + .1 * q, p.z, .03); u.foc.value = 2.7; }
    if (n == 3) { me.pitch = near(me.pitch, -.16, dt * 3); u.foc.value = .55 + 3 * ss(k, 2.2, 4.2); }
    if (t > RC[4]) { u.fade.value = u.dof.value = 0; return true; } return false;
  }
  home() { if (this.me) return; const { C } = this; this.me = true; this.hand = 0; C.st().fire = this.f0; C.st().mash = 0; C.music.rate = 1; this.B.forEach(({ g, p, r }) => { g.o.visible = true; g.o.position.copy(p); g.o.rotation.set(0, r, 0); g.ft = null; }); }
  skip() { this.home(); this.n = 3; this.t = RC[4]; this.C.say(RECALL[3], 5000); }
}
