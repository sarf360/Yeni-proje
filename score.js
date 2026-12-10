'use strict';
function scoreOpportunity(x){
 const factors=[['freshness',20],['source',20],['buyer',20],['fit',15],['margin',15],['contact',10]];
 let score=0;for(const [k,w] of factors){const v=x[k];if(!Number.isInteger(v)||v<0||v>2)throw new Error('Invalid evidence level');score+=v*w/2}
 const blocked=x.expired||x.rejected;const verified=x.source===2&&x.buyer===2&&x.freshness>0;
 return {score,priority:blocked?'Kapalı':!verified?'Doğrulama gerekli':score>=80?'Yüksek':score>=60?'Orta':'Düşük'};
}
if(typeof module!=='undefined')module.exports={scoreOpportunity};
if(typeof document!=='undefined'){const f=document.getElementById('score');f.onsubmit=e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));const x={};for(const k of ['freshness','source','buyer','fit','margin','contact'])x[k]=Number(d[k]);x.expired=d.expired==='on';x.rejected=d.rejected==='on';const r=scoreOpportunity(x);document.getElementById('result').textContent=r.score+'/100 — '+r.priority;};}
