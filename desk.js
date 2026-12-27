'use strict'
;(()=>{
  const doc = document, byId = id => doc.getElementById(id)
  const zh = doc.documentElement.lang === 'zh-CN'
  const toArchive = () => {
    const bookmark = doc.getElementById(location.hash.slice(1))
    if (bookmark?.classList.contains('old')) location.replace(bookmark.querySelector('a').href)
  }
  toArchive()
  window.addEventListener('hashchange',toArchive)
  const d = globalThis.RoamSamples.memory
  const options = doc.querySelectorAll('[data-side]')
  const first = byId('note').textContent
  function switchTo(side) {
    const result=d[side]
    const report=globalThis.RoamLoop.grade(d.suite,result)
    const checks=report.rows[0].checks
    for(const key of ['exact','count']) byId(key).textContent=checks.find(c=>c.rule===key).verdict
    byId('exact').classList.toggle('ok', report.verdict==='PASS')
    for (const row of doc.querySelectorAll('#matches li')) {
      const picked = row.querySelector('b').textContent===result[0].items[0]
      row.classList.toggle('chosen', picked)
      row.classList.toggle('correct', picked && report.verdict==='PASS')
      if(picked) row.setAttribute('aria-current','true')
      else row.removeAttribute('aria-current')
    }
    for(const btn of options) btn.setAttribute('aria-pressed',String(btn.dataset.side===side))
    byId('note').textContent=side==='before'?first:
      (zh?'本地试改把 ς 和 σ 归为一种写法，找回第一条。这项修改尚未在上游发布。':'Treating ς and σ alike in a local copy restores the first match. This does not change the published server.')
    byId('open').href='check/index.html?lang='+(zh?'zh':'en')+(side==='after'?'&side=after':'')
  }
  for (const btn of options)btn.onclick=()=>switchTo(btn.dataset.side)
  switchTo('before')
  const copyTo = (command, status) => async()=>{
    let done=false
    if (location.protocol==='https:' && navigator.clipboard) {
      try {await navigator.clipboard.writeText(command.textContent);done=true} catch {}
    }
    if(!done){
      const range=doc.createRange()
      range.selectNodeContents(command)
      const sel=window.getSelection()
      sel.removeAllRanges()
      sel.addRange(range)
      try {done=doc.execCommand('copy')} catch {}
      if(done) sel.removeAllRanges()
    }
    status.textContent = done?(zh?'命令已复制。':'Command copied.'):
      (zh?'已选中命令，请用系统复制。':'Command selected. Copy it with your keyboard.')
  }
  byId('copy').onclick = copyTo(byId('cmd'), byId('copied'))
  const demoCopy = byId('rig-copy')
  if (demoCopy) demoCopy.onclick = copyTo(byId('rig-cmd'), byId('rig-status'))
})()
