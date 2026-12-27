// Only explicit input strings cross the browser boundary.
(function(root){
  'use strict'
  const M=typeof module==='undefined'?root.Ledger:require('./memory.js')
  const {check,name}=M, LIMIT=2*1024*1024
  const unsafe=/[<>@\u200b-\u200f\ufeff]|(?:^|[\s="'（：:(])(?:[a-z]:[\\/]|[~.]?\/|\\\\)|(?:https?|file):\/\/|\b(?:sk-[\w-]{8,}|gh[pousr]_[\w-]{6,}|AKIA[A-Z\d]{16})|(?:token|api[ _-]?key|secret|password|bearer|passphrase|private key|密钥|凭据|口令|密码|私密|不公开|仅限本地)|(?:\d[ ().+-]?){10,}|!\[|\]\(/iu
  const risky=s=>unsafe.test(s.normalize('NFKC'))
  const blocked=r=>r.private===true||[r.key,r.value,r.project].some(risky)
  const isOnce=s=>/这次|本次|仅此|仅限此次|只此|本轮|临时|(?:仅|只)(?:限于?|用于?|在)?(?:当前|本|这项|这个)(?:任务|会话|对话)|\b(?:just this|one[ -]off|this (?:time|task|session|round)|current (?:task|session) only|only (?:for the current (?:task|session)|once)|for now)\b/i.test(s)
  function parse(text,ctx) {
    check(typeof text==='string' && text.trim(),'empty')
    check(text.length<=LIMIT,'size')
    const drafts=[],at=M.iso(ctx.at)
    let ignored=0,origin,modified=false
    function add(key,value,project,ref,extra={}) {
      if(!value || /私密内容|内容已移除/.test(value)) { ignored++; return }
      check(M.clean(project,60)!=='*','project')
      const once=isOnce(value)?ctx.task:null
      drafts.push(M.row({id:'in'+(drafts.length+1),key,value,project:project==='本任务'&&extra.source!=='portable'?ctx.project:project,
        source:'handoff',ref,issued:at,recorded:at,confirmed:false,once,...extra}))
    }
    const raw=text.trim()
    if(raw.startsWith('# 交接稿')) {
      origin='handoff.md'
      check(/^# 交接稿\r?\n/.test(raw),'schema')
      const lines=raw.split(/\r?\n/)
      // Older handoffs use trailing #numbers as source references. With
      // numbering off, such a suffix can be part of the text (e.g. issue #42).
      const refs=lines.at(-1)!=='<!-- a03:refs=off -->'
      if(!refs)lines.pop()
      lines.forEach((s,i)=>{
        const m=s.trim().match(/^(下一步|限制)\s+(?:【([^】]+)】)?(.+)$/u)
        if(m) {
          const ref=refs&&m[3].match(/\s+(#\d+)(?: ← #\d+)?$/)
          add(m[1]+' '+(i+1),ref?m[3].slice(0,ref.index):m[3],m[2]||ctx.project,
            'handoff.md L'+(i+1)+(ref?' '+ref[1]:''))
        }
        else if(s.trim()&&!/^#/.test(s)) ignored++
      })
    } else {
      let d
      try { d=JSON.parse(raw) } catch { throw Error('json') }
      check(d?.schema_version===1,'schema')
      if(d.project_id==='A03') {
        origin='decisions.json'
        check(Array.isArray(d.decisions) && d.decisions.length<=5000,'schema')
        modified=!!d.modified
        const seen=new Set()
        for(const r of d.decisions) {
          check(r && typeof r.id==='string' && /^n[1-9]\d{0,3}\.[1-9]\d{0,3}$/.test(r.id) &&
            !seen.has(r.id) && typeof r.state==='string' && typeof r.text==='string' &&
            typeof r.scope==='string' && typeof r.target==='string','schema')
          seen.add(r.id)
          if(d.private===true||r.private===true||!['active','guard'].includes(r.state)) {ignored++; continue}
          const k=r.target==='其他'?r.target+' '+r.id:r.target
          add(k,r.text,r.scope,'A03 '+r.id,{source:r.role==='assistant'?'suggestion':'handoff'})
        }
      } else {
        check(d.project_id==='A18' && Array.isArray(d.rules) && d.rules.length<=M.MAX,'schema')
        origin='preferences.json'
        check(typeof d.project==='string' && d.project!=='*','schema')
        d.rules.forEach((r,i)=>{
          check(r && typeof r.value==='string' && r.value.trim() && r.issued && r.from && !r.once,'schema')
          if(d.private===true||r.private===true){ignored++;return}
          add(r.key,r.value,d.project,'JSON #'+(i+1),{source:'portable',issued:r.issued,from:r.from,until:r.until})
        })
      }
    }
    check(drafts.length,'none')
    return {drafts:M.validate(drafts),origin,ignored,modified}
  }
  function combine(input,drafts) {
    const rows=M.validate(input)
    const stamp=r=>JSON.stringify([r.key,r.value,r.project,r.once,r.from,r.until,r.issued,!!r.private,r.source==='portable'?'portable':r.ref])
    const seen=new Set(rows.map(stamp)), ids=new Set(rows.map(r=>r.id))
    let index=1
    for (const d of drafts) {
      if(seen.has(stamp(d))) continue
      while(ids.has('in'+index)) index++
      const id='in'+index++
      seen.add(stamp(d))
      rows.push({...d,id})
    }
    return M.validate(rows)
  }
  const START='<!-- preferences:v1 -->',END='<!-- /preferences:v1 -->'
  const expiryLabel=/ \((?:截止|until) \d{4}-\d{2}-\d{2} \d{2}:\d{2}(?::\d{2}\.\d{3})? UTC\)$/gm
  function exportText(result,ids,format,q,en=false) {
    check(['json','md','agents','claude'].includes(format),'format')
    const set=new Set(ids), active=result.active.filter(r=>set.has(r.id))
    check(active.length && active.length===set.size,'empty')
    check(!active.some(blocked)&&!risky(q.project),'blocked')
    check(format==='md'||!active.some(r=>r.once),'once')
    const title=en?'Project':'项目', until=en?'until':'截止', thisTask=en?'this task only':'仅限本次任务'
    if(format==='json') return JSON.stringify({
      schema_version:1,project_id:'A18',project:q.project,
      rules:active.map(({key,value,issued,from,until})=>({key,value,issued,from,until}))
    },null,2)+'\n'
    const lines=active.map(r=>'- '+r.key+': '+r.value+
      (r.once?' ('+thisTask+')':'')+(r.until?' ('+until+' '+r.until.replace('T',' ').replace(':00.000Z',' UTC').replace('Z',' UTC')+')':''))
    const block=['## '+title+' · '+q.project,...lines].join('\n')
    return (format==='md'?block:START+'\n'+block+'\n'+END)+'\n'
  }
  function portion(s) {
    const a=s.indexOf(START),b=s.indexOf(END)
    if(a<0 && b<0) return null
    check(a>=0 && b>a && s.lastIndexOf(START)===a && s.lastIndexOf(END)===b &&
      (a===0 || /[\n\ufeff]/.test(s[a-1])) && /^(?:\r?\n|$)/.test(s.slice(b+END.length)),'markers')
    return {start:a,end:b+END.length,body:s.slice(a,b+END.length)}
  }
  const norm=s=>s.replace(/\r\n/g,'\n')
  function merge(base,current,next) {
    check([base,current,next].every(x=>typeof x==='string' && x.length<=LIMIT),'size')
    const old=portion(base), now=portion(current), newer=portion(next)
    check(newer && (!base.trim()||old),'markers')
    const original=now?.body||'',desired=norm(newer.body)
    const outside=now?current.slice(0,now.start)+'\n'+current.slice(now.end):current
    const labels=new Set(desired.split('\n').slice(2,-1).map(line=>name(line.replace(/^- /,'').split(':')[0])))
    const manual=outside.split(/\r?\n/).filter(line=>{
      const key=line.replace(/^[\s#*+\-`\ufeff]*/,'').split(/[=:：]/)[0].replace(/[\s*`]+$/,'')
      return labels.has(name(key))
    })
    if(manual.length) return {error:'manual',manual,current}
    if(norm(original)===desired) return {changed:false,current,text:current}
    if(norm(original)!==norm(old?.body||'')) return {error:'edited',current}
    // Both patches contain the old block. Exclude only the two markers and
    // generated UTC suffixes, whose digits would otherwise look like contacts.
    const prior=original.slice(START.length,-END.length).replace(expiryLabel,'')
    check(!risky(prior),'blocked')
    const eol=current.includes('\r\n')?'\r\n':'\n'
    const insert=desired.replace(/\n/g,eol)
    const start=now?.start??current.length
    const content=now?insert:(current&&!current.endsWith('\n')?eol:'')+insert+eol
    const text=current.slice(0,start)+content+current.slice(start+original.length)
    return {changed:true,text,current,
      patch:{schema_version:1,start,remove:original,insert:content},
      reverse:{schema_version:1,start,remove:content,insert:original}}
  }
  function apply(text,p) {
    check(typeof text==='string' && p?.schema_version===1 && Number.isSafeInteger(p.start) && p.start>=0 &&
      p.start<=text.length && typeof p.remove==='string' && typeof p.insert==='string' &&
      text.slice(p.start,p.start+p.remove.length)===p.remove,'stale')
    if(!p.remove)check(p.start===text.length && !portion(text),'stale')
    return text.slice(0,p.start)+p.insert+text.slice(p.start+p.remove.length)
  }
  const api={parse,combine,blocked,risky,exportText,merge,apply,LIMIT}
  if(typeof module!=='undefined') module.exports=api
  else root.Portable=api
})(globalThis)
