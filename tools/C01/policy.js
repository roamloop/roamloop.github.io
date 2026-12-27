/* Virtual points. Selection never receives the second page. */
((root, build) => {
  if (typeof module !== 'undefined' && module.exports) module.exports = build();
  else root.TrialPolicy = build();
})(typeof window === 'undefined' ? globalThis : window, () => {
  'use strict';
  const ids = Object.freeze(['A','B','C']);
  const arms = Object.freeze(['none','paid','discount','sponsored']);
  const defaults = Object.freeze({
    priceA:9, priceB:10, priceC:11, riskA:20, riskB:20, riskC:15,
    loss:8, value:18, cost:6, sampleCost:1, credits:100, enabled:true
  });
  const ranges = Object.freeze({priceA:[1,30],priceB:[1,30],priceC:[1,30],
    riskA:[0,100],riskB:[0,100],riskC:[0,100],loss:[0,100],value:[0,100],
    cost:[0,50],sampleCost:[0,20],credits:[0,100]});
  function settings(raw={}) {
    const cfg = Object.assign({}, defaults);
    if (!raw || Object.getPrototypeOf(raw) !== Object.prototype) throw new Error('settings');
    for (const [key, value] of Object.entries(raw)) {
      if (key === 'enabled') {
        if (typeof value !== 'boolean') throw new Error(key);
      } else {
        if (!Object.hasOwn(ranges,key) || !Number.isSafeInteger(value) ||
            value < ranges[key][0] || value > ranges[key][1]) throw new Error(key);
      }
      cfg[key] = value;
    }
    return cfg;
  }
  // score / 500 = quoted price + expected loss, ties by A,B,C.
  function rank(c, sample=null, off=0) {
    return ids.map(id=>{
      const price=c['price'+id]-(id==='B'?off:0);
      const risk5=c['risk'+id]*(id==='B'&&sample===true?1:5);
      return {id,price,risk5,score:price*500+risk5*c.loss};
    }).filter(x=>!(sample===false&&x.id==='B'))
      .sort((x,y)=>x.score-y.score||ids.indexOf(x.id)-ids.indexOf(y.id));
  }
  function organic(c) {
    const entries=rank(c);
    // Human-readable, lossless key. No sponsor, coupon or trial under this key.
    const fingerprint=entries.map(e=>[e.id,e.price,e.risk5,e.score].join('.')).join('/');
    return {entries, fingerprint};
  }
  function choose(buyer, arm, c, left, readSample) {
    if(!arms.includes(arm)) throw new Error('arm');
    const {budget,willingness,exit} = buyer;
    if(!Number.isInteger(budget)||budget<0||!Number.isInteger(willingness)||willingness<0||
       typeof exit!=='boolean'||!Number.isInteger(left)||left<0) throw new Error('order');
    const discount = arm==='discount';
    const funded = arm==='sponsored'||discount;
    const visible = !funded || (c.enabled && left>0);
    const enough = budget >= c.priceB + (arm==='paid'?1:discount?-1:0);
    const shown = !exit && arm!=='none' && visible && enough;
    const trial = shown && (arm==='sponsored'||(arm==='paid' && willingness>=1));
    const paidSample = Number(trial && arm==='paid');
    let sample = null;
    if (trial) {
      sample=readSample();
      if(typeof sample!=='boolean') throw new Error('unavailable sample');
    }
    const quotes=rank(c,sample,Number(discount&&shown));
    const winner=exit?null:(quotes.find(x=>x.price+paidSample<=budget)||null);
    const seller=winner?.id||null;
    const rebate=Number(seller==='B'&&discount&&shown);
    const sponsored=Number(trial&&arm==='sponsored');
    const batch=winner?.price||0;
    const reason=exit?'exit': !seller?'budget': arm==='none'?'ordinary':
        funded&&!c.enabled?'hidden':funded&&!left?'depleted':!enough?'notEligible':
        arm==='paid'&&!trial?'declined':trial?(sample?'samplePass':'sampleFail'):
        rebate?'discountUsed':'discountNotUsed';
    return {seller,quotes,shown,trial,sample,sponsored,rebate,paidSample,batch,
            paid:batch+paidSample,spent:sponsored+rebate,reason,remaining:left-sponsored-rebate};
  }
  function apply(order, arm, c, left) {
    const {id,family,budget,willingness,exit,results} = order;
    const decision=choose({budget,willingness,exit},arm,c,left,()=>results.B.passed[0]);
    const {seller, paid, paidSample, trial, rebate}=decision;
    const delivered=seller?results[seller].passed[1]:false;
    if(typeof delivered!=='boolean') throw new Error('unchecked order');
    const buyer=(delivered?c.value:seller?-c.loss:0)-paid;
    const margin={};
    for(const k of ids) margin[k]=(seller===k?c['price'+k]-c.cost:0) +
      (k==='B'? paidSample - Number(trial)*c.sampleCost - rebate:0);
    return {id,family,arm,budget,willingness,exit,...decision,delivered,buyer,margin,
            won:seller==='B'&&delivered, paidReal:null};
  }
  function total(rows) {
    const group={n:rows.length,shown:0,trial:0,delivered:0,won:0,spent:0,paid:0,
      paidSample:0,batch:0,buyer:0,checkedOut:0,exit:0,margin:{A:0,B:0,C:0},paidReal:null};
    for(const r of rows) {
      for(const field of ['shown','trial','delivered','won','spent','paid','paidSample','batch','buyer','exit'])
        group[field]+=Number(r[field]);
      group.checkedOut+=Number(r.seller!==null);
      for(const k of ids) group.margin[k]+=r.margin[k];
    }
    group.noOrder=group.n-group.checkedOut;
    return group;
  }
  function compare(current,ref,paired) {
    const c=current.total,b=ref.total;
    const lift=c.delivered-b.delivered, sponsorLift=c.won-b.won;
    const out={lift,sponsorLift, netB:c.margin.B-b.margin.B,netBuyer:c.buyer-b.buyer,
      pointsPerExtra:lift>0?c.spent/lift:null,
      pointsPerExtraB:sponsorLift>0?c.spent/sponsorLift:null, gained:null,lost:null};
    if (paired) {
      out.gained=[];out.lost=[];
      const before=new Map(ref.rows.map(x=>[x.id,x]));
      for(const r of current.rows) {
        const base=before.get(r.id);
        if(!base) throw new Error('missing pair');
        if (r.delivered!==base.delivered) out[r.delivered?'gained':'lost'].push(r.id);
      }
    }
    return out;
  }
  function simulate(jobs, raw={}, mode='paired') {
    const c=settings(raw);
    if (!['paired','blocked'].includes(mode)|| !Array.isArray(jobs)||!jobs.length ||
        new Set(jobs.map(j=>j.id)).size!==jobs.length || jobs.some(j=>!arms.includes(j.arm)))
        throw new Error('experiment');
    const groups={};
    for (const arm of arms) {
      let left=c.credits;
      const rows=[];
      for(const job of jobs) {
        if(mode==='blocked'&&job.arm!==arm) continue;
        const r=apply(job,arm,c,left);
        left=r.remaining;
        rows.push(r);
      }
      groups[arm]={rows,total:total(rows),left};
    }
    for (const arm of arms) groups[arm].vsNone=compare(groups[arm],groups.none,mode==='paired');
    return {mode, settings:c, organic:organic(c), groups, realPayments:null};
  }
  return Object.freeze({arms,ids,defaults,ranges,settings,organic,choose,simulate});
});
