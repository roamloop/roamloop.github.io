/* Synchronous browser port of lab.py. Pure functions, no storage or network. */
'use strict';
const Simulator = (() => {
  const header = {schema_version:'1.0', project_id:'A16', evidence_kind:'simulation'};
  const defaults = {task_id:'export', version:1, a:'Toolbar', b:'More menu',
    requirement:'Where would you look first to export a report?', slots:3, points:8, deadline:10, seed:0, scenario:'split'};
  const limits = {version:[1,999999],slots:[1,12],deadline:[4,120],seed:[0,99999],points:[0,10000]};
  const scenes = ['split','silent','partial','reordered','custom','complete'];
  function check(ok, message) { if (!ok) throw Error(message); }
  function fields(obj, allowed) {
    check(obj && typeof obj==='object' && !Array.isArray(obj) && Object.keys(obj).every(k=>allowed.includes(k)), 'Check the field names against the example.');
  }
  function integer(n,min,max,name) {
    check(Number.isInteger(n) && n>=min && n<=max, name+' must be an integer from '+min+' to '+max+'.');
  }
  function key(x) {check(typeof x==='string' && /^[A-Za-z0-9_-]{1,48}$/.test(x),'IDs take 1–48 letters, numbers, underscores or hyphens.');}
  function config(raw) {
    fields(raw,Object.keys(defaults));
    const c = {...defaults,...raw};
    key(c.task_id);
    for (const [k,range] of Object.entries(limits)) integer(c[k],...range,k);
    for (const k of ['a','b','requirement']) {
      const v=c[k];
      check(typeof v==='string' && v.trim() && [...v.trim()].length<=80 && !/[\p{C}\p{Zl}\p{Zp}\u00a0\u1680\u2000-\u200a\u202f\u205f\u3000]/u.test(v),
        'Use 1–80 visible characters for the question and each label.');
      c[k] = v.trim();
    }
    check(c.a!==c.b,'Give the two options different labels.');
    check(scenes.includes(c.scenario),'Choose a scenario from the list.');
    return c;
  }
  function schedule(c) {
    const n=c.slots, d=c.deadline, scene=c.scenario, floor=Math.floor;
    function job(slot,at) {
      const completed = (slot+c.seed%2)%2===1;
      return {kind:'deliver',at,slot,id:'d'+slot,choice:completed?'A':'B',completed};
    }
    if (['silent','custom'].includes(scene)) return [];
    if (['complete','reordered'].includes(scene)) {
      const a=Array.from({length:n},(_,j)=>job(scene==='reordered'?n-j:j+1,1+floor(j*(d-2)/n)));
      if(scene==='reordered') a.push({...a[0], at:d-1});
      return a;
    }
    if (scene==='partial') return n>1 ? [job(1,2)] : [];
    const a=Array.from({length:n-1},(_,j)=>job(j+1,1+floor(d/8)+floor(j*floor(d/2)/Math.max(n-2,1))));
    if(a.length) a.push({...a[0],at:Math.min(d-1,floor(d/2))});
    a.push(job(n,d+2+c.seed%3));
    return a.sort((u,v)=>u.at-v.at);
  }
  function validate(c,events) {
    check(Array.isArray(events) && events.length<=401 && events.filter(e=>e?.kind==='deliver').length<=400,'Supply an array with up to 400 replies.');
    let prev=0;
    events.forEach((e,j)=>{
      try {
        check(e && ['deliver','cancel','resume'].includes(e.kind),'Set kind to deliver, cancel or resume.');
        fields(e,e.kind==='deliver'?['at','kind','id','slot','choice','completed']:['at','kind']);
        integer(e.at,prev,240,'at');
        prev=e.at;
        if(e.kind==='deliver'){
          integer(e.slot,1,c.slots,'slot');
          key(e.id);
          check(['A','B'].includes(e.choice),'Set choice to A or B.');
          check(typeof e.completed==='boolean','Set completed to true or false.');
        }
      } catch(error) { throw Error('Event '+(j+1)+' · '+error.message); }
    });
  }
  function tape(raw={}, events, cursor=0) {
    const c=config(raw);
    return {...header,config:c,events:events===undefined?schedule(c):events,cursor};
  }
  function replay(t) {
    fields(t,[...Object.keys(header),'config','events','cursor']);
    check(Object.entries(header).every(([k,v])=>t[k]===v),'Choose an A16 1.0 simulation file.');
    const c=config(t.config), {events,cursor}=t;
    integer(cursor,0,240,'cursor');
    validate(c,events);
    const used=new Map(), seen=new Map(), history=[], archive=[], choices={A:0,B:0};
    let state='open',outbox='none',closed_at=null;
    function close(kind,at) {
      state=kind;
      closed_at=at;
      history.push({kind,at});
      if(kind!=='cancelled') {
        outbox='pending';
        history.push({kind:'pending',at});
      }
    }
    for(const e of events){
      const {at,slot,id}=e;
      if(at>cursor) break;
      if(state==='open' && at>=c.deadline) close('expired',c.deadline);
      if(e.kind==='cancel'){
        check(state==='open','At '+at+' min the task has already closed.');
        close('cancelled',at);
        continue;
      }
      if(e.kind==='resume'){
        check(outbox==='pending','At '+at+' min there is no task to resume.');
        outbox='sent';
        history.push({kind:'resumed',at});
        continue;
      }
      const sig=[slot,e.choice,e.completed].join('/');
      let kind;
      if(seen.has(id)) kind=seen.get(id)===sig?'duplicate':'collision';
      else {
        seen.set(id,sig);
        if(state!=='open') kind=state==='expired'?'late':'after_'+state;
        else if(used.has(slot)) kind='taken';
        else {
          kind='accepted';
          used.set(slot,e);
          choices[e.choice]++;
        }
      }
      const row={...e,kind};
      history.push(row);
      if(!['accepted','duplicate'].includes(kind)) archive.push(row);
      if(state==='open' && used.size===c.slots) close('complete',at);
    }
    if(state==='open' && cursor>=c.deadline) close('expired',c.deadline);
    const job=c.task_id+'-v'+c.version;
    const action=outbox==='sent'?{receipt:job, decision:!used.size?'no_response':choices.A&&choices.B?'compare':'recheck',
      choices, missing:c.slots-used.size, next_config:c.version<999999?{...c,a:c.b,b:c.a,version:c.version+1,seed:(c.seed+1)%100000}:null}:null;
    const slots_used=[...used.keys()].sort((a,b)=>a-b);
    const sessions=slots_used.map(i=>{
      const e=used.get(i);
      return {session_id:job+'-s'+i, group:i%2?'A':'B',first_use:true,at_min:e.at,
        first_obstacle:e.completed?null:'entry', completed:e.completed,choice:e.choice,evidence_kind:'simulation'};
    });
    return {accepted:used.size,slots:c.slots,choices,archived:archive.length,duplicates:history.filter(e=>e.kind==='duplicate').length,
      state,closed_at,resumes:Number(outbox==='sent'),outbox,action,cursor,slots_used,sessions,history,archive};
  }
  function parse(raw) {
    const t=Array.isArray(raw)?tape({scenario:'custom'},raw):raw.tape||raw;
    replay(t);
    replay({...t,cursor:240});
    return {...t,config:config(t.config)};
  }
  return {header,defaults,config,schedule,tape,replay,parse};
})();
if (typeof module!=='undefined') module.exports=Simulator;
