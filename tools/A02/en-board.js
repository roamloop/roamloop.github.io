'use strict';
(()=>{
const $=id=>document.getElementById(id), raw=window.A02_DATA, sum=(rs,f)=>rs.reduce((n,r)=>n+f(r),0)
const cross=window.A02_COMPARE
const entries=Object.entries, unique=xs=>[...new Set(xs)], fmt=n=>n.toLocaleString('en-US')
const label={old:"Older",new:"Newer",bare:"No guide",full:"Full guide",short:"Reminder",direct:"Direct",worksheet:"Worksheet",query:"SQL query",
 native:"Native templates",shared:"Same input",trial:"Tools",official:"Official API",local_weights:"Local weights",local_server:"Local server",third_party_compatible:"Compatible third-party API",fixture:"Simulated data",
 pass:"Correct",length:"Wrong number of items",value:"Wrong value or order",type:"Wrong data type",format:"Invalid format",limit:"Length limit reached",timeout:"Timed out",error:"Execution failed",rejected:"No response",query_error:"Query failed"}
const mark={retain:"keep the guide",simplify_candidate:"consider shortening the guide",insufficient:"too few examples",incomplete:"incomplete pairs"}
const e=(name,text,cls)=>{const el=document.createElement(name); if(text!=null)el.textContent=text;if(cls)el.className=cls;return el}
const option=(v,t)=>new Option(t,v)
const json=val=>JSON.stringify(val)
const press=(node,yes)=>node.setAttribute('aria-pressed',String(yes))
const b=(title,fn,c)=>{const node=e('button',title,c);node.type='button';node.addEventListener('click',fn);return node}
const tab=(fields,rows)=>{
 const t=e('table'),tr=t.createTHead().insertRow();fields.forEach(f=>{const th=e('th',f);th.scope='col';tr.append(th)})
 const g=t.createTBody()
 rows.forEach(r=>{const row=g.insertRow();r.forEach(x=>row.insertCell().textContent=x??'—')})
 return t
}
const focusAt=(el)=>{el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'start'})}
const diff=n=>n==null?'—':(n>0?'+':'')+(n*100).toFixed(1)
const result=rows=>rows.filter(r=>r.passed).length
let base,kind='native',subset='main',tid='D08',seed=347,version='new',rows,allRows,tasks,versions,arms,rep,custom=false
const examples={
  "D01": [
    "Reopened pickups",
    "Use the highest revision for each code. Keep only codes still awaiting pickup (待取). Sort them as text and preserve leading zeros.",
    [
      "Pickup code",
      "Revision",
      "Status"
    ]
  ],
  "D02": [
    "Wednesday rooms",
    "On Wednesday (周三) afternoons (下午) only, replace North Hall (北厅) with South Hall (南厅). List every hall in the original row order.",
    [
      "Day",
      "Time",
      "Hall"
    ]
  ],
  "D03": [
    "Net shipments",
    "Count completed handoffs (已交接) only. Subtract returns from shipments. Give whole units for teal (青), then white (白).",
    [
      "Color",
      "Status",
      "Sent",
      "Returned"
    ]
  ],
  "D04": [
    "Billable minutes",
    "For each billable row (计费), subtract the start time and break from the end time. Give total minutes for team 甲, then team 乙.",
    [
      "Team",
      "Start",
      "End",
      "Break",
      "Category"
    ]
  ],
  "D05": [
    "Repeat payments",
    "Keep the first row for each transaction ID. Add payments (收入) and subtract refunds (退款). Give net cents for order 甲, then order 乙.",
    [
      "Order",
      "Transaction",
      "Type",
      "Cents"
    ]
  ],
  "D06": [
    "Free shipping",
    "Free shipping starts at 100 yuan for the outer zone (外) and 60 for the inner zone (内). Rush orders (加急) always pay. List eligible IDs in row order.",
    [
      "ID",
      "Zone",
      "Yuan",
      "Service"
    ]
  ],
  "D07": [
    "Duplicate names",
    "A name and class together identify one student. Process signups (报名) and withdrawals (撤回) in order. Give final counts for class 1, then class 2.",
    [
      "Name",
      "Class",
      "Event"
    ]
  ],
  "D08": [
    "Lowest total cost",
    "Order 40 units for delivery within five days. Multiply each unit price by 40 and add shipping once. Return the cheapest eligible vendor code as text and the total in whole cents.",
    [
      "Vendor",
      "Unit price (¢)",
      "Shipping (¢)",
      "Days"
    ]
  ],
  "D09": [
    "Remove one suffix",
    "For files (文件) only, remove one trailing .bak if present. Match case exactly. List all names in order, including directories.",
    [
      "Type",
      "Name"
    ]
  ],
  "D10": [
    "Expense limits",
    "With a receipt (有票), reimburse the lower of the cost and the limit for that row. Otherwise pay zero. Give totals in whole yuan for 甲, then 乙.",
    [
      "Person",
      "Cost (yuan)",
      "Limit (yuan)",
      "Receipt"
    ]
  ],
  "D11": [
    "Room bookings",
    "List rooms free for the full 12:00–12:30 meeting, in row order. Other bookings can end at 12:00 or start at 12:30.",
    [
      "Room",
      "Booked from",
      "Until"
    ]
  ],
  "D12": [
    "Boxes by color",
    "Pack only items that passed inspection (合格). Each box holds up to six items of one color. Give the minimum box counts for blue (蓝), then red (红).",
    [
      "Color",
      "Units",
      "Inspection"
    ]
  ],
  "H01": [
    "Repeat loans",
    "All books start on the shelf. Process loans (借出) and returns (归还) in order. List outstanding IDs in ascending order, keeping leading zeros.",
    [
      "Book ID",
      "Event"
    ]
  ],
  "H02": [
    "Page numbers",
    "Add two to main text (正文) page numbers from page 3 onward. Leave the appendix unchanged. Give all final page numbers in order.",
    [
      "Section",
      "Page"
    ]
  ],
  "H03": [
    "Ticket follow-up",
    "Use channel A only. List ticket IDs in row order where the reply took over 30 minutes or no reply arrived (未回复).",
    [
      "ID",
      "Channel",
      "Minutes"
    ]
  ],
  "H04": [
    "Pack sizes",
    "One pack (包) holds 12 sheets. Exclude void rows (作废). Give total sheet counts for 甲, then 乙.",
    [
      "Group",
      "Amount",
      "Unit",
      "Status"
    ]
  ],
  "H05": [
    "Overnight shifts",
    "Each shift lasts less than 24 hours. An earlier end time means the next day. Give the length of each shift in whole minutes, in row order.",
    [
      "Start",
      "End"
    ]
  ],
  "H06": [
    "Refunds",
    "Count only approved (批准) refunds (退款). Give total cents for payment channel 甲, then 乙.",
    [
      "Channel",
      "Method",
      "Cents",
      "Status"
    ]
  ]
}
function inputTable(q,rows){
 const table=tab(q.columns,rows)
 if(!custom){
   const keys=examples[q.id][2]
   Array.from(table.tHead.rows[0].cells).forEach((th,i)=>{
     const rawKey=e('span',q.columns[i],'raw-key')
     rawKey.lang='zh-CN'
     th.replaceChildren(e('span',keys[i]),rawKey)
   })
   table.tBodies[0].lang='zh-CN'
 }
 return table
}
function start(data){
 base=data; custom=data!==raw.base;kind=base.reports.native?'native':'shared'
 tid=custom?base.records[0].task_id:'D08'
 subset=base.tasks.find(q=>q.id===tid).split||'main';seed=custom?base.records[0].seed:347;version='new'
 if(!custom){
   const state=cross.selection(base.tasks)
   kind=state.kind;tid=state.tid;subset=state.subset;version=state.version;seed=state.seed
 }
 $('restore').hidden=!custom;$('error').hidden=true
 $('conditions').replaceChildren()
 const options=custom?Object.keys(base.reports):Object.keys(cross.names)
 for(const t of options){
    const btn=b(custom?label[t]:cross.names[t],()=>{
       kind=t
       if(!custom){
          const state=cross.pick(t,subset)
          tid=state.tid;seed=state.seed;version=state.version
       }
       fill()
    })
    btn.value=t;$('conditions').append(btn)
 }
 $('conditions').classList.toggle('builtins',!custom)
 $('conditions').hidden=$('conditions').childElementCount<2
 fill()
}
function activePair(){return !custom&&cross.pairs[kind]}
function fill(){
 const pair=activePair()
 $('trend').hidden=$('gains').hidden=$('coverage').hidden=$('misses').hidden=!pair
 $('conditions').parentElement.classList.toggle('compatible',!!pair)
 $('error').hidden=true
 $('finding').hidden=!!pair||custom||kind==='trial'||subset!=='main'
 $('mask').hidden=!!pair||custom
 const extra=kind==='trial',src=pair?cross.source:extra?raw.companion.source:base.records[0].source
 const presets=pair?pair.records:extra?raw.companion.records.map(r=>({...r,passed:r.reason==='pass',arm:r.mode,task_id:r.id,version:'new',snapshot:raw.companion.model,response:r.raw,currency:'LOCAL',fee_micros:0})):base.records.filter(r=>r.template===kind)
 const known=new Set(presets.map(r=>r.task_id))
 const valid=base.tasks.filter(q=>known.has(q.id))
 for(const o of $('subset').options){o.disabled=!valid.some(q=>(q.split||'main')===o.value);o.textContent=pair?cross.groups[o.value]:o.value==='main'?"Main set":(extra?"Reused holdout":"Holdout set")}
 if(!valid.some(q=>(q.split||'main')===subset))subset=valid[0].split||'main'
 $('subset').value=subset
 tasks=valid.filter(q=>(q.split||'main')===subset)
 if(!tasks.some(q=>q.id===tid))tid=tasks[0].id
 const ids=new Set(tasks.map(q=>q.id))
 allRows=presets;rows=presets.filter(r=>ids.has(r.task_id))
 versions=['old','new','third'].filter(v=>rows.some(r=>r.version===v))
 if(!versions.includes(version))version=versions.at(-1)
 arms=(extra?['direct','worksheet','query']:['bare','full','short']).filter(a=>rows.some(r=>r.arm===a))
 for(const node of $('conditions').children)press(node,node.value===kind)
 $('source').textContent=(custom?"Imported report":'Qwen3 4B · 4 bit')+'  /  '+label[src]+'  /  '+tasks.length+(tasks.length===1?' task':' tasks')
 $('headline').textContent=extra?"Does using SQL improve the answer?":"Does the new model still need this skill?"
 $('lede').textContent=extra?"The newer model answered the same tasks three ways. It gave a direct answer, showed its calculations on a worksheet or wrote a query for SQLite to run.":"Compare answers to the same tasks with and without the skill guide."+(custom?'':" We also tried a short reminder.")
 rep=pair?pair[subset]:extra?null:base.reports[kind][subset]
 const bars=$('bars');bars.replaceChildren()
 let costs=[]
 for(const v of versions){
    const head=e('div',null,'row-title')
    const full=rows.find(r=>r.version===v).snapshot
    const name=pair?cross.pretty(rows.find(r=>r.version===v)):custom?full.split('@')[0].slice(0,65):v==='old'?'Qwen3 4B':'Qwen3 4B Instruct 2507'
    head.append(e('h3',(pair?cross.prefix(kind,v):versions.length>1?label[v]+' · ':'')+name),e('span',"Correct / attempts",'minor'))
    bars.append(head)
    for(const a of arms){
       const z=rows.filter(r=>r.version===v&&r.arm===a)
       if(!z.length)continue
       const n=z.length,s=result(z),row=e('div',null,'row'+(a===arms[0]?' baseline':'')),graph=e('div',null,'bar')
       graph.setAttribute('aria-hidden','true')
       if(pair)graph.classList.add('counted')
       const steps=Math.min(n,36)
       for(let j=0;j<steps;j++)graph.append(e('b',null,j<Math.round(s/n*steps)?'won':''))
       row.append(e('span',label[a]),graph,e('strong',s+' / '+n));bars.append(row)
       const total=k=>z.every(r=>Number.isFinite(r[k]))?sum(z,r=>r[k]):null
       const ms=total('elapsed_ms'),amount=total('fee_micros')
       const cur=unique(z.map(r=>r.currency))
       costs.push([label[v]+' · '+label[a],s+' / '+n,total('input_tokens'),total('output_tokens'),ms===null?null:(ms/1000).toFixed(1),extra?0:total('human_actions'),amount===null||cur.length!==1?"Unrecorded":cur[0]==='LOCAL'?"No API fee":(amount/1e6)+' '+cur[0]])
    }
 }
 $('fees').replaceChildren(tab(["Condition","Correct / attempts","Input tokens","Output tokens","Generation (s)","Human actions","API fees"],costs),e('p',"Totals include failed attempts. Generation time excludes SQL execution. Human actions count assistance during a task. Local runs also use device time and electricity.",'note'))
 $('task').replaceChildren(...tasks.map(q=>option(q.id,q.id+' · '+(custom?q.name:examples[q.id][0]))))
 $('version').replaceChildren(...versions.map(v=>option(v,pair?cross.pretty(rows.find(r=>r.version===v)):label[v])))
 $('version').hidden=versions.length<2
 if(pair)cross.explain({kind,rows,rep,subset,tasks,label,raw,e,b,tab,diff,
    pickVersion:v=>{version=v;draw()},
    open:(target)=>{tid=target.task_id;version=target.version;seed=target.seed;draw();focusAt($('tasktitle'))}})
 else{
    explain(extra)
    if(custom&&base.records.some(r=>r.settings?.seed_sent===false))cross.importNote()
 }
 draw()
}
function explain(extra){
 const box=$('explain'),design=$('design'),report=base.reports[kind]
 box.replaceChildren();design.replaceChildren()
 let h='',text='',note='',target=tasks[0].id,action="Inspect the task",desired=null,selected='new'
 const question=rows.filter(r=>r.version===versions.at(-1))
 const cell=a=>question.filter(r=>r.arm===a)
 const fmtCI=ci=>ci?(diff(ci.value)+" pp"+(ci.interval?" · 95% interval "+ci.interval.map(diff).join(" to "):'')):"No paired runs"
 if(extra){
   const usable=raw.changes.tests.filter(r=>tasks.some(q=>q.id===r.id))
   const steady=usable.filter(r=>r.remained)
   const sample=usable.find(r=>!r.remained)||usable[0]
   if(sample){target=sample.id;desired=sample.seed;action="Inspect the changed tables"}
   h=usable.length?steady.length+' of '+usable.length+' queries still worked':"No queries passed"
   text=usable.length?"We reran the "+usable.length+" successful queries twice. One test changed a row. The other added a row to the original table. Each query had to pass both tests.":"Each query ran as written. A wrong value, order or format counted as a failure."
   note="This follow-up used the original tasks and the newer model only, with up to 384 tokens per response."
   design.append(e('p',"Each run used one read-only query in an in-memory database running SQLite "+raw.companion.sqlite+". We scored only the last line of each worksheet and the entire response for direct answers."))
   design.append(e('p',"Instructions and tools both varied across groups, so the comparison cannot isolate the effect of the tools."))
 }else{
   const limits=rep.gains.new||rep.gains.old, low=cell('bare').length&&cell('full').length&&['bare','full'].every(a=>2*result(cell(a))<cell(a).length)
   const b=cell('bare'),f=cell('full')
   const baseRows=new Map(b.map(r=>[json([r.task_id,r.seed]),r]))
   const matched=f.filter(r=>baseRows.has(json([r.task_id,r.seed])))
   const changed=matched.filter(r=>r.passed!==baseRows.get(json([r.task_id,r.seed])).passed)
   const first=changed[0]||question.find(r=>r.arm==='full'&&!r.passed)||question[0]
   if(first){target=first.task_id;desired=first.seed;selected=first.version}
   if(!custom&&subset==='main'&&kind==='native'){
      h="Right vendor, missing shipping"
      text="At 12 cents each, 40 units cost 480 cents. Shipping adds 20, bringing the total to 500. Even with the full guide, the newer model answered 480."
      target='D08';desired=347;action="See the answers for D08"
   }else if(low){
      h="Check accuracy first"
      text="Fewer than half the answers were correct with or without the guide. Review the errors before weighing token savings."
   }else if(matched.length){
      const wins=result(changed)
      h='Errors fixed by the guide · '+wins
      text='We compared '+matched.length+(matched.length===1?' pair':' pairs')+'. The guide also turned '+(changed.length-wins)+' correct '+(changed.length-wins===1?'answer':'answers')+' into errors.'
   }else{h="No matching runs yet";text="Compare runs with and without the full guide using the same task, model version and seed."}
   if(kind==='shared')note="Both versions received the same prefix and identical input tokens. This changes the newer model’s native template."
   else if(!custom)note="Each version used its own chat template. "+(low?"Accuracy was low with and without the guide. ":'')+"Select Tools to compare direct answers, worksheets and SQL."
   else note="Attempts in this set · "+rows.length+". "+(rep.complete?"All tasks have paired runs for both versions.":"Some pairs are incomplete. Missing results are left blank.")
   design.append(e('p',"Gain is the pass rate with the full guide minus the rate without it, in percentage points (pp). Runs match by seed within each task. All tasks carry equal weight. The 95% intervals use 10,000 bootstrap samples of tasks."))
   const stats=e('div',null,'scroll');stats.tabIndex=0;design.append(stats);stats.append(tab(["Comparison","Gain","Paired tasks"],[["Older",fmtCI(rep.gains.old),rep.gains.old?.tasks],["Newer",fmtCI(rep.gains.new),rep.gains.new?.tasks],["Newer minus older",fmtCI(rep.delta),rep.delta?.tasks]]))
   design.append(e('p',(custom?"Imported reports show paired differences here. See the local report for intervals. ":"Initial recommendation · "+mark[report.decision]+". ")+(low?"Check overall accuracy and resolve the errors before deciding whether to drop the guide. ":'')+"In a small sample, matching scores can mean both methods got the same tasks wrong."))
   if(!custom){
     const guide=e('pre',raw.guide),reminder=e('pre',raw.short)
     guide.lang=reminder.lang='zh-CN'
     design.append(e('h3',"Full guide"),e('p','The original Chinese guide asks the model to check row types, identifiers, revisions and exceptions, calculate each row and verify units and output order.'),guide,
       e('h3',"Reminder"),e('p','The short version keeps the checks for keys, scope, calculations and output format.'),reminder)
   }
 }
 box.append(e('div',extra?"Reusing SQL queries":custom?"Imported results":"What happened",'minor'),e('h2',h),e('p',text),b(action,()=>{
   tid=target;version=selected;seed=desired;draw();focusAt($('tasktitle'))
 }))
 $('detailLine').textContent=note
 design.append(e('h3',"Model snapshots"))
 for(const v of versions){
    const r=rows.find(r=>r.version===v)
    design.append(e('p',label[v]+' · '+r.snapshot))
    if(r.model_returned)design.append(e('p',"Requested "+r.model_requested+" · Returned "+r.model_returned))
 }
 if(!custom)design.append(e('p',"These runs used local quantized weights and three fixed seeds per task. The original tables are synthetic and in Chinese. Each answer must match the expected values, types and order."),e('p',"SHA-256 of the original records · "+raw.digests[extra?1:0],'minor'))
}
function draw(){
 const q=tasks.find(q=>q.id===tid)
 $('task').value=q.id;const info=custom?null:examples[q.id]
 $('caseTitle').textContent=info?info[0]:q.name
 $('ask').textContent=info?info[1]:q.ask
 $('original').hidden=!info
 $('prompt').textContent=info?q.name+' · '+q.ask:''
 $('table').replaceChildren(inputTable(q,q.rows))
 $('truth').replaceChildren(e('span',"Expected answer  "),e('strong',json(q.answer)))
 const source=rows.filter(r=>r.task_id===tid)
 if(!source.some(r=>r.version===version))version=source[0].version
 for(const o of $('version').options)o.disabled=!source.some(r=>r.version===o.value)
 $('version').value=version
 const by=source.filter(r=>r.version===version)
 const trials=unique(by.map(r=>r.seed)).sort((a,b)=>a-b)
 if(!trials.includes(seed))seed=trials[0]
 const out=$('out');out.replaceChildren()
 for(const arm of arms){
    const r=by.find(x=>x.arm===arm&&x.seed===seed)
    const wrap=e('div',null,'output'),head=e('div',null,'between')
    head.append(e('strong',label[arm]),e('span',r?label[r.reason]:"Untested",r&&r.passed?'tag ok':'tag'))
    wrap.append(head)
    if(r){
      const output=kind==='trial'&&arm!=='direct'?r.output:r.response
    if(output){const pre=e('pre',output);pre.tabIndex=0;wrap.append(pre)}
      if(r.raw&&arm!=='direct'){
        const d=e('details')
        d.append(e('summary',arm==='query'?"Show SQL query":"Show worksheet"),e('pre',r.raw))
        d.querySelector('pre').tabIndex=0
        wrap.append(d)
        const test=arm==='query'&&raw.changes.tests.find(x=>x.id===q.id&&x.seed===seed)
        if(test){
          const d=e('details')
          if(!test.remained)d.open=true
          d.append(e('summary',test.remained?"Correct on both changed tables":"Failed on changed data"))
          if(q.id==='D08'&&!test.remained){
            d.append(e('p','The SQL copied the original prices into the query. It still returned 500 cents after the shipping price changed and again when a new vendor joined.'))
          }
          test.variants.forEach((x,i)=>{
            const sc=e('div',null,'scroll');sc.append(inputTable(q,x.rows));sc.tabIndex=0
            d.append(e('h3',i?"One row added":"One row changed"),sc,e('p',"Expected answer  "+json(x.expected)),e('p','Query result','minor'),e('pre',x.got||label[x.reason]))
          });wrap.append(d)
        }
      }
    }
    out.append(wrap)
 }
 const controls=$('seeds')
 controls.replaceChildren()
 for(const [i,t] of trials.entries()){
   const button=b('Run '+(i+1),()=>{seed=t;draw();controls.children[i].focus({preventScroll:true})})
   press(button,t===seed);controls.append(button)
 }
 $('caseNote').textContent="Seed "+seed+". The arrows keep the same seed when available. "+(kind==='trial'?"The same query ran against each table without another model call.":"The answer list must match exactly.")
 if(kind!=='trial'){
   const bare=by.filter(x=>x.arm==='bare'),full=by.filter(x=>x.arm==='full')
   const fb=bare.map(x=>[x,full.find(y=>y.seed===x.seed)]).filter(x=>x[1])
   if(fb.length){
     const rescued=fb.filter(([x,y])=>!x.passed&&y.passed).length,lost=fb.filter(([x,y])=>x.passed&&!y.passed).length
     let span=''
     if(fb.every(pair=>pair.every(x=>Number.isFinite(x.elapsed_ms)))){
        const ms=sum(fb,([x,y])=>y.elapsed_ms-x.elapsed_ms)
        span='. Total time '+(ms>0?'increased by ':ms<0?'decreased by ':'changed by ')+(Math.abs(ms)/1000).toFixed(2)+' s'
     }
     $('caseNote').textContent+=' In '+fb.length+(fb.length===1?' paired run':' paired runs')+', the full guide fixed '+rescued+(rescued===1?' error':' errors')+' and introduced '+lost+' more'+span+'.'
   }
 }
 if(!custom)cross.languageLinks({kind,tid,version,seed})
 if(activePair())cross.inspect({rows,tid,version,seed,label,e,b,open:target=>{
   tid=target.task_id;version=target.version;seed=target.seed;draw();focusAt($('caseTitle'))
 }})
 else if(!custom)maskView(q)
 else if(source.some(r=>r.settings?.seed_sent===false))cross.importTrial(source.filter(r=>r.version===version),trials,seed)
}
function maskView(q){
 const box=$('maskview')
 const data=raw.shape
 const cost=k=>data.counts[subset+'-'+k]
 box.replaceChildren(e('p',"In 108 additional runs the model saw the table name, column names and data types. Only one group also saw the rows. We tested each query on the original table and two variants without regenerating it."))
 const t=tab(["Input","Original table","All three tables"],['sample','types'].map(k=>{
   const c=cost(k);return [k==='sample'?"With rows":"Without rows",c.correct+' / '+c.n,c.reusable+' / '+c.n]
 }))
 const sc=e('div',null,'scroll');sc.tabIndex=0;sc.append(t);box.append(sc)
 box.append(e('p',"Rows can reveal details such as status labels and date formats. Hiding the rows did not consistently improve accuracy."))
 box.append(e('h3',q.id+" · Seed "+seed+""))
 for(const [arm,title] of [['sample',"With rows"],['types',"Without rows"]]){
   const r=data.records.find(x=>x.id===q.id&&x.seed===seed&&x.arm===arm)
   if(!r)continue
   const d=e('details');d.append(e('summary',title+' · '+r.grades.map(g=>label[g[0]]).join(' / ')),e('pre',r.raw))
   for(const [j,g]of r.grades.entries())d.append(e('p',["Original","Row changed","Row added"][j]+' · '+(g[1]||label[g[0]])))
   box.append(d)
 }
 box.append(e('p',"Source · "+data.source+" · SHA-256 "+raw.digests[2],'note'))
}
function move(k){tid=tasks[(tasks.findIndex(q=>q.id===tid)+k+tasks.length)%tasks.length].id;draw()}
$('previous').onclick=()=>move(-1);$('next').onclick=()=>move(1)
$('task').onchange=ev=>{tid=ev.target.value;draw()}
$('version').onchange=ev=>{version=ev.target.value;draw()}
$('cohort').onchange=ev=>{
 cross.changeScope(ev.target.value)
 $('conditions').querySelector('[value=sonnet]').textContent=cross.names.sonnet
 if(version==='third'&&!cross.expanded())version='new'
 fill()
}
$('subset').onchange=ev=>{
 subset=ev.target.value
 if(activePair())({tid,seed,version}=cross.pick(kind,subset))
 fill()
}
$('finding').onclick=()=>{kind='trial';tid='D08';seed=347;version='new';fill();$('conditions').querySelector('[value=trial]').focus()}
$('use').onclick=()=>{$('runner').open=true;focusAt($('runner').querySelector('summary'))}
const insist=(ok,msg="Unexpected report format. Open a complete JSON report exported by score.")=>{if(!ok)throw Error(msg)}
const text=s=>typeof s==='string'&&s.length>0
const value=v=>typeof v==='string'||Number.isSafeInteger(v)
const object=v=>typeof v==='object'&&v&&v.constructor===Object
function tasksOK(xs){
 insist(Array.isArray(xs)&&xs.length&&xs.length<=500,"Use a JSON array of 1 to 500 tasks.")
 insist(xs.every(q=>object(q)&&text(q.id)&&q.id.length<80&&text(q.name)&&text(q.family)&&text(q.ask)&&[undefined,'main','holdout'].includes(q.split)&&
  Array.isArray(q.columns)&&q.columns.length&&q.columns.every(c=>typeof c==='string')&&
  Array.isArray(q.rows)&&q.rows.every(r=>Array.isArray(r)&&r.length===q.columns.length&&r.every(value))&&
  Array.isArray(q.answer)&&q.answer.every(value)&&!json(q).includes('<|im_')),"Check the task fields, columns, rows and answers against tasks.json.")
 insist(unique(xs.map(q=>q.id)).length===xs.length,"Each task needs a unique ID.")
}
function checked(s){
 const x=JSON.parse(s)
 insist(object(x)&&x.format===1&&Array.isArray(x.records)&&x.records.length>0&&x.records.length<=45000)
 tasksOK(x.tasks)
 if(Object.hasOwn(x,'series')){
    insist(cross.fits(x))
    return x
 }
 const qs=new Map(x.tasks.map(q=>[q.id,q])),conditions=new Set(),rev=new Map(),ids=new Set(),origin=x.records[0].source
 insist(x.source===origin)
 const schema=['local_weights','local_server','official','third_party_compatible','fixture'];insist(schema.includes(origin))
 const source=x.records[0].endpoint_ref
 const compare=new Map(),seen=new Set()
 for(const r of x.records){
    const q=qs.get(r.task_id)
    insist(q&&r.source===origin&&r.endpoint_ref===source&&text(r.snapshot)&&['native','shared'].includes(r.template)&&
           ['old','new'].includes(r.version)&&['bare','short','full'].includes(r.arm)&&Number.isSafeInteger(r.seed)&&text(r.run_id)&&
           typeof r.response==='string'&&typeof r.passed==='boolean'&&r.passed===(r.reason==='pass')&&Object.hasOwn(label,r.reason))
    if(['official','third_party_compatible','local_server'].includes(origin))insist(text(source)&&text(r.model_requested)&&r.model_returned===r.snapshot)
    for(const k of ['elapsed_ms','human_actions','input_tokens','output_tokens','fee_micros'])insist(r[k]==null||Number.isSafeInteger(r[k])&&r[k]>=0)
    const slot=json([r.template,r.version,r.arm,r.task_id,r.seed])
    insist(!conditions.has(slot)&&!ids.has(r.run_id),"Duplicate run or ID. Run score again and open the new report.")
    ids.add(r.run_id);conditions.add(slot)
    if(rev.has(r.version))insist(rev.get(r.version)===r.snapshot)
    rev.set(r.version,r.snapshot)
    if(r.passed){const v=JSON.parse(r.response);insist(r.status==='ok'&&object(v)&&Object.keys(v).length===1&&json(v.answer)===json(q.answer),"A passing response does not match the expected answer. Run score again.")}
    if(r.arm==='short')continue
    const k=json([r.template,q.split||'main',q.id]);seen.add(k)
    if(!compare.has(k))compare.set(k,{new:new Map(),old:new Map()})
    const c=compare.get(k)[r.version];if(!c.has(r.seed))c.set(r.seed,{})
    c.get(r.seed)[r.arm]=Number(r.passed)
 }
 insist(rev.size===unique([...rev.values()]).length)
 const reports={}
 const average=arr=>sum(arr,v=>v)/arr.length
 const estimate=xs=>xs.length?{tasks:xs.length,value:average(xs),interval:null}:null
 for(const t of unique(x.records.map(r=>r.template))){
    const report=reports[t]={}
    for(const split of ['main','holdout']){
        const sets=x.tasks.filter(q=>(q.split||'main')===split)
        const z={old:[],new:[],delta:[]}
        for(const q of sets){
           const c=compare.get(json([t,split,q.id]));if(!c)continue
           const d={}
           for(const v of ['old','new']){
               const a=[...c[v].values()]
               if(a.length&&a.every(row=>row.full!=null&&row.bare!=null)){
                  d[v]=average(a.map(p=>p.full-p.bare));z[v].push(d[v])
               }
           }
           if(d.old!=null&&d.new!=null&&c.old.size===c.new.size&&[...c.old.keys()].every(s=>c.new.has(s)))z.delta.push(d.new-d.old)
        }
        report[split]={complete:sets.length>0&&sets.length===z.delta.length,gains:{old:estimate(z.old),new:estimate(z.new)},delta:estimate(z.delta)}
    }
 }
 return {...x,reports,source:origin}
}
let timer
const say=s=>{clearTimeout(timer);$('notice').textContent=s;timer=setTimeout(()=>$('notice').textContent='',4500)}
$('restore').onclick=()=>{start(raw.base);$('load').focus()}
$('load').onclick=()=>$('upload').click()
$('upload').onchange=async ev=>{
  const file=ev.target.files[0];if(!file)return
  try{
    insist(file.size<=(30<<20),"This report exceeds 30 MiB. Inspect it on the command line.")
    const verified=checked(await file.text())
    if(verified.series){
      start(raw.base)
      cross.changeScope(verified.scope)
      $('conditions').querySelector('[value=sonnet]').textContent=cross.names.sonnet
      kind=verified.series;subset=verified.subset
      ;({tid,seed,version}=cross.pick(kind,subset))
      fill();$('restore').hidden=false
    }else start(verified);$('restore').parentElement.after($('notice'))
    say("Records loaded · "+verified.records.length+". The source label comes from the file.")
  }catch(err){
    $('error').textContent=err.constructor===Error?err.message:"Cannot read this file. Choose a JSON report generated by score.";$('error').hidden=false
    focusAt($('error'))
  }finally{ev.target.value=''}
}
$('download').onclick=()=>{
 $('download').parentElement.after($('notice'))
 const d=kind==='trial'?{source:raw.companion.source,split:subset,records:rows,task_ids:tasks.map(q=>q.id),sqlite:raw.companion.sqlite}
 :{format:1,source:rows[0].source,records:rows,tasks}
 if(activePair())Object.assign(d,{scope:$('cohort').value,series:kind,subset})
 const url=URL.createObjectURL(new Blob([json(d)+'\n'],{type:'application/json'}))
 const a=e('a');a.download='skill-'+kind+'-'+subset+(d.scope?'-'+d.scope:'')+'.json';a.href=url;document.body.append(a);a.click();a.remove()
 say(kind==='trial'?"Tool results exported. Open this JSON file in a text editor.":"Set exported. Use Open report to review it again.")
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
let last=0
async function estimate(){
 const stamp=++last
 $('copy').disabled=true
 $('command').textContent=''
 $('estimate').textContent='Checking files…'
 $('notice').textContent=''
 for(const id of ['tasks','skill'])$(id+'Name').textContent=$(id).files[0]?.name||'No file selected'
 $('copy').textContent=$('route').value==='local'?'Copy commands':'Copy estimate command'
 const tq=$('tasks').files[0],skill=$('skill').files[0],local=$('route').value==='local'
 try{
  let n=18
  if(tq){
    insist(tq.size<=(4<<20),"The task file exceeds 4 MiB.")
    const q=JSON.parse(await tq.text());tasksOK(q);n=q.length
  }
  if(skill){
    insist(skill.size<=64000,"The guide exceeds 64,000 bytes.")
    const s=await skill.text();insist(s.trim()&&!s.includes('<|im_'),"The guide is empty or contains a chat template delimiter.")
  }
  if(stamp!==last)return
  const versions=Number($('snapshots').value),arms=skill?2:3
  const count=n*arms*3*versions
  const opt=(tq?' --tasks cases.json':'')+(skill?' --skill guide.md':'')
  const files=(versions===2?' --snapshot-old /path/to/old':'')+' --snapshot-new /path/to/new'
  const test='python3 main.py run'+opt+files+' --template native --records mine.jsonl --max-budget 0 --max-calls '+count
  const score='python3 main.py score'+(tq?' --tasks cases.json':'')+' --records mine.jsonl --export report.json'
  $('estimate').textContent=n+(n===1?' task':' tasks')+' × '+arms+' conditions × 3 runs × '+versions+(versions===1?' version':' versions')+' = '+fmt(count)+' runs. '+(local?'Each model uses its native template.':'This command estimates one version at a time ('+fmt(count/versions)+' runs).')
  $('command').textContent=local?test+'\n'+score:'python3 api.py'+opt+' --max-budget 0 --max-calls 0'
  $('copy').disabled=false
 }catch(err){
  if(stamp!==last)return
  $('estimate').textContent=err.constructor===Error?err.message:"The task file is not valid JSON."
  $('command').textContent='';$('copy').disabled=true
 }
}
for(const k of ['tasks','skill','snapshots','route'])$(k).onchange=estimate
$('copy').onclick=async()=>{
 $('copy').after($('notice'))
 try{await navigator.clipboard.writeText($('command').textContent);say($('route').value==='local'?"Copied. Replace the local model paths before running.":'Estimate command copied.')}
 catch{const r=document.createRange();r.selectNodeContents($('command'));window.getSelection().removeAllRanges();window.getSelection().addRange(r);say("Commands selected. Press Ctrl+C or ⌘C to copy.")}
}
cross.start();start(raw.base);estimate()
})()
