// The camera: everything between the lit scene and the eye. Contact shadows, floor reflections, glow, focus, haze and the film grade.
import * as T from 'three';
import { U } from './paint.js';

const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const HEAD = `varying vec2 v;uniform sampler2D a,b,c0,dp,br;uniform vec2 px;uniform mat4 iP,Pm,cW;uniform vec3 cP;uniform float t;
vec3 vp(vec2 u){vec4 p=iP*vec4(u*2.-1.,texture2D(dp,u).r*2.-1.,1.);return p.xyz/p.w;}
float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}`;
const NL = 7;

export class Lens {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new T.Scene().add(this.q);
    const f = v => ({ value: v });
    this.u = { a: f(null), b: f(null), c0: f(null), dp: f(null), br: U.uBr, t: U.uT, px: f(new T.Vector2()), iP: f(new T.Matrix4()), Pm: f(new T.Matrix4()), cW: f(new T.Matrix4()), cP: f(new T.Vector3()), lp: f(Array.from({ length: NL }, () => new T.Vector3())), lc: f(Array.from({ length: NL }, () => new T.Vector3())),
      dark: f(0), gore: f(0), lid: f(0), fade: f(0), dof: f(0), foc: f(2), rush: f(0), fear: f(0), burn: f(0), expo: f(1), sty: U.uStl, up: f(0), hi: f(1), sz: f(new T.Vector2()) };
    const M = (f, d = {}) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: HEAD + f, uniforms: this.u, depthTest: false, depthWrite: false, defines: d });
    // Half resolution: rgb is what a polished floor reflects, a is how much open air touches this point.
    this.mG = M(`uniform float hi;void main(){vec3 p=vp(v);float d=-p.z;if(d>70.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
      vec3 xr=vp(v+vec2(px.x,0.))-p,xl=p-vp(v-vec2(px.x,0.)),yu=vp(v+vec2(0.,px.y))-p,yd=p-vp(v-vec2(0.,px.y));vec3 n=normalize(cross(abs(xr.z)<abs(xl.z)?xr:xl,abs(yu.z)<abs(yd.z)?yu:yd));
      float R=.62,sr=R*Pm[1][1]*.5/d,j=h1(gl_FragCoord.xy+fract(t)*31.),o=0.;sr=min(sr,.22);
      for(int i=0;i<10;i++){float k=(float(i)+.5)/10.,an=(float(i)*2.4+j*6.283);vec2 q=v+vec2(cos(an)*px.x/px.y,sin(an))*sr*k;vec3 w=vp(q)-p;float l=dot(w,w);o+=max(0.,dot(w,n)-.012*d*.3-.01)/(l+.02)*smoothstep(R*R*1.6,0.,l);}
      float ao=clamp(1.-o*.115,0.,1.);
      vec3 c=vec3(0.),nw=mat3(cW)*n,wp=(cW*vec4(p,1.)).xyz;
      if(hi>.5&&nw.y>.93&&wp.y<1.2){vec4 g=texture2D(br,wp.xz*.35);vec4 g2=texture2D(br,wp.xz*.11+.3);bool pool=wp.y<-.05;vec3 N=normalize(mat3(inverse(cW))*vec3((g.r-.5)*(pool?.05:.035)+(pool?.02*sin(wp.x*5.+t*1.3+sin(wp.z*4.)):0.),1.,(g.g-.5)*(pool?.05:.035)+(pool?.02*sin(wp.z*6.-t*1.1):0.)));
        vec3 V=normalize(p),r=reflect(V,N);float s=.10+.10*j,w=0.;vec2 u=v;bool hit=false;
        for(int i=0;i<22;i++){vec3 q=p+r*s;if(q.z>-.1)break;vec4 e=Pm*vec4(q,1.);u=e.xy/e.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float dz=-vp(u).z,k=-q.z-dz;if(k>.0&&k<.35+s*.22){float lo=s*.84,hi=s;for(int m=0;m<4;m++){float md=(lo+hi)*.5;q=p+r*md;e=Pm*vec4(q,1.);u=e.xy/e.w*.5+.5;if(-q.z>-vp(u).z)hi=md;else lo=md;}hit=true;break;}s*=1.24;}
        if(hit){vec3 hp=(cW*vec4(vp(u),1.)).xyz;float F=(pool?.10:.055)+.9*pow(1.-clamp(-dot(V,N),0.,1.),4.);w=F*smoothstep(4.8,3.2,hp.y)*smoothstep(0.,.08,min(min(u.x,1.-u.x),min(u.y,1.-u.y)))*(pool?1.:.35+.65*smoothstep(.72,.35,g2.g));c=min(texture2D(a,u).rgb,vec3(5.))*w;}}
      gl_FragColor=vec4(c,ao);}`);
    this.mB = M(`void main(){float d0=vp(v).z;vec4 s=vec4(0.);float W=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=v+(vec2(x,y)+.5)*px;float w=1./(.02+abs(vp(u).z-d0)/max(.4,-d0*.12));s+=texture2D(a,u)*w;W+=w;}gl_FragColor=s/W;}`);
    // Glow: a soft threshold, then five halvings and back up.
    this.mP = M(`vec3 S(vec2 o){vec3 c=min(texture2D(a,v+o*px).rgb,vec3(14.));float m=max(c.r,max(c.g,c.b)),k=clamp(m-.55,0.,.9);k=k*k/1.8;c*=max(k,m-1.)/max(m,1e-4);return c/(1.+.25*max(c.r,max(c.g,c.b)));}void main(){gl_FragColor=vec4((S(vec2(-1.,-1.))+S(vec2(1.,-1.))+S(vec2(-1.,1.))+S(vec2(1.,1.)))*.25,1.);}`);
    this.mD = M(`void main(){vec3 c=texture2D(a,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture2D(a,v+o*px).rgb*2.+texture2D(a,v+vec2(o.x*2.*float(i%2==0),0.)*px+vec2(0.,o.x*2.*float(i%2))*px).rgb;}gl_FragColor=vec4(c/16.,1.);}`);
    this.mU = M(`void main(){vec3 c=texture2D(a,v).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);c+=texture2D(a,v+o*px).rgb;c+=2.*texture2D(a,v+(i<2?vec2(o.y,0.):vec2(0.,o.y))*px).rgb;}gl_FragColor=vec4(c/16.*.85+texture2D(b,v).rgb,1.);}`);
    this.mF = M(`uniform sampler2D gl;uniform vec3 lp[${NL}],lc[${NL}];uniform float dark,gore,lid,fade,dof,foc,rush,fear,burn,expo,sty;
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float coc(float z){return clamp(abs(1./z-1./foc)*foc*.9-.05,0.,1.);}
      void main(){vec2 e=v-.5;float rr=dot(e,e);vec2 uv=v;
        vec4 bg=texture2D(br,vec2(v.x*.8,v.y*.35+.05*gore));float gm=0.,gh=0.;if(gore>.01){vec4 b2=texture2D(br,v*vec2(2.3,.5));gh=bg.g+.5*b2.g-2.2*rr;gm=smoothstep(.03,-.04,gh-.62*gore+.05);uv+=(b2.rg-.5)*.03*smoothstep(.10,-.02,gh-.62*gore+.05);}
        vec3 P=vp(uv);float z=-P.z;vec3 c;
        vec2 ca=e*rr*(.006+.016*fear+.02*gore);
        if(dof>.01){float j=h1(gl_FragCoord.xy)*6.283,k0=coc(z)*dof;vec3 s=texture2D(a,uv).rgb;float W=1.;vec2 R=vec2(px.y/px.x>0.?px.x/px.y:1.,1.)*.021;for(int i=0;i<18;i++){float q=sqrt((float(i)+.5)/18.),an=float(i)*2.4+j;vec2 u=uv+vec2(cos(an),sin(an))*R*q*max(k0,.0);float zi=-vp(u).z,w=zi<z-.25?coc(zi)*dof:1.;vec3 x=min(texture2D(a,u).rgb,vec3(9.));w*=1.+.35*max(0.,max(x.r,x.g)-1.);s+=x*w;W+=w;}c=s/W;}
        else if(rush>.01){vec3 s=vec3(0.);float j=h1(gl_FragCoord.xy);for(int i=0;i<9;i++)s+=min(texture2D(a,uv-e*rush*.16*rr*4.*(float(i)+j)/9.).rgb,vec3(8.));c=s/9.;}
        else if(sty>3.5){float bv=99.;c=vec3(0.);for(int q=0;q<4;q++){vec2 g=vec2(q<2?-1.:1.,q%2==0?-1.:1.)*px*1.15;vec3 m=vec3(0.),s=vec3(0.);for(int i=0;i<4;i++){vec3 x=min(texture2D(a,uv+g*vec2(i==1||i==3?2.6:.4,i>1?2.6:.4)).rgb,vec3(8.));m+=x;s+=x*x;}m*=.25;s=abs(s*.25-m*m);float w=s.r+s.g+s.b;if(w<bv){bv=w;c=m;}}}
        else{c=vec3(texture2D(a,uv+ca).r,texture2D(a,uv).g,texture2D(a,uv-ca).b);}
        if(sty>3.5){vec2 o=px*1.6;float zx=vp(uv+vec2(o.x,0.)).z+vp(uv-vec2(o.x,0.)).z+2.*z,zy=vp(uv+vec2(0.,o.y)).z+vp(uv-vec2(0.,o.y)).z+2.*z;c*=1.-.86*smoothstep(.018,.075,(abs(zx)+abs(zy))/z)*smoothstep(14.,5.,z);}
        vec4 g=texture2D(b,uv);float l0=dot(c,vec3(.3,.5,.2)),ao=mix(g.a,1.,smoothstep(.5,2.2,l0));c*=mix(vec3(1.),mix(vec3(.10,.045,.035),vec3(1.),ao),.92)*mix(1.,ao,.25);c+=g.rgb*mix(1.,ao,.6);
        // Candle haze: the light a ray gathers on its way past each flame.
        vec3 D=mat3(cW)*(P/max(length(P),1e-4));float L=min(length(P),42.);vec3 hz=vec3(0.);vec4 sm=texture2D(br,v*vec2(.55,.35)+vec2(t*.004+cP.x*.01,-t*.007+cP.z*.01));
        for(int i=0;i<${NL};i++){vec3 q=cP-lp[i];float b0=dot(D,q),s=inversesqrt(max(dot(q,q)-b0*b0,.03));hz+=lc[i]*s*(atan((L+b0)*s)-atan(b0*s));}
        float hy=cP.y+D.y*min(L,10.);c+=hz*(.55+.9*sm.g)*(1.+.8*smoothstep(3.,0.,hy));
        c+=burn*vec3(1.6,.42,.08)*.11*(.4+sm.g)*smoothstep(4.,30.,L);
        c+=texture2D(gl,uv).rgb*(.62+.5*burn);
        c*=expo;if(sty>3.5)c*=mix(vec3(.88,1.02,1.36),vec3(1.),dark);float m=max(c.r,max(c.g,c.b));{float k=max(0.,m-.42);c*=mix((m-k+k/(1.+1.25*k))/max(m,1e-4),1.,smoothstep(3.5,9.,m));}c=mix(c,vec3(m),smoothstep(1.2,7.,m)*.5);
        float l=dot(c,vec3(.25,.6,.15));
        {vec3 n=vec3(.30,.46,.78)*(l*1.9+.004)+vec3(0.);{float rd=max(0.,c.r-max(c.g,c.b)*1.6);n=mix(n,vec3(min(c.r,1.6)*.75,.0,.004),smoothstep(.0,.35,rd)*.85);}c=mix(c,n*(1.-.55*smoothstep(.08,.5,rr)),dark);}
        c=aces(c*.92);l=dot(c,vec3(.25,.6,.15));
        c=mix(c,c*vec3(.84,.96,1.10)+vec3(.0,.002,.006),1.-smoothstep(0.,.32,l));c*=mix(vec3(1.),vec3(1.05,1.,.90),smoothstep(.25,.9,l));{float hi=max(c.r,max(c.g,c.b)),q=(hi-min(c.r,min(c.g,c.b)))/max(hi,1e-3);c=mix(vec3(l),c,sty>3.5?mix(mix(.45,1.45,smoothstep(.30,.72,q)),1.,dark):1.06);}
        c=mix(c,c*vec3(1.12,.74,.70),fear*smoothstep(.05,.45,rr));
        c=pow(max(c,0.),vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.28);
        c*=1.-((sty>3.5?.34:.62)+.3*fear)*smoothstep(.12,.62,rr)*(1.-.8*smoothstep(.62,.95,max(c.r,max(c.g,c.b))));
        if(gore>.01){float th=smoothstep(.03,-.35,gh-.62*gore+.05),sp=pow(max(0.,texture2D(br,v*vec2(.8,.35)+vec2(.006,.05*gore+.01)).g-bg.g+.02)*9.,2.);c=mix(c,mix(c*vec3(.62,.03,.03),vec3(.085,.0,.003),.35+.6*th)+vec3(.5,.22,.2)*clamp(sp,0.,.5)*(1.-th),gm);}
        {float y=abs(v.y-.5-.05*cos(e.x*3.))*2.,k=1.-lid*1.25+.10*cos(e.x*2.4)*step(.001,lid);c*=lid<.001?1.:smoothstep(k+.10,k-.16,y);}
        c*=1.-fade;gl_FragColor=vec4(c,1.);}`);
    // Smooth the stair-steps along edges, working on the finished picture.
    this.mA = M(`float L(vec2 o){return dot(texture2D(a,v+o*px).rgb,vec3(.3,.59,.11));}void main(){vec3 m=texture2D(a,v).rgb;float M=dot(m,vec3(.3,.59,.11)),A=L(vec2(-1.,-1.)),B=L(vec2(1.,-1.)),C=L(vec2(-1.,1.)),D=L(vec2(1.,1.)),lo=min(M,min(min(A,B),min(C,D))),hi=max(M,max(max(A,B),max(C,D)));if(hi-lo<max(.035,hi*.12)){gl_FragColor=vec4(m,1.);return;}
      vec2 d=vec2((C+D)-(A+B),(A+C)-(B+D));d=clamp(d/(min(abs(d.x),abs(d.y))+max((A+B+C+D)*.03,.008)),-6.,6.)*px;vec3 p=.5*(texture2D(a,v-d*.1667).rgb+texture2D(a,v+d*.1667).rgb),q=p*.5+.25*(texture2D(a,v-d*.5).rgb+texture2D(a,v+d*.5).rgb);float l=dot(q,vec3(.3,.59,.11));gl_FragColor=vec4(l<lo||l>hi?p:q,1.);}`);
    // Enlarge to the screen along the edges instead of across them, then lay the film grain at full sharpness.
    this.mX = M(`uniform float dark;uniform vec2 sz;
      void S(inout vec2 d,inout float n,float w,float A,float B,float C,float D,float E){float dx=D-B,lx=max(abs(D-C),abs(C-B));d.x+=dx*w;lx=clamp(abs(dx)/max(lx,1e-4),0.,1.);n+=lx*lx*w;float dy=E-A,ly=max(abs(E-C),abs(C-A));d.y+=dy*w;ly=clamp(abs(dy)/max(ly,1e-4),0.,1.);n+=ly*ly*w;}
      void K(inout vec3 c,inout float W,vec2 o,vec2 d,vec2 n,float lob,float clp,vec3 x){vec2 q=vec2(dot(o,d),dot(o,vec2(-d.y,d.x)))*n;float r=min(dot(q,q),clp),b=.4*r-1.,a0=lob*r-1.;b*=b;a0*=a0;b=1.5625*b-.5625;b*=a0;c+=x*b;W+=b;}
      void main(){vec2 p=v*sz-.5,f=floor(p);p-=f;ivec2 i=ivec2(f),m=ivec2(sz)-1;
        #define X(x,y) texelFetch(a,clamp(i+ivec2(x,y),ivec2(0),m),0).rgb
        #define Y(c) (c.g+.5*(c.r+c.b))
        vec3 b0=X(0,-1),c1=X(1,-1),e=X(-1,0),g=X(0,0),h=X(1,0),j=X(2,0),k=X(-1,1),l=X(0,1),n=X(1,1),o=X(2,1),q=X(0,2),r=X(1,2);float lb=Y(b0),lc=Y(c1),le=Y(e),lg=Y(g),lh=Y(h),lj=Y(j),lk=Y(k),ll=Y(l),ln=Y(n),lo=Y(o),lq=Y(q),lr=Y(r);
        vec2 d=vec2(0.);float N=0.;S(d,N,(1.-p.x)*(1.-p.y),lb,le,lg,lh,ll);S(d,N,p.x*(1.-p.y),lc,lg,lh,lj,ln);S(d,N,(1.-p.x)*p.y,lg,lk,ll,ln,lq);S(d,N,p.x*p.y,lh,ll,ln,lo,lr);
        float R=dot(d,d);d=R<3e-5?vec2(1.,0.):d*inversesqrt(R);N*=.5;N*=N;float st=1./max(abs(d.x),abs(d.y));vec2 n2=vec2(1.+(st-1.)*N,1.-.5*N);float lob=.5-.29*N,clp=1./lob;vec3 c=vec3(0.);float W=0.;
        K(c,W,vec2(0.,-1.)-p,d,n2,lob,clp,b0);K(c,W,vec2(1.,-1.)-p,d,n2,lob,clp,c1);K(c,W,vec2(-1.,0.)-p,d,n2,lob,clp,e);K(c,W,-p,d,n2,lob,clp,g);K(c,W,vec2(1.,0.)-p,d,n2,lob,clp,h);K(c,W,vec2(2.,0.)-p,d,n2,lob,clp,j);K(c,W,vec2(-1.,1.)-p,d,n2,lob,clp,k);K(c,W,vec2(0.,1.)-p,d,n2,lob,clp,l);K(c,W,vec2(1.,1.)-p,d,n2,lob,clp,n);K(c,W,vec2(2.,1.)-p,d,n2,lob,clp,o);K(c,W,vec2(0.,2.)-p,d,n2,lob,clp,q);K(c,W,vec2(1.,2.)-p,d,n2,lob,clp,r);
        c=clamp(c/W,min(min(g,h),min(l,n)),max(max(g,h),max(l,n)));float y=dot(c,vec3(.25,.6,.15));c+=(h1(gl_FragCoord.xy+fract(t*7.)*97.)-.5)*(.032+.03*dark)*(1.-.6*y)*smoothstep(0.,.02,y);gl_FragColor=vec4(c,1.);}`);
    this.u.gl = f(null); this.mF.uniforms = this.u;
  }
  // `w`,`h`: what is drawn. `W`,`H`: what the screen gets.
  size(w, h, ms = 4, W = w, H0 = h) {
    this.W = W; this.H = H0; this.u.sz.value.set(w, h); this.lo?.forEach(t => t.dispose()); this.lo = [0, 1].map(() => new T.WebGLRenderTarget(w, h, { depthBuffer: false }));
    this.rt?.forEach(t => { t.depthTexture?.dispose(); t.dispose(); }); this.gl?.forEach(p => p.forEach(t => t.dispose())); const H = { type: T.HalfFloatType, depthBuffer: false }, R = (w, h, o = H) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), o);
    const A = R(w, h, { type: T.HalfFloatType, samples: ms }); A.depthTexture = new T.DepthTexture(w, h, T.UnsignedIntType); this.rt = [A, R(w / 2, h / 2), R(w / 2, h / 2)]; this.gl = [2, 4, 8, 16, 32].map(k => [R(w / k, h / k), R(w / k, h / k)]); this.u.dp.value = A.depthTexture; this.w = w; this.h = h;
  }
  pass(m, a, b, out) { const u = this.u, t = out ?? { width: this.W, height: this.H }; this.q.material = m; u.a.value = a; u.b.value = b; u.px.value.set(1 / t.width, 1 / t.height); this.r.setRenderTarget(out); this.r.render(this.sc, this.cam); }
  // `lamps`: up to seven {position, color, haze} whose light hangs in the air.
  render(scene, cam, lamps = []) {
    const [A, G, B] = this.rt, u = this.u, g = this.gl; this.r.setRenderTarget(A); this.r.render(scene, cam);
    u.iP.value.copy(cam.projectionMatrixInverse); u.Pm.value.copy(cam.projectionMatrix); u.cW.value.copy(cam.matrixWorld); u.cP.value.setFromMatrixPosition(cam.matrixWorld);
    for (let i = 0; i < NL; i++) { const l = lamps[i]; if (l) { u.lp.value[i].copy(l.p); u.lc.value[i].set(l.c.r, l.c.g, l.c.b).multiplyScalar(l.k); } else u.lc.value[i].set(0, 0, 0); }
    this.pass(this.mG, A.texture, null, G); this.pass(this.mB, G.texture, null, B);
    this.pass(this.mP, A.texture, null, g[0][0]); for (let i = 1; i < 5; i++) this.pass(this.mD, g[i - 1][0].texture, null, g[i][0]); let up = g[4][0]; for (let i = 3; i >= 0; i--) { this.pass(this.mU, up.texture, g[i][0].texture, g[i][1]); up = g[i][1]; } u.gl.value = up.texture;
    this.pass(this.mF, A.texture, B.texture, this.lo[0]); u.gl.value = null; this.pass(this.mA, this.lo[0].texture, null, this.lo[1]); this.pass(this.mX, this.lo[1].texture, null, null);
  }
}
