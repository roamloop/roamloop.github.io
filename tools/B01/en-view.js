"use strict";
const $=id=>document.getElementById(id);
const set=(id,t)=>$(id).textContent=t;
const fmt=(n,d=2)=>!Number.isFinite(n)?"—":Number(n.toFixed(d)).toString();
const degrees=n=>n==null?"—":fmt(n)+"°";
const initial={...defaults,body:"spool"};
let cfg={...initial}, report=null,mode="preview",frame=0,request=null;
const center=[180,158];
const rotate=a=>`rotate(${a} 180 158)`;
const point=(a,r)=>[180+r*Math.sin(degToRad(a)),158-r*Math.cos(degToRad(a))];
const spoke=(a,r1,r2)=>`M${point(a,r1).join(" ")} L${point(a,r2).join(" ")}`;
const arc=(a,b,r)=>`M${point(a,r).join(" ")} A${r} ${r} 0 ${Math.abs(a-b)>180?1:0} ${a>b?0:1} ${point(b,r).join(" ")}`;
const gauge=`<circle cx="180" cy="158" r="105" fill="#fafbf6" stroke="#b3c6bd"/>
 <path d="${arc(-150,150,117)}" stroke="#9ab2a7" fill="none"/>
 ${Array.from({length:61},(_,i)=>{
   const a=-150+i*5,[x,y]=point(a,a===0?144:149);
   return `<path d="${spoke(a,a%30?111:105,117)}" stroke="${a%30?"#86a49d":"#344f4b"}" stroke-width="${a%30?1:1.7}"/>
    ${a%30?"":`<text text-anchor="middle" x="${x}" y="${y+5}">${a}°</text>`}`;
 }).join("")}
 <path d="M78 158h204 M180 55v206" stroke="#c4d1cb" stroke-dasharray="2 4"/>`;
function reel(c,r){
  const radius=33+1.5*c.radius_mm,y=158+radius-13,shift=(r.length_mm??0)*1.35;
  const edge=Math.max(201,Math.min(286,264-shift));
  const tape=`<path d="M180 ${y}H${edge}v19H180z" fill="#f4d69a" stroke="#805b26" />
    ${Array.from({length:26},(_,i)=>edge-7*i<182?"":`<path d="M${edge-7*i} ${y+1}v${i%5?4:9}" stroke="#88602b"/>`).join("")}
    <path d="M${edge} ${y}v19" stroke="#ad451e" stroke-width="3"/>
    <path d="M264 ${y-5}v29" stroke="#9a471e" stroke-dasharray="3 3" stroke-width="1.6"/>`;
  const rings=Array.from({length:4},(_,i)=>`<circle cx="180" cy="158" r="${radius-i*3.8}" stroke="#8d662f" stroke-width="1" fill="none"/>`).join("");
  return `${tape}<g transform="${rotate(r.angle_deg??0)}">
    <circle cx="180" cy="158" r="${radius}" fill="#efd099"/>
    ${rings}<circle cx="180" cy="158" r="${radius-15}" fill="#fff9ed" stroke="#97713c"/>
    <path d="M174 ${158-radius}h12v18h-12z" fill="#076255"/>
    <path d="M180 ${158-radius+5}V64" stroke="#075d51" stroke-width="4" stroke-linecap="round"/>
    <path d="M173 70l7-13 7 13" fill="#075d51"/>
    </g>`;
}
function attachment(c,r){
  if(r.angle_deg===null)return '<text text-anchor="middle" x="180" y="165">No reading</text>';
  if(c.body==="spool")return reel(c,r);
  const head=c.body==="flap"?`<rect x="174" y="72" width="12" height="99" fill="#bedad0" stroke="#075d51" stroke-width="2" rx="4"/>
    <circle cx="180" cy="75" r="9" fill="#126858" stroke="#064a41" stroke-width="2"/>`:
    `<path d="M167 179V141L180 56L193 141V179Z" fill="#74b49d" stroke="#075d51" stroke-width="2"/>
    <path d="M180 57L193 142V179H180Z" fill="#075d51"/><path d="M167 140h26" stroke="#075d51" stroke-dasharray="3 3"/>`;
  let card="";
  if(c.body==="flap"){
    const [x,y]=point(c.contact_deg,77);
    card=`<g transform="translate(${x} ${y})"><path d="M-31 0H31" stroke="#243d38" stroke-width="6"/>
     <rect x="-24" y="${r.flipped?-40:2}" width="48" height="38" rx="4" fill="${r.flipped?"#f7cd80":"#f8e7bd"}" stroke="#946233"/>
     <text x="0" y="${r.flipped?-15:27}" text-anchor="middle">${r.flipped?"Up":"Set"}</text>
     <circle cx="-29" cy="0" r="5" fill="#1e4039"/><circle cx="29" cy="0" r="5" fill="#1e4039"/></g>`;
  }
  return card+`<g transform="${rotate(r.angle_deg)}">${head}</g>`;
}
function draw(c,r){
  const a=c.target_deg,[x,y]=point(a,117);
  const origin=c.zero_deg+c.mount_error_deg;
  const trace=r.angle_deg==null?"":`<path d="${arc(origin,r.angle_deg,101)}" stroke="#3a8978" stroke-width="4" fill="none"/>`;
  const cap=r.axis_deg==null?"":`<g transform="${rotate(r.axis_deg)}">
    <circle cx="180" cy="158" r="16" fill="#25433f" stroke="#eff6ef" stroke-width="2"/>
    <circle cx="180" cy="158" r="8" fill="#cbded7"/>
    <path d="M175 158h10" stroke="#25433f" stroke-width="2"/>
    <circle cx="180" cy="146" r="2.5" fill="#fff"/></g>`;
  $("dial").innerHTML=gauge+trace+attachment(c,r)+
    `<path d="${spoke(a,r.angle_deg==null?61:17,113)}" stroke="#bd501a" stroke-width="2.4" stroke-dasharray="5 4"/>
    <circle cx="${x}" cy="${y}" r="7" fill="#fff5df" stroke="#c45320" stroke-width="3"/>${cap}`;
}
function status(title,detail,warn=false){
  set("conclusion",title);set("reason",detail);
  $("verdict").classList.toggle("warn",warn);
}
function verdict(r,finished){
  const {config:c,expected:e,observed:o,outcome}=report;
  const isSlip=c.body==="spool",isFlap=c.body==="flap";
  const pre=mode==="preview"?"Shaft on target · ":"Shaft reached target · ";
  const ref=isSlip?`Ideal travel ${fmt(e.ideal_mm)} mm`:isFlap?`Contact at ${degrees(c.contact_deg)}`:`Target ${degrees(c.target_deg)}`;
  if(!finished)return status(request?"Simulating motion":"Reviewing the run",`Attachment angle ${degrees(r.angle_deg)}. ${ref}.`);
  if(outcome==="blocked")return status("Run blocked. No reference position.","No motion was requested. Set Initial state to “Home set” in Simulation settings.",true);
  if(outcome==="error")return status("Run blocked. Bad data packet.","No motion was requested. Set Reading fault to “None” and try again.",true);
  if(outcome==="unknown")return status((c.fault==="timeout"?"Reading timed out":"Connection lost")+". Final position unknown.",
      o.motion_requests?"The final reading is missing. The previous frame cannot replace it. Set Reading fault to “None” and try again.":"The reading failed before probing. No motion was requested. Set Reading fault to “None” and try again.",true);
  if(isSlip){
    const diff=r.length_mm-e.ideal_mm;
    const reason=`${ref}. Error ${Math.abs(diff)<.005?"< 0.01 mm":(diff<0?"−":"+")+fmt(Math.abs(diff))+" mm"}.`;
    const result=o.external_reached?"Tape in range":r.length_mm===0?"Tape did not move":r.length_mm*e.ideal_mm<0?"Tape moved the wrong way":"Tape out of range";
    return status(pre+result,reason,!o.external_reached);
  }
  if(isFlap)return status(pre+(r.flipped?"Card flipped":"Card did not flip"),
      `${ref}. The arm turned from ${degrees(c.zero_deg+c.mount_error_deg)} to ${degrees(r.angle_deg)}.`,!r.flipped);
  const diff=r.angle_deg-c.target_deg;
  status(pre+(o.external_reached?"Tip in range":"Tip out of range"),
    `${ref}. Tip error ${degrees(Math.abs(diff))}. Tolerance ±2°.`,!o.external_reached);
}
function render(i){
  const {config:c,observed:o,expected:e}=report;
  frame=i;
  const r=o.timeline[i]??o.end,last=i>=o.timeline.length-1;
  draw(c,r);
  set("phase",request?"Running":!last?"Review":{preview:"Preview",run:"Result",fit:"Calibrated",replay:"Verified run"}[mode]);
  set("command",degrees(e.axis_target_deg));
  set("shaft",degrees(r.axis_deg));
  set("effectTitle",{pointer:"Tip angle",flap:"Flipped?",spool:"Tape travel"}[c.body]);
  $("effect").innerHTML=r.angle_deg==null?"—":c.body==="spool"?fmt(r.length_mm)+' <small>mm</small>':
      c.body==="pointer"?degrees(r.angle_deg):(r.flipped?"Yes":"No");
  $("scrub").value=i;
  set("clock",r.t_ms+" ms");
  $("play").setAttribute("aria-label",request?"Pause":"Play the run");
  set("play",request?"Ⅱ":"▶");
  verdict(r,last);
}
function stop(){
  if(request)cancelAnimationFrame(request);
  request=null;
}
function animate(from){
  stop();
  const rows=report.observed.timeline;
  if(rows.length<2)return;
  const start=performance.now()-rows[from].t_ms;
  let pos=from;
  function step(t){
    while(pos<rows.length-1&&rows[pos+1].t_ms<=t-start)pos++;
    if(pos===rows.length-1)stop();
    else request=requestAnimationFrame(step);
    render(pos);
  }
  request=requestAnimationFrame(step);
  render(pos);
}

function showFit(cal,c){
  $("fitSummary").hidden=!cal;
  if(!cal)return;
  let before;
  try{
    const baseline=simulate({...c,auto_calibrate:false});
    const end=baseline.observed.end;
    before="Before calibration, "+({pointer:"the tip was at "+degrees(end.angle_deg),spool:"the tape travelled "+fmt(end.length_mm)+" mm",flap:end.flipped?"the card flipped":"the card did not flip"}[c.body])+". ";
  }catch{before="The original command exceeded the travel limit. ";}
  set("fitText",before+`Estimated zero ${degrees(cal.zero_deg)}, ${cal.direction>0?"forward":"reverse"} direction, backlash ${degrees(cal.gap_deg)}. Reverse check error ${degrees(cal.residual_deg)}.`);
  const labels={probe:"Probe",zero:"Read zero",extend:"Wider probe",verify:"Reverse check"};
  $("probes").innerHTML=cal.samples.map(s=>`<tr><td>${labels[s.role]}</td><td>${degrees(s.axis_deg)}</td>
    <td>${degrees(s.angle_deg)}</td><td>${s.duration_ms} ms</td></tr>`).join("");
}
function setPressed(id,value){
  for(const option of $(id).querySelectorAll("button"))option.setAttribute("aria-pressed",String(value===option.dataset.value));
}
function message(text=""){
  set("alert",text);$("alert").hidden=!text;
}
function activate(result,kind,moving=false){
  stop();
  message();
  report=result;mode=kind;cfg={...report.config};
  const rows=report.observed.timeline;
  $("scrub").max=Math.max(0,rows.length-1);
  $("csv").disabled=!rows.length;
  $("json").disabled=$("paper").disabled=$("run").disabled=$("fit").disabled=false;
  $("play").disabled=$("scrub").disabled=rows.length<2;
  set("batch",`Mount ${cfg.mount} · Trial ${cfg.trial} · ${rows.length} ${rows.length===1?"frame":"frames"}`);
  const hints={spool:`Radius ${fmt(cfg.radius_mm)} mm, slip ${fmt(cfg.slip*100)}%. `,
      flap:`Contact at ${degrees(cfg.contact_deg)}. Approach from below. `,pointer:`Mount offset ${degrees(cfg.mount_error_deg)}. `};
  set("hint",report.observed.calibration?`Calibrated with ${report.observed.calibration.samples.length} readings. See results below.`:
      cfg.mount_reversed?"The mount is reversed. Select Calibrate to detect the direction and retry this target.":
      hints[cfg.body]+(cfg.slip===1&&cfg.body==="spool"?"Calibration cannot correct tape slip.":"Adjust settings below."));
  set("run",report.observed.calibration?"Run uncorrected":"Run simulation");
  showFit(report.observed.calibration,cfg);
  syncLabels();
  render(Math.max(0,rows.length-1));
  if(moving&&!matchMedia("(prefers-reduced-motion: reduce)").matches)animate(0);
}
function syncLabels(){
  const c=cfg;
  set("targetValue",degrees(c.target_deg));
  set("paramBrief",`${fmt(c.speed_dps)}°/s · ${fmt(c.delay_ms)} ms delay · ${degrees(c.backlash_deg)} backlash`);
  setPressed("attachments",c.body);
  const ideal=!c.mount_reversed&&c.mount_error_deg===0&&c.backlash_deg===0&&c.fault==="none"&&c.calibrated&&
    (c.body!=="spool"||(!c.slip&&!c.layer_mm));
  setPressed("scenes",ideal?"ideal":c.mount_reversed?"mirror":c.slip===1&&c.body==="spool"?"slip":null);
}
function update(kind="preview",moving=false){
  cfg.auto_calibrate=kind==="fit";
  try{activate(simulate(cfg),kind,moving);}
  catch(e){
    stop();report=null;
    syncLabels();
    message(e.message);
    for(const k of ["csv","json","paper","play","scrub","run","fit"])$(k).disabled=true;
    for(const k of ["command","shaft","effect","batch","clock","hint"])set(k,"—");
    set("phase","Check input");
    status("Check the settings",e.message,true);
    $("dial").innerHTML=gauge;
    $("fitSummary").hidden=true;
  }
}
function field(k){
  const label=document.createElement("label");
  const info=limits[k]||enums[k];
  label.textContent=info[0];
  const input=document.createElement(limits[k]?"input":"select");
  input.id=k;
  if(limits[k]){
    input.type="number";input.min=info[1];input.max=info[2];
    input.step=["mount","trial","delay_ms"].includes(k)?"1":"any";
    input.title=`${info[1]} – ${info[2]}`;
  }else for(const [value,text] of info[1])input.add(new Option(text,String(value)));
  input.value=cfg[k];
  input.oninput=()=>{
    cfg[k]=limits[k]?input.valueAsNumber:info[1].find(([v])=>String(v)===input.value)[0];
    update();
  };
  label.append(input);
  return label;
}
function fields(){
  $("target_deg").value=cfg.target_deg;
  $("specific").innerHTML=cfg.body==="pointer"?"":`<h3>${bodyNames[cfg.body]}</h3><div class="fields"></div>`;
  if(cfg.body!=="pointer")$("specific").lastChild.append(...(cfg.body==="spool"?["radius_mm","layer_mm","slip"]:["contact_deg"]).map(field));
  $("mechanics").replaceChildren(...["zero_deg","direction","ratio","travel_deg","backlash_deg","mount_error_deg","mount_reversed","hole_mm"].map(field));
  $("runFields").replaceChildren(...["speed_dps","delay_ms","mount","trial","calibrated","fault"].map(field));
}
function choose(next){
  cfg=next;fields();update();
}
$("attachments").onclick=e=>{
  const body=e.target.closest("button")?.dataset.value;
  if(body)choose({...cfg,body});
};
$("scenes").onclick=e=>{
  const scene=e.target.closest("button")?.dataset.value;
  if(!scene)return;
  const base={...cfg,mount_reversed:false,mount_error_deg:0,backlash_deg:0,slip:0,layer_mm:0,fault:"none",calibrated:true};
  choose(scene==="ideal"?base:scene==="slip"?{...base,body:"spool",slip:1}:{...base,mount_reversed:true});
};
$("target_deg").oninput=e=>{cfg.target_deg=Math.round(e.target.valueAsNumber);update();};
function drag(e){
  const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($("dial").getScreenCTM().inverse());
  if(Math.hypot(p.x-center[0],p.y-center[1])<30)return;
  const angle=Math.round(Math.atan2(p.x-center[0],center[1]-p.y)*180/Math.PI);
  cfg.target_deg=Math.min(150,Math.max(-150,angle));
  $("target_deg").value=cfg.target_deg;update();
}
$("dial").onpointerdown=e=>{if(e.button===0){$("dial").setPointerCapture(e.pointerId);drag(e);}};
$("dial").onpointermove=e=>{if($("dial").hasPointerCapture(e.pointerId))drag(e);};
$("run").onclick=()=>update("run",true);
$("fit").onclick=()=>update("fit",true);
$("play").onclick=()=>{
  if(request){stop();render(frame);}
  else animate(frame===report.observed.timeline.length-1?0:frame);
};
$("scrub").oninput=e=>{stop();render(Number(e.target.value));};
$("reset").onclick=()=>{choose({...initial});$("parameters").open=$("explanation").open=false;};
function download(name,content,type){
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([content],{type}));
  a.download=name;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
const fileName=ext=>`B01-${cfg.body}-m${cfg.mount}-t${cfg.trial}.${ext}`;
$("json").onclick=()=>download(fileName("json"),JSON.stringify(report,null,2),"application/json");
$("csv").onclick=()=>download(fileName("csv"),csvOf(report),"text/csv;charset=utf-8");
$("paper").onclick=()=>{
  try{message();download(fileName("svg"),template(cfg),"image/svg+xml");}
  catch(e){message(e.message);$("alert").scrollIntoView({block:"nearest"});}
};
$("import").onclick=$("smallImport").onclick=()=>$("file").click();
$("file").onchange=async e=>{
  const file=e.target.files[0];e.target.value="";
  if(!file)return;
  try{
    if(file.size>2e6)throw Error("The file exceeds the 2 MB limit.");
    let input;
    try{input=readJSON(await file.text());}
    catch{throw Error("Cannot read the JSON file. Check the syntax and remove any duplicate keys.");}
    const isRequest=["simulate","calibrate"].includes(input?.op);
    if(isRequest&&Object.keys(input).some(k=>!["op","config"].includes(k)))throw Error("The request contains an unknown field. Use only op and config.");
    const answer=isRequest?simulate({...configFor(input.config===undefined?{}:input.config),...(input.op==="calibrate"?{auto_calibrate:true}:{})}):verify(input);
    activate(answer,isRequest?(answer.config.auto_calibrate?"fit":"run"):"replay");fields();
    document.querySelector(".workbench").scrollIntoView({block:"nearest"});
  }catch(e){message(e.message+" Your settings are unchanged.");$("alert").scrollIntoView({block:"nearest"});}
};
choose({...initial});
