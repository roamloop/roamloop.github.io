'use strict'
const el = id => document.getElementById(id)
async function load(file) {
  if (!file) return undefined
  if (file.size > 1048576) throw new Error()
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer()))
}
let revision = 0
for (const id of ['suite','results']) el(id).onchange = () => {
  revision++
  el('output').textContent = '等待检查'
  el('output').dataset.status = ''
}
el('run').onclick = async () => {
  const version = ++revision
  const out = el('output')
  try {
    const [input, results] = await Promise.all(['suite','results'].map(id=>load(el(id).files[0])))
    if (version !== revision) return
    const report = RoamLoop.grade(input, results)
    out.dataset.status = report.verdict
    out.textContent = [report.verdict,...report.rows.flatMap(r=>r.checks.map(c=>
      [r.id, c.rule, c.verdict, c.reason, c.actual ?? '?', '/', c.expected].join('  ')))].join('\n')
  } catch {
    if (version !== revision) return
    out.dataset.status = 'FAIL'
    out.textContent = '输入无效。请检查 case.v1 格式、ID 与文件大小（每份上限 1 MiB）。'
  }
}
