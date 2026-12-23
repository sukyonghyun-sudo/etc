// The camera. Photographs of the puppets are laid over a relief of their real shape, so they can turn, nod, bend and swing in space.
export const M = { // column-major 4x4, only what a puppet needs
  mul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  tr: (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]),
  rot(yaw, pitch, roll) { const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll); return new Float32Array([a * e + b * d * f, c * f, -b * e + a * d * f, 0, -a * f + b * d * e, c * e, b * f + a * d * e, 0, b * c, -d, a * c, 0, 0, 0, 0, 1]); },
  about(p, m) { return M.mul(M.mul(M.tr(p[0], p[1], p[2]), m), M.tr(-p[0], -p[1], -p[2])); },
  at: (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]] };
const I = M.tr(0, 0, 0);
const VS = `#version 300 es
in vec2 q; in float z; uniform vec4 box; uniform vec3 neck; uniform vec4 cam; uniform vec2 plate, view; uniform float grow; uniform int kind;
uniform mat4 A, B, C; uniform vec3 el, wr; uniform vec2 en, wn; uniform vec4 lag, jaw; uniform vec2 hair; out vec2 uv; out vec3 loc;
void main(){
  uv = q * (1. + 2. * grow) - grow; vec2 px = box.xy + uv * box.zw - plate * .5; float D = neck.z, h = z * 4., F = cam.w; vec3 N = vec3((neck.xy - plate * .5) * D / F, 0.);
  vec3 P = vec3(px * (D - h) / F, h) - N; P.y = -P.y; loc = P;
  if(kind == 1){ float w = smoothstep(-2.6, -.9, P.y); vec3 a = (A * vec4(P, 1.)).xyz, b = (B * vec4(P, 1.)).xyz; P = mix(b, a, w); }
  else if(kind == 2){ float e = smoothstep(-.13, .13, dot(P.xy - el.xy, en)), k = smoothstep(-.06, .08, dot(P.xy - wr.xy, wn)); vec3 a = (A * vec4(P, 1.)).xyz, b = (B * vec4(P, 1.)).xyz, c = (C * vec4(P, 1.)).xyz; P = mix(mix(a, b, e), c, k); }
  else if(kind == 3){ float d = clamp((jaw.x - P.y) / max(jaw.x - jaw.y, .05), 0., 1.) * smoothstep(jaw.w, jaw.w * .55, abs(P.x)) * step(P.y, jaw.x); P.y -= jaw.z * d; vec3 v = P - vec3(0., hair.x, 0.); float r = max(length(v * vec3(1., .82, 1.)) - hair.y, 0.); P += lag.xyz * min(r * r * 2.2 + r * .7, 1.6); P = (A * vec4(P, 1.)).xyz; }
  P.y = -P.y; P += N; vec2 u = (P.xy * F - cam.xy * F) / max(D - P.z - cam.z, .4); gl_Position = vec4(u / view * 2. * vec2(1., -1.), 0., 1.);
}`;
const FS = `#version 300 es
precision highp float; in vec2 uv; in vec3 loc; out vec4 o; uniform sampler2D tex; uniform float blur, fade; uniform vec2 px; uniform vec4 sh[3];
vec4 get(vec2 u, float l){ vec2 b = smoothstep(vec2(-.001), vec2(.001), u) * smoothstep(vec2(-.001), vec2(.001), 1. - u); return textureLod(tex, u, l) * b.x * b.y; }
void main(){
  vec4 c;
  if(blur < .6){ c = texture(tex, uv, -.35); if(any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) c = vec4(0.); }
  else { c = vec4(0.); float w = 0., l = max(log2(blur * .42), 0.); for(int i = 0; i < 18; i++){ float f = float(i) + .5, r = sqrt(f / 18.), a = f * 2.39996; vec4 s = get(uv + vec2(cos(a), sin(a)) * r * blur * px, l); float b = 1. + 1.4 * pow(max(s.r, max(s.g, s.b)), 5.); c += s * b; w += b; } c /= w; }
  float k = 1.; for(int i = 0; i < 3; i++) if(sh[i].w > 0.){ vec2 d = (loc.xy - sh[i].xy) / sh[i].z; k *= 1. - sh[i].w * exp(-dot(d, d)); }
  o = vec4(c.rgb * k, c.a) * fade;
}`;
const PV = `#version 300 es
in vec2 q; out vec2 uv; void main(){ uv = q; gl_Position = vec4(q * 2. - 1., 0., 1.); }`;
const PF = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D tex; uniform vec2 res; uniform float t, grain, dim;
float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec2 c = uv - .5; float r = dot(c, c); vec2 s = c * r * .003; vec3 k = vec3(texture(tex, uv + s).r, texture(tex, uv).g, texture(tex, uv - s).b);
  k = mix(vec3(dot(k, vec3(.3, .59, .11))), k, 1.14); k = pow(max(k, 0.), vec3(.88)) * 1.07; k *= 1. - r * .5; k = mix(k, vec3(.035, .055, .05), dim);
  float n = h(floor(uv * res / 1.4) + t) + h(floor(uv * res / 1.4) * 1.7 + t * 2.1) - 1.; k += n * grain * (.35 + .65 * (1. - k)); o = vec4(k, 1.);
}`;
export class Stage {
  constructor(cv, P, relief) {
    this.cv = cv; this.P = P; this.Z = relief; const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) throw new Error('webgl2');
    this.src = {}; this.cam = { x: 0, y: 0, d: 0 }; this.focus = 17; this.lens = 900; this.dim = 0; this.grain = .03; this.boot();
    cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => { this.boot(); for (const k in this.src) this.add(k, this.src[k]); });
  }
  boot() {
    const g = this.g, mk = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.bindAttribLocation(p, 0, 'q'); g.bindAttribLocation(p, 1, 'z'); g.linkProgram(p); const u = {}, n = g.getProgramParameter(p, g.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = g.getActiveUniform(p, i).name; u[a.replace('[0]', '')] = g.getUniformLocation(p, a); } return { p, u }; };
    this.A = mk(VS, FS); this.B = mk(PV, PF); this.tex = {}; const { nx, ny } = this.P, v = [], a = [], b = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) v.push(i / nx, j / ny);
    const col = (i, o) => { for (let j = 0; j < ny; j++) { const k = i * (ny + 1) + j, m = k + ny + 1; o.push(k, m, k + 1, k + 1, m, m + 1); } }; for (let i = 0; i < nx; i++) col(i, a); for (let i = nx - 1; i >= 0; i--) col(i, b); // whichever side turns towards us is painted last
    const buf = (t, d) => { const h = g.createBuffer(); g.bindBuffer(t, h); g.bufferData(t, d, g.STATIC_DRAW); return h; }; this.vq = buf(g.ARRAY_BUFFER, new Float32Array(v)); this.vz = buf(g.ARRAY_BUFFER, this.Z); this.ia = buf(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(a)); this.ib = buf(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(b)); this.n = a.length; this.knots = (nx + 1) * (ny + 1); g.bindBuffer(g.ARRAY_BUFFER, this.vq); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0); this.fb = g.createFramebuffer(); this.ft = g.createTexture(); this.size = '';
  }
  add(k, im) { const g = this.g, t = g.createTexture(); this.src[k] = im; g.bindTexture(g.TEXTURE_2D, t); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); this.tex[k] = { t, w: im.width, h: im.height }; }
  fit(cw, ch) { const { w, h } = this.P, s = Math.max(cw / w, ch / h) * 1.05; return { w: cw / s, h: ch / s, s }; } // how many plate pixels the window shows
  resize(max) {
    const r = this.cv.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, max || 2) * Math.min(1, max || 1), w = Math.max(2, Math.round(r.width * k)), h = Math.max(2, Math.round(r.height * k)); if (this.size === w + 'x' + h) return; this.size = w + 'x' + h; this.cv.width = w; this.cv.height = h; const g = this.g; g.bindTexture(g.TEXTURE_2D, this.ft); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, w, h, 0, g.RGBA, g.UNSIGNED_BYTE, null); for (const [a, b] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, a, b); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.ft, 0);
  }
  at(x, y, dist, view, cw, ch) { const c = this.cam, P = this.P, z = Math.max(dist - c.d, .5); return [((x - P.w / 2) * dist - c.x * P.foc) / z / view.w * cw + cw / 2, ((y - P.h / 2) * dist - c.y * P.foc) / z / view.h * ch + ch / 2]; } // plate point -> css pixels
  draw(view, L, t) {
    const g = this.g, P = this.P, { u, p } = this.A, c = this.cam; g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.viewport(0, 0, this.cv.width, this.cv.height); g.clearColor(.05, .06, .055, 1); g.clear(g.COLOR_BUFFER_BIT); g.useProgram(p); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform4f(u.cam, c.x, c.y, c.d, P.foc); g.uniform2f(u.view, view.w, view.h); g.uniform2f(u.plate, P.w, P.h); g.uniform1i(u.tex, 0); g.activeTexture(g.TEXTURE0); g.enableVertexAttribArray(1); const off = new Float32Array(12);
    for (const l of L) {
      const T = this.tex[l.t]; if (!T) continue; const near = l.dist - c.d - (l.push || 0); if (near < 1.6) continue; const [a, b, x, y] = l.box, w = x - a, h = y - b; let blur = Math.abs(1 / near - 1 / this.focus) * this.lens * T.w / w * near / l.dist * (l.soft ?? 1); if (blur < .8) blur = 0; const m = l.solid ? 0 : Math.max(blur / T.w, blur / T.h) + .001;
      g.uniform4f(u.box, a, b, w, h); g.uniform3f(u.neck, l.neck ? l.neck[0] : P.w / 2, l.neck ? l.neck[1] : P.h / 2, l.dist); g.uniform1f(u.grow, m); g.uniform1i(u.kind, l.kind || 0); g.uniform1f(u.blur, blur); g.uniform2f(u.px, 1 / T.w, 1 / T.h); g.uniform1f(u.fade, Math.min(1, (near - 1.6) / 1.6) * (l.fade ?? 1)); g.uniformMatrix4fv(u.A, false, l.A || I); g.uniformMatrix4fv(u.B, false, l.B || I); g.uniformMatrix4fv(u.C, false, l.C || I); g.uniform4fv(u.sh, l.sh || off);
      if (l.kind === 2) { g.uniform3fv(u.el, l.el); g.uniform3fv(u.wr, l.wr); g.uniform2fv(u.en, l.en); g.uniform2fv(u.wn, l.wn); } if (l.kind === 3) { g.uniform4fv(u.lag, l.lag); g.uniform4fv(u.jaw, l.jaw); g.uniform2fv(u.hair, l.hair); }
      if (l.z === undefined) { g.disableVertexAttribArray(1); g.vertexAttrib1f(1, 0); } else { g.enableVertexAttribArray(1); g.bindBuffer(g.ARRAY_BUFFER, this.vz); g.vertexAttribPointer(1, 1, g.SHORT, true, 0, l.z * this.knots * 2); }
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, l.flip ? this.ib : this.ia); g.bindTexture(g.TEXTURE_2D, T.t); g.drawElements(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0);
    }
    g.disableVertexAttribArray(1); g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.BLEND); g.useProgram(this.B.p); g.bindTexture(g.TEXTURE_2D, this.ft); g.uniform1i(this.B.u.tex, 0); g.uniform2f(this.B.u.res, this.cv.width, this.cv.height); g.uniform1f(this.B.u.t, Math.floor(t * 24) % 97 * .37); g.uniform1f(this.B.u.grain, this.grain); g.uniform1f(this.B.u.dim, this.dim); g.drawElements(g.TRIANGLES, this.n, g.UNSIGNED_SHORT, 0);
  }
}
