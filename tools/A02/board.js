'use strict';
(()=>{
const $=id=>document.getElementById(id), raw=window.A02_DATA, sum=(rs,f)=>rs.reduce((n,r)=>n+f(r),0)
const cross=window.A02_COMPARE
const entries=Object.entries, unique=xs=>[...new Set(xs)], fmt=n=>n.toLocaleString('zh-CN')
const label={old:'旧版',new:'新版',bare:'不加指南',full:'完整指南',short:'短提醒',direct:'直接作答',worksheet:'先列算式',query:'交给 SQL',
 native:'各自模板',shared:'相同输入',trial:'让工具算',official:'官方端点',local_weights:'本地权重',local_server:'本机服务',third_party_compatible:'第三方兼容端',fixture:'模拟记录',
 pass:'交付正确',length:'项数不符',value:'内容或顺序不符',type:'类型不符',format:'格式不符',limit:'超出长度',timeout:'超时',error:'执行出错',rejected:'未交付',query_error:'查询未完成'}
const mark={retain:'保留',simplify_candidate:'可精简',insufficient:'样本不足',incomplete:'未配齐'}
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
 for(const o of $('subset').options){o.disabled=!valid.some(q=>(q.split||'main')===o.value);o.textContent=pair?cross.groups[o.value]:o.value==='main'?'主测':(extra?'复用题':'留出题')}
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
 $('source').textContent=(custom?'导入的记录':'Qwen3 4B · 4 bit')+'　/　'+label[src]+' · '+src+'　/　'+tasks.length+' 道题'
 $('headline').textContent=extra?'同一张表，换个算法会好些吗？':'模型升级，还要装这个 Skill 吗？'
 $('lede').textContent=extra?'同一个新版模型，一次直接报答案，一次可以列算式，一次让它写查询，交给 SQLite 算。':'把同一道题分别交给模型，比较空白提示与加上指南后的交付。'+(custom?'':'另试了一句短提醒。')
 rep=pair?pair[subset]:extra?null:base.reports[kind][subset]
 const bars=$('bars');bars.replaceChildren()
 let costs=[]
 for(const v of versions){
    const head=e('div',null,'row-title')
    const full=rows.find(r=>r.version===v).snapshot
    const name=pair?cross.pretty(rows.find(r=>r.version===v)):custom?full.split('@')[0].slice(0,65):v==='old'?'Qwen3 4B':'Qwen3 4B Instruct 2507'
    head.append(e('h3',(pair?cross.prefix(kind,v):versions.length>1?label[v]+' · ':'')+name),e('span','正确 / 尝试','minor'))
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
       costs.push([label[v]+' · '+label[a],s+' / '+n,total('input_tokens'),total('output_tokens'),ms===null?null:(ms/1000).toFixed(1),extra?0:total('human_actions'),amount===null||cur.length!==1?'未记账':cur[0]==='LOCAL'?'无外部费':(amount/1e6)+' '+cur[0]])
    }
 }
 $('fees').replaceChildren(tab(['条件','正确 / 尝试','输入 token','输出 token','生成秒数','人工介入','调用费'],costs),e('p','按所有尝试加总，包含未交付的记录。生成时间不含 SQL 执行。人工介入只计任务内协助，本地运行另耗设备时间和电量。','note'))
 $('task').replaceChildren(...tasks.map(q=>option(q.id,q.id+'　'+q.name)))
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
 let h='',text='',note='',target=tasks[0].id,action='查看原题',desired=null,selected='new'
 const question=rows.filter(r=>r.version===versions.at(-1))
 const cell=a=>question.filter(r=>r.arm===a)
 const fmtCI=ci=>ci?(diff(ci.value)+' 点'+(ci.interval?'，区间 '+ci.interval.map(diff).join(' 至 '):'')):'缺配对'
 if(extra){
   const usable=raw.changes.tests.filter(r=>tasks.some(q=>q.id===r.id))
   const steady=usable.filter(r=>r.remained)
   const sample=usable.find(r=>!r.remained)||usable[0]
   if(sample){target=sample.id;desired=sample.seed;action='查看换过的表'}
   h=usable.length?'换一批数据，'+steady.length+' 条仍算对':'没有通过的查询'
   text=usable.length?'原表上答对的 '+usable.length+' 条查询，各改一行、再另加一行，分别跑一次。只有两次都对才算通过。':'查询按原样执行。结果、顺序或格式不符均记失败。'
   note='这是看完第一轮结果后加的测试。沿用原题，只跑新版，每次最多 384 token。'
   design.append(e('p','用内存 SQLite '+raw.companion.sqlite+' 执行一条只读查询。先列算式的策略取输出最后一行，直接作答的策略要求整段都是答案。'))
   design.append(e('p','观察的是整套交付方式。三组指令和工具有差异，不能把差距都归给工具。'))
 }else{
   const limits=rep.gains.new||rep.gains.old, low=cell('bare').length&&cell('full').length&&['bare','full'].every(a=>2*result(cell(a))<cell(a).length)
   const b=cell('bare'),f=cell('full')
   const baseRows=new Map(b.map(r=>[json([r.task_id,r.seed]),r]))
   const matched=f.filter(r=>baseRows.has(json([r.task_id,r.seed])))
   const changed=matched.filter(r=>r.passed!==baseRows.get(json([r.task_id,r.seed])).passed)
   const first=changed[0]||question.find(r=>r.arm==='full'&&!r.passed)||question[0]
   if(first){target=first.task_id;desired=first.seed;selected=first.version}
   if(!custom&&subset==='main'&&kind==='native'){
      h='选对了商家，漏掉了运费'
      text='40 件货，每件 12 分，另收 20 分运费。新版加了完整指南，仍只报了 480 分。'
      target='D08';desired=347;action='看它怎么算的'
   }else if(low){
      h='先让任务跑通'
      text='加不加指南，答对的都不到一半。这时比较省了多少字，容易忽略结果本身。'
   }else if(matched.length){
      const wins=result(changed)
      h='加上指南，救回 '+wins+' 次'
      text=matched.length+' 次同题对照中，另有 '+(changed.length-wins)+' 次原本答对，加了指南却交错。'
   }else{h='还没凑齐同一道题';text='补齐同版本、同种子下不加指南与完整指南的记录，才能比较差别。'}
   if(kind==='shared')note='把同一段开头放在两个版本前面，输入 token 相同。这改变了新版的原生模板。'
   else if(!custom)note='新版用原生模板。'+(low?'两组的正确率都低，先看怎么修。':'')+'“让工具算”里有另一组实测。'
   else note='当前记录中收到 '+rows.length+' 次尝试。'+(rep.complete?'两版均完成配对。':'未完整配对，缺项不补零。')
   design.append(e('p','完整指南减去空白，按题等权。每题内先按种子配对，再把题目重抽一万次，给出 95% 区间。单位为百分点。'))
   design.append(tab(['对比','实际增益','成对题数'],[['旧版',fmtCI(rep.gains.old),rep.gains.old?.tasks],['新版',fmtCI(rep.gains.new),rep.gains.new?.tasks],['新版减旧版',fmtCI(rep.delta),rep.delta?.tasks]]))
   design.append(e('p',(custom?'导入结果仅显示原始配对差，重抽区间可查看本地报告。':'最初的筛选规则给出的判断为“'+mark[report.decision]+'”。')+(low?'新加的使用建议优先看绝对正确率。本组先修任务，再决定删不删。':'')+'小样本里同分也可能来自共同出错。'))
   if(!custom)design.append(e('h3','完整指南'),e('pre',raw.guide),e('h3','短提醒'),e('pre',raw.short))
 }
 box.append(e('div',extra?'查询复用':custom?'同题回放':'这一组里','minor'),e('h2',h),e('p',text),b(action,()=>{
   tid=target;version=selected;seed=desired;draw();focusAt($('tasktitle'))
 }))
 $('detailLine').textContent=note
 design.append(e('h3','模型记录'))
 for(const v of versions){
    const r=rows.find(r=>r.version===v)
    design.append(e('p',label[v]+'　'+r.snapshot))
    if(r.model_returned)design.append(e('p','请求 '+r.model_requested+'，返回 '+r.model_returned))
 }
 if(!custom)design.append(e('p','来源为本地量化权重。每题三个固定种子。数据为自制中文工作表，按交付内容、类型和顺序逐项计分。'),e('p','本组原始记录 SHA-256　'+raw.digests[extra?1:0],'minor'))
}
function draw(){
 const q=tasks.find(q=>q.id===tid)
 $('task').value=q.id;$('caseTitle').textContent=q.name;$('ask').textContent=q.ask
 $('table').replaceChildren(tab(q.columns,q.rows))
 $('truth').replaceChildren(e('span','应交付　'),e('strong',json(q.answer)))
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
    head.append(e('strong',label[arm]),e('span',r?label[r.reason]:'未测',r&&r.passed?'tag ok':'tag'))
    wrap.append(head)
    if(r){
      const output=kind==='trial'&&arm!=='direct'?r.output:r.response
    if(output){const pre=e('pre',output);pre.tabIndex=0;wrap.append(pre)}
      if(r.raw&&arm!=='direct'){
        const d=e('details')
        d.append(e('summary',arm==='query'?'查看查询':'查看工作表'),e('pre',r.raw))
        wrap.append(d)
        const test=arm==='query'&&raw.changes.tests.find(x=>x.id===q.id&&x.seed===seed)
        if(test){
          const d=e('details')
          if(!test.remained)d.open=true
          d.append(e('summary',test.remained?'另两张表也算对了':'换表后有错误'))
          test.variants.forEach((x,i)=>{
            const sc=e('div',null,'scroll');sc.append(tab(q.columns,x.rows));sc.tabIndex=0
            d.append(e('h3',i?'加新行':'改一行'),sc,e('p','应交付 '+json(x.expected)),e('pre',x.got||label[x.reason]))
          });wrap.append(d)
        }
      }
    }
    out.append(wrap)
 }
 const controls=$('seeds')
 controls.replaceChildren()
 for(const [i,t] of trials.entries()){
   const button=b('第 '+(i+1)+' 次',()=>{seed=t;draw();controls.children[i].focus({preventScroll:true})})
   press(button,t===seed);controls.append(button)
 }
 $('caseNote').textContent='本次编号 '+seed+'。左右切题保留同一试次。'+(kind==='trial'?'查询原样回放，换表不再请求模型。':'只有交付对象中的 answer 列表完全一致才计分。')
 if(kind!=='trial'){
   const bare=by.filter(x=>x.arm==='bare'),full=by.filter(x=>x.arm==='full')
   const fb=bare.map(x=>[x,full.find(y=>y.seed===x.seed)]).filter(x=>x[1])
   if(fb.length){
     const rescued=fb.filter(([x,y])=>!x.passed&&y.passed).length,lost=fb.filter(([x,y])=>x.passed&&!y.passed).length
     let span=''
     if(fb.every(pair=>pair.every(x=>Number.isFinite(x.elapsed_ms)))){
        const ms=sum(fb,([x,y])=>y.elapsed_ms-x.elapsed_ms)
        span='，合计'+(ms>0?'多用':ms<0?'节约':'相差')+(Math.abs(ms)/1000).toFixed(2)+' 秒'
     }
     $('caseNote').textContent+=' 本题 '+fb.length+' 对，完整指南救回 '+rescued+' 次、损失 '+lost+' 次'+span+'。'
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
 box.replaceChildren(e('p','另外做了 108 次。两边都给表名、列名和类型，左边多看原表。每条查询再试两份变体。重新生成和换表复用分开计数。'))
 const t=tab(['输入','原表答对','三表都对'],['sample','types'].map(k=>{
   const c=cost(k);return [k==='sample'?'有原表':'不看原表',c.correct+' / '+c.n,c.reusable+' / '+c.n]
 }))
 const sc=e('div',null,'scroll');sc.append(t);box.append(sc)
 box.append(e('p','原表有时补充了状态名、日期写法等必要信息。只给结构没有稳定提高通过率。'))
 box.append(e('h3',q.id+' · 第 '+seed+' 号试次'))
 for(const [arm,title] of [['sample','有原表'],['types','不看原表']]){
   const r=data.records.find(x=>x.id===q.id&&x.seed===seed&&x.arm===arm)
   if(!r)continue
   const d=e('details');d.append(e('summary',title+'　'+r.grades.map(g=>label[g[0]]).join(' / ')),e('pre',r.raw))
   for(const [j,g]of r.grades.entries())d.append(e('p',['原表','改行','加行'][j]+'　'+(g[1]||label[g[0]])))
   box.append(d)
 }
 box.append(e('p','来源为 '+data.source+'。SHA-256　'+raw.digests[2],'note'))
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
const insist=(ok,msg='文件结构不匹配。请导入 score 导出的完整结果。')=>{if(!ok)throw Error(msg)}
const text=s=>typeof s==='string'&&s.length>0
const value=v=>typeof v==='string'||Number.isSafeInteger(v)
const object=v=>typeof v==='object'&&v&&v.constructor===Object
function tasksOK(xs){
 insist(Array.isArray(xs)&&xs.length&&xs.length<=500,'题库需为 1 到 500 题组成的 JSON 列表。')
 insist(xs.every(q=>object(q)&&text(q.id)&&q.id.length<80&&text(q.name)&&text(q.family)&&text(q.ask)&&[undefined,'main','holdout'].includes(q.split)&&
  Array.isArray(q.columns)&&q.columns.length&&q.columns.every(c=>typeof c==='string')&&
  Array.isArray(q.rows)&&q.rows.every(r=>Array.isArray(r)&&r.length===q.columns.length&&r.every(value))&&
  Array.isArray(q.answer)&&q.answer.every(value)&&!json(q).includes('<|im_')),'请对照 tasks.json 检查题目、表头与答案列。')
 insist(unique(xs.map(q=>q.id)).length===xs.length,'题号不能重复。')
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
    insist(!conditions.has(slot)&&!ids.has(r.run_id),'试次或编号重复。请先运行 score。')
    ids.add(r.run_id);conditions.add(slot)
    if(rev.has(r.version))insist(rev.get(r.version)===r.snapshot)
    rev.set(r.version,r.snapshot)
    if(r.passed){const v=JSON.parse(r.response);insist(r.status==='ok'&&object(v)&&Object.keys(v).length===1&&json(v.answer)===json(q.answer),'交付与答案不符。请先重新评分。')}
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
    insist(file.size<=(30<<20),'结果超过 30 MiB，请用命令行查看。')
    const verified=checked(await file.text())
    if(verified.series){
      start(raw.base)
      cross.changeScope(verified.scope)
      $('conditions').querySelector('[value=sonnet]').textContent=cross.names.sonnet
      kind=verified.series;subset=verified.subset
      ;({tid,seed,version}=cross.pick(kind,subset))
      fill();$('restore').hidden=false
    }else start(verified)
    say('已载入 '+verified.records.length+' 条，来源取自文件标注。')
  }catch(err){
    $('error').textContent=err.constructor===Error?err.message:'无法读取。请选择 score 生成的 JSON 报告。';$('error').hidden=false
    focusAt($('error'))
  }finally{ev.target.value=''}
}
$('download').onclick=()=>{
 const d=kind==='trial'?{source:raw.companion.source,split:subset,records:rows,task_ids:tasks.map(q=>q.id),sqlite:raw.companion.sqlite}
 :{format:1,source:rows[0].source,records:rows,tasks}
 if(activePair())Object.assign(d,{scope:$('cohort').value,series:kind,subset})
 const url=URL.createObjectURL(new Blob([json(d)+'\n'],{type:'application/json'}))
 const a=e('a');a.download='skill-'+kind+'-'+subset+(d.scope?'-'+d.scope:'')+'.json';a.href=url;document.body.append(a);a.click();a.remove()
 say(kind==='trial'?'已导出查询组记录，可用文本编辑器查看。':'已导出本组，可重新打开。')
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}
let last=0
async function estimate(){
 const stamp=++last
 const tq=$('tasks').files[0],skill=$('skill').files[0],local=$('route').value==='local'
 try{
  let n=18
  if(tq){
    insist(tq.size<=(4<<20),'题库过大。')
    const q=JSON.parse(await tq.text());tasksOK(q);n=q.length
  }
  if(skill){
    insist(skill.size<=64000,'指南超过 64,000 字节。')
    const s=await skill.text();insist(s.trim()&&!s.includes('<|im_'),'指南为空或含模板分隔符。')
  }
  if(stamp!==last)return
  const versions=Number($('snapshots').value),arms=skill?2:3
  const count=n*arms*3*versions
  const opt=(tq?' --tasks cases.json':'')+(skill?' --skill guide.md':'')
  const files=(versions===2?' --snapshot-old /path/to/old':'')+' --snapshot-new /path/to/new'
  const test='python3 main.py run'+opt+files+' --template native --records mine.jsonl --max-budget 0 --max-calls '+count
  const score='python3 main.py score'+(tq?' --tasks cases.json':'')+' --records mine.jsonl --export report.json'
  $('estimate').textContent=n+' 题 × '+arms+' 组 × 每组 3 次 × '+versions+' 个版本，共 '+fmt(count)+' 次。'+(local?'使用原生模板。':'命令只预估单个版本，每个版本 '+fmt(count/versions)+' 次。')
  $('command').textContent=local?test+'\n'+score:'python3 api.py'+opt+' --max-budget 0 --max-calls 0'
  $('copy').disabled=false
 }catch(err){
  if(stamp!==last)return
  $('estimate').textContent=err.constructor===Error?err.message:'题库不是有效的 JSON。'
  $('command').textContent='';$('copy').disabled=true
 }
}
for(const k of ['tasks','skill','snapshots','route'])$(k).onchange=estimate
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText($('command').textContent);say('已复制，记得替换模型目录。')}
 catch{const r=document.createRange();r.selectNodeContents($('command'));window.getSelection().removeAllRanges();window.getSelection().addRange(r);say('已选中命令，按 Ctrl+C 或 ⌘C 复制。')}
}
cross.start();start(raw.base);estimate()
})()
