'use strict'
// The compatible-API runs have an independent source, budget and repeat protocol.
window.A02_COMPARE = (() => {
 const $ = id => document.getElementById(id)
 const all=window.A02_COHORT
 let cohort=all,pairs=all.pairs
 const source=all.source
 const en = document.documentElement.lang === 'en'
 const t = (zh,english) => en ? english : zh
 const names = {
   gpt:'GPT', sonnet:'Sonnet',
   native:t('4B · 原生','4B · Native'), shared:t('4B · 同输入','4B · Same input'),
   trial:t('4B · 工具','4B · Tools')
 }
 const groups = {
   main:t('主测 · 12 题','Main · 12 tasks'),
   holdout:t('原留出 · 6 题','Reused holdout · 6 tasks')
 }
 const display = {
   'gpt-4.1':'GPT-4.1', 'gpt-5.4':'GPT-5.4', 'gpt-6.3-astra':'GPT-6.3 Astra', 'claude-opus-5-6':'Opus 5.6',
   'claude-sonnet-4-6':'Sonnet 4.6', 'claude-sonnet-5-6':'Sonnet 5.6'
 }
 const pretty = r => display[r.model_requested]
 const repeats = [347,523,887]
 let versions = ['old','new']
 const arms = ['bare','full','short']
 const match = (a,b) => a.task_id===b.task_id && a.version===b.version && a.trial===b.trial
 const other = (rows,r,arm) => rows.find(o => match(r,o) && o.arm===arm)
 function priority(r,rows){
   if(r.arm==='full')return other(rows,r,'bare').passed ? 0 : 1
   return r.arm==='bare' ? 2 : 3
 }
 function misses(rows){
   return rows.filter(r=>!r.passed).sort((a,b)=>
     priority(a,rows)-priority(b,rows) || a.version.localeCompare(b.version) ||
     a.task_id.localeCompare(b.task_id) || a.trial-b.trial)
 }
 function focusExample(rows,subset){
   const id=subset==='main'?'D08':'H05'
   return rows.find(r=>r.version==='new'&&r.task_id===id&&r.trial===1) || misses(rows)[0] || rows[0]
 }
 function expanded(){return cohort===all&&!!all.original}
 function changeScope(scope){
   cohort=scope==='original'&&all.original?all.original:all
   pairs=cohort.pairs
   versions=expanded()?['old','new','third']:['old','new']
   names.sonnet=expanded()?'Sonnet + Opus':'Sonnet'
   $('cohort').value=expanded()?'six':'original'
 }
 function prefix(kind,v){
   return v==='third'&&kind==='sonnet'?t('跨系列参照 · ','Cross-series reference · '):''
 }
 function fits(x){
   if(!['six','original'].includes(x.scope)||!['gpt','sonnet'].includes(x.series)||!['main','holdout'].includes(x.subset))return false
   const bundle=x.scope==='original'?all.original:all
   if(!bundle||x.source!==source)return false
   const tasks=window.A02_DATA.base.tasks.filter(q=>(q.split||'main')===x.subset)
   const rows=bundle.pairs[x.series].records.filter(r=>tasks.some(q=>q.id===r.task_id))
   // Restore a portable three-point view only from an exact export. The
   // generic reader remains independent and accepts arbitrary two-model tasks.
   return JSON.stringify(rows)===JSON.stringify(x.records)&&JSON.stringify(tasks)===JSON.stringify(x.tasks)
 }
 const metricLabels={
   gain:t('完整指南增益','Full-guide gain'),
   bare:t('不加指南通过率','Pass rate · No guide'),
   full:t('完整指南通过率','Pass rate · Full guide'),
   short:t('短提醒通过率','Pass rate · Reminder')
 }
 let redraw=null
 const svg=(tag,attrs)=>{
   const node=document.createElementNS('http://www.w3.org/2000/svg',tag)
   for(const [k,v] of Object.entries(attrs))node.setAttribute(k,v)
   return node
 }
 function curve({kind,rep,name,e,b,diff,pickVersion}){
   const ref=kind==='sonnet'&&expanded()
   const metric=$('metric').value
   const gain=metric==='gain'
   const data=versions.map(v=>{
     const value=gain?rep.gains[v].value:rep.cells[v+'_'+metric].passed/rep.common_blocks
     const title=gain?diff(value)+t(' 点',' pp'):(value*100).toFixed(1)+'%'
     return {v,value,title,name:name(v),reference:v==='third'&&ref}
   })
   $('curveTitle').textContent=gain?t('加上指南，能多答对多少？','How much does the guide help?'):metricLabels[metric]
   const box=$('points')
   box.classList.toggle('three',expanded())
   box.replaceChildren()
   for(const d of data){
     const btn=b('',()=>pickVersion(d.v),'point'+(d.reference?' reference':''))
     btn.value=d.v
     btn.append(e('span',d.name),e('strong',d.title))
     if(d.reference)btn.append(e('span',t('跨系列参照','Other series'),'ref-key'))
     btn.setAttribute('aria-pressed',String($('version').value===d.v))
     box.append(btn)
   }
   const explanation=gain?t('完整指南减去不加指南，按题平均，单位为百分点。','Gain is the average per-task change in percentage points. '):
     t('每个点显示相同试次中答对的比例。','Each point shows the share of matched runs that passed. ')
   $('plotNote').textContent=explanation+(ref?t('菱形单列 Opus，与 Sonnet 跨系列对照。','The diamond marks Opus, a separate series. '):'')+
     t('选择模型可切换下方原答。','Choose a model to inspect its replies below.')
   const plot=$('plot')
   redraw=()=>{
     const width=plot.clientWidth
     if(!width||$('trend').hidden)return
     const scale=data.some(d=>Math.abs(d.value)>0.5)?1:0.5
     const h=120,yMin=gain?-scale:0,yMax=gain?scale:1
     const svgBox=svg('svg',{viewBox:'0 0 '+width+' '+h,width,height:h})
     const labelWidth=width<410?30:46
     const x=i=>width*(i+.5)/data.length
     const y=num=>10+(h-20)*(yMax-num)/(yMax-yMin)
     for(const tick of [yMax,(yMin+yMax)/2,yMin]){
       const mark=svg('text',{x:2,y:y(tick)+4,class:'tick'})
       mark.textContent=String(tick*100)+(gain?'':'%')
       svgBox.append(mark,svg('line',{x1:labelWidth,x2:width-3,y1:y(tick),y2:y(tick),class:tick===0?'axis':'guide'}))
     }
     if(ref)svgBox.append(svg('line',{x1:width*2/3,x2:width*2/3,y1:0,y2:h,class:'divider'}))
     const points=data.map((d,i)=>({x:x(i),y:y(d.value),...d}))
     const path=points.filter(d=>!d.reference).map((d,i)=>(i?'L':'M')+d.x+' '+d.y).join(' ')
     svgBox.append(svg('path',{d:path,class:'trace'}))
     for(const d of points){
       const mark=svg('g',{class:'dot'+(d.reference?' isolated':''),'data-v':d.v})
       mark.append(svg('circle',{cx:d.x,cy:d.y,r:10,class:'halo'}))
       mark.append(d.reference?svg('rect',{x:d.x-5,y:d.y-5,width:10,height:10,transform:'rotate(45 '+d.x+' '+d.y+')'}):
         svg('circle',{cx:d.x,cy:d.y,r:5}))
       mark.append(svg('circle',{cx:d.x,cy:d.y,r:17,class:'hit'}))
       mark.onclick=()=>pickVersion(d.v)
       svgBox.append(mark)
     }
     plot.replaceChildren(svgBox)
     selectedPoint($('version').value)
   }
   redraw()
 }
 function selectedPoint(version){
   for(const btn of $('points').children)btn.setAttribute('aria-pressed',String(btn.value===version))
   for(const dot of $('plot').querySelectorAll('g'))dot.classList.toggle('selected',dot.dataset.v===version)
 }
 function pick(kind,subset){
   const tasks = window.A02_DATA.base.tasks.filter(q=>(q.split||'main')===subset)
   const rows = pairs[kind]?.records.filter(r=>tasks.some(q=>q.id===r.task_id))
   const first = rows && focusExample(rows,subset)
   return {
     kind,subset,tid:first?.task_id || (subset==='main'?'D08':'H05'),
     version:first?.version || 'new',seed:first?.seed || repeats[0]
   }
 }
 function selection(tasks){
   const q = new URLSearchParams(location.search)
   changeScope(q.get('scope'))
   $('metric').value=Object.hasOwn(metricLabels,q.get('metric'))?q.get('metric'):'gain'
   const kind = Object.hasOwn(names,q.get('pair')) ? q.get('pair') : 'gpt'
   const task = tasks.find(item=>item.id===q.get('task'))
   const subset = task?.split || (q.get('set')==='holdout'?'holdout':'main')
   const state = pick(kind,subset)
   if(task){
     state.tid=task.id
     state.subset=task.split||'main'
     state.seed=repeats[Number(q.get('run'))-1]||repeats[0]
     if(kind!=='trial')state.version=versions.includes(q.get('v'))?q.get('v'):'new'
   }
   return state
 }
 function start(){
   $('metric').setAttribute('aria-label',t('曲线指标','Chart metric'))
   $('metric').replaceChildren(...Object.entries(metricLabels).map(([id,title])=>new Option(title,id)))
   $('cohort').setAttribute('aria-label',t('选择对照范围','Comparison cohort'))
   $('cohort').replaceChildren(new Option(t('六模型共同试次','Six models · matched'),'six'),
     new Option(t('原四模型复算','Original four · replay'),'original'))
   new ResizeObserver(()=>redraw?.()).observe($('plot'))
   $('brand').textContent=t('漫游回路 · RoamLoop','RoamLoop · 漫游回路')+'   /   Apache-2.0   /   0.11.0'
   $('gains').setAttribute('aria-live','polite')
   $('conditions').setAttribute('role','group')
   if(!document.querySelector('#collection-rail,#standalone-language')){
     const swap=document.createElement('a')
     swap.lang=en?'zh-CN':'en'
     swap.id='language'
     swap.textContent=en?'中文':'English'
     document.querySelector('nav').append(swap)
   }
 }
 function languageLinks({kind,tid,version,seed}){
   // Only include known, self-authored examples. Imported identifiers stay local.
   const query=new URLSearchParams({pair:kind,task:tid,v:version,run:repeats.indexOf(seed)+1})
   if(pairs[kind]){
      query.set('scope',$('cohort').value)
      query.set('metric',$('metric').value)
   }
   const href=(en?'index.html':'en.html')+'?'+query.toString()
   for(const a of document.querySelectorAll('#language,#collection-rail a[lang],#standalone-language a[lang]'))a.href=href
 }
 const ordinalNote=t('三次重复按编号对齐，接口没有收到随机种子。','Runs match by repeat number. The API received no random seed.')
 const gradeNote=t('答案必须是只含 answer 的 JSON 对象，列表的内容、顺序和类型都要对。','Only a JSON object with a single answer field passes. Values, order and types must all match.')
 const scoring=t('每题先比较两种写法各自答对几次。把每题的通过率差取平均，就是完整指南带来的增益。再用新版增益减旧版增益。95% 区间来自按题配对重抽 10,000 次。','For each task, subtract the pass rate without the guide from the rate with it. Average the differences across tasks. Compare these gains by subtracting the older gain from the newer one. The 95% intervals resample whole tasks 10,000 times.')
 const limits=t('这 6 题在最初的本地实验前留出，之后已反复使用。','These six tasks were held out for the original local study and have since been reused.')
 function importNote(){
   $('design').firstElementChild.textContent=ordinalNote+' '+scoring
   $('detailLine').textContent+=' '+ordinalNote
 }
 function repeatLabels(by,trials){
   const buttons=$('seeds').children
   for(const [i,s] of trials.entries()){
     const slot=by.find(r=>r.seed===s)
     const n=Number.isSafeInteger(slot?.trial)?slot.trial:i+1
     const missed=by.filter(r=>r.seed===s&&!r.passed).length
     buttons[i].textContent=t('第 '+n+' 次','Run '+n)
     buttons[i].classList.toggle('miss',missed>0)
     buttons[i].setAttribute('aria-label',buttons[i].textContent+t('，'+missed+' 次未通过',', '+missed+' failed'))
   }
 }
 function importTrial(by,trials,seed){
   repeatLabels(by,trials)
   const n=by.find(r=>r.seed===seed).trial||trials.indexOf(seed)+1
   $('caseNote').textContent=t('第 '+n+' 次。','Run '+n+'. ')+ordinalNote+' '+gradeNote
 }
 function coverage(subset,rep,label,e,tab){
   const section=$('coverage'),body=section.querySelector('.content')
   const ids=window.A02_DATA.base.tasks.filter(q=>(q.split||'main')===subset).map(q=>q.id)
   const missing=cohort.missing.filter(r=>ids.includes(r.task_id))
   const excluded=Object.values(pairs).flatMap(pair=>pair.excluded).filter(r=>ids.includes(r.task_id))
   const models=2*versions.length, needed=3*models
   const planned=rep.planned_blocks*needed
   const n=planned-missing.length
   section.querySelector('summary').textContent=t(
     models+' 个模型共收到 '+n+'/'+planned+' 条回复 · '+missing.length+' 条未返回 · 查看原始分母',
     models+' models · '+n+'/'+planned+' replies · '+missing.length+' missing · View raw counts')
   const notes=t('同一题的同一次重复，每个模型各有三种写法。'+needed+' 条回复收齐才进入上方比较。缺测不计错。已返回但所在组不齐的 '+excluded.length+' 条只在这里列出。',
     'Each task and run needs '+needed+' replies across '+models+' models and three conditions. Missing replies do not count as failures. The comparison omits '+excluded.length+' replies from incomplete runs. They remain in the raw counts below.')
   const cells=[]
   for(const pair of Object.values(pairs)){
     for(const v of versions){
       const name=pretty(pair.records.find(r=>r.version===v))
       for(const a of arms){
         const raw=pair[subset].raw[v+'_'+a]
         cells.push([name,label[a],raw.passed+' / '+raw.attempts,raw.unreturned,raw.excluded,raw.attempts-raw.excluded])
       }
     }
   }
   const scroll=e('div',null,'scroll')
   scroll.tabIndex=0
   const table=tab([t('模型','Model'),t('条件','Condition'),t('答对 / 收到','Passed / received'),t('未返回','Missing'),t('收到但未纳入','Received but omitted'),t('纳入','Included')],cells)
   table.id='rawCounts'
   scroll.append(table)
   body.replaceChildren(e('p',notes),scroll)
   for(const row of missing)body.append(e('p',pretty(row)+' · '+row.task_id+' · '+label[row.arm]+t(' · 第 '+row.trial+' 次未返回',' · Run '+row.trial+' missing'),'unreturned'))
   const keys=[...new Set(missing.map(r=>r.task_id+'-'+r.trial))]
   for(const key of keys){
      const entries=excluded.filter(r=>r.task_id+'-'+r.trial===key)
      if(!entries.length)continue
      const fold=e('details'),scroll=e('div',null,'scroll')
      scroll.tabIndex=0
      fold.append(e('summary',entries[0].task_id+t(' · 第 '+entries[0].trial+' 次 · 未纳入的回复',' · Run '+entries[0].trial+' · Omitted replies')))
      scroll.append(tab([t('模型','Model'),t('条件','Condition'),t('判分','Status'),t('原答','Original response')],
        entries.map(r=>[pretty(r),label[r.arm],label[r.reason],r.response])))
      fold.append(scroll)
      body.append(fold)
   }
 }
 function explain({kind,rows,rep,subset,tasks,label,raw,e,b,tab,diff,pickVersion,open}){
   const name=v=>pretty(rows.find(r=>r.version===v))
   const plotCurve=()=>curve({kind,rep,name,e,b,diff,pickVersion})
   plotCurve()
   $('metric').onchange=()=>{plotCurve();pickVersion($('version').value)}
   const split=groups[subset]
   const matched=rep.common_blocks
   coverage(subset,rep,label,e,tab)
   const count=(v,a)=>rep.cells[v+'_'+a].passed
   const target=focusExample(rows,subset)
   const pp=n=>diff(n)+t(' 个百分点',' pp')
   const range=ci=>ci.interval.map(diff).join(t(' 到 ',' to '))
   const note=Math.abs(rep.delta.value)<1e-12 ? t('两版的增益相同','The guide’s gain held steady') :
     t('增益变化 '+pp(rep.delta.value),'Change in gain '+pp(rep.delta.value))
   $('source').textContent=t('第三方兼容接口','Third-party API')+'   /   '+cohort.date+'   /   '+split
   $('headline').textContent=t('升级后，指南还有用吗？','Does the guide still help after an upgrade?')
   $('lede').textContent=t('不加指南、附完整指南、只留一句提醒。下方只比较 '+(2*versions.length)+' 个模型都收齐的 '+matched+'/'+rep.planned_blocks+' 组。',
     'No guide, full guide or a one-line reminder. The comparison uses '+matched+' of '+rep.planned_blocks+' runs with all '+(2*versions.length)+' models present.')
   const left=$('gains')
   const gain=(v)=>{
     const f=rep.flips[v]
     const box=e('div',null,'gain')
     const title=e('h3',name(v))
     title.append(e('strong',pp(rep.gains[v].value)))
     box.append(title,e('p',t('错变对 '+f.rescued+' 次 · 对变错 '+f.lost+' 次',
       'Wrong to right '+f.rescued+' · Right to wrong '+f.lost)))
     return box
   }
   const intro=e('div',null,'gain-intro')
   intro.append(e('h3',t('加指南的增益','Gain from the guide')),
     e('p',t('逐题算通过率差，再取平均','Average change per task')))
   left.classList.toggle('three',expanded())
   left.replaceChildren(intro,...versions.map(gain))
   const box=$('explain')
   const story={
     gpt:{
       main:t('GPT-5.4 不看指南时，两次选了报价 580 分的 V1。加上完整指南或一句提醒，三次都选中了只要 500 分的 V2。',
         'Twice, GPT-5.4 chose V1 at 580 cents without the guide. With either the guide or the reminder, it picked V2 at 500 cents every time.'),
       holdout:t('GPT-4.1 和 GPT-5.4 三种写法都答对了 '+matched+' 次。这六道题没有留出提分空间。跨夜排班题 H05 只有一次完整对照。',
         'GPT-4.1 and GPT-5.4 both passed all '+matched+' matched runs in each condition. There was no room to improve. Only one run of the overnight shift task, H05, was complete.')
     },
     sonnet:{
       main:t('Sonnet 5.6 在 D08 不加指南三次全对，加上完整指南却三次都没通过。一次多了代码围栏，一次选贵了，还有一次多套了一层数组。',
         'Sonnet 5.6 passed all three D08 runs without the guide. With it, one reply added a code fence, one picked the costlier vendor and one used nested arrays.'),
       holdout:t('H05 只收齐了一次。Sonnet 5.6 加上完整指南后算对了三段工时，但在答案前加了整张表和说明，程序无法直接读取。',
         'Only one H05 run was complete. Sonnet 5.6 got all three shift lengths right with the full guide, but added the table and commentary before the JSON.')
     }
   }
   const example=rep.paired.find(q=>q.id===target.task_id)
   const n=example.trials.length
   const tally=v=>arms.map(a=>label[a]+' '+example[v][a]+'/'+n).join(' · ')
   const exampleLine=target.task_id+' · '+name(target.version)+' · '+tally(target.version)
   const pairTitle=name('new')+' − '+name('old')
   box.replaceChildren(e('div',pairTitle,'minor'),
     e('h2',note), e('p',t('按题重抽的 95% 区间为 ','95% interval · ')+range(rep.delta)+t(' 个百分点。',' pp.'),'minor'),
     e('p',story[kind][subset]), e('p',exampleLine,'minor'),
     b(t('核对原答 ','Check answers for ')+target.task_id+' →',()=>open(target)))
   if(expanded()){
     const third=t('跨系列参照 · Opus 5.6','Other series · Opus 5.6')
     const label3=kind==='gpt'?'GPT-6.3 Astra − GPT-5.4':third
     const effect=kind==='gpt'?rep.third_minus_new:rep.gains.third
     box.append(e('p',label3,'minor aside-divider'),e('h3',t(kind==='gpt'?'增益变化 ':'本模型增益 ',kind==='gpt'?'Change in gain ':'Guide gain ')+pp(effect.value)),
       e('p',t('95% 区间 · ','95% interval · ')+range(effect)+t(' 个百分点',' pp'),'minor'))
     const point=rep.flips.third
     const extraCase=kind==='sonnet' && subset==='main'?'D12':target.task_id
     const direct=rows.find(r=>r.version==='third'&&r.task_id===extraCase&&r.arm==='full'&&r.trial===(extraCase==='D12'?2:1))
     const score=a=>count('third',a)+'/'+matched
     let insight
     if(kind==='gpt'){
       insight=t('Astra 三种写法都答对 '+score('bare')+' 次。原本就全对，这批题无法显示指南还能带来多少帮助。',
         'Astra passed '+score('bare')+' with all three prompts. With no errors to fix, these tasks cannot show a further gain.')
     }else if(subset==='main'){
       insight=t('两组都答对 '+score('full')+' 次，却有 '+point.rescued+' 次错变对、'+point.lost+' 次对变错。看 D12 的最后一件货如何多占一箱。',
         'Both scored '+score('full')+'. Yet '+point.rescued+' errors became correct and '+point.lost+' correct answers failed. See how one extra item changes D12.')
     }else{
       insight=t('Opus 从 '+score('bare')+' 到 '+score('full')+'。H05 的第一次回复报对了分钟数，却没有按要求放进 answer 字段。',
         'Opus went from '+score('bare')+' to '+score('full')+'. In H05 it got the minutes right without the guide but omitted the answer field.')
     }
     box.append(e('p',insight))
     if(direct)box.append(b(name('third')+' · '+direct.task_id+' →',()=>open(direct)))
   }
   $('detailLine').textContent=(subset==='holdout'?limits+' ':'')+
     t('每种写法纳入 '+rep.n+' 题、'+matched+' 次。每题原计划测三次。','Each condition includes '+matched+' attempts across '+rep.n+' tasks. We planned three per task. ')+ordinalNote+
     t(' 模型名由第三方接口报告，未独立核实底层版本。4B 是单列的本地实验。',' Model names come from the third-party API. We could not independently verify the underlying versions. Local 4B runs are separate.')
   const body=$('design')
   const intervals=versions.map(v=>[name(v),pp(rep.gains[v].value),range(rep.gains[v])])
   intervals.push([pairTitle,pp(rep.delta.value),range(rep.delta)])
   if(rep.third_minus_new){
     intervals.push([name('third')+' − '+name('new'),pp(rep.third_minus_new.value),range(rep.third_minus_new)])
     intervals.push([name('third')+' − '+name('old'),pp(rep.third_minus_old.value),range(rep.third_minus_old)])
   }
   const scroll=e('div',null,'scroll')
   scroll.tabIndex=0
   scroll.append(tab([t('对照','Comparison'),t('增益','Gain'),t('95% 区间（百分点）','95% interval (pp)')],intervals))
   body.replaceChildren(e('p',scoring),scroll,e('p',gradeNote+' '+ordinalNote),
     e('p',t('同一题的三次作答不能当作三道独立题。区间为零也可能只是这些题太容易。短提醒是探索项，不参与增益差计算。',
       'Three runs of one task still count as one task. A zero-width interval can reflect easy cases. The reminder is exploratory and is excluded from the gain calculation.')),
     e('h3',t('谁报告了模型名称','Model identification')))
   const vote=t('在共同试次里，答对超过一半才算这道题过关。若只剩两次，两次都要答对。仅有一次对照时无法说明稳定性。下表列出只有一种写法过关的题目。',
     'A task passes by majority when more than half of its matched runs pass. If only two remain, both must pass. A single matched run cannot establish repeatability. The table shows tasks that passed under just one condition.')
   const runNote=t('若按每次等权，完整指南相对不加指南的通过率差为 ','If each matched run counts equally, the full guide changes pass rates by ')+versions.map(v=>name(v)+' '+pp(rep.per_run_gain[v])).join(' · ')+t('。缺测会使它与逐题平均的结果不同。','. When a run is missing, this can differ from the task average.')
   body.lastElementChild.before(e('p',runNote))
   const majority=tab([t('模型','Model'),t('只有完整指南通过','Full guide only'),t('只有不加指南通过','No guide only')],
     versions.map(v=>[name(v),...['full_only','bare_only'].map(k=>rep.majority[v][k].join(', ')||t('无','None'))]))
   body.lastElementChild.before(e('h3',t('按题看，多数结果变了吗？','Did the majority outcome change?')),e('p',vote),majority)
   body.append(tab([t('请求','Requested'),t('第三方接口返回','Reported by third party')],versions.map(v=>{
     const row=rows.find(r=>r.version===v)
     return [row.model_requested,row.model_returned]
   })))
   body.append(e('p',source+'  ·  portable  ·  max_tokens 128  ·  '+cohort.date,'note'),
     e('p',t('同一兼容接口只收到了模型名、消息和输出上限。未指定采样参数。主测和原留出分开报告。此处只测直接放入系统消息的指南文本，未测试技能安装或触发。',
       'The same compatible API received only a model ID, messages and an output cap. Sampling parameters were left unset. Main and reused holdout tasks are separate. The test inserts the guide into the system message and does not evaluate skill installation or activation.')))
   const diagnostics=versions.map(v=>[name(v),...arms.map(a=>rep.cells[v+'_'+a].fence_only_extra)])
   body.append(e('h3',t('如果只去掉代码围栏','What if we remove only code fences?')),
     e('p',t('这是看过结果后的补充检查。仅当一整段 JSON 被 Markdown 代码围栏包住时才去掉围栏，然后原样复判。下表列出多通过的次数，上方成绩保持不变。',
       'This follow-up removes Markdown fences only when they wrap the entire reply. It then repeats the same check. The table counts extra passes. The strict scores above stand.')),
     tab([t('模型','Model'),label.bare,label.full,label.short],diagnostics))
   const guide=e('pre',raw.guide),reminder=e('pre',raw.short)
   guide.lang=reminder.lang='zh-CN'
   body.append(e('h3',label.full))
   if(en)body.append(e('p','Check row meaning, identifiers and revisions. Apply exceptions only to matching keys. Calculate each row and verify units, signs, order and types.'))
   body.append(guide,e('h3',label.short))
   if(en)body.append(e('p','Check keys, scope and revision. Calculate by row, then verify units, order, leading zeros and output types.'))
   body.append(reminder,e('p','cross.jsonl  ·  '+(expanded()?'':t('前 648 行 · ','First 648 lines · '))+'SHA-256  '+cohort.sha256,'note'))
   const headings=[t('条件','Condition'),t('通过','Passed'),t('输入 token','Input tokens'),t('缓存 token','Cached tokens'),t('输出 token','Output tokens')]
   const metrics=versions.flatMap(v=>arms.map(a=>{
     const c=rep.cells[v+'_'+a]
     return [name(v)+' · '+label[a],count(v,a)+' / '+matched,c.input_tokens,c.cached_tokens,c.output_tokens]
   }))
   $('fees').replaceChildren(tab(headings,metrics),e('p',t('只统计共同试次，含答错的回复。横线表示缺少完整记录，不能当作零。不同模型的 token 口径可能不同。没有公开账单，无法推算费用。',
     'Totals cover matched runs only and include failed attempts. A dash means some usage was unreported. Token counting can differ by model. No billing figures are supplied.'),'note'))
 }
 function inspect({rows,tid,version,seed,label,e,b,open}){
   selectedPoint(version)
   const all=misses(rows), box=$('misses')
   const current=rows.filter(r=>r.task_id===tid&&r.version===version&&r.seed===seed)
   const count=all.length
   const affected=new Set(all.map(r=>r.task_id)).size
   const text=count?t(count+' 次未通过，涉及 '+affected+' 题',count+(count===1?' miss':' misses')+' across '+affected+(affected===1?' task':' tasks')):
     t('本组所有作答均通过。','Every response in this set passed.')
   box.replaceChildren(e('span',text))
   if(count){
     const positions=all.filter((r,i,a)=>a.findIndex(o=>match(r,o))===i)
     const index=positions.findIndex(r=>match(r,current[0]))
     if(index<0||positions.length>1){
       const next=positions[(index+1)%positions.length]
       const title=(index<0?t('定位失误','Find a miss'):t('下一处失误','Next miss'))+' · '+pretty(next)+' / '+next.task_id+' →'
       box.append(b(title,()=>open(next),'text'))
     }
   }
   const by=rows.filter(r=>r.task_id===tid&&r.version===version)
   const trials=[...new Set(by.map(r=>r.seed))].sort((a,b)=>a-b)
   const passed=a=>by.filter(r=>r.arm===a&&r.passed).length
   $('caseNote').textContent=tid+'  ·  '+pretty(current[0])+'  ·  '+t('本题答对次数','Passes on this task')+'  /  '+
     arms.map(a=>label[a]+' '+passed(a)+'/'+trials.length).join('   ·   ')+t('。','. ')+gradeNote
   if(current.some(r=>r.fence_only))$('caseNote').textContent+=t(' 本次有一条回复仅多了 Markdown 代码围栏。剥掉围栏就能通过，严格成绩仍为未通过。',
     ' One reply here would pass after stripping the Markdown code fence. It still fails the strict check.')
   if(trials.length<3)$('caseNote').textContent+=t(' 本题缺少完整对照，未纳入的回复见上方原始分母。',' Some runs were incomplete. See the raw counts above for omitted replies.')
   repeatLabels(by,trials)
 }
 return {start,selection,pick,languageLinks,get pairs(){return pairs},expanded,changeScope,prefix,fits,source,names,groups,pretty,explain,inspect,importNote,importTrial}
})()
