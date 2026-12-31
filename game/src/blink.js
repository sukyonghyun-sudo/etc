/* 12-31 (K256, user 16:41 "it just snaps out, make it feel like a teleport"): the abbot faded where he stood and faded in 8 m away, and nothing led from the one place to the other. Now he is torn off the spot: he draws in, his robe and
   flesh come apart in shreds that are dragged the way he goes, a rope of blood smoke runs along the ground to the other place, and there the shreds rush together and he stands up out of them with a shove of dust. What he was made of
   falls as blood where he left. The body is cut in its own material (no fading, no new light). ?abblinkold: as before */
const AB_O = 0.34, AB_G = 0.10, AB_I = 0.40, _abA = new THREE.Vector3(), _abB = new THREE.Vector3();
function abPatch(m, a) { if (!ABBL || !m.isMeshStandardMaterial) return; const u = a.abU || (a.abU = { abK: { value: 0 }, abD: { value: new THREE.Vector3() }, abO: { value: new THREE.Vector3() }, abH: { value: 3 }, abT: { value: new THREE.Vector3(.3, .055, .045) }, abF: { value: new THREE.Vector3(.26, .017, .009) } }), b0 = m.onBeforeCompile, k0 = m.customProgramCacheKey();
  m.onBeforeCompile = function (sh, r) { b0.call(this, sh, r); Object.assign(sh.uniforms, u);
    const NZ = `float abR(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float abN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.); return mix(mix(mix(abR(i), abR(i + e.yxx), f.x), mix(abR(i + e.xyx), abR(i + e.yyx), f.x), f.y), mix(mix(abR(i + e.xxy), abR(i + e.yxy), f.x), mix(abR(i + e.xyy), abR(i + e.yyy), f.x), f.y), f.z); }
`;
    sh.vertexShader = 'uniform float abK, abH; uniform vec3 abD, abO; varying vec4 vAb;\n' + NZ + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
 vAb = vec4(0.);
 if (abK > 0.) { vec3 w = (modelMatrix * vec4(transformed, 1.)).xyz, q = w - abO; float h = clamp(q.y / abH, 0., 1.), n = abN(q * vec3(3.2, 1.1, 3.2) + 7.), s0 = .36 * n + .17 * (1. - h) - .02, p = smoothstep(s0, s0 + .48, abK);
  vAb = vec4(q, p); float pull = p * p; w += abD * pull * (.55 + .9 * n); w.y = mix(w.y, abO.y + abH * (.34 + .22 * n), pull * .72); w.xz += (abO.xz - (w.xz - abD.xz * pull * (.55 + .9 * n))) * .3 * smoothstep(0., .4, abK);
  mvPosition = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mvPosition; }`);
    sh.fragmentShader = 'uniform float abK; uniform vec3 abT, abF; varying vec4 vAb;\n' + NZ + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
 float abE = 0.; if (abK > 0.) { float n = .62 * abN(vAb.xyz * vec3(8., 3., 8.)) + .38 * abN(vAb.xyz * vec3(24., 10., 24.)), c = vAb.w * 1.05 - .1; if (n < c) discard; abE = (1. - smoothstep(0., .16, n - c)) * smoothstep(0., .2, vAb.w); }`)
      .replace('#include <opaque_fragment>', ` if (abK > 0.) { outgoingLight = mix(outgoingLight, outgoingLight * abT, smoothstep(.03, .5, vAb.w)); outgoingLight += abF * abE; }
#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => k0 + 'ab'; }
// the parts of the body that carry a shadow: it goes with the body
function abShade(e, on) { if (e.abSh === on) return; e.abSh = on; e.model.traverse(o => { if (o.isMesh) o.castShadow = on; }); }
const abSmoke = (p, n, o) => smoke(p, n, { col: [0.17, 0.022, 0.018], alpha: 0.5, rise: 0.35, size: 0.42, grow: 2.1, life: 0.55, spread: 0.5, ...o });
function abGo(e, p) { const o = e.pos.clone(), d = p.clone().sub(o).setY(0), L = d.length() || 1; d.divideScalar(L); const H = (e.hgt || 2) * (e.hgt > 2.6 ? 1 : e.mb.s); e.blk = { t: 0, p, y: e.lift.position.y, ab: 1, o, d, L, H, s: 0 }; e.under = true;
  const U = e.abU; U.abO.value.copy(o); U.abD.value.copy(d).multiplyScalar(Math.min(3.4, L * 0.42)); U.abH.value = H; sfx.cast(); snd('whooshH', 0.7, 0.72, 0.1); flash(_abA.copy(o).setY(1.5), 0xff3020, 12, 0.3); }
function abBlink(e, dt) { const b = e.blk, a = b.t, U = e.abU, T1 = AB_O, T2 = AB_O + AB_G, T3 = T2 + AB_I; b.t += dt; const t = b.t; e.vel.set(0, 0, 0);
  if (t < T1) { const k = t / T1; U.abK.value = Math.max(1e-4, Math.pow(k, 1.35)); e.leanT.set(0.22 * sm(0, 0.4, k), 0, 0); abShade(e, k < 0.55);
    if (a < 0.1 && t >= 0.1) { blood(_abA.copy(b.o).setY(b.H * 0.55), 34, b.d, 3.2); bloodDecal(b.o.clone().addScaledVector(b.d, 0.5), 1.9, b.d); ash(_abA.copy(b.o).setY(b.H * 0.5), 26, b.d); } }
  else if (a < T1) { U.abK.value = 0; e.lift.visible = false; abShade(e, false); }
  // the smoke that runs from the one place to the other, and arrives as he does
  const s1 = sm(0.1, T2 + 0.06, t); if (s1 > b.s) { const n = Math.max(1, Math.round((s1 - b.s) * b.L * 7)); for (let i = 0; i < n; i++) { const s = b.s + (s1 - b.s) * (i + Math.random()) / n, y = b.H * (0.2 + 0.24 * Math.random()) * (1 - 0.35 * Math.sin(Math.PI * s)); _abA.lerpVectors(b.o, b.p, s); _abA.y = y;
      const c = 0.1 + 0.09 * Math.random(), k = smkHead; smokeDir(_abA.x + (Math.random() - .5) * 0.35, y, _abA.z + (Math.random() - .5) * 0.35, b.d.x * (1.5 + 4 * Math.random()), 0.15, b.d.z * (1.5 + 4 * Math.random()), 0.2 + 0.26 * Math.random(), 2.4, 0.34 + 0.42 * Math.random(), c, 0.5); smkA.c.set([c * 1.25, c * 0.14, c * 0.11, 0.3 + 0.2 * Math.random()], k * 4); smkGeo.attributes.sc.needsUpdate = true;
      drkEmit(1, q => { q.life = 0.35 + Math.random() * 0.4; q.p.copy(_abA).add(_abB.set((Math.random() - .5) * 0.5, (Math.random() - .5) * 0.7, (Math.random() - .5) * 0.5)); q.v.copy(b.d).multiplyScalar(5 + 5 * Math.random()); q.g = 1.5; q.drag = 3; q.hd = 0; q.c.setRGB(0.09, 0.012, 0.01); q.a = 0.95; q.sz = 0.09 + 0.12 * Math.random(); }); } b.s = s1; }
  if (a < T2 - 0.08 && t >= T2 - 0.08) drkEmit(46, q => { const w = Math.random() * 6.283, r = 1.5 + Math.random() * 1.1, y = 0.1 + Math.random() * b.H; q.life = 0.26 + Math.random() * 0.12; q.p.set(b.p.x + Math.sin(w) * r, y, b.p.z + Math.cos(w) * r); q.v.set(-Math.sin(w) * r / 0.24, (b.H * 0.5 - y) / 0.4, -Math.cos(w) * r / 0.24); q.g = 0; q.drag = 1.2; q.hd = 0; q.c.setRGB(0.1, 0.014, 0.012); q.a = 1; q.sz = 0.1 + 0.13 * Math.random(); });
  if (t >= T2) { if (a < T2) { e.pos.copy(b.p); e.root.rotation.y = Math.atan2(player.pos.x - b.p.x, player.pos.z - b.p.z); e.under = false; e.lift.visible = true; U.abO.value.copy(b.p); U.abD.value.multiplyScalar(-0.85); }
    const k = Math.min(1, (t - T2) / AB_I), r = 1 - k; U.abK.value = Math.max(1e-4, Math.pow(r, 1.35)); e.leanT.set(0.3 * r, 0, 0); abShade(e, k > 0.4);
    const h = T2 + AB_I * 0.42; if (a < h && t >= h) { dustWave(b.p, 2.6, 14, 0.12); abSmoke(b.p, 6, { spread: 1.5, y: 0.3 }); ash(_abA.copy(b.p).setY(b.H * 0.5), 18); snd('thud', 0.5, 0.8, 0.1); snd('whoosh', 0.5, 0.75, 0.08); flash(_abA.copy(b.p).setY(1.5), 0xff3020, 6, 0.28); if (b.p.distanceTo(player.pos) < 12) kick(0.16); } }
  if (t >= T3) { blinkEnd(e); return false; } return true; }
// K260 (12-31): the ancient executioner's bare arm and flank are painted nearly white, and the whole of him is lifted 1.6 times so that his leather can be read: near a light the arm shone like a lamp. Only the pale skin is taken down,
// to a dead, bruised grey; leather, iron and the sword are as they were. ?execlamp: before
const EXSK = !new URLSearchParams(location.search).has('execlamp');
function exSkin(m) { if (!EXSK || !m.isMeshStandardMaterial) return; const b0 = m.onBeforeCompile, k0 = m.customProgramCacheKey(); m.onBeforeCompile = function (s, r) { b0.call(this, s, r); if (!s.fragmentShader.includes('#include <alphatest_fragment>')) return;
    s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `
    #ifdef USE_MAP
    { float xl = dot(sampledDiffuseColor.rgb, vec3(0.3333)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.36, 0.325, 0.31), smoothstep(0.20, 0.62, xl)); }
    #endif
    #include <alphatest_fragment>`); }; m.customProgramCacheKey = () => k0 + 'xs'; }
// K261 (12-31): the pale ones went the way the abbot used to: squeezed to a needle where they stood and let out of a needle behind the hero. Now they come apart like him, only cold: the body goes to grey shreds that are drawn towards the hero,
// a low run of mist passes him, and behind him the shreds close on a man again. The times, the place and what it costs are as they were. ?palold: before
/* ABBL, PALB, PALK: beside SKINS, the first bodies are made before this file is reached */
const palSmoke = (p, n, o) => smoke(p, n, { col: [0.13, 0.155, 0.2], alpha: 0.3, rise: 0.25, size: 0.4, grow: 2.3, life: 0.75, y: 0.25, spread: 0.8, ...o });
function palGo(e) { const b = e.blk, U = e.abU; b.o = e.pos.clone(); b.d = b.p.clone().sub(b.o).setY(0); b.L = b.d.length() || 1; b.d.divideScalar(b.L); b.H = e.hgt || 2; b.s = 0; b.pal = 1;
  U.abO.value.copy(b.o); U.abD.value.copy(b.d).multiplyScalar(Math.min(1.9, b.L * 0.4)); U.abH.value = b.H; U.abT.value.set(.5, .56, .66); U.abF.value.set(.085, .1, .125); }
const palMote = (q, r) => { q.g = 0; q.drag = 2.2; q.hd = 0; q.c.setRGB(0.2, 0.215, 0.24); q.a = 0.8; q.sz = 0.05 + 0.08 * Math.random(); };
function palTick(e, a, t) { const b = e.blk, U = e.abU, out = t < ELB_O;
  if (out) { const k = t / ELB_O; U.abK.value = Math.max(1e-4, Math.pow(k, 1.7)); e.leanT.set(0.25 * k, 0, 0); abShade(e, k < 0.5); }
  else { const r = 1 - Math.min(1, (t - ELB_O) / ELB_I); if (a < ELB_O) { U.abO.value.copy(b.p); U.abD.value.multiplyScalar(-0.8); drkEmit(HQ ? 26 : 16, q => { const w = Math.random() * 6.283, R = 1 + Math.random() * 0.7; q.life = 0.2 + Math.random() * 0.12; q.p.set(b.p.x + Math.sin(w) * R, 0.1 + Math.random() * b.H, b.p.z + Math.cos(w) * R); q.v.set(-Math.sin(w) * R * 4.4, 0.4, -Math.cos(w) * R * 4.4); palMote(q); }); }
    U.abK.value = r > 0 ? Math.max(1e-4, Math.pow(r, 1.35)) : 0; e.leanT.set(0.25 * r, 0, 0); abShade(e, r < 0.6); }
  const s1 = sm(0.03, ELB_O + 0.08, t); if (s1 > b.s) { const n = Math.max(1, Math.round((s1 - b.s) * b.L * 2.4)); for (let i = 0; i < n; i++) palSmoke(_abA.copy(b.o).lerp(b.p, b.s + (s1 - b.s) * (i + Math.random()) / n), 1, { col: [0.24, 0.27, 0.33], alpha: 0.5, size: 0.34, life: 0.6, y: 0.45, spread: 0.4 });
    drkEmit(n * 2, q => { q.life = 0.3 + Math.random() * 0.3; q.p.copy(b.o).lerp(b.p, b.s + (s1 - b.s) * Math.random()); q.p.x += (Math.random() - .5) * 0.6; q.p.z += (Math.random() - .5) * 0.6; q.p.y = 0.2 + Math.random() * 0.9 * b.H * 0.6; q.v.copy(b.d).multiplyScalar(4 + 5 * Math.random()); palMote(q); }); b.s = s1; } }
