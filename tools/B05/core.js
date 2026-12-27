'use strict';
/* Data-only API shared by the static page and Node runner. */
(function(root){
 const stages=['entry','format','save','none','unknown'];
 const actions=['export','more','detail','about','csv','json','back','save'];
 const outcomes=['completed','abandoned','closed','lost','fault'];
 const kinds=['simulation','example','observed','reported'];
 const scopes={simulation:'s',example:'e',observed:'o',reported:'r',A16:'a'};
 const scopeOf=r=>scopes[r.origin==='A16'?'A16':r.evidence_kind];
 const byteLength=text=>new TextEncoder().encode(text).length;
 const fileLimit=1000000;
 const targets={A:['export','detail','more'],B:['detail','more']};
 const task={schema_version:'1.0',project_id:'B05',task_id:'export',version:1};
 const isId=x=>typeof x==='string' && /^[0-9a-f]{24}$/.test(x);
 const isA16=x=>isId(x)&&/^a160{12}[0-9]{9}$/.test(x);
 const bool=x=>typeof x==='boolean';
 const duration=x=>Number.isSafeInteger(x)&&x>=0&&x<=86400000;
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 const obj=x=>x && typeof x==='object' && !Array.isArray(x);
 const safe=(x,keys)=>check(obj(x)&&Object.keys(x).every(k=>keys.includes(k)),'存在多余或无效字段，已阻止导入 / Unexpected fields');
 const meta=x=>check(obj(x)&&Object.keys(task).every(k=>x[k]===task[k]),'需要 B05 export v1 / Wrong task or version');
 const stable=x=>JSON.stringify(x,(_,value)=>obj(value)?Object.fromEntries(Object.keys(value).sort().map(k=>[k,value[k]])):value);
 const arm=g=>check(['A','B'].includes(g),'组别应为 A 或 B / Invalid group');
 const copy=x=>JSON.parse(JSON.stringify(x));
 function freeze(x){if(obj(x)||Array.isArray(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
 function guess(a,b,source='manual'){
   return {...task,source,model:null,created_at:new Date().toISOString(),
    predictions:{A:{first_action:null,first_obstacle:a},B:{first_action:null,first_obstacle:b}}};
 }
 function lock(input,frozen_at=new Date().toISOString()){
   const x=copy(input);meta(x);safe(x,[...Object.keys(task),'source','model','predictions','created_at']);
   const ai=x.source==='local_weights'||x.source==='local_server';
   check(ai||['manual','simulation'].includes(x.source),'未知预测来源 / Unknown source');
   check(ai?(typeof x.model==='string' && /^[a-zA-Z0-9_.+:/ -]{1,100}$/.test(x.model) && !x.model.includes('..') && !x.model.startsWith('/')):x.model===null,'请只填模型代号 / Model name required');
   check([x.created_at,frozen_at].every(t=>typeof t==='string'&&/^\d{4}-\d\d-\d\dT[0-9:.+-]+Z?$/.test(t)&&Number.isFinite(Date.parse(t))),'无效时间 / Invalid timestamp');
   safe(x.predictions,['A','B']);
   for(const g of ['A','B']){
     const p=x.predictions[g];safe(p,['first_action','first_obstacle']);
     check(stages.slice(0,4).includes(p.first_obstacle),'请选首个障碍 / Pick a first obstacle');
     check(targets[g].includes(p.first_action)||(!ai&&p.first_action===null),'首步须为界面可见操作 / First action must be visible');
   }
   return freeze({input:x,frozen_at,revision:'export-v1-toolbar-vs-more'});
 }
 async function digest(x){
   const data=new TextEncoder().encode(stable(x));
   if(!globalThis.crypto?.subtle)throw Error('请使用支持 SHA-256 的现代浏览器或本地服务 / Web Crypto unavailable');
   const sum=await crypto.subtle.digest('SHA-256',data);
   return Array.from(new Uint8Array(sum),n=>n.toString(16).padStart(2,'0')).join('');
 }
 function create(lock){return {lock,sessions:[],withdrawn:[],sharedWithdrawn:[],withdrawalScopes:''}}
 function normalizeEvents(raw,ms,g){
   check(Array.isArray(raw)&&raw.length<=1000,'操作过多 / Too many actions');
   let last=-1;
   return raw.map((e,i)=>{
     safe(e,['action','at_ms']);
     check(actions.includes(e.action)&&duration(e.at_ms)&&e.at_ms>=last&&e.at_ms<=ms&&ms!==null&&
       (i>0||targets[g].includes(e.action)),'操作代号或相对时间有误 / Invalid action or timing');
     last=e.at_ms;return {action:e.action,at_ms:e.at_ms};
   });
 }
 function replay(events,group){
   let phase='entry',more=false,first=null,completed=false;
   for(const event of events){
     const a=event.action;
     const choices=phase==='entry'?[...targets[group],...(more?['export','about']:[])]:['csv','json','save','back'];
     check(!completed&&choices.includes(a),'按钮顺序和所选版本不符 / Invalid action order');
     if(a==='more')more=!more;
     if(a==='about'||a==='detail')first??={code:'entry',event};
     if(a==='export'){phase='format';more=false}
     if(a==='csv')phase='save';
     if(a==='json'){first??={code:'format',event};phase='format'}
     if(a==='back'){first??={code:phase,event};phase='entry'}
     if(a==='save'){
       if(phase==='save')completed=true;
       else first??={code:'format',event};
     }
   }
   return {completed,first};
 }
 const keys=['session_id','participant_id','group','evidence_kind','first_use','first_obstacle','outcome','elapsed_ms','events','reported','consent','allow_analysis','origin','delivery_min'];
 function normal(r,trusted=false){
   safe(r,keys);arm(r.group);
   check(isId(r.session_id)&&isId(r.participant_id),'请使用 24 位小写十六进制随机代号 / Use 24 lowercase hex characters');
   check(kinds.includes(r.evidence_kind)&&bool(r.first_use),'请核对来源和首次声明 / Invalid source or first-use declaration');
   const person=['observed','reported'].includes(r.evidence_kind);
   check(!person||r.consent===true,'未经同意的记录不可导入 / Consent required');
   check((r.consent===undefined||bool(r.consent))&&(r.allow_analysis===undefined||bool(r.allow_analysis)),'授权字段须为布尔值 / Invalid consent fields');
   check(stages.includes(r.first_obstacle)&&stages.includes(r.reported??'unknown')&&outcomes.includes(r.outcome),'障碍或结果代码无效 / Invalid outcome or obstacle');
   check(r.elapsed_ms===null||duration(r.elapsed_ms),'耗时需为 0–86400000 毫秒或 null / Invalid elapsed time');
   const events=normalizeEvents(r.events??[],r.elapsed_ms,r.group);
   check(r.evidence_kind!=='reported'||!events.length,'自述不能附操作轨迹 / A self-report is not an event trace');
   if(events.length){
     const trace=replay(events,r.group);
     check(trace.completed===(r.outcome==='completed'),'完成标记与操作不符 / Outcome conflicts with actions');
     const signal=trace.first?.code??(trace.completed?'none':'unknown');
     check(signal===r.first_obstacle,'首个障碍与轨迹不符 / Obstacle conflicts with actions');
   }
   const prior=r.origin==='A16';
   check((!prior&&[undefined,'B05'].includes(r.origin)&&r.delivery_min==null)||
     (trusted&&prior&&r.evidence_kind==='simulation'&&isA16(r.session_id)&&r.participant_id===r.session_id&&
       !events.length&&r.elapsed_ms===null&&['completed','closed'].includes(r.outcome)&&
       Number.isSafeInteger(r.delivery_min)&&r.delivery_min>=0),'来源或交付时间冲突 / Origin mismatch');
   return {session_id:r.session_id,participant_id:r.participant_id,group:r.group,evidence_kind:r.evidence_kind,first_use:r.first_use,
     first_obstacle:r.first_obstacle,outcome:r.outcome,elapsed_ms:r.elapsed_ms,events,reported:r.reported??'unknown',
     consent:person&&r.consent===true,allow_analysis:person&&r.allow_analysis===true,origin:prior?'A16':'B05',delivery_min:prior?r.delivery_min:null};
 }
 function adapt(x){
   const conf=x.config||x; const records=x.sessions||x.observed?.sessions;
   check(x.schema_version==='1.0'&&x.evidence_kind==='simulation'&&conf.task_id==='export'&&conf.version===1&&Array.isArray(records),'只接收 A16 export v1 模拟结果 / Expected A16 simulation');
   return records.map(r=>{
     check(obj(r)&&r.evidence_kind==='simulation'&&typeof r.session_id==='string'&&/^export-v1-s[0-9]{1,9}$/.test(r.session_id)&&bool(r.completed),'A16 模拟记录无效 / Invalid A16 row');
     const id='a16'+r.session_id.split('-s')[1].padStart(21,'0');
     return normal({session_id:id,participant_id:id,evidence_kind:'simulation',group:r.group,first_use:r.first_use,first_obstacle:r.first_obstacle??'unknown',outcome:r.completed?'completed':'closed',elapsed_ms:null,origin:'A16',delivery_min:r.at_min},true);
   });
 }
 function csv(text){
   const [head,...lines]=text.trim().split(/\r?\n/);const fields=head.split(',').map(s=>s.trim());
   check(fields.length===new Set(fields).size&&fields.includes('version')&&lines.length,'请参考 extra.csv 的列名 / Check CSV header');
   return {...task,sessions:lines.map((line,i)=>{
     const cols=line.split(',').map(s=>s.trim().replace(/^"([^"]*)"$/,'$1'));
     check(cols.length===fields.length,'CSV 行 '+(i+2)+' 列数不符 / Wrong column count');
     const r=Object.fromEntries(fields.map((k,j)=>[k,cols[j]]));
     check(r.version==='1','CSV 版本应为 1 / Wrong CSV version');delete r.version;
     for(const k of ['first_use','consent','allow_analysis'])if(k in r){check(['true','false'].includes(r[k]),'布尔值需为 true / false');r[k]=r[k]==='true'}
     check(/^[0-9]*$/.test(r.elapsed_ms),'请用整数毫秒 / Integer milliseconds required');
     r.elapsed_ms=r.elapsed_ms===''?null:Number(r.elapsed_ms);return r;
   }),withdrawn:[]};
 }
 function parse(text){
   check(typeof text==='string'&&byteLength(text)<=fileLimit,'文件过大 / File too large');
   const t=text.replace(/^\uFEFF/,'').trim();
   check(t,'文件为空 / Empty file');
   if(!t.startsWith('{'))return csv(t);
   try{return JSON.parse(t)}catch{throw Error('JSON 不完整，请核对括号 / Invalid JSON')}
 }
 function payload(s){return {...task,sessions:copy(s.sessions),withdrawn:[...s.withdrawn]}}
 function encode(value){
   const text=JSON.stringify(value);
   check(byteLength(text)<=fileLimit,'文件超过 1 MB / File over 1 MB');
   return text;
 }
 function capacity(s){
   // Reserve room to revoke every active session and every participant alias later.
   const codes=new Set(s.withdrawn);
   for(const r of s.sessions){codes.add(r.session_id);codes.add(r.participant_id)}
   check(s.sessions.length<=1000&&codes.size<=5000&&byteLength(JSON.stringify(s))<=960000,
     '超出容量，原记录保留。请另建独立复核 / Local study too large. Start a separate review.');
   return s;
 }
 function backup(s,ticket){
   return {...payload(s),ticket,sharedWithdrawn:[...s.sharedWithdrawn],withdrawalScopes:s.withdrawalScopes};
 }
 function restoreState(lock,data,shared,scope){
   const next=add(create(lock),data,true);
   const removed=new Set(next.withdrawn);
   check(Array.isArray(shared)&&shared.length===new Set(shared).size&&shared.every(id=>removed.has(id)),
     '撤回清单有误 / Invalid withdrawal list');
   if(scope!==undefined){
     check(typeof scope==='string'&&scope.length===next.withdrawn.length&&/^[seora?]*$/.test(scope)&&
       stable(next.withdrawn)===stable(data.withdrawn)&&next.withdrawn.every((id,i)=>scope[i]!=='a'||isA16(id)),
       '撤回分组有误 / Invalid withdrawal groups');
     next.withdrawalScopes=scope;
   }
   next.sharedWithdrawn=[...shared].sort();
   return capacity(next);
 }
 function groupPacket(s,source){
   check(Object.hasOwn(scopes,source),'未知分组 / Unknown source');
   const withdrawn=s.withdrawn.filter((id,i)=>s.withdrawalScopes[i]===scopes[source]);
   if(source==='A16'){
     const sessions=rows(s,'simulation','A16').map(r=>({session_id:'export-v1-s'+Number(r.session_id.slice(3)),first_use:r.first_use,group:r.group,evidence_kind:'simulation',first_obstacle:r.first_obstacle,at_min:r.delivery_min,completed:r.outcome==='completed'}));
     return {...task,project_id:'A16',evidence_kind:'simulation',sessions,...(withdrawn.length?{withdrawn}:{})};
   }
   return {...task,sessions:rows(s,source),withdrawn,...(withdrawn.length?{withdrawalGroup:source}:{})};
 }
 function add(s,data,restore=false){
   check(s.lock,'请先锁定预测 / Lock predictions first');
   const x=typeof data==='string'?parse(data):data;
   const a16=x?.project_id==='A16';
   if(!a16){meta(x);safe(x,[...Object.keys(task),'sessions','withdrawn','withdrawalGroup'])}
   const records=a16?adapt(x):x.sessions;const removed=x.withdrawn??[];
   check(Array.isArray(records)&&Array.isArray(removed)&&removed.every(isId),'会话或撤回文件无效 / Invalid data');
   check(!a16||removed.every(isA16),'A16 撤回代号有误 / Invalid A16 withdrawal');
   const packetGroup=a16?'A16':x.withdrawalGroup;
   check(a16||packetGroup===undefined||(kinds.includes(packetGroup)&&records.every(r=>r?.evidence_kind===packetGroup)),
     '撤回分组与文件不符 / Wrong withdrawal group');
   const revoked=new Set([...s.withdrawn,...removed]);
   const combined=new Map();
   const all=[...s.sessions,...records.map((r,i)=>{
     try {return normal(r,restore||a16)}
     catch(e){throw Error('#'+(i+1)+' · '+e.message)}
   })];
   // Propagate withdrawals across linked session and participant IDs before deduplication.
   const links=new Map();
   const link=(a,b)=>{if(!links.has(a))links.set(a,[]);links.get(a).push(b)};
   for(const r of all){link(r.session_id,r.participant_id);link(r.participant_id,r.session_id)}
   for(const id of revoked)for(const other of links.get(id)||[])revoked.add(other);
   // Never infer an old withdrawal's source from a replayed file.
   const byID=new Map(s.withdrawn.map((id,i)=>[id,s.withdrawalScopes[i]]));
   for(const r of s.sessions)if(revoked.has(r.session_id)){
     for(const id of [r.session_id,r.participant_id]){
       const scope=scopeOf(r);
       byID.set(id,byID.has(id)&&byID.get(id)!==scope?'?':scope);
     }
   }
   if(packetGroup)for(const id of removed)if(!byID.has(id))byID.set(id,scopes[packetGroup]);
   for(const r of all){
     if(revoked.has(r.participant_id)||revoked.has(r.session_id)){revoked.add(r.session_id);continue}
     const prev=combined.get(r.session_id);
     check(!prev||stable(prev)===stable(r),'同一代号内容冲突，保留旧记录 / Conflicting duplicate');
     combined.set(r.session_id,r);
   }
   const shared=new Set(s.sharedWithdrawn);
   for(const e of demand(s).events)if(revoked.has(e.id))shared.add(e.id);
   const withdrawn=[...revoked].sort();
   const withdrawalScopes=withdrawn.map(id=>byID.get(id)||'?').join('');
   return capacity({lock:s.lock,sessions:[...combined.values()],withdrawn,sharedWithdrawn:[...shared].sort(),withdrawalScopes});
 }
 function withdraw(s,id){check(isId(id),'无效代号 / Invalid code');return add(s,{...task,sessions:[],withdrawn:[id]})}
 function rows(s,kind,origin='B05'){return s.sessions.filter(r=>r.evidence_kind===kind&&r.origin===origin)}
 function classify(s,kind,origin='B05'){
   const seen=new Set();
   return rows(s,kind,origin).map(r=>{
     const repeat=seen.has(r.participant_id)||!r.first_use;
     seen.add(r.participant_id);
     return {...r,exclude:repeat?'repeat':['fault','lost'].includes(r.outcome)?r.outcome:null};
   });
 }
 function evidence(r){
   return replay(r.events,r.group).first?.event||null;
 }
 function report(s,kind,origin='B05'){
   const items=classify(s,kind,origin);
   return ['A','B'].map(g=>{
     const all=items.filter(r=>r.group===g),valid=all.filter(r=>!r.exclude);
     const n=val=>all.filter(r=>r.exclude===val).length;
     const count=val=>valid.filter(r=>r.outcome===val).length;
     const p=s.lock.input.predictions[g];
     const first=valid.filter(r=>r.first_obstacle!=='unknown');
     const eligible=valid.filter(r=>r.events.length);
     const reached=act=>eligible.filter(r=>r.events.some(e=>e.action===act)).length;
     const at=valid.flatMap(r=>{const e=r.events.find(e=>e.action==='export');return e?[e.at_ms]:[]}).sort((a,b)=>a-b);
     const median=at.length?(at[Math.floor((at.length-1)/2)]+at[Math.floor(at.length/2)])/2:null;
     return {group:g,attempts:all.length,people:new Set(all.map(r=>r.participant_id)).size,
      total:valid.length,completed:count('completed'),abandoned:count('abandoned'),closed:count('closed'),
      lost:n('lost'),fault:n('fault'),repeat:n('repeat'),small:valid.length<5,stages:Object.fromEntries(stages.map(k=>[k,valid.filter(r=>r.first_obstacle===k).length])),
      earliest_n:at.length,median_entry_ms:median,visible_traces:eligible.length,opened:reached('export'),csv:reached('csv'),
      downloaded:eligible.filter(r=>r.outcome==='completed'&&r.events.at(-1)?.action==='save').length,
      known:first.length,hits:first.filter(r=>r.first_obstacle===p.first_obstacle).length,first_action_n:p.first_action?eligible.length:0,
      first_action_hits:p.first_action?eligible.filter(r=>r.events[0].action===p.first_action).length:0,
      misses:first.filter(r=>r.first_obstacle!=='none'&&r.first_obstacle!==p.first_obstacle).map(r=>r.session_id)};
   });
 }
 function demand(s){
   const events=[];
   for(const k of ['simulation','observed','reported'])for(const r of classify(s,k)){
     if(r.exclude==='repeat'||(k!=='simulation'&&!r.allow_analysis))continue;
     events.push({id:r.session_id,kind:k==='simulation'?'simulated':k,stage:r.first_obstacle,outcome:r.outcome,case_id:'export-'+r.group});
   }
   return {schema_version:1,project_id:'B05',events,withdrawn:[...s.sharedWithdrawn]};
 }
 const api={stages,actions,outcomes,kinds,targets,task,stable,guess,lock,digest,create,normal,parse,payload,add,withdraw,rows,classify,report,evidence,demand,
   fileLimit,encode,backup,restoreState,groupPacket};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FirstUse=api;
})(globalThis);
