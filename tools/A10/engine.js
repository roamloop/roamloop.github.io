"use strict";
if (typeof module!=="undefined") {
  require("./corpus.js");
  require("./catalog.js");
}
globalThis.CapabilityDesk = (() => {
  const {dict,requireThat,importCatalog,normalized,validateArguments}=globalThis.CapabilityDeskCatalog;
  const examples=["离线，把双栏编号先读左栏再读右栏","按行读 PDF 编号","只读查询订单状态"];
  const synonyms={
    weather:["天气","气温","forecast"],order:["订单","orders"],status:["状态","进度"],ticket:["工单","tickets"],
    invoice:["发票","invoices"],customer:["客户","customers"],mail:["邮件","email","emails"],
    list:["列出","列表","列举","lists"],search:["查找","搜索","检索","查询","查阅","lookup","find","query","get","read","fetch","查看","读取"],
    create:["新增","生成","创建","新建","add"],delete:["删除","移除","remove"],update:["更新","修改","edit","change"],cancel:["取消","撤销"],send:["发送","寄出"],
    convert:["转换","转为","转成","转换成"],export:["导出"],import:["导入"],validate:["校验","检查","验证","check"],
    file:["文件","files"],merge:["合并","拼接","combine"],extract:["提取","抽取"],pdf:["文档"],
    id:["编号","单号","序号","号码","identifier","identifiers","ids"],column:["按栏","左栏","分栏","双栏","两栏","columns"],
    row:["按行","逐行","每行","rows"],image:["图片","扫描","图像","images"],deduplicate:["去重","dedupe"],
    price:["价格","报价","定价"],stock:["库存","存量","inventory"],product:["商品","产品","products"],
    calendar:["日历","日程"],event:["事件","活动","events"],translate:["翻译"],currency:["货币","汇率"],
    address:["地址"],city:["城市"],flight:["航班","flights"],issue:["问题","issues"],log:["日志","logs"],
    task:["任务","tasks"],package:["包裹","包裹号","parcel"],track:["追踪","跟踪","tracking"],shipment:["物流","运输"],
    word:["词数","单词","words"],text:["文本","文字"],user:["用户","users"],count:["统计","计数"],sort:["排序"],compress:["压缩"],resize:["缩放","调整大小"]
  };
  const aliases=new Map(Object.entries(synonyms).flatMap(([key,words])=>words.map(w=>[w,key])));
  const writeActions=new Set(["create","delete","update","cancel","send","export","import"]);
  const omit=new Set("for the with and a an to of from by in my me is on can i how do tools tool using offline online free only local read only cli mcp api openapi no without please use first left right then before after columnwise rowwise 按照 要求 离线 联网 免费 本地 只读 工具 帮我 需要 必须 不要 直接 可以 一个".split(" "));
  const actions=new Set("search list create delete update cancel send convert export import validate merge extract deduplicate translate track count sort compress resize".split(" "));
  function tokens(raw){
    const words=raw.normalize("NFKC").replace(/([a-z])([A-Z])/g,"$1 $2").toLowerCase().match(/[a-z0-9]+|[\u3400-\u9fff]+/g) ?? [];
    const bag=new Set();
    for(const term of words){
      if (/^[a-z0-9]/.test(term)) {if (!omit.has(term)) bag.add(aliases.get(term) ?? term); continue;}
      for(let i=0;i<term.length-1;i++){
        const word=term.slice(i,i+2);
        if(!omit.has(word)) bag.add(aliases.get(word) ?? word);
      }
      for (const [key,alias] of aliases) if (key.length>2 && term.includes(key)) bag.add(alias);
    }
    return bag;
  }
  const choices={kind:["mcp","openapi","cli"],offline:[true,false],read_only:[true,false],
    input_kind:["pdf","image","text","json","csv"],layout:["columns","rows"]};
  function parse(task,overrides=null){
    requireThat(typeof task==="string" && task.length<=4096,"任务应为 4096 字符以内的文字");
    const q=task.normalize("NFKC").toLowerCase();
    const constraints={},clarify=[];
    function pick(key,a,b){
      if(a && b) clarify.push(key);
      else if(a || b) constraints[key]=choices[key][a?0:1];
    }
    pick("offline",/离线|本地|不联网|无需联网|禁止联网|不能联网|\boffline\b|without internet|\blocal(?:ly)?\b/.test(q),/必须联网|仅联网|只用在线|online only|must be online/.test(q));
    pick("layout",/按栏|逐栏|逐列|按列|先.{0,3}左.{0,8}右|左栏.{0,5}右栏|\bby columns?\b|column[- ]?(first|wise|major)|left.{0,15}right/.test(q),/按行|逐行|每行|一行一行|\bby rows?\b|row[- ]?(first|wise|major)|line by line/.test(q));
    if (/图片|图像|扫描|\b(image|scan|scanned)\b/.test(q)) constraints.input_kind="image";
    else if (/pdf|双栏|两栏|左栏|右栏/.test(q)) constraints.input_kind="pdf";
    if (/只读|禁止写|不修改|read[ -]?only/.test(q)) constraints.read_only=true;
    if (/免费|零元|(?<![0-9.])0\s*元|\bfree\b|\$0(?![\d.])|zero cost/.test(q)) constraints.max_cost=0;
    const modes=["mcp","openapi","cli"].filter(k=>new RegExp("\\b"+k+"\\b").test(q));
    if(modes.length===1) constraints.kind=modes[0];
    requireThat(overrides===null || dict(overrides),"条件应为 JSON 对象");
    for(const [key,value] of Object.entries(overrides ?? {})){
      requireThat(Object.hasOwn(choices,key) || key==="max_cost","未知条件 "+key);
      if(value===null) delete constraints[key];
      else {
        requireThat(key==="max_cost"? Number.isFinite(value) && value>=0:choices[key].includes(value),"条件值无效 "+key);
        constraints[key]=value;
      }
    }
    return {constraints,clarify:clarify.filter(key=>!Object.hasOwn(overrides ?? {},key))};
  }
  function score(task,t,query){
    if([t.name,t.id].some(name=>name.toLowerCase()===task.trim().toLowerCase())) return {score:10000,hits:["名称完全相同"]};
    const names=tokens(t.name), descriptions=tokens(t.description);
    const props=tokens(Object.entries(t.inputSchema.properties).map(([k,v])=>k+" "+(v.description ?? "")).join(" "));
    const hits=[],entities=[...query].filter(k=>!actions.has(k));
    let score=0;
    for (const word of query){
      const points=names.has(word)?5:descriptions.has(word)?3:props.has(word)?1:0;
      if (points) { hits.push(word);score+=points; }
    }
    if(entities.length && !entities.some(k=>hits.includes(k))) score=0;
    // A matching noun cannot substitute for a missing write operation.
    const wrongAction=[...query].some(k=>writeActions.has(k) && !names.has(k) && !descriptions.has(k));
    return {score,hits,wrongAction};
  }
  function interval(passed,n){
    if(!n) return null;
    const z=1.96,p=passed/n,q=1+z*z/n,a=p+z*z/(2*n),b=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n));
    return [Math.max(0,(a-b)/q),Math.min(1,(a+b)/q)];
  }
  function builtin(){
    const corpus=globalThis.CapabilityDeskPDF;
    return corpus.tools.map(tool=>({...tool,id:"pdf:cli:"+tool.name,kind:"cli",source:"A01",offline:true,cost:0,read_only:true,
      input_kind:"pdf",required:["pdf"],inputSchema:{type:"object",required:["pdf"],properties:{pdf:{type:"string",minLength:1}}}}));
  }
  function search(task,overrides=null,catalog=null){
    const {constraints:c,clarify}=parse(task,overrides);
    const pdf=catalog===null;
    const entries=pdf?builtin():Array.isArray(catalog)?normalized(catalog):importCatalog(catalog);
    const candidates=[], excluded=[];
    const result={schema_version:1,project_id:"A10",task,constraints:c,clarify,examples,candidates,excluded,status:"empty"};
    if(!task.trim()) return result;
    if(clarify.length) return {...result,status:"clarify"};
    const query=tokens(task);
    const exact=t=>[t.name,t.id].some(k=>k.toLowerCase()===task.trim().toLowerCase());
    const direct=!pdf && entries.some(exact);
    const related=/pdf|编号|序号|双栏|按栏|按行|先左后右|两栏|左栏|右栏|分栏|图片页|扫描页|\b(column|row|columns|rows|ids|identifiers|reading order)\b/i.test(task);
    for(const t of entries){
      const {score:points,hits,wrongAction}=score(task,t,query);
      const blocked=[],unknown=[];
      if(c.kind && c.kind!==t.kind) blocked.push("调用方式不同");
      const test=(key,condition,reason)=>{
        if(t[key]==null) unknown.push(key);
        else if(!condition) blocked.push(reason);
      };
      if(c.offline===true) test("offline",t.offline,"只能联网使用");
      if(c.read_only===true) test("read_only",t.read_only,"不符合只读要求");
      if(c.max_cost!=null) test("cost",t.cost<=c.max_cost,"费用超过上限");
      if(c.input_kind) test("input_kind",t.input_kind===c.input_kind,pdf && c.input_kind==="image"?"图片页没有文字层，这条路径不含 OCR":"输入类型不符");
      if(pdf && (!related || /翻译|压缩|水印|合并|签名|拆分|旋转|加密|\b(merge|split|translate|compress|sign|encrypt)\b/i.test(task))) blocked.push("仅能提取 PDF 编号并检查顺序");
      if(direct && !exact(t)) blocked.push("与指定的工具名不同");
      else if(!pdf && !points) blocked.push("没有匹配任务的词");
      else if(!pdf && wrongAction) blocked.push("说明未提及要求的操作");
      if(blocked.length) {
        excluded.push({id:t.id,name:t.name,title:t.title,version:t.version,kind:t.kind,reasons:blocked});
        continue;
      }
      const corpus=globalThis.CapabilityDeskPDF;
      const evidence=pdf && c.layout?corpus.samples.filter(e=>e.layout===c.layout && e.name===t.name && e.version===t.version && e.environment===corpus.environment):[];
      const total=evidence.length,passed=evidence.filter(e=>e.pass).length;
      const ci=interval(passed,total);
      const state=passed && !unknown.length?"verified":"trial";
      const reasons=[];
      if(pdf && !c.layout) reasons.push("请指定先读左栏还是逐行读，再比较结果");
      else if(total) reasons.push("相同顺序的样本通过 "+passed+"/"+total);
      else reasons.push("只有工具说明，尚无同条件实测");
      if(total===1) reasons.push("只有一个样本，请换一个来源复测");
      if(unknown.length) reasons.push("待确认"+unknown.map(k=>({offline:"离线能力",read_only:"只读权限",cost:"费用",input_kind:"输入类型"})[k]).join("、"));
      if(t.partial) reasons.push("目录还有下一页，本次仅比较已导入的工具");
      const command=evidence[0]?.command ?? null;
      const ms=total?evidence.reduce((s,x)=>s+x.ms,0)/total:null;
      const trial=pdf?"用一页带文字的 PDF 和每行一个编号的答案复测。":"先填入一组虚构参数并检查格式，再用已知答案验证工具选择。";
      const relevance=pdf?Math.round((ci?.[0] ?? 0)*10000):points;
      candidates.push({...t,rank:null,score:relevance,hits:pdf?[]:hits,state,reasons,passed,total,unknown,interval:ci,
        mean_ms:ms,command,trial,evidence,environment:pdf?corpus.environment:null,date:pdf?corpus.date:null});
    }
    function compare(a,b){
      return Number(!!a.unknown.length)-Number(!!b.unknown.length) || b.score-a.score;
    }
    // Preserve rank ties. Show the named layout first for readability only.
    candidates.sort((a,b)=>compare(a,b) || (pdf?Number(b.name===c.layout)-Number(a.name===c.layout):0));
    candidates.forEach((t,i)=>t.rank=i===0 || compare(candidates[i-1],t)!==0?i+1:candidates[i-1].rank);
    result.status=candidates.some(t=>t.state==="verified")?"matched":candidates.length?"trial":"no_match";
    return result;
  }
  function evaluate(cases,catalog=null){
    requireThat(Array.isArray(cases) && cases.length>0 && cases.length<=200,"请提供 1 到 200 条选择测试");
    const rows=cases.map(item=>{
      requireThat(dict(item) && (typeof item.expected==="string" && !!item.expected || item.expected===null),"每条测试需要 expected 工具名、ID 或 null");
      const r=search(item.task,item.constraints ?? null,catalog);
      const leaders=r.candidates.filter(t=>t.rank===1);
      const pass=item.expected===null?r.status==="no_match":
        leaders.length===1 && !leaders[0].unknown.length && [leaders[0].name,leaders[0].id].includes(item.expected);
      return {task:item.task,expected:item.expected,leaders:leaders.map(t=>t.id),status:r.status,pass,unknown:leaders.flatMap(t=>t.unknown)};
    });
    return {passed:rows.filter(r=>r.pass).length,total:rows.length,rows,invoked:false};
  }
  return {search,importCatalog,validateArguments,evaluate,parse,examples};
})();
if (typeof module!=="undefined") module.exports=globalThis.CapabilityDesk;
