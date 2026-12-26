// What a person looks like: skin, brows, eyes, and clothes drawn on the body itself (person.js puffs the surface out under them).
// Everything is drawn from aRest, the place of a point on the average body, so it stays put when the body changes or moves.
import * as THREE from 'three';

const glsl = `
varying vec3 vRest; varying vec4 vCloth;
uniform vec3 uTop, uLeg, uBoot, uHat, uSkin, uBrow; uniform float uWorn, uClay;
float h31(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float n3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1,0,0)), f.x), mix(h31(i + vec3(0,1,0)), h31(i + vec3(1,1,0)), f.x), f.y), mix(mix(h31(i + vec3(0,0,1)), h31(i + vec3(1,0,1)), f.x), mix(h31(i + vec3(0,1,1)), h31(i + vec3(1,1,1)), f.x), f.y), f.z); }
float edge(float d) { float w = max(fwidth(d), 1e-5); return smoothstep(-w, w, d); }
vec2 around(vec3 p) { // along and around the trunk, or the sleeve
  vec3 a = vec3(abs(p.x), p.y, p.z) - vec3(.175, 1.365, -.01), d = normalize(vec3(.357, -.347, .045)); float t = dot(a, d); vec3 r = a - d * t;
  return abs(p.x) > .185 && t > .02 ? vec2(atan(r.z, dot(r, normalize(vec3(.697, .717, 0.)))) * .046, t) : vec2(atan(p.x, p.z + .01) * .135, p.y); }
float knit(vec2 p, float s) { vec2 c = p / vec2(s, s * .82); float col = fract(c.x) - .5, y = fract(c.y + abs(col) * 1.25) - .5, a = (abs(col) - .25) * 4.;
  return (1. - y * y * 3.2) * (1. - a * a * .8) * (1. - smoothstep(.16, .42, max(fwidth(p.x), fwidth(p.y)) / s)); }
float rib(float x, float s) { return (.5 + .5 * cos(x / s * 6.2832)) * (1. - smoothstep(.2, .6, fwidth(x) / s)); }
uniform vec3 uHair; float kHair, kTop, kLeg, kBoot, kHat, bare, hgt;
void wearing() {
  kBoot = edge(vCloth.z) * uWorn; kTop = edge(vCloth.x) * uWorn * (1. - kBoot); kLeg = edge(vCloth.y + .02) * uWorn; kHat = edge(vCloth.w) * uWorn; bare = (1. - kLeg) * (1. - max(kTop, max(kBoot, kHat)));
}
vec3 bumped(vec3 n, float h, vec3 pos, float facing) { vec3 sx = dFdx(pos), sy = dFdy(pos), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * facing; vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); return normalize(abs(det) * n - g); }
`;

const paint = `
wearing(); vec3 R = vRest; vec2 A = around(R); hgt = 0.;
{ // skin
  float m = n3(R * 90.) * .5 + n3(R * 260.) * .5; vec3 sk = diffuseColor.rgb * uSkin * (.9 + .2 * m) * mix(vec3(1.), vec3(1.05, .93, .92), n3(R * 34.));
  float ax = abs(R.x), t = clamp((ax - .0125) / .0470, 0., 1.), line = 1.6212 + .0044 * sin(t * 2.75) - .0012 * t, th = mix(.0046, .0014, t * t), d = abs(R.y - line) / th, fw = fwidth(R.y) + fwidth(R.x);
  float br = smoothstep(.0095, .0185, ax) * smoothstep(.0610, .0520, ax) * smoothstep(1.3, .1, d) * step(.07, R.z), dir = mix(1.25, -.10, sqrt(t));
  float hair = mix(smoothstep(.30, .72, n3(vec3((ax * cos(dir) + R.y * sin(dir)) * 260., (R.y * cos(dir) - ax * sin(dir)) * 1500., 3.))), .5, smoothstep(.0002, .0007, fw));
  sk = mix(sk, sk * uBrow, clamp(br * (.26 + .92 * hair), 0., .92));
  float top = vCloth.w * .06, hz = smoothstep(.092, .066, R.z + .25 * max(0., 1.60 - R.y)), nape = smoothstep(-.052, -.030, top + .03 * smoothstep(.02, -.05, R.z)), ear = smoothstep(.0760, .0800, ax) * step(-.012, R.z) * step(R.z, .055) * smoothstep(1.612, 1.604, R.y);
  float lock = mix(n3(vec3(R.x * 700. + R.z * 260., R.y * 130., R.z * 700.)), .5, smoothstep(.0004, .0013, fw)), hk = hz * nape * (1. - ear) * step(1.50, R.y) * smoothstep(.12, .55, hz * nape + lock * .5 - .15); sk = mix(sk, uHair * (.35 + 1.1 * lock), clamp(hk, 0., .96)); kHair = hk;
  hgt += bare * (hk * lock * .0004 + n3(R * 1500.) * .00010 * (1. - smoothstep(.0003, .0012, fwidth(R.y) + fwidth(R.x))) + n3(R * 420.) * .00010);
  diffuseColor.rgb = sk;
}
{ // trousers
  float w = sin((A.x * .4 + R.y + R.z * .3) * 5200.) * .5 + .5; vec3 col = uLeg * (.82 + .24 * n3(R * 40.) + .10 * w * (1. - smoothstep(.0002, .0008, fwidth(R.y)))); float seam = smoothstep(.0022, .0008, abs(abs(R.z + .012 + (R.y - .5) * .02) - .0)) * step(.12, abs(R.x));
  hgt += kLeg * (n3(R * vec3(20., 34., 20.)) * .0085 + n3(R * 75.) * .0012 - seam * .0012); diffuseColor.rgb = mix(diffuseColor.rgb, col * (1. - .4 * seam), kLeg);
}
{ // sweater
  float e = vCloth.x * .06, r = smoothstep(.0365, .0325, e), k = mix(knit(A, .0072), rib(A.x, .0095), r); vec3 col = uTop * (.52 + .62 * k) * (.88 + .24 * n3(R * 60.)); hgt += kTop * (k * mix(.0011, .0016, r) + n3(R * vec3(16., 26., 16.)) * .006 + n3(R * 900.) * .0002);
  diffuseColor.rgb = mix(diffuseColor.rgb, col * (.55 + .45 * smoothstep(0., .006, e)), kTop);
}
{ // boots: leather over a rubber sole, a strap across the ankle
  float sole = smoothstep(.026, .0235, R.y), st = abs(R.y - .118 - R.z * .22) - .010, strap = smoothstep(.0012, -.0012, st), stitch = smoothstep(.0012, .0004, abs(st + .0025)) * step(.35, fract((R.x + R.z) * 190.));
  vec3 col = uBoot * (.7 + .55 * n3(R * 46.)) * mix(1., .72, strap) * (1. + stitch * 1.3); col = mix(col, vec3(.022, .020, .019), sole); hgt += kBoot * (n3(R * 60.) * .0014 + n3(R * 260.) * .00025 + strap * .0016 - smoothstep(.0016, 0., abs(R.y - .0265)) * .002);
  diffuseColor.rgb = mix(diffuseColor.rgb, col, kBoot);
}
{ // hat
  vec2 c = vec2(atan(R.x, R.z - .02) * .092, R.y); float e = vCloth.w * .06, r = smoothstep(.0375, .0345, e), k = mix(knit(c, .0068), rib(c.x, .0085), r); vec3 col = uHat * (.5 + .64 * k) * (.9 + .2 * n3(R * 70.)); hgt += kHat * (k * .0014 + n3(R * 30.) * .002);
  diffuseColor.rgb = mix(diffuseColor.rgb, col * (.55 + .45 * smoothstep(0., .005, e)), kHat);
}
if (uClay > .5) { diffuseColor.rgb = vec3(.46, .47, .49) * mix(1., .6, step(vColor.a, .45)); hgt = 0.; }`;

function eyes(color) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), C = 256; let g = x.createRadialGradient(C, C, 110, C, C, 300);
  g.addColorStop(0, '#e9e4df'); g.addColorStop(.6, '#dfd3cc'); g.addColorStop(1, '#c79a8e'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  x.strokeStyle = '#b4504a30'; for (let i = 0; i < 46; i++) { const a = Math.random() * 6.283; let r = 252, t = a; x.lineWidth = .6 + Math.random(); x.beginPath(); x.moveTo(C + Math.cos(t) * r, C + Math.sin(t) * r); for (let k = 0; k < 9; k++) { r -= 5 + Math.random() * 7; t += (Math.random() - .5) * .08; x.lineTo(C + Math.cos(t) * r, C + Math.sin(t) * r); } x.stroke(); }
  const R = 128, q = new THREE.Color(color), css = (k, a = 1) => `rgba(${[q.r, q.g, q.b].map(v => Math.min(255, Math.pow(v * k, 1 / 2.2) * 255) | 0)},${a})`;
  g = x.createRadialGradient(C, C, 50, C, C, R + 5); g.addColorStop(0, css(1.0)); g.addColorStop(.55, css(.7)); g.addColorStop(.86, css(.32)); g.addColorStop(.97, css(.16)); g.addColorStop(1, css(.2, 0)); x.fillStyle = g; x.beginPath(); x.arc(C, C, R + 5, 0, 7); x.fill();
  for (let i = 0; i < 420; i++) { const a = Math.random() * 6.283, r0 = 58 + Math.random() * 14, r1 = r0 + 14 + Math.random() * 44, w = (Math.random() - .5) * .07; x.strokeStyle = css(Math.random() < .55 ? 1.7 : .25, .30); x.lineWidth = .7 + Math.random() * 1.3; x.beginPath(); x.moveTo(C + Math.cos(a) * r0, C + Math.sin(a) * r0); x.lineTo(C + Math.cos(a + w) * r1, C + Math.sin(a + w) * r1); x.stroke(); }
  x.fillStyle = '#050404'; x.beginPath(); x.arc(C, C, 58, 0, 7); x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t;
}

export function dress(person, look) {
  const o = { top: '#6b2226', leg: '#25282d', boot: '#4a2f1d', hat: '#c9b48a', skin: '#ffffff', brow: '#3d2a24', hair: '#1d1512', eye: '#4a2a14', ...look }, u = { uWorn: { value: 1 }, uClay: { value: 0 } };
  for (const [k, n] of [['top', 'uTop'], ['leg', 'uLeg'], ['boot', 'uBoot'], ['hat', 'uHat'], ['skin', 'uSkin'], ['brow', 'uBrow'], ['hair', 'uHair']]) u[n] = { value: new THREE.Color(o[k]) };
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, sheen: 1, sheenRoughness: .55, sheenColor: 0x000000 });
  skin.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'attribute vec3 aRest; attribute vec4 _cloth; varying vec3 vRest; varying vec4 vCloth;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = aRest; vCloth = _cloth;');
    s.fragmentShader = glsl + s.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + paint)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(vColor.a * (.86 + .3 * n3(vRest * 300.)), 1., max(max(kTop, kLeg * (1. - kBoot)), kHat)); roughnessFactor = mix(roughnessFactor, .5 + .25 * n3(vRest * 60.), kBoot);')
      .replace('#include <normal_fragment_maps>', 'normal = bumped(normal, hgt, -vViewPosition, faceDirection);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.sheenColor = uTop * .5 * kTop + uHat * .35 * kHat + uLeg * .5 * kLeg + vec3(.10, .035, .025) * bare * (1. - uClay); material.sheenRoughness = .5; material.specularColor *= mix(1., .25, step(vColor.a, .36) * bare) * (1. - .6 * kHair);');
  };
  const eye = new THREE.MeshPhysicalMaterial({ map: eyes(o.eye), roughness: .35 }), cornea = new THREE.MeshPhysicalMaterial({ color: 0, roughness: .07, specularIntensity: .7, envMapIntensity: .2, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  // the lids throw a soft shade over the eyeball
  eye.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nvec2 q = (vMapUv - .5) * 2.; diffuseColor.rgb *= mix(.30, 1., smoothstep(-.62, -.12, q.y)) * mix(.55, 1., smoothstep(1.15, .5, abs(q.x)));'); };
  const M = person.meshes; M.body.material = M.face.material = skin; M.eyes.material = eye; M.cornea.material = cornea;
  return { set: c => { for (const k in c) u['u' + k[0].toUpperCase() + k.slice(1)]?.value.set(c[k]); }, thick: { sweater: .008, trousers: .006, boots: .010, hat: .011 }, worn: on => { u.uWorn.value = on ? 1 : 0; u.uClay.value = on ? 0 : 1; }, skin };
}
