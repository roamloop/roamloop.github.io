'use strict'
const errorLabels={
  "请粘贴对话，或选择一份 Markdown、文本或 JSON 文件。": "Paste a conversation or choose a Markdown, text or JSON file.",
  "检测到二进制内容，请改用 UTF-8 文本文件。": "This file contains binary data. Choose a UTF-8 text file.",
  "对话超过 200 万字符，请只导入正在处理的部分。": "This chat exceeds 2 million UTF-16 units. Import just the part you need.",
  "对话编号过长，请精简到 240 字以内。": "Shorten each message ID to at most 240 UTF-16 units.",
  "对话编号缺失或重复，请为每条消息设置唯一 id。": "A message ID is missing or duplicated. Give each message a unique ID.",
  "对话超过 4,000 条，请按任务拆分后再试。": "This chat has over 4,000 messages. Split it by task and try again.",
  "JSON 格式不完整，请检查引号、括号和多余的逗号。": "Invalid JSON. Check for missing quotes or brackets and extra commas.",
  "文件含多段对话。为防止串入其他任务，请先单独导出所需一段。": "This file contains multiple chats. Export just the one you need.",
  "JSON 需要 messages 列表或 mapping 分支树。": "Provide a JSON message list or a chat with a messages array or mapping tree.",
  "每条消息都应包含 role 和 content。": "Each message needs a role and content.",
  "分支缺少父节点。": "A branch is missing its parent ID.",
  "父节点找不到，请补全对话树再导入。": "A parent message is missing. Restore the full branch and try again.",
  "分支形成循环，请检查 parent。": "A branch loops back on itself. Check the parent IDs.",
  "没有找到文本消息。图片和附件不会被读取。": "No text messages found. Images and attachments are skipped.",
  "指定的结束节点不存在。": "The specified endpoint is missing.",
  "请选择有效的结束节点。": "Choose a valid endpoint.",
  "对话树循环。": "The chat contains a loop. Check the parent IDs.",
  "这条分支没有文本消息，请选择其他结束位置。": "This branch has no text messages. Choose another endpoint.",
  "分句超过 5,000 条，请拆分任务。": "This chat has over 5,000 clauses. Split it into smaller tasks.",
  "标注应为数组。": "Supply corrections as an array with at most 5,000 entries.",
  "找不到对应的句子编号，请核对当前分支。": "Decision ID missing. Check the selected branch.",
  "状态无效，请重新选择。": "Select a valid status.",
  "内容、范围和说明都要填写，短字段限 240 字。": "Enter a decision, scope and target. Keep the scope, target and reason within 240 UTF-16 units each.",
  "替代项指向了无效编号。": "Choose a later decision to replace this one.",
  "正文要有内容且不超过 600 字。可把细节移入附页。": "Enter a brief of 1 to 600 characters. Move details to the appendix.",
  "正文中须说明有附页。": "Mention the appendix in the brief using “附页”.",
  "不是受支持的交接文件，请重新选择 decisions.json。": "Choose a supported decisions.json file (version 1).",
  "交接文件没有决定。": "This file has no decisions.",
  "交接项编号、状态或文字不完整。": "Check for missing or invalid decision IDs, statuses and text.",
  "有一条来源或替代关系指向了错误的编号。": "A source or replacement points to an invalid decision ID.",
  "交接文件的分支编号有误。": "The saved branch ID is invalid."
}
const reasonLabels={
  "未标角色，需确认发言人": "Choose the speaker for this message.",
  "系统、工具与资料不作为用户指令": "This is background from a system, tool or reference.",
  "用户在引号外撤回了此前的原话": "The user withdrew an earlier request outside the quotation.",
  "引文或代码仅作参考": "This quote or code is for reference.",
  "助手自述完成，需要独立检查": "Verify the work the assistant says it finished.",
  "助手发言需用户明确采纳": "The user needs to accept this suggestion explicitly.",
  "假设或询问，未明确采纳": "The user raised a possibility or question.",
  "用户采纳了前述提案": "The user accepted the previous suggestion.",
  "找不到同一范围的明确提案": "No clear proposal matches this scope.",
  "多重否定，先确认要保留还是撤回": "A double negative makes this unclear. Check whether the request still stands.",
  "后续否定可能改变这项要求": "A later denial may change this request.",
  "沿用同范围内仍有效的决定": "An earlier decision still applies in this scope.",
  "没有可沿用的明确决定，请确认": "Check which earlier decision to keep.",
  "沿用该项的有效设定，其余操作撤回": "Keep this setting and withdraw the other changes.",
  "未增加新要求": "No new request here.",
  "内容仅供本地核对": "Review this content locally.",
  "用户给出了恢复后的具体值": "The user specified the value to restore.",
  "用户明确撤回或恢复": "The user withdrew or reversed a change.",
  "暂时搁置": "The user put this on hold.",
  "用户确认完成": "The user confirmed completion.",
  "用户限制": "The user set a constraint.",
  "背景或寒暄": "This looks like context or a greeting.",
  "未识别明确动作，请核实": "The action is unclear. Check the request.",
  "私密内容只在原话中显示": "Private wording appears only in the source.",
  "识别到用户要求": "This appears to be a user request.",
  "按上一条改色要求理解，需核对范围": "This may refer to the last color change. Check its scope.",
  "这句和之前的限制冲突，请确认适用范围": "This conflicts with an earlier constraint. Check which part it covers.",
  "后续指令对象不明，先核实是否仍需执行": "A later request is ambiguous. Check whether this still applies.",
  "可能影响其他操作，需逐项确认": "Check each change this might affect.",
  "撤回对象不明确，请核对旧要求": "Check which earlier request the user withdrew.",
  "后续要求替代了这项操作": "A later request replaced this one.",
  "后续用户消息使这项操作失效": "A later user message canceled this action.",
  "只在本页原话中显示": "The wording stays in the original message on this page.",
  "未保留历史文字": "The original wording was omitted."
}
const targetLabels={
  "私密内容": "Private content",
  "插图": "Illustrations",
  "字号": "Type size",
  "颜色": "Color",
  "字体": "Typeface",
  "页边距": "Margins",
  "行距": "Line spacing",
  "语言": "Language",
  "字数": "Length",
  "格式": "Format",
  "期限": "Deadline",
  "预算": "Budget",
  "封面": "Cover",
  "页脚": "Footer",
  "标题": "Heading",
  "正文": "Body text",
  "摘要": "Summary",
  "其他": "Other",
  "已移除": "Removed"
}

const C = {
  ...Relay,
  roles:{user:'User',assistant:'Assistant',other:'Unassigned',context:'Reference'},
  states:{active:'Active',guard:'Constraint',pending:'Needs confirmation',verify:'Needs verification',
    paused:'On hold',done:'Done',revoked:'Withdrawn',superseded:'Replaced',proposal:'Proposal',
    quote:'Quote',note:'Background'}
}
const sheet=$('sheet')
const countOf=(n,one,many=one+'s')=>n+' '+(n===1?one:many)
const gloss=(table,value)=>Object.hasOwn(table,value)?table[value]:value
const errorText=message=>gloss(errorLabels,message)
function explain(row) {
  if(omitted(row))return gloss(reasonLabels,row.reason)
  if(row.origin) return row.reason===row.origin+'标注'?'Edited manually.':row.reason
  return gloss(reasonLabels,row.reason)
}
function omitted(row){
  return row.reason==='未保留历史文字'&&row.scope==='已移除'&&row.target==='已移除'&&row.text==='（内容已移除）'
}
function displayText(row){
  if(omitted(row))return 'Wording omitted'
  if(!row.origin&&row.reason==='只在本页原话中显示'&&row.target==='私密内容'){
    if(row.text==='私密内容已隐藏')return 'Private content hidden'
    if(row.text==='私密内容不得外发')return 'Keep private content on this device'
  }
  return row.text
}
function decisionNote(row){
  if(omitted(row))return explain(row)
  const scope=!row.origin&&row.scope==='本任务'?'This task':row.scope
  const target=row.origin?row.target:gloss(targetLabels,row.target)
  return [explain(row),scope,target].join(' · ')
}
function currentSummary(row,old){
  if(state.modified)return book.doc?'You edited the brief. Check it against the source before sharing.':'Check your edits against the saved decisions before sharing.'
  if(old){
    if(book.demo&&!book.changed&&row.target==='字号'&&old.target==='字号'){
      const size=x=>x.text.match(/(\d+)\s*磅/)?.[1]
      if(size(row)&&size(old))return 'Set the heading to '+size(row)+'\u00a0pt ('+ref(row.id)+'). This replaces '+size(old)+'\u00a0pt ('+ref(old.id)+').'
    }
    return (old.target==='字号'&&row.target==='字号'?'For type size, use ':'Use ')+ref(row.id)+' in place of '+ref(old.id)+'.'
  }
  const pending=state.rows.find(x=>x.state==='pending'||x.state==='verify')
  if(pending)return 'Review '+ref(pending.id)+' before acting on unconfirmed instructions.'
  if(!row)return 'Ask the user what to do next.'
  return 'Check the change in '+ref(row.id)+' and review each constraint.'
}

function clip(text,n=85){
  if(text.length<=n)return text
  const start=Array.from(text.slice(0,n*2+1))
  return start.length>n?start.slice(0,n).join('')+'…':text
}
const typeset=value=>e(value).replace(/(?<!\d)\d{1,6}(?:\.\d{1,3})?[ ]{0,2}(?:磅|毫米|厘米|倍|毫秒|像素|分钟)/g,'<span class="unit">$&</span>')
const ref=id=>'#'+C.num(id.split('.')[0])
let book=null, state=null, undo=null, filter='latest', page=0, timer=0
const pageSize=12
const byID=id=>state.rows.find(x=>x.id===id)
const source=id=>book?.doc?.nodes[Number(id.slice(1))-1]
const affected=row=>state.rows.filter(x=>x.by===row.id)
const action=(label,key,kind='')=>'<button class="'+kind+'" data-action="'+e(key)+'">'+e(label)+'</button>'
function panel(title,body,actions={},buttons=''){
  sheet.innerHTML='<div class="stack"><div class="line"><h2 id="sheetTitle">'+e(title)+'</h2><button data-close class="flat">Close</button></div>'+body+
    '<div class="notice error" hidden role="alert" id="panelError"></div>'+(buttons?'<div class="actions">'+buttons+'</div>':'')+'</div>'
  sheet.onclick=ev=>{
    const btn=ev.target.closest('[data-action]')
    if(!btn)return
    try{actions[btn.dataset.action]?.()}catch(err){showError('panelError',Error(errorText(err.message)))}
  }
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
  sheet.querySelector('button').focus()
}
sheet.addEventListener('close',()=>{if(!sheet.open){sheet.replaceChildren();sheet.onclick=null}})
$('importer').addEventListener('close',()=>{
  $('input').value='';$('inputError').hidden=true
})
function confirmAction(text,done,label='Continue',title='Confirm change'){
  panel(title,'<p>'+e(text)+'</p>',{proceed(){sheet.close();done()}},
    '<button data-close>Cancel</button>'+action(label,'proceed','primary'))
}
function noticeInput(message){
  if($('importer').open)showError('inputError',Error(message))
  else panel('Import failed','<p>'+e(message)+'</p><p>Your work is unchanged. Check the file and try again.</p>',{again(){sheet.close();$('sourceFile').click()}},action('Choose another file','again','primary'))
}
function fresh(doc,head){
  const rows=C.extract(doc,head)
  if(!rows.length)throw Error('This branch has no usable text. Check the speakers and messages.')
  return {rows,head,refs:true,modified:false,...C.compose(rows)}
}
function selectSession(next,s){
  book=next
  if(book.doc)book.branches.set(s.head,s)
  state=s;undo=null
  clearFilter();render()
  window.scrollTo(0,0)
}
function install(next,s){
  const go=()=>{
    $('importer').close()
    selectSession(next,s)
    $('notice').hidden=true
  }
  if(book&&(!book.demo||state.modified||book.changed)){
    confirmAction('This replaces the chat and edits on every branch. To resume later, cancel and save the current branch first.',go,'Replace chat')
  }else go()
}
function fromText(text,title='Pasted chat',demo=false){
  try{
    let value
    if(/^\s*\{/.test(text)){try{value=JSON.parse(text)}catch{}}
    if(value?.project_id==='A03')return install({title:'Saved brief'},C.unpack(value))
    const doc=C.parse(text)
    const next={doc,title,demo,branches:new Map()}
    if(!doc.head)return chooseBranch(next)
    const s=fresh(doc,doc.head)
    install(next,s)
  }catch(err){noticeInput(errorText(err.message))}
}
function chooseBranch(next=book){
  const current=next===book
  const doc=next.doc
  const nodes=doc.nodes.filter(n=>n.raw||doc.leaves.includes(n.id))
  const leaves=new Set(doc.leaves)
  const labels=nodes.map(n=>[n.id,ref(n.id)+' · '+(leaves.has(n.id)?'End · ':'')+C.roles[n.role]+' · '+clip(n.raw||'Empty message',34)])
  const initial=current?state.head:doc.head
  panel('Choose an endpoint',
    '<p>'+(initial?'Include messages up to this point on one branch. Switch back to restore your edits while this page stays open.':'This chat branches and has no set endpoint. Choose the last message to include.')+'</p>'+
    '<label><span>Last message</span><select id="choose">'+(!initial?'<option value="">Select a branch</option>':'')+options(labels,initial)+'</select></label>'+
    '<p class="small" id="route"></p><p class="sourceText" id="lastLine"></p>',
    {use(){
      const head=$('choose').value
      if(!head)throw Error('Select an endpoint first.')
      const s=next.branches.get(head)||fresh(doc,head)
      sheet.close()
      if(current)selectSession(next,s)
      else install(next,s)
    }},action('Use this branch','use','primary'))
  const preview=()=>{
    $('panelError').hidden=true
    try{
      const head=$('choose').value
      if(!head){$('lastLine').hidden=true;$('route').textContent='';return}
      const path=C.path(doc,head)
      $('route').textContent=countOf(path.length,'message')+' · '+(path.length>8?'… → ':'')+path.slice(-8).map(x=>ref(x.id)).join(' → ')
      $('lastLine').hidden=false
      $('lastLine').textContent=path.at(-1).raw
    }catch(err){showError('panelError',Error(errorText(err.message)))}
  }
  $('choose').onchange=preview;preview()
}
function example(key){
  if(key==='branch')fromText(alternate,'Example · Branching chat',true)
  else fromText(handbook,'Example · Exhibition guide',true)
}
document.addEventListener('click',ev=>{
  const key=ev.target.closest('[data-example]')?.dataset.example
  if(key)example(key)
})
$('examples').onclick=()=>panel('Choose an example','<p>Both chats are fictional and in Chinese. Follow 20 messages about an exhibition guide or compare two branches of a shorter chat.</p>',{
  first(){sheet.close();example('handbook')},second(){sheet.close();example('branch')}
},action('Exhibition guide','first')+action('Branching chat','second','primary'))
$('branch').onclick=()=>chooseBranch()
$('paste').onclick=()=>{$('importer').showModal();$('input').focus()}
$('parse').onclick=()=>fromText($('input').value)
async function openFiles(files){
  const job=++timer
  try{
    if(files.length!==1)throw Error('Open one file at a time to keep tasks separate.')
    const f=files[0]
    const text=await readText(f,16*1024*1024)
    if(job!==timer)return
    if(/\.json$/i.test(f.name)&&!/^\s*[\[{]/.test(text))throw Error('JSON must start with { or [. Check the file format.')
    fromText(text,'Imported chat')
  }catch(err){if(job===timer)noticeInput(errorText(err.message))}
}
fileInput('sourceFile',openFiles)
window.addEventListener('dragover',ev=>{if(ev.dataTransfer.types.includes('Files')&&!sheet.open)$('dropHint').hidden=false})
window.addEventListener('dragleave',ev=>{if(!ev.relatedTarget)$('dropHint').hidden=true})
window.addEventListener('drop',ev=>{
  $('dropHint').hidden=true
  if(!sheet.open&&ev.dataTransfer.files.length)openFiles([...ev.dataTransfer.files])
})
function rebuild(){
  const text=C.compose(state.rows,state.refs)
  Object.assign(state,text,{modified:false})
}
function change(fn){
  const original={...state}
  const proceed=()=>{
    undo=original
    fn()
    book.changed=true
    rebuild();render()
  }
  if(state.modified)confirmAction('Rebuilding replaces your edits to the brief and appendix. Use “Undo last change” to restore them.',proceed,'Rebuild brief')
  else proceed()
}
$('undo').onclick=()=>{
  if(!undo)return
  const proceed=()=>{Object.assign(state,undo);undo=null;render();toast('Change undone')}
  if(state.modified)confirmAction('Restore the previous brief and appendix, including your earlier edits?',proceed,'Restore')
  else proceed()
}
$('refs').onchange=()=>{
  const refs=$('refs').checked
  $('refs').checked=state.refs
  change(()=>{state.refs=refs})
}
$('reset').onclick=()=>change(()=>{})
function checkDraft(){
  const n=C.chars(state.main),extra=!!state.extra.trim()
  let hint=''
  if(!state.main.trim())hint='Write the next step or reset the draft.'
  else if(n>600)hint=countOf(n-600,'character')+' over the limit. Move details to the appendix or save your progress.'
  else if(extra&&!state.main.includes('附页'))hint='Add “附页” to the brief so the reader knows to check the appendix in handoff.md.'
  else if(!extra&&state.main.includes('执行前先看 handoff.md 附页'))hint='The appendix is empty. Add content or remove the reminder from the brief.'
  $('counter').textContent=n+' / 600 characters'
  $('counter').className=n>600?'negative':'small'
  $('draftHint').hidden=!hint
  $('draftHint').textContent=hint
  $('copy').disabled=$('md').disabled=!!hint
  $('reset').disabled=!state.modified
  $('appendTitle').textContent=extra?'Appendix · '+countOf(C.chars(state.extra),'character'):'Add an appendix'
  $('copy').textContent=extra?'Copy main text':'Copy brief'
  return !hint
}
function edit(){
  state.main=$('draft').value;state.extra=$('extra').value
  state.modified=true;book.changed=true
  checkDraft();headline()
}
$('draft').oninput=$('extra').oninput=edit
$('copy').onclick=async()=>{
  if(checkDraft()){
    const extra=state.extra.trim()
    await copyText(state.main)
    if(extra)toast('Copying leaves out the appendix. Save Markdown to include it.')
  }
}
$('md').onclick=()=>{if(checkDraft())download('handoff.md',C.markdown(state.main,state.extra,state.refs),'text/markdown;charset=utf-8')}
$('json').onclick=()=>{
  panel('Save this branch','<p>Reopen decisions.json to edit this branch’s brief, appendix and decisions. It omits the original chat and other branches.</p>'+
    '<label class="check"><input type="checkbox" id="historyText">Include wording from withdrawn, replaced and unused decisions</label>'+
    '<p class="small">The export skips automatically hidden wording. Check the file before sharing, especially your own edits.</p>',{
    save(){
      const rows=$('historyText').checked?state.rows:C.stripped(state.rows)
      const data=C.pack(rows,state)
      if(new Blob([JSON.stringify(data,null,2)+'\n']).size>16*1024*1024)throw Error('This file exceeds 16 MiB. Shorten the appendix or omit past wording.')
      saveJSON('decisions.json',data)
      sheet.close()
    }
  },action('Download decisions.json','save','primary'))
}
function headline(){
  const r=state.rows.findLast(x=>x.state==='active')
  const primary=state.modified?state.main.trim().split('\n')[0].replace(/^下一步\s+/,''):r?.text
  $('next').textContent=clip(primary||'Confirm the next step',64)
  const changes=r?affected(r).filter(x=>x.role==='user'):[]
  const last=changes.at(-1)
  $('context').textContent=currentSummary(r,last)
  $('compare').hidden=!last
  if(last){
    $('compare').textContent='Compare '+ref(last.id)+' and '+ref(r.id)+' →'
    $('compare').onclick=()=>inspect(r.id)
  }
  const pending=state.rows.filter(x=>x.state==='pending'||x.state==='verify')
  $('dispute').hidden=!pending.length
  $('dispute').replaceChildren()
  if(pending.length){
    const btn=document.createElement('button')
    const first=pending[0]
    btn.textContent='Review '+ref(first.id)
    btn.onclick=()=>inspect(first.id)
    $('dispute').append(document.createTextNode(countOf(pending.length,'item')+' to review. '+explain(first)),btn)
  }
}
function clearFilter(){
  filter='latest';page=0
  $('filterbar').hidden=true;$('query').value=''
}
function render(){
  $('blank').hidden=!!state
  $('workspace').hidden=!state
  $('undo').disabled=!undo
  $('clear').disabled=!book
  if(!state)return
  $('name').textContent=book.title
  $('count').textContent=book.doc?countOf(C.path(book.doc,state.head).length,'message'):countOf(state.rows.length,'decision')
  $('branch').hidden=!book.doc
  if(book.doc)$('branch').textContent=(book.doc.leaves.length>1?'Switch branch':'Set endpoint')+' · '+ref(state.head)+' ⌄'
  $('draft').value=state.main
  $('extra').value=state.extra
  $('refs').checked=state.refs
  $('appendix').open=!!state.extra.trim()
  $('historyTitle').textContent=book.doc?'Messages':'Decisions'
  $('find').textContent=book.doc?'Search chat':'Search decisions'
  headline();renderRows();checkDraft()
}
function renderRows(){
  const groups=new Map()
  const query=$('query').value.trim().toLowerCase()
  const buckets={latest:[],past:[],all:[]}
  for(const row of state.rows){
    if(!groups.has(row.turn))groups.set(row.turn,[])
    groups.get(row.turn).push(row)
  }
  for(const rows of [...groups.values()].reverse()){
    buckets.all.push(rows)
    buckets[rows.every(r=>C.inactive.includes(r.state))?'past':'latest'].push(rows)
  }
  for(const [id,label] of Object.entries({latest:'Current',past:'Past',all:'All'})){
    $(id).textContent=label+' '+buckets[id].length
    $(id).setAttribute('aria-pressed',String(id===filter))
  }
  const show=query?buckets.all.filter(rows=>{
    const old=source(rows[0].turn)
    return ref(rows[0].turn)===query||old?.raw.toLowerCase().includes(query)||rows.some(r=>r.text.toLowerCase().includes(query))
  }):buckets[filter]
  $('matches').textContent=query?countOf(show.length,'match','matches')+' across all messages':'Search includes past messages.'
  page=Math.max(0,Math.min(page,Math.ceil(show.length/pageSize)-1))
  const html=show.slice(page*pageSize,(page+1)*pageSize).map(rows=>{
    const r=rows[0],n=source(r.turn),text=n?.raw??rows.map(displayText).join(' · ')
    const tag='<span class="small">'+ref(r.id)+' · '+e(C.roles[r.role])+
      (r.line?' · Line '+r.line:'')+'<span class="arrow">Review ›</span></span>'
    const labels=rows.slice(0,6).map(x=>{
      const kind=C.inactive.includes(x.state)?'dim':['pending','verify','paused'].includes(x.state)?'warn':'active'
      return action(C.states[x.state]+(x.by?' → '+ref(x.by):'')+(x.origin?' · Edited':''),x.id,kind)
    }).join('')
    return '<div class="saying"><button class="quote" data-action="'+r.id+'">'+tag+'<span class="raw">'+typeset(clip(text,135))+
      '</span></button><div class="family">'+labels+(rows.length>6?action((rows.length-6)+' more',r.id,'dim'):'')+'</div></div>'
  }).join('')
  $('rows').innerHTML=html||'<p class="pad muted">'+(query?'No matches. Try another term or clear the search.':filter==='latest'?'No current requests. Choose All to review each message.':'No messages here yet.')+'</p>'
  $('pager').hidden=show.length<=pageSize
  $('page').textContent=(page+1)+' / '+Math.ceil(show.length/pageSize)
  $('back').disabled=!page
  $('more').disabled=(page+1)*pageSize>=show.length
}
$('rows').onclick=ev=>{
  const id=ev.target.closest('button')?.dataset.action
  if(id)inspect(id)
}
for(const id of ['latest','all','past'])$(id).onclick=()=>{
  filter=id;page=0;$('query').value='';renderRows()
}
$('find').onclick=()=>{
  const bar=$('filterbar')
  bar.hidden=!bar.hidden
  if(!bar.hidden)$('query').focus()
  else{$('query').value='';page=0;renderRows()}
}
$('query').oninput=()=>{filter='all';page=0;renderRows()}
for(const id of ['back','more'])$(id).onclick=()=>{
  page+=id==='back'?-1:1;renderRows()
  $('historyTitle').scrollIntoView({block:'start'})
  $('rows').querySelector('button')?.focus({preventScroll:true})
}
function inspect(id){
  const r=byID(id),n=source(r.turn)
  const ops=state.rows.filter(x=>x.turn===r.turn)
  const relations=new Set([...affected(r),byID(r.by),byID(r.related)].filter(Boolean))
  const handlers={edit:()=>adjust(id),role:()=>roles(r)}
  const line=(x,selected)=>{
    // The selected row shows its whole source. Don't repeat it for linked clauses.
    const raw=selected||x.turn!==r.turn?source(x.turn)?.raw:displayText(x)
    const label=x.by?'Replaced by '+ref(x.by):C.states[x.state]+(x.related?' · Linked to '+ref(x.related):'')
    return '<div class="chain '+(selected?'selected':'')+'"><strong>'+ref(x.id)+' · '+e(C.roles[x.role])+' · ' +e(label)+'</strong>'+
     '<p tabindex="0">'+typeset(raw??displayText(x))+'</p>'+
     (selected?'<span class="small">'+e(decisionNote(x))+'</span>':action('Review '+ref(x.id),x.id,'flat'))+'</div>'
  }
  for(const x of relations)handlers[x.id]=()=>inspect(x.id)
  const ordered=state.rows.filter(x=>x===r||relations.has(x))
  const html=(ops.length>1?'<label><span>Decisions in this message</span><select id="part">'+options(ops.map(x=>[x.id,C.states[x.state]+' · '+clip(displayText(x),42)]),id)+'</select></label>':'')+
    (n?'':'<p class="small">Only the decision record remains. The original chat is unavailable.</p>')+
    (n&&n.line===null?'<p class="small">Original node '+e(n.source)+'</p>':'')+
    ordered.map(x=>line(x,x.id===id)).join('')+
    (n&&r.text!==n.raw&&!n.raw.includes(r.text)?'<p class="notice">Current wording is “'+e(clip(displayText(r),120))+'”</p>':'')
  panel(relations.size?'Compare changes':'Review '+ref(id),html,handlers,
    (n?action('Change speaker','role'):'')+action('Edit decision','edit','primary'))
  if($('part'))$('part').onchange=()=>inspect($('part').value)
}
function roles(r){
  const n=source(r.turn)
  panel('Who said this?','<p tabindex="0" class="sourceText">'+e(n.raw)+'</p>'+
    '<label><span>Speaker</span><select id="role">'+options(Object.entries(C.roles),r.role)+'</select></label>'+
    '<p>This updates only the current branch. Review each message after the change. Your manual decisions carry over.</p>',
    {apply(){
      const role=$('role').value
      const roleMap={...state.roleMap,[n.id]:role}
      const doc={...book.doc,nodes:book.doc.nodes.map(x=>roleMap[x.id]?{...x,role:roleMap[x.id]}:x)}
      let rows=C.extract(doc,state.head)
      rows=C.apply(rows,state.rows.filter(x=>x.origin))
      sheet.close()
      change(()=>{state.rows=rows;state.roleMap=roleMap})
    }},action('Update speaker','apply','primary'))
}
function adjust(id){
  const r=byID(id),model=LocalIntent.suggest(r)
  const newer=state.rows.slice(state.rows.indexOf(r)+1)
  let advice=''
  if(model)advice='<details><summary>View a local suggestion</summary><p>A local classifier trained on 60 fictional Chinese phrases suggests “'+C.states[model]+'”. It sees this phrase alone. Check the later messages yourself.</p>'+action('Use “'+C.states[model]+'”','suggest','flat')+'</details>'
  panel('Edit '+ref(id),
    '<label><span>Current status</span><select id="decision">'+options(Object.entries(C.states),r.state)+'</select></label>'+
    '<label id="replaced"><span>Which decision replaced it?</span><select id="by"><option value="">Choose a later decision</option>'+
    options(newer.map(x=>[x.id,ref(x.id)+' · '+clip(displayText(x),32)]),r.by)+'</select></label>'+
    '<div class="grid2"><label><span>Scope</span><input id="scope" maxlength="240" autocomplete="off" value="'+e(r.scope)+'"></label>'+
    '<label><span>Target</span><input id="target" maxlength="240" autocomplete="off" value="'+e(r.target)+'"></label></div>'+
    '<label><span>Decision</span><textarea id="word" rows="3" autocomplete="off" spellcheck="false">'+e(r.text)+'</textarea></label>'+
    '<label><span>Reason for change</span><input id="why" maxlength="240" autocomplete="off" placeholder="Optional, e.g. cover only"></label>'+advice+
    '<p class="small">To restore an earlier request, mark it as Active separately.</p>',
    {suggest(){$('decision').value=model;update()},save(){
      const patch={id,state:$('decision').value,text:$('word').value,scope:$('scope').value,target:$('target').value,by:$('by').value}
      if($('why').value.trim())patch.reason=$('why').value
      const rows=C.apply(state.rows,[patch])
      sheet.close()
      change(()=>{state.rows=rows})
    }},action('Save decision','save','primary'))
  function update(){$('replaced').hidden=$('decision').value!=='superseded'}
  $('decision').onchange=update;update()
}
function wipe(){
  timer++
  clearFilter()
  book=state=undo=null
  for(const key of ['sourceFile','input','draft','extra'])$(key).value=''
  for(const key of ['compare','next','context','name','count','dispute','rows','matches','draftHint','inputError','branch','counter','page','appendTitle'])$(key).replaceChildren()
  $('compare').onclick=null
  $('importer').close();sheet.close()
  render();window.scrollTo(0,0)
  $('paste').focus()
}
$('clear').onclick=()=>confirmAction('This removes the chat, branches and edits from this page. Your downloads and clipboard stay as they are.',wipe,'Clear page','Clear this handoff?')
$('privacy').onclick=()=>panel('Where does my work go?',
  '<p>Everything runs on this page. It never uploads or autosaves your work or reads other chats. Closing or refreshing loses your edits.</p>'+
  '<p>Copied text goes to your system clipboard. Downloads stay on your device. Check your browser extensions, keyboard and sync settings separately.</p>'+
  '<p>Removing the chat clears other branches and undo history. The decisions, brief and appendix may still contain original wording.</p>',
  {remove(){
    confirmAction('You will lose the original messages and other branches. You can still edit the decisions and brief.',()=>{
      const kept=C.unpack(C.pack(C.stripped(state.rows),state))
      wipe();selectSession({title:'Decisions only'},kept)
      toast('Chat and other branches removed from this page.')
    },'Remove chat','Keep only the current decisions?')
  }},book?.doc?action('Remove chat from page','remove','alert'):'')
window.addEventListener('pagehide',wipe)
example('handbook')
