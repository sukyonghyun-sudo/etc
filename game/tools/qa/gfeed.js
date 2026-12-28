// R165 (K164): on a phone held upright the lines about gold, finds and warnings stay out of the fight (the middle of the picture) and off every button.
// node game/tools/qa/gfeed.js [&feedmid]
const { open } = require('./lib'); const X=process.argv[2]||'';
(async()=>{ let bad=0; for(const [w,h] of [[390,844],[360,740],[430,932],[768,1024]]){ const {b,p,errs}=await open({query:'?fixed&auto&hq&touch'+X,width:w,height:h,ctxOpts:{deviceScaleFactor:1,isMobile:true,hasTouch:true}});
 await p.evaluate(()=>{for(let k=0;k<10;k++)__step(8)});
 const r=await p.evaluate(()=>{const F=document.querySelector('#feed');F.innerHTML='';for(const s of ['피의 기도가 퍼집니다 — 해골 사이로 빠져나가세요','골드 +36','부푼 망자가 부풀어 오릅니다 — 터지기 전에 물러서거나 강타로 끊으세요']){const d=document.createElement('div');d.className='fl';d.textContent=s;F.appendChild(d);}
  const f=F.getBoundingClientRect(),W=innerWidth,H=innerHeight,lap=q=>Math.max(0,Math.min(f.right,q.right)-Math.max(f.left,q.left))*Math.max(0,Math.min(f.bottom,q.bottom)-Math.max(f.top,q.top)),hit=[];
  for(const e of document.querySelectorAll('#stick,#ab .sk,#ab .pslot,#mic .mb,#vit')){const q=e.getBoundingClientRect();if(q.width&&lap(q)>9)hit.push(e.id||e.className);}
  return {feed:[f.left,f.top,f.right,f.bottom].map(Math.round),fight:Math.round(lap({left:W*.25,right:W*.75,top:H*.25,bottom:H*.62})),out:f.left<0||f.right>W,hit}});
 const ok=!r.fight&&!r.hit.length&&!r.out&&!errs.length; if(!ok)bad++; console.log(w+'x'+h,JSON.stringify(r),'errors',errs.length,ok?'ok':'BAD'); await b.close(); }
 console.log(bad?'FAIL':'PASS'); })();
