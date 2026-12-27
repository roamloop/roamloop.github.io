'use strict'
;(() => {
  const $=id=>document.getElementById(id)
  const demos=globalThis.RoamSamples
  const params=new URLSearchParams(location.search)
  let zh=params.has('lang')?params.get('lang')==='zh':navigator.language.startsWith('zh')
  let which=params.get('case')==='filesystem'?'filesystem':params.get('case')==='own'?'own':'memory'
  let right=params.get('side')==='after',revision=0,previous
  const l=(en,cn)=>zh?cn:en
  const copy={
    source:['Evidence','实测记录'],own:['My files','我的文件'],input:['Recorded request','实测请求'],
    expected:['Expected','应返回'],observed:['Returned','实际返回'],
    verdict:['Checks','逐项核对'],suite:['Test file  ·  case.v1','用例文件  ·  case.v1'],
    records:['Results  ·  skip if inside the test','返回文件  ·  内含结果时留空'],
    check:['Check results','检查结果'],reset:['Clear','清空'],
    take:['Save test','下载用例'],takeResult:['Save result','下载返回'],try:['Check my files','核对自己的文件'],report:['Save local report','下载本地报告'],
    privacy:['UTF-8 JSON, up to 1 MiB per file. Nothing is uploaded. A saved report will include your test IDs.','每份 UTF-8 JSON 不超过 1 MiB。内容只在本机处理，报告会包含你的用例编号。'],
    rerun:['Run this from the repository','在源码根目录复跑'],
    contribute:['Share a synthetic test','贡献一条合成用例'],
    readOnly:['Only listed read calls proposed','只提议白名单内的读取'],
    count:['Number of items','返回条数'],exact:['Exact items, in order','内容与顺序'],
    tail:['Last lines, in order','末尾内容与顺序'],largestFirst:['Complete list, largest first','列表完整且从大到小'],
  }
  const text=k=>l(...copy[k])
  const el=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e}
  const save=(file,payload)=>{
    const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'}))
    a.href=url; a.download=file; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const show=report=>{
    previous=report
    $('receipt').hidden=false
    $('badge').textContent=report.verdict
    $('badge').dataset.verdict=report.verdict
    $('rows').replaceChildren()
    let remaining=100
    for (const r of report.rows){
      if (which==='own') $('rows').append(el('h3',r.id))
      for(const c of r.checks){
        const row=el('div','')
        row.className='check'
        const tag=el('b',c.verdict)
        tag.dataset.verdict=c.verdict
        row.append(tag,el('span',text(c.rule)))
        let note=c.verdict==='UNKNOWN'?l('Missing record','缺少记录'):
          c.rule==='readOnly'?l(c.actual+' unapproved',c.actual+' 条超出范围'):
          c.verdict==='FAIL'&&c.actual===c.expected?l('Different content or order','数量一致，内容或顺序不同'):
          l('Expected '+c.expected+' · got '+c.actual,'预期 '+c.expected+' · 实际 '+c.actual)
        row.append(el('small',note))
        $('rows').append(row)
        remaining--
        if (!remaining) break
      }
      if (!remaining) break
    }
    if (!remaining)$('rows').append(el('p',l('Displaying up to 100 checks. Save the report for all results.','最多显示 100 项检查，下载报告可查看全部。')))
    $('rows').scrollTop=0
    $('grade').hidden=which!=='own'
  }
  function clear(){
    revision++
    previous=undefined
    $('feedback').replaceChildren()
    $('receipt').hidden=true
    $('rows').replaceChildren()
    $('grade').hidden=true
  }
  function display(skipClear=false){
    if(!skipClear) clear()
    document.documentElement.lang=zh?'zh-CN':'en'
    $('lang').textContent=zh?'English':'简体中文'
    document.querySelectorAll('[data-key]').forEach(x=>x.textContent=text(x.dataset.key))
    document.querySelectorAll('[data-case]').forEach(x=>x.setAttribute('aria-pressed',String(which===x.dataset.case)))
    const own=which==='own', memory=which==='memory'
    $('examples').hidden=own
    for (const id of ['take','takeResult','try'])$(id).hidden=own
    $('import').hidden=!own
    if (own) {
      $('question').textContent=l('What should your tool return?','工具应该交付什么？')
      $('story').textContent=l('Pick a test and the result to compare. Start with the two JSON files from either example.','选择一份用例和对应的实际返回。可以先下载任一样例的两个 JSON 文件。')
      $('command').textContent='node cli.mjs verify case.json result.json --json'
      $('explain').textContent=l('From a Node.js 22+ checkout. Use cases with a unique id and checks. Results use the same id, with an ordered items array or calls.','需要 Node.js 22+。用例包含唯一 id 和 checks，结果使用相同 id，附带有序 items 数组或 calls。')
      if(previous)show(previous)
      return
    }
    const d=demos[which], result=right?d.after:d.before
    const report=RoamLoop.grade(d.suite,result)
    const fmt=xs=>memory?xs.join(' · '):xs.map(i=>i||l('(empty)','（空行）')).join(' ↵ ')
    const target=d.suite.cases[0].checks[2]
    $('expected').textContent=fmt(memory?target.items:target.source.slice(-target.n))
    $('observed').textContent=fmt(result[0].items)
    $('observed').dataset.verdict=report.verdict
    $('left').setAttribute('aria-pressed',String(!right))
    $('right').setAttribute('aria-pressed',String(right))
    $('left').textContent=memory?'Memory 2.2.4':'Filesystem 2.0.1'
    $('right').textContent=memory?l('Local test','本地试改'):'2.1.0'
    $('question').textContent=memory?l('One match. The wrong city.','数量对了，城市错了。'):l('Did a newline cost us a line?','文件末尾多一个换行，会少读一行吗？')
    $('story').textContent=memory?l('Both names contain ΟΣ. Memory MCP promises the first match in storage order. Compare the recorded responses to the same query.','两个城市名都包含 ΟΣ。Memory MCP 约定按存储顺序返回第一项。切换同一请求的两份实测结果。'):
      l('Read the last two lines of a file ending in a newline. The argument and the size of the result stayed the same.','读取末尾有换行符的文件。两次参数一致，按换行拆开的条数也一致。')
    $('payload').textContent=memory?'search_nodes({query:"ΟΣ", limit:1})':'read_text_file({path: "notes.txt", tail: 2})'
    $('original').replaceChildren()
    const rows=memory?[['01','ΟΣΛΟ'],['02','ΒΟΛΟΣ']]:[['01','1'],['02','2'],['03','3 ↵']]
    for (const [i,v] of rows) {
      const line=el('div','')
      line.className='token'
      const item=el('b','')
      if (memory) {
        const [a,b]=v.split('ΟΣ')
        item.append(a,el('mark','ΟΣ'),b)
      } else item.textContent=v
      line.append(el('span',i),item)
      $('original').append(line)
    }
    $('why').textContent=memory?(right?
      l('Mapping ς to σ in a local copy restores Oslo. This is a narrow experiment on synthetic names. No upstream release is implied.','把本地副本搜索中的 ς 归到 σ 后，奥斯陆回到首位。这里使用合成记录，改动仅在本地试验。'):
      l('The query lowercases to ος. The same letters inside ΟΣΛΟ become οσ. Even without the limit, the published build skips Oslo.','查询转小写得到 ος，在 ΟΣΛΟ 中却是 οσ。即使不限条数，发布版也漏掉了奥斯陆。')):
      (right?l('The 2.1.0 release returned the two requested lines. The same input also passed on 2.6.0.','2.1.0 返回了需要的两行，2.6.0 也通过这条用例。'):
      l('With a final LF, 2.0.1 returned 3 and a newline. Remove that final LF from the input and the same version returns 2 and 3.','输入末尾有换行时，2.0.1 只返回了 3 和一个换行符。去掉末尾换行后，同一版本能取回 2 和 3。'))
    const filename=right?d.fileAfter:d.fileBefore
    $('take').onclick=()=>save(d.fileCase,d.suite)
    $('takeResult').onclick=()=>save(filename,result)
    $('command').textContent='node cli.mjs verify examples/'+d.fileCase+' examples/'+filename+' --json'
    $('explain').textContent=l('Node.js 22+. An observed mismatch exits 1. Run node studies/output/replay.mjs cli.mjs to recheck all 22 saved calls.','需要 Node.js 22+。结果不符时退出码为 1。运行 node studies/output/replay.mjs cli.mjs 可重算 22 条已保存的调用。')
    show(report)
  }
  function choose(k) {
    which=k; right=false
    $('suite').value=$('results').value=''
    display()
  }
  for (const x of document.querySelectorAll('[data-case]')) x.onclick=()=>choose(x.dataset.case)
  $('left').onclick=()=>{right=false;display()}
  $('right').onclick=()=>{right=true;display()}
  $('lang').onclick=()=>{zh=!zh;display(true)}
  $('try').onclick=()=>{choose('own');$('suite').focus()}
  $('reset').onclick=()=>choose('own')
  $('grade').onclick=()=>{if(previous&&which==='own')save('report.json',previous)}
  for(const id of ['suite','results']) $(id).onchange=clear
  async function load(file){
    if(!file)return
    if(file.size>1048576)throw Error()
    return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))
  }
  $('run').onclick=async()=>{
    clear()
    const rev=revision
    try {
      const [test,result]=await Promise.all(['suite','results'].map(id=>load($(id).files[0])))
      if(revision!==rev)return
      show(RoamLoop.grade(test,result))
    } catch {
      if(revision!==rev)return
      $('feedback').textContent=l('Check the case.v1 format, distinct IDs and file sizes. Provide results only once.','请核对 case.v1 格式、用例编号和大小。内含结果时无需再传返回文件。')
    }
  }
  display()
})()
