// ---------------------------------------------------------------- volumetric smoke / dust (shader billboards, no texture files)
// Each puff is a camera-facing quad whose fragment shader builds a billowy cloud from fbm noise, lights it from above
// (noise gradient), and erodes it from the edges as it ages, so dust and smoke break apart instead of fading as flat discs.
const SMK = 360;
const smkGeo = new THREE.InstancedBufferGeometry(); smkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); smkGeo.setIndex([0, 1, 2, 0, 2, 3]);
const smkA = { p: new Float32Array(SMK * 3), v: new Float32Array(SMK * 3), t: new Float32Array(SMK * 4), c: new Float32Array(SMK * 4) };   // t: t0, life, size0, size1; c: rgb, alpha
smkGeo.setAttribute('sp', new THREE.InstancedBufferAttribute(smkA.p, 3)); smkGeo.setAttribute('sv', new THREE.InstancedBufferAttribute(smkA.v, 3));
smkGeo.setAttribute('st', new THREE.InstancedBufferAttribute(smkA.t, 4)); smkGeo.setAttribute('sc', new THREE.InstancedBufferAttribute(smkA.c, 4));
smkGeo.instanceCount = SMK; for (let i = 0; i < SMK; i++) smkA.t[i * 4] = -99;
const smkMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, lightCol: { value: new THREE.Color(1.0, 0.72, 0.5) } },
  vertexShader: `attribute vec3 sp, sv; attribute vec4 st, sc; uniform float time; varying vec2 vUv; varying vec4 vC; varying float vK, vSeed, vY, vS, vA;
    void main(){ float age = time - st.x, k = age / st.y; vUv = position.xy; vC = sc; vK = k; vSeed = fract(sp.x * 3.17 + sp.z * 1.91 + st.x * 7.3);
      if (k < 0. || k > 1.) { gl_Position = vec4(2., 2., 2., 1.); return; }
      float dr = 1. - exp(-age * 1.8);                                   // velocity eases out (air drag)
      vec3 c = sp + sv * dr * 0.95; float s = mix(st.z, st.w, 1. - pow(max(1. - k, 0.), 2.2));
      c.y = max(c.y, s * viewMatrix[1][1] * 0.35);
      float a = vSeed * 6.283 + age * (vSeed - 0.5) * 0.8; vA = a; vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * s;   // slow roll per puff
      vY = c.y + viewMatrix[1][1] * q.y + viewMatrix[0][1] * q.x; vS = s;   // height of this point of the quad above the ground
      vec4 mv = viewMatrix * vec4(c, 1.); mv.xy += q; gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 lightCol; varying vec2 vUv; varying vec4 vC; varying float vK, vSeed, vY, vS, vA;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
    float fbm(vec2 p){ float s = 0., a = 0.55; for (int i = 0; i < 3; i++) { s += n(p) * a; p = p * 2.07 + 17.1; a *= 0.45; } return s / 0.95; }
    // K235: the plague's gas was the grey dust tinted green, one flat olive stain over the bodies behind it. Its own cloud (alpha above 1 marks it): the noise is folded into itself so that it curls, the side towards
    // the light is a sick yellow and the folds are almost black, and it tears open into holes. ?gasflat: as before
    void gas(){ float r = length(vUv), ca = cos(vA), sa = sin(vA); vec2 q = vUv * 2.1 + vSeed * 31.0, L = vec2(-0.45 * ca + 0.9 * sa, 0.45 * sa + 0.9 * ca) * 0.16;
      vec2 w = vec2(fbm(q + vec2(0., vK * 0.9)), fbm(q + vec2(5.2, 1.3 - vK * 0.8))) - 0.5; vec2 u = q + w * 1.25; float t = n(u * 5.7 + 3.) - 0.5, f = fbm(u) + t * 0.14, g = fbm(u + L);
      float body = 1. - smoothstep(0.05, 1.0, r + (0.5 - f) * 0.7), d = smoothstep(0.0, 0.62, body * (0.05 + 1.5 * f) - vK * 0.62 - 0.15);
      float lit = clamp(0.40 + (f - g) * 2.3 + t * 0.22, 0., 1.); vec3 c = mix(vC.rgb * 0.12, vC.rgb * 0.52, smoothstep(0.05, 0.6, lit)); c = mix(c, vC.rgb * 0.8 + vec3(0.065, 0.045, 0.012), smoothstep(0.55, 1., lit) * 0.75);
      float a = d * (vC.a - 1.) * 1.15 * smoothstep(0., 0.08, vK) * smoothstep(0.0, 0.12 + 0.3 * vS, vY); if (a < 0.003) discard; gl_FragColor = vec4(c, min(a, 0.8)); }
    void main(){ if (vC.a > 1.) { gas(); return; } vec2 p = vUv * 1.05 + vSeed * 31.0 + vec2(0., vK * 0.45); float r = length(vUv);
      float f = fbm(p), fu = fbm(p + vec2(0., 0.12));
      float body = (1. - smoothstep(0.1, 1.0, r)) * (0.3 + 1.15 * f);            // billowy round mass, thin wispy rim
      float d = clamp(body - vK * 0.6 - 0.22, 0., 1.);                           // erodes from the thin edges as it ages
      d = smoothstep(0., 0.5, d) * (0.75 + 0.25 * f);
      float lit = clamp(0.55 + (fu - f) * 3.0 + vUv.y * 0.25, 0.2, 1.2);         // lit from above
      vec3 col = vC.rgb * lit + lightCol * vC.rgb * max(0., lit - 0.9) * 0.6;
      float a = d * vC.a * smoothstep(0., 0.08, vK) * smoothstep(0.0, 0.12 + 0.3 * vS, vY);   // thins out towards the ground: seen from above, the floor used to cut every puff along a hard straight line
      if (a < 0.003) discard; gl_FragColor = vec4(col, a); }` });
{ const m = new THREE.Mesh(smkGeo, smkMat); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); }
let smkHead = 0; const GASFX = !Q.has('gasflat');
// smoke(pos, n, {spread, rise, size, grow, life, col, alpha}): one burst of puffs
function smoke(pos, n, o = {}) { const { spread = 1.4, rise = 0.6, size = 0.5, grow = 1.6, life = 1.2, col = [0.27, 0.26, 0.255], alpha = 0.42, y = 0.25, gas = 0 } = o, ga = gas && GASFX ? 1 : 0;   // night dust: grey, never the pale beige that read as fog blobs
  for (let i = 0; i < n; i++) { const k = smkHead; smkHead = (smkHead + 1) % SMK; const a = RS() * 6.283, v = spread * (0.35 + RS() * 0.65);
    smkA.p.set([pos.x + (RS() - .5) * 0.3, (o.yAbs ?? pos.y + y) + RS() * 0.2, pos.z + (RS() - .5) * 0.3], k * 3);
    smkA.v.set([Math.cos(a) * v, rise * (0.5 + RS()), Math.sin(a) * v], k * 3);
    const sz = size * (0.7 + RS() * 0.6); smkA.t.set([now + RS() * 0.04, life * (0.7 + RS() * 0.6), sz, sz * grow * (0.8 + RS() * 0.4)], k * 4);
    const t = 0.85 + RS() * 0.3; smkA.c.set([col[0] * t, col[1] * t, col[2] * t, alpha * (0.7 + RS() * 0.3) + ga], k * 4); }
  for (const key of ['sp', 'sv', 'st', 'sc']) smkGeo.attributes[key].needsUpdate = true; }
// dust kicked up by feet and blows: the old flat puff now feeds the volumetric smoke
function puff(pos, n, spread = 1.5, life = 0.9) { smoke(pos, Math.max(1, Math.round(n * 0.6)), { spread: spread * 0.9, rise: 0.4, size: 0.4 + spread * 0.14, grow: 2.3, life: life * 1.35, alpha: 0.4, y: 0.15 }); }
