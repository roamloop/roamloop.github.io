"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const {search,importCatalog,validateArguments,evaluate,examples}=globalThis.CapabilityDesk;
  const fixtures=globalThis.CapabilityDeskExamples;
  const make=(tag,text="",cls="")=>{
    const node=document.createElement(tag);
    node.textContent=text;
    if(cls) node.className=cls;
    return node;
  };
  const action=(text,fn,cls="")=>{
    const button=make("button",text,cls);
    button.type="button";
    button.onclick=fn;
    return button;
  };
  const format=value=>JSON.stringify(value,null,2);
  const testExamples=()=>["mcp","openapi","cli"].flatMap(k=>importCatalog(fixtures[k],k));
  const controls=["input_kind","layout","kind","offline","max_cost","read_only"];
  const names={layout:"阅读顺序",offline:"联网条件",kind:"工具类型",input_kind:"输入资料",max_cost:"外部费用",read_only:"操作权限"};
  const namesOf=t=>t.title||t.name;
  const money=t=>t.cost===null?"费用未知":t.cost===0?"外部费用为零":"每次 $"+t.cost;
  const stringify=v=>v!=null && v!==false?String(v):"";
  let pdf=true, catalog=testExamples(), builtin=true, latest=null, changes={}, testResult=null, limit=12, revision=0;
  document.title=$("brand").textContent=globalThis.ToolFinderConfig.name;
  function download(filename,data){
    const a=make("a");
    a.download=filename;
    a.href=URL.createObjectURL(new Blob([format(data)+"\n"],{type:"application/json"}));
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  function resetReport(){
    testResult=null;
    $("saveTest").disabled=true;
    $("caseReport").replaceChildren();
  }
  function starter(kind,task){
    return action(task,()=>{if(kind!==pdf) mode(kind);$("task").value=task;find();},"text");
  }
  function mode(isPdf,task,overrides={}){
    pdf=isPdf;
    $("pdf").setAttribute("aria-pressed",String(pdf));
    $("tools").setAttribute("aria-pressed",String(!pdf));
    $("orderfield").hidden=!pdf;
    $("kindfield").hidden=$("readfield").hidden=$("quick").hidden=$("suite").hidden=pdf;
    $("filters").classList.toggle("catalog",!pdf);
    $("heading").textContent=pdf?"两栏编号，先读哪一栏？":"哪种工具能完成这项任务？";
    $("intro").textContent=pdf?"写下阅读顺序，比较三种本地方法在同一批 PDF 上的结果。":
      (builtin?"示例目录":"已导入的目录")+"有 "+catalog.length+" 项。按名称、描述和参数查找，只检查选择，不调用工具。";
    $("quick").replaceChildren();
    if(!pdf){
      $("quick").append(make("span",builtin?"试试":"按名称查找"));
      for(const label of builtin?["只读查询订单状态","查商品库存","离线 CSV 去重"]:catalog.slice(0,3).map(t=>t.name)) $("quick").append(starter(false,label));
    }
    $("footer").textContent=pdf?"内置样本由本地软件实测，未计设备成本。":"导入内容仅用作工具说明，价格与权限仍需核实。";
    $("task").value=task ?? (pdf?examples[0]:builtin?examples[2]:catalog[0]?.name??"");
    latest=null;
    changes=overrides;
    find(false);
  }
  function find(fresh=true,key=null){
    if(fresh) changes={};
    const previous=latest;
    const task=$("task").value;
    if(previous && task!==previous.task && key) changes={[key]:changes[key]};
    latest=search(task,changes,pdf?null:catalog);
    const c=latest.constraints;
    for(const field of controls){
      const control=$(field), raw=stringify(c[field]);
      if(raw && !Array.from(control.options).some(o=>o.value===raw)) control.add(new Option("$"+raw,raw));
      control.value=raw;
    }
    $("delta").hidden=true;
    if(key && previous && task===previous.task){
      const prior=new Map(previous.candidates.map(t=>[t.id,t.rank]));
      const current=new Map(latest.candidates.map(t=>[t.id,t.rank]));
      const combined=new Map([...previous.candidates,...latest.candidates].map(t=>[t.id,t]));
      const moved=[...combined.values()].filter(t=>prior.get(t.id)!==current.get(t.id));
      $("delta").textContent=names[key]+"已变更。"+(moved.length?moved.slice(0,4).map(t=>namesOf(t)+" "+(prior.get(t.id)??"未入选")+" → "+(current.get(t.id)??"未入选")).join("，")+(moved.length>4?" 等 "+moved.length+" 项":""):"名次未变。");
      $("delta").hidden=false;
    }
    limit=12;
    render();
  }
  function render(){
    const r=latest, count=r.candidates.length;
    $("cards").replaceChildren();
    $("more").hidden=count<=limit;
    $("exclusions").hidden=!r.excluded.length;
    $("exclusions").open=!count && !!r.excluded.length;
    $("reasons").replaceChildren();
    $("exclusions").querySelector("summary").textContent="排除 "+r.excluded.length+" 项，查看原因";
    for(const x of r.excluded) $("reasons").append(make("p",namesOf(x)+" · "+x.reasons.join("，")));
    $("resultTitle").textContent=({empty:"先写下想完成的事",clarify:"有条件相互冲突",no_match:"没有合适的工具",matched:"同条件实测",trial:"待试工具 · "+count+" 项"})[r.status];
    const best=r.candidates.filter(t=>t.rank===1);
    const image=pdf && r.constraints.input_kind==="image";
    const first=best.length===1?namesOf(best[0]):best.map(namesOf).join("、")+"并列";
    $("note").textContent=({
      empty:"可以直接选择一条示例。",
      clarify:"请在上方确认"+r.clarify.map(k=>names[k]).join("、")+"，其余条件会保留。",
      no_match:image?"这三种方法都没有 OCR。请先识别文字，再用一页样本校验顺序。":"试试工具的准确名称、调整条件，或导入其他目录。",
      matched:first+"通过 "+best[0]?.passed+"/"+best[0]?.total+" 页。样本量小，换模板后请先复测一页。",
      trial:pdf?"先选定阅读顺序，再比较同一批样本。":"当前仅按工具说明匹配。未确认的硬条件会另行标出。"
    })[r.status];
    if(r.status==="empty") $("cards").append(starter(pdf,pdf?examples[0]:builtin?examples[2]:catalog[0].name));
    for(const t of r.candidates.slice(0,limit)){
      const picked=t.rank===1 && t.state==="verified";
      const el=make("article","",picked?"picked":"");
      const peers=r.candidates.filter(other=>other.rank===t.rank).length;
      el.append(make("span",(peers>1?"并列第 ":"第 ")+t.rank+" 位"+(!pdf?" · "+t.kind.toUpperCase():""),"rank"),make("h3",namesOf(t)));
      if(pdf){
        const row=make("div","","line");
        row.append(make("span",t.total?t.passed+" / "+t.total:"待试","stat"),make("span",t.total?"页顺序正确":"需要阅读顺序","hint"));
        el.append(row,make("p",t.description,"descr"),make("p",t.total?"平均 "+t.mean_ms.toFixed(1)+" 毫秒 · "+money(t):money(t),"hint"));
      } else {
        el.append(make("p",t.description||"无说明","descr"));
        if(t.unknown.length || t.partial) el.append(make("p",t.reasons.slice(1).join("。"),"warning"));
        el.append(make("p","必填 "+(t.required.join("、")||"无")+" · "+money(t),"hint"));
      }
      el.append(action(pdf?"看样本与复测命令":"检查参数与匹配词",()=>show(t),picked?"solid":""));
      $("cards").append(el);
    }
  }
  function show(t){
    const detail=$("detail");
    $("detailTitle").textContent=namesOf(t);
    detail.replaceChildren(make("p",t.reasons.join("。")),make("p",(t.version||"版本未知")+" · "+money(t)));
    if(pdf && t.total){
      detail.append(make("p",t.date+" · "+t.environment+" · 合成 PDF。按顺序完全一致计分，重复编号也须保留。"));
      detail.append(make("p","通过率的 95% Wilson 区间约为 "+t.interval.map(x=>Math.round(x*100)+"%").join(" 到 ")+"。页数很少，区间只作参考。"));
      const pick=make("select"), label=make("label","对照样本"), area=make("div");
      t.evidence.forEach((e,i)=>pick.add(new Option(e.source+".pdf · "+(e.pass?"通过":"错序"),i)));
      label.append(pick);
      detail.append(label,area);
      function inspect(){
        const e=t.evidence[Number(pick.value)], index=e.expected.findIndex((x,i)=>e.actual[i]!==x);
        area.replaceChildren(make("h3",e.pass?"全部编号顺序一致":"第 "+(index+1)+" 个编号开始错位"),
          make("p","期望顺序"),make("pre",e.expected.join("  ")),make("p","实际顺序"),make("pre",e.actual.join("  ")),
          make("p","在本目录运行，查看三种方法的原始结果。需要相邻的 A01 和 Poppler。"),make("pre",e.command));
        const a=make("a","在 PDF 比较页检查自己的文件");
        a.href="../A01/index.html";
        area.append(a);
      }
      pick.onchange=inspect;
      inspect();
    } else if(pdf) detail.append(make("p",t.trial));
    else {
      detail.append(make("p","匹配词 "+t.hits.join("、")+"。"+t.trial),make("p","必填参数 "+(t.required.join("、")||"无")));
      const schema=make("details");
      schema.append(make("summary","查看参数定义"),make("pre",format(t.inputSchema)));
      const label=make("label","测试参数 JSON"), input=make("textarea"), report=make("p");
      input.rows=6;
      input.spellcheck=false;
      input.id="arguments";
      input.value=format(Object.fromEntries(t.required.map(k=>[k,null])));
      label.append(input);
      report.setAttribute("role","status");
      const validate=action("检查参数",()=>{
        try {
          const v=validateArguments(t,JSON.parse(input.value));
          report.textContent=v.valid?"已通过本地基础检查，未执行工具。":v.errors.join("。")+(v.unchecked.length?" 部分规则未检查 "+v.unchecked.join("、"):"");
        } catch { report.textContent="无法检查，请核对 JSON 语法和参数定义。"; }
      },"solid");
      detail.append(schema,label,validate,report);
    }
    $("details").showModal();
    $("details").scrollTop=0;
  }
  function apply(docs){
    let next=[],task,overrides={},isPdf=false;
    if(docs.length===1 && docs[0]?.schema==="tool-search/1"){
      const doc=docs[0];
      isPdf=doc.catalog===null;
      next=isPdf?testExamples():doc.catalog;
      task=doc.task;
      overrides=doc.overrides;
      if(!Array.isArray(next)||!next.length||typeof task!=="string"||!overrides||typeof overrides!=="object") throw new Error("保存的结果缺少任务、目录或条件");
    } else {
      docs.forEach((doc,i)=>{
        if(["capability-catalog/1"].includes(doc?.schema) && Array.isArray(doc.tools)) next.push(...doc.tools);
        else next.push(...importCatalog(doc,"local"+(i+1)));
      });
    }
    search(task ?? "",overrides,isPdf?null:next);
    catalog=next;
    builtin=isPdf;
    $("cases").value=isPdf?format(fixtures.cases):format([{task:next[0].name,expected:next[0].name}]);
    resetReport();
    $("importer").close();
    mode(isPdf,task,overrides);
  }
  function loadError(e){
    $("loadError").textContent=(e instanceof SyntaxError?"文件不是有效的 JSON，请检查引号和逗号。":e.message)+" 原目录已保留。";
  }
  $("manage").onclick=()=>{
    $("loadError").textContent="";
    $("files").value="";
    $("importer").showModal();
  };
  $("apply").onclick=()=>{try {apply([JSON.parse($("paste").value)]);} catch(e){loadError(e);}};
  $("files").onchange=async e=>{
    const files=[...e.target.files], id=++revision;
    if(!files.length)return;
    $("loadError").textContent="正在读取本地文件…";
    try{
      if(files.reduce((s,f)=>s+f.size,0)>4*1024*1024) throw new Error("请选择总计 4 MiB 以内的 JSON 文件。");
      const docs=await Promise.all(files.map(async f=>JSON.parse(await f.text())));
      if(id===revision) apply(docs);
    } catch(err){if(id===revision)loadError(err);}
    finally {e.target.value="";}
  };
  $("importer").onclose=()=>{revision++;$("paste").value="";};
  for(const b of document.querySelectorAll(".close"))b.onclick=()=>b.closest("dialog").close();
  for(const k of ["mcp","openapi","cli"]) $("formats").append(make("h3",k.toUpperCase()),make("pre",format(fixtures[k])));
  function restore(){
    catalog=testExamples();
    builtin=true;
    $("cases").value=format(fixtures.cases);
    resetReport();
    $("suite").open=false;
  }
  $("sample").onclick=()=>{restore();$("importer").close();mode(false);};
  $("reset").onclick=()=>{restore();mode(true);};
  $("tools").onclick=()=>mode(false);
  $("pdf").onclick=()=>mode(true);
  $("searchform").onsubmit=e=>{e.preventDefault(); find($("task").value!==latest.task);};
  for(const k of controls) $(k).onchange=()=>{
    const v=$(k).value;
    changes[k]=v===""?null:v==="true"?true:k==="max_cost"?Number(v):v;
    find(false,k);
  };
  $("more").onclick=()=>{limit+=12;render();};
  $("export").onclick=()=>{
    if($("task").value!==latest.task) find();
    const data={schema:"tool-search/1",task:latest.task,overrides:changes,catalog:pdf?null:catalog,result:latest};
    download("tool-search.json",data);
  };
  $("cases").oninput=resetReport;
  $("run").onclick=()=>{
    resetReport();
    const report=$("caseReport");
    try {
      testResult=evaluate(JSON.parse($("cases").value),catalog);
      report.append(make("h3","选择符合预期 "+testResult.passed+"/"+testResult.total+"，未执行工具"));
      for(const row of testResult.rows) report.append(make("p",(row.pass?"通过":"复查")+" · "+row.task+" → "+(row.leaders.join("、")||"未匹配")+"（期望 "+(row.expected??"未匹配")+"）",row.pass?"":"warning"));
      $("saveTest").disabled=false;
    } catch(e){report.textContent=e instanceof SyntaxError?"测试不是有效的 JSON 数组，请检查引号和逗号。":e.message;}
  };
  $("saveTest").onclick=()=>download("selection.json",testResult);
  function comparison(){
    const model=fixtures.model;
    const info=$("experiment");
    const result=evaluate(fixtures.cases,testExamples());
    const {catalog:tools,pdf:pages}=model.summary;
    const sources={local_weights:"本地权重",local_server:"本地模型服务",official:"官方端点",third_party_compatible:"第三方兼容端点"};
    const error=model.observed.find(row=>!row.passed);
    info.append(make("h3","同一份示例目录，两种选法"),
      make("p","本地规则符合预期 "+result.passed+"/"+result.total+" 次。模型独立选择符合预期 "+tools.passed+"/"+tools.observed+" 次。这组样例只检查选择，不执行目录中的工具。"));
    if(error?.label==="a10-v1-03" && error.answer==="get_order_status")info.append(make("p","“"+error.task+"”应返回无合适工具。模型选了 "+error.answer+"，它能查订单状态，查不到库存。示例中的库存服务需要联网。","warning"));
    info.append(make("p","另外两张留出的 PDF，模型选中的方法通过 "+pages.passed+"/"+pages.observed+" 页。直接按指定的阅读顺序选方法也通过了两页。"),
      make("p","来源 "+sources[model.source]+" · "+model.model_requested+" · 返回名称 "+(model.model_returned??"未提供")+" · 身份状态 "+(model.identity_status??"未知"),"hint"));
    const list=make("details");
    list.append(make("summary","逐条核对 10 次选择"));
    for(const row of model.observed)list.append(make("p",(row.passed?"通过":"选错")+" · "+row.task+" → "+row.answer+"（期望 "+row.expected.join(" 或 ")+"）",row.passed?"":"warning"));
    info.append(list);
  }
  comparison();
  restore();
  mode(true);
})();
