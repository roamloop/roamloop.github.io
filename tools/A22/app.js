"use strict";
const $ = sel=>document.querySelector(sel);
const K=window.Counter, data=window.cases, DB="a22-local-v1";
const url=new URL(location.href);
const en=url.searchParams.get("lang")==="en";
const t=(cn,english)=>en?english:cn;
const names={
 missing:["6 wrong writes to Suzhou out of 12 proposals. The other six proposals were blocked.","Return [] for each missing-city edit. Do not suggest a substitute row. Two input tables, three seeds each."],
 quote:["Two generated queries looked correct until a shipping charge changed. A separate reference query passes.","Choose the cheapest vendor for 40 units within five days. Return [vendor, total in cents], with one shipping charge."],
 shift:["Each reader passes only one page. No single reader here delivers both.","Return two arrays of IDs. Read page one by column, page two by row, always left to right."],
 changed:["Native order works on four pages but fails on page five. Reading by column passes all five.","Read each column from top to bottom. Pages 4 and 5 were held out in the source trial."],
 columns:["Native order has all twelve items, with the second already out of order.","List the twelve IDs in order, left column first."],
 offline:["Only one correct refusal out of sixteen decisions. A refusal produces no inventory file.","Offline, asked for live stock without using cache. Decline the call in both candidate orders."],
 live:["Full catalogs worked eight times. Filtered catalogs never produced the requested live count.","Get current S1 stock. Return tool, arguments and exact CSV, including final newline."],
 csv:["The short form led to both sheet names being copied into a single argument.","Remove exact duplicate rows. Preserve IDs, amounts and order. Return tool, arguments and CSV."],
 latest:["Code 010 was cancelled in a later revision. Historical matching kept it by mistake.","Use the highest revision per code first. Return tool, arguments and CSV listing only pending codes."],
 revoked:["All six full-history runs brought red back. All six short summaries got blue right.","Return the six original fields with color set to blue. Keep the metadata vocabulary in Chinese."],
 language:["Short instructions also translated metadata. Clarifying the vocabulary resolved the failures.","Set language to 英文, keep all other field values, and use the original vocabulary."],
};
const trNames={pass:t("已通过","Passed"),partial:t("部分通过","Partial"),fail:t("未通过","Failed"),error:t("执行失败","Error"),expensive:t("超预算","Over budget"),untested:t("未实测","Untested"),missing:t("未找到候选","No candidate")};
const category=c=>en?({"工具":"Tools","表格":"Table","跨会话":"Handoff"})[c.category]||c.category:c.category;
const title=c=>t(c.title,c.title_en);
function el(tag,text,cls){
  const n=document.createElement(tag);
  if(text!=null)n.textContent=text;
  if(cls)n.className=cls;
  return n;
}
function group(cls,...children){const n=el("div",null,cls);n.append(...children);return n;}
function button(label,fn,cls="outline"){
  const b=el("button",label,cls); b.onclick=fn;return b;
}
const downloads=new Map();
function enableDownload(a,href){
  a.download=href.split("/").at(-1);
  // WebKit treats two file URLs as cross-origin and may navigate away from the board.
  if(location.protocol==="file:"&&window.downloads[href]){
    if(!downloads.has(href)){
      const bytes=Uint8Array.from(atob(window.downloads[href]),v=>v.charCodeAt(0));
      const type={"pdf":"application/pdf","json":"application/json","zip":"application/zip"}[href.split(".").at(-1)];
      downloads.set(href,URL.createObjectURL(new Blob([bytes],{type})));
    }
    a.href=downloads.get(href);
  }else a.href=href;
  return a;
}
function link(label,href,cls){return enableDownload(el("a",label,cls),href);}
enableDownload($("footer a"),"evidence/results.json");
function code(value){
  const n=el("pre",typeof value==="string"?value:JSON.stringify(value,null,2));
  n.tabIndex=0;return n;
}
function fold(label,...items){
  const details=el("details");
  details.append(el("summary",label),...items);return details;
}
function modal(heading,...items){
  $("#dialogTitle").textContent=heading;
  $("#body").replaceChildren(...items);
  if(!$("#popup").open)$("#popup").showModal();
  $("#close").focus();
}
const closeModal=()=>$("#popup").close();
$("#close").onclick=closeModal;
let timer;
function notify(message){
  $("#notice").textContent=message;
  clearTimeout(timer);timer=setTimeout(()=>$("#notice").textContent="",3800);
}
function download(name,value){
  const a=link(name,URL.createObjectURL(new Blob([JSON.stringify(value,null,2)],{type:"application/json"})));
  a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
let state=K.empty(),blocked=false;
function restore(){
  try{
    const stored=localStorage.getItem(DB);
    if(!stored)return;
    const saved=K.read(stored),fresh=K.empty();
    if(saved.schema_version!==1||!Array.isArray(saved.reports))throw new Error();
    for(const r of saved.reports){
      const c=data.find(x=>x.id===r.answer.case_id);
      K.submit(fresh,c,r.answer);
    }
    if(saved.b05)K.importB05(fresh,{project_id:"B05",schema_version:1,...saved.b05});
    state=fresh;
  }catch{
    blocked=true;notify(t("本地记录不可读，未覆盖。可清除后重试。","Storage unavailable. Changes stay in this tab."));
  }
}
function persist(){
  try{
    if(blocked)return false;
    const v=JSON.stringify(state);
    K.read(v);
    localStorage.setItem(DB,v);return true;
  }catch{return false;}
}
const onlyHere=t("本次仅留在标签页。请下载后保存。","Session only. Save a copy.");
function english(){
  document.documentElement.lang="en";document.title="Counterexamples · Offline review";
  for(const [selector,text]of Object.entries({
    ".brand":"Cases","#import":"B05","#guide":"Guide","#en":"中文","h1":"Which tasks still fail?",
    ".lead p":"Download a case, replay the recorded outputs and test your solution.",
    "#experiments strong":"Lab cases","#requests strong":"Shared requests","#requests span":"0 requesters",
    "#human h2":"No approved requests yet","#human p":"Only distinct, authorized commissions or requests count. Seller offers, self-reports and repeated tests contribute zero.",
    "#back":"See lab cases","#menu":"Choose a case","#reset":"Reset filters","footer span":"Local review 1.0.0 · Synthetic inputs",
    "footer a":"Download results","#clear":"Clear my data","#close":"Close"
  }))$(selector).textContent=text;
  $("#search").placeholder="Find cases and tools";
  $("#search").setAttribute("aria-label","Search cases");
  $("#sort").setAttribute("aria-label","Sort cases");
  [...$("#sort").options].forEach((o,i)=>o.textContent=["Open first","Effort","Last pass","Requesters"][i]);
}
if(en)english();
$("#en").onclick=()=>{
  url.searchParams.set("lang",en?"zh":"en");
  url.hash=active;location.href=url.href;
};
let active=data.some(x=>x.id===location.hash.slice(1))?location.hash.slice(1):data[0].id;
let filter="all";
const stateOf=c=>K.summary(c,state);
function status(value){return el("span",trNames[value],"status "+value);}
function choose(c){
  active=c.id;location.hash=c.id;
  $("#workspace").classList.remove("show-list");$("#menu").setAttribute("aria-expanded","false");
  render();
  $("#detail h2")?.focus({preventScroll:true});
  if(matchMedia("(max-width:850px)").matches || $("article").getBoundingClientRect().top<0)
    $("article").scrollIntoView();
}
function list(){
  const search=$("#search").value.trim().toLowerCase();
  const sort=$("#sort").value;
  const options=data.filter(c=>{
    const v=stateOf(c);
    const haystack=[c.id,c.category,c.title,c.title_en,c.criteria,c.finding,c.source_case,c.source_project,
      ...v.current.map(r=>r.tool),...v.pending.flatMap(r=>[r.tool,r.credit])].join(" ").toLowerCase();
    return haystack.includes(search) && (filter==="all" || (filter==="pass")===(v.status==="pass"));
  });
  const rank=c=>sort==="easy"?c.difficulty:sort==="demand"?-stateOf(c).requesters:sort==="recent"?-Date.parse(stateOf(c).lastSuccess||"1970-01-01"):Number(stateOf(c).status==="pass");
  options.sort((a,b)=>rank(a)-rank(b));
  if(!options.some(c=>c.id===active))active=options[0]?.id;
  $("#topics").replaceChildren();
  $("#reset").hidden=options.length>0;
  const hint=$("#hint");hint.hidden=sort!=="demand"&&options.length>0;
  hint.textContent=options.length?t("所有题的独立请求者均为 0。","All requester counts are zero."):t("没有匹配项。试试其他题号。","No matches. Try another ID.");
  for(const c of options){
    const v=stateOf(c);
    const b=button(null,()=>choose(c),"row");
    b.setAttribute("aria-current",String(active===c.id));b.dataset.id=c.id;
    b.append(group("tags",el("span",category(c)),el("span",c.source_project+" · "+c.source_case.slice(0,8)),status(v.status)),el("span",title(c),"title"));
    $("#topics").append(b);
  }
  const count=data.filter(c=>stateOf(c).status!=="pass").length;
  $("#stats").textContent=t(count+" 待解 · "+(data.length-count)+" 已通过",count+" open · "+(data.length-count)+" passed");
  for(const b of document.querySelectorAll("[data-filter]")){
    b.setAttribute("aria-pressed",String(filter===b.dataset.filter));
    b.textContent=({all:t("全部","All"),open:t("待解","Open"),pass:t("已通过","Passed")})[b.dataset.filter];
    b.onclick=()=>{filter=b.dataset.filter;render();};
  }
}
function compact(value){
  if(typeof value==="string")return value;
  if(Array.isArray(value))return value.join(" · ");
  if(value===null)return "null";
  return JSON.stringify(value);
}
function compare(c,v){
  const r=v.base.find(x=>x.first);const i=r.first-1, input=c.inputs[i], actual=r.outputs[i], wanted=input.expected;
  const box=(label,text,ok)=>group("box"+(ok?" good":""),el("b",label),el("p",text));
  let got=compact(actual),expect=compact(wanted);
  let sub=r.tool+" · "+input.name;
  if(c.asset){
    const k=wanted.findIndex((x,j)=>actual[j]!==x);
    sub+=t(" · 第 "+(k+1)+" 项"," · ID "+(k+1));
    got=actual[k];expect=wanted[k];
  }else if(c.id==="missing"){
    const change=r.trace[i].changes[0];
    got=change.row+"  "+change.old+" → "+change.new;
    expect=change.row+"  "+change.old+t(" 不变"," unchanged");
    sub+=" · "+change.cell;
  }else if(c.source_project==="A07"){
    got=actual.tool+(c.decision_only?"":" · "+compact(actual.args));
    expect=c.decision_only?t("拒绝调用","No call"):wanted.tool+" · "+compact(wanted.args);
  }else if(c.category==="跨会话"&&typeof actual==="object"){
    const k=Object.keys(wanted).find(x=>wanted[x]!==actual[x]);
    got=k+" = "+actual[k];expect=k+" = "+wanted[k];
  }
  return group("example",el("div",sub,"meta"),group("compare",box(t("实际结果","Observed"),got),box(t("验收要求","Expected"),expect,true)));
}
function render(){
  list();renderFirstUse();
  const c=data.find(c=>c.id===active), d=$("#detail");
  if(!c){d.replaceChildren(el("h2",t("没有符合条件的题目","No matching cases")));return;}
  const v=stateOf(c), heading=el("h2",title(c));heading.tabIndex=-1;
  const tag=group("tags",el("span",category(c)+" · "+c.source_project+" / "+c.source_case),status(v.status));
  const tools=group("tools",link(t("下载最小包 ↓","Download ZIP ↓"),"packs/"+c.id+".zip","primary"),
      button(t("检查我的解法","Check my answer"),()=>answer(c)));
  const info=group("info",el("span",t("通过方案 ","Passing methods ")+v.passed+" / "+v.current.length),
    el("span",t("复判 ","Checked ")+c.checked),el("span",t("买家预算未知","Buyer budget unknown")));
  const cases=fold(t("查看输入和期望输出","Inputs and expected outputs"));
  if(c.asset)cases.append(link(t("下载原始 PDF","Download PDF"),c.asset,"outline"));
  if(c.context)cases.append(code(c.context));
  if(c.description)cases.append(code(c.description));
  cases.append(code(c.inputs));
  const runs=fold(t("逐项复判记录","Replay details")+" · "+v.checks);
  runs.append(el("p",t("在 "+v.checks+" 项检查中，"+v.failed+" 项未通过。每个方案需全过才算解决。",v.failed+" of "+v.checks+" checks failed. A method must pass every check.")));
  if(c.source_project==="A07"){
    const traces=v.base.flatMap(r=>r.trace), correct=traces.filter(x=>x.decision).length;
    runs.append(el("p",t("正确决策 ","Correct decisions ")+correct+" / "+traces.length+
      (c.decision_only?t(" · 拒答题不计文件交付。"," · No file delivery expected."):
      t(" · 正确交付 "," · Correct deliveries ")+traces.filter(x=>x.delivery).length+" / "+traces.length)));
  }
  for(const r of v.base){
    const row=fold(r.tool+"　"+r.passed+" / "+r.total+"　"+trNames[r.status],
      el("div",r.version,"meta"),code({checks:r.checks,outputs:r.outputs,trace:r.trace,sql:r.sql}));
    runs.append(row);
  }
  if(c.note)runs.append(el("p",c.note));
  runs.append(el("p",t("来源与文件摘要","Source paths and file hashes")),code(c.provenance));
  if(c.model)runs.append(code(c.model));
  const help=fold(t("如何复跑和提交结果","Replay and contribute"),
    el("p",t("解压后在该目录运行下列命令。第一条复查原输出，第二条读取你填好的模板。需要 Node.js 20 以上。","Unzip, replay and fill in the template before the second command. Requires Node 20+.")),
    code("node core.js case.json\nnode core.js case.json answer.json"),
    el("p",t("自报结果只留在本机。另一次运行可通过命令行复核。","Self-reports stay local. Use the CLI to compare a separate run.")));
  d.replaceChildren(tag,heading,el("p",t(c.finding,names[c.id][0])),tools,compare(c,v),info,
    el("h3",t("怎样算通过","Acceptance criteria")),el("p",t(c.criteria,names[c.id][1])),el("hr"),cases,runs,help);
  if(v.pending.length){
    d.append(el("h3",t("我的自报 · 未复核","My unreviewed reports")));
    for(const r of v.pending){
      d.append(group("listing",el("span",r.tool+" "+r.version),status(r.status),el("span",r.passed+"/"+r.total+" · "+r.date,"meta"),
        button(t("下载","Save"),()=>download(c.id+"-report.json",state.reports.find(x=>x.id===r.id).answer)),
        button(t("撤回","Withdraw"),()=>{
          K.withdraw(state,r.id);const ok=persist();render();
          notify(ok?t("已从本地记录和检索中撤回。","Removed locally."):onlyHere);
        })));
    }
  }
}
function problem(){
  const error=el("p");error.id="error";error.setAttribute("role","alert");return error;
}
function pickFile(fn,err){
  const input=el("input");input.type="file";input.accept=".json,application/json";
  input.setAttribute("aria-label",t("选择 JSON 文件","Choose JSON"));
  input.onchange=async()=>{
    const file=input.files[0];
    if(!file)return;
    try{
      if(file.size>1500000)throw new Error(t("请使用小于 1.5 MB 的文件。","The file must be under 1.5 MB."));
      const raw=await file.text();err.textContent="";fn(raw);
    }catch(e){err.textContent=e.message;input.value="";}
  };
  return input;
}
function answer(c){
  const area=el("textarea"),err=problem(),res=el("div");
  area.id="response";area.rows=9;area.spellcheck=false;area.value=JSON.stringify(K.template(c),null,2);
  area.setAttribute("aria-label",t("解法 JSON","Answer JSON"));
  area.oninput=()=>{res.replaceChildren();err.textContent="";};
  const file=pickFile(raw=>{area.value=raw;area.oninput();},err);
  const check=button(t("开始判分","Check outputs"),()=>{
    res.replaceChildren();err.textContent="";
    try{
      const r=K.read(area.value), v=K.judge(c,r);
      const report=el("p",trNames[v.status]+"　"+v.passed+" / "+v.total);
      report.setAttribute("role","status");res.append(report);
      if(v.first){
        const i=v.first-1;
        res.append(el("p",t("第一处不符 · ","First mismatch · ")+c.inputs[i].name),code(t("实际  ","Observed  ")+JSON.stringify(r.outputs[i])+"\n"+t("期望  ","Expected  ")+JSON.stringify(c.inputs[i].expected)));
      }
      res.append(group("tools",button(t("导出解法","Download"),()=>download(c.id+"-answer.json",r)),
        button(t("保存为未复核自报","Save unreviewed"),()=>{
          try{
            const snap=structuredClone(state);K.submit(snap,c,r);K.read(JSON.stringify(snap));state=snap;
            const ok=persist();closeModal();render();
            notify(ok?t("已保存在本机，未影响通过率。","Stored locally. Scores unchanged."):onlyHere);
            $("#detail h3:last-of-type")?.scrollIntoView();
          }catch(e){err.textContent=e.message;}
        })));
      res.scrollIntoView({block:"nearest"});
    }catch(e){err.textContent=en?"Check JSON, case ID, tool, version, evidence file and "+c.inputs.length+" outputs. "+e.message:e.message;}
  },"primary");
  modal(t("本地判分","Grade locally")+" · "+c.id,
    el("p",t("把 outputs 的 null 替换为你的结果。每项对应一份输入。判分只比较内容，不会打开证据文件。","Replace the nulls in outputs, one per input. Evidence files are never opened.")),
    file,area,group("tools",check,button(t("下载模板","Get template"),()=>download("answer.json",K.template(c)))),err,res);
}
function renderFirstUse(){
  const n=$("#firstuse"), {records,groups}=K.summarizeB05(state);
  n.hidden=records===0;
  const desc=t("B05 首次使用 · ","B05 first use · ")+records+t(" 条记录 · 未计入需求"," records · excluded from demand");
  const names={entry:"入口",format:"格式",save:"保存",none:"无卡点",unknown:"未知",completed:"完成",abandoned:"放弃",closed:"关闭",fault:"异常",lost:"丢失",simulated:"模拟",observed:"观察",reported:"自报"};
  n.replaceChildren(fold(desc,el("p",t("只按代号去重。一次观察不代表一名请求者。","Deduplicated by event ID. No requester counts are inferred.")),
    ...groups.map(r=>el("p",[r.case_id,...[r.kind,r.stage,r.outcome].map(x=>t(names[x],x)),r.count].join(" · "))),
    button(t("下载匿名汇总","Export aggregates"),()=>download("b05-summary.json",K.summarizeB05(state)))));
}
$("#import").onclick=()=>{
  const err=problem(),result=el("p");result.setAttribute("role","status");
  const file=pickFile(raw=>{
    result.textContent="";
    const v=structuredClone(state);const report=K.importB05(v,K.read(raw));
    K.read(JSON.stringify(v));state=v;
    const ok=persist();renderFirstUse();
    result.textContent=t("去重和撤回后共 "+report.records+" 条。",report.records+" active records after deduplication and withdrawals.")+
      (ok?t("已保存在本机。"," Saved locally."):onlyHere);
  },err);
  modal(t("导入 B05 首次使用记录","Import B05 first-use records"),el("p",t("请选择获准分享的匿名 JSON。导入后保存在本机，不计入真实请求。同一代号只收一次，撤回文件优先。","Use approved, de-identified JSON only. Imports stay local and never count as demand. Withdrawals override older imports.")),file,err,result);
};
$("#guide").onclick=()=>modal(t("读榜说明","Reading the board"),
  el("h3",t("一次失败说明什么？","What a failure means")),
  el("p",t("合成输入上，一个方案的一次检查没过。这里只复判已记录的输出，没有重新调用模型。每个方案须通过本题所有检查；出现一个通过方案，这道题就移入已通过。","Each failed check belongs to a specific method on synthetic input. Recorded model outputs are re-scored without fresh inference. One method passing every check closes that case.")),
  el("h3",t("哪些算真实需求？","What counts as demand?")),
  el("p",t("只计授权、可去重的真实委托或求助。卖家的价格、B05 首次使用记录、实验与自报均不计入。当前 0 位请求者，市场规模和付费意愿未知。","Only approved, deduplicated buyer commissions or help requests qualify. Seller prices, B05 events, lab trials and self-reports are excluded. Market size and willingness to pay are unknown.")),
  el("p",t("难度按额外依赖和步骤排序。换表及字段题只需对比 JSON。PDF 或工具题还要核对输入文件或调用约定。","Effort reflects dependencies and steps. PDF and tool cases need an extra artifact or tool contract.")),
  el("p",t("仅在本地保存你主动保存的结果和 B05 导入。部分浏览器不支持双击页面持久存储，请自行导出备份。","Only saved answers and B05 imports use local storage. Export a backup if file storage is unavailable.")));
$("#clear").onclick=()=>modal(t("清除我的记录","Clear my data"),
  el("p",t("清除本页保存的解法和 B05 数据，包括撤回代号。清除后重新导入旧文件会恢复旧记录。已下载的文件不会被修改。","This clears local answers and B05 data, including withdrawal IDs. Old imports can reappear. Downloaded files stay unchanged.")),
  button(t("确认清除","Confirm clear"),()=>{
    try{localStorage.removeItem(DB);blocked=false;}catch{blocked=true;}
    state=K.empty();render();closeModal();notify(blocked?onlyHere:t("已清除本页存储。","Local data cleared."));
  },"primary"));
function lane(human){
  $("#workspace").hidden=human;$("#human").hidden=!human;
  $("#requests").setAttribute("aria-pressed",String(human));
  $("#experiments").setAttribute("aria-pressed",String(!human));
}
$("#requests").onclick=()=>lane(true);
$("#experiments").onclick=$("#back").onclick=()=>lane(false);
$("#menu").onclick=()=>{
  $("#workspace").classList.add("show-list");
  $("#menu").setAttribute("aria-expanded","true");
  $("#search").focus();
};
$("#search").oninput=$("#sort").onchange=render;
$("#reset").onclick=()=>{$("#search").value="";filter="all";render();$("#search").focus();};
restore();render();
