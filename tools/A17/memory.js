// A time query never mutates the ledger. UTC is used for comparison, including date offsets.
(function (root) {
  'use strict'
  const MAX = 250
  function check(ok,code='invalid') {
    if (!ok) throw new Error(code)
  }
  function clean(s,max=200) {
    check(typeof s==='string' && s.trim().length && s.length<=max &&
      !/[\u0000-\u001f\u007f\u2028-\u202e\u2066-\u2069]/u.test(s),'text')
    return s.trim()
  }
  function iso(s) {
    check(typeof s==='string' && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(s),'date')
    const n=Date.parse(s)
    check(Number.isFinite(n) && new Date(s.slice(0,10)).toISOString().slice(0,10)===s.slice(0,10),'date')
    const v=new Date(n).toISOString()
    check(v.length===24,'date')
    return v
  }
  function row(v) {
    check(v && typeof v==='object')
    const issued=iso(v.issued), recorded=iso(v.recorded??issued), from=iso(v.from??issued)
    const until=v.until==null?null:iso(v.until)
    check(!until || until>from,'interval')
    const source=v.source??'explicit'
    const confirmed=(v.confirmed??source==='explicit')?iso(v.approved??recorded):null
    const revoked=v.revoked==null?null:iso(v.revoked)
    check(!confirmed || confirmed>=recorded,'approval')
    check(!revoked || revoked>=recorded,'approval')
    check(v.private===undefined || typeof v.private==='boolean')
    check(['explicit','inferred','suggestion','handoff','portable'].includes(source))
    const id=clean(v.id,84), key=clean(v.key,60)
    check(!/[:：]/.test(key),'key')
    check(/^[\w.-]+$/.test(id))
    return {id,key,value:clean(v.value,600),project:clean(v.project??'*',60),
      issued,recorded,from,until,once:v.once==null?null:clean(v.once,60),
      source,ref:clean(v.ref??id,120),confirmed:!!confirmed,approved:confirmed,revoked,
      ...(v.private?{private:true}:{}),
      supersedes:v.supersedes==null?null:clean(v.supersedes,84)}
  }
  const name=k=>k.normalize('NFKC').toLowerCase().trim()
  function validate(input) {
    check(Array.isArray(input) && input.length<=MAX,'limit')
    const rows=input.map(row), map=new Map(rows.map(r=>[r.id,r]))
    check(map.size===rows.length,'duplicate')
    for(const r of rows) if(r.supersedes) {
      const a=map.get(r.supersedes)
      check(a && name(a.key)===name(r.key) && a.project===r.project &&
        a.once===r.once && a.issued<r.issued,'link')
    }
    return rows
  }
  function decide(input,q,strategy='scoped') {
    const rows=validate(input), at=iso(q.at), known=iso(q.known??at)
    check(clean(q.project,60)!=='*','project')
    check(['scoped','latest','history','summary','ask'].includes(strategy))
    const states=new Map(), groups=new Map(), active=[], conflicts=[]
    const knownNow=r=>r.recorded<=known && r.issued<=at && r.approved && r.approved<=known
    // Only a replacement that could take effect retires its predecessor.
    // Later expiry or withdrawal still leaves a completed replacement intact.
    function neverEffective(r) {
      const start=[r.issued,r.from,r.approved].sort().at(-1)
      if(r.revoked && r.revoked<=known && r.revoked<=start) return 'revoked'
      if(r.until && r.until<=start) return 'expired'
    }
    const replaced=new Set(rows.filter(r=>r.supersedes && knownNow(r) &&
      r.from<=at && !neverEffective(r)).map(r=>r.supersedes))
    const retrieved=[]
    for (const r of rows) {
      let s
      if(r.recorded>known || r.issued>at) s='unknown'
      else if(strategy==='scoped' && r.revoked && r.revoked<=at && r.revoked<=known) s='revoked'
      // A one-off draft belongs to its original task even before approval.
      else if(strategy==='scoped' && r.once && r.once!==q.task) s='spent'
      else if(!r.approved || r.approved>known) s='draft'
      else if(strategy==='scoped') {
        if(replaced.has(r.id)) s='replaced'
        else if(r.project!=='*' && r.project!==q.project) s='elsewhere'
        else if(r.from>at) s='early'
        else if(r.until && r.until<=at) s='expired'
        else s=neverEffective(r)
      }
      if(s) states.set(r.id,s)
      else retrieved.push(r)
    }
    // Baselines share the same observation cutoff. The summary retains the two last records.
    if(strategy==='summary' && retrieved.length>2)
      for(const r of retrieved.splice(0,retrieved.length-2)) states.set(r.id,'skipped')
    for(const r of retrieved) {
      const k=name(r.key)
      if(!groups.has(k)) groups.set(k,[])
      groups.get(k).push(r)
      states.set(r.id,'shadow')
    }
    const priority=r=>Number(!!r.once)*2+Number(r.project!=='*')
    for (const group of groups.values()) {
      const best=group.slice(-1)[0]
      let top=[best]
      if(strategy==='latest') top=[group.slice().sort((a,b)=>b.recorded.localeCompare(a.recorded))[0]]
      if(strategy==='scoped') {
        const p=Math.max(...group.map(priority)), tier=group.filter(r=>priority(r)===p)
        const time=tier.map(r=>r.issued).sort().pop()
        top=tier.filter(r=>r.issued===time)
      }
      // A public copy cannot authorize disclosure of a private co-winner.
      // Resolve priority first so this never promotes a lower-priority row.
      if(top.some(r=>r.private)) {
        top.forEach(r=>states.set(r.id,'withheld'))
      } else if(strategy==='ask'||new Set(top.map(r=>r.value)).size>1) {
        conflicts.push(top)
        top.forEach(r=>states.set(r.id,'conflict'))
      } else {
        active.push(top[0])
        states.set(top[0].id,'active')
      }
    }
    const visible=r=>r.private || states.get(r.id)==='withheld'?{id:r.id,private:true}:r
    return {states,active,conflicts,retrieved:retrieved.map(visible),rows:rows.map(visible),at,known,project:q.project,task:q.task}
  }
  const api={row,validate,decide,clean,iso,check,name,MAX}
  if(typeof module!=='undefined') module.exports=api
  else root.Ledger=api
})(globalThis)
