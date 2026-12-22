// Original death masks: sculpted by formula, painted on canvas.
import * as T from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { canvas, tex, stroke, scrub, splat, paintMat, rr, pick, R } from './paint.js';
const G = (x, s) => Math.exp(-(x * x) / (s * s)), ss = T.MathUtils.smoothstep;

// The five faces of the ball. porcelain: a cracked doll. plague: a stitched leather beak. reaper: a gilded skull. flayed: no skin at all.
export const TYPES = {
  porcelain: { geo: { nose: .5, chin: .5, brow: .5, cheek: .35, gaunt: .55, sock: 1.1 }, skin: ['#cfc8bd', '#e6dfd3', '#aaa39c', '#8b8580'], iris: '#d8e4ea' },
  plague: { geo: { nose: 0, chin: .3, brow: 1.3, cheek: .2, gaunt: .6, sock: .5, beak: 1 }, skin: ['#17141b', '#26212b', '#0d0b10', '#3a3038'], iris: '#ff3a1c' },
  reaper: { geo: { nose: -.3, chin: .7, brow: 1.4, cheek: 1.1, gaunt: 1.5, sock: 1.9 }, skin: ['#b98a2e', '#dcae48', '#7d5718', '#573a10'], iris: '#ffe9a0' },
  flayed: { geo: { nose: .15, chin: .9, brow: .9, cheek: .9, gaunt: 1.1, sock: 1.3 }, skin: ['#5c0a10', '#8a141a', '#3a0409', '#a8323a'], iris: '#c8d0d0' },
  widow: { geo: { nose: .45, chin: .4, brow: .4, cheek: .5, gaunt: .9, sock: 1.5 }, skin: ['#a9aab0', '#c9c8ca', '#7c7d88', '#5a5a66'], iris: '#b01018' },
  bone: { geo: { nose: -.3, chin: .5, brow: 1.1, cheek: 1, gaunt: 1.4, sock: 1.8 }, skin: ['#a89a80', '#cdbf9f', '#7a6c54', '#5a4c3a'], iris: '#ff5030' },
};

export function headGeo(k = {}) {
  const { nose = 1, chin = 1, brow = 1, cheek = 1, jaw = 1, gaunt = 0, sock = 1, beak = 0 } = k, g = new T.SphereGeometry(1, 56, 46, -Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv, v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const { x, y, z } = v, f = Math.max(0, z), ax = Math.abs(x);
    uv.setXY(i, z > -.1 ? x * .5 + .5 : (x > 0 ? .995 : .005), y * .5 + .5);
    let X = x * .75 * (1 + .08 * G(y + .25, .35) * jaw - .16 * Math.max(0, -y - .4)) * (1 - .13 * gaunt * G(y + .42, .22)), Y = y, Z = z * .86;
    const nb = ss(y, -.27, -.12) * (1 - ss(y, -.12, .4)), bk = ss(y, -.44, -.02) * (1 - ss(y, -.02, .26));
    Z += f * nose * .62 * G(x, .085 + .09 * nb) * nb; Y -= f * nose * .2 * G(x, .12) * nb;
    Z += f * beak * 1.75 * G(x, .07 + .15 * bk) * bk; Y -= f * beak * .75 * G(x, .16) * bk;
    Z += f * .06 * nose * G(ax - .13, .07) * G(y + .16, .07);
    Z += f * brow * .13 * G(y - .37 - .12 * ax, .09) * G(ax - .28, .26);
    Z -= f * .19 * sock * G(ax - .3, .15) * G(y - .16, .13);
    Z += f * cheek * .17 * G(ax - .44, .13) * G(y + .06, .12);
    Z -= f * gaunt * .2 * G(ax - .38, .13) * G(y + .36, .17);
    const m = y + .44 - .25 * x * x;
    Z += f * .08 * (G(m - .1, .045) + G(m + .1, .05)) * G(x, .36); Z -= f * .06 * G(m, .05) * G(x, .36);
    Z += f * chin * .3 * G(x, .2) * G(y + .8, .16); Y -= chin * .1 * G(x, .24) * f * G(y + .8, .2);
    p.setXYZ(i, X, Y, Z);
  }
  g.computeVertexNormals(); return g;
}
export function faceCanvas(o = {}) {
  const type = o.type || 'porcelain', D = TYPES[type], skin = o.skin || D.skin, iris = o.iris || D.iris, S = 512, bone = type == 'reaper' || type == 'bone', INK = '#060407';
  return canvas(S, S, g => {
    const X = x => (x * .5 + .5) * S, Y = y => (.5 - y * .5) * S, u = S / 2, my = x => -.44 + .25 * x * x;
    const line = (pts, c, w, a = 1) => { g.globalAlpha = a; g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); for (const [x, y] of pts) g.lineTo(X(x), Y(y)); g.stroke(); g.globalAlpha = 1; };
    const crack = (x, y, a, n, w) => { const L = [[x, y]]; for (let i = 0; i < n; i++) { a += rr(-.7, .7); L.push([x += Math.cos(a) * rr(.03, .09), y += Math.sin(a) * rr(.03, .09)]); if (w > 1.2 && R() < .3) crack(x, y, a + pick([-1, 1]), n >> 1, w * .6); } line(L, INK, w, .9); };
    scrub(g, 0, 0, S, S, skin, 420, 46, 11, 1.5, .5);
    if (type == 'flayed') for (const s of [-1, 1]) { // muscle: rings around the eye, fans down the cheek
      for (let i = 0; i < 90; i++) { const a = R() * 6.3, q = rr(.17, .34); stroke(g, X(s * .3 + Math.cos(a) * q), Y(.16 + Math.sin(a) * q * .85), -a + 1.57, 34, 7, pick(['#b3323a', '#7a0d14', '#d9807a', '#e6c0a8', '#4a0409']), .85); }
      for (let i = 0; i < 80; i++) { const t = R(); stroke(g, X(s * (.62 - t * .32)), Y(.02 - rr(0, .15) - t * .42), 1.57 + s * .55, 58, 6, pick(['#a3222a', '#6a0a10', '#d06a66', '#ead0b4', '#3e0307']), .85); }
      for (let i = 0; i < 30; i++) stroke(g, X(s * rr(.02, .5)), Y(rr(.45, .95)), 1.57 + rr(-.1, .1), 60, 7, pick(['#8a141a', '#c0504e', '#4a0409', '#e0bfa0']), .8);
    }
    for (const s of [-1, 1]) {
      const R1 = bone ? .23 : type == 'plague' ? .15 : type == 'flayed' ? .16 : .21;
      for (let i = 0; i < 40; i++) { const t = R(); stroke(g, X(s * (.36 + .1 * t)), Y(-.16 - .4 * t), 1.57 + s * .35, 40, 12, pick([skin[3], '#1a1014', '#2a1a20']), .5); } for (let i = 0; i < 18; i++) stroke(g, X(s * .56), Y(rr(.1, .6)), 1.57, 44, 14, pick([skin[3], '#1a1014']), .5); for (let i = 0; i < 12; i++) stroke(g, X(s * .13), Y(rr(-.2, .2)), 1.5, 30, 8, pick([skin[3], '#1a1014']), .55);
      if (type != 'flayed') for (let i = 0; i < 60; i++) { const a = R() * 7, q = rr(.6, 1.35); stroke(g, X(s * .3 + Math.cos(a) * R1 * q), Y(.16 + Math.sin(a) * R1 * .8 * q), a + 1.57, 20, 8, pick([INK, '#140d14', '#241820', skin[3]]), .7); }
      g.fillStyle = INK; g.beginPath(); g.ellipse(X(s * .3), Y(.16), R1 * u, R1 * .82 * u, s * -.2, 0, 7); g.fill();
      if (type == 'plague') { g.lineWidth = 13; g.strokeStyle = '#8a7048'; g.beginPath(); g.arc(X(s * .3), Y(.16), .155 * u, 0, 7); g.stroke(); g.lineWidth = 3; g.strokeStyle = '#d9c08a'; g.stroke(); }
      if (type == 'flayed' || type == 'widow') { g.fillStyle = type == 'widow' ? '#8d8a84' : '#a89a80'; g.beginPath(); g.ellipse(X(s * .3), Y(.16), .085 * u, .068 * u, 0, 0, 7); g.fill(); g.strokeStyle = '#a01018'; g.lineWidth = 1.2; for (let i = 0; i < 16; i++) { const a = R() * 7; g.beginPath(); g.moveTo(X(s * .3) + Math.cos(a) * .085 * u, Y(.16) + Math.sin(a) * .068 * u); g.lineTo(X(s * .3) + Math.cos(a + .3) * .05 * u, Y(.16) + Math.sin(a + .3) * .05 * u); g.stroke(); } }
      const gr = g.createRadialGradient(X(s * .3), Y(.16), 1, X(s * .3), Y(.16), (type == 'plague' ? .12 : .035) * u); gr.addColorStop(0, '#fff'); gr.addColorStop(.25, iris); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(X(s * .3), Y(.16), .13 * u, 0, 7); g.fill();
      if (type == 'flayed' || type == 'widow') { g.fillStyle = INK; g.beginPath(); g.arc(X(s * .3), Y(.16), .022 * u, 0, 7); g.fill(); }
      if (type == 'porcelain' || type == 'widow') for (let i = 0; i < 5; i++) { let x = s * .3 + rr(-.1, .1), y = .05; const L = [[x, y]], n = rr(4, 13); for (let j = 0; j < n; j++) L.push([x += rr(-.012, .012), y -= .07]); line(L, type == 'widow' ? '#5a0008' : INK, rr(2, 7), .9); }
      if (bone) for (let i = 0; i < 26; i++) stroke(g, X(s * rr(.3, .5)), Y(rr(-.5, -.2)), 1.5, 34, 9, pick([INK, '#1a120c', skin[3]]), .6);
    }
    if (bone) { g.fillStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Y(.02)); g.lineTo(X(s * .1), Y(-.22)); g.lineTo(X(s * .02), Y(-.19)); g.fill(); } }
    if (type == 'plague') { for (const L of [[[0, .95], [0, .3]], [[-.6, .55], [-.2, .42], [.2, .42], [.6, .55]], [[-.5, -.1], [-.3, -.6]], [[.5, -.1], [.3, -.6]]]) { line(L, '#000', 5); for (let i = 0; i < L.length - 1; i++) for (let t = .05; t < 1; t += .12) { const x = L[i][0] + (L[i + 1][0] - L[i][0]) * t, y = L[i][1] + (L[i + 1][1] - L[i][1]) * t; line([[x - .035, y - .02], [x + .035, y + .02]], '#b9a886', 3); } } }
    // The mouth: bared teeth for the dead, thread for the living.
    const curve = (d, w = .37) => { const L = []; for (let x = -w; x <= w + .001; x += .03) L.push([x, my(x) + d]); return L; };
    if (bone || type == 'flayed') {
      line(curve(0), INK, .25 * u); line(curve(0, .34), type == 'flayed' ? '#a8987a' : skin[1], .17 * u);
      for (let x = -.36; x < .37; x += .06) line([[x, my(x) + .1], [x + .004, my(x) - .1]], INK, 3.4); line(curve(0), INK, 5);
    } else { line(curve(0, .3), type == 'porcelain' ? '#6a0a14' : INK, .085 * u, .9); line(curve(0, .33), INK, 5); for (let x = -.27; x < .3; x += .09) line([[x - .012, my(x) + .075], [x + .012, my(x) - .075]], type == 'plague' ? '#b9a886' : '#100a0c', 3.2); }
    if (type == 'porcelain') { g.fillStyle = INK; g.beginPath(); const cx = pick([-.3, .25]); for (const [a, b] of [[0, .78], [.14, .7], [.1, .52], [-.04, .46], [-.15, .6]]) g.lineTo(X(cx + a), Y(b)); g.fill(); for (let i = 0; i < 6; i++) crack(cx, .6, i * 1.05, 8, 2.4); }
    if (type != 'flayed' && type != 'plague') for (let i = 0; i < 7; i++) crack(rr(-.5, .5), rr(-.7, .8), R() * 6, 6, rr(.8, 1.8));
    for (const x of [0, S]) for (let i = 0; i < 40; i++) stroke(g, x + rr(-24, 14), R() * S, 1.57, 40, 12, pick([INK, skin[3]]), .85);
    splat(g, S, S, 40, ['#5a0008', '#1a0a0c', '#c8bca4']);
  });
}
export function mask(o = {}) {
  // open: the jaw unhinges along the mouth. sw: the features spiral around the nose.
  const fx = { open: { value: 0 }, sw: { value: 0 } }, D = TYPES[o.type || 'porcelain'], k = { ...D.geo }; for (const q in k) k[q] *= rr(.8, 1.2);
  const m = new T.Mesh(o.geo || headGeo(k), paintMat({ map: tex(faceCanvas(o)), s: o.s ?? 2.4, streak: .3, fleck: .2, ink: .7, uni: { uOpen: fx.open, uSw: fx.sw }, vhead: 'uniform float uOpen,uSw;', head: 'uniform float uOpen;',
    vert: `{float fz=smoothstep(-.1,.35,position.z),mx=position.x/.75,ml=position.y+.44-.25*mx*mx;float lo=smoothstep(.015,-.05,ml)*fz;
      transformed.y-=lo*uOpen*(.72-.3*mx*mx);transformed.z-=lo*uOpen*.10;transformed.x*=1.-.2*lo*uOpen;transformed.y+=.12*uOpen*fz*smoothstep(.0,.3,position.y);
      float an=uSw*exp(-dot(position.xy,position.xy)*2.6)*fz;float ca=cos(an),sa=sin(an);transformed.xy=mat2(ca,sa,-sa,ca)*transformed.xy;}`,
    body: `{float mx=vO.x/.75,ml=vO.y+.44-.25*mx*mx;float gap=smoothstep(.02,.004,ml)*smoothstep(-.056,-.044,ml)*smoothstep(.02,.12,uOpen)*smoothstep(-.05,.15,vO.z)*smoothstep(.62,.5,abs(mx));
      float tooth=smoothstep(.25,.4,abs(fract(vO.x*15.)-.5))*(smoothstep(.0,.012,ml)+smoothstep(-.038,-.046,ml));diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.05,.0,.004),vec3(.6,.52,.36),clamp(tooth,0.,1.)),gap);}` }));
  m.fx = fx; m.castShadow = true; return m;
}
// A human skull with its hollows baked into vertex colours, cheap enough to stack by the hundred.
export function skullGeo(n = 40, h = 30) {
  let g = new T.SphereGeometry(1, n, h, -Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3), v = new T.Vector3();
  for (let i = 0; i < p.count; i++) {
    const { x, y, z } = v.fromBufferAttribute(p, i), ax = Math.abs(x), f = ss(z, 0, .5); let X = x * .76, Y = y * (y > 0 ? .86 : .98), Z = z * .95;
    if (y < -.1) { X *= 1 - .36 * ss(-y, .1, .75); if (z < 0) Z *= 1 - .6 * ss(-y, .15, .7); }
    const sock = f * G(ax - .34, .17) * G(y - .0, .17), nose = f * G(x, .1) * G(y + .3, .12), tb = f * ss(.5 - ax, 0, .1) * ss(.17 - Math.abs(y + .62), 0, .05);
    Z += -.26 * sock - .24 * nose + f * (.11 * G(ax - .5, .13) * G(y + .24, .1) + .1 * G(y - .25, .08) * G(ax - .3, .26) + .12 * G(y + .62, .2) * G(x, .34));
    let k = 1 - .97 * Math.min(1, sock * 1.7 + nose * 1.6); k *= 1 - .5 * f * G(ax - .45, .1) * G(y + .48, .12); if (tb > .4) k *= (Math.cos(x * 44) > -.35 ? 1 : .2) * (Math.abs(y + .62) < .03 ? .1 : 1); k *= .75 + .25 * ss(y, -1, .4);
    c.set([k, k * .94, k * .84], i * 3); p.setXYZ(i, X, Y, Z);
  }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.computeVertexNormals();
  // Hollows and teeth as real pieces, so the face reads from across the hall.
  const lo = n < 20, L = [g], put = (q, k) => { q.setAttribute('color', new T.BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(k), 3)); L.push(q); };
  for (const s of [-1, 1]) { put(new T.SphereGeometry(1, lo ? 7 : 12, lo ? 4 : 8).scale(.215, .2, .13).rotateZ(s * -.25).rotateY(s * .3).translate(s * .31, 0, .74), .012); put(new T.SphereGeometry(1, lo ? 4 : 6, lo ? 3 : 5).scale(.055, .13, .07).rotateZ(s * .35).translate(s * .06, -.32, .85), .012); }
  put(new T.SphereGeometry(1, lo ? 7 : 10, lo ? 4 : 6).scale(.31, .13, .16).translate(0, -.63, .7), .03); const nt = lo ? 5 : 7; for (let i = 0; i < nt; i++) { const a = (i - (nt - 1) / 2) * (lo ? .36 : .28); for (const u of lo ? [0] : [-1, 1]) put(lo ? new T.PlaneGeometry(.085, .17) : new T.BoxGeometry(.062, .1, .05).translate(Math.sin(a) * .33, -.63 + u * .058, (lo ? .6 : .56) + Math.cos(a) * .31), .85); }
  return mergeGeometries(L);
}
