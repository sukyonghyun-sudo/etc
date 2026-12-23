// The camera that films the puppets: a macro lens close to small things. Contact shade, true lens blur, halation, film colour.
import * as T from 'three';
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HD = `varying vec2 v;uniform sampler2D a,b,dp,g;uniform vec2 px;uniform mat4 iP;uniform float t,asp;
vec3 vp(vec2 u){vec4 p=iP*vec4(u*2.-1.,texture2D(dp,u).r*2.-1.,1.);return p.xyz/p.w;}
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
uniform float foc,ap;float coc(float z){return clamp((z-foc)/z*ap,-1.,1.);}`;

// Big soft light: shadows sharpen where things touch and melt with distance.
T.ShaderChunk.shadowmap_pars_fragment = T.ShaderChunk.shadowmap_pars_fragment.replace(/float getShadow\([\s\S]*?\n\t}\n/, `float getShadow(sampler2D m,vec2 sz,float inten,float bias,float rad,vec4 sc){
  sc.xyz/=sc.w;sc.z+=bias;if(sc.x<0.||sc.x>1.||sc.y<0.||sc.y>1.||sc.z>1.)return 1.;
  float r0=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,bl=0.,n=0.;
  for(int i=0;i<10;i++){float f=sqrt((float(i)+.5)/10.),an=float(i)*2.399963+r0;float d=unpackRGBAToDepth(texture2D(m,sc.xy+vec2(cos(an),sin(an))*f*rad*.0085));if(d<sc.z){bl+=d;n+=1.;}}
  if(n<.5)return 1.;bl/=n;float w=clamp((sc.z-bl)*rad*.55,.0009,.0095*rad),s=0.;
  for(int i=0;i<20;i++){float f=sqrt((float(i)+.5)/20.),an=float(i)*2.399963+r0;s+=step(sc.z-w*.10,unpackRGBAToDepth(texture2D(m,sc.xy+vec2(cos(an),sin(an))*f*w)));}
  return mix(1.,s/20.,inten);}
`);

export class Lens {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new T.Scene().add(this.q); const f = v => ({ value: v });
    this.u = { a: f(null), b: f(null), g: f(null), dp: f(null), ao: f(null), px: f(new T.Vector2()), iP: f(new T.Matrix4()), t: f(0), asp: f(1), foc: f(8), ap: f(.02), expo: f(1), sat: f(1), warm: f(0), fade: f(0), iris: f(1.6), tape: f(0), vig: f(1), P1: f(1), gray: f(0) };
    const M = (s, d = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: HD + s, uniforms: this.u, depthTest: false, depthWrite: false, defines: d });
    this.mAO = M(`uniform float P1;void main(){vec3 p=vp(v);float d=-p.z;if(d>90.){gl_FragColor=vec4(1.);return;}
      vec3 xr=vp(v+vec2(px.x,0.))-p,xl=p-vp(v-vec2(px.x,0.)),yu=vp(v+vec2(0.,px.y))-p,yd=p-vp(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(xr.z)<abs(xl.z)?xr:xl,abs(yu.z)<abs(yd.z)?yu:yd));
      float j=ign(gl_FragCoord.xy),o=0.;for(int s=0;s<2;s++){float R=s==0?.22:.85,sr=min(R*P1*.5/d,.25);for(int i=0;i<7;i++){float k=(float(i)+.5)/7.,an=(float(i)*2.4+j*6.283+float(s));vec2 q=v+vec2(cos(an)/asp,sin(an))*sr*k;vec3 w=vp(q)-p;float l=length(w);o+=max(0.,dot(w,n)/max(l,1e-4)-.12)*smoothstep(R*1.4,R*.1,l)*(s==0?.8:1.);}}
      gl_FragColor=vec4(clamp(1.-o*.135,0.,1.));}`);
    this.mAB = M(`void main(){float d0=vp(v).z,s=0.,W=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=v+(vec2(x,y)+.5)*px;float w=1./(.03+abs(vp(u).z-d0)/max(.3,-d0*.05));s+=texture2D(a,u).r*w;W+=w;}gl_FragColor=vec4(s/W);}`);
    // Half size, with the blur each point deserves in alpha.
    this.mH = M(`uniform sampler2D ao;void main(){vec3 c=vec3(0.);float W=0.,k=0.;for(int i=0;i<4;i++){vec2 u=v+vec2(i<2?-.5:.5,i%2==0?-.5:.5)*px;vec3 x=min(texture2D(a,u).rgb,vec3(24.));x*=mix(vec3(1.),vec3(.96,.93,.9)*texture2D(ao,u).r+vec3(.04,.02,.0),.9);float z=-vp(u).z,q=coc(z),w=1./(1.+max(x.r,max(x.g,x.b)));c+=x*w;W+=w;k=abs(q)>abs(k)?q:k;}gl_FragColor=vec4(c/W,k);}`);
    // One gather, near and far together: a blurred neighbour may spill over a sharp one, never the other way round.
    this.mD = M(`uniform float mx;void main(){vec4 c0=texture2D(a,v);float k0=c0.a;vec3 c=c0.rgb;float W=1.,R=.5,near=max(0.,-k0),r0=ign(gl_FragCoord.xy)*6.283;
      for(int i=0;i<TAPS;i++){float f=sqrt((float(i)+.6)/float(TAPS)),an=float(i)*2.399963+r0*.15;vec2 u=v+vec2(cos(an)/asp,sin(an))*f*mx;vec4 s=texture2D(a,u);float q=abs(s.a);if(s.a>k0)q=min(q,abs(k0)+max(0.,-0.));float w=smoothstep(f-.09,f+.04,q);float hot=1.+1.2*smoothstep(1.,4.,max(s.r,max(s.g,s.b)))*step(k0,s.a+.2);c+=mix(c/W,s.rgb*hot,w);W+=1.+0.*hot;near=max(near,s.a<0.?w*-s.a:0.);}
      gl_FragColor=vec4(c/W,max(abs(k0),near));}`, { TAPS: 56 }); this.mD.uniforms = this.u; this.u.mx = f(.02);
    this.mT = M(`void main(){vec4 m=vec4(0.);float W=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);m+=texture2D(a,v+vec2(x,y)*px*1.1)*w;W+=w;}gl_FragColor=m/W;}`);
    this.mP = M(`void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec3 x=min(texture2D(a,v+vec2(i<2?-1.:1.,i%2==0?-1.:1.)*px).rgb,vec3(16.));float m=max(x.r,max(x.g,x.b));c+=x*smoothstep(.7,2.2,m)/(1.+.2*m);}gl_FragColor=vec4(c*.25,1.);}`);
    this.mN = M(`void main(){vec3 c=texture2D(a,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture2D(a,v+o*px).rgb*2.+texture2D(a,v+(i<2?vec2(o.y*2.,0.):vec2(0.,o.y*2.))*px).rgb;}gl_FragColor=vec4(c/16.,1.);}`);
    this.mU = M(`void main(){vec3 c=texture2D(a,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture2D(a,v+o*px).rgb+2.*texture2D(a,v+(i<2?vec2(o.y,0.):vec2(0.,o.y))*px).rgb;}gl_FragColor=vec4(c/16.*.8+texture2D(b,v).rgb,1.);}`);
    this.mF = M(`uniform sampler2D ao;uniform float expo,sat,warm,fade,iris,tape,vig,gray;
      vec3 film(vec3 x){x=max(vec3(0.),x);vec3 s=x*(x*2.35+.045)/(x*(x*2.1+.62)+.115);return clamp(s,0.,1.);}
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec2 e=(v-.5)*vec2(asp,1.);float rr=dot(e,e);vec2 uv=.5+(v-.5)*(.972+.052*rr);
        if(tape>0.){float y=v.y*140.+t*9.;uv.x+=tape*(.004*sin(y*.7+t*20.)+.012*step(.985,h(vec2(floor(v.y*90.),floor(t*12.))))+.02*smoothstep(.03,0.,abs(v.y-fract(t*.13))));}
        vec4 D=texture2D(b,uv);vec2 ca=(uv-.5)*rr*.0052+vec2(tape*.003,0.);vec3 A=vec3(texture2D(a,uv+ca).r,texture2D(a,uv).g,texture2D(a,uv-ca).b);A*=mix(vec3(1.),vec3(.96,.93,.9)*texture2D(ao,uv).r+vec3(.04,.02,.0),.9);
        vec3 c=mix(A,D.rgb,smoothstep(.10,.34,D.a));c+=texture2D(g,uv).rgb*vec3(.20,.155,.125);
        c*=expo*(1.-vig*.52*smoothstep(.10,1.05,rr));c*=mix(vec3(1.),vec3(1.07,1.,.89),warm);c=film(c*.92);
        float l=dot(c,vec3(.25,.62,.13));c=mix(vec3(l),c,sat);c=mix(c,c*vec3(.965,.99,1.035),1.-smoothstep(0.,.45,l));c=mix(c,vec3(1.,.985,.95),smoothstep(.72,1.,l)*.18);c=pow(c,vec3(1./2.2));c=mix(c,smoothstep(0.,1.,c),.16)*.985+.012;
        c=mix(c,vec3(l)*vec3(.95,1.,1.06)*1.25,gray);float gn=h(gl_FragCoord.xy*.731+fract(t*3.7)*vec2(71.,37.))+h(gl_FragCoord.xy*.37+fract(t*5.1)*vec2(17.,91.))-1.;c+=gn*(.011+.05*tape)*(1.-.6*l);c*=1.-tape*.10*sin(v.y*900.);
        float w=smoothstep(iris,iris-.012,sqrt(rr)+.004*sin(atan(e.y,e.x)*9.));c*=w;c*=1.-fade;gl_FragColor=vec4(c,1.);}`);
  }
  size(w, h, W = w, H = h, ms = 4) {
    this.W = W; this.H = H; this.w = w; this.h = h; this.rt?.forEach(t => { t.depthTexture?.dispose(); t.dispose(); }); const O = { type: T.HalfFloatType, depthBuffer: false }, R = (w, h, o = O) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), o);
    const A = R(w, h, { type: T.HalfFloatType, samples: ms }); A.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.u.dp.value = A.depthTexture; this.u.asp.value = w / h;
    this.A = A; this.ao = [R(w / 2, h / 2, { depthBuffer: false }), R(w / 2, h / 2, { depthBuffer: false })]; this.d = [R(w / 2, h / 2), R(w / 2, h / 2), R(w / 2, h / 2)]; this.gl = [4, 8, 16, 32, 64].map(k => [R(w / k, h / k), R(w / k, h / k)]); this.rt = [A, ...this.ao, ...this.d, ...this.gl.flat()];
  }
  pass(m, a, b, out) { const u = this.u, t = out ?? { width: this.W, height: this.H }, s = a ? a.image : t; this.q.material = m; u.a.value = a; u.b.value = b; u.px.value.set(1 / (s?.width ?? t.width), 1 / (s?.height ?? t.height)); this.r.setRenderTarget(out); this.r.render(this.sc, this.cam); }
  // foc: distance in focus. blur: how open the lens is.
  render(scene, cam, { foc = 8, blur = 1, t = 0 } = {}) {
    const u = this.u, g = this.gl, r = this.r; r.setRenderTarget(this.A); r.clear(); r.render(scene, cam); u.iP.value.copy(cam.projectionMatrixInverse); u.t.value = t; u.P1.value = cam.projectionMatrix.elements[5]; u.foc.value = foc; u.ap.value = 2.3 * blur; u.mx.value = .021;
    this.pass(this.mAO, this.A.texture, null, this.ao[0]); this.pass(this.mAB, this.ao[0].texture, null, this.ao[1]); u.ao.value = this.ao[1].texture;
    this.pass(this.mH, this.A.texture, null, this.d[0]); this.pass(this.mD, this.d[0].texture, null, this.d[1]); this.pass(this.mT, this.d[1].texture, null, this.d[2]);
    this.pass(this.mP, this.d[0].texture, null, g[0][0]); for (let i = 1; i < 5; i++) this.pass(this.mN, g[i - 1][0].texture, null, g[i][0]); let up = g[4][0]; for (let i = 3; i >= 0; i--) { this.pass(this.mU, up.texture, g[i][0].texture, g[i][1]); up = g[i][1]; } u.g.value = up.texture;
    this.pass(this.mF, this.A.texture, this.d[2].texture, null); u.g.value = null;
  }
}
