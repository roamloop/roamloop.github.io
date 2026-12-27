(function(M,P){
  'use strict'
  const $=id=>document.getElementById(id)
  let en=new URLSearchParams(location.search).get('lang')==='en'
  const t=(zh,english)=>en?english:zh
  const h=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
  const showDate=s=>s.slice(0,16).replace('T',' ')
  const stamp=()=>new Date().toISOString().slice(0,16)+':00.000Z'
  const shift=(s,d)=>new Date(Date.parse(s)+d*86400000).toISOString()
  const print=s=>s.slice(5,10)
  const status=k=>({
    active:t('采用','In use'),draft:t('待核对','Review'),expired:t('已到期','Expired'),
    revoked:t('已撤回','Withdrawn'),unknown:t('当时未知','Unknown then'),spent:t('仅限上次','Prior task'),
    shadow:t('本次让位','Overridden'),replaced:t('已替代','Replaced'),early:t('尚未生效','Future'),
    conflict:t('有冲突','Conflict'),elsewhere:t('其他项目','Elsewhere')
  })[k]
  const source=k=>({
    explicit:t('明确要求','Direct'),inferred:t('行为推断','Inferred'),suggestion:t('助手建议','Suggestion'),
    handoff:t('交接稿','Handoff'),portable:t('迁移包','Import')
  })[k]
  const issue=e=>({
    empty:t('请先粘贴内容，或选择文件。','Paste text or choose a file first.'),
    json:t('读不到完整的 JSON。请检查括号，或者粘贴以“# 交接稿”开头的原稿。','Invalid JSON. Check brackets or paste a document starting with “# 交接稿”.'),
    schema:t('文件结构不符。请选择版本 1 的 decisions.json、preferences.json 或原始交接稿。','Choose a version 1 decisions.json or preferences.json, or the original handoff.md.'),
    none:t('没有可核对的执行项或限制。暂缓、已撤回和已隐藏的内容不会导入。','No actionable rows. Paused, withdrawn and hidden content is skipped.'),
    once:t('一次性要求只能放在本次 Markdown。请取消勾选或切换格式。','One-off instructions require a task Markdown note. Deselect them or switch format.'),
    blocked:t('勾选项或项目名可能包含路径、凭据、联系方式或外部引用。请先改写。','A selected field or project may contain a path, secret, contact or link. Rewrite it first.'),
    size:t('文件过大。请拆成不超过 2 MiB 的文件。','Split the input into files up to 2 MiB.'),
    limit:t('最多 250 条。请拆分文件或清空当前记录。','Limit of 250 rows. Split your file or clear this ledger.'),
    date:t('日期无效，请输入完整日期和时间。','Enter a valid date and time.'),
    interval:t('截止时间必须晚于生效时间。','Expiry must follow the start time.'),
    project:t('请命名一个项目。星号保留给个人默认值。','Enter a project name. The asterisk is reserved for defaults.'),
    text:t('请填写非空单行。项目和名称限 60 字，内容限 600 字。','Use one non-empty line. Project and key allow 60 characters, value 600.'),
    key:t('要求名称里不能使用冒号，请改写。','Remove the colon from the rule name.'),
    markers:t('未找到唯一完整的托管段。请保留整对注释，并提供上次片段。','Keep one intact pair of markers and supply the previous snippet.'),
    approval:t('请在记录时间之后核对，或调整查询时间。','Move the query to the recording time or later before reviewing.'),
    stale:t('段落已变。请重新对照当前文本。','The section changed. Compare it again.'),
    file:t('文件读取失败。请换用 UTF-8 文本或直接粘贴。','Read failed. Choose UTF-8 text or paste it.'),
    duplicate:t('编号重复，请核对来源文件。','Repeated id. Check the source file.')
  })[e.message]||t('请检查内容和日期，再试一次。','Check the input and dates and try again.')
  let rows=[],q={},selected=new Set(),sample='',anchor,format='md',seq=0,dirty=false
  let bundle='',lastResult,importNote='',panelToken=0
  const short=s=>[...s].length>64?[...s].slice(0,62).join('')+'…':s
  const scope=r=>r.project==='*'?t('个人默认','Default'):r.project
  const currentTask=()=>t('任务 ','Task ')+q.task
  function demo(mode) {
    sample=mode
    const yes=t('中文','Chinese'),no=t('英文','English'),lang=t('回复语言','Language')
    const budget=t('采购上限','Purchase limit'),a=t('展台','Exhibit'),b=t('工作室','Studio')
    const paper=t('论文','Paper'),general=t('日常','General'),due=t('交稿日','Due date')
    anchor=mode?'2026-01-05T12:00:00.000Z':stamp()
    q={project:mode==='paper'?paper:mode==='conflict'?t('校对','Proofs'):mode?a:t('我的项目','My project'),at:anchor,task:'1'}
    let n=0
    const make=(key,value,project,delta,extra={})=>M.row({key,value,project,id:'d'+(++n),issued:shift(anchor,delta),ref:t('示例 #','Example #')+n,...extra})
    rows=mode==='budget'?[
      make(budget,t('500 元','CNY 500'),a,-2,{until:shift(anchor,3)}),
      make(budget,t('3,000 元','CNY 3,000'),'*',-5),
      make(t('送货方式','Delivery'),t('到店自取','Pickup'),b,-3)
    ]:mode==='paper'?[
      make(lang,yes,paper,0,{once:'1'}),make(lang,no,paper,-2),make(lang,yes,'*',-6),
      make(t('长度','Length'),t('不超过一页','One page maximum'),general,-2,{source:'inferred',confirmed:false})
    ]:mode==='conflict'?[
      make(due,t('1 月 12 日','Jan 12'),q.project,-1),make(due,t('1 月 15 日','Jan 15'),q.project,-1),
      make(due,t('1 月 8 日','Jan 8'),q.project,-5,{recorded:anchor})
    ]:[]
    selected=new Set(rows.map(r=>r.id))
    format='md';dirty=false;importNote=''
    draw()
  }
  function start(mode) {
    if(dirty&&!confirm(t('替换当前记录？没有下载的内容会丢失。','Replace all current rows? Unsaved changes will be lost.')))return
    demo(mode)
    $('add').focus()
  }
  const opt=(v,text,sel)=>'<option value="'+h(v)+'"'+(sel?' selected':'')+'>'+h(text)+'</option>'
  function draw() {
    document.documentElement.lang=en?'en':'zh-CN'
    document.title=t('记忆保鲜和迁移','Memory review & transfer')
    $('app').innerHTML=`
      <header class="bar intro">
       <div class="brand">
        <svg viewBox="0 0 48 48" fill="none" stroke="#105c50" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M11 13a18 18 0 1 1-4 19M5 6v11h11M24 13v12l8 4"/>
        </svg>
        <div><h1>${document.title}</h1><p>${t('按日期和项目选出要带走的要求。','Check what applies on a date. Take only the rules you select.')}</p></div>
       </div>
       <div class="group">
         <button id="add" class="primary">${t('新增要求','Add rule')}</button>
         <button id="load">${t('导入文件','Import file or text')}</button>
         <button class="plain" id="lang" lang="${en?'zh-CN':'en'}">${t('English','中文')}</button>
       </div>
      </header>
      <div class="shelf">
        <strong>${t('试用示例','Examples')}</strong>
        ${[['budget',t('采购预算','Budget')],['paper',t('论文语言','Language')],['conflict',t('同日冲突','Conflict')]].map(([id,label])=>'<button id="'+id+'" aria-pressed="'+(sample===id)+'">'+label+'</button>').join('')}
        <div class="grow"></div><button id="clear" class="plain">${t('清空记录','Clear all')}</button>
      </div>
      <div role="status" id="notice"></div>
      <div class="layout">
       <section class="flow">
        <div class="fields query">
         <label>${t('当前项目','Project')}<select id="project"></select></label>
         <label>${t('查询时间','As of')} · UTC<input id="when" type="datetime-local" min="0002-01-01T00:00" max="9998-12-31T23:59"></label>
        </div>
        <div class="timeline">
         <input aria-label="${t('拖动日期','Change day')}" id="slider" type="range" min="-7" max="7" value="0">
         <div class="bar"><span class="hint" id="leftEnd"></span><button id="prev">${t('前一天','Back 1 day')}</button><button id="next">${t('后一天','Next day')}</button><span class="hint" id="rightEnd"></span></div>
        </div>
        <div id="result" aria-live="polite" class="rule"></div>
        <div class="bar"><span id="task"></span><button id="advance">${t('换到下个任务','Next task')}</button></div>
       </section>
       <section class="sheet">
        <div class="bar"><h2>${t('带走哪些要求','Choose what to take')}</h2><span id="count"></span></div>
        <div id="choices"></div>
        <label>${t('导出格式','Format')}<select id="format">${[
          ['md',t('Markdown · 本次任务','Markdown · this task')],['json',t('JSON · 下次导入','JSON · import again')],
          ['agents',t('AGENTS.md 片段','AGENTS.md snippet')],['claude',t('CLAUDE.md 片段','CLAUDE.md snippet')]
        ].map(([v,k])=>opt(v,k,v===format)).join('')}</select></label>
        <pre id="preview" aria-label="${t('实际文件内容','File preview')}" tabindex="0"></pre>
        <p id="loss" class="hint"></p>
        <p id="fault" role="alert"></p>
        <button class="primary" id="download"></button>
        <details id="compare" hidden><summary>${t('已有同名文件？对照改动与撤销补丁','Compare an existing file and make undo patches')}</summary>
          <div class="merge">
            <p class="hint">${t('粘贴已脱敏的文本。只比较标记之间的段落。页面不会改写文件。','Paste redacted text. Only the marked section is compared. No file is overwritten.')}</p>
            <label>${t('当前文件','Current file')}<textarea id="current" rows="4"></textarea></label>
            <label>${t('上次导出的片段，第一次可留空','Previous snippet, blank on first use')}<textarea id="base" rows="3"></textarea></label>
            <button id="merge">${t('检查手写改动','Check manual edits')}</button>
            <div id="mergeText" role="status"></div><div id="patches" class="group"></div>
          </div>
        </details>
       </section>
      </div>
      <section class="ledger" id="ledger"><div class="bar"><h2>${t('要求与出处','Rules and sources')}</h2>
        <span class="hint">${t('同名要求优先采用本次例外、项目要求、个人默认。','For one key, task overrides project, then defaults.')}</span></div>
       <div id="list"></div>
      </section>
      <footer>${t('内容只在本页内存中处理。刷新会清空记录。请先核对下载内容和第三方信息。','Processed in this page only. Reloading clears the ledger. Review files for third-party information before use.')}</footer>`
    for(const key of ['budget','paper','conflict','clear']) $(key).onclick=()=>start(key==='clear'?'':key)
    $('lang').onclick=()=>{
      en=!en
      if(sample&&!dirty) {
        const old={q,selected,format,anchor,index:rows.findIndex(r=>r.project===q.project)}
        demo(sample)
        q={...old.q,project:rows[old.index]?.project??q.project}
        selected=old.selected;format=old.format;anchor=old.anchor
      }
      draw();$('lang').focus()
    }
    $('load').onclick=load
    $('add').onclick=()=>edit(null)
    $('advance').onclick=()=>{q.task=String(Number(q.task)+1);update()}
    $('project').onchange=e=>{q.project=e.target.value;update()}
    $('format').onchange=e=>{format=e.target.value;preview()}
    $('slider').oninput=e=>{q.at=shift(anchor,+e.target.value);update()}
    $('prev').onclick=()=>time(shift(q.at,-1))
    $('next').onclick=()=>time(shift(q.at,1))
    $('when').onchange=e=>{
      try{
        M.check(e.target.value&&e.target.validity.valid,'date')
        time(M.iso(e.target.value+'Z'))
      } catch(err){$('notice').textContent=issue(err);e.target.value=q.at.slice(0,16)}
    }
    $('download').onclick=()=>{if(bundle)download(files[format],bundle)}
    $('merge').onclick=compare
    for(const key of ['base','current']) $(key).oninput=resetMerge
    update()
  }
  function time(v) {
    if(v.length!==24 || +v.slice(0,4)<2 || +v.slice(0,4)>9998){$('notice').textContent=issue(Error('date'));return}
    q.at=v
    if(Math.abs(Date.parse(q.at)-Date.parse(anchor))>7*86400000 || q.at.slice(11)!==anchor.slice(11)) anchor=q.at
    update()
  }
  function update() {
    $('notice').textContent=importNote
    const choices=new Set([q.project,...rows.map(r=>r.project).filter(p=>p!=='*')])
    $('project').innerHTML=[...choices].map(p=>opt(p,p,p===q.project)).join('')
    $('when').value=q.at.slice(0,16)
    $('slider').value=(Date.parse(q.at)-Date.parse(anchor))/86400000
    $('slider').setAttribute('aria-valuetext',q.at.slice(0,10))
    $('leftEnd').textContent=print(shift(anchor,-7))
    $('rightEnd').textContent=print(shift(anchor,7))
    $('task').textContent=currentTask()
    lastResult=M.decide(rows,q)
    const {active,conflicts,states}=lastResult
    const r=active[0], conflict=conflicts[0]
    if(conflict) {
      $('result').innerHTML='<h2 class="warn">'+h(conflict[0].key)+t('需要确认',' needs a decision')+'</h2><p class="hero long">'+
        conflict.slice(0,3).map(c=>h(short(c.value))).join(' / ')+(conflict.length>3?' …':'')+'</p><p>'+t('同一时间有不同要求。撤回不再适用的那条，或补充更新的决定。','These values have the same priority and time. Withdraw one or add a newer decision.')+'</p>'
    } else if(r) {
      const reason=r.once?t('本次例外','One-off'):r.project==='*'?t('个人默认','Personal default'):t('项目要求','Project rule')
      let next=''
      if(r.once||r.until) {
        const ctx=r.once?{...q,task:String(+q.task+1)}:{...q,at:r.until,known:q.at}
        const after=M.decide(rows,ctx)
        const same=a=>M.name(a.key)===M.name(r.key)
        const other=after.active.find(same)
        next=(r.once?t('下个任务','Next task'):showDate(r.until)+t(' UTC 到期后',' UTC onward'))+
          ' → '+(other?other.value:after.conflicts.some(g=>same(g[0]))?t('需要确认','Review conflict'):t('没有可用值','No value'))
      } else {
        const skipped=rows.find(a=>M.name(a.key)===M.name(r.key)&&['expired','spent','elsewhere','revoked'].includes(states.get(a.id)))
        if(skipped)next=skipped.value+' · '+status(states.get(skipped.id))
      }
      $('result').innerHTML='<h2>'+h(r.key)+'</h2><p class="hero '+(r.value.length>18?'long':'')+'">'+h(short(r.value))+'</p><p>'+h(reason+' · '+r.ref)+'</p>'+
        (next?'<p class="follow">'+h(short(next))+'</p>':'')
    } else {
      const draft=rows.some(r=>states.get(r.id)==='draft')
      $('result').innerHTML='<h2>'+(draft?t('先核对导入内容','Review the draft rules'):t('当前没有适用要求','No matching rules'))+'</h2><p>'+
        (draft?t('逐条核对下方要求、项目与期限，确认后再勾选。','Check each rule, project and date below before selecting it.'):
        t('新增一条要求，或更换查询时间和项目。','Add a rule or change the date and project.'))+'</p>'
    }
    const drafts=rows.filter(a=>states.get(a.id)==='draft').length
    if(drafts||conflict){
      const b=document.createElement('button')
      b.className='jump'
      b.textContent=drafts?t('核对 '+drafts+' 条草稿','Review drafts ('+drafts+')'):t('查看冲突原文','Review conflict')
      b.onclick=()=>{
        const selector=drafts?'[data-approve]':'.status.conflict'
        const target=$('list').querySelector(selector)
        if(!drafts)target.tabIndex=-1
        target.focus({preventScroll:true})
        target.closest('article').scrollIntoView({block:'start'})
      }
      $('result').append(b)
    }
    $('choices').innerHTML=active.length?active.map(r=>'<label class="check"><input type="checkbox" value="'+r.id+'"'+(selected.has(r.id)?' checked':'')+'><span>'+h(r.key+' · '+short(r.value))+(r.once?' · '+t('仅本次','This task'):'')+'</span></label>').join(''):
      '<p>'+t('没有可以导出的要求。','No eligible rules.')+'</p>'
    for(const box of $('choices').querySelectorAll('input'))box.onchange=()=>{
      if(box.checked) selected.add(box.value);else selected.delete(box.value)
      preview()
    }
    preview()
    const order={draft:0,conflict:1,active:2}
    $('list').innerHTML=rows.length?[...rows].sort((a,b)=>(order[states.get(a.id)]??3)-(order[states.get(b.id)]??3)).map(a=>{
      const state=states.get(a.id)
      if(state==='unknown')return '<article class="item"><span class="status">'+status(state)+'</span><p>'+t('当时还没有这条记录。','No record available then.')+'</p></article>'
      const info=[scope(a),a.once?t('仅任务 ','Only task ')+a.once:'',a.until?t('截止 ','Until ')+showDate(a.until)+' UTC':'',source(a.source),a.ref].filter(Boolean)
      return `<article class="item">
        <p class="status ${state}">${state==='active'?'✓ ':''}${status(state)}</p>
        <div><p><strong>${h(a.key)}</strong> · ${h(a.value)}</p><p class="hint">${h(info.join(' · '))}</p>
        <details><summary>${t('查看时间依据','Review dates')}</summary>
         <p>${t('提出','Issued')} ${showDate(a.issued)} UTC · ${t('记录','Recorded')} ${showDate(a.recorded)} UTC</p>
         <p>${t('生效','Starts')} ${showDate(a.from)} UTC ${a.approved?' · '+t('确认','Approved')+' '+showDate(a.approved)+' UTC':''}
         ${a.revoked?' · '+t('撤回','Withdrawn')+' '+showDate(a.revoked)+' UTC':''}</p>
         <p>${h(t('适用测试','Try with')+' · '+(a.project==='*'?q.project:a.project)+' / '+(a.once||q.task)+' / '+showDate(a.from))}</p>
         <p>${h(t('排除测试','Exclude at')+' · '+(a.once?t('下一任务','Next task'):a.until?showDate(a.until):a.project==='*'?t('生效前','Before start'):t('其他项目','A different project')))}</p>
        </details></div>
        <div class="rowtools">
         ${state==='draft'?'<button class="primary" data-approve="'+a.id+'">'+t('核对并确认','Review')+'</button>':''}
         ${!a.revoked&&state!=='unknown'?'<button data-revoke="'+a.id+'">'+t('撤回','Withdraw')+'</button>':''}
        </div></article>`
    }).join(''):'<p class="empty">'+t('从“新增要求”开始，也可以导入已下载的交接稿。','Add a rule or import a saved handoff.')+'</p>'
    for(const b of $('list').querySelectorAll('[data-approve]'))b.onclick=()=>edit(rows.find(r=>r.id===b.dataset.approve))
    for(const b of $('list').querySelectorAll('[data-revoke]'))b.onclick=()=>withdraw(rows.find(r=>r.id===b.dataset.revoke))
  }
  const files={md:'task.md',json:'preferences.json',agents:'AGENTS.snippet.md',claude:'CLAUDE.snippet.md'}
  function preview(){
    const ids=lastResult.active.map(a=>a.id).filter(id=>selected.has(id))
    $('count').textContent=t('已选 ','Selected ')+ids.length+' / '+lastResult.active.length
    resetMerge()
    const config=['agents','claude'].includes(format)
    $('compare').hidden=!config
    const note={
      md:t('仅供本次使用，下载后不会自动更新。','A note for this task. Does not update automatically.'),
      json:t('仅含当前项目下的勾选值和期限。重新导入需核对。','Selected values and dates are pinned to this project. Review on import.'),
      agents:t('请核对目标目录。AGENTS.override.md 可能优先加载。期限靠人工维护。','Check the directory. AGENTS.override.md can take precedence. Remove expired rules manually.'),
      claude:t('请核对目标目录。已有项目 CLAUDE.md 可能改变 AGENTS.md 的加载。到期需手动移除。','Check the directory. A project CLAUDE.md can affect AGENTS.md loading. Remove expired rules manually.')
    }
    $('loss').textContent=note[format]
    $('fault').textContent=''
    bundle=''
    if(ids.length)try {bundle=P.exportText(lastResult,ids,format,q,en)}
    catch(e){$('fault').textContent=issue(e)}
    $('preview').textContent=bundle || t('勾选要求后可预览下载全文。','Select an eligible rule to preview the complete file.')
    $('download').textContent=t('下载 ','Download ')+files[format]
    $('download').disabled=!bundle
    $('merge').disabled=!bundle
  }
  function resetMerge(){
    $('mergeText').textContent=''
    $('patches').replaceChildren()
  }
  function compare(){
    resetMerge()
    try {
      const d=P.merge($('base').value,$('current').value,bundle)
      if(d.error==='manual') $('mergeText').textContent=t('发现同名手写规则。已保留原文，请先处理冲突。','Handwritten key found. Original preserved. Resolve it before merging.')+'\n'+d.manual.join('\n')
      else if(d.error) $('mergeText').textContent=t('段落已被修改或移除。保留手写内容，请核对上次片段。','Section edited or removed. Manual text kept. Verify the previous snippet.')
      else if(!d.changed) $('mergeText').textContent=t('内容一致，无需改动。','Already up to date.')
      else {
        M.check(P.apply(P.apply(d.current,d.patch),d.reverse)===d.current,'stale')
        $('mergeText').textContent=t('撤销复核通过。下载前请核对下方替换范围。','Undo verified. Check the replacement below.')+'\n− '+(d.patch.remove||'∅')+'\n+ '+d.patch.insert
        for(const key of ['patch','reverse']){
          const b=document.createElement('button')
          b.textContent=key==='patch'?t('下载补丁','Save patch'):t('下载撤销补丁','Save undo patch')
          b.onclick=()=>download(key+'.json',JSON.stringify(d[key],null,2)+'\n')
          $('patches').append(b)
        }
      }
    } catch(e) {$('mergeText').textContent=issue(e)}
  }
  function download(file,text) {
    const link=document.createElement('a')
    const url=URL.createObjectURL(new Blob([text],{type:file.endsWith('.json')?'application/json':'text/markdown;charset=utf-8'}))
    link.download=file;link.href=url
    document.body.append(link);link.click();link.remove()
    setTimeout(()=>URL.revokeObjectURL(url),20000)
  }
  function modal(title,content,ok,save) {
    const panel=$('panel')
    panelToken++
    panel.innerHTML=`<div class="bar titlebar"><h2 id="title">${h(title)}</h2><button class="close" id="back">${t('取消','Cancel')}</button></div>
      <form>${content}<p role="alert" id="error"></p><div class="group dialog-buttons"><button type="submit" class="primary" id="save">${ok}</button></div></form>`
    $('back').onclick=()=>panel.close()
    panel.querySelector('form').onsubmit=e=>{
      e.preventDefault()
      try {save();panel.close();draw();$('notice').tabIndex=-1;$('notice').focus()}
      catch(err){$('error').textContent=issue(err);$('error').scrollIntoView({block:'nearest'})}
    }
    panel.onclose=()=>{if(panel.open)return;panelToken++;panel.replaceChildren()}
    panel.showModal()
  }
  function withdraw(r) {
    modal(t('撤回这条要求','Withdraw this rule'),`<p>${h(r.key+' · '+r.value)}</p>
      <p>${h(showDate(q.at))} UTC ${t('起不再采用。更早的查询仍可查看。请另行更新已下载的文件。','and later queries will exclude it. Earlier queries still show it. Update any downloaded files yourself.')}</p>`,
      t('确认撤回','Confirm withdrawal'),()=>{
        rows=M.validate(rows.map(a=>a===r?{...a,revoked:q.at}:a))
        selected.delete(r.id);sample='';dirty=true
        importNote=t('已撤回。可以回到更早的时间查看。','Withdrawn. Use an earlier date to review history.')
      })
  }
  function edit(r) {
    const fresh=!r&&!!sample
    const ctx=fresh?{at:stamp(),task:'1',project:t('我的项目','My project')}:q
    const date=r?.from||ctx.at
    modal(r?t('核对要求和适用范围','Review rule and scope'):t('新增要求','Add a rule'),`
      ${fresh?'<p>'+t('保存后将用这条要求替换示例，查询时间回到现在。','Saving replaces the demo and resets the date to now.')+'</p>':''}
      ${r?'<p>'+h(r.ref)+' · '+h(r.value)+'</p>':''}
      <div class="fields">
        <label>${t('要求名称','Rule name')}<input autofocus id="key" required maxlength="60" placeholder="${t('例如 采购上限','e.g. Budget')}" value="${h(r?.key||'')}"></label>
        <label>${t('适用项目','Project')}<input id="scope" required maxlength="60" value="${h(r?.project==='*'?ctx.project:r?.project||ctx.project)}"></label>
      </div>
      <label>${t('带走的内容','Value to keep')}<input required id="value" maxlength="600" placeholder="${t('例如 800 元','e.g. CNY 800')}" value="${h(r?.value||'')}"></label>
      <p class="hint">${t('请改写成简短要求，去掉原话中的姓名、凭据和第三方信息。同一要求请沿用相同名称。','Use the same name for the same rule. Remove names, secrets and third-party details.')}</p>
      <div class="fields">
        <label>${t('生效时间','Valid from')} · UTC<input type="datetime-local" required id="from" value="${date.slice(0,16)}"></label>
        <label>${t('截止时间，可留空','Until, optional')} · UTC<input type="datetime-local" id="until" value="${r?.until?.slice(0,16)||''}"></label>
      </div>
      <div class="fields">
       <label class="check"><input type="checkbox" id="once" ${r?.once?'checked':''}>${t('仅限当前任务','This task only')}</label>
       <label class="check"><input type="checkbox" id="global">${t('作为所有项目的个人默认','Default for all projects')}</label>
      </div>
      ${r?'':`<label>${t('依据','Source')}<select id="source">${['explicit','inferred','suggestion'].map(s=>opt(s,source(s))).join('')}</select></label>
        <p class="hint">${t('推断和建议需要再确认，默认只留在本项目。','Inferences and suggestions require review and start in this project.')}</p>`}
      <p>${t('按查询时间记录','Recorded at')} ${showDate(ctx.at)} UTC</p>`,
      r?t('确认并勾选','Approve and select'):t('保存要求','Save rule'),()=>{
        const project=M.clean($('scope').value,60)
        M.check(project!=='*','project')
        const type=r?.source||$('source').value,confirmed=!!r||type==='explicit'
        const v=M.row({id:r?.id||'local'+(++seq),key:$('key').value,value:$('value').value,
          project:$('global').checked&&confirmed?'*':project,source:type,
          issued:r?.issued??ctx.at,recorded:r?.recorded??ctx.at,from:r&&$('from').value===r.from.slice(0,16)?r.from:$('from').value+'Z',
          until:r?.until&&$('until').value===r.until.slice(0,16)?r.until:$('until').value?$('until').value+'Z':null,
          once:$('once').checked?ctx.task:null,confirmed,approved:ctx.at,revoked:r?.revoked,
          ref:r?.ref??t('手动 #','Entry #')+seq})
        const next=M.validate(r?rows.map(x=>x===r?v:x):[v,...(fresh?[]:rows)])
        if(fresh){selected.clear();anchor=ctx.at;format='md'}
        rows=next;q={...ctx,project}
        if(confirmed)selected.add(v.id)
        sample='';dirty=true;importNote=confirmed?t('已保存。请在预览中核对本次采用的内容。','Saved. Check which values are in the preview.'):t('已留作草稿，请在“要求与出处”中核对。','Draft saved. Review it in Rules and sources.')
      })
    if(!r)$('source').onchange=()=>{
      $('global').disabled=$('source').value!=='explicit'
      if($('global').disabled)$('global').checked=false
    }
  }
  function load() {
    const fresh=!!sample||!rows.length
    const ctx=fresh?{at:stamp(),task:'1',project:t('我的项目','My project')}:q
    modal(t('导入交接稿或迁移包','Import handoff or preferences'),`
      <p>${t('选择“接着干”的 decisions.json、handoff.md 或本页导出的 preferences.json。最多 2 MiB。','Choose decisions.json or handoff.md from the handoff tool, or preferences.json from this page. Up to 2 MiB.')}</p>
      <label>${t('选择本机文件','Choose local file')}<input id="file" type="file" accept=".json,.md,.txt"></label>
      <label>${t('也可直接粘贴全文','Or paste the full text')}<textarea id="raw" rows="5" spellcheck="false"></textarea></label>
      <label>${t('未标明项目时，放到','Default project for unlabeled rows')}<input id="default" maxlength="60" value="${h(ctx.project)}" required></label>
      <p>${t('只读执行项和限制。请补写已被省略的长期偏好。手改正文请用交接稿。','Only active rules and constraints are read. Re-enter omitted long-term preferences. Use handoff.md for edited prose.')}</p>
      <p class="hint">${fresh?t('成功后替换示例，逐条确认后才能带走。','Successful import replaces examples. Review each row before use.'):t('将草稿追加到现有记录。读取失败时保留原内容。','Adds drafts to existing rows. A failed import keeps your work.')}</p>`,
      t('导入为草稿','Import as drafts'),()=>{
        const project=M.clean($('default').value,60)
        M.check(project!=='*','project')
        const d=P.parse($('raw').value,{...ctx,project})
        const initial=fresh?[]:rows
        const next=P.combine(initial,d.drafts)
        const count=next.length-initial.length
        if(fresh) {selected.clear();anchor=ctx.at;format='md'}
        rows=next;sample='';dirty=true;q={...ctx,project:d.drafts[0].project}
        importNote=t('新增 '+count+' 条待核对，跳过 '+d.ignored+' 条非执行项。','Added '+count+' drafts. Skipped '+d.ignored+' non-actionable rows.')+
          (d.modified?t(' 交接稿正文有手改，请单独核对。',' The prose was edited separately. Review handoff.md.'):'')
      })
    const token=panelToken
    $('file').onchange=async e=>{
      const f=e.target.files[0]
      if(!f)return
      $('error').textContent='';$('save').disabled=true;$('raw').readOnly=true
      try {
        M.check(f.size<=P.LIMIT,'size')
        const data=await f.arrayBuffer()
        if(token===panelToken)$('raw').value=new TextDecoder('utf-8',{fatal:true}).decode(data)
      } catch(err) {
        if(token===panelToken){$('error').textContent=issue(err.message==='size'?err:Error('file'));$('raw').value=''}
      } finally {
        if(token===panelToken){$('save').disabled=false;$('raw').readOnly=false;$('file').value=''}
      }
    }
  }
  demo('budget')
})(Ledger,Portable)
