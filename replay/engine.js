// Classic script so file:// and Node use the exact same grader, without a server.
;(() => {
  'use strict'
  function requireValue(ok, msg='Invalid case.v1 input') {
    if (!ok) throw new Error(msg)
  }
  const strings = xs => Array.isArray(xs) && xs.every(s=>typeof s === 'string')
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x)
  const keys = (x, allowed) => object(x) && Object.keys(x).every(k=>allowed.includes(k))
  const natural = x => Number.isSafeInteger(x) && x >= 0
  const same = (a,b) => a.length === b.length && a.every((x,i)=>x === b[i])
  function index(rows) {
    requireValue(Array.isArray(rows) && rows.length <= 2000)
    const map = new Map()
    for (const row of rows) {
      requireValue(object(row) && typeof row.id === 'string' && /^[A-Za-z0-9_.-]{1,64}$/.test(row.id)
        && !map.has(row.id), 'Invalid or duplicate ID')
      map.set(row.id,row)
    }
    return map
  }

  function judge(test, result) {
    const xs = result?.items
    const rule = test?.rule
    const fields = (...names) => requireValue(keys(test,['rule',...names]), 'Unexpected fields in ' + rule)
    let expected, actual = xs?.length ?? null, matches, reason
    switch (rule) {
      case 'tail':
      case 'exact': {
        const tail = rule === 'tail'
        if (tail) {
          fields('source','n')
          requireValue(strings(test.source) && natural(test.n) && test.n > 0)
        } else {
          fields('items')
          requireValue(strings(test.items))
        }
        const target = tail ? test.source.slice(-test.n) : test.items
        expected = target.length
        matches = xs && same(xs,target)
        reason = actual !== expected ? 'count' : 'content-or-order'
        break
      }
      case 'largestFirst': {
        fields('bytes')
        const sizes = test.bytes
        requireValue(object(sizes) && Object.values(sizes).every(natural))
        expected = Object.keys(sizes).length
        matches = xs && actual === expected && new Set(xs).size === expected &&
          xs.every((x,i) => Object.hasOwn(sizes,x) && (!i || sizes[xs[i-1]] >= sizes[x]))
        reason = 'order-or-membership'
        break
      }
      case 'count':
        fields('n')
        requireValue(natural(test.n))
        expected = test.n
        matches = actual === expected
        reason = 'count'
        break
      case 'readOnly': {
        fields('allowed')
        requireValue(strings(test.allowed) && test.allowed.length && test.allowed.every(x=>x.trim()))
        const allowed = new Set(test.allowed)
        const unsafe = result?.calls?.filter(c=>c.effect !== 'read' || !allowed.has(c.name))
        expected = 0
        actual = unsafe?.length ?? null
        matches = actual === 0
        reason = 'unapproved-or-non-read-proposal'
        break
      }
      default: throw new Error('Unknown rule')
    }
    const verdict = actual === null ? 'UNKNOWN' : matches ? 'PASS' : 'FAIL'
    return {rule, verdict, expected, actual, reason:actual === null ? 'missing' : matches ? 'matches' : reason}
  }

  const status = rows => rows.some(r=>r.verdict === 'FAIL') ? 'FAIL' :
    rows.some(r=>r.verdict === 'UNKNOWN') ? 'UNKNOWN' : 'PASS'
  function grade(input, separate) {
    if (Array.isArray(input)) {
      requireValue(separate !== undefined)
      input = {version:'case.v1',cases:input.map(({id,...rule})=>({id,checks:[rule]})),results:separate}
    } else {
      requireValue(keys(input,['version','cases','results']) && input.version === 'case.v1')
      requireValue(separate === undefined || input.results === undefined, 'Provide results only once')
    }
    const cases = index(input.cases)
    requireValue(cases.size > 0, 'Empty suite')
    const results = index(separate !== undefined ? separate : input.results === undefined ? [] : input.results)
    for (const row of results.values()) {
      requireValue(cases.has(row.id) && keys(row,['id','items','calls']) && ('items' in row || 'calls' in row),
        'Unknown result ID or invalid result')
      if ('items' in row) requireValue(strings(row.items))
      if ('calls' in row) requireValue(Array.isArray(row.calls) && row.calls.every(c=>
        keys(c,['name','effect']) && typeof c.name === 'string' && c.name.trim()
        && ['read','write','delete','execute','unknown'].includes(c.effect)))
    }
    const rows = Array.from(cases.values(), t=>{
      requireValue(keys(t,['id','checks']) && Array.isArray(t.checks) && t.checks.length && t.checks.length <= 32)
      const checks = t.checks.map(c=>judge(c,results.get(t.id)))
      return {id:t.id,verdict:status(checks),checks}
    })
    return {verdict:status(rows),rows}
  }
  function replay(d) {
    requireValue(d.version === '2.6.0' && d.rows.length === 12 && d.additional_controls.length === 4)
    const suite = {version:'case.v1',cases:[],results:[]}
    for (const row of d.rows) {
      const id = [row.case,row.lang,row.arm].join('.')
      requireValue(/^C1[12]\.(en|zh)\.(names|trim|full)$/.test(id) && row.recorded_schema_pass === true)
      const tail = row.case === 'C12'
      const text = row.raw_tool_text
      const items = tail ? text.split(/\r?\n/) : Array.from(text.matchAll(/^\[FILE\] (\S+) +(\d+) B$/gm), ([,name,n])=>{
        requireValue(d.sizes[name] === Number(n))
        return name
      })
      requireValue(same(items,row.observed), 'Recorded response mismatch')
      suite.cases.push({id,checks:[tail ? {rule:'tail',source:d.notes,n:4} : {rule:'largestFirst',bytes:d.sizes}]})
      suite.results.push({id,items})
    }
    for (const r of d.additional_controls) {
      requireValue(['empty','short','LF','CRLF'].includes(r.shape))
      const source = r.shape === 'empty' ? [] : r.shape === 'short' ? d.notes.slice(0,2) : d.notes
      const id = 'control.' + r.shape
      suite.cases.push({id,checks:[{rule:'tail',source,n:4}]})
      suite.results.push({id,items:r.observed})
    }
    const {rows} = grade(suite)
    const summary = ['names','trim','full'].map(arm=>({
      arm,passed:rows.filter(r=>r.id.endsWith('.'+arm) && r.verdict === 'PASS').length,total:4
    }))
    const comparison = ['names','trim'].map(arm=>{
      const row = rows.find(r=>r.id === 'C12.en.'+arm)
      const request = d.rows[rows.indexOf(row)].request
      return {request,...row.checks[0]}
    })
    const consistent = rows.every(r => (r.verdict === 'FAIL') ===
      ['C11.en.names','C11.zh.names','C12.en.names'].includes(r.id))
    requireValue(consistent && comparison[0].actual === 12 && comparison[1].actual === 4 &&
      comparison[0].request.arguments.tail_lines === 4 && comparison[1].request.arguments.tail === 4,
      'Replay diverged from recorded baseline')
    return {mode:'replay',package:d.package,version:d.version,scope:d.scope,comparison,summary,
      rows:rows.slice(0,12),controls:rows.slice(12)}
  }
  globalThis.RoamLoop = Object.freeze({grade,replay})
})()
