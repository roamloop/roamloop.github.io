"use strict";
(() => {
  const $=id=>document.getElementById(id);
  const {search,importCatalog,validateArguments,evaluate}=globalThis.CapabilityDesk;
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
  const names={layout:"Reading order",offline:"Network",kind:"Tool type",input_kind:"Input",max_cost:"External cost",read_only:"Access"};
  
  const words=new Map(Object.entries({"原始顺序": "Original order", "逐行读取": "Row order", "按栏读取": "Column order", "沿用 Poppler 输出的词序，不重排坐标。": "Keep the word order from Poppler without sorting by position.", "读完一行的左右两项，再移到下一行。": "Read both IDs on each line from left to right, then move down.", "找出两栏间的空隙，先读完左栏，再读右栏。": "Find the gap between columns. Read the entire left column first, then the right.", "名称完全相同": "Exact name or ID", "调用方式不同": "Different tool type", "只能联网使用": "Needs a network connection", "不符合只读要求": "Does not meet the read-only requirement", "费用超过上限": "Over the cost limit", "图片页没有文字层，这条路径不含 OCR": "Image pages need OCR, which this method lacks", "输入类型不符": "Incompatible input type", "仅能提取 PDF 编号并检查顺序": "Only extracts PDF IDs and checks their order", "与指定的工具名不同": "Different tool name or ID", "没有匹配任务的词": "No matching terms", "说明未提及要求的操作": "The description omits the requested action", "请指定先读左栏还是逐行读，再比较结果": "Choose a reading order to compare results", "只有工具说明，尚无同条件实测": "This match is based on the catalog alone", "只有一个样本，请换一个来源复测": "Only one sample. Retest with another source", "目录还有下一页，本次仅比较已导入的工具": "Partial catalog. Only imported tools were compared", "用一页带文字的 PDF 和每行一个编号的答案复测。": "Retest with a one-page text PDF and an answer file with one ID per line.", "先填入一组虚构参数并检查格式，再用已知答案验证工具选择。": "Try sample arguments, then test the choice against a known answer.", "任务应为 4096 字符以内的文字": "Enter a task of up to 4,096 characters.", "条件应为 JSON 对象": "Provide the filters as a JSON object.", "请提供 1 到 200 条选择测试": "Provide 1 to 200 tests in a JSON array.", "每条测试需要 expected 工具名、ID 或 null": "Each test needs an expected tool name, ID or null."}));
  const glosses=new Map(Object.entries({"只读查询订单状态": "Look up order status with read-only access", "离线查商品库存": "Check product stock offline", "查库存": "Check stock", "本地 CSV 去重": "Remove duplicate CSV rows locally", "合并 CSV": "Merge CSV files", "翻译波兰语": "Translate Polish", "离线，双栏编号先左后右": "Read both columns of IDs offline, left column first", "离线，双栏编号按行读": "Read both columns of IDs offline, row by row"}));
  const labelFor=text=>words.get(text) ?? text;
  const namesOf=t=>pdf?labelFor(t.title):t.name;
  const toolType=kind=>kind==="openapi"?"OpenAPI":kind.toUpperCase();
  const taskLabel=(task,original)=>original && glosses.has(task)?task+" ("+glosses.get(task)+")":task;
  const examples=["Read PDF IDs by column offline","Read PDF IDs by row","Get order status (read-only)"];
  function diagnostic(text){
    for(const [source,english] of [["未知条件 ","Unknown filter "],["条件值无效 ","Invalid value for "]])
      if(text.startsWith(source))return english+text.slice(source.length);
    return labelFor(text);
  }
  function explain(t,start=0){
    return t.reasons.slice(start).map(s=>{
      if(s.startsWith("相同顺序的样本通过 "))return "Pages in the requested order · "+t.passed+"/"+t.total;
      if(s.startsWith("待确认")){
        const fields={offline:"offline use",read_only:"read-only access",cost:"cost",input_kind:"input type"};
        return "Check "+t.unknown.map(k=>fields[k]).join(", ");
      }
      return labelFor(s);
    }).join(". ")+".";
  }

  const money=t=>t.cost===null?"Cost unknown":t.cost===0?"No external fee":"$"+t.cost+" per use";
  const stringify=v=>v!=null && v!==false?String(v):"";
  let pdf=true, catalog=testExamples(), builtin=true, latest=null, changes={}, testResult=null, limit=12, revision=0;
  $("brand").textContent=document.title;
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
    $("heading").textContent=pdf?"Read PDF IDs by column or by row?":"Which tool fits your task?";
    $("intro").textContent=pdf?"Choose a reading order to compare three local methods on the same sample PDFs.":
      (builtin?"Sample catalog":"Imported catalog")+" · "+catalog.length+(catalog.length===1?" tool. ":" tools. ")+"Search names, descriptions and parameters. No tools run.";
    $("quick").replaceChildren();
    if(!pdf){
      $("quick").append(make("span",builtin?"Try":"Find by name"));
      for(const label of builtin?[examples[2],"Get product stock","Deduplicate CSV offline"]:catalog.slice(0,3).map(t=>t.name)) $("quick").append(starter(false,label));
    }
    $("footer").textContent=pdf?"Local tests on sample PDFs. Costs exclude hardware.":"Check pricing and permissions with the tool provider.";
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
    $("orderfield").hidden=!pdf && !latest.clarify.includes("layout") && !c.layout;
    for(const field of controls){
      const control=$(field), raw=stringify(c[field]);
      control.querySelector('option[value="?"]')?.remove();
      if(raw && !Array.from(control.options).some(o=>o.value===raw)) control.add(new Option("$"+raw,raw));
      if(latest.clarify.includes(field)){
        const choice=new Option("Choose…","?");
        choice.disabled=true;
        choice.hidden=true;
        control.add(choice);
        control.value="?";
      } else control.value=raw;
    }
    $("delta").hidden=true;
    if(key && previous && task===previous.task){
      const prior=new Map(previous.candidates.map(t=>[t.id,t.rank]));
      const current=new Map(latest.candidates.map(t=>[t.id,t.rank]));
      const combined=new Map([...previous.candidates,...latest.candidates].map(t=>[t.id,t]));
      const moved=[...combined.values()].filter(t=>prior.get(t.id)!==current.get(t.id));
      $("delta").textContent=names[key]+" changed. "+(moved.length?moved.slice(0,4).map(t=>namesOf(t)+" "+(prior.get(t.id)??"excluded")+" → "+(current.get(t.id)??"excluded")).join(", ")+(moved.length>4?" ("+moved.length+" changes)":""):"Rankings stayed the same.");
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
    $("exclusions").querySelector("summary").textContent="Why tools were excluded ("+r.excluded.length+")";
    for(const x of r.excluded) $("reasons").append(make("p",namesOf(x)+" · "+x.reasons.map(labelFor).join(" · ")));
    $("resultTitle").textContent=({empty:"Enter a task",clarify:"Conflicting requirements",no_match:"No matching tools",matched:"Sample results",trial:count===1?"1 tool to try":count+" tools to try"})[r.status];
    const best=r.candidates.filter(t=>t.rank===1);
    const image=pdf && r.constraints.input_kind==="image";
    const first=best.length===1?namesOf(best[0]):best.map(namesOf).join(" and ")+" tied and each";
    $("note").textContent=({
      empty:"Try a sample task below.",
      clarify:"Choose a value above for "+r.clarify.map(k=>names[k]).join(", ")+". Other filters will stay in place.",
      no_match:image?"None of these methods includes OCR. Run text recognition first, then check the order on one page.":pdf?"Use a text PDF and specify an order, such as by row.":"Try an exact tool name, change the filters or import another catalog.",
      matched:first+" passed "+best[0]?.passed+"/"+best[0]?.total+" pages. The sample is small. Test one page before using a new layout.",
      trial:pdf?"Choose a reading order to compare the methods on the same pages.":"Matches use catalog details only. Check any missing information before you choose."
    })[r.status];
    if(r.status==="empty") $("cards").append(starter(pdf,pdf?examples[0]:builtin?examples[2]:catalog[0].name));
    for(const t of r.candidates.slice(0,limit)){
      const picked=t.rank===1 && t.state==="verified";
      const el=make("article","",picked?"picked":"");
      const peers=r.candidates.filter(other=>other.rank===t.rank).length;
      el.append(make("span",(peers>1?"Tied at #":"#")+t.rank+(!pdf?" · "+toolType(t.kind):""),"rank"),make("h3",namesOf(t)));
      if(pdf){
        const row=make("div","","line");
        row.append(make("span",t.total?t.passed+" / "+t.total:"Untested","stat"),make("span",t.total?"pages in order":"Choose a reading order","hint"));
        el.append(row,make("p",labelFor(t.description),"descr"),make("p",t.total?"Average "+t.mean_ms.toFixed(1)+" ms · "+money(t):money(t),"hint"));
      } else {
        el.append(make("p",t.description||"No description","descr"));
        if(t.unknown.length || t.partial) el.append(make("p",explain(t,1),"warning"));
        el.append(make("p",(t.required.length?"Requires "+t.required.join(", "):"No required arguments")+" · "+money(t),"hint"));
      }
      el.append(action(pdf?(t.total?"Inspect PDF samples":"How to retest"):"Inspect match and inputs",()=>show(t),picked?"solid":""));
      $("cards").append(el);
    }
  }
  function show(t){
    const detail=$("detail");
    $("detailTitle").textContent=namesOf(t);
    $("details").classList.toggle("long-title",namesOf(t).length>60);
    detail.replaceChildren(make("p",explain(t)),make("p",(t.version||"Unknown version")+" · "+money(t)));
    if(pdf && t.total){
      detail.append(make("p",t.date+" · "+t.environment+" · Synthetic PDFs. Every ID must appear in the expected order, including repeats."));
      detail.append(make("p","The 95% Wilson interval for the pass rate is about "+t.interval.map(x=>Math.round(x*100)+"%").join(" to ")+". Treat this as an estimate given the small sample."));
      const pick=make("select"), label=make("label","Sample page"), area=make("div");
      t.evidence.forEach((e,i)=>pick.add(new Option(e.source+".pdf · "+(e.pass?"Pass":"Out of order"),i)));
      label.append(pick);
      detail.append(label,area);
      function inspect(){
        const e=t.evidence[Number(pick.value)], index=e.expected.findIndex((x,i)=>e.actual[i]!==x);
        area.replaceChildren(make("h3",e.pass?"All IDs are in order":"First mismatch at position "+(index+1)),
          make("p","Expected order"),make("pre",e.expected.join("  ")),make("p","Actual order"),make("pre",e.actual.join("  ")),
          make("p","To rerun all three methods, run this command in the A10 source directory. You need Poppler and the adjacent A01 project."),make("pre",e.command));
        const a=make("a","Check your own PDF");
        a.href="../A01/en.html";
        area.append(a);
      }
      pick.onchange=inspect;
      inspect();
    } else if(pdf) detail.append(make("p",labelFor(t.trial)));
    else {
      detail.append(make("p","Match · "+t.hits.map(labelFor).join(", ")+". "+labelFor(t.trial)),make("p",(t.required.length?"Required arguments · "+t.required.join(", "):"No required arguments")));
      const schema=make("details");
      schema.append(make("summary","View argument schema"),make("pre",format(t.inputSchema)));
      const label=make("label","Sample arguments (JSON)"), input=make("textarea"), report=make("p");
      input.rows=6;
      input.spellcheck=false;
      input.id="arguments";
      input.value=format(Object.fromEntries(t.required.map(k=>[k,null])));
      label.append(input);
      report.setAttribute("role","status");
      const validate=action("Check arguments",()=>{
        try {
          const v=validateArguments(t,JSON.parse(input.value));
          report.textContent=v.valid?"Basic checks passed. The tool did not run.":[...v.errors,...(v.unchecked.length?["Unchecked rules · "+v.unchecked.join(", ")]:[])].join(". ");
        } catch { report.textContent="Check your JSON syntax and the argument schema."; }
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
      if(!Array.isArray(next)||!next.length||typeof task!=="string"||!overrides||typeof overrides!=="object") throw new Error("The saved search needs a task, catalog and filters.");
    } else {
      docs.forEach((doc,i)=>{
        if(["capability-catalog/1"].includes(doc?.schema) && Array.isArray(doc.tools)) next.push(...doc.tools);
        else next.push(...importCatalog(doc,"local"+(i+1)));
      });
    }
    if(!next.length) throw new Error("The catalog needs at least one tool.");
    search(task ?? "",overrides,isPdf?null:next);
    catalog=next;
    builtin=isPdf;
    $("cases").value=isPdf?format(fixtures.cases):format([{task:next[0].name,expected:next[0].name}]);
    resetReport();
    $("importer").close();
    mode(isPdf,task,overrides);
  }
  function loadError(e){
    $("loadError").textContent=(e instanceof SyntaxError?"Invalid JSON. Check the quotes and commas.":diagnostic(e.message))+" Your catalog is unchanged.";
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
    $("loadError").textContent="Reading local files…";
    try{
      if(files.reduce((s,f)=>s+f.size,0)>4*1024*1024) throw new Error("Choose JSON files totaling up to 4 MiB.");
      const docs=await Promise.all(files.map(async f=>JSON.parse(await f.text())));
      if(id===revision) apply(docs);
    } catch(err){if(id===revision)loadError(err);}
    finally {e.target.value="";}
  };
  $("importer").onclose=()=>{revision++;$("paste").value="";};
  for(const b of document.querySelectorAll(".close"))b.onclick=()=>b.closest("dialog").close();
  for(const k of ["mcp","openapi","cli"]) $("formats").append(make("h3",toolType(k)),make("pre",format(fixtures[k])));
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
      report.append(make("h3","Tests passed · "+testResult.passed+"/"+testResult.total+" · No tools ran."));
      const originals=builtin && $("cases").value===format(fixtures.cases);
      for(const row of testResult.rows) report.append(make("p",(row.pass?"Pass":"Review")+" · "+taskLabel(row.task,originals)+" → "+(row.leaders.join(", ")||"no match")+" (expected "+(row.expected??"no match")+")",row.pass?"":"warning"));
      $("saveTest").disabled=false;
    } catch(e){report.textContent=e instanceof SyntaxError?"Enter a valid JSON array. Check the quotes and commas.":diagnostic(e.message);}
  };
  $("saveTest").onclick=()=>download("selection.json",testResult);
  function comparison(){
    const model=fixtures.model;
    const info=$("experiment");
    const result=evaluate(fixtures.cases,testExamples());
    const {catalog:tools,pdf:pages}=model.summary;
    const sources={local_weights:"Local weights",local_server:"Local model server",official:"Official endpoint",third_party_compatible:"Third-party endpoint"};
    const error=model.observed.find(row=>!row.passed);
    info.append(make("h3","Two ways to choose from the same catalog"),
      make("p","Local rules matched the expected choice in "+result.passed+"/"+result.total+" cases. The model chose independently and matched in "+tools.passed+"/"+tools.observed+" cases. The tests checked choices without running any catalog tools."));
    if(error?.label==="a10-v1-03" && error.answer==="get_order_status")info.append(make("p","“"+error.task+"” asks for an offline stock check. No tool fits because the stock service needs a network connection. The model picked "+error.answer+", which only looks up order status.","warning"));
    info.append(make("p","On two additional PDFs held out for testing, the model’s choices passed "+pages.passed+"/"+pages.observed+" pages. Choosing directly by reading order also worked on both."),
      make("p","Source · "+sources[model.source]+" · "+model.model_requested+" · Returned name · "+(model.model_returned??"unavailable")+" · Identity status · "+(model.identity_status??"unknown"),"hint"));
    const list=make("details");
    list.append(make("summary","Review all 10 choices and original prompts"));
    for(const row of model.observed)list.append(make("p",(row.passed?"Pass":"Incorrect")+" · "+taskLabel(row.task,true)+" → "+row.answer+" (expected "+row.expected.join(" or ")+")",row.passed?"":"warning"));
    info.append(list);
  }
  comparison();
  restore();
  mode(true);
})();
