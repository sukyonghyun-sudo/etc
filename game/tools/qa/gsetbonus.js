// 12-22 armour sets (R45): stats at 0/2/3/4 set pieces + tooltip hover shot
const path=require('path');const {open}=require('./lib');
(async()=>{const {b,p,errs,step}=await open({query:'?fixed&hq&sets',page:'game/index.html',width:1280,height:720});
await step(5);await p.evaluate(()=>document.getElementById('tnew').click());await p.waitForTimeout(400);await p.evaluate(()=>{const c=document.getElementById('cfy');if(c&&c.offsetParent)c.click();});await step(30);
await p.evaluate(()=>{__dbg.holdWaves();for(const e of __dbg.enemies)e.remove();__dbg.enemies.length=0;});
const r=await p.evaluate(()=>{const u=__dbg.ui;const out=[];const grab=(b,v)=>{const ok=x=>x&&x.base===b&&!x.leg;let it=u.INV.find(ok);for(let n=0;!it&&n<60;n++){u.give(12);it=u.INV.find(ok);}u.INV[u.INV.indexOf(it)]=null;it.v=v;it.name={helm:'잿빛 순례 두건투구',chest:'잿빛 순례 갑주',gloves:'잿빛 순례 토시',boots:'잿빛 순례 각반'}[b];it.aff=[];it.armor=0;return it;};
const st=()=>{u.recalc();const P=__dbg.player;const s=u.PS.stats||u.ST||{};return JSON.stringify({hp:P.maxHp,keys:Object.keys(s).slice(0,4),ar:s.armor,rg:s.regen&&+s.regen.toFixed(1),cr:s.crit,dm:s.dmgPct,lh:s.lifeHit});};
for(const b of ['helm','chest','gloves','boots'])u.EQ[b]=null;out.push('0: '+st());
u.EQ.helm=grab('helm',4);u.EQ.chest=grab('chest',4);out.push('2: '+st());
u.EQ.gloves=grab('gloves',3);out.push('3: '+st());u.EQ.boots=grab('boots',3);out.push('4: '+st());
out.push('TIP '+u.tip(u.EQ.helm).replace(/<[^>]+>/g,' | ').replace(/( \| )+/g,' | '));return out.join('\n');});
console.log(r);await p.evaluate(()=>__dbg.ui.open('inv'));await step(10);
await p.screenshot({path:path.join(process.argv[2]||'.','inv.png')});
const el=await p.$('[data-s="helm"]'); if(el){await el.hover(); await p.waitForTimeout(400); await p.screenshot({path:path.join(process.argv[2]||'.','tip.png')}); console.log('tip shot');}console.log('errs',errs.length,errs.slice(0,3));await b.close();})();
