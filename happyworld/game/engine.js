// The camera and the light. Everything on the street is a real model; nothing is a photograph that gets bent.
export const M = { // column-major 4x4
  id: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  mul(a, b, o = new Float32Array(16)) { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  tr: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  rot(yaw, pitch, roll) { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll); return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, 0, -a * f + b * d * e, c * e, b * f + a * d * e, 0, b * c, -d, a * c, 0, 0, 0, 0, 1]); },
  about(p, m) { return M.mul(M.mul(M.tr(p[0], p[1], p[2]), m), M.tr(-p[0], -p[1], -p[2])); },
  at: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]],
  dir: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]],
  half(a, b) { const x = V.norm([a[0] + b[0], a[1] + b[1], a[2] + b[2]]), y0 = [a[4] + b[4], a[5] + b[5], a[6] + b[6]], d = x[0] * y0[0] + x[1] * y0[1] + x[2] * y0[2], y = V.norm([y0[0] - x[0] * d, y0[1] - x[1] * d, y0[2] - x[2] * d]), r = new Float32Array(16); r.set(x, 0); r.set(y, 4); r.set([x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], 8); r[15] = 1; return r; },   // half way between two turns
  swing(a, b) { // the shortest turn that takes unit a onto unit b
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], k = 1 / Math.max(1 + d, .02), [x, y, z] = c; return new Float32Array([d + k * x * x, k * x * y + z, k * x * z - y, 0, k * x * y - z, d + k * y * y, k * y * z + x, 0, k * x * z + y, k * y * z - x, d + k * z * z, 0, 0, 0, 0, 1]);
  } };
export const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], len: a => Math.hypot(a[0], a[1], a[2]), norm(a) { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] };
const NB = 17, NS = 2048, LAMP = [-8.2, 7.1, 10.6];   // the studio lamp: in front, up on the left, so every friend throws a shadow on the next one and on the wall
const RIM = (v => { const l = Math.hypot(...v); return v.map(x => x / l); })([.42, .78, -.52]);   // towards the lamps on the grid behind the wall
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler2DArray; precision highp isampler2D;
`;
const LIGHT = `
uniform vec3 eye, keyPos, keyCol, keyDir, rimDir, rimCol, sh[9]; uniform float hard; uniform mat4 lightM; uniform sampler2D shD, shS; uniform vec4 ball[12]; uniform int taps;
const float LS = 20.;                                                    // depth of the light's box in world units
vec3 sky(vec3 n){ return .72 * max((sh[0]*.282095 + sh[1]*.488603*n.y + sh[2]*.488603*n.z + sh[3]*.488603*n.x + sh[4]*1.092548*n.x*n.y + sh[5]*1.092548*n.y*n.z + sh[6]*.315392*(3.*n.z*n.z-1.) + sh[7]*1.092548*n.x*n.z + sh[8]*.546274*(n.x*n.x-n.y*n.y)) / 3.14159, vec3(.01)); }
vec2 disc(int i, float n, float a){ float f = float(i) + .5, r = sqrt(f / n), t = f * 2.39996 + a; return vec2(cos(t), sin(t)) * r; }
float soft(sampler2D m, vec3 P, vec3 N, float a, float wide){             // a big soft lamp: the further the thing in front, the softer its shadow
  vec4 q = lightM * vec4(P + N * .035, 1.); vec3 s = q.xyz * .5 + .5; if(any(lessThan(s, vec3(.01))) || any(greaterThan(s, vec3(.99)))) return 1.;
  float u = length(vec3(lightM[0][0], lightM[1][0], lightM[2][0])) * .5, z = 0., k = 0., n = float(taps);
  for(int i = 0; i < taps; i++){ float d = textureLod(m, s.xy + disc(i, n, a) * wide * u, 0.).r; if(d < s.z - .0015){ z += d; k += 1.; } }
  if(k < .5) return 1.; float w = clamp((s.z - z / k) * LS * .33, .012, wide), l = 0.; int T = taps + taps / 2;
  for(int i = 0; i < T; i++){ float r = length(disc(i, float(T), a)); l += step(s.z - .001 - w * r / LS * .5, textureLod(m, s.xy + disc(i, float(T), a) * w * u, 0.).r); } return l / float(T);
}
float crowd(vec3 P, vec3 N, int skip){ float o = 1.; for(int i = 0; i < 12; i++) if(i != skip){ vec3 d = ball[i].xyz - P; float l2 = dot(d, d), r2 = ball[i].w * ball[i].w; if(l2 > r2 * 22.) continue; float l = sqrt(l2); o *= 1. - clamp(dot(N, d) / l * .75 + .25, 0., 1.) * min(r2 / max(l2, r2), 1.) * .72; } return o; }   // neighbours keep the sky off each other
float behind(vec3 P){ float o = 1.; for(int i = 0; i < 12; i++){ vec3 d = ball[i].xyz - P; float t = dot(d, rimDir); if(t > 0.){ float r = ball[i].w; o *= mix(1., smoothstep(r * .72, r * 1.12, length(d - rimDir * t)), smoothstep(0., r * .5, t)); } } return o; }   // who stands between here and the lamps at the back
`;
const SKIN = `
layout(location=0) in vec4 aP; layout(location=1) in vec4 aR; layout(location=2) in vec3 aN; layout(location=3) in float aM; layout(location=4) in vec4 aC; layout(location=5) in vec4 aB; layout(location=6) in vec4 aW;
uniform mat4 bone[${NB}];
mat4 skin(){ return bone[int(aB.x)] * aW.x + bone[int(aB.y)] * aW.y + bone[int(aB.z)] * aW.z + bone[int(aB.w)] * aW.w; }
`;
const STRAND = `
layout(location=0) in vec4 aH; layout(location=1) in vec2 aK; uniform isampler2D guide; uniform mat4 bone[${NB}]; uniform vec3 lag; uniform int knots;
vec4 knot(int i){ return vec4(texelFetch(guide, ivec2(clamp(i, 0, knots - 1), gl_InstanceID), 0)) / 32767. * vec4(4., 4., 4., 1.); }
vec3 bent(vec3 p, vec3 r, float u){ vec3 d = p - r, w = lag * u * (aK.y > .5 ? 0. : 1.); vec3 c = cross(w, d); return r + d + c + .5 * cross(w, c); }  // yarn swings about its root and keeps its length
`;
const VMESH = HEAD + SKIN + LIGHT + `
uniform mat4 VP; uniform float shells, shell0, nap; uniform vec2 self; uniform vec3 drift; out vec3 P, N, R, RN; out vec4 col; out float ao, key, st, k, fz, rk; flat out int mt;
void main(){
  mat4 S = skin(); vec3 p = aP.xyz * 4.; P = (S * vec4(p, 1.)).xyz; N = normalize(mat3(S) * aN); R = aR.xyz * 4.; RN = aN; st = aP.w * 8.; mt = int(aM + .5); fz = aR.w; bool hd = aB.x > 1.5 && aB.x < 3.5; int me = hd ? int(self.x) : int(self.y);
  key = min(soft(shD, P, N, 0., .24), soft(shS, P, N, .7, .26)); ao = aC.a * crowd(P, N, me); rk = behind(P + N * .06) * smoothstep(.12, .55, aC.a); col = vec4(aC.rgb * aC.rgb, 1.); k = shells > 0. ? (float(gl_InstanceID) + 1.) / shells : 0.;
  if(shells > 0.){ P += (N * k + (drift + vec3(0., -.18, 0.)) * k * k) * nap * fz; if(fz < .02) P = vec3(0., -99., 0.); }
  gl_Position = VP * vec4(P, 1.);
}`;
const FCOM = HEAD + LIGHT + `
uniform sampler2D env0, env1; uniform vec2 lampU; layout(location=0) out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec4 film(vec3 c, float a){ return vec4((log2(max(c, vec3(.001))) + 10.) / 16., a); }
vec2 sph(vec3 d){ return vec2(atan(d.x, -d.z) / 6.28318 + .5, .5 - asin(clamp(d.y, -1., 1.)) / 3.14159); }
vec3 mirror(vec3 d, float r){ return mix(textureLod(env0, sph(d), 0.).rgb, textureLod(env1, sph(d), 0.).rgb, smoothstep(.12, .55, r)); }
float lamp(vec3 P, vec3 d, float r){ vec3 n = -keyDir, x = normalize(cross(vec3(0., 1., 0.), n)), y = cross(n, x); float t = dot(keyPos - P, n) / min(dot(d, n), -1e-3); if(dot(d, n) > -.02) return 0.; vec3 h = P + d * t - keyPos; float b = .3 + r * 9.; return smoothstep(b, -b, abs(dot(h, x)) - 4.5) * smoothstep(b, -b, abs(dot(h, y)) - 3.) / (1. + r * r * 6.); }
float dots(vec3 P, vec3 d, float r){ float o = 0., b = .012 + r * .5; const vec3 L[4] = vec3[4](vec3(9.5, 9., 12.), vec3(4.2, 12.5, 11.), vec3(.6, 12.8, 11.), vec3(10.5, 3.2, 13.)); for(int i = 0; i < 4; i++){ float c = acos(clamp(dot(d, normalize(L[i] - P)), -1., 1.)); o += smoothstep(b, -b, c - (i == 3 ? .10 : .062)) * (i == 3 ? .55 : 1.); } return o / (1. + r * r * 60.); }   // the smaller lamps hanging from the grid, seen only where something shines
vec3 back(vec3 P, vec3 n, vec3 v, float r){ vec3 h = normalize(rimDir + v); float s = mix(420., 6., sqrt(r)); return rimCol * pow(max(dot(n, h), 0.), s) * (s + 8.) * .02 * step(0., dot(n, rimDir)); }
vec3 bounce(float a, vec3 c){ vec3 x = 2.0404 * c - .3324, y = -4.7951 * c + .6417, z = 2.7552 * c + .6903; return max(vec3(a), ((a * x + y) * a + z) * a); }
`;
const FMESH = FCOM + `
in vec3 P, N, R, RN; in vec4 col; in float ao, key, st, k, fz, rk; flat in int mt; uniform sampler2DArray cloth, dye; uniform sampler2D pal; uniform vec4 m0[16], m1[16], m2[16]; uniform float shells; uniform vec3 mouthLight;
void main(){
  vec3 n = normalize(N), v = normalize(eye - P); if(shells == 0. && !gl_FrontFacing) n = -n; vec4 a = m0[mt], b = m1[mt], c2 = m2[mt]; vec3 base; float lay = a.x, bump = a.z, h = 1., lum = 1.; bool fleece = b.w > 1.5 && b.w < 2.5;
  // which way the cloth was laid here
  vec3 rx = dFdx(R), ry = dFdy(R), w = abs(RN); w = pow(w, vec3(6.)); w /= w.x + w.y + w.z; float r = hash(floor(R.xy * 900.) + floor(R.z * 900.)); vec2 uv, gx, gy; float s = a.y;
  if(r < w.z){ uv = vec2(R.x, -R.y); gx = vec2(rx.x, -rx.y); gy = vec2(ry.x, -ry.y); } else if(r < w.z + w.x){ uv = vec2(-R.z, -R.y); gx = vec2(-rx.z, -rx.y); gy = vec2(-ry.z, -ry.y); } else { uv = vec2(-R.z, -R.x); gx = vec2(-rx.z, -rx.x); gy = vec2(-ry.z, -ry.x); }
  uv *= s; gx *= s; gy *= s; vec4 t = vec4(.5, .5, .5, .577); if(lay >= 0.) t = textureGrad(cloth, vec3(uv, lay), gx, gy); h = t.b; lum = t.a * t.a * 3.;
  float inn = fleece ? st : 0.; if(shells > 0.){ if(inn > .45) discard; float cut = h * 1.12 + .03 - k; float al = smoothstep(-.02, .16, cut) * (1. - k * .35); if(al < .02) discard; vec3 c = col.rgb; float nv = max(dot(n, v), 0.), nl = dot(n, normalize(keyPos - P)); c *= (.80 + .42 * k) * mix(1., lum, .35); c = mix(c, vec3(max(c.r, max(c.g, c.b))), .10 * k);
    vec3 dl = keyPos - P; float fall = 197. / dot(dl, dl); vec3 A = bounce(ao, c); vec3 L = sky(n) * A + keyCol * fall * key * clamp((nl + .22) / 1.22, 0., 1.) * mix(1., .75 + .5 * k, .6); L += (sky(-v) * .10 * ao + keyCol * key * .16 * smoothstep(-.4, .5, nl)) * pow(1. - nv, 2.5); float rl = dot(n, rimDir); L += rimCol * rk * (clamp((rl + .30) / 1.30, 0., 1.) * mix(.55, 1.15, k) + smoothstep(-.35, .35, rl) * pow(1. - nv, 3.) * 1.6 * k); o = film(c * L, al); return; }
  if(b.w > .5 && b.w < 2.5){ base = col.rgb * (fleece ? .86 * mix(1., lum, .95) : pow(lum, a.w)); float e = max(fwidth(inn), .001); base = mix(base, vec3(.34, .016, .028) * (.25 + .75 * smoothstep(-.18, .5, R.z)) * mix(1., lum, .5), fleece ? smoothstep(-.7, .7, (inn - .5) / e) : 0.); }
  else if(b.w > 2.5 && b.w < 3.5) base = textureGrad(dye, vec3(uv, c2.a), gx, gy).rgb;
  else { float y = (float(mt) + .5) / 16., q = st, d = min(fwidth(st), .5); base = vec3(0.); for(int i = 0; i < 4; i++){ vec3 e = textureLod(pal, vec2(fract(q + d * (float(i) - 1.5) * .3), y), 0.).rgb; base += e * e; } base *= .25; if(lay >= 0.) base *= pow(max(lum, .02), a.w); }
  if(lay >= 0.){ vec2 g = (t.rg - .5) * 200. * bump; vec3 px = dFdx(P), py = dFdy(P), r1 = cross(py, n), r2 = cross(n, px); float det = dot(px, r1); vec3 gr = sign(det) * (dot(g, gx) * r1 + dot(g, gy) * r2); n = normalize(abs(det) * n - gr); }
  float met = c2.b > 9. ? 1. : 0.; vec3 dl = keyPos - P; float fall = 197. / dot(dl, dl); dl = normalize(dl); float nl = dot(n, dl), n0 = dot(normalize(N), dl), nv = max(dot(n, v), .001), wrap = b.z; float ks = key; vec3 rf = reflect(-v, n); float fr = pow(1. - nv, 5.);
  vec3 A = bounce(ao * mix(1., .55 + .45 * h, step(0., lay) * .8), base); vec3 L = sky(n) * A + keyCol * fall * ks * clamp((nl + wrap) / (1. + wrap), 0., 1.) * mix(vec3(1.), pow(vec3(1.), vec3(1.)), 1.);
  L += rimCol * rk * clamp((dot(n, rimDir) + wrap * .5) / (1. + wrap * .5), 0., 1.); float edge = clamp(1. - abs(n0) * 3., 0., 1.) * wrap; vec3 cc = base * L * (1. + edge * vec3(.35, .02, -.05)); cc += base * (sky(n) * ao + keyCol * ks * max(nl, 0.)) * pow(1. - nv, 3.) * (.3 + wrap);     // the bloom of cloth seen edge-on
  float f0 = .08 * b.y, gl = mix(f0, 1., fr) * (1. - b.x * .85); float occ = clamp(ao * 1.6 - .1, 0., 1.) * smoothstep(-.35, .15, dot(rf, n)); vec3 sp = mirror(rf, b.x) * occ + keyCol * 11. * (lamp(P, rf, b.x) * ks + dots(P, rf, b.x) * .75 * step(b.x, .4) * occ) + back(P, n, v, b.x) * rk;
  if(met > .5) cc = base * sp * 1.25; else cc = cc * (1. - gl) + sp * gl; o = film(cc, 1.);
}`;
const VHAIR = HEAD + STRAND + LIGHT + `
uniform mat4 VP; uniform vec2 self; out vec3 P, S, T, C; out vec2 uv; out float ao, key, rk; flat out float kind;
void main(){
  int i = gl_VertexID / 2; float sd = float(gl_VertexID % 2) * 2. - 1., u = float(i) / float(knots - 1); mat4 B = bone[int(aK.x)]; vec4 g = knot(i); vec3 r = knot(0).xyz, a = (B * vec4(bent(knot(i - 1).xyz, r, max(u - 1. / float(knots - 1), 0.)), 1.)).xyz, b = (B * vec4(bent(knot(i + 1).xyz, r, min(u + 1. / float(knots - 1), 1.)), 1.)).xyz; P = (B * vec4(bent(g.xyz, r, u), 1.)).xyz; T = normalize(b - a + 1e-5); vec3 v = normalize(eye - P); S = normalize(cross(T, v) + 1e-5); vec3 n = normalize(mix(cross(S, T), mat3(B) * normalize(r - vec3(0., .1, -.05)), .5));
  float hw = aH.a * .064; kind = aK.y; key = min(soft(shD, P + n * .03, n, 0., .20), soft(shS, P, n, .7, .26)); ao = g.w * (aK.y > .5 ? 1. : crowd(P, n, int(self.x))); rk = behind(P + n * .05) * mix(.35, 1., ao); C = aH.rgb * aH.rgb; float f = float(gl_InstanceID % 8); uv = vec2((f + .5 + sd * .496 * (gl_InstanceID % 3 == 0 ? -1. : 1.)) / 8., 1. - u); P += S * sd * hw; S *= sd; gl_Position = VP * vec4(P, 1.);
}`;
const FHAIR = FCOM + `
in vec3 P, S, T, C; in vec2 uv; in float ao, key, rk; flat in float kind; uniform sampler2D yarn;
void main(){
  vec2 q = texture(yarn, uv).rg; float tv = dot(normalize(T), normalize(eye - P)), al = kind > 1.5 ? .62 * pow(max(1. - tv * tv, 0.), 2.5) : kind > .5 ? 1. : q.g, lum = kind > .5 ? 1. : q.r * q.r * 3.; if(kind < 1.5) al = smoothstep(.04, .62, al); if(al < .06) discard;
  float u = clamp(length(S) , 0., 1.) * .92; vec3 v = normalize(eye - P), s = S, t = normalize(T), f = normalize(cross(s, t) * sign(dot(cross(s, t), v))), n = normalize(f * sqrt(max(1. - u * u, .05)) + normalize(s + 1e-5) * u), l = normalize(keyPos - P); float nl = dot(n, l), fall = 197. / dot(keyPos - P, keyPos - P);
  vec3 b = C * mix(1., lum, .9), A = bounce(ao, C); vec3 L = sky(n) * A + keyCol * fall * key * mix(.45, 1., ao) * clamp((nl + .3) / 1.3, 0., 1.); float tl = dot(t, l), sp = pow(max(1. - tl * tl, 0.), 6.) * .05 * ao; vec3 c = b * L + keyCol * key * sp * max(nl, 0.); c += b * keyCol * key * pow(1. - max(dot(f, v), 0.), 2.) * .3; float rl = dot(n, rimDir), rt = dot(t, rimDir); c += rimCol * rk * (b * clamp((rl + .35) / 1.35, 0., 1.) * 1.1 + mix(b, vec3(.25), .5) * pow(max(1. - rt * rt, 0.), 4.) * smoothstep(-.2, .5, rl) * .35); o = film(c, al);
}`;
const VSET = HEAD + LIGHT + `
layout(location=0) in vec3 aP; layout(location=1) in vec2 aU; layout(location=2) in vec3 aN; uniform mat4 VP; out vec3 P, N; out vec2 uv; void main(){ P = aP * 16.; N = aN; uv = vec2(aU.x, 1. - aU.y); gl_Position = VP * vec4(P, 1.); }`;
const FSET = FCOM + `
in vec3 P, N; in vec2 uv; uniform sampler2D lit, sun;
void main(){ vec3 c = texture(lit, uv).rgb; c = pow(c, vec3(2.2)) * 2.; float f = texture(sun, uv).r, n = hash(gl_FragCoord.xy) * 6.283; vec3 g = normalize(N); float s = soft(shD, P, g, n, .26), a = crowd(P, g, -1); c *= mix(1., s, hard * (.72 + .28 * f) * smoothstep(-.05, .35, dot(g, keyDir))) * mix(1., a, .75); o = film(c, 1.); }`;
const VSOFT = HEAD + LIGHT + `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aC; uniform mat4 VP; out vec3 c; void main(){ vec3 P = aP * 16.; float s = soft(shD, P, vec3(0.), 0., .3); c = pow(aC, vec3(2.2)) * 2. * (.34 + .66 * s); gl_Position = VP * vec4(P, 1.); }`;
const FSOFT = HEAD + `
in vec3 c; layout(location=0) out vec4 o; void main(){ o = vec4((log2(max(c, vec3(.001))) + 10.) / 16., 1.); }`;
const DSKIN = HEAD + SKIN + `uniform mat4 VP; void main(){ gl_Position = VP * skin() * vec4(aP.xyz * 4., 1.); }`;
const DHAIR = HEAD + STRAND + `uniform mat4 VP; uniform vec3 keyDir; void main(){ int i = gl_VertexID / 2; float sd = float(gl_VertexID % 2) * 2. - 1., u = float(i) / float(knots - 1); mat4 B = bone[int(aK.x)]; vec3 r = knot(0).xyz, P = (B * vec4(bent(knot(i).xyz, r, u), 1.)).xyz, Q = (B * vec4(bent(knot(i + 1).xyz, r, u), 1.)).xyz; P += normalize(cross(Q - P + 1e-5, keyDir)) * sd * aH.a * .064 * .6; gl_Position = VP * vec4(P, 1.); }`;
const DSET = HEAD + `layout(location=0) in vec3 aP; uniform mat4 VP; void main(){ gl_Position = VP * vec4(aP * 16., 1.); }`;
const NONE = HEAD + `void main(){}`;
// The rods: spring steel, bent into the palm, bound on with waxed thread, and running down through the floor to whoever is below. ring: [distance down from the palm, how thick, what it is made of]; past the first unit the distance is a share of the way to the floor
const RODR = .0150, WRAP = [.021, .024, .0225, .0245, .022, .024, .0215];
export const RINGS = [...[0, .05, .09, .13, .17, .21, .247].map(s => [s, RODR, 0]), ...WRAP.map((r, i) => [.251 + i * .024, r, 1]), ...[.40, .5, .7, 1, 1.12, 1.25, 1.4, 1.55, 1.7, 1.85, 2].map(s => [s, RODR, 0])];
const NR = RINGS.length, RODV = (NR - 1) * 60;
const RODHEAD = `uniform vec3 pt[${NR}]; const vec3 ring[${NR}] = vec3[${NR}](${RINGS.map(r => `vec3(${r.map(v => v.toFixed(4)).join(',')})`).join(',')});
void tube(out vec3 P, out vec3 N, out vec3 T, out vec3 q, out float a, float least){ int s = gl_VertexID / 60, k = gl_VertexID % 60, c = k / 6, m = k % 6; int e = (m == 1 || m == 2 || m == 4) ? 1 : 0, f = (m == 2 || m == 4 || m == 5) ? 1 : 0; int i = s + e; a = float(c + f) * .6283185; vec3 r = ring[i]; T = normalize(pt[min(i + 1, ${NR - 1})] - pt[max(i - 1, 0)] + vec3(0., 1e-5, 0.)); vec3 x = normalize(cross(T, vec3(.05, .1, 1.))), y = cross(T, x); N = x * cos(a) + y * sin(a); P = pt[i] + N * max(r.y, least); q = vec3(r.x, r.y, ring[s].z); }
`;
const VROD = HEAD + LIGHT + RODHEAD + `uniform mat4 VP; out vec3 P, N, T, q; out float a, key, ao; void main(){ tube(P, N, T, q, a, 0.); key = min(soft(shD, P + N * .03, N, 0., .16), soft(shS, P, N, .7, .26)); ao = crowd(P, N, -1); gl_Position = VP * vec4(P, 1.); }`;
const FROD = FCOM + `in vec3 P, N, T, q; in float a, key, ao; uniform float seed;
void main(){ vec3 n = normalize(N), v = normalize(eye - P), t = normalize(T), l = keyPos - P; float fall = 197. / dot(l, l); l = normalize(l); vec3 base = vec3(.34, .33, .315); float rough = .24, spec = 1., met = 1.; float px = fwidth(q.x), wear = hash(vec2(floor(q.x * 9.), seed)), fine = mix(.5, hash(vec2(floor(q.x * 420.), floor(a * 5.) + seed)), smoothstep(.004, .001, px));
  if(q.z > .5){ float w = fract(q.x * 88. + a * .159); n = normalize(n + t * (w - .5) * 1.1); base = vec3(.62, .54, .40) * (.55 + .45 * sin(w * 3.1416)); rough = .8; spec = .3; met = 0.; }                 // waxed thread
  else { float rust = smoothstep(.80, 1., wear) * .35 * smoothstep(.2, .6, fine); base = mix(base * (.86 + .22 * fine), vec3(.17, .075, .032), rust); rough = mix(.20 + .16 * wear, .75, rust); n = normalize(n + t * (fine - .5) * .05); }
  float wa = min(fwidth(a), 2.2), fr = 0.; vec3 L = vec3(0.), sp = vec3(0.), sd = cross(t, n);                                   // a rod is thinner than a few pixels: average the shine across it
  for(int i = 0; i < 5; i++){ float w = (float(i) - 2.) / 5. * wa; vec3 m = n * cos(w) + sd * sin(w); float nv = max(dot(m, v), .001), f = pow(1. - nv, 5.); vec3 rf = reflect(-v, m); fr += f * .2; L += (sky(m) * ao + keyCol * fall * key * max(dot(m, l), 0.)) * .2; sp += (mirror(rf, rough) * ao * 1.15 + keyCol * 11. * (lamp(P, rf, rough) * key + dots(P, rf, rough) * .5) + back(P, m, v, rough)) * .2; }
  vec3 c = met > .5 ? sp * mix(base, vec3(1.), fr) * 1.15 + base * L * .10 : base * L + sp * mix(.04, 1., fr) * spec * (1. - rough * .8); o = film(c, 1.); }`;
const DROD = HEAD + RODHEAD + `uniform mat4 VP; void main(){ vec3 P, N, T, q; float a; tube(P, N, T, q, a, .019); gl_Position = VP * vec4(P, 1.); }`;
const VMOVER = HEAD + RODHEAD + `uniform mat4 VP; uniform vec3 p0[${NR}]; out vec4 c, q; void main(){ vec3 P, N, T, w; float a; tube(P, N, T, w, a, .035); int s = gl_VertexID / 60, m = gl_VertexID % 6; int i = s + ((m == 1 || m == 2 || m == 4) ? 1 : 0); c = VP * vec4(P, 1.); q = VP * vec4(P - pt[i] + p0[i], 1.); gl_Position = c; }`;
// where every thread was a moment ago: a camera shutter stays open while a hand moves
const VMOVE = HEAD + SKIN + `uniform mat4 VP, was[${NB}]; out vec4 c, q; void main(){ vec4 p = vec4(aP.xyz * 4., 1.); mat4 W = was[int(aB.x)] * aW.x + was[int(aB.y)] * aW.y + was[int(aB.z)] * aW.z + was[int(aB.w)] * aW.w; c = VP * skin() * p; q = VP * W * p; gl_Position = c; }`;
const VMOVEH = HEAD + STRAND + `uniform mat4 VP, was[${NB}]; uniform vec3 lag0; out vec4 c, q; void main(){ int i = min(gl_VertexID / 2 * 4, knots - 1); float sd = float(gl_VertexID % 2) * 2. - 1., u = float(i) / float(knots - 1); int b = int(aK.x); vec3 g = knot(i).xyz, r = knot(0).xyz, d = g - r, w = lag0 * u * (aK.y > .5 ? 0. : 1.), x = cross(w, d); c = VP * bone[b] * vec4(bent(g, r, u), 1.); q = VP * was[b] * vec4(r + d + x + .5 * cross(w, x), 1.); gl_Position = c; gl_Position.x += sd * aH.a * .064 * VP[0][0] * 1.6; }`;
const FMOVE = HEAD + `in vec4 c, q; uniform vec2 open; layout(location=0) out vec4 o; void main(){ vec2 v = (c.xy / c.w - q.xy / q.w) * open; float l = length(v); v *= min(1., .06 / max(l, 1e-5)); o = vec4(sign(v) * sqrt(abs(v) / .06) * .5 + .5, 0., 1.); }`;
const FHOLD = HEAD + `layout(location=0) out vec4 o; void main(){ o = vec4(.5, .5, 0., 1.); }`;
const VPOST = `#version 300 es
out vec2 uv; void main(){ uv = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(uv * 2. - 1., 0., 1.); }`;
const FDOF = HEAD + `
in vec2 uv; layout(location=0) out vec4 o; uniform sampler2D tex, dep; uniform vec2 px, nf; uniform float focus, lens;
float dist(vec2 u){ float z = textureLod(dep, u, 0.).r * 2. - 1.; return 2. * nf.x * nf.y / (nf.y + nf.x - z * (nf.y - nf.x)); }
float coc(float d){ return clamp(abs(1. / d - 1. / focus) * lens, 0., 26.); }
void main(){
  float d = dist(uv), c = coc(d), m = c; for(int i = 0; i < 6; i++){ float a = float(i) * 1.0472; float e = dist(uv + vec2(cos(a), sin(a)) * 9. * px); if(e < d) m = max(m, min(coc(e), 26.)); } vec3 s = exp2(textureLod(tex, uv, 0.).rgb * 16. - 10.); float w = 1.; float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283;
  if(m > .6) for(int i = 0; i < 28; i++){ float f = (float(i) + .5) / 28., r = sqrt(f) * m, a = float(i) * 2.39996 + n; vec2 q = uv + vec2(cos(a), sin(a)) * r * px; float e = dist(q), k = e > d + .4 ? min(coc(e), c) : coc(e); float ww = smoothstep(r - 1.2, r + .6, k); vec3 t = exp2(textureLod(tex, q, 0.).rgb * 16. - 10.); ww *= 1. + 1.2 * min(max(t.r, max(t.g, t.b)), 3.); s += t * ww; w += ww; } s /= w; o = vec4((log2(max(s, vec3(.001))) + 10.) / 16., 1.);
}`;
const FPOST = HEAD + `
in vec2 uv; layout(location=0) out vec4 o; uniform sampler2D tex, lut, mov; uniform vec2 res, mpx; uniform float t, grain, dim;
vec3 dev(vec3 c){ c = clamp(c, 0., 1.) * 31.; float b = floor(c.b), f = c.b - b; vec2 p = vec2((c.r + .5) / 1024., (c.g + .5) / 32.); return mix(texture(lut, p + vec2(b / 32., 0.)).rgb, texture(lut, p + vec2(min(b + 1., 31.) / 32., 0.)).rgb, f); }
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 c = uv - .5; float r = dot(c, c); vec2 s = c * r * .003; vec3 k = vec3(texture(tex, uv + s).r, texture(tex, uv).g, texture(tex, uv - s).b);
  vec2 v = vec2(0.); float vl = 0.; for(int i = 0; i < 5; i++){ vec2 d = i == 0 ? vec2(0.) : vec2(i < 3 ? float(i) * 2. - 3. : 0., i < 3 ? 0. : float(i) * 2. - 7.) * 1.5; vec2 m = texture(mov, uv + d * mpx).rg * 2. - 1.; m = sign(m) * m * m * .06; float l = dot(m, m); if(l > vl * 1.3){ v = m; vl = l; } }
  if(length(v * res) > 1.2){ vec3 a = exp2(k * 16.); float n = h(gl_FragCoord.xy * .013 + t) - .5; for(int i = 0; i < 10; i++) a += exp2(texture(tex, uv + v * .5 * ((float(i) + .5 + n) / 10. - .5)).rgb * 16.); k = log2(a / 11.) / 16.; }
  k = dev(k);
  k = mix(vec3(dot(k, vec3(.3, .59, .11))), k, 1.14); k = pow(max(k, 0.), vec3(.88)) * 1.07; k *= 1. - r * .26; k = mix(k, vec3(.035, .055, .05), dim); vec2 g = floor(uv * res / 1.4); float n = h(g + t) + h(g * 1.7 + t * 2.1) - 1.; k += n * grain * (.35 + .65 * (1. - k)); o = vec4(k, 1.);
}`;
export async function unpack(s) { const b = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); }
export class Stage {
  constructor(cv, D) {
    this.cv = cv; this.D = D; const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('webgl2');
    this.eye = [.2, 4.35, 17]; this.yaw = 0; this.pitch = 0; this.focus = 16.3; this.lens = 260; this.shutter = 1 / 55; this.dim = 0; this.grain = .03; this.shells = 12; this.taps = 10; this.foc = D.look.foc; this.rods = []; this.rim = [2.3, 2.5, 2.8]; this.boot();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.boot(); this.lost = false; });
  }
  prog(v, f) { const g = this.g, p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); } g.linkProgram(p); this.made.push([p, v, f]); return p; }
  settle(p) { const g = this.g; if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error('shader: ' + g.getProgramInfoLog(p) + g.getAttachedShaders(p).map(s => g.getShaderInfoLog(s)).join('')); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = g.getUniformLocation(p, a); } return { p, u }; }
  boot() {
    const g = this.g, D = this.D; this.made = []; this.size = ''; const Q = { mesh: [VMESH, FMESH], hair: [VHAIR, FHAIR], set: [VSET, FSET], soft: [VSOFT, FSOFT], dskin: [DSKIN, NONE], dhair: [DHAIR, NONE], dset: [DSET, NONE], rod: [VROD, FROD], drod: [DROD, NONE], mover: [VMOVER, FMOVE], dof: [VPOST, FDOF], post: [VPOST, FPOST], move: [VMOVE, FMOVE], moveh: [VMOVEH, FMOVE], hold: [DSET, FHOLD] }; this.X = {}; for (const k in Q) this.X[k] = this.prog(...Q[k]); for (const k in Q) this.X[k] = this.settle(this.X[k]);
    const buf = (t, d) => { const b = g.createBuffer(); g.bindBuffer(t, b); g.bufferData(t, d, g.STATIC_DRAW); return b; }, tex = (im, o = {}) => { const t = g.createTexture(), T = g.TEXTURE_2D; g.bindTexture(T, t); g.texImage2D(T, 0, o.i || g.RGBA8, o.f || g.RGBA, o.t || g.UNSIGNED_BYTE, im); if (o.mip) g.generateMipmap(T); g.texParameteri(T, g.TEXTURE_MIN_FILTER, o.mip ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR); g.texParameteri(T, g.TEXTURE_MAG_FILTER, g.LINEAR); g.texParameteri(T, g.TEXTURE_WRAP_S, o.wrap ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(T, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (o.mip && this.an) g.texParameterf(T, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
    const data = (w, h, i, f, t, d, filt, wrap) => { const x = g.createTexture(), T = g.TEXTURE_2D; g.bindTexture(T, x); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texImage2D(T, 0, i, w, h, 0, f, t, d); g.texParameteri(T, g.TEXTURE_MIN_FILTER, filt); g.texParameteri(T, g.TEXTURE_MAG_FILTER, filt); g.texParameteri(T, g.TEXTURE_WRAP_S, wrap || g.CLAMP_TO_EDGE); g.texParameteri(T, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); return x; }; this.data = data;
    this.an = g.getExtension('EXT_texture_filter_anisotropic'); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    // cloth: slope, slope, height, weave
    const roll = (L, n, i) => { const t = g.createTexture(), T = g.TEXTURE_2D_ARRAY; g.bindTexture(T, t); g.texStorage3D(T, Math.log2(n) + 1, i, n, n, L.length); L.forEach((d, k) => g.texSubImage3D(T, 0, 0, 0, k, n, n, 1, g.RGBA, g.UNSIGNED_BYTE, d)); g.generateMipmap(T); g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(T, g.TEXTURE_WRAP_S, g.REPEAT); g.texParameteri(T, g.TEXTURE_WRAP_T, g.REPEAT); if (this.an) g.texParameterf(T, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; };
    this.cloth = roll(D.cloth.map(c => c.px), D.cloth[0].n, g.RGBA8); this.dye = roll(D.dye.map(c => c.px), D.dye[0].n, g.SRGB8_ALPHA8); this.lut = tex(D.lut); this.lit = tex(D.lit, { mip: 1 }); this.sun = tex(D.sun, { mip: 1 }); this.env = D.env.map(e => data(e.w, e.h, g.RGB16F, g.RGB, g.HALF_FLOAT, e.px, g.LINEAR, g.REPEAT));
    const vao = f => { const a = g.createVertexArray(); g.bindVertexArray(a); f(); g.bindVertexArray(null); return a; }, at = (i, n, t, norm, st, off) => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, n, t, norm, st, off); };
    this.S = { n: D.set.n, a: vao(() => { buf(g.ARRAY_BUFFER, D.set.v); at(0, 3, g.SHORT, true, 16, 0); at(1, 2, g.UNSIGNED_SHORT, true, 16, 8); at(2, 3, g.BYTE, true, 16, 12); buf(g.ELEMENT_ARRAY_BUFFER, D.set.i); }) };
    this.F = { n: D.soft.n, a: vao(() => { buf(g.ARRAY_BUFFER, D.soft.v); at(0, 3, g.SHORT, true, 12, 0); at(1, 3, g.UNSIGNED_BYTE, true, 12, 8); buf(g.ELEMENT_ARRAY_BUFFER, D.soft.i); }) }; this.none = g.createVertexArray();
    this.P = {}; for (const n in D.pup) { const d = D.pup[n], p = this.P[n] = { d, n: d.tris * 3, fur: d.fur, big: d.i.BYTES_PER_ELEMENT === 4 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT };
      p.a = vao(() => { buf(g.ARRAY_BUFFER, d.v); at(0, 4, g.SHORT, true, 32, 0); at(1, 4, g.SHORT, true, 32, 8); at(2, 3, g.BYTE, true, 32, 16); at(3, 1, g.UNSIGNED_BYTE, false, 32, 19); at(4, 4, g.UNSIGNED_BYTE, true, 32, 20); at(5, 4, g.UNSIGNED_BYTE, false, 32, 24); at(6, 4, g.UNSIGNED_BYTE, true, 32, 28); buf(g.ELEMENT_ARRAY_BUFFER, d.i); });
      p.h = vao(() => { buf(g.ARRAY_BUFFER, d.hc); at(0, 4, g.UNSIGNED_BYTE, true, 4, 0); g.vertexAttribDivisor(0, 1); buf(g.ARRAY_BUFFER, d.hb); at(1, 2, g.UNSIGNED_BYTE, false, 2, 0); g.vertexAttribDivisor(1, 1); }); p.guide = data(d.knots, d.strands, g.RGBA16I, g.RGBA_INTEGER, g.SHORT, d.hs, g.NEAREST); p.yarn = (() => { const t = g.createTexture(), T = g.TEXTURE_2D, y = d.yarn; g.bindTexture(T, t); g.texImage2D(T, 0, g.RGBA8, y.w, y.h, 0, g.RGBA, g.UNSIGNED_BYTE, y.px); g.generateMipmap(T); g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(T, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(T, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (this.an) g.texParameterf(T, this.an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; })(); p.pal = data(1024, 16, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, d.pal, g.NEAREST, g.REPEAT); }
    // the key light looks at the steps from the upper left
    const L = D.look, kp = LAMP, c = [.2, 3.0, -1.2], z = V.norm(V.sub(kp, c)), x = V.norm(V.cross([0, 1, 0], z)), y = V.cross(z, x), W = 8.6, H = 6.6, far = 20; this.keyDir = V.norm(V.sub([.2, 3.72, 0], kp)).map(v => -v); this.LM = new Float32Array([x[0] / W, y[0] / H, -z[0] * 2 / far, 0, x[1] / W, y[1] / H, -z[1] * 2 / far, 0, x[2] / W, y[2] / H, -z[2] * 2 / far, 0, -V.dot(x, c) / W, -V.dot(y, c) / H, V.dot(z, c) * 2 / far, 1]);
    const dep = () => { const t = data(NS, NS, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, null, g.NEAREST), f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, t, 0); g.drawBuffers([g.NONE]); g.readBuffer(g.NONE); return { t, f }; }; this.sd = dep(); this.ss = dep(); this.lit0 = false; this.was = {}; g.bindFramebuffer(g.FRAMEBUFFER, null);
  }
  resize(max) {
    const r = this.cv.getBoundingClientRect(), kk = Math.min(devicePixelRatio || 1, max || 2) * Math.min(1, max || 1), k0 = Math.sqrt(3.2e6 / Math.max(1, r.width * r.height)), k = Math.min(kk, Math.max(k0, .5)), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k)); if (this.size === w + 'x' + h) return; this.size = w + 'x' + h; this.cv.width = w; this.cv.height = h; const g = this.g, ms = Math.min(4, g.getParameter(g.MAX_SAMPLES)); for (const o of this.old || []) o();
    const rb = f => { const b = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, b); g.renderbufferStorageMultisample(g.RENDERBUFFER, ms, f, w, h); return b; }, T = (i, f, t, F) => this.data(w, h, i, f, t, null, F); const c = rb(g.RGB10_A2), d = rb(g.DEPTH_COMPONENT24), ct = T(g.RGB10_A2, g.RGBA, g.UNSIGNED_INT_2_10_10_10_REV, g.LINEAR), dt = T(g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, g.NEAREST), bt = T(g.RGB10_A2, g.RGBA, g.UNSIGNED_INT_2_10_10_10_REV, g.LINEAR); const fb = f => { const b = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, b); f(); return b; };
    this.ms = fb(() => { g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, c); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); }); this.rs = fb(() => { g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, ct, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, dt, 0); }); this.bl = fb(() => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, bt, 0)); const mw = this.mw = Math.max(2, w >> 2), mh = this.mh = Math.max(2, h >> 2), mt = this.data(mw, mh, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, null, g.LINEAR), md = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, md); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT24, mw, mh); this.mv = fb(() => { g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, mt, 0); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, md); }); Object.assign(this, { ct, dt, bt, mt }); this.old = [() => { g.deleteRenderbuffer(md); g.deleteFramebuffer(this.mv); for (const t of [ct, dt, bt, mt]) g.deleteTexture(t); for (const b of [c, d]) g.deleteRenderbuffer(b); for (const f of [this.ms, this.rs, this.bl]) g.deleteFramebuffer(f); }];
  }
  fit(cw, ch) { const w = 2400, h = 1350, s = Math.max(cw / w, ch / h) * 1.05; return { w: cw / s, h: ch / s, s }; } // how much of the 2400x1350 frame the window shows
  aim(view) { // camera matrices; view in frame pixels, foc in the same
    const [a, b] = [this.yaw, this.pitch], f = [Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)], r = V.norm(V.cross(f, [0, 1, 0])), u = V.cross(r, f), e = this.eye, N = 1.2, F = 60, sx = 2 * this.foc / view.w, sy = 2 * this.foc / view.h; this.nf = [N, F]; this.view = view; this.R = [r, u, f];
    const W = new Float32Array([r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -V.dot(r, e), -V.dot(u, e), V.dot(f, e), 1]), P = new Float32Array([sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, -(F + N) / (F - N), -1, 0, 0, -2 * F * N / (F - N), 0]); this.VP = M.mul(P, W);
  }
  at(p, cw, ch) { const m = this.VP, x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], w = Math.max(m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15], .5); return [(x / w * .5 + .5) * cw, (.5 - y / w * .5) * ch, w]; } // world -> css pixels, distance
  bind(u, i, t, T) { const g = this.g; if (u === undefined) return; g.activeTexture(g.TEXTURE0 + i); g.bindTexture(T || g.TEXTURE_2D, t); g.uniform1i(u, i); }
  light(u, L) { const g = this.g, D = this.D.look; g.uniform3fv(u.eye, this.eye); g.uniform3fv(u.keyPos, LAMP); g.uniform3fv(u.keyCol, D.key.map(v => v * 1.34)); g.uniform1f(u.hard, .86); g.uniform3fv(u.keyDir, this.keyDir); g.uniform3fv(u.rimDir, RIM); g.uniform3fv(u.rimCol, this.rim); g.uniformMatrix4fv(u.lightM, false, this.LM); g.uniform4fv(u.ball, L.balls); g.uniform1i(u.taps, this.taps); this.bind(u.shD, 0, this.sd.t); this.bind(u.shS, 1, this.ss.t); this.bind(u.env0, 2, this.env[0]); this.bind(u.env1, 3, this.env[1]); g.uniformMatrix4fv(u.VP, false, this.VP); }
  draw(who, t) { // who: [{name, bones, lag, drift}]
    if (this.lost) return; const g = this.g, X = this.X, L = { balls: new Float32Array(48) }; who.forEach((w, i) => { L.balls.set(w.balls, i * 8); }); const use = x => { g.useProgram(x.p); return x.u; };
    g.enable(g.DEPTH_TEST); g.depthMask(true); g.disable(g.BLEND); g.disable(g.CULL_FACE); g.viewport(0, 0, NS, NS); g.enable(g.POLYGON_OFFSET_FILL); g.polygonOffset(1.5, 3);
    if (!this.lit0) { this.lit0 = true; g.bindFramebuffer(g.FRAMEBUFFER, this.ss.f); g.clear(g.DEPTH_BUFFER_BIT); const u = use(X.dset); g.uniformMatrix4fv(u.VP, false, this.LM); g.bindVertexArray(this.S.a); g.drawElements(g.TRIANGLES, this.S.n, g.UNSIGNED_INT, 0); }
    g.bindFramebuffer(g.FRAMEBUFFER, this.sd.f); g.clear(g.DEPTH_BUFFER_BIT); let u = use(X.dskin); g.uniformMatrix4fv(u.VP, false, this.LM); for (const w of who) { const p = this.P[w.name]; g.uniformMatrix4fv(u.bone, false, w.bones); g.bindVertexArray(p.a); g.drawElements(g.TRIANGLES, p.n, p.big, 0); }
    u = use(X.dhair); g.uniformMatrix4fv(u.VP, false, this.LM); g.uniform3fv(u.keyDir, this.keyDir); for (const w of who) { const p = this.P[w.name]; g.uniformMatrix4fv(u.bone, false, w.bones); g.uniform3fv(u.lag, w.lag); g.uniform1i(u.knots, p.d.knots); this.bind(u.guide, 0, p.guide); g.bindVertexArray(p.h); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, p.d.knots * 2, p.d.strands); }
    if (this.rods.length) { u = use(X.drod); g.uniformMatrix4fv(u.VP, false, this.LM); g.bindVertexArray(this.none); for (const r of this.rods) { g.uniform3fv(u.pt, r); g.drawArrays(g.TRIANGLES, 0, RODV); } }
    g.disable(g.POLYGON_OFFSET_FILL); g.bindFramebuffer(g.FRAMEBUFFER, this.ms); g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(.2, .2, .2, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const near = [...who].sort((a, b) => V.dot(V.sub(a.at, this.eye), this.R[2]) - V.dot(V.sub(b.at, this.eye), this.R[2]));
    // opaque, nearest first
    u = use(X.mesh); this.light(u, L); this.bind(u.cloth, 4, this.cloth, g.TEXTURE_2D_ARRAY); this.bind(u.dye, 5, this.dye, g.TEXTURE_2D_ARRAY); g.uniform1f(u.shells, 0); g.uniform1f(u.nap, .0150); const pup = (w, u) => { const p = this.P[w.name], i = who.indexOf(w); g.uniformMatrix4fv(u.bone, false, w.bones); g.uniform2f(u.self, i * 2, i * 2 + 1); g.uniform3fv(u.sh, p.d.sh); return p; }, mats = (p, u) => { g.uniform4fv(u.m0, p.d.m0); g.uniform4fv(u.m1, p.d.m1); g.uniform4fv(u.m2, p.d.m2); this.bind(u.pal, 6, p.pal); };
    for (const w of near) { const p = pup(w, u); mats(p, u); g.uniform3fv(u.drift, w.drift); g.bindVertexArray(p.a); g.drawElements(g.TRIANGLES, p.n, p.big, 0); }
    u = use(X.set); this.light(u, L); this.bind(u.lit, 4, this.lit); this.bind(u.sun, 5, this.sun); g.uniform3fv(u.sh, this.P[who[0].name].d.sh); g.bindVertexArray(this.S.a); g.drawElements(g.TRIANGLES, this.S.n, g.UNSIGNED_INT, 0); u = use(X.soft); this.light(u, L); g.bindVertexArray(this.F.a); g.drawElements(g.TRIANGLES, this.F.n, g.UNSIGNED_INT, 0);
    if (this.rods.length) { u = use(X.rod); this.light(u, L); g.uniform3fv(u.sh, this.P[who[0].name].d.sh); g.bindVertexArray(this.none); this.rods.forEach((r, i) => { g.uniform3fv(u.pt, r); g.uniform1f(u.seed, i * 7.3); g.drawArrays(g.TRIANGLES, 0, RODV); }); }
    g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); u = use(X.hair); this.light(u, L); for (const w of near) { const p = pup(w, u); g.uniform3fv(u.lag, w.lag); g.uniform1i(u.knots, p.d.knots); this.bind(u.guide, 7, p.guide); this.bind(u.yarn, 8, p.yarn); g.bindVertexArray(p.h); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, p.d.knots * 2, p.d.strands); } g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
    // the pile of the fleece, furthest friend first
    u = use(X.mesh); g.uniform1i(u.taps, Math.max(4, this.taps >> 1)); g.uniform1f(u.shells, this.shells); g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ZERO, g.ONE); g.depthMask(false); g.enable(g.CULL_FACE); g.frontFace(g.CCW); this.bind(u.cloth, 4, this.cloth, g.TEXTURE_2D_ARRAY); this.bind(u.dye, 5, this.dye, g.TEXTURE_2D_ARRAY); for (const w of near.reverse()) { const p = pup(w, u); mats(p, u); g.uniform3fv(u.drift, w.drift); g.bindVertexArray(p.a); g.drawElementsInstanced(g.TRIANGLES, p.fur, p.big, 0, this.shells); } g.disable(g.BLEND); g.depthMask(true); g.disable(g.CULL_FACE);
    // the shutter: how far everyone travelled while it was open
    { const dt = t - (this.t0 ?? t), k = dt > 0 && dt < .2 ? Math.min(1, this.shutter / dt) * .5 : 0; this.t0 = t; g.bindFramebuffer(g.FRAMEBUFFER, this.mv); g.viewport(0, 0, this.mw, this.mh); g.clearColor(.5, .5, 0, 1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      if (k > 0) { u = use(X.hold); g.uniformMatrix4fv(u.VP, false, this.VP); g.bindVertexArray(this.S.a); g.drawElements(g.TRIANGLES, this.S.n, g.UNSIGNED_INT, 0); u = use(X.move); g.uniformMatrix4fv(u.VP, false, this.VP); g.uniform2f(u.open, k, k); for (const w of who) { const p = this.P[w.name]; g.uniformMatrix4fv(u.bone, false, w.bones); g.uniformMatrix4fv(u.was, false, this.was[w.name]?.b || w.bones); g.bindVertexArray(p.a); g.drawElements(g.TRIANGLES, p.n, p.big, 0); }
        u = use(X.moveh); g.uniformMatrix4fv(u.VP, false, this.VP); g.uniform2f(u.open, k, k); for (const w of who) { const p = this.P[w.name], o = this.was[w.name]; g.uniformMatrix4fv(u.bone, false, w.bones); g.uniformMatrix4fv(u.was, false, o?.b || w.bones); g.uniform3fv(u.lag, w.lag); g.uniform3fv(u.lag0, o?.l || w.lag); g.uniform1i(u.knots, p.d.knots); this.bind(u.guide, 0, p.guide); g.bindVertexArray(p.h); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, (Math.ceil((p.d.knots - 1) / 4) + 1) * 2, p.d.strands); } }
      if (k > 0) { u = use(X.mover); g.uniformMatrix4fv(u.VP, false, this.VP); g.uniform2f(u.open, k, k); g.bindVertexArray(this.none); this.rods.forEach((r, i) => { g.uniform3fv(u.pt, r); g.uniform3fv(u.p0, this.rod0?.[i] || r); g.drawArrays(g.TRIANGLES, 0, RODV); }); } if (dt !== 0) this.rod0 = this.rods.map(r => r.slice());
      if (dt !== 0) for (const w of who) { const o = this.was[w.name] ||= { b: new Float32Array(w.bones.length), l: new Float32Array(3) }; o.b.set(w.bones); o.l.set(w.lag); } g.viewport(0, 0, this.cv.width, this.cv.height); }
    const W = this.cv.width, H = this.cv.height; g.bindFramebuffer(g.READ_FRAMEBUFFER, this.ms); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.rs); g.blitFramebuffer(0, 0, W, H, 0, 0, W, H, g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT, g.NEAREST); g.disable(g.DEPTH_TEST); g.bindVertexArray(this.none);
    g.bindFramebuffer(g.FRAMEBUFFER, this.bl); u = use(X.dof); this.bind(u.tex, 0, this.ct); this.bind(u.dep, 1, this.dt); g.uniform2f(u.px, 1 / W, 1 / H); g.uniform2fv(u.nf, this.nf); g.uniform1f(u.focus, this.focus); g.uniform1f(u.lens, this.lens * W / this.view.w); g.drawArrays(g.TRIANGLES, 0, 3);
    g.bindFramebuffer(g.FRAMEBUFFER, null); u = use(X.post); this.bind(u.tex, 0, this.bt); this.bind(u.lut, 1, this.lut); this.bind(u.mov, 2, this.mt); g.uniform2f(u.mpx, 1 / this.mw, 1 / this.mh); g.uniform2f(u.res, W, H); g.uniform1f(u.t, Math.floor(t * 24) % 97 * .37); g.uniform1f(u.grain, this.grain); g.uniform1f(u.dim, this.dim); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
