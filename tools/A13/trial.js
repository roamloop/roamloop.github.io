'use strict';
const Trial = ((core)=>{
 const methods=['native','rows','columns'];
 const defaults=()=>({prices:{native:12,rows:5,columns:22}, wait:{native:80,rows:120,columns:240},
   floor:100,budget:5000,deadline:90000,credit:0,expires:'',beneficiary:'native',fee:266,retry:0});
 function check(c,n,min){
   const bound=(a,max,low=0)=>Number.isSafeInteger(a)&&a>=low&&a<=max;
   if(!c||typeof c!=='object'||typeof c.expires!=='string'||!c.wait||!bound(n,5000,min)||!bound(c.floor,100,1)||!bound(c.deadline,86400000,1)||
     !bound(c.retry,100)||!bound(c.credit,99999)||!bound(c.fee,100000000)||!bound(c.budget,100000000)||
     !methods.includes(c.beneficiary)||methods.some(m=>!bound(c.wait[m],3600000,1)||c.prices!==null&&!bound(c.prices[m],1000000)))
     throw Error('请检查批量、质量、预算、等待时间与每页报价。各项需在标明的范围内。');
   if(c.credit&&(!/^\d{4}-\d{2}-\d{2}$/.test(c.expires)||!Number.isFinite(Date.parse(c.expires))||new Date(c.expires).toISOString().slice(0,10)!==c.expires))
     throw Error('有免费额度时，请填写真实存在的截止日期。');
   return c;
 }
 function signature(p){
    const pts=p.boxes.map(b=>[b.x/p.width,b.y/p.height]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const category=p.status!=='ok'?p.status:pts.some((t,i)=>i&&t[0]-pts[i-1][0]>.18)?'dual':'single';
    return {pts,anchors:pts.map(v=>v[0]),category,code:p.boxes.length>=3?JSON.stringify(p.boxes.map(b=>b.id).sort()):null};
 }
 function near(a,b){
   if(a.code&&a.code===b.code) return true;
   if(a.category!==b.category) return false;
   if(a.pts.length===0||b.pts.length===0) return true;
   // The two sorted anchor lists can be compared in linear time.
   const matches=(xs,ys)=>{
     let j=0;
     for(const x of xs){
       while(j<ys.length&&ys[j]<x-.054)j++;
       if(j===ys.length||ys[j]>x+.054)return false;
     }
     return true;
   };
   return matches(a.anchors,b.anchors)&&matches(b.anchors,a.anchors);
 }
 function partition(pages){
   const sigs=pages.map(signature), parents=pages.map((_,i)=>i);
   function root(x){while(x!==parents[x]) x=parents[x];return x}
   for(let j=0;j<pages.length;j++) for(let i=0;i<j;i++){
      if(near(sigs[i],sigs[j])||(pages[j].family&&pages[i].family===pages[j].family)){
        const a=root(i), b=root(j);parents[Math.max(a,b)]=Math.min(a,b);
      }
   }
   const groups=pages.map((p,i)=>({...p,stratum:sigs[i].category,group:root(i)+1}));
   const strata=[...new Set(groups.map(p=>p.stratum))];
   const pilot=strata.map(k=>groups.find(p=>p.stratum===k));
   const repeat=[], hold=[];
   for(const p of groups){
     if(pilot.includes(p))continue;
     if([...pilot,...hold].some(x=>x.group===p.group))repeat.push(p);
     else hold.push(p);
   }
   return {strata,pilot,hold,repeat,pages:groups,missing:strata.filter(k=>!hold.some(p=>p.stratum===k))};
 }
 function attempt(p,m) {
   const started_at=new Date().toISOString(), start=performance.now();
   const result=core.ids(core.arrange(p,m,null));
   const {exact,first}=core.grade(result,p.want);
   const accepted=p.status!=='ok'?false:p.want?exact:p.count?result.length===p.count:null;
   const duration_us=Math.round((performance.now()-start)*1000);
   return {i:p.i,method:m,status:p.status,result,accepted,first,started_at,duration_ms:Math.round(duration_us/1000),duration_us};
 }
 function grade(rows,pages,m,floor){
   const chosen=pages.map(p=>rows.find(r=>r.i===p.i&&r.method===m));
   const passed=chosen.filter(r=>r?.accepted===true).length;
   const unknown=chosen.filter(r=>r?.accepted==null).length;
   const good=!chosen.length||unknown?null:chosen.every(r=>r.status==='ok')&&100*passed>=floor*chosen.length;
   return {method:m,passed,total:chosen.length,unknown,good};
 }
 function bill(strategy,m,n,t,c,day){
   const active=c.credit>0&&c.expires>=day;
   const trial=strategy==='all'?n:strategy==='direct'?0:t;
   const fee=m!=='columns'&&m&&strategy!=='all'?c.fee:0;
   let total=fee, pilot=0,wait=0,retries=0,units=0,free=0;
   const by_method={};
   for(const id of methods){
     const used=id===m?n:trial;
     const retry=Math.ceil(used*c.retry/100);
     const grant=active&&id===c.beneficiary?c.credit:0;
     const waived=Math.min(used+retry,grant);
     const price=c.prices?.[id]??0;
     const spend=price*(used+retry-waived);
     units+=used+retry;free+=waived;retries+=retry;wait+=(used+retry)*c.wait[id];
     total+=spend;
     pilot+=price*Math.max(0,trial+Math.ceil(trial*c.retry/100)-grant);
     by_method[id]={pages:used,retry,waived,fen:c.prices?spend:null};
   }
   const issue=wait>c.deadline?'time':!c.prices?'unknown':total>c.budget?'budget':null;
   return {strategy,method:m,trial_pages:trial,remaining:n-trial,units,retries,free,wait,
     fee:c.prices?fee:null,total:c.prices?total:null,trial:c.prices?pilot:null,by_method,reason:issue};
 }
 function plan({split,rows},n,c,day) {
   check(c,n,split.pages.length);
   function candidate(strategy,sample){
      const gate=methods.map(m=>grade(rows,sample,m,c.floor));
      const qualified=gate.filter(x=>x.good&&(strategy!=='direct'||x.method==='columns'));
      const options=qualified.map(x=>bill(strategy,x.method,n,sample.length,c,day));
      options.sort((a,b)=>Number(!!a.reason)-Number(!!b.reason)||(a.total??0)-(b.total??0)||a.wait-b.wait);
      const best=options[0]||bill(strategy,strategy==='direct'?'columns':null,n,sample.length,c,day);
      if(!options.length){
        best.reason=gate.some(x=>x.unknown)?'unscored':'quality';
        // With no candidate only the trial itself is defined.
        if(strategy!=='direct'){best.total=null;}
      }
      if(strategy==='first'&&sample.length<split.strata.length)best.reason='coverage';
      else if(!best.reason&&split.missing.length)best.reason='holdout';
      return {...best,gate};
   }
   const direct=candidate('direct',split.pilot);
   const first=candidate('first',split.pilot.slice(0,1));
   const strata=candidate('strata',split.pilot);
   const all=bill('all',null,n,n,c,day);
   // Direct is a counterfactual with no pilot. A real continuation after the
   // comparison must still pay for every trial, including unsuccessful ones.
   const upfront=[direct,first,strata].filter(x=>!x.reason).sort((a,b)=>a.total-b.total)[0]??null;
   const after_trial=upfront?bill('strata',upfront.method,n,split.pilot.length,c,day):null;
   const selected=after_trial?.reason?(!strata.reason?strata:null):upfront;
   const delta=direct.total==null||strata.total==null?null:direct.total-strata.total;
   return {n,day,direct,first,strata,all,upfront,after_trial,selected,delta};
 }
 function audit({split},s,rows,c){
    const methods_checked=methods.map(m=>grade(rows,split.pages,m,c.floor));
    const held=s.selected?grade(rows,split.hold,s.selected.method,c.floor):null;
    const whole=methods_checked.find(r=>r.method===s.selected?.method);
    const outcome=!held?'abstain':held.good&&whole.good?'pass':'reject';
    return {outcome,held,methods_checked,chosen:outcome==='pass'?s.selected.method:null};
 }
 function ranges(pilot,c,day){
   if(!c.prices)return null;
   const slices=[];
   const min=pilot.split.pages.length;
   // Reuse the quality gate. Only the bill changes with volume.
   const qualify=plan(pilot,min,c,day).strata.gate.filter(x=>x.good).map(x=>x.method);
   if(!qualify.length)return null;
   for(let n=min;n<=5000;n++){
      const cost=bill('direct','columns',n,0,c,day).total;
      const other=Math.min(...qualify.map(m=>bill('strata',m,n,pilot.split.pilot.length,c,day).total));
      const sign=Math.sign(cost-other);
      if(slices.at(-1)?.sign===sign)slices.at(-1).end=n;
      else slices.push({start:n,end:n,sign});
   }
   return slices;
 }
 class Ledger {
   constructor(){this.cache=new Map()}
   once(page,m){
     const key=page.i+'-'+m;
     if(!this.cache.has(key))this.cache.set(key,attempt(page,m));
     return this.cache.get(key);
   }
 }
 return {defaults,methods,check,signature,near,partition,attempt,grade,bill,plan,audit,ranges,Ledger};
})(typeof module!=='undefined'?require('./vendor/order.js'):Engine);
if(typeof module!=='undefined') module.exports=Trial;
