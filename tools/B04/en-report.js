'use strict';
const Reports=((G,B)=>{
  const guard=G.requireThat;
  const compact=obj=>JSON.parse(JSON.stringify(obj,(_,v)=>typeof v==='number'?+v.toFixed(7):v));
  const fields=(item,keys)=>Object.fromEntries(keys.map(k=>[k,item[k]]));
  function base(id,kind,elapsed) {
    return {schema_version:'1.0',project_id:'B04',case_id:id,input_kind:kind,
      evidence_kind:id==='simulation'?'simulation':id==='b01'?'replay':'software_measurement',
      config:{},observed:{},expected:{},outcome:'unknown',
      cost:{external_paid:0,device_minutes:null},elapsed_ms:elapsed,
      limitations:['No hardware or human timing. No device commands.'],evidence_paths:[]};
  }
  function report(run,id,elapsed) {
    const r=base(id,id==='simulation'?'synthetic':id==='b01'?'synthetic_record':'local_pixels',elapsed);
    if(id==='b01') {
      r.config={mount:run.mount,target:run.target};
      r.observed=fields(run,['probes','zero','gain','residual','axis','angle','end_error']);
      r.expected={angle_deg:run.target,tolerance_deg:2};
      r.outcome=run.hit?'pass':'miss';
      r.limitations.push('B01 endpoint comparison only. No measured pixel or millimetre data.');
    } else {
      const {observations,model,result,readings,cfg}=run;
      r.config=cfg??{target:result.target};
      r.observed={samples:observations.map(v=>fields(v,['axis','angle','center','end','error','length'])),
        model,result,readings:readings??null};
      r.expected={tip_mm:result.goal,tolerance_mm:G.tolerance};
      r.outcome=readings?(readings.best.hit?'pass':'miss'):'prediction';
      r.limitations.push('Coplanar markers. Nominal 50 mm radius. A single reading assumes positive 1:1 motion.');
      if(!readings) r.limitations.push('Predicted endpoint only. Raw images omitted. Reopen with original pixels.');
    }
    return compact(r);
  }
  function equal(a,b) {
    if(typeof a==='number') return Number.isFinite(b)&&Math.abs(a-b)<.00002;
    if(a===null||typeof a!=='object') return a===b;
    return b!==null&&typeof b==='object'&&Array.isArray(a)===Array.isArray(b)&&
      Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>equal(a[k],b[k]));
  }
  function runJSON(input) {
    const start=performance.now();
    let run,id;
    if(input?.project_id==='B01') {
      id='b01'; run=G.fromB01(input);
    } else {
      guard(input?.project_id==='B04' && input.schema_version==='1.0','Choose a current B04 or B01 pointer report.');
      guard(input.case_id==='simulation'&&input.config&&typeof input.config==='object'&&!Array.isArray(input.config),
        'This report contains readings only. Import the original photos or B01 file.');
      id='simulation'; run=B.simulate(input.config);
      const rebuilt=report(run,id,0);
      guard(['input_kind','evidence_kind','observed','expected','outcome','config'].every(k=>equal(rebuilt[k],input[k])),
        'The file does not match the recalculated results. Export the original simulation again.');
    }
    return {id,run,data:report(run,id,performance.now()-start)};
  }
  function photo(frames,target) {
    const start=performance.now();
    const {observations,model}=B.calibrate(frames);
    const result=G.plan(model,target),run={observations,model,result,frame:frames[0]};
    return {id:'image',run,data:report(run,'image',performance.now()-start)};
  }
  function verifyImage(image,target,center) {
    const obs=G.measure(image);
    if(center) guard(G.dist(center,obs.center)<.4,'The pivot has moved. Import the calibration photos again.');
    const goal=G.tip([0,0],G.bounded(target,-110,110));
    const error=G.dist(goal,obs.end);
    return compact({angle:obs.angle,end:obs.end,center:obs.center,target,error,hit:error<=G.tolerance});
  }
  function endpoint(image,target){
    const start=performance.now(),v=verifyImage(image,target);
    const data=base('endpoint','local_pixels',performance.now()-start);
    data.observed=v;
    data.config={target};
    data.expected={tip_mm:G.tip([0,0],target),tolerance_mm:G.tolerance};
    data.outcome=v.hit?'pass':'miss';
    data.limitations.push('Single image. No independent evidence of the axis command.');
    return compact(data);
  }
  return {report,runJSON,photo,compact,verifyImage,endpoint};
})(...(typeof module==='undefined'?[Gauge,Bench]:[require('./measure'),require('./scene')]));
if(typeof module!=='undefined') module.exports=Reports;
