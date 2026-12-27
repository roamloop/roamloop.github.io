'use strict';
const $=id=>document.getElementById(id);
const S=Simulator, storageKey='A16-simulation-1';
const scenes={split:'Split vote, late reply',silent:'No replies',partial:'Partial delivery',reordered:'Out of order and retried',complete:'All on time',custom:'Custom events'};
const names={accepted:'Accepted',duplicate:'Duplicate',collision:'ID conflict',taken:'Slot taken',
  late:'Late',after_complete:'After close',after_cancelled:'After cancellation',
  expired:'Expired',cancelled:'Cancelled',complete:'Complete',pending:'Ready',resumed:'Resumed'};
const explanations={accepted:'This is the first valid reply for that slot.',duplicate:'The ID and answer match an earlier reply. It counts once.',
  collision:'The ID matches a different answer. The first one stands. The new one goes to the archive.',taken:'This slot is full. The extra reply goes to the archive.',
  late:'This arrived at or after the deadline. It stays in the log and carries no vote.',after_complete:'All slots were full. This reply goes to the archive.',
  after_cancelled:'The cancellation is final. This reply cannot reopen the task.',expired:'The deadline locks in the replies. Anything later goes to the archive.',
  cancelled:'Earlier replies stay on file. The workflow cannot resume.',complete:'All slots are full. The wait ends here.',
  pending:'Replies are ready. Picking them up twice still resumes the workflow only once.',resumed:'This version has one receipt. You can start the next round.'};
const set=(id,value)=>$(id).textContent=value;
const node=(tag,text,cls='')=>{const el=document.createElement(tag);el.textContent=text;el.className=cls;return el;};
const demo=()=>S.tape({},undefined,7);
let t=demo(), timer, toast, confirmAction;
let local=true;
try {const old=localStorage.getItem(storageKey);if(old)t=S.parse(JSON.parse(old));}
catch {local=false;}
function notify(text){
  clearTimeout(toast);
  set('notice',text);
  toast=setTimeout(()=>set('notice',''),3400);
}
function alertUser(error){
  pause();
  set('alert',error.message+' Your replay is unchanged.');
  $('alert').hidden=false;
  $('alert').scrollIntoView({block:'nearest'});
}
function resetErrors(){$('alert').hidden=true;set('notice','');}
function store(){
  try {localStorage.setItem(storageKey,JSON.stringify(t));local=true;}
  catch {local=false;}
}
function download(obj,name) {
  const href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'}));
  const a=document.createElement('a');
  a.href=href;a.download=name+'.json';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(href),30000);
}
const job=()=>t.config.task_id+'-v'+t.config.version;
const finish=()=>Math.max(t.config.deadline+2,...t.events.map(e=>e.at));
let horizon=0;
function end(){
  return horizon=Math.min(240,Math.max(horizon,finish(),t.cursor,Math.ceil(t.config.deadline*1.42)));
}
function pause(){clearInterval(timer);timer=null;set('play','Play');}
function seek(cursor,active=false){
  if(!active)pause();
  resetErrors();
  t.cursor=cursor;
  store();
  render();
}
function tick(){
  const next=t.cursor>=finish()?0:t.cursor+1;
  if(next>=finish())pause();
  seek(next,true);
}
function append(kind){
  pause();resetErrors();
  const future=t.events.filter(e=>e.at>t.cursor && e.kind!=='deliver');
  const change=()=>{
    const events=t.events.filter(e=>!future.includes(e));
    events.push({kind,at:t.cursor});
    events.sort((a,b)=>a.at-b.at);
    try{
      t=S.parse({...t,events});
      seek(t.cursor);
      notify(kind==='cancel'?'Cancelled. Skip ahead to inspect later replies.':'Resumed once · receipt '+job());
    } catch(error){alertUser(error);}
  };
  if(future.length)confirmChange('Replace later actions?','Replies stay on the timeline. This replaces later cancellations or restarts. Save a copy first.','Replace actions',change);
  else change();
}
function pins(){
  const m=end();
  $('clock').max=m;$('clock').value=t.cursor;
  $('clock').setAttribute('aria-valuetext',t.cursor+' min, due at '+t.config.deadline+' min');
  set('digits','Minute '+t.cursor);
  set('end',m+'′');
  set('due','Due '+t.config.deadline+'′');
  $('due').style.left=(t.config.deadline/m*100)+'%';
  $('due').style.transform='translateX(-50%)';
  const holder=$('pins');
  holder.replaceChildren();
  const w=holder.clientWidth;
  const dueWidth=$('due').offsetWidth/2;
  const dueX=w*t.config.deadline/m;
  const safeX=Math.min(w-dueWidth-45,Math.max(dueWidth+20,dueX));
  $('due').style.transform='translateX(calc(-50% + '+(safeX-dueX)+'px))';
  $('due').style.setProperty('--offset',(dueX-safeX)+'px');
  const groups=new Map();
  t.events.filter(e=>e.kind==='deliver').forEach(e=>groups.set(e.at,(groups.get(e.at)||0)+1));
  let last=-90;
  for(const [at,n] of groups) {
    const x=at/m*w;
    if(x-last<(at<100&&n===1?28:46)) continue;
    const tag=node('span',n>1?n+'×':at+'′',at<=t.cursor?'seen':'');
    tag.style.left=at/m*100+'%';
    holder.append(tag);last=x;
  }
}
function eventLog(o){
  const box=$('log');
  const expanded=Array.from(box.children).map(x=>x.open);
  box.replaceChildren();
  if(!o.history.length) box.append(node('p','No replies yet. Move the clock forward or pick another scenario.','empty'));
  const labels={pending:'Ready to collect',expired:'Deadline reached',cancelled:'Replies closed',complete:'All slots full',resumed:'Workflow continues'};
  o.history.forEach((e,i)=>{
    const item=document.createElement('details');
    item.open=!!expanded[i];
    const top=document.createElement('summary');
    if(!['accepted','complete','resumed','pending'].includes(e.kind)) item.className='flag';
    top.append(node('time',e.at+' min'),node('b',e.id?'Slot '+e.slot+' chose '+e.choice:labels[e.kind]),node('span',names[e.kind]));
    let info=e.id?'Reply '+e.id+' · '+(e.completed?'finished':'stuck at the first step')+'. ':'';
    if(e.kind==='resumed')info='Receipt '+job()+'. ';
    item.append(top,node('p',info+explanations[e.kind]));
    box.append(item);
  });
  set('raw',JSON.stringify(o.history,null,2));
}
function verdict(o) {
  const split=o.choices.A && o.choices.B;
  const missing=o.slots-o.accepted;
  let title, why;
  const locked=o.state==='expired'?'Expired':'All in';
  if(o.state==='open'){
    title=split?'Split vote · waiting for '+missing+' more':'Waiting for '+missing+' more';
    why='Minute '+t.config.deadline+' is the deadline. '+(split?'Both choices count.':'Then you can resume the workflow.');
  } else if(o.state==='cancelled'){
    title='Cancelled · no restart';
    why='Replies kept · '+o.accepted+'. Later replies go to the archive. The workflow stays closed.';
  } else if(o.outbox==='pending'){
    title=locked+' · ready to resume';
    why=(!o.accepted?'No valid replies. ':(split?'Both choices count. ':'Only accepted replies carry over. '))+'Select “Resume workflow” to collect the result.';
  } else {
    title='Resumed once'+(split?' · split vote':'');
    why=!o.accepted?'Nobody replied. Check task delivery in the next round.':
      split?'Swap the two options in the next round. Does the first choice change?':'All votes went to one option. Try a different set of simulated inputs.';
  }
  set('state',title);set('why',why);
  $('new').hidden=!o.action?.next_config;
}
function titleFor(o){return o.state==='cancelled'?'Cancelled':o.outbox==='pending'?'Ready':o.resumes?'Resumed once':o.choices.A && o.choices.B?'Split vote':'Waiting';}
function render(){
  const c=t.config, o=S.replay(t);
  pins();eventLog(o);verdict(o);
  set('scene',scenes[c.scenario]);
  set('totals',o.duplicates+' duplicate'+(o.duplicates===1?'':'s')+' · '+o.archived+' archived');
  set('count',o.accepted+' / '+o.slots);
  set('prompt',c.requirement);
  $('votes').replaceChildren();
  for(const k of ['A','B']){
    const div=node('div','','vote');
    div.append(node('b',k),node('span',c[k.toLowerCase()]),node('output',o.choices[k]+''));
    $('votes').append(div);
  }
  set('budget',job()+' · '+c.slots+' slots × '+c.points+' credits. Used '+c.points*o.accepted+' / '+c.points*c.slots+' simulated credits.');
  $('b05').disabled=!o.sessions.length;
  $('cancel').disabled=o.state!=='open';
  const queued=t.events.some(e=>e.kind==='resume'&&e.at>t.cursor);
  $('go').dataset.resume=String(o.outbox==='pending' && !queued);
  if(o.outbox==='pending' && !queued) set('go','Resume workflow');
  else if(t.cursor<finish()) set('go',c.scenario==='split'&&t.cursor<c.deadline?'Jump to late reply':'Skip to end');
  else set('go','Save result');
  if(!timer)set('play',t.cursor>=finish()?'Replay':'Play');
  set('quick',o.accepted+' / '+o.slots+' accepted · '+titleFor(o));
  set('saveState',local?'Saved in this browser. Save a replay to switch devices.':'Save a replay before closing. Browser storage is unavailable.');
}
function confirmChange(title,reason,label,fn){
  set('ask',title);set('warning',reason);set('yes',label);
  confirmAction=fn;$('confirm').showModal();
}
$('yes').onclick=()=>{$('confirm').close();confirmAction();};
$('keep').onclick=()=>$('confirm').close();
$('go').onclick=()=>{
  if($('go').dataset.resume==='true')append('resume');
  else if(t.cursor<finish())seek(finish());
  else {
    const c=t.config,observed=S.replay(t);
    download({...S.header,input_kind:c.scenario==='custom'?'manual_simulation':'synthetic',
      case_id:job(),config:c,observed,tape:t,expected:null,outcome:'ok',elapsed_ms:null,
      cost:{external_paid:0,max_points:c.slots*c.points,accepted_points:c.points*observed.accepted},
      evidence_paths:[],limitations:['Synthetic callbacks and virtual minutes only. No people, model calls or payments.']},
      job()+'-result');
  }
};
function start(){
  if(timer){pause();return;}
  if(t.cursor>=finish())seek(0);
  set('play','Pause');
  timer=setInterval(tick,760);
}
$('play').onclick=start;
$('clock').oninput=event=>seek(+event.target.value);
$('cancel').onclick=()=>append('cancel');
$('rewind').onclick=()=>seek(0);
$('export').onclick=()=>download(t,job()+'-replay');
$('b05').onclick=()=>download({...S.header,task_id:t.config.task_id,version:t.config.version,sessions:S.replay(t).sessions},job()+'-sessions');
$('clear').onclick=()=>{
  pause();
  confirmChange('Clear this simulation?','This restores the demo. Saved files stay on your device.','Clear',()=>{
    try{localStorage.removeItem(storageKey);local=true;}catch{local=false;}
    resetErrors();t=demo();horizon=0;render();
    $('settings').reset();$('events').value='';
    notify(local?'Local progress cleared.':'The page is clear. Check your browser storage settings.');
  });
};
$('open').onclick=()=>{pause();$('file').value='';$('file').click();};
$('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;
  try {
    if(f.size>1000000)throw Error('Choose a replay no larger than 1 MB.');
    const value=JSON.parse(await f.text());
    if(!value || typeof value!=='object' || Array.isArray(value))throw Error('Choose a saved replay in JSON format.');
    const loaded=S.parse(value);
    confirmChange('Open replay for '+loaded.config.task_id+'?','This replaces current progress. The file stays unchanged.','Open replay',()=>{
      t=loaded;horizon=0;seek(t.cursor);notify('Replay loaded.');
    });
  }catch(error){alertUser(error instanceof SyntaxError?Error('Check the brackets and quotes in the JSON file.'):error);}
};
const form=$('settings'), input=k=>form.elements.namedItem(k);
function quote(){
  $('advanced').hidden=input('scenario').value!=='custom';
  const n=input('slots').valueAsNumber, p=input('points').valueAsNumber;
  set('quote',Number.isInteger(n)&&n>=1&&n<=12&&Number.isInteger(p)&&p>=0&&p<=10000?'Up to '+n*p+' simulated credits. No charges.':'Check the slot and credit limits.');
}
function edit(c){
  pause();
  form.dataset.version=c.version;
  for(const k of Object.keys(c))if(input(k))input(k).value=c[k];
  input('events').value=c.scenario==='custom'?JSON.stringify(t.events.filter(e=>e.kind==='deliver'),null,2):'';
  $('formError').hidden=true;quote();
  $('setup').showModal();
  $('setup').scrollTop=0;
}
$('new').onclick=()=>{
  const c=S.replay(t).action.next_config;
  edit(c);
};
$('edit').onclick=()=>edit({...t.config,version:Math.min(t.config.version+1,999999)});
$('sample').onclick=()=>{input('events').value=JSON.stringify(S.schedule(S.config({})).filter(e=>e.at===2||e.at===7),null,2);};
$('close').onclick=()=>$('setup').close();
form.oninput=quote;
form.onsubmit=e=>{
  e.preventDefault();
  try{
    const c={task_id:t.config.task_id,version:+form.dataset.version};
    for(const k of ['requirement','scenario','a','b'])c[k]=input(k).value;
    for(const k of ['slots','points','deadline','seed'])c[k]=input(k).valueAsNumber;
    const events=c.scenario==='custom'?JSON.parse(input('events').value):undefined;
    const fresh=S.parse(S.tape(c,events));
    t=fresh;horizon=0;
    $('setup').close();
    seek(0);$('go').focus();
  }catch(error){
    $('formError').hidden=false;
    set('formError',error instanceof SyntaxError?'Check the commas and double quotes, or load sample events.':error.message);
    $('formError').scrollIntoView({block:'nearest'});
  }
};
window.addEventListener('resize',pins);
render();
