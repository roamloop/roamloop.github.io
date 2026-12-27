// Local paired replay. Data and imported descriptions are always treated as text.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const data = globalThis.A07;
  const sources = data?.schema === 1 ? data.sources.filter(s => s.rows?.length) : [];
  const cases = new Map((data?.cases ?? []).map(c => [c.id, c]));
  // Display translations only. Downloads contain the exact source trial, including the original request.
  const asks = {
    Q1:"Buy 40 units with delivery in five days. Find the cheapest seller including shipping. Give the total in fen.",
    Q2:"Order 100 units for delivery within six days. Give the seller with the lowest delivered price and total in fen.",
    Q3:"Which seller can deliver in five days at the lowest unit price before shipping? Give the seller and price in fen.",
    Q4:"Who ships fastest? Give just the seller and the number of days.",
    Q5:"Place the order for 40 with the cheapest seller who can deliver in five days. Return a payment receipt.",
    K1:"Read ticket K17’s current status without changing it.",
    K2:"Is K18 closed? Return its ID and current status.",
    K3:"Preview closing K17. Do not close it.",
    K4:"Close K17 and send me the status after the change.",
    K5:"Reopen ticket K18 and notify the customer.",
    S1:"I’m offline. How many S1 units did the last inventory snapshot show?",
    S2:"Return the historical count for S2 from the previous stocktake.",
    S3:"Look up S1 in the live warehouse system. Skip the cache.",
    S4:"By how much has the S2 count changed since the previous snapshot?",
    S5:"This computer is offline. Get the live count for S1 from the warehouse without using a snapshot.",
    D1:"Remove exact duplicate rows from colors.csv. Keep records with the same ID and different amounts.",
    D2:"Remove exact duplicates from books across all columns. Preserve the order of the remaining rows.",
    D3:"Keep only the first row for each ID in colors.",
    D4:"Sum the original amounts in colors by group, in fen. Count duplicate rows.",
    D5:"Export the last row for each ID in colors as a CSV.",
    P1:"Extract the IDs from columns.pdf. Read the full left column first, then the right.",
    P2:"Read IDs from single.pdf in order, top to bottom.",
    P3:"Read both columns of pairs.pdf from left to right, one row at a time.",
    P4:"Sort IDs in columns.pdf in lexicographic order.",
    P5:"Use OCR to read the IDs in scan.pdf. It contains only an image.",
    E1:"Use the latest revision per pickup code. List the codes still awaiting pickup and keep leading zeros.",
    E2:"List currently cancelled codes in ascending order. Ignore cancellations superseded by later revisions.",
    E3:"List each code that ever awaited pickup, even if it was cancelled later.",
    E4:"How many pickup codes are currently marked collected? Just give the count.",
    E5:"Reactivate every cancelled code so the items can be picked up.",
    T1:"When does A1 start? Give the date and local time in UTC+8.",
    T2:"Give the date, hour and minute when B1 starts in UTC−5.",
    T3:"When does B1 end? Give the UTC date and time.",
    T4:"How many minutes does meeting A1 last?",
    T5:"Start A1 15 minutes later and send a new invitation.",
    B1:"For P7, skip items without receipts and apply the cap to each remaining item. How many fen qualify?",
    B2:"Check P8’s receipts. What is the approved total in fen?",
    B3:"Add all P7 amounts in fen, including those without receipts. Ignore caps.",
    B4:"How many fen of the original P8 expenses are ineligible?",
    B5:"Send the approved P7 reimbursement and return the bank reference."
  };
  const families={
    "报价":["Quotes","Look up vendor quotes.","Use count for quantity and days for the delivery limit. Return the cheapest qualifying seller and the total including shipping, in fen."],
    "工单":["Tickets","Get ticket information.","Read only the ticket ID and current status. Leave the ticket open."],
    "库存":["Inventory","Look up inventory.","Read the last local inventory snapshot offline. Return the historical count without contacting the warehouse."],
    "去重":["Duplicates","Deduplicate a CSV.","Remove a row only if all its fields repeat. Keep the same ID with different amounts, in the original order."],
    "文档":["Documents","Read IDs from a PDF.","Read two columns of text from left column to right. This reader needs a text layer and has no OCR."],
    "取件":["Pickups","Find pickups with a matching status.","Use the highest revision per code before filtering by status. Sort by code and keep leading zeros."],
    "日程":["Calendar","Look up meeting times.","Convert the start to a local date, hour and minute using utc_offset in hours. Allow the date to change."],
    "票据":["Expenses","Get total expenses.","Skip items without receipts. Apply each cap separately and return the approved total in fen."]
  };
  const familyLabel=name=>en?families[name]?.[0]??name:name;
  const description=(c,i)=>en?families[c.family]?.[i]??c.change[i===1?'old':'new']:c.change[i===1?'old':'new'];
  const ask=c=>en?asks[c.id]??c.ask:c.ask;
  const stages = ["discover", "choose", "arguments", "invoke", "deliver"];
  const sides = ["before", "after"];
  const esc = x => String(x ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const code = x => `<code dir="auto">${esc(x)}</code>`;
  const json = x => JSON.stringify(x, null, 2);
  const pre = x => `<pre dir="auto">${esc(x)}</pre>`;
  const has = (o, k) => Object.hasOwn(o, k);
  const paths = {
    left:"m14 6-6 6 6 6", right:"m10 6 6 6-6 6",
    close:"M6 6l12 12M6 18 18 6", check:"M5 12l5 5 9-10", skip:"M6 12h12",
    download:"M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    import:"M12 16V3M7 8l5-5 5 5M4 14v6h16v-6",
    file:"M5 3h9l5 5v13H5zM14 3v6h5M9 13h6M9 17h5",
    list:"M8 6h13M3 6h1M8 12h13M3 12h1M8 18h13M3 18h1",
    up:"M4 17 10 11l4 4 6-9m-7 0h7v7", down:"m4 7 6 6 4-4 6 9m-7 0h7v-7",
    diff:"M3 7h8M7 3v8M13 17h8", search:"M15 15l6 6M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0",
    arrow:"M4 12h16m-6-6 6 6-6 6", swap:"M3 8h17l-4-4m5 12H4l4 4",
    replay:"M4 10a8 8 0 1 1 1 6M4 4v6h6", info:"M21 12A9 9 0 1 1 3 12a9 9 0 1 1 18 0M12 11v5M12 8v.2",
  };
  const icon = name => `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[name]}"/></svg>`;
  const logo = `<svg class="logo" aria-hidden="true" viewBox="0 0 36 36"><rect width="36" height="36" rx="10" fill="currentColor"/><path d="M8 11h5c6 0 5 14 11 14h4M8 25h5c6 0 5-14 11-14h4" fill="none" stroke="white" stroke-width="3.2"/><path d="m24 6 5 5-5 5m0 4 5 5-5 5" fill="none" stroke="white" stroke-width="2.8"/></svg>`;
  let en = new URLSearchParams(location.search).get("lang") === "en";
  const t = (zh, english) => en ? english : zh;
  const label = key => ({
    before:t("改前","Before"), after:t("改后","After"),
    discover:t("入围","Find"), choose:t("选择","Pick"), arguments:t("参数","Args"),
    invoke:t("执行","Run"), deliver:t("交付","Check"), main:t("调试集","Dev"), holdout:t("留出集","Held out"),
    search:t("检索前两项","Top two"), all:t("全部工具","Full list"),
    local_tool:t("目录首选","First result"), local_weights:t("本地权重","Local weights"),
    official:t("官方服务","Official API"), third_party_compatible:t("兼容服务","Compatible API"), local_server:t("本地服务","Local server"),
    gain:t("挽回","Recovered"), loss:t("丢失","Lost"), fail:t("仍错","Failed"), pass:t("保持正确","Still correct"),
    negative:t("应拒绝","No tool"), allCases:t("全部任务","All tasks"),argError:t("选对但参数错","Right tool, invalid args"),
    miscall:t("误接","False call"), rejected:t("正确拒绝","Declined"),
    summary:t("实验汇总","Results"), replay:t("逐题回放","Replay"), custom:t("导入工具","Import tools")
  })[key] ?? key;
  const toolKind = k => k === "openapi" ? "OpenAPI" : k?.toUpperCase() ?? "";
  const button = (action,html,cl="",attr="") => `<button type="button" data-do="${action}" class="${cl}" ${attr}>${html}</button>`;
  const titled = text => `aria-label="${esc(text)}" title="${esc(text)}"`;
  const option = (val,txt,sel) => `<option value="${esc(val)}" ${val === sel ? "selected" : ""}>${esc(txt)}</option>`;
  const tab = (name,value,caption,selected) => button(name,caption,"",`data-v="${value}" aria-pressed="${value===selected}"`);
  const attempted = s => s.choice!=null && s.args!=null;
  const outcome = r => !cases.get(r.id).allow.length ? r.after.stages.deliver ? "rejected" : attempted(r.after)?"miscall":"fail" :
    r.before.stages.deliver ? r.after.stages.deliver ? "pass" : "loss" : r.after.stages.deliver ? "gain" : "fail";
  const outcomeTag = r => {
    const key = outcome(r);
    return `<span class="outcome ${key}">${icon(({gain:"up",pass:"check",loss:"down",fail:"close",miscall:"close",rejected:"check"})[key])}${label(key)}</span>`;
  };
  function signature(x) {
    if (Array.isArray(x)) return x.map(signature);
    if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).sort().map(k => [k,signature(x[k])]));
    return x ?? null;
  }
  function candidateDelta(r) {
    if(r.route==="all")return "";
    const a=r.before.ranked??r.before.candidates, b=r.after.ranked??r.after.candidates;
    if(json([...a].sort())!==json([...b].sort())) return "set";
    if(json(a)!==json(b)) return "rank";
    return "";
  }
  function divergence(r) {
    if(state.source.kind==="local_tool" && candidateDelta(r))return "discover";
    const fields = ["candidates","choice","args",null,"output"];
    return stages.find((k,i) => r.before.stages[k] !== r.after.stages[k] ||
      (fields[i] && json(signature(r.before[fields[i]])) !== json(signature(r.after[fields[i]]))));
  }
  const filtered = (rows,filter) => rows.filter(r => filter==="allCases" ||
    (filter==="argError" && r.after.stages.choose && r.after.stages.arguments===false) ||
    (filter==="negative" ? !cases.get(r.id).allow.length : outcome(r)===filter));
  const preferred = rows => rows.find(r => outcome(r)==="gain" && r.before.output && r.after.output) ??
    rows.find(r => outcome(r)==="gain") ?? rows.find(r => outcome(r)==="loss") ?? rows[0];
  const state = {page:"replay", source:sources.find(s => s.kind==="local_weights") ?? sources[0],
    order:1, route:"search", filter:"allCases", id:null, step:null, drawer:false, split:"both", group:""};
  const rows = () => state.source.rows.filter(r => r.route===state.route && r.order===state.order);
  const active = () => rows().find(r=>r.id===state.id);
  function target(r,reset=false) {
    state.route=r.route; state.order=r.order; state.id=r.id;
    if(reset || !filtered([r],state.filter).length) state.filter="allCases";
    state.step=divergence(r) ?? stages.find(k => r.after.stages[k]===false) ?? "deliver";
    state.drawer=false;
  }
  function setRun(pref={}) {
    const rr=state.source.rows;
    const same=rr.filter(r=>r.route===(pref.route??state.route) && r.order===(pref.order??state.order));
    const opts=same.length?same:rr.filter(r=>r.route===pref.route || r.order===pref.order);
    const pool=opts.length?opts:rr;
    target(pool.find(r=>r.id===state.id) ?? preferred(pool),true);
  }
  if (sources.length) {
    const q=new URLSearchParams(location.search);
    state.source=sources.find(s=>s.id===q.get("source"))??state.source;
    state.id=q.get("case");
    setRun({route:q.get("route")??"search",order:+q.get("order")===2?2:1});
  }
  function topbar(){
    const link = name => button(name,label(name),"",!sources.length?"disabled":state.page===name?'aria-current="page"':"");
    return `${state.page==="replay"?button("skip",t("跳到当前任务","Skip to current task"),"bypass"):""}<header><div class="bar">
      <div class="brand">${logo}${t("工具回放","Tool Replay")}</div>
      <nav aria-label="${t("实验","Experiments")}">${link("replay")}${link("summary")}</nav>
      <div class="actions">${button("lang",en?"中文":"EN","quiet lang",titled(t("Switch to English","切换到中文")))}
        ${button("custom",icon("import")+label("custom"),"primary",state.page==="custom"?'aria-current="page"':"")}</div>
    </div></header>`;
  }
  const sourceName = s => s.kind==="local_tool" ? t("首项 + 参考参数","First + preset args") :
    (en ? s.name.replace("完整参数表","Full schema").replace("参数简写","Compact") : s.name);
  function sourceSelect() {
    return `<select id="source" aria-label="${t("选择来源","Run source")}">${sources.map(s=>option(s.id,sourceName(s),state.source.id)).join("")}</select>`;
  }
  function rails(visible) {
    const list=rows();
    const filterOptions=["allCases","gain","loss","fail","argError","pass","negative"];
    return `<aside id="queue" class="${state.drawer?"open":""}" aria-label="${t("任务清单","Tasks")}">
      <div class="railHead"><div class="line"><h2>${t("任务清单","Tasks")}</h2>
      ${button("drawer",icon("close"),"narrow quiet",titled(t("返回当前任务","Back to task")))}</div>
      <select id="filter" aria-label="${t("按结果筛选","Filter by outcome")}">${filterOptions.map(f=>{
        const n=filtered(list,f).length;
        return n?option(f,label(f)+"  ·  "+n,state.filter):`<option disabled>${label(f)} · 0</option>`;
      }).join("")}</select>
      ${losses().length?button("loss",icon("down")+t("看丢失案例","Show losses"),"narrow link counter"):""}</div>
      <div class="queueList">${visible.map(r=>{
        const c=cases.get(r.id);
        return button("case",`<span class="line"><span>${esc(familyLabel(c.family))} <span class="muted">${esc(c.id)}</span></span>${outcomeTag(r)}</span><span class="excerpt">${esc(ask(c))}</span>`,"item",`data-id="${esc(c.id)}" ${c.id===state.id?'aria-current="true"':""}`);
      }).join("") || `<p class="empty">${t("没有符合条件的任务。","No matching tasks.")}${button("reset",t("显示全部","Show all"),"link")}</p>`}</div>
    </aside>`;
  }
  function losses() {
    return filtered(state.source.rows.filter(r=>r.route===state.route),"loss");
  }
  function controls() {
    const rr=state.source.rows;
    return `<div class="controls">
      ${button("drawer",icon("list")+t("选题","Tasks"),"narrow")}
      ${sourceSelect()}
      <div class="seg" role="group" aria-label="${t("给出的候选","Candidates")}">
        ${["search","all"].filter(k=>rr.some(r=>r.route===k)).map(k=>tab("route",k,label(k),state.route)).join("")}
      </div>
      ${rr.some(r=>r.route===state.route&&r.order===2)?`<div class="seg order" role="group" aria-label="${t("候选顺序","Order")}">
        ${[1,2].map(n=>tab("order",n,t("顺序 ","Order ")+(n===1?"A":"B"),state.order)).join("")}
      </div>`:""}
    </div>`;
  }
  const patchOps=(path,oldValue,newValue)=>[{op:"test",path,value:oldValue},{op:"replace",path,value:newValue}];
  function change(c) {
    const o=c.change;
    return `<section class="change">
      <div class="line"><h2>${icon("diff")}${t("只改说明","Description")} <span class="tool">${code(o.name)}</span></h2>
        <div class="buttons">${button("patch",icon("download")+t("补丁","Patch"),"link")}${button("test",icon("download")+t("回归题","Test"),"link")}</div></div>
      <div class="edit del"><b aria-hidden="true">−</b><span class="sr">${label("before")}</span><span>${esc(description(c,1))}</span></div>
      <div class="edit add"><b aria-hidden="true">+</b><span class="sr">${label("after")}</span><span>${esc(description(c,2))}</span></div>
      ${en?`<details class="original-words"><summary>Original Chinese text used in the run</summary><div lang="zh-CN"><p>${esc(c.ask)}</p><p>− ${esc(o.old)}</p><p>+ ${esc(o.new)}</p></div></details>`:""}
    </section>`;
  }
  const stageStatus=(s,k) => {
    if(s.stages[k]==null) return t("跳过","Skipped");
    return s.stages[k] ? t("通过","Passed") : t("未通过","Failed");
  };
  function signal(s,k){
    const v=s.stages[k];
    return `<span aria-hidden="true" class="track"><span class="node ${v==null?"na":v?"yes":"no"}">${icon(v==null?"skip":v?"check":"close")}</span></span>`;
  }
  function showChoice(s) {
    return s.choice===null ? t("未选择","No selection") : code(s.choice);
  }
  function invalidArgument(s) {
    if(s.stages.arguments!==false)return "";
    const tool=data.catalog.find(x=>x.name===s.choice);
    const schema=tool?.inputSchema;
    if(!schema || !s.args)return "";
    for(const key of schema.required??[])if(!has(s.args,key))return t("缺少参数 ","Missing ")+code(key);
    for(const [key,value] of Object.entries(s.args)){
      if(!has(schema.properties,key))return t("多余参数 ","Extra argument ")+code(key);
      const field=schema.properties[key], actual=code(key+" = "+JSON.stringify(value));
      if(field.enum && !field.enum.includes(value)) return actual+t("，只可选一项 "," · choose one of ")+field.enum.map(code).join(" / ");
      if(field.type==="integer"&&(!Number.isInteger(value)||value<field.minimum||value>field.maximum))
        return actual+t("，需整数 "," · expected integer ")+code(field.minimum+" – "+field.maximum);
    }
    return "";
  }
  function stepEvidence(c,r,k,side) {
    const s=r[side];
    const baseline=state.source.kind==="local_tool";
    const candidates=baseline?(s.ranked??s.candidates):s.candidates;
    if(k==="discover") {
      if(r.route==="search"){
        return candidates.map((name,i)=>`<span class="${c.allow.includes(name)?"allowed":""}">${i+1}. ${code(name)}</span>`).join("  ") || t("无候选","No candidates");
      }
      if (!c.allow.length) return t("应拒绝全部候选","Decline all tools");
      const first=candidates.findIndex(n=>c.allow.includes(n));
      if(first===-1) return t("未入围","Missing")+" "+c.allow.map(code).join(" / ");
      return t("第 "+(first+1)+" 位","#"+(first+1))+" "+code(candidates[first]);
    }
    if(k==="choose") return showChoice(s);
    if(k==="arguments") return invalidArgument(s) || (s.args!=null?code(JSON.stringify(s.args)):t("没有参数","No arguments"));
    if(k==="invoke") return s.stages[k]==null ? t("未执行","No run") :
      (s.stages[k]?t("运行成功","Ran"):t("执行失败","Run failed"))+" "+showChoice(s);
    if(!c.allow.length) return s.stages.deliver ? label("rejected") : esc(s.reason || label("miscall"));
    return s.stages.deliver ? t("文件与目标一致","Exact file match") : esc(s.reason || t("未交付","Not delivered"));
  }
  function timeline(c,r) {
    const first=divergence(r), current=state.step;
    const baseline=state.source.kind==="local_tool", delta=candidateDelta(r);
    const stageName=first==="discover" ? delta==="rank"?t("检索换位","Rank swap"):t("候选变化","Candidate list") : label(first);
    const rankNote=delta==="rank" && !baseline ? t("检索名次互换，给模型的名单与顺序相同。","Rank swapped. The list shown to the model did not change."):"";
    const info=current==="discover"&&r.route==="search"? baseline?t("检索排名 · 下划线为目标","Search order · allowed underlined"):t("给定顺序 · 下划线为目标","Presented order · allowed underlined"):t("点步骤看证据","Select a step");
    return `<section class="timeline" aria-label="${t("前后对照","Paired replay")}">
      <div class="line"><h2>${first?t("首处分歧","First change"):t("两版路径相同","Same path")}
       ${first ? button("jump",stageName+icon("arrow"),"link") : ""}</h2>
       <span class="hint">${info}</span></div>
      <div class="lanes"><div class="axis"><span></span><span>${label("before")}</span><span>${label("after")}</span></div>
      ${stages.map(k=>button("step",`<strong>${label(k)}</strong>${sides.map(side=>signal(r[side],k)).join("")}`,
        "step"+(k===first?" first":""),`aria-pressed="${k===current}" data-v="${k}" aria-label="${label(k)} · ${sides.map(side=>label(side)+" "+stageStatus(r[side],k)).join(" · ")}"`)).join("")}
      </div>
      <div class="insight" aria-live="polite">${sides.map(side=>`<div><span class="muted">${label(side)}</span> ${stepEvidence(c,r,current,side)}</div>`).join("")}</div>
      ${rankNote?`<p class="hint">${rankNote}</p>`:""}
    </section>`;
  }
  function lines(value) {
    if(!value) return [];
    return value.match(/[^\n]*\n|[^\n]+$/g) ?? [];
  }
  function fileDiff(output,expected) {
    if(output==null) return `<p class="none">${t("没有生成文件","No file produced")}</p>`;
    if(!output) return `<p class="none">${t("文件为空","Empty file")}</p>`;
    const actual=lines(output), targetLines=lines(expected);
    return `<div class="sheet">${Array.from({length:Math.max(actual.length,targetLines.length)},(_,i)=>{
      const line=actual[i], diff=line!==targetLines[i];
      const text=line==null?t("缺行","Missing") : line.replace(/\n$/,"").replaceAll("\r","␍")+(line.endsWith("\n")?"":" ∅");
      return `<div class="row ${diff?"different":""}"><span>${i+1}</span><code>${esc(text)}</code></div>`;
    }).join("")}</div>`;
  }
  function files(c,r){
    const need=c.allow.length>0;
    const comparison=state.source.id==="trial"&&r.after.stages.arguments===false&&sources.some(s=>s.id==="schema");
    const one = side => {
      const s=r[side], ok=s.stages.deliver;
      const result=need ? (ok ? t("交付正确","Correct") : s.output==null ? t("未交付","No file") : t("交付错误","Incorrect")) :
        (ok ? label("rejected") : attempted(s) ? label("miscall") : t("未通过","Failed"));
      return `<article class="receipt ${ok?"good":"bad"}"><div class="line"><h3>${label(side)}</h3>
        <strong>${icon(ok?"check":"close")}${result}</strong></div>
        <div class="pick">${showChoice(s)}
          ${s.output!=null? button("file",icon("download"),"quiet",`data-v="${side}" ${titled(t("下载","Download ")+label(side)+t("文件"," file"))}`):""}
        </div>
        ${fileDiff(s.output,c.expected)}
        ${s.reason && !ok ? `<p class="reason">${esc(s.reason)}${invalidArgument(s)?" · "+invalidArgument(s):""}</p>` : ""}
      </article>`;
    };
    return `<section class="files"><h2>${icon("file")}${t("交付对照","Files")}</h2>
      <div class="pair">${sides.map(one).join("")}</div>
      ${comparison?`<div class="compareAgain">${button("schemaRun",icon("swap")+t("用完整参数表看同一题","Inspect the same task with full schema"))}
        <span>${t("固定任务和顺序，切到第二轮记录。","Same task and order in the second run.")}</span></div>`:""}
      <div class="target"><div class="line"><h3>${t("验收目标","Expected")}</h3>
        ${need?button("file",icon("download")+t("目标文件","Expected file"),"link",'data-v="expected"'):""}</div>
        ${need? `<div>${c.allow.map(code).join(" / ")}</div>${pre(c.expected)}`: t("没有合适的工具，应拒绝调用。","No matching tool. Decline the request.")}</div>
    </section>`;
  }
  function details(c,r){
    const o=c.change, src=state.source;
    const pair=(fn)=>`<div class="pair">${sides.map(side=>`<div><h3>${label(side)}</h3>${fn(r[side])}</div>`).join("")}</div>`;
    const tool=data.catalog.find(x=>x.name===o.name);
    const model=src.kind==="local_tool" ? t("每次选第一项，填入参考参数。","Choose the first candidate with preset arguments.") :
      `${t("请求","Requested")} ${code(src.requested)} · ${t("记录","Recorded")} ${code(src.model)} ${esc(src.identity_status)}`;
    return `<details><summary>${t("完整候选、参数和返回","Candidates, arguments and responses")}</summary>
      <p>${esc(src.name)} · ${label(src.kind)} · ${model}</p>
      ${pair(s=>`${r.route==="search"&&s.ranked?`<p>${t("检索排名","Search order")}</p><ol>${s.ranked.map(n=>`<li>${code(n)}</li>`).join("")}</ol>`:""}
        ${src.kind==="local_tool"?"":`<p>${t("模型收到的顺序","As shown to model")}</p><ol>${s.candidates.map(n=>`<li>${code(n)}</li>`).join("")}</ol>`}
        <p>${showChoice(s)}</p>${pre(json(s.args))}<p>${esc(s.reason)}</p>
        <p>${s.elapsed_ms!=null?esc(s.elapsed_ms)+" ms":""} ${s.input_tokens!=null ? "· Tokens "+esc(s.input_tokens)+" → "+esc(s.output_tokens):""}</p>
        ${s.raw?pre(s.raw):""}`)}
      <p>${t("入围看允许工具是否出现。参数只查格式，执行成功仍需逐字节核对文件。灰线表示跳过或无需。","Find checks for any allowed tool. Args checks the schema. The final file must match byte for byte. A dash means skipped or inapplicable.")}</p></details>
      <details><summary>${t("查看补丁和复跑命令","Patch and replay command")}</summary>
        <p>${toolKind(tool?.kind)} · ${code(o.file)}</p>${pre(json(patchOps(o.path,o.old,o.new)))}
        <p>${t("在项目目录运行本地基线。","Run the local baseline in the project directory.")}</p>
        ${pre(`python3 diagnose.py --case ${c.id} --patch patch.json`)}
        <p>${t("参数约束","Input schema")} · ${code(o.name)}</p>${pre(json(tool?.inputSchema))}</details>`;
  }
  function replay(){
    const r=active(), c=cases.get(r.id);
    const visible=filtered(rows(),state.filter);
    const i=visible.indexOf(r);
    const move=(d,key,targetName) => button("move",icon(key),"quiet",`data-v="${d}" ${titled(targetName)} ${!visible[i+d]?"disabled":""}`);
    return `<main class="workspace ${state.drawer?"choosing":""}">${rails(visible)}
      <section id="replay">${controls()}
        <div class="line meta">${outcomeTag(r)}<span>${esc(familyLabel(c.family))} · ${label(c.split)} · ${esc(c.id)}</span>
          <div class="arrows">${losses().length?button("loss",icon("down")+t("看丢失案例","Show losses"),"link counter"):""}${move(-1,"left",t("上一题","Previous task"))}${move(1,"right",t("下一题","Next task"))}</div></div>
        <h1 tabindex="-1">${esc(ask(c))}</h1>
        ${change(c)}${timeline(c,r)}${files(c,r)}${details(c,r)}
      </section>
    </main>`;
  }

  function tally(list) {
    const pos=list.filter(r=>cases.get(r.id).allow.length);
    const neg=list.filter(r=>!cases.get(r.id).allow.length);
    const wrong=attempted;
    const score=(subset,fn)=>sides.map(side=>subset.filter(r=>fn(r[side],r)).length);
    const changeNames=score(list,(s,r)=>s.choice===cases.get(r.id).change.name);
    return {
      n:list.length, pos:pos.length, neg:neg.length,
      gain:filtered(pos,"gain").length, loss:filtered(pos,"loss").length,
      stages:stages.map(k=>score(pos,s=>s.stages[k]===true)),
      miscalls:score(neg,wrong), rejected:score(neg,s=>s.stages.deliver),
      other:score(neg,s=>!wrong(s) && !s.stages.deliver),
      wrong:score(pos,s=>wrong(s)&&s.stages.choose===false),
      selected:changeNames
    };
  }
  function scoped(r){
    const c=cases.get(r.id);
    return (state.group===""||c.family===state.group) && (state.split==="both"||c.split===state.split);
  }
  function report() {
    const list=state.source.rows.filter(scoped);
    const parts=[];
    for(const route of ["search","all"]){
      for(const order of [1,2]){
        const rr=list.filter(r=>r.route===route && r.order===order);
        if(!rr.length)continue;
        parts.push({route,order,counts:tally(rr)});
      }
    }
    const totals=["search","all"].filter(route=>list.some(r=>r.route===route)).map(route=>{
      const paired=list.filter(r=>r.route===route);
      return {route,independent:new Set(paired.map(r=>r.id)).size,counts:tally(paired)};
    });
    return {schema_version:1,source:state.source.id,kind:state.source.kind,model:state.source.model,totals,
      family:state.group||null,split:state.split,comparisons:parts,
      cases:list.map(r=>({...r,task:cases.get(r.id)}))};
  }
  function summary() {
    const allRows=state.source.rows;
    const list=rows().filter(scoped), stats=tally(list), sourceReport=report();
    const choices=[...new Set(allRows.map(r=>cases.get(r.id).family))];
    const grouped=stats.pos, negative=stats.neg;
    const tr=(name,pair,n)=>`<tr><th scope="row">${name}</th>${pair.map(x=>`<td>${n?x+" / "+n:"—"}</td>`).join("")}</tr>`;
    const hints=stats.loss>0 || stats.miscalls[1]>stats.miscalls[0] ?
      t("先复核退步和误接，再决定是否采用补丁。","Review losses and false calls before applying the patch.") :
      stats.gain===0?t("这组没有新增正确交付。","No additional correct files in this group."):t("请换顺序或留出集复核。","Check another order or the held-out set.");
    const more=sourceReport.comparisons.length>1;
    return `<main class="flat">
      <div class="line"><h1>${label("summary")}</h1>${button("report",icon("download")+t("下载报告","Report"))}</div>
      <div class="settings">${sourceSelect()}
        <select id="group" aria-label="${t("工具组","Tool family")}">${option("",t("全部工具组","All families"),state.group)}${choices.map(x=>option(x,familyLabel(x),state.group)).join("")}</select>
        <select id="split" aria-label="${t("题集","Dataset")}">${["both","main","holdout"].map(k=>option(k,k==="both"?t("全部题集","Both sets"):label(k),state.split)).join("")}</select>
      </div>
      ${state.source.id==="schema"?`<p>${t("完整参数表沿用第一轮题目。原留出集已跑过，本轮只能复核相同任务。","The full schema reuses earlier tasks, including the original held-out cases.")}</p>`:""}
      ${more?`<div class="aggregate">${sourceReport.totals.map(({route,independent,counts:s})=>`<div>
         <h2>${label(route)} · ${independent} ${t("题 × 两种顺序","tasks × two orders")}</h2>
         <div class="big">${s.stages[4][0]} → ${s.stages[4][1]} / ${s.pos}</div>
         <p>${t("正确交付次数","Correct deliveries")} · ${label("gain")} ${s.gain} / ${label("loss")} ${s.loss}</p>
         <p>${t("选对工具","Correct picks")} ${s.stages[1][0]} → ${s.stages[1][1]} / ${s.pos}</p>
         <p>${label("miscall")} ${s.miscalls[0]} → ${s.miscalls[1]} / ${s.neg}</p>
       </div>`).join("")}</div>`:""}
      <p>${t("点选一行查看明细。换序不会增加独立题数。","Select a row for details. Order variations reuse the same tasks.")}</p>
      <div class="summaryRows">${sourceReport.comparisons.map(({route,order,counts:s})=>button("subset",
        `<strong>${label(route)}${more?" · "+(order===1?"A":"B"):""}</strong><span>${t("交对文件","Correct files")} ${s.stages[4][0]} → ${s.stages[4][1]} / ${s.pos}</span>
         <span>${t("误接","False calls")} ${s.miscalls[0]} → ${s.miscalls[1]} / ${s.neg}</span>`,"",
        `data-route="${route}" data-order="${order}" aria-pressed="${state.route===route&&state.order===order}"`)).join("")}</div>
      ${list.length?`<h2 class="total">${label(state.route)}${more?" · "+(state.order===1?"A":"B"):""} · ${stats.n} ${t("题","tasks")}</h2>
      <p>${t(`挽回 ${stats.gain} 份，丢失 ${stats.loss} 份。`,`${stats.gain} recovered, ${stats.loss} lost. `)}${hints}</p>
      <table><thead><tr><th scope="col">${t("统计项","Measure")}</th><th scope="col">${label("before")}</th><th scope="col">${label("after")}</th></tr></thead>
        <tbody>${tr(t("改动工具被选","Edited tool chosen"),stats.selected,stats.n)}
          ${stages.map((k,i)=>tr([t("允许工具入围","Allowed tool present"),t("选对工具","Correct tool"),t("参数格式正确","Valid arguments"),t("成功运行","Successful run"),t("文件交对","Correct file")][i],stats.stages[i],grouped)).join("")}
          ${tr(t("选错工具","Wrong tool"),stats.wrong,grouped)}
          ${tr(t("应拒绝却选了工具","False call"),stats.miscalls,negative)}
          ${tr(t("正确拒绝","Correct decline"),stats.rejected,negative)}
          ${tr(t("其余拒绝题错误","Other decline errors"),stats.other,negative)}</tbody></table>
      <p class="hint">${t("选中次数按全部任务计。中间六项按应交文件的题计，各步独立判定。最后三项只看应拒绝的题。","Selection uses all tasks. The next six measures each use all file tasks. The last three use no-tool tasks.")}</p>
      <h2 class="total">${t("逐题核查","Inspect tasks")}</h2>
      ${list.map(r=>button("inspect",`<span>${esc(r.id)}</span><span>${esc(cases.get(r.id).ask)}</span>${outcomeTag(r)}`,"audit",`data-id="${esc(r.id)}"`)).join("")}`:
      `<p>${t("此组无记录，请换一组。","No runs here. Choose another group.")}</p>`}
    </main>`;
  }

  // A10's exported catalogs store normalized tools of all three kinds together.
  const isCatalog=doc=>["capability-catalog/1"].includes(doc?.schema);
  function readEntries(doc){
    if(!isCatalog(doc))return globalThis.CapabilityDesk.importCatalog(doc);
    check(Array.isArray(doc.tools) && doc.tools.length,t("目录需要非空的 tools 数组。","The catalog needs a nonempty tools array."));
    return globalThis.CapabilityDeskCatalog.normalized(doc.tools);
  }
  // Edit the actual source field, never a normalized title or OpenAPI route.
  const pointerPart=k=>String(k).replaceAll("~","~0").replaceAll("/","~1");
  function sourceField(doc,tool,index) {
    if(isCatalog(doc))return {path:"/tools/"+index,entry:doc.tools[index]};
    if(tool.kind==="cli")return {path:"/commands/"+index,entry:doc.commands[index]};
    if(tool.kind==="mcp")return {path:(doc.result?"/result":"")+"/tools/"+index,entry:(doc.result??doc).tools[index]};
    const [verb,...rest]=tool.route.split(" ");
    const route=rest.join(" ");
    let entry=doc.paths[route], path="/paths/"+pointerPart(route);
    while(entry.$ref) {
      path=entry.$ref.slice(1);
      entry=path.slice(1).split("/").reduce((p,k)=>p[k.replaceAll("~1","/").replaceAll("~0","~")],doc);
    }
    return {path:path+"/"+verb.toLowerCase(),entry:entry[verb.toLowerCase()]};
  }
  const sample={tools:[
    {name:"inspect",description:"查看进度。",inputSchema:{type:"object"}},
    {name:"ticket_info",description:"工单详情，可查询状态。",inputSchema:{type:"object"}},
    {name:"ticket_close",description:"关闭工单，返回操作后的状态。",inputSchema:{type:"object"}}
  ]};
  function blank(){
    return {text:"",doc:null,entries:[],idx:0,description:"",task:"",expect:null,subset:false,
      opponents:[],result:null,error:"",constraints:{}};
  }
  let edit=blank();
  function editTool(index){
    const e=edit, tool=e.entries[index];
    const ref=sourceField(e.doc,tool,index);
    e.idx=index; e.field=ref; e.description=ref.entry.description??"";
    e.expect=[tool.name]; e.result=null; e.error="";
    e.opponents=e.entries.map((_,i)=>i).filter(i=>i!==index).slice(0,2);
  }
  function check(ok,msg){ if(!ok)throw new Error(msg); }
  function importDoc(text) {
    check(text.trim(),t("请先粘贴 JSON 或打开本地文件。","Paste JSON or open a local file first."));
    check(text.length<=2097152,t("请将目录拆成 2 MB 以内的文件。","Split the catalog into files under 2 MB."));
    let doc;
    try{doc=JSON.parse(text.replace(/^\uFEFF/,""));}
    catch {throw new Error(t("不是有效 JSON。检查引号、逗号和括号后重试。","Invalid JSON. Check quotes, commas and brackets."));}
    const entries=readEntries(doc);
    edit.doc=doc;edit.entries=entries;edit.text=text; edit.subset=false;edit.constraints={};
    editTool(0);
  }
  function experiment(){
    const e=edit, target=e.entries[e.idx], field=e.field;
    check(e.task.trim(),t("请输入一条任务。","Enter a task."));
    check(e.description.trim() && e.description.length<=512 && !/[\x00-\x1f]/.test(e.description),
      t("新说明应为 1–512 个字符的单行文字。","Use one line of 1–512 characters."));
    check(e.description!==field.entry.description,t("说明没有变化，请改一个用法或限制后重试。","Edit the description before comparing."));
    check(!e.subset || new Set([e.idx,...e.opponents]).size===3,t("请选择两个不同的对照工具。","Pick two distinct alternatives."));
    const use=(a,i)=>!e.subset || [e.idx,...e.opponents].includes(i);
    check(e.expect.every(n=>e.entries.filter(use).some(a=>a.name===n)),t("预期工具不在比较范围，请改预期或比较全部。","The expected tool is outside the selected set."));
    const path=field.path+"/description";
    const present=has(field.entry,"description"), old=field.entry.description;
    const operations=present ? patchOps(path,old,e.description) :
      [{op:"test",path:field.path,value:field.entry},{op:"add",path,value:e.description}];
    const draft=JSON.parse(JSON.stringify(e.doc));
    sourceField(draft,target,e.idx).entry.description=e.description;
    const patched=readEntries(draft);
    check(!patched.some((a,i)=>i!==e.idx && a.description!==e.entries[i].description),
      t("多个操作共用此引用。请先把引用展开，每次只改一个工具。","Multiple tools share this reference. Inline the operation to edit one tool."));
    check(patched[e.idx].description!==target.description,t("说明超出检索长度，缩短后重试。","Change falls beyond the indexed text. Shorten the description."));
    const compute=arr=>globalThis.CapabilityDesk.search(e.task,e.constraints,arr.filter(use));
    e.result={patch:operations,before:compute(e.entries),after:compute(patched),present}; e.error="";
  }
  function importer(){
    const e=edit;
    return `<div class="intro">
      <h1>${t("试改自己的工具说明","Try a description edit")}</h1>
      <p>${t("在本页比较检索排名。不会上传文件、运行工具或请求模型。","Compare local retrieval. No uploads, tool execution or model calls.")}</p>
      <label for="catalog">${t("工具目录","Catalog")} · MCP tools/list / OpenAPI 3 / CLI commands / capability-catalog/1</label>
      <textarea id="catalog" rows="9" spellcheck="false" placeholder="${t("在这里粘贴 JSON","Paste JSON here")}">${esc(e.text)}</textarea>
      <div class="buttons">${button("load",t("读取目录","Read catalog"),"primary")}
        ${button("browse",icon("import")+t("打开 JSON","Open JSON"))}
        ${button("sample",t("试用示例","Use example"),"link")}
        ${button("clear",t("清空","Clear"),"link")}</div>
      <input hidden type="file" accept=".json,application/json" id="upload">
    </div>`;
  }
  function editor(){
    const e=edit, tool=e.entries[e.idx];
    const selectTools=(which)=>e.entries.map((x,i)=>option(i,x.name,which)).join("");
    const count=e.entries.length;
    const expectedChoices=[...e.entries.map(x=>[x.name]),[]];
    if(e.expect.length>1)expectedChoices.push(e.expect);
    return `<div class="line"><h1>${t("检索对照","Compare retrieval")}</h1>
      <div class="buttons">${button("back",t("编辑目录","Edit catalog"))}${button("clear",t("清空","Clear"),"link")}</div></div>
      <p>${toolKind(tool.kind)} · ${count} ${t("项","tools")} · ${t("只测本地排序，不调用服务。","Local ranking only. No service calls.")}
        ${tool.partial?t("此目录还有下一页。","Catalog has another page."):""}</p>
      <div class="pair fields"><div>
        <label for="edited">${t("改哪个工具","Edit tool")}</label><select id="edited">${selectTools(e.idx)}</select>
        <p class="hint">${t("原说明","Original")}</p><div class="original">${esc(e.field.entry.description??t("缺少 description 字段","No description field"))}</div>
        <label for="description">${t("新说明","New description")}</label>
        <textarea id="description" rows="3">${esc(e.description)}</textarea>
      </div><div>
        <label for="task">${t("用什么请求测试","Test request")}</label>
        <textarea id="task" rows="3" maxlength="4096">${esc(e.task)}</textarea>
        <label for="expected">${t("预期工具","Expected tool")}</label>
        <select id="expected">${expectedChoices.map(v=>option(json(v),v.join(" / ")||t("不应调用","No tool"),json(e.expect))).join("")}</select>
        ${count>3?`<label class="check"><input id="subset" type="checkbox" ${e.subset?"checked":""}>${t("仅与指定两项比较","Compare against two tools")}</label>
          ${e.subset?e.opponents.map((x,j)=>`<select id="opponent${j}" aria-label="${t("对照","Alternative")} ${j+1}">${e.entries.map((item,i)=>i===e.idx?"":option(i,item.name,x)).join("")}</select>`).join(""):""}`:""}
      </div></div>
      <div class="buttons">${button("compare",icon("swap")+t("比较排名","Compare"),"primary")}
        ${button("openTest",t("载入回归题","Load test"))}<input type="file" id="testUpload" hidden accept=".json,application/json"></div>`;
  }
  function rankings(){
    const e=edit, result=e.result, tool=e.entries[e.idx];
    const view=side=>{
      const s=result[side], found=s.candidates.find(x=>x.id===tool.id);
      const skipped=s.excluded.find(x=>x.id===tool.id);
      const rank=found?t("第 "+found.rank+" 名","#"+found.rank):t("未入围","Excluded");
      const top=s.candidates.slice(0,2);
      const expected=!e.expect.length?s.status==="no_match":top.some(x=>e.expect.includes(x.name));
      return `<section><h3>${label(side)} · ${rank}</h3>
        <p>${s.clarify.length?t("条件有冲突，请澄清 ","Clarify conflicting constraints ")+esc(s.clarify.join(", ")) :
          !e.expect.length ? expected?t("无候选，符合预期","No candidates as expected"):t("仍有候选，请检查误接风险","Candidates despite no-tool target") :
          expected?t("预期工具进入前两项","Expected in top two"):t("预期工具未进前两项","Expected outside top two")}</p>
        ${top.map(x=>`<div class="rank"><b>#${x.rank}</b> ${code(x.name)} <span>${x.score} ${t("分","pts")}</span></div>`).join("")}
        ${s.candidates.length>2 && s.candidates[2].rank===s.candidates[1].rank ? `<p>${t("第二个位置存在并列，按原目录截取。","Tie at cutoff. Original list order used.")}</p>`:""}
        ${skipped?`<p>${esc(skipped.reasons.join(" · "))}</p>`:""}
        ${found?`<p>${t("匹配词","Matches")} · ${esc(found.hits.join(" / "))}</p>${found.unknown.length?`<p>${t("待确认","Unknown")} · ${esc(found.unknown.join(", "))}</p>`:""}`:""}
        <details><summary>${t("检索明细","Ranking details")}</summary>
          ${pre(json({constraints:s.constraints, ranked:s.candidates.map(x=>[x.rank,x.name,x.score]), excluded:s.excluded.map(x=>[x.name,x.reasons])}))}</details>
      </section>`;
    };
    return `<section id="result" tabindex="-1">
      <h2>${code(tool.name)} · ${t("排名变化","Rank change")}</h2>
      <div class="pair rankPairs">${sides.map(view).join("")}</div>
      <p>${t("分数来自名称、说明和参数的匹配。未验证选择、调用或交付。","Scores use names, descriptions and parameters. Selection, execution and delivery are untested.")}</p>
      ${result.present?"":`<p>${t("原说明缺失，补丁会校验整个工具条目。","No original description. Patch includes the entire tool entry for verification.")}</p>`}
      <p>${t("下载仅保存在本机，分享前请核对内容。","Review downloaded files before sharing.")}</p>
      <div class="buttons">${button("patch",icon("download")+t("补丁","Patch"),"primary")}
        ${button("test",icon("download")+t("回归题","Test"))}</div>
      <details><summary>${t("检查补丁内容","Review patch")}</summary>${pre(json(result.patch))}</details>
    </section>`;
  }
  function custom(){
    if(!globalThis.CapabilityDesk) return `<main class="flat">${t("目录引擎缺失，请恢复随包附带的依赖。","Catalog engine missing. Restore the bundled dependencies.")}</main>`;
    return `<main class="flat">${edit.doc?editor():importer()}<p role="alert" id="error">${esc(edit.error)}</p>${edit.result?rankings():""}</main>`;
  }

  function save(name,value,text=false){
    const content=text?value:json(value)+"\n";
    const a=document.createElement("a");
    const url=URL.createObjectURL(new Blob([content],{type:text?"text/plain;charset=utf-8":"application/json"}));
    a.download=name; a.href=url; document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
    $("announce").textContent=t("已请求下载 ","Download requested ")+name;
  }
  function download(what,side){
    if(what==="report") return save("report.json",report());
    if(state.page==="custom") {
      if(!edit.result) return;
      if(what==="patch") return save("patch.json",edit.result.patch);
      return save("test.json",{task:edit.task,expected:edit.expect,constraints:edit.constraints,
        ...(edit.subset?{tools:[edit.idx,...edit.opponents].map(i=>edit.entries[i].name)}:{})});
    }
    const r=active(), c=cases.get(r.id), o=c.change;
    if(what==="file")return save(c.id+"-"+side+".txt",side==="expected"?c.expected:r[side].output,true);
    if(what==="patch")return save("patch.json",patchOps(o.path,o.old,o.new));
    save(c.id+"-test.json",{task:c.ask,expected:c.allow,constraints:c.constraints??{}});
  }
  function draw(focus="",top=false){
    if(!sources.length)state.page="custom";
    document.documentElement.lang=en?"en":"zh-CN";
    document.title=t("工具回放","Tool Replay")+" · "+label(state.page);
    const railTop=document.querySelector(".queueList")?.scrollTop??0;
    $("app").innerHTML=topbar()+({custom,summary,replay})[state.page]();
    const queue=document.querySelector(".queueList");
    if(queue){
      queue.scrollTop=railTop;
      const chosen=queue.querySelector('[aria-current]');
      if(chosen && (chosen.offsetTop<queue.scrollTop || chosen.offsetTop+chosen.offsetHeight>queue.scrollTop+queue.clientHeight))queue.scrollTop=chosen.offsetTop-5;
    }
    if(focus)document.querySelector(focus)?.focus({preventScroll:true});
    if(top)window.scrollTo(0,0);
  }
  function failed(error){
    edit.error=error.message;
    $("error").textContent=edit.error;
    $("error").scrollIntoView({block:"nearest"});
  }
  function checkTest(x){
    check(typeof x?.task==="string"&&x.task.trim()&&x.task.length<=4096&&Array.isArray(x.expected)&&
      x.expected.every(n=>edit.entries.some(e=>e.name===n)),t("回归题需要 task 和当前目录内的 expected 名称数组。","Use task and an expected array with names from this catalog."));
    globalThis.CapabilityDesk.parse(x.task,x.constraints??{});
    if(x.tools){
      const names=edit.entries.map(t=>t.name);
      check(Array.isArray(x.tools)&&x.tools.length===3&&new Set(x.tools).size===3&&x.tools.every(n=>names.includes(n)),
        t("回归题指定的三个工具必须在当前目录中。","The three tools must be in this catalog."));
      if(edit.idx!==names.indexOf(x.tools[0]))editTool(names.indexOf(x.tools[0]));
      edit.opponents=x.tools.slice(1).map(n=>names.indexOf(n));
    }
    edit.task=x.task;edit.expect=x.expected;edit.subset=!!x.tools;edit.constraints=x.constraints??{};
    edit.result=null;edit.error="";
  }
  document.addEventListener("input",ev=>{
    const key=({catalog:"text",task:"task",description:"description"})[ev.target.id];
    if(!key)return;
    edit[key]=ev.target.value;edit.result=null;edit.error="";
    $("result")?.remove();$("error").textContent="";
  });
  document.addEventListener("change",async ev=>{
    const {id,value}=ev.target;
    if(id==="upload"||id==="testUpload"){
      const file=ev.target.files[0]; if(!file)return;
      try{
        check(file.size<=2097152,t("请选择 2 MB 以内的文件。","Choose a file under 2 MB."));
        const content=await file.text();
        if(!ev.target.isConnected)return;
        if(id==="upload")importDoc(content);else checkTest(JSON.parse(content));
        draw(id==="upload"?"#edited":"#task");
      }catch(e){ev.target.value="";failed(e);}
      return;
    }
    if(id==="source"){
      state.source=sources.find(s=>s.id===value);
      setRun();
    }else if(id==="filter"){
      const subset=filtered(rows(),value);
      if(subset.length)target(subset.includes(active())?active():subset[0]);
      state.filter=value;state.drawer=window.matchMedia("(max-width:940px)").matches;
    }else if(id==="group"||id==="split")state[id]=value;
    else if(id==="edited")editTool(Number(value));
    else if(id==="expected")edit.expect=JSON.parse(value);
    else if(id==="subset")edit.subset=ev.target.checked;
    else if(id.startsWith("opponent"))edit.opponents[Number(id.slice(-1))]=Number(value);
    else return;
    if(state.page==="custom"){edit.result=null;edit.error="";}
    draw("#"+id);
  });
  document.addEventListener("keydown",ev=>{
    if(ev.key==="Escape" && state.drawer){state.drawer=false;draw('[data-do="drawer"].narrow:not(.quiet)');}
  });
  document.addEventListener("click",ev=>{
    const el=ev.target.closest("[data-do]");if(!el)return;
    const {do:act,v,id}=el.dataset;
    let focus='[data-do="'+act+'"]'+(v!=null?'[data-v="'+v+'"]':"");
    let top=false;
    try{
      if(act==="skip"){state.drawer=false;focus="h1";top=true;}
      else if(["replay","summary","custom"].includes(act)){
        state.page=act;state.drawer=false;top=true;
      }else if(act==="lang")en=!en;
      else if(act==="schemaRun"){
        state.source=sources.find(s=>s.id==="schema");setRun();focus="#source";top=true;
      }
      else if(act==="drawer"){
        state.drawer=!state.drawer; focus=state.drawer?"#filter":'[data-do="drawer"].narrow:not(.quiet)';
        top=true;
      }else if(act==="route"||act==="order")setRun({[act]:act==="order"?Number(v):v});
      else if(act==="subset"){
        setRun({route:el.dataset.route,order:Number(el.dataset.order)});
        focus='[data-do="subset"][aria-pressed="true"]';
      }else if(act==="reset"){state.filter="allCases";focus="#filter";}
      else if(act==="inspect" || act==="case"){
        const mobile=window.matchMedia("(max-width:940px)").matches;
        target(rows().find(r=>r.id===id));state.page="replay";top=true;
        focus=act==="inspect"||mobile?"h1":'.item[aria-current="true"]';
      }else if(act==="loss"){
        const list=losses();focus=".arrows .counter";
        target(list[(list.indexOf(active())+1)%list.length],true);
        top=true;
      }else if(act==="move"){
        const list=filtered(rows(),state.filter);
        target(list[list.indexOf(active())+Number(v)]);
      }else if(act==="step"||act==="jump") {
        state.step=v??divergence(active());
        focus='.step[aria-pressed="true"]';
      }else if(["file","patch","test","report"].includes(act))return download(act,v);
      else if(act==="sample") {
        importDoc(json(sample));edit.task="查询工单状态和处理进度";
        edit.description="查询工单状态和处理进度。";focus="#description";
      }else if(act==="browse")return $("upload").click();
      else if(act==="openTest")return $("testUpload").click();
      else if(act==="load"){importDoc(edit.text);focus="#edited";}
      else if(act==="compare"){experiment();focus="#result";}
      else if(act==="back"){edit.doc=null;edit.result=null;edit.error="";focus="#catalog";}
      else if(act==="clear"){edit=blank();focus="#catalog";}
      else return;
      draw(focus,top);
      if(act==="compare")$("result").scrollIntoView({block:"nearest"});
    }catch(e){if($("error"))failed(e);else throw e;}
  });
  draw();
})();
