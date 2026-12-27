/* Standalone, offline evaluator. Node >= 20 or a current browser. */
(function (host) {
  "use strict";
  const kinds = ["buyer", "help", "seller", "experiment", "report", "unknown"];
  const token = /^[A-Za-z0-9_-]{1,48}$/;
  const short = /^[A-Za-z0-9._+ -]{1,48}$/;
  const amount = v => v == null || (Number.isSafeInteger(v) && v >= 0);
  const check = (ok, reason) => { if (!ok) throw new Error(reason); };
  const obj = x => x !== null && typeof x === "object" && !Array.isArray(x);
  const date = () => new Date().toISOString().slice(0,10);

  // JSON.parse accepts repeated object keys. Reject ambiguous or unsafe input up front.
  function read(source) {
    check(typeof source==="string" && source.length <= 512000, "JSON 文件超过 512000 字符。请缩小输入。");
    const text = source.replace(/^\uFEFF/,"");
    let parsed;
    try {
      parsed = JSON.parse(text, (_,v) => {
        if (typeof v==="number" && (!Number.isFinite(v) || Math.abs(v)>Number.MAX_SAFE_INTEGER)) throw new Error();
        return v;
      });
    } catch { throw new Error("JSON 无效。请检查括号、引号和数字范围。"); }
    const stack = [];
    for (const m of text.matchAll(/"(?:\\.|[^"\\])*"\s*:?|[{}[\]]/g)) {
      const t=m[0];
      if (t==="{"||t==="[") stack.push(new Set());
      if (t==="}"||t==="]") stack.pop();
      check(stack.length<=32, "JSON 嵌套过深。");
      if (t.endsWith(":")) {
        const k=JSON.parse(t.slice(0,-1)), seen=stack.at(-1);
        check(!seen.has(k) && !["__proto__","constructor","prototype"].includes(k),"JSON 字段名重复或不支持。");
        seen.add(k);
      }
    }
    return parsed;
  }
  function equal(x,y) {
    if (x===y) return true;
    if (!x || !y || typeof x!=="object" || typeof y!=="object" || Array.isArray(x)!==Array.isArray(y)) return false;
    return Object.keys(x).length===Object.keys(y).length &&
      Object.keys(x).every(k=>Object.hasOwn(y,k) && equal(x[k],y[k]));
  }
  function status(r) {
    if (!r) return "missing";
    if (r.price_fen!=null && r.budget_fen!=null && r.price_fen>r.budget_fen) return "expensive";
    if (r.error) return "error";
    if (!r.checks?.length) return "untested";
    return r.checks.every(Boolean)?"pass":r.checks.some(Boolean)?"partial":"fail";
  }
  function score(c,r) {
    check(Array.isArray(r.outputs) && r.outputs.length===c.inputs.length, "outputs 数量应为 "+c.inputs.length+"。请对照输入顺序。");
    const checks=r.outputs.map((out,i)=>equal(out,c.inputs[i].expected));
    const first=checks.indexOf(false), passed=checks.filter(Boolean).length;
    return {checks,passed,total:checks.length,first:first<0?null:first+1,status:status({...r,checks,budget_fen:c.budget_fen})};
  }
  function judge(c,r) {
    check(obj(r) && r.schema_version===1 && r.case_id===c.id,"题号或版本不符。请使用本题模板。");
    const allowed=["schema_version","case_id","tool","version","outputs","evidence","credit","price_fen"];
    check(Object.keys(r).every(k=>allowed.includes(k)),"只接受模板字段，不能自行填写通过状态。");
    for(const k of ["tool","version"]) {
      check(typeof r[k]==="string" && short.test(r[k]) && r[k].trim(), k+" 需要 1–48 位英文、数字或版本符号。");
    }
    check(r.credit==null || r.credit==="" || (typeof r.credit==="string" && token.test(r.credit)),"credit 只填代号或留空。");
    check(amount(r.price_fen),"费用须是非负整数分，未知填 null。");
    check(typeof r.evidence==="string" && /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,63}\.(json|txt|csv|diff|md)$/.test(r.evidence),
      "evidence 请填同目录内的证据文件名，例如 proof.json。");
    return score(c,r);
  }
  const empty = () => ({schema_version:1,reports:[],signals:[],merges:[],next:1});
  function submit(s,c,r) {
    judge(c,r);
    check(!s.reports.some(z=>equal(z.answer,r)),"已收录相同结果，无需重复保存。");
    const item={id:"submission-"+s.next++,answer:structuredClone(r),created:date(),reviewed:null};
    s.reports.push(item);
    return item;
  }
  function review(s,c,id,replication) {
    const item=s.reports.find(x=>x.id===id);
    check(item && !item.reviewed,"找不到待复核记录。");
    judge(c,replication);
    check(equal(item.answer.outputs,replication.outputs) && item.answer.tool===replication.tool &&
      item.answer.version===replication.version && item.answer.price_fen===replication.price_fen,"复跑结果、费用或版本不一致，已保留原自报。");
    item.reviewed=date();
  }
  function signal(s,x) {
    check(obj(x)&&kinds.includes(x.kind)&&typeof x.id==="string"&&token.test(x.id)&&!x.id.startsWith("submission-"),"无效的记录或分类。");
    check(!s.signals.some(z=>z.id===x.id),"记录号重复。");
    const demand=["buyer","help"].includes(x.kind);
    check(!demand || x.approved===true,"缺少分享授权，未保存。");
    for(const k of ["case_id","purpose","scope"]) check(typeof x[k]==="string"&&token.test(x[k]),"请求须有题号、目的和使用范围代号。");
    check(x.requester==null || (typeof x.requester==="string"&&token.test(x.requester)),"请求方只能用代号。");
    check(amount(x.price_fen)&&amount(x.budget_fen),"报价或预算不合法。");
    const eligible=demand && x.approved===true && x.real===true && !!x.requester;
    s.signals.push({id:x.id,kind:x.kind,case_id:x.case_id,purpose:x.purpose,scope:x.scope,
      requester:eligible?x.requester:null,eligible,budget_fen:demand?(x.budget_fen??null):null,
      price_fen:x.kind==="seller"?(x.price_fen??null):null});
  }
  function merge(s,from,to) {
    const [a,b]=[from,to].map(id=>s.signals.find(x=>x.id===id && x.eligible));
    check(a&&b&&from!==to&&["scope","case_id","budget_fen","kind"].every(k=>a[k]===b[k]),"范围、预算、题号或类型不同，请保留分支。");
    check(!s.merges.some(m=>m.includes(from)||m[0]===to),"请先拆开原合并。");
    s.merges.push([from,to]);
  }
  function split(s,id) {
    s.merges=s.merges.filter(m=>m[0]!==id);
  }
  function withdraw(s,id) {
    check(s.signals.some(x=>x.id===id)||s.reports.some(x=>x.id===id),"记录不存在。");
    s.signals=s.signals.filter(x=>x.id!==id);
    s.reports=s.reports.filter(x=>x.id!==id);
    s.merges=s.merges.filter(m=>!m.includes(id));
  }
  function publicSignals(s,id=null) {
    const eligible=s.signals.filter(x=>x.eligible && (!id||x.case_id===id));
    const groups=new Map();
    for (const x of eligible) {
      const target=s.merges.find(m=>m[0]===x.id)?.[1];
      const {purpose,kind,case_id,scope,budget_fen}=eligible.find(y=>y.id===target)||x;
      const key=JSON.stringify({case_id,purpose,scope,kind,budget_fen});
      if(!groups.has(key)) groups.set(key,new Set());
      groups.get(key).add(x.requester);
    }
    return {requesters:new Set(eligible.map(x=>x.requester)).size,
      groups:Array.from(groups,([k,v])=>({...JSON.parse(k),requesters:v.size}))};
  }
  function summary(c,s=empty()) {
    const base=c.attempts.map(r=>({...r,...score(c,r),date:c.checked}));
    const history=[], pending=[];
    for(const item of s.reports.filter(x=>x.answer.case_id===c.id)){
      const r={...item.answer,...judge(c,item.answer),id:item.id,date:item.reviewed||item.created};
      (item.reviewed?history:pending).push(r);
    }
    const latest=new Map();
    for (const r of history) latest.set(r.tool,r);
    const current=base.concat([...latest.values()]);
    const passed=current.filter(r=>r.status==="pass");
    const allPass=base.concat(history).filter(r=>r.status==="pass");
    const checks=current.flatMap(r=>r.checks);
    const state=["pass","partial","fail","error","expensive","untested"].find(key=>current.some(r=>r.status===key))||"missing";
    return {base,history,pending,current,status:state,checks:checks.length,failed:checks.filter(x=>!x).length,
      passed:passed.length,reopened:!passed.length&&allPass.length>0,
      lastSuccess:allPass.map(r=>r.date).sort().at(-1)||null,requesters:publicSignals(s,c.id).requesters};
  }
  function template(c) {
    return {schema_version:1,case_id:c.id,tool:"my-tool",version:"1",credit:"",price_fen:null,evidence:"proof.json",outputs:c.inputs.map(()=>null)};
  }
  function importB05(s,p) {
    const shape=(v,keys)=>obj(v)&&equal(Object.keys(v).sort(),keys.slice().sort());
    const goodID=id=>typeof id==="string" && /^[a-f0-9]{24}$/.test(id);
    check(shape(p,["project_id","schema_version","events","withdrawn"]) && p.project_id==="B05" &&
      p.schema_version===1 && Array.isArray(p.events) && Array.isArray(p.withdrawn),"Expected B05 v1 JSON / 请选择 B05 v1 文件。");
    const old=s.b05||{events:[],withdrawn:[]};
    const rows=new Map(old.events.map(r=>[r.id,r]));
    const removed=new Set(old.withdrawn);
    for(const id of p.withdrawn){
      check(goodID(id),"Invalid B05 withdrawal / 撤回代号无效。");
      removed.add(id);rows.delete(id);
    }
    for(const r of p.events){
      check(shape(r,["id","kind","stage","outcome","case_id"]) && goodID(r.id) &&
        ["simulated","observed","reported"].includes(r.kind) &&
        ["entry","format","save","none","unknown"].includes(r.stage) &&
        ["completed","abandoned","closed","fault","lost"].includes(r.outcome) &&
        ["export-A","export-B"].includes(r.case_id),
        "Unsupported B05 fields / 记录含未允许字段。请重新导出匿名文件。");
      if(removed.has(r.id)) continue;
      check(!rows.has(r.id)||equal(rows.get(r.id),r),"B05 ID conflict / 同一代号有冲突。本次导入已取消。");
      rows.set(r.id,{...r});
    }
    check(rows.size+removed.size<=6000,"B05 limit is 6000 IDs. Nothing changed. / 最多保留 6000 个代号。本次未写入。");
    const b05={events:[...rows.values()],withdrawn:[...removed]};
    check(JSON.stringify({...s,b05}).length<=512000,"Local history would exceed 512000 characters. Nothing changed. / 合并后超过 512000 个字符。原记录已保留。");
    s.b05=b05;
    return summarizeB05(s);
  }
  function summarizeB05(s) {
    const counts=new Map(), records=s.b05?.events||[];
    for(const {case_id,kind,stage,outcome} of records) {
      const key=JSON.stringify({case_id,kind,stage,outcome});
      counts.set(key,(counts.get(key)||0)+1);
    }
    return {records:records.length,groups:Array.from(counts,([k,count])=>({...JSON.parse(k),count})),requesters:0};
  }
  const api={importB05,summarizeB05,read,equal,status,score,judge,empty,submit,review,signal,merge,split,publicSignals,withdraw,summary,template};
  if (typeof module==="object") {
    module.exports=api;
    if(require.main===module){
      try{
        const load=p=>read(require("node:fs").readFileSync(p,"utf8"));
        const [file,solution]=process.argv.slice(2);
        if(!file||file==="--help"){console.log("node core.js case.json [answer.json]");return;}
        const c=load(file);
        if(solution){
          const result=judge(c,load(solution));
          console.log(JSON.stringify(result));
          process.exitCode=result.status==="pass"?0:1;
        }else{
          const r=summary(c);
          for (const a of r.current) console.log(a.tool,a.passed+"/"+a.total,a.status);
          console.log(c.id,r.status);
        }
      }catch(e){console.error(e.message);process.exitCode=2;}
    }
  } else host.Counter=api;
})(globalThis);
