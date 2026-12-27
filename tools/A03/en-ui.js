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
function selectText(text,title='Copy the selected text') {
  const d=document.createElement('dialog')
  d.innerHTML=`<div class="stack"><h2>${e(title)}</h2><p>Your browser blocked clipboard access. Use the Copy command on the selection below.</p><textarea rows="9" readonly aria-label="Text to copy"></textarea><button class="primary">Close</button></div>`
  document.body.append(d);d.querySelector('button').onclick=()=>d.close()
  d.onclose=()=>d.remove()
  const t=d.querySelector('textarea');t.value=text;d.showModal();t.focus();t.select()
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied') }
  catch { selectText(text) }
}
async function readText(file,limit=2*1024*1024) {
  if(!file||!file.size) throw Error('The file is empty. Choose a UTF-8 file with some text.')
  if(file.size>limit) throw Error('Reduce the file size to '+(limit/1024/1024)+' MiB or less.')
  try {return new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}
  catch {throw Error('Save the file as UTF-8 and try again.')}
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
