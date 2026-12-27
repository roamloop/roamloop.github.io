'use strict';
const $=id=>document.getElementById(id);
const S=Simulator, storageKey='A16-simulation-1';
const scenes={split:'分歧与迟交',silent:'无人应答',partial:'局部交付',reordered:'乱序与重发',complete:'按时交付',custom:'自定事件'};
const names={accepted:'采纳',duplicate:'去重',collision:'编号冲突',taken:'名额已用',
  late:'迟交归档',after_complete:'完成后归档',after_cancelled:'取消后归档',
  expired:'到期',cancelled:'已取消',complete:'完成',pending:'待恢复',resumed:'已恢复'};
const explanations={accepted:'这是该名额的首份有效回答。',duplicate:'同一编号和内容已处理，跳过计数。',
  collision:'同一编号的内容有变，保留原件并归档新件。',taken:'这个名额已有有效回答，新增交付只归档。',
  late:'在截止时刻或之后到达。保留记录，不计入结果。',after_complete:'全部名额已有结果，额外回答只归档。',
  after_cancelled:'取消不可撤销，这份回答不会恢复原任务。',expired:'截止时锁定有效回答，后续新件归档。',
  cancelled:'保留取消前的回答。不会生成恢复记录。',complete:'所有名额已满，立即结束等候。',
  pending:'有效回答已固定，等待工作流领取。重复领取不会重复执行。',resumed:'已为该任务版本写入唯一凭据，下一轮仍需手动开始。'};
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
  set('alert',error.message+' 当前回放已保留。');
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
function pause(){clearInterval(timer);timer=null;set('play','播放');}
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
      notify(kind==='cancel'?'已取消。继续快进可检查后续到件。':'已恢复 1 次，凭据为 '+job());
    } catch(error){alertUser(error);}
  };
  if(future.length)confirmChange('从这里改写后续操作？','保留全部到件，替换此后安排的取消或恢复。请先保存原回放。','替换后续操作',change);
  else change();
}
function pins(){
  const m=end();
  $('clock').max=m;$('clock').value=t.cursor;
  $('clock').setAttribute('aria-valuetext',t.cursor+' 分钟，截止 '+t.config.deadline+' 分钟');
  set('digits','第 '+t.cursor+' 分钟');
  set('end',m+' 分');
  set('due',t.config.deadline+' 分截止');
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
    const tag=node('span',n>1?n+'份':at+'′',at<=t.cursor?'seen':'');
    tag.style.left=at/m*100+'%';
    holder.append(tag);last=x;
  }
}
function eventLog(o){
  const box=$('log');
  const expanded=Array.from(box.children).map(x=>x.open);
  box.replaceChildren();
  if(!o.history.length) box.append(node('p','还没有回执。推进时钟，或换一个故障脚本。','empty'));
  const labels={pending:'已保存恢复记录',expired:'截止，锁定回答',cancelled:'停止收件',complete:'名额已满',resumed:'工作流继续'};
  o.history.forEach((e,i)=>{
    const item=document.createElement('details');
    item.open=!!expanded[i];
    const top=document.createElement('summary');
    if(!['accepted','complete','resumed','pending'].includes(e.kind)) item.className='flag';
    top.append(node('time',e.at+' 分钟'),node('b',e.id?e.slot+' 号选 '+e.choice:labels[e.kind]),node('span',names[e.kind]));
    let info=e.id?'交付 '+e.id+' · '+(e.completed?'已完成':'卡在入口')+'。':'';
    if(e.kind==='resumed')info='凭据 '+job()+'。';
    item.append(top,node('p',info+explanations[e.kind]));
    box.append(item);
  });
  set('raw',JSON.stringify(o.history,null,2));
}
function verdict(o) {
  const split=o.choices.A && o.choices.B;
  const missing=o.slots-o.accepted;
  let title, why;
  const locked=o.state==='expired'?'到期':'收齐';
  if(o.state==='open'){
    title=split?'意见不一，还差 '+missing+' 份':'还有 '+missing+' 份未到';
    why='第 '+t.config.deadline+' 分钟截止。'+(split?'保留两种选择。':'截止时将保存恢复记录。');
  } else if(o.state==='cancelled'){
    title='已取消，恢复 0 次';
    why='保留先前的 '+o.accepted+' 份回答。后续到件只归档，不会重新启动工作流。';
  } else if(o.outbox==='pending'){
    title=locked+'，等待恢复';
    why=(!o.accepted?'没有有效回答。':(split?'两种意见都保留。':'只带走已采纳的回答。'))+'点击“恢复工作流”领取结果。';
  } else {
    title='已恢复 1 次'+(split?'，保留分歧':'');
    why=!o.accepted?'没有回答可供判断。下一轮先检查任务能否送达。':
      split?'下一轮交换两个入口的位置，检查首选是否跟着变。':'仅收到一种选择。下一轮换一组模拟输入再测。';
  }
  set('state',title);set('why',why);
  $('new').hidden=!o.action?.next_config;
}
function titleFor(o){return o.state==='cancelled'?'已取消':o.outbox==='pending'?'待恢复':o.resumes?'已恢复 1 次':o.choices.A && o.choices.B?'有分歧':'等待中';}
function render(){
  const c=t.config, o=S.replay(t);
  pins();eventLog(o);verdict(o);
  set('scene',scenes[c.scenario]);
  set('totals','去重 '+o.duplicates+' 次 · 归档 '+o.archived+' 份');
  set('count',o.accepted+' / '+o.slots);
  set('prompt',c.requirement);
  $('votes').replaceChildren();
  for(const k of ['A','B']){
    const div=node('div','','vote');
    div.append(node('b',k),node('span',c[k.toLowerCase()]),node('output',o.choices[k]+' 份'));
    $('votes').append(div);
  }
  set('budget',job()+' · '+c.slots+' 个名额，每份 '+c.points+' 点。已计 '+c.points*o.accepted+' / '+c.points*c.slots+' 点，仅作模拟。');
  $('b05').disabled=!o.sessions.length;
  $('cancel').disabled=o.state!=='open';
  const queued=t.events.some(e=>e.kind==='resume'&&e.at>t.cursor);
  $('go').dataset.resume=String(o.outbox==='pending' && !queued);
  if(o.outbox==='pending' && !queued) set('go','恢复工作流');
  else if(t.cursor<finish()) set('go',c.scenario==='split'&&t.cursor<c.deadline?'快进到迟交':'快进到末尾');
  else set('go','下载结果');
  if(!timer)set('play',t.cursor>=finish()?'重放':'播放');
  set('quick',o.accepted+' / '+o.slots+' 有效 · '+titleFor(o));
  set('saveState',local?'进度保存在此浏览器。换设备前请保存回放。':'浏览器未保存进度。关页前请保存回放。');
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
  set('play','暂停');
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
  confirmChange('清除此页的模拟进度？','会恢复默认任务。已下载的文件不会受影响。','确认清除',()=>{
    try{localStorage.removeItem(storageKey);local=true;}catch{local=false;}
    resetErrors();t=demo();horizon=0;render();
    $('settings').reset();$('events').value='';
    notify(local?'已清除本地进度。':'已清空页面。请检查浏览器存储权限。');
  });
};
$('open').onclick=()=>{pause();$('file').value='';$('file').click();};
$('file').onchange=async()=>{
  const f=$('file').files[0];if(!f)return;
  try {
    if(f.size>1000000)throw Error('回放文件上限为 1 MB。');
    const value=JSON.parse(await f.text());
    if(!value || typeof value!=='object' || Array.isArray(value))throw Error('请选择保存的 JSON 回放。');
    const loaded=S.parse(value);
    confirmChange('载入 '+loaded.config.task_id+' 的回放？','将替换当前进度，原文件不变。','载入回放',()=>{
      t=loaded;horizon=0;seek(t.cursor);notify('已载入回放。');
    });
  }catch(error){alertUser(error instanceof SyntaxError?Error('文件不是有效 JSON，请检查括号和引号。'):error);}
};
const form=$('settings'), input=k=>form.elements.namedItem(k);
function quote(){
  $('advanced').hidden=input('scenario').value!=='custom';
  const n=input('slots').valueAsNumber, p=input('points').valueAsNumber;
  set('quote',Number.isInteger(n)&&n>=1&&n<=12&&Number.isInteger(p)&&p>=0&&p<=10000?'最多 '+n*p+' 模拟点，不产生费用。':'请检查名额和点数。');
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
    set('formError',error instanceof SyntaxError?'事件数组无法读取。请检查逗号和双引号，或填入样例。':error.message);
    $('formError').scrollIntoView({block:'nearest'});
  }
};
window.addEventListener('resize',pins);
render();
