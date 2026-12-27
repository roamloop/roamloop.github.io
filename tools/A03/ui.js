'use strict'
const $ = id => document.getElementById(id)
function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
}
const e=escapeHTML
function toast(message, error=false) {
  const box=$('notice')
  clearTimeout(toast.timer)
  box.textContent=message
  box.className=error?'error':''
  box.hidden=false
  const trigger=document.activeElement?.getBoundingClientRect()
  box.classList.toggle('above',!!trigger&&trigger.bottom>innerHeight-box.offsetHeight-30)
  toast.timer=setTimeout(()=>box.hidden=true,error?7800:3300)
}
function download(name, content, type='text/plain;charset=utf-8') {
  const file=new Blob([content],{type})
  const a=document.createElement('a')
  a.download=name
  a.href=URL.createObjectURL(file)
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),40000)
}
const saveJSON=(name,data)=>download(name,JSON.stringify(data,null,2)+'\n','application/json;charset=utf-8')
function selectText(text,title='复制以下内容') {
  const d=document.createElement('dialog')
  d.innerHTML=`<div class="stack"><h2>${e(title)}</h2><p>浏览器无法直接复制。请复制下方已选中的文字。</p><textarea rows="9" readonly aria-label="复制内容"></textarea><button class="primary">关闭</button></div>`
  document.body.append(d);d.querySelector('button').onclick=()=>d.close()
  d.onclose=()=>d.remove()
  const t=d.querySelector('textarea');t.value=text;d.showModal();t.focus();t.select()
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('已复制') }
  catch { selectText(text) }
}
async function readText(file,limit=2*1024*1024) {
  if(!file||!file.size) throw Error('文件为空，请换一份有内容的 UTF-8 文件。')
  if(file.size>limit) throw Error('文件太大，请精简到 '+(limit/1024/1024)+' MB 以内。')
  try {return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
  catch {throw Error('读不到文本，请另存为 UTF-8 后再选。')}
}
function fileInput(id,fn,zone=null) {
  const file=$(id)
  const open=async files=>{ if(files.length) await fn([...files]);file.value='' }
  file.addEventListener('change',()=>open(file.files))
  if(!zone) return
  const box=$(zone)
  box.addEventListener('dragover',ev=>{ev.preventDefault();box.classList.add('hover')})
  box.addEventListener('dragleave',()=>box.classList.remove('hover'))
  box.addEventListener('drop',ev=>{ev.preventDefault();box.classList.remove('hover');open(ev.dataTransfer.files)})
}
function showError(id,err) {
  const el=$(id);el.textContent=err?.message??String(err);el.hidden=false;el.scrollIntoView({block:'nearest'})
}
function options(items,value) {
  return items.map(([k,v])=>`<option value="${e(k)}"${k===value?' selected':''}>${e(v)}</option>`).join('')
}
document.addEventListener('click',ev=>{
  const b=ev.target.closest('[data-close],[data-open],[data-file]')
  if(!b) return
  if(b.hasAttribute('data-close')) b.closest('dialog')?.close()
  if(b.dataset.open) $(b.dataset.open).showModal()
  if(b.dataset.file) $(b.dataset.file).click()
})
window.addEventListener('drop',ev=>ev.preventDefault())
window.addEventListener('dragover',ev=>ev.preventDefault())
