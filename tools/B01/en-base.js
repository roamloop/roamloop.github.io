'use strict';
// Browser implementation of the offline reference in lab.py.
const defaults={body:"pointer",target_deg:90,zero_deg:0,direction:1,ratio:1,travel_deg:150,
  speed_dps:90,delay_ms:80,backlash_deg:0,mount_error_deg:0,radius_mm:10,layer_mm:0,slip:0,
  contact_deg:60,hole_mm:3,mount:1,trial:1,fault:"none",calibrated:true,
  mount_reversed:false,auto_calibrate:false};
const bodyNames={pointer:"Paper pointer",flap:"Soft-tip flap",spool:"Paper spool"};
const limits={
  target_deg:["Target angle (°)",-150,150],zero_deg:["Nominal zero (°)",-30,30],
  ratio:["Gear ratio",.5,2],speed_dps:["Speed limit (°/s)",10,180],travel_deg:["Travel per side (°)",15,150],
  backlash_deg:["Backlash (°)",0,12],mount_error_deg:["Mount offset (°)",-25,25],
  radius_mm:["Radius (mm)",4,24],layer_mm:["Layer thickness (mm)",0,2],
  slip:["Slip (0–1)",0,1],contact_deg:["Contact angle (°)",30,130],hole_mm:["Hole diameter (mm)",1,8],
  delay_ms:["Delay (ms)",0,1000],mount:["Mount number",1,999],trial:["Trial number",1,999]
};
const enums={direction:["Nominal direction",[[1,"Forward"],[-1,"Reverse"]]],
 mount_reversed:["Mount direction",[[false,"As specified"],[true,"Reversed"]]],
 calibrated:["Initial state",[[true,"Home set"],[false,"No reference"]]],
 fault:["Reading fault",[["none","None"],["timeout","Timeout"],["disconnect","Disconnect"],["bad_packet","Bad packet"]]]};
const round=n=>Math.round(n*1e6)/1e6;
// Allow binary floating-point noise, far below one unit of report precision.
const EPS=1e-12;
function reportReadings(row){
  if(!row)return null;
  const report={...row};
  for(const k of ["axis_deg","angle_deg","length_mm","zero_deg","gap_deg","residual_deg"])
    if(report[k]!=null)report[k]=round(report[k]);
  return report;
}
const degToRad=a=>a*Math.PI/180;
const timeFor=(q,c)=>c.delay_ms+Math.ceil(Math.abs(q)*1000/c.speed_dps-1e-8);
function configFor(part){
  if(!part || typeof part!=="object"||Array.isArray(part)|| Object.keys(part).some(k=>!Object.hasOwn(defaults,k)))
    throw Error("Use a config object with supported B01 settings only.");
  const c={...defaults,...part};
  if(!Object.keys(bodyNames).includes(c.body)||typeof c.auto_calibrate!=="boolean")
    throw Error("Check the attachment type and calibration setting.");
  for (const [key,[label,min,max]] of Object.entries(limits)){
    if(!Number.isFinite(c[key]) || c[key]<min || c[key]>max)
      throw Error(`${label} must be between ${min} and ${max}.`);
    if(["mount","trial","delay_ms"].includes(key)&&!Number.isInteger(c[key]))throw Error(label+" must be a whole number.");
  }
  for(const [key,[label,choices]] of Object.entries(enums))
    if(!choices.some(([v])=>c[key]===v))throw Error("Check the setting for "+label+".");
  return c;
}
function stateAt(c,axis,t){
  if(axis===null)return {t_ms:t,axis_deg:null,angle_deg:null,length_mm:null,flipped:null};
  const direction=c.direction*(c.mount_reversed?-1:1);
  const joint=Math.sign(axis)*Math.max(0,Math.abs(axis)-c.backlash_deg)*direction*c.ratio;
  const start=c.zero_deg+c.mount_error_deg,angle=start+joint;
  const theta=degToRad(joint)*(1-c.slip);
  const length=c.radius_mm*theta+c.layer_mm*theta*Math.abs(theta)/(4*Math.PI);
  return {t_ms:t,axis_deg:axis,angle_deg:angle,
    length_mm:c.body==="spool"?length:null,flipped:c.body==="flap"?start+EPS<c.contact_deg && c.contact_deg<=angle+EPS:null};
}
function probe(c){
  const samples=[];
  function sample(axis_deg,role){
    const angle_deg=stateAt(c,axis_deg,0).angle_deg;
    samples.push(reportReadings({role,axis_deg,angle_deg,duration_ms:axis_deg?timeFor(axis_deg,c):0}));
    return angle_deg;
  }
  const zero_deg=sample(0,"zero");
  let span=8,delta=sample(span,"probe")-zero_deg;
  if(Math.abs(delta)<.5-EPS){span=Math.min(c.travel_deg,16);delta=sample(span,"extend")-zero_deg;}
  if(Math.abs(delta)<.5-EPS)throw Error("The attachment moved too little to determine its direction.");
  const direction=Math.sign(delta),gap=span-Math.abs(delta)/c.ratio;
  if (gap<-.00001 || gap>12.00001) throw Error("The estimated backlash is outside the model’s range.");
  const gap_deg=Math.min(12,Math.max(0,gap));
  const residual_deg=sample(-14,"verify")-(zero_deg-direction*c.ratio*(14-gap_deg));
  if(Math.abs(residual_deg)>.25+EPS)throw Error("The reverse check failed. Check the mounting settings.");
  return {samples,zero_deg,direction,gap_deg,residual_deg,probe_ms:samples.reduce((s,r)=>s+r.duration_ms,0)};
}
function simulate(options){
  const start=performance.now();
  const c=configFor(options),b=c.body;
  const fit=c.auto_calibrate&&c.calibrated&&c.fault==="none"?probe(c):null;
  const zero=fit&&b!=="spool"?fit.zero_deg:c.zero_deg;
  let command=(c.target_deg-zero)/((fit?.direction??c.direction)*c.ratio);
  if(fit&&Math.abs(command)>1e-9)command+=Math.sign(command)*fit.gap_deg;
  if(Math.abs(command)>c.travel_deg+EPS)throw Error(`The requested shaft angle of ${round(command)}° exceeds the travel limit of ±${c.travel_deg}°. Reduce the target angle or check the gear ratio.`);
  const ideal=c.radius_mm*degToRad(c.target_deg-c.zero_deg);
  const expected={target_deg:c.target_deg,axis_target_deg:round(command),ideal_mm:b==="spool"?round(ideal):null,
    external_tolerance:{pointer:"2 deg",spool:"0.5 mm",flap:"positive crossing"}[b]};
  let outcome=null,axis_reached=null,external_reached=null;
  const timeline=[];
  if(!c.calibrated)outcome="blocked";
  else if(c.fault==="bad_packet")outcome="error";
  else if(c.auto_calibrate&&c.fault!=="none")outcome="unknown";
  else {
    const unknown=c.fault!=="none";
    let end=timeFor(command,c);
    if(unknown)end=c.delay_ms+Math.max(1,Math.floor((end-c.delay_ms)/2));
    const stride=Math.max(20,Math.ceil(end/240));
    let last;
    for(let t=0;;t=Math.min(end,t+stride)){
      const axis=Math.sign(command)*Math.min(Math.abs(command),Math.max(0,t-c.delay_ms)*c.speed_dps/1000);
      last=stateAt(c,unknown&&end===t?null:axis,t);
      timeline.push(reportReadings(last));
      if(t===end)break;
    }
    if(unknown)outcome="unknown";
    else {
      axis_reached=Math.abs(last.axis_deg-command)<1e-4;
      external_reached=b==="pointer"?Math.abs(last.angle_deg-c.target_deg)<=2+EPS:
        b==="flap"?last.flipped:Math.abs(last.length_mm-ideal)<=.5+EPS;
      outcome=axis_reached&&external_reached?"pass":"miss";
    }
  }
  const observed={timeline,end:timeline.at(-1)??stateAt(c,null,0),axis_reached,external_reached,
    motion_requests:timeline.length?1:0,human_calibration_ms:null,hardware:null,calibration:reportReadings(fit)};
  return {schema_version:"1.0",project_id:"B01",case_id:c.auto_calibrate?"calibrate":"simulate",input_kind:"synthetic",
    evidence_kind:"simulation",config:c,observed,expected,outcome,cost:{external_paid:0,device_minutes:null},
    elapsed_ms:round(performance.now()-start),limitations:["Single-axis kinematic simulation only. Force, heat, electrical behaviour and physical safety have not been tested."],evidence_paths:[]};
}
function matches(a,b){
  if(typeof b==="number")return typeof a==="number"&&Math.abs(a-b)<=1.0001e-6;
  if(!b||typeof b!=="object")return a===b;
  return !!a&&typeof a==="object"&&Array.isArray(a)===Array.isArray(b)
      &&Object.keys(a).length===Object.keys(b).length&&Object.keys(b).every(k=>matches(a[k],b[k]));
}
function verify(r){
  if(!r||r.project_id!=="B01"||r.schema_version!=="1.0"||!["simulation","replay"].includes(r.evidence_kind)||!r.observed)
    throw Error("Choose a single B01 simulation report or a simulate or calibrate request.");
  const answer=simulate(r.config);
  if(!Object.hasOwn(r.observed,"calibration")&&!Object.hasOwn(r.config,"auto_calibrate"))r.observed.calibration=null;
  if(!matches(r.observed,answer.observed)||!matches(r.expected,answer.expected)||r.outcome!==answer.outcome)
    throw Error("The target, timeline or outcome does not match the settings. Choose the original, complete file.");
  return {...answer,case_id:"replay",input_kind:"simulation_log",evidence_kind:"replay"};
}
function csvOf(r){
  const c=r.config,e=r.expected;
  const head="project_id,schema_version,evidence_kind,body,mount,trial,target_deg,axis_target_deg,t_ms,axis_deg,angle_deg,length_mm,flipped,axis_reached,external_reached,outcome";
  const prefix=["B01",r.schema_version,r.evidence_kind,c.body,c.mount,c.trial,c.target_deg,e.axis_target_deg];
  const rows=r.observed.timeline.map((x,i,a)=>[...prefix,x.t_ms,x.axis_deg,x.angle_deg,x.length_mm,x.flipped,
    ...(i===a.length-1?[r.observed.axis_reached,r.observed.external_reached,r.outcome]:[null,null,null])].join(","));
  return [head,...rows,""].join("\r\n");
}

function template(c){
  const hole=(x,y)=>`<circle class="cut" cx="${x}" cy="${y}" r="${c.hole_mm/2}"/>
    <path class="center" d="M${x-5} ${y}h10 M${x} ${y-5}v10"/>`;
  const ticks=Array.from({length:31},(_,i)=>{
    const a=i*10-150;
    return `<g transform="rotate(${a} 105 122)"><path class="cut" d="M105 51v${a%30?2:5}"/>
      ${a%30?"":`<text x="105" y="49" text-anchor="middle" transform="rotate(${-a} 105 47)">${a}°</text>`}</g>`;
  }).join("");
  const circumference=round(2*Math.PI*c.radius_mm);
  const paper={
    spool:`<text x="15" y="44">Spool wall · Radius ${c.radius_mm} mm · Length ${circumference} mm</text>
      <text x="15" y="96">Keep the 8 mm glue tab beyond the dashed line.</text>
      <rect class="cut" x="20" y="53" width="${circumference+8}" height="35"/>
      <path class="fold" d="M${20+circumference} 53v35"/>
      <text x="15" y="106">End discs · Align the two centre marks.</text>
      ${[52,127].map(x=>`<circle class="cut" cx="${x}" cy="138" r="${c.radius_mm}"/>${hole(x,138)}`).join("")}
      <text x="15" y="188">Measuring tape · Short marks every 1 mm, long marks every 10 mm</text>
      <rect class="cut" x="20" y="198" width="170" height="18"/>
      ${Array.from({length:161},(_,i)=>`<path class="cut" d="M${25+i} 198v${i%10?2:5}"/>${i%10?"":`<text x="${25+i}" y="211" text-anchor="middle">${i}</text>`}`).join("")}
      <text x="15" y="235">Single layer only. Paper thickness and glue change the actual radius.</text>`,
    pointer:`${ticks}<circle class="cut" cx="105" cy="122" r="82"/>${hole(105,122)}
      <path class="fold" d="M105 57v57"/>
      <text x="105" y="174" text-anchor="middle">Clockwise is positive</text>
      <path class="cut" d="M25 219h19l61 8-61 8H25z"/>${hole(35,227)}
      <text x="111" y="229">Pointer · 70 mm from pivot to tip</text>`,
    flap:`<text x="15" y="44">Arm and soft tip · 65 mm from shaft centre to contact point</text>
      <rect class="cut" x="20" y="54" width="84" height="18" rx="3"/>${hole(30,63)}
      <circle class="fold" cx="95" cy="63" r="6"/><text x="110" y="65">Dashed circle = contact point</text>
      <text x="15" y="95">Card · Fold along the dashed line to form the fixed pivot.</text>
      <rect class="cut" x="20" y="105" width="66" height="65"/>
      <path class="fold" d="M20 115h66"/>
      <text x="53" y="143" style="font-size:10px" text-anchor="middle">Flip</text>
      <path class="cut" d="M112 113h56M140 113v48M119 116l21-7 21 7"/>
      <path class="fold" d="M140 113l40 28M140 161Q160 161 180 141"/>
      <text x="112" y="102">Side view · Pivot at the top edge</text>
      <text x="15" y="193">The shaft turns the arm. The soft tip pushes the card around the fixed pivot.</text>
      <text x="15" y="204">Contact at ${c.contact_deg}° in the simulation. Approach from below to flip the card.</text>
      <text x="15" y="215">This pattern shows the geometry only. It cannot predict the force required.</text>`
  };
  if(c.body==="spool"&&c.hole_mm>=2*c.radius_mm)throw Error("The hole covers the entire end disc. Reduce the hole diameter or increase the spool radius.");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 210 297">
    <style>text{font-family:Arial,"PingFang SC",sans-serif;fill:#142a2d;font-size:4px}.cut,.fold,.center{fill:none;stroke:#172b30;stroke-width:.3}.fold{stroke:#385875;stroke-dasharray:2 1}.center{stroke:#933317}</style>
    <rect width="210" height="297" fill="white"/>
    <text x="15" y="18" style="font-size:6px;font-weight:bold">BodyAPI / B01 · ${bodyNames[c.body]}</text>
    <text x="15" y="28">Print on A4 at 100%. Turn off “Fit to page” and measure the check bar first.</text>
    ${paper[c.body]}
    <text x="15" y="251">Cut along solid lines. Hole diameter ${c.hole_mm} mm. Fit to a shaft is untested.</text>
    <path class="cut" d="M15 265h50 M15 262v6 M65 262v6"/>
    <text x="71" y="266">50 mm check bar</text>
    <text x="15" y="280">Paper model only. This pattern gives no wiring or motor control instructions.</text>
  </svg>`;
}

// JSON.parse alone drops earlier values when two keys are equal.
// After syntax validation, inspect only structural tokens and quoted keys.
function readJSON(source){
  const value=JSON.parse(source),objects=[];
  for(const m of source.matchAll(/"(?:[^"\\]|\\.)*"\s*:?|[{}]/g)){
    const token=m[0];
    if(token==="{")objects.push(new Set());
    else if(token==="}")objects.pop();
    else if(token.endsWith(":")){
      const key=JSON.parse(token.slice(0,-1));
      if(objects.at(-1).has(key))throw Error("Duplicate JSON key");
      objects.at(-1).add(key);
    }
  }
  return value;
}
