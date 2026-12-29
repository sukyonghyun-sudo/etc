/* 12-29 (K171): nine foes came with one painting and one flat finish: iron, sackcloth, wood and skin all shone alike and they looked like clay beside the knight. STUFFD says what each vertex is made of; here every stuff gets its own finish:
   the painting itself is pressed into relief, iron reflects and rusts, cloth is matt with a weave, flesh is damp, wood, leather and wax lie between. One small tile (made here) holds the weave, the pits, the pores and the grain. ?stuffold: off, ?stuffmask: shows the parts */
const STUFF = !Q.has('stuffold'), STUFFH = { warden: [.78, 1, 0], bellringer: [.7, 0, 0], digger: [.62, .5, 0], choir: [.7, 0, 0], bloat: [.85, 1, 0], hanged: [.9, 1, 0], waxsaint: [.40, 0, 0], crowwidow: [.7, 0, 0], eater: [.7, 0, 0], apostate: [.7, 0, 1] };   /* the hard parts of each: roughness, how much grain; the third: a painting whose cloth is patched light and dark is evened out (K172) */
let stuffTx = null;
function stuffTile() { if (stuffTx) return stuffTx; const S = 256, d = new Uint8Array(S * S * 4), H = new Float32Array(4096); let s = 71; for (let i = 0; i < 4096; i++) { s = s * 16807 % 2147483647; H[i] = s / 2147483647; }
  const h = (x, y, n, o) => H[((x % n + n) % n * 57 + (y % n + n) % n * 131 + o * 977) & 4095], sm3 = t => t * t * (3 - 2 * t), ns = (u, v, n, m, o) => { const x = u * n, y = v * m, i = Math.floor(x), j = Math.floor(y), f = sm3(x - i), g = sm3(y - j), q = (a, b) => H[(((a % n) + n) % n * 57 + ((b % m) + m) % m * 131 + o * 977) & 4095]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - g) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * g; };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S, v = y / S, k = (y * S + x) * 4;
    const a = u * 40 + ns(u, v, 5, 9, 1) * 1.1, b = v * 40 + ns(u, v, 9, 5, 2) * 1.1, over = (Math.floor(a) + Math.floor(b)) & 1, wv = over ? Math.abs(Math.sin(a * Math.PI)) * (.75 + .5 * ns(u, v, 40, 6, 3)) : Math.abs(Math.sin(b * Math.PI)) * (.75 + .5 * ns(u, v, 6, 40, 4));
    const fb = ns(u, v, 4, 4, 5) * .45 + ns(u, v, 9, 9, 6) * .28 + ns(u, v, 21, 21, 7) * .17 + ns(u, v, 47, 47, 8) * .10;
    let m1 = 9, m2 = 9; const n = 22, cx = Math.floor(u * n), cy = Math.floor(v * n); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const e = Math.hypot(cx + i + h(cx + i, cy + j, n, 9) - u * n, cy + j + h(cx + i, cy + j, n, 10) - v * n); if (e < m1) { m2 = m1; m1 = e; } else if (e < m2) m2 = e; }
    const gr = ns(u, v, 34, 3, 11) * .55 + ns(u, v, 70, 5, 12) * .45;
    d[k] = clamp(wv, 0, 1) * 255; d[k + 1] = clamp((fb - .25) * 2, 0, 1) * 255; d[k + 2] = clamp((m2 - m1) * 1.6, 0, 1) * 255; d[k + 3] = gr * 255; }
  const t = stuffTx = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 2; t.needsUpdate = true; return t; }
function stuffGeo(g, name) { const D = STUFFD[name]; if (!D || g.attributes.position.count !== D[0]) return false; if (g.attributes.aStf) return true; const n = D[0], b = atob(D[1]), a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { const c = b.charCodeAt(i >> 2) >> (i & 3) * 2 & 3; if (c) a[i * 4 + c - 1] = 255; } g.setAttribute('aStf', new THREE.BufferAttribute(a, 4, true)); return true; }
function stuffPatch(m, name) { if (!m.isMeshStandardMaterial || !m.map || m.userData.stuff) return m; m.userData.stuff = 1; const b0 = m.onBeforeCompile, k0 = m.customProgramCacheKey(), hd = { value: new THREE.Vector3(...STUFFH[name]) };
  m.onBeforeCompile = function (sh, r) { b0.call(this, sh, r); sh.uniforms.stT = { value: stuffTile() }; sh.uniforms.stH = hd;
    sh.vertexShader = 'attribute vec4 aStf; varying vec3 vStf, vStP, vStN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vStf = aStf.xyz; vStP = position; vStN = normal;');
    sh.fragmentShader = `uniform sampler2D stT; uniform vec3 stH; varying vec3 vStf, vStP, vStN; float stI, stF, stW, stC, stL, stR, stHt; vec4 stD, stB;
const vec3 stY = vec3(.3, .59, .11);
float stHh(vec4 d) { return d.r * stC * .0007 + d.g * stI * .0012 + d.b * stF * .0006 + d.a * stW * stH.y * .0022; }
` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 { vec3 w = smoothstep(.25, .75, vStf); stI = w.x; stF = w.y; stW = w.z; stC = max(0., 1. - stI - stF - stW); vec3 q = texture2D(map, vMapUv).rgb; stL = dot(q, stY);
  vec2 u = abs(vStN.x) > abs(vStN.z) ? vStP.zy : vStP.xy; if (abs(vStN.y) > .75) u = vStP.xz; stD = texture2D(stT, u * vec2(10.5)); stB = texture2D(stT, u * 1.15 + .37);
  float rust = smoothstep(.70, .60, q.g / max(q.r, 1e-4)); stR = clamp(rust + smoothstep(.55, .85, stB.g) * .7, 0., 1.);
  vec3 c = diffuseColor.rgb; c = max(mix(vec3(dot(c, stY)), c, 1.32), 0.) * mix(1.30, 1., stI);
  c = mix(c, (c * .26 + vec3(.0175, .0170, .0205) * (.40 + 1.2 * stB.g)) * (diffuse / max(max(diffuse.r, diffuse.g), max(diffuse.b, 1e-3))), stC * stH.z);
  c *= 1. + stC * ((stD.r - .5) * .34 + (stB.g - .5) * .5);
  c = mix(c, mix(vec3(dot(c, stY)) * vec3(2.5, 2.45, 2.4) + .012, c * vec3(1.35, 1.0, .75), stR), stI) * (1. + stI * (stD.g - .5) * .5);
  c *= 1. + stF * ((stB.g - .5) * .45 + (stD.b - .4) * .22); c = mix(c, c * vec3(1.12, .90, .86), stF * smoothstep(.62, .3, stB.g));
  c *= 1. + stW * stH.y * (stD.a - .5) * .9; diffuseColor.rgb = max(c, 0.); STDBG }`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
 roughnessFactor = stC * .95 + stI * mix(.30 + .28 * stD.g, .82, stR) + stF * (.40 + .30 * stB.g) + stW * (stH.x + (stD.g - .5) * .18); roughnessFactor = clamp(roughnessFactor, .22, 1.);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = stI * mix(.92, .35, stR);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
 { vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float far = smoothstep(.016, .004, length(fwidth(vStP))), k = (stC * .014 + stI * .008 + stF * .010 + stW * .010) * (1. - .85 * stC * stH.z) * STBUMP; float h0 = sqrt(stL), hx = (sqrt(dot(texture2D(map, vMapUv + ux).rgb, stY)) - h0) * k, hy = (sqrt(dot(texture2D(map, vMapUv + uy).rgb, stY)) - h0) * k;
  float d0 = stHh(stD); hx += dFdx(d0) * far; hy += dFdy(d0) * far; vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition), r1 = cross(dy, normal), r2 = cross(normal, dx); float d = dot(dx, r1); vec3 g = sign(d) * (hx * r1 + hy * r2); normal = normalize(max(abs(d), 1e-9) * normal - g); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= 1. - .7 * stC;')
      .replace('+ formU.z)', '+ formU.z * clamp(.60 + 9. * stL, .6, 1.8))').replace('STBUMP', (+(Q.get('stuffb') || 1)).toFixed(2)).replace('STDBG', Q.has('stuffmask') ? 'diffuseColor.rgb = stI * vec3(.8) + stF * vec3(.8, .2, .1) + stW * vec3(.6, .4, 0.) + stC * vec3(.05, .1, .5);' : ''); };
  m.customProgramCacheKey = () => k0 + 'stuff'; return m; }
