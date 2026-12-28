// how much of the hero's body is hidden behind foes while the autopilot fights in a crowd. W V S; EXTRA=&query; SHOT=dir keeps the worst moments
const { open } = require('./lib');
const W=+(process.env.W||9),S=+(process.env.S||60),X=process.env.EXTRA||'',SH=process.env.SHOT;
(async()=>{ for(const V of (process.env.V||'2,12,23').split(',').map(Number)){ const {b,p,errs}=await open({query:'?fixed&auto'+X,width:1280,height:720});
 await p.evaluate(([W,V])=>{ const D=__dbg,{THREE:T,renderer:R,scene:S}=D.kit,P=D.player; D.setWave(W-1); D.ui.EQ.weapon={base:'weapon',v:V,rar:2,name:'x',aff:[],ilvl:5}; D.ui.recalc();
  const rt=new T.WebGLRenderTarget(640,360), bk=new T.MeshBasicMaterial({color:0}), wh=new T.MeshBasicMaterial({color:0xffffff}), px=new Uint8Array(640*360*4);
  window.__seen=()=>{ const kids=S.children.map(o=>[o,o.visible]), er=new Set(D.enemies.filter(e=>e.root).map(e=>e.root)), bg=S.background, om=S.overrideMaterial, ac=R.autoClear, sh=R.shadowMap.autoUpdate; S.background=null; R.shadowMap.autoUpdate=false; R.autoClear=false;
   const pass=(f,m,clr)=>{ for(const [o,v] of kids) o.visible=v&&f(o); S.overrideMaterial=m; R.setRenderTarget(rt); if(clr){R.setClearColor(0,1);R.clear();} R.render(S,D.camera); }, cnt=()=>{ R.readRenderTargetPixels(rt,0,0,640,360,px); let n=0; for(let i=0;i<px.length;i+=4) if(px[i]>128) n++; return n; };
   pass(o=>o===P.root,wh,true); const all=cnt(); pass(o=>er.has(o),bk,true); pass(o=>o===P.root,wh,false); const vis=cnt(); for(const [o,v] of kids) o.visible=v; S.background=bg; S.overrideMaterial=om; R.autoClear=ac; R.shadowMap.autoUpdate=sh; R.setRenderTarget(null); return [all,vis]; }; },[W,V]);
 const o=[]; let n=0; for(let k=0;k<S*2;k++){ const r=await p.evaluate(()=>{const D=__dbg,P=D.player; for(let i=0;i<15;i++){ if(P.hp<P.maxHp*.35)P.hp=P.maxHp*.8; __step(1);} if(P.st==='dead'||document.body.classList.contains('cine')) return null; const a=__seen(); return a[0]>40?[a[1]/a[0],D.enemies.filter(e=>e.alive&&e.pos.distanceTo(P.pos)<4).length]:null; }); if(!r||k<16) continue; o.push(r);
  if(SH&&r[0]<.45&&n<8){ await p.screenshot({path:`${SH}/v${V}_${n++}_${Math.round(r[0]*100)}.png`}); } }
 const c=o.map(a=>a[0]).sort((a,b)=>a-b), q=f=>(c[Math.floor(c.length*f)]*100).toFixed(0);
 console.log(X||'now','v',V,'n',c.length,'body seen % p5/p25/p50',q(.05),q(.25),q(.5),'under half',(c.filter(x=>x<.5).length/c.length*100).toFixed(1)+'%','foes<4m',(o.reduce((a,b)=>a+b[1],0)/o.length).toFixed(1),'err',errs.length); await b.close(); } })();
