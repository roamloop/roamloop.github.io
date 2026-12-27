'use strict'
const C=Relay, sheet=$('sheet')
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
  sheet.innerHTML='<div class="stack"><div class="line"><h2 id="sheetTitle">'+e(title)+'</h2><button data-close class="flat">关闭</button></div>'+body+
    '<div class="notice error" hidden role="alert" id="panelError"></div>'+(buttons?'<div class="actions">'+buttons+'</div>':'')+'</div>'
  sheet.onclick=ev=>{
    const btn=ev.target.closest('[data-action]')
    if(!btn)return
    try{actions[btn.dataset.action]?.()}catch(err){showError('panelError',err)}
  }
  if(!sheet.open)sheet.showModal()
  sheet.scrollTop=0
  sheet.querySelector('button').focus()
}
sheet.addEventListener('close',()=>{if(!sheet.open){sheet.replaceChildren();sheet.onclick=null}})
$('importer').addEventListener('close',()=>{
  $('input').value='';$('inputError').hidden=true
})
function confirmAction(text,done,label='继续',title='确认更改'){
  panel(title,'<p>'+e(text)+'</p>',{proceed(){sheet.close();done()}},
    '<button data-close>取消</button>'+action(label,'proceed','primary'))
}
function noticeInput(message){
  if($('importer').open)showError('inputError',Error(message))
  else panel('无法导入','<p>'+e(message)+'</p><p>现有内容已保留，请检查文件后重试。</p>',{again(){sheet.close();$('sourceFile').click()}},action('重选文件','again','primary'))
}
function fresh(doc,head){
  const rows=C.extract(doc,head)
  if(!rows.length)throw Error('这条分支没有可整理的文字，请检查角色和内容。')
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
    confirmAction('继续会替换当前对话和各分支的修改。若还要接着做，请先保存当前分支的进度。',go,'替换对话')
  }else go()
}
function fromText(text,title='粘贴的对话',demo=false){
  try{
    let value
    if(/^\s*\{/.test(text)){try{value=JSON.parse(text)}catch{}}
    if(value?.project_id==='A03')return install({title:'已保存的交接稿'},C.unpack(value))
    const doc=C.parse(text)
    const next={doc,title,demo,branches:new Map()}
    if(!doc.head)return chooseBranch(next)
    const s=fresh(doc,doc.head)
    install(next,s)
  }catch(err){noticeInput(err.message)}
}
function chooseBranch(next=book){
  const current=next===book
  const doc=next.doc
  const nodes=doc.nodes.filter(n=>n.raw||doc.leaves.includes(n.id))
  const leaves=new Set(doc.leaves)
  const labels=nodes.map(n=>[n.id,ref(n.id)+' · '+(leaves.has(n.id)?'分支末尾 · ':'')+C.roles[n.role]+' · '+clip(n.raw||'空节点',34)])
  const initial=current?state.head:doc.head
  panel('这次交到哪一句？',
    '<p>'+(initial?'选择截止位置，只保留这句话和它之前的同一条路径。切回来时会恢复本页里的改动。':'这份对话有多个分支，文件没有指定终点。请先选一条路径。')+'</p>'+
    '<label><span>结束位置</span><select id="choose">'+(!initial?'<option value="">请选择一条分支</option>':'')+options(labels,initial)+'</select></label>'+
    '<p class="small" id="route"></p><p class="sourceText" id="lastLine"></p>',
    {use(){
      const head=$('choose').value
      if(!head)throw Error('请先选好结束位置。')
      const s=next.branches.get(head)||fresh(doc,head)
      sheet.close()
      if(current)selectSession(next,s)
      else install(next,s)
    }},action('采用这条路径','use','primary'))
  const preview=()=>{
    $('panelError').hidden=true
    try{
      const head=$('choose').value
      if(!head){$('lastLine').hidden=true;$('route').textContent='';return}
      const path=C.path(doc,head)
      $('route').textContent=path.length+' 条消息 · '+(path.length>8?'… → ':'')+path.slice(-8).map(x=>ref(x.id)).join(' → ')
      $('lastLine').hidden=false
      $('lastLine').textContent=path.at(-1).raw
    }catch(err){showError('panelError',err)}
  }
  $('choose').onchange=preview;preview()
}
function example(key){
  if(key==='branch')fromText(alternate,'示例 · 分支改稿',true)
  else fromText(handbook,'示例 · 展览手册',true)
}
document.addEventListener('click',ev=>{
  const key=ev.target.closest('[data-example]')?.dataset.example
  if(key)example(key)
})
$('examples').onclick=()=>panel('换个示例','<p>这些对话都是虚构的。第一份有 20 条消息，第二份可以切换改稿分支。</p>',{
  first(){sheet.close();example('handbook')},second(){sheet.close();example('branch')}
},action('展览手册','first')+action('分支改稿','second','primary'))
$('branch').onclick=()=>chooseBranch()
$('paste').onclick=()=>{$('importer').showModal();$('input').focus()}
$('parse').onclick=()=>fromText($('input').value)
async function openFiles(files){
  const job=++timer
  try{
    if(files.length!==1)throw Error('每次仅打开一个文件，避免合并不同任务。')
    const f=files[0]
    const text=await readText(f,16*1024*1024)
    if(job!==timer)return
    if(/\.json$/i.test(f.name)&&!/^\s*[\[{]/.test(text))throw Error('JSON 文件应以 { 或 [ 开头。请检查文件格式。')
    fromText(text,'导入的对话')
  }catch(err){if(job===timer)noticeInput(err.message)}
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
  if(state.modified)confirmAction('这会按新的标注重写交接稿和附页。手写内容可用“撤销上次调整”找回。',proceed,'重新整理')
  else proceed()
}
$('undo').onclick=()=>{
  if(!undo)return
  const proceed=()=>{Object.assign(state,undo);undo=null;render();toast('已撤销上次调整')}
  if(state.modified)confirmAction('撤销会恢复上次调整前的正文和附页，包括手写内容。',proceed,'恢复')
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
  if(!state.main.trim())hint='正文是空的。先写好下一步，或还原交接稿。'
  else if(n>600)hint='正文超出 '+(n-600)+' 字。请把细节移到附页，或先保存进度。'
  else if(extra&&!state.main.includes('附页'))hint='请在正文里提醒接手人查看附页，例如“先读 handoff.md 附页”。'
  else if(!extra&&state.main.includes('执行前先看 handoff.md 附页'))hint='附页是空的。请补上内容或删去正文里的附页提示。'
  $('counter').textContent=n+' / 600 字'
  $('counter').className=n>600?'negative':'small'
  $('draftHint').hidden=!hint
  $('draftHint').textContent=hint
  $('copy').disabled=$('md').disabled=!!hint
  $('reset').disabled=!state.modified
  $('appendTitle').textContent=extra?'附页 · '+C.chars(state.extra)+' 字':'补充附页'
  $('copy').textContent=extra?'复制正文':'复制交接稿'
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
    if(extra)toast('附页不会随正文复制，请另存 Markdown 文件。')
  }
}
$('md').onclick=()=>{if(checkDraft())download('handoff.md',C.markdown(state.main,state.extra,state.refs),'text/markdown;charset=utf-8')}
$('json').onclick=()=>{
  panel('保存当前分支','<p>保存本分支的交接稿、附页和决定。下次打开文件可继续编辑。</p>'+
    '<label class="check"><input type="checkbox" id="historyText">附上已撤回、已替代和未采用的文字</label>'+
    '<p class="small">已隐藏的私密文字不会自动写入。分享前请检查文件，尤其是手写内容。</p>',{
    save(){
      const rows=$('historyText').checked?state.rows:C.stripped(state.rows)
      const data=C.pack(rows,state)
      if(new Blob([JSON.stringify(data,null,2)+'\n']).size>16*1024*1024)throw Error('进度超过 16 MB，请先缩短附页或减少历史文字。')
      saveJSON('decisions.json',data)
      sheet.close()
    }
  },action('下载 decisions.json','save','primary'))
}
function headline(){
  const r=state.rows.findLast(x=>x.state==='active')
  const primary=state.modified?state.main.trim().split('\n')[0].replace(/^下一步\s+/,''):r?.text
  $('next').textContent=clip(primary||'先确认下一步',64)
  const changes=r?affected(r).filter(x=>x.role==='user'):[]
  const last=changes.at(-1)
  $('context').textContent=state.modified?'交接稿有手写修改，交接前请对照原话。':last?
    (last.target==='字号'&&r.target==='字号'?'字号':'当前要求')+'以 '+ref(r.id)+' 为准，'+ref(last.id)+' 已失效。':
    C.check(state.rows)
  $('compare').hidden=!last
  if(last){
    $('compare').textContent='对照 '+ref(last.id)+' 和 '+ref(r.id)+'  →'
    $('compare').onclick=()=>inspect(r.id)
  }
  const pending=state.rows.filter(x=>x.state==='pending'||x.state==='verify')
  $('dispute').hidden=!pending.length
  $('dispute').replaceChildren()
  if(pending.length){
    const btn=document.createElement('button')
    const first=pending[0]
    btn.textContent='核对 '+ref(first.id)
    btn.onclick=()=>inspect(first.id)
    $('dispute').append(document.createTextNode('有 '+pending.length+' 项待核对。'+clip(first.reason,25).replace(/[。…]$/,'')+'。'),btn)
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
  $('count').textContent=book.doc?C.path(book.doc,state.head).length+' 条消息':state.rows.length+' 项决定'
  $('branch').hidden=!book.doc
  if(book.doc)$('branch').textContent=(book.doc.leaves.length>1?'切换分支':'更改终点')+' · '+ref(state.head)+' ⌄'
  $('draft').value=state.main
  $('extra').value=state.extra
  $('refs').checked=state.refs
  $('appendix').open=!!state.extra.trim()
  $('historyTitle').textContent=book.doc?'原话时间线':'决定记录'
  $('find').textContent=book.doc?'查找原话':'查找决定'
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
  for(const [id,label] of Object.entries({latest:'当前',past:'已收起',all:'全部'})){
    $(id).textContent=label+' '+buckets[id].length
    $(id).setAttribute('aria-pressed',String(id===filter))
  }
  const show=query?buckets.all.filter(rows=>{
    const old=source(rows[0].turn)
    return ref(rows[0].turn)===query||old?.raw.toLowerCase().includes(query)||rows.some(r=>r.text.toLowerCase().includes(query))
  }):buckets[filter]
  $('matches').textContent=query?'在全部消息中找到 '+show.length+' 条':'查找范围包括已收起的消息。'
  page=Math.max(0,Math.min(page,Math.ceil(show.length/pageSize)-1))
  const html=show.slice(page*pageSize,(page+1)*pageSize).map(rows=>{
    const r=rows[0],n=source(r.turn),text=n?.raw??rows.map(x=>x.text).join('。')
    const tag='<span class="small">'+ref(r.id)+' · '+e(C.roles[r.role])+
      (r.line?' · 第 '+r.line+' 行':'')+'<span class="arrow">核对 ›</span></span>'
    const labels=rows.slice(0,6).map(x=>{
      const kind=C.inactive.includes(x.state)?'dim':['pending','verify','paused'].includes(x.state)?'warn':'active'
      return action(C.states[x.state]+(x.by?' → '+ref(x.by):'')+(x.origin?' · 已改':''),x.id,kind)
    }).join('')
    return '<div class="saying"><button class="quote" data-action="'+r.id+'">'+tag+'<span class="raw">'+typeset(clip(text,135))+
      '</span></button><div class="family">'+labels+(rows.length>6?action('另 '+(rows.length-6)+' 项',r.id,'dim'):'')+'</div></div>'
  }).join('')
  $('rows').innerHTML=html||'<p class="pad muted">'+(query?'没有匹配的原话。换个词或清空搜索。':filter==='latest'?'当前没有要执行的要求。可以打开“全部”逐句核对。':'这里暂时没有消息。')+'</p>'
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
    const raw=selected||x.turn!==r.turn?source(x.turn)?.raw:x.text
    const label=x.by?'被 '+ref(x.by)+' 替代':C.states[x.state]+(x.related?' · 关联 '+ref(x.related):'')
    return '<div class="chain '+(selected?'selected':'')+'"><strong>'+ref(x.id)+' · '+e(C.roles[x.role])+' · ' +e(label)+'</strong>'+
     '<p tabindex="0">'+typeset(raw??x.text)+'</p>'+
     (selected?'<span class="small">'+e(x.reason)+' · '+e(x.scope)+' · '+e(x.target)+'</span>':action('核对 '+ref(x.id),x.id,'flat'))+'</div>'
  }
  for(const x of relations)handlers[x.id]=()=>inspect(x.id)
  const ordered=state.rows.filter(x=>x===r||relations.has(x))
  const html=(ops.length>1?'<label><span>这条消息里的决定</span><select id="part">'+options(ops.map(x=>[x.id,C.states[x.state]+' · '+clip(x.text,42)]),id)+'</select></label>':'')+
    (n?'':'<p class="small">这里只剩决定记录，未保留完整原话。</p>')+
    (n&&n.line===null?'<p class="small">原文件节点 '+e(n.source)+'</p>':'')+
    ordered.map(x=>line(x,x.id===id)).join('')+
    (n&&r.text!==n.raw&&!n.raw.includes(r.text)?'<p class="notice">当前写法为“'+e(clip(r.text,120))+'”</p>':'')
  panel(relations.size?'对照前后改动':'核对 '+ref(id),html,handlers,
    (n?action('更改发言人','role'):'')+action('纠正这项决定','edit','primary'))
  if($('part'))$('part').onchange=()=>inspect($('part').value)
}
function roles(r){
  const n=source(r.turn)
  panel('谁说了这句话？','<p tabindex="0" class="sourceText">'+e(n.raw)+'</p>'+
    '<label><span>发言人</span><select id="role">'+options(Object.entries(C.roles),r.role)+'</select></label>'+
    '<p>只重算当前分支。已有人工标注会保留，建议逐句核对。</p>',
    {apply(){
      const role=$('role').value
      const roleMap={...state.roleMap,[n.id]:role}
      const doc={...book.doc,nodes:book.doc.nodes.map(x=>roleMap[x.id]?{...x,role:roleMap[x.id]}:x)}
      let rows=C.extract(doc,state.head)
      rows=C.apply(rows,state.rows.filter(x=>x.origin))
      sheet.close()
      change(()=>{state.rows=rows;state.roleMap=roleMap})
    }},action('重新识别','apply','primary'))
}
function adjust(id){
  const r=byID(id),model=LocalIntent.suggest(r)
  const newer=state.rows.slice(state.rows.indexOf(r)+1)
  let advice=''
  if(model)advice='<details><summary>看看本地小模型的判断</summary><p>根据 60 条虚构短句训练的分类器建议标为“'+C.states[model]+'”。它只看这句话，不知道后文，请自行核对。</p>'+action('选用“'+C.states[model]+'”','suggest','flat')+'</details>'
  panel('纠正 '+ref(id),
    '<label><span>这项要求现在怎样处理？</span><select id="decision">'+options(Object.entries(C.states),r.state)+'</select></label>'+
    '<label id="replaced"><span>被哪一项替代？</span><select id="by"><option value="">请选择后来的决定</option>'+
    options(newer.map(x=>[x.id,ref(x.id)+' · '+clip(x.text,32)]),r.by)+'</select></label>'+
    '<div class="grid2"><label><span>适用范围</span><input id="scope" maxlength="240" autocomplete="off" value="'+e(r.scope)+'"></label>'+
    '<label><span>修改对象</span><input id="target" maxlength="240" autocomplete="off" value="'+e(r.target)+'"></label></div>'+
    '<label><span>决定内容</span><textarea id="word" rows="3" autocomplete="off" spellcheck="false">'+e(r.text)+'</textarea></label>'+
    '<label><span>更改原因</span><input id="why" maxlength="240" autocomplete="off" placeholder="可留空，例如只适用于封面"></label>'+advice+
    '<p class="small">只改这一项。要恢复旧要求，请单独标为“执行”。</p>',
    {suggest(){$('decision').value=model;update()},save(){
      const patch={id,state:$('decision').value,text:$('word').value,scope:$('scope').value,target:$('target').value,by:$('by').value}
      if($('why').value.trim())patch.reason=$('why').value
      const rows=C.apply(state.rows,[patch])
      sheet.close()
      change(()=>{state.rows=rows})
    }},action('应用纠正','save','primary'))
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
$('clear').onclick=()=>confirmAction('对话、各分支和手写改动都会从本页移除。已下载的文件和剪贴板不受影响。',wipe,'清空本页','清空这次交接？')
$('privacy').onclick=()=>panel('内容留在哪里？',
  '<p>处理只在本页进行。不会上传、自动保存，也不读取其他聊天。关闭或刷新会丢失本页改动。</p>'+
  '<p>复制的内容会进入系统剪贴板。文件会留在下载目录。浏览器扩展、输入法和系统同步由你控制。</p>'+
  '<p>移除原话后只留下当前决定、正文和附页，里面可能仍有原句。其他分支和撤销记录会一并清除。</p>',
  {remove(){
    confirmAction('移除后无法再切换分支或查看原话。已有决定和交接稿仍可编辑。',()=>{
      const kept=C.unpack(C.pack(C.stripped(state.rows),state))
      wipe();selectSession({title:'仅保留当前决定'},kept)
      toast('已从本页移除对话和其他分支。')
    },'移除原话','只留下当前决定？')
  }},book?.doc?action('从本页移除原话','remove','alert'):'')
window.addEventListener('pagehide',wipe)
example('handbook')
