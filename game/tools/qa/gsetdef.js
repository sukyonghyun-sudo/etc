// 12-22 armour sets (R45): without ?sets no set kind drops or loads; with ?sets they do
const {open}=require('./lib');
(async()=>{for(const q of ['?fixed&hq','?fixed&hq&sets']){const {b,p,errs,step}=await open({query:q,page:'game/index.html',width:960,height:540});
await step(5);await p.evaluate(()=>document.getElementById('tnew').click());await p.waitForTimeout(400);await p.evaluate(()=>{const c=document.getElementById('cfy');if(c&&c.offsetParent)c.click();});await step(20);
const r=await p.evaluate(()=>{const u=__dbg.ui,cnt={};for(let i=0;i<40;i++){u.give(12);for(const it of u.INV)if(it&&['helm','chest','gloves','boots'].includes(it.base)){const k=it.base+it.v;cnt[k]=(cnt[k]||0)+1;}for(let j=0;j<u.INV.length;j++)u.INV[j]=null;}
return JSON.stringify({mant:Object.keys(__dbg.MANT.m||{}),helm:Object.keys(__dbg.HELM.m||{}),cnt});});
console.log(q,r,'errs',errs.length);await b.close();}})();
