'use strict';
const $=id=>document.getElementById(id);
const add=(node,tag,text,cls)=>{
  const x=document.createElement(tag);
  if(text!=null)x.textContent=text;
  if(cls)x.className=cls;
  node.append(x);
  return x;
};
const key={rows:'按行',columns:'按栏',native:'原顺序'};
const names={direct:'直接按栏',first:'只试首页',strata:'每种版式试一页',all:'三种方法全跑'};
const kinds={single:'单栏',dual:'双栏',no_match:'规则未匹配',rotated:'需转正',no_text:'无文字层'};
const why={budget:'超预算',time:'超时',unknown:'缺少报价',coverage:'覆盖不足',quality:'无方法达标',unscored:'缺验收条件',holdout:'缺独立留出页'};
const date=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const cash=x=>x==null?'—':'¥'+(x/100).toFixed(2);
const seconds=x=>+(x/1000).toFixed(3)+' 秒';
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const moduleUrl=s=>URL.createObjectURL(new Blob([bytes(s)],{type:'text/javascript'}));
const pause=()=>new Promise(resolve=>setTimeout(resolve,12));
const str=(e)=>e.name==='PasswordException'?'文件有密码，请使用可读取的副本。':/[\u3400-\u9fff]/.test(e.message)?e.message:'读取失败。请检查文件格式、页数和版本，再重新选择。';
const dayNote=c=>c.credit&&c.expires<date()?'免费额度已过期，已按原价重算。':'';
let state=null, job=null;
const seen=new Set(),templates=[];
function wasSeen(raw,split){
 return raw.hashes.some(h=>seen.has(h))||split.hold.some(p=>{
   const x=Trial.signature(p);
   return templates.some(t=>Trial.near(x,t));
 });
}
function remember(pages){
 for(const p of pages){
   const sig=Trial.signature(p);
   if(!templates.some(t=>Trial.near(t,sig)))templates.push(sig);
 }
}
function error(msg=''){
 $('error').hidden=!msg;
 $('error').textContent=msg;
 if(msg)$('error').focus();
}
function toggle(locked){
 for(const id of ['sample','load','reopen','reset','settingsBtn','apply','run','amount','slider','export','delivery','recipe'])$(id).disabled=locked;
 $('busy').hidden=!locked;
 $('settings').hidden=locked||!state||!$('settings').open;
 $('settingsBtn').setAttribute('aria-expanded',String($('settings').open));
}
function progress(msg){
 if(job?.cancel)throw Error('操作已取消。原有结果仍保留，重新执行不会重复计算已有结果。');
 $('progress').textContent=msg;
}
async function action(f){
 if(job)return;
 job={cancel:false};toggle(true);error();
 try{await f();}
 catch(e){error(str(e));}
 finally{job=null;toggle(false);$('empty').hidden=!!state;}
}
$('cancel').onclick=()=>{if(job)job.cancel=true};
class LocalData{
 async fetch({kind,filename}){
   if(kind==='cMapUrl'&&Object.hasOwn(viewer.maps,filename))return bytes(viewer.maps[filename]);
   throw Error('缺少字体映射，请使用其他 PDF 副本。');
 }
}
async function parse(files,pattern){
 Engine.compile(pattern);
 if(!files.length||files.length>40||files.reduce((n,f)=>n+f.size,0)>32*1024*1024)throw Error('请选择 1 至 40 个 PDF，总计不超过 32 MiB。');
 const out=[],hashes=[],start=performance.now();
 let count=0;
 for(const [k,file] of files.entries()){
   progress('读取文件 '+(k+1)+' / '+files.length);
   const data=new Uint8Array(await file.arrayBuffer());
   if(!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))throw Error('第 '+(k+1)+' 份不是有效的 PDF。请换完整文件。');
   const hash=await crypto.subtle.digest('SHA-256',data);
   hashes.push(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join(''));
   const loading=pdfjsLib.getDocument({data,verbosity:0,disableWorkerRendering:true,useWorkerFetch:false,
    BinaryDataFactory:LocalData,isEvalSupported:false,useWasm:false,maxImageSize:24000000,stopAtErrors:true});
   try{
     const doc=await loading.promise;
     if(doc.numPages+out.length>200)throw Error('样本最多 200 页，请分批选择文件。');
     for(let j=1;j<=doc.numPages;j++){
        progress('文件 '+(k+1)+' / '+files.length+' · 第 '+j+' / '+doc.numPages+' 页');
        const page=await doc.getPage(j), content=await page.getTextContent();
        const x=Engine.readPage(page.getViewport({scale:1}),content,pattern);
        if(page.rotate)x.status='rotated';
        count+=x.boxes.length;
        if(count>20000)throw Error('编号超过 2 万个，请拆分文件或收紧编号规则。');
        delete x.snippets;
        out.push({...x,i:out.length+1,file:k+1,page:j});
        if(j%4===0)await pause();
     }
   }finally{await loading.destroy()}
 }
 return {pages:out,hashes,preflight_ms:Math.round(performance.now()-start)};
}
function assign(raw,wants,count,groups,pattern){
 if(!Array.isArray(wants)||wants.length&&wants.length!==raw.pages.length)throw Error('共 '+raw.pages.length+' 页。请为每页填一行答案，缺答案用减号。');
 if(!Array.isArray(groups)||groups.some(g=>typeof g!=='string'||!g||g.length>64)||groups.length&&groups.length!==raw.pages.length)throw Error('组名数量必须与总页数相同。');
 if(count!=null&&(!Number.isInteger(count)||count<1||count>500))throw Error('每页数量请填 1 至 500 的整数。');
 const pages=raw.pages.map((p,i)=>{
   const want=wants[i]??null;
   if(want!==null){if(!Array.isArray(want)||want.some(x=>typeof x!=='string'))throw Error('请检查第 '+(i+1)+' 页的答案。');Engine.verify(want,pattern)}
   return {...p,want,count,family:groups[i]||null};
 });
 return Trial.partition(pages);
}
function writeInputs(s){
 const {config:c,pattern,wants,count,groups}=s;
 $('pattern').value=pattern;
 $('answers').value=wants.map(x=>x?x.join(' '):'-').join('\n');
 $('groups').value=groups.join(' ');
 $('count').value=count??'';
 for(const k of ['floor','retry','fee','beneficiary','credit','expires'])$(k).value=c[k];
 $('deadline').value=c.deadline/1000;$('budget').value=c.budget/100;
 $('quoted').checked=!!c.prices;
 for(const m of Trial.methods){
   $('price'+m).value=(c.prices||Trial.defaults().prices)[m];$('wait'+m).value=c.wait[m];
 }
 priced();
}
function priced(){
 document.querySelectorAll('.priced').forEach(x=>x.hidden=!$('quoted').checked);
}
function numeric(id,factor=1){
 const f=$(id);
 if(f.value.trim()===''||!f.checkValidity()){
   $('settings').open=true;f.reportValidity();
   throw Error('请检查「'+(f.labels?.[0]?.textContent.trim()||'总页数')+'」是否已填且在范围内。');
 }
 return Math.round(f.valueAsNumber*factor);
}
function readInputs(){
 const quoted=$('quoted').checked;
 const byMethod=id=>Object.fromEntries(Trial.methods.map(m=>[m,numeric(id+m)]));
 const config={floor:numeric('floor'),deadline:numeric('deadline',1000),budget:quoted?numeric('budget',100):0,
  prices:quoted?byMethod('price'):null,wait:byMethod('wait'),credit:quoted?numeric('credit'):0,expires:$('expires').value,
  fee:quoted?numeric('fee'):0,retry:numeric('retry'),beneficiary:$('beneficiary').value};
 const pattern=$('pattern').value.trim();
 Engine.compile(pattern);
 const wants=$('answers').value.trim()?$('answers').value.trim().split(/\r?\n/).map(x=>x.trim()==='-'?null:x.trim().split(/\s+/)):[];
 return {config,pattern,wants,count:$('count').value?numeric('count'):null,groups:$('groups').value.trim().split(/\s+/).filter(Boolean)};
}
async function openBatch(files,sample,opts={}){
 const pattern=opts.pattern||Engine.pattern;
 const raw=await parse(files,pattern);
 const wants=opts.wants??(sample?Samples[sample].want:[]);
 const groups=opts.groups||[], count=opts.count??null;
 const split=assign(raw,wants,count,groups,pattern);
 const config=opts.config??{...Trial.defaults(),...(!sample?{prices:null}:{})};
 const n=opts.n??(sample?100:split.pages.length);
 Trial.check(config,n,split.pages.length);
 progress('分组完成');
 state={files,sample,raw,wants,groups,count,split,pattern,config,n,
   ledger:new Trial.Ledger(),replay:wasSeen(raw,split),pilot:null,audit:null};
 $('sample').value=sample;
 $('settings').open=!sample;
 $('fileMap').textContent=files.map((f,i)=>'文件 '+(i+1)+' · '+f.name).join(' / ');
 writeInputs(state);show();
}
async function demo(k,opts){
 if(!Object.hasOwn(Samples,k))throw Error('未找到这个示例，请重新选择。');
 return openBatch([new File([bytes(Samples[k].pdf)],k+'.pdf')],k,opts);
}
async function apply(){
 const opts=readInputs(),s=state;
 Trial.check(opts.config,s.n,s.split.pages.length);
 if(opts.pattern!==s.pattern){
   await openBatch(s.files,s.sample,{...opts,n:s.n});
 }else{
   const split=assign(s.raw,opts.wants,opts.count,opts.groups,opts.pattern);
   const diff=['wants','count','groups'].some(k=>JSON.stringify(opts[k])!==JSON.stringify(s[k]));
   if(diff||s.audit&&JSON.stringify(s.config)!==JSON.stringify(opts.config)){
     s.replay||=wasSeen(s.raw,split);s.pilot=s.audit=null;s.ledger=new Trial.Ledger();
   }
   Object.assign(s,opts,{split});s.ranges=null;show();
 }
 $('settings').open=false;
}
function pageIcon(p){
 const root=document.createElementNS('http://www.w3.org/2000/svg','svg');
 root.setAttribute('viewBox','0 0 40 50');root.setAttribute('aria-hidden','true');
 function rect(x,y,w,h,fill){
    const r=document.createElementNS(root.namespaceURI,'rect');
    for(const [k,v] of Object.entries({x,y,width:w,height:h,fill}))r.setAttribute(k,v);
    root.append(r);
 }
 rect(0,0,40,50,'#7c9588');rect(1,1,38,48,'#f5f8ef');
 for(const b of p.boxes.slice(0,40))rect(2+34*b.x/p.width,2+32*b.y/p.height,Math.max(4,34*b.w/p.width),1.5,'#305d4e');
 const number=document.createElementNS(root.namespaceURI,'text');
 number.setAttribute('x',20);number.setAttribute('y',47);number.setAttribute('text-anchor','middle');
 number.setAttribute('font-size',14);number.setAttribute('fill','#143e34');number.textContent=p.i;
 root.append(number);return root;
}
function showMap(s){
 const t=s.split;
 $('source').textContent=(s.sample?'自制清单':'本机样本')+' · '+t.pages.length+' 页';
 $('badge').textContent=t.strata.map(k=>kinds[k]).join('、');
 const answered=t.pages.filter(p=>p.want).length;
 $('contract').textContent=(answered?'核对顺序 '+answered+' 页。':'')+
   (answered<t.pages.length?s.count?'其余按每页 '+s.count+' 个编号验收，不核对顺序。':'缺答案的页仅作预览。':'')+'达标下限 '+s.config.floor+'%。';
 $('map').replaceChildren();
 for(const [label,pages,desc] of [['试跑',t.pilot,'每类选一页'],[s.replay?'复跑':'留出',t.hold,s.audit?'已核对':'选定后核对'],['同组',t.repeat,'不作验证']]){
    if(label==='同组'&&!pages.length)continue;
    const row=add($('map'),'div',null,'group');
    add(row,'strong',label+' '+pages.length);
    const icons=add(row,'div');
    icons.setAttribute('role','img');
    icons.setAttribute('aria-label',pages.length?'第 '+pages.map(p=>p.i).join('、')+' 页':'无');
    for(const p of pages.slice(0,4))icons.append(pageIcon(p));
    if(pages.length>4)add(icons,'span','另 '+(pages.length-4)+' 页');
    add(row,'span',desc);
 }
 const unread=t.pages.filter(p=>p.status!=='ok');
 $('warn').textContent= [
   unread.length?'第 '+unread.slice(0,5).map(p=>p.i).join('、')+' 页'+(unread.length>5?'等':'')+'无法正常提取。请先做文字识别、检查规则或转正。':'',
   t.missing.length?'缺少独立的'+t.missing.map(k=>kinds[k]).join('、')+'验证页。请补充另一种模板。':'',
   s.replay?'已查看过相同文件或近似的留出版式，本次为复跑。':''
 ].filter(Boolean).join(' ');
}
function renderPlans(s){
 const {n,config:c}=s, t=s.split.pilot.length;
 const plan=s.pilot?Trial.plan(s.pilot,n,c,date()):null;
 s.plan=plan;
 const box=$('plans');box.replaceChildren();
 $('basis').textContent=(c.prices?'模拟报价':'无报价')+' · 实付未知';
 $('volumeNote').textContent='含样本 '+s.split.pages.length+' 页。' + (c.prices?'预算 '+cash(c.budget)+'，':'')+'限时 '+seconds(c.deadline)+'。';
 const all=Trial.bill('all',null,n,n,c,date()),fixed=Trial.bill('direct','columns',n,0,c,date());
 const before=[fixed,Trial.bill('first',null,n,1,c,date()),Trial.bill('strata',null,n,t,c,date()),all];
 for(const item of plan?[plan.direct,plan.first,plan.strata,plan.all]:before){
   const win=plan?.selected===item&&s.audit?.outcome!=='reject';
   const row=add(box,'div',null,'cost'+(win?' win':''));
   const only=!plan&&['first','strata'].includes(item.strategy);
   add(row,'strong',names[item.strategy]);
   add(row,'strong',(only?'试跑 ':'')+(c.prices?cash(item.total??item.trial):item.units+' 次'));
   let note=(item.reason&&item.reason!=='unknown'?why[item.reason]+' · ':'')+
   (only?'待选定后算全批':item.method?key[item.method]+' · '+seconds(item.wait):item.strategy==='all'?item.units+' 次 · '+seconds(item.wait):'只列试跑用量');
   if(plan&&item.method&&item.trial_pages&&c.prices)note+=' · 含试跑 '+cash(item.trial);
   if(!only&&item.strategy==='direct'&&!plan)note+=' · 尚未核对';
   if(item.reason==='coverage')note+='，漏看'+s.split.strata.slice(1).map(k=>kinds[k]).join('、');
   add(row,'div',note,'hint');
 }
 const note=dayNote(c);
 $('cross').textContent=note||(!c.prices?'没有报价，暂不判定省钱与否。':plan?'':'拖动总页数，试跑后查看回本点。');
 $('math').replaceChildren();
 add($('math'),'p','按一次处理一页计。保留中选方法的试跑输出，其余方法的试跑照计。直接按栏是假设从一开始就固定方法的对照。');
 add($('math'),'p','三种全跑指每页都跑三遍。预计时间按顺序相加，含按方法向上取整的重试预留。未计人工和设备费。');
 if(plan){
    const x=plan.strata;
    if(c.prices&&plan.delta!=null){
      if(!s.ranges||s.ranges.day!==plan.day)s.ranges={day:plan.day,values:Trial.ranges(s.pilot,c,plan.day)};
      const slices=s.ranges.values;
      if(slices){
        $('cross').textContent=note+'仅比成本 · '+slices.slice(0,3).map(a=>(a.start===a.end?a.start:a.start+'–'+a.end)+' 页'+(a.sign===0?'持平':a.sign>0?'省钱':'更贵')).join('，')+(slices.length>3?'，其余见报告。':'。');
        add($('math'),'p','区间仅比较过试跑质量线的最低报价与直接费用，不含预算和时限筛选，也无法保证后续质量。');
      }
    }
    if(x.method)add($('math'),'p','分层试 '+x.trial_pages+' 页，剩 '+x.remaining+' 页，共 '+x.units+' 次（预留重试 '+x.retries+' 次，免 '+x.free+' 次）'+(c.prices?'。试跑 '+cash(x.trial)+'，后续 '+cash(x.total-x.trial-x.fee)+'，切换 '+cash(x.fee)+'。':'。'));
 }
 if(s.audit?.outcome==='reject')$('cross').textContent='留出核对未通过。以上仅为模拟开销，不能算作节约。';
 else if(plan&&!plan.selected&&c.prices)$('cross').textContent=note+'没有符合全部条件的方案。';
 return plan;
}
function inspect(){
 const s=state, i=Number($('inspect').value);
 const page=s.split.pages.find(p=>p.i===i);
 const rows=(s.audit?s.rows:s.pilot.rows).filter(r=>r.i===i);
 $('proof').replaceChildren();
 add($('proof'),'p','文件 '+page.file+' · 文件中第 '+page.page+' 页 · '+kinds[page.stratum]+' · '+
    (page.want?'核对每一位编号':page.count?'只检查总数，顺序未核对':'无答案，无法评分'));
 $('comparison').replaceChildren();$('sequences').replaceChildren();
 function column(title,values){
    const box=add($('sequences'),'div',null,'cell');add(box,'h3',title);
    add(box,'p',values?.join(' · ')||'—');
 }
 column('标准答案',page.want);
 for(const r of rows){
   const cell=add($('comparison'),'div',null,'cell');
   add(cell,'h3',key[r.method]+' · '+(r.accepted==null?'未评分':r.accepted?'达标':'未达标'),r.accepted===false?'fail':r.accepted?'pass':'');
   const k=r.first;
   add(cell,'p',page.status!=='ok'?kinds[page.status]:k?'第 '+k+' 位读成 '+(r.result[k-1]??'空')+'，应为 '+(page.want[k-1]??'空'):'读出 '+r.result.length+' 个编号');
   column(key[r.method],r.result);
 }
}
function showEvidence(s){
 $('evidence').hidden=!s.pilot;
 if(!s.pilot)return;
 $('inspect').replaceChildren();
 const visible=s.audit?s.split.pages:s.split.pilot;
 for(const p of visible){
   const label=s.split.pilot.includes(p)?'试跑':s.split.hold.includes(p)?(s.replay?'复跑':'留出'):'同组';
   add($('inspect'),'option',label+' · 第 '+p.i+' 页').value=p.i;
 }
 const first=s.audit&&s.audit.outcome==='reject'?s.rows.find(r=>r.method===s.plan.selected.method&&r.accepted===false&&s.split.hold.some(p=>p.i===r.i)):
   s.pilot.rows.find(r=>r.accepted===false);
 if(first)$('inspect').value=first.i;
 inspect();
}
function decide(s,plan){
 const el=$('decision'), b=$('run');el.replaceChildren();
 b.hidden=!!s.audit;
 if(!plan){
    b.textContent='试跑 '+s.split.pilot.length+' 页，比较三种顺序';
    add(el,'p','先看编号顺序是否合格，再比较费用。');
 }else if(s.audit){
    const a=s.audit;
    add(el,'strong',a.outcome==='pass'?key[a.chosen]+' 通过这批样本的核对':a.outcome==='reject'?'核对未通过，停止推荐':'本次未选方法',a.outcome==='pass'?'pass':'fail');
    add(el,'p',(a.held?(s.replay?'复跑 ':'留出 ')+a.held.passed+' / '+a.held.total+' 页达标。':'只提供对照结果。')+'未提供的页面没有运行。');
    b.hidden=false;b.textContent='查看结果并下载';
 }else if(!plan.selected){
    const reasons=Array.from(new Set([plan.direct,plan.strata,...(plan.after_trial?[plan.after_trial]:[])].map(x=>why[x.reason]).filter(Boolean)));
    add(el,'strong','暂不选择 · '+reasons.join('、'),'fail');
    add(el,'p','可调整条件或补充样本。继续查看全部结果后，这些页就不能再作新验证。');
    b.textContent='只核对已导入的 '+s.split.pages.length+' 页';
 }else{
    const x=plan.selected;
    const win=x.strategy!=='direct';
    const saved=plan.direct.total-x.total;
    const text=plan.after_trial?.reason&&win?'试跑后按栏将'+why[plan.after_trial.reason]:win&&saved>0&&plan.direct.reason!=='quality'?'试跑后预计省 '+cash(saved):win?'直接方案未达要求':'直接按栏'+(plan.delta===0?'，分层试跑持平':'，无需额外试跑');
    add(el,'strong',text,'pass');
    const bad=s.pilot.rows.find(r=>r.first&&r.accepted===false);
    if(bad)add(el,'p','第 '+bad.i+' 页'+key[bad.method]+'读错了第 '+bad.first+' 个编号。','fail');
    add(el,'p','暂选'+key[x.method]+'。'+(win?'费用含未选方法的试跑。':'按试跑前的费用比较。')+'待核对留出页。');
    if(!win)add(el,'p','若已经试过这 '+plan.after_trial.trial_pages+' 页，再按栏的合计为 '+cash(plan.after_trial.total)+'。');
    b.textContent='锁定'+key[x.method]+(s.replay?'，复跑 ':'，验证 ')+s.split.hold.length+' 页';
 }
}
function receipt(s){
 $('receipt').hidden=!s.audit;
 if(!s.audit)return;
 const a=s.audit;
 $('result').textContent=a.outcome==='pass'?'样本核对通过 · '+key[a.chosen]:a.outcome==='reject'?'验证未过，不自动换方法':'仅供对照 · 未选定';
 $('result').className=a.outcome==='pass'?'pass':'fail';
 $('held').textContent=(s.replay?'已见样本，不增加独立验证页。':'')+(a.held?'按试跑结果选定'+key[s.plan.selected.method]+'后，'+(s.replay?'复跑页':'留出页')+'通过 '+a.held.passed+' / '+a.held.total+'。':'没有可独立验证的选择。')+
   '下方只统计导入的 '+s.split.pages.length+' 页，包含试跑页和同组页。';
 const initial=s.plan.first.method;
 const counter=a.methods_checked.find(g=>g.method===initial);
 if(counter&&s.plan.first.reason==='coverage')$('held').textContent+='只试首页会选'+key[initial]+'，在样本里有 '+counter.passed+' / '+counter.total+' 页达标。';
 $('scores').replaceChildren();
 for(const g of a.methods_checked){
    const cell=add($('scores'),'div',null,'cell');
    add(cell,'h3',key[g.method]);
    add(cell,'p',g.passed+' 页达标 · '+(g.total-g.unknown-g.passed)+' 页不达标 · '+g.unknown+' 页未评分');
 }
 $('actual').textContent='本机实跑 '+s.rows.length+' 次排序，预读 PDF 用时 '+s.raw.preflight_ms+' 毫秒，试跑和核对用时 '+s.elapsed+' 毫秒。实付、人工和设备成本未知。';
 $('delivery').hidden=!a.chosen;
 $('cmdHint').textContent='下载复用设置，换一份 PDF，再从“打开报告或设置”载入 settings.json。新样本需重新填写核对答案。';
 $('cmd').textContent='python3 run.py --pdf input.pdf --answers answers.txt --settings settings.json --out result.json';
}
function show(){
 const s=state;
 $('workspace').hidden=!s;
 if(!s)return;
 $('amount').min=$('slider').min=s.split.pages.length;
 $('slider').max=Math.max(300,s.n);
 $('amount').value=$('slider').value=s.n;
 showMap(s);const p=renderPlans(s);decide(s,p);showEvidence(s);receipt(s);
}
async function processPages(s,pages){
 for(const [ix,p] of pages.entries()){
   progress('核对第 '+p.i+' 页 · '+(ix+1)+' / '+pages.length);
   if(ix%4===0)await pause();
   progress($('progress').textContent);
   for(const m of Trial.methods)s.ledger.once(p,m);
 }
}
async function run(){
 const s=state;
 if(s.audit&&!$('settings').open){$('result').focus();return}
 if(!$('amount').checkValidity())throw Error('请先修正计划总页数。');
 if($('settings').open)await apply();
 const current=state;
 if(current.audit){$('result').focus();return}
 const start=performance.now();
 if(!current.pilot){
    await processPages(current,current.split.pilot);
    remember(current.split.pilot);
    current.pilot={split:current.split,rows:Array.from(current.ledger.cache.values())};
    current.elapsed=Math.round(performance.now()-start);
 }else{
    const exact=Trial.plan(current.pilot,current.n,current.config,date());
    if(JSON.stringify(exact)!==JSON.stringify(current.plan)){
      show();throw Error('日期或报价已变化，请查看更新后的试算，再确认方法。');
    }
    current.plan=exact;
    for(const h of current.raw.hashes)seen.add(h);
    await processPages(current,[...current.split.hold,...current.split.repeat]);
    remember(current.split.pages);
    current.rows=Array.from(current.ledger.cache.values());
    current.audit=Trial.audit(current.pilot,exact,current.rows,current.config);
    current.elapsed+=Math.round(performance.now()-start);
 }
 show();
 if(current.audit)$('result').focus();
}
function settings(s){
 return {schema_version:1,project_id:'A13',version:TrialConfig.version,config:s.config,pattern:s.pattern,count:s.count};
}
function report(s){
 if(!s?.audit)throw Error('请先完成逐页核对。');
 const split=s.split;
 const audit=s.replay?{...s.audit,held:null,replay_comparison:s.audit.held}:s.audit;
 return {...settings(s),case_id:s.sample||'local',input_kind:s.sample?'synthetic':'user_pdf',
   evidence_kind:'local_tool',engine:'PDF.js '+viewer.version,hashes:s.raw.hashes,
   unit:'page_attempt',quote_currency:s.config.prices?'CNY':null,quote_subunit:s.config.prices?'fen':null,price_basis:s.config.prices?'simulation':'unknown',quote_version:'1.0',
   expected:s.wants,groups:s.groups,observed:s.rows,
   partition:split.pages.map(p=>({i:p.i,file:p.file,page:p.page,status:p.status,stratum:p.stratum,group:p.group,
      role:split.pilot.includes(p)?'pilot':split.hold.includes(p)?(s.replay?'replay':'hold'):'repeat'})),
   projection:s.plan,intervals:s.ranges?.values??null,audit,replay:s.replay,validation_kind:s.replay?'replay':s.audit.held?'group_holdout':'none',
   outcome:s.audit.outcome,cost:{currency:'LOCAL',basis:'unknown',micros:null},
   elapsed_ms:s.elapsed+s.raw.preflight_ms,preflight_ms:s.raw.preflight_ms,
   evidence:s.sample?['samples/'+s.sample+'.pdf','samples/'+s.sample+'.json']:[],
   limitations:['Supplied pages only','Pricing and wait estimates are scenarios','No OCR','Local overhead included']};
}
function save(name,obj){
 const href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'}));
 const a=document.createElement('a');a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),30000);
}
function move(n){
 if(!state||job)return;
 try{
    const s=state;
    Trial.check(s.config,n,s.split.pages.length);
    s.n=n;$('slider').max=Math.max(300,s.n);$('slider').value=$('amount').value=n;
    if(s.audit){
      const old=s.plan;
      const p=renderPlans(s);
      s.plan=old;
      $('cross').textContent='仅重算新批量，下载仍按已锁定的 '+old.n+' 页。'+$('cross').textContent;
      if(p.selected?.method!==old.selected?.method)$('cross').textContent+='新选择未经验证。';
    }else decide(s,renderPlans(s));
    error();
 }catch(e){$('error').textContent='总页数至少要包含已导入的 '+state.split.pages.length+' 页，最多 5000 页。之前的估算保持不变。';$('error').hidden=false;}
}
async function restore(file){
 if(file.size>40*1024*1024)throw Error('报告过大，请重新选择。');
 let doc;try{doc=JSON.parse(await file.text());}catch{throw Error('报告无法解析。请选择本工具下载的 JSON 文件。')}
 if(doc.project_id!=='A13'||doc.schema_version!==1||!doc.config||typeof doc.pattern!=='string')throw Error('需要本工具导出的版本 1 报告或设置。');
 if(!doc.observed){
   if(!state)throw Error('请先读取 PDF，再载入复用设置。');
   return openBatch(state.files,state.sample,{config:doc.config,count:doc.count,pattern:doc.pattern,wants:state.wants,groups:state.groups,n:state.n});
 }
 const opts={config:doc.config,pattern:doc.pattern,count:doc.count,wants:doc.expected,groups:doc.groups,n:doc.projection.n};
 if(doc.input_kind==='synthetic')await demo(doc.case_id,opts);
 else{
   if(!state||JSON.stringify(doc.hashes)!==JSON.stringify(state.raw.hashes))throw Error('请先选择原 PDF，保持与上次相同的顺序，再打开报告。');
   await openBatch(state.files,'',opts);
 }
 state.replay=true;
 $('settings').open=false;
 await run();
 if(state.plan.selected?.method!==doc.projection.selected?.method){
   show();throw Error('报价或期限有变化，已重算。请确认新的选择。');
 }
 await run();
}
async function boot(){
 $('brand').textContent=document.title=TrialConfig.name;
 for(const prefix of ['price','wait']){
    for(const m of Trial.methods){
       const label=add($('quotes'),'label',key[m]+(prefix==='price'?'（分 / 页）':'（毫秒 / 页）'),prefix==='price'?'priced':'');
       const input=add(label,'input');
       Object.assign(input,{id:prefix+m,type:'number',min:prefix==='price'?0:1,max:prefix==='price'?1000000:3600000,required:true});
    }
    add($('quotes'),'div');
 }
 await import(moduleUrl(viewer.modules.pdf));
 pdfjsLib.GlobalWorkerOptions.workerSrc=moduleUrl(viewer.modules['pdf.worker']);
 if(location.protocol==='file:'&&navigator.vendor.includes('Apple'))await import(pdfjsLib.GlobalWorkerOptions.workerSrc);
 await demo('steady');
}
$('settings').ontoggle=()=>{
 if(!job){$('settings').hidden=!$('settings').open;$('settingsBtn').setAttribute('aria-expanded',String($('settings').open))}
};
$('quoted').onchange=priced;
$('load').onclick=()=>$('pdf').click();
$('reopen').onclick=()=>$('resume').click();
$('resume').onchange=()=>{const file=$('resume').files[0];$('resume').value='';if(file)action(()=>restore(file))};
$('pdf').onchange=()=>{const files=Array.from($('pdf').files);$('pdf').value='';if(files.length)action(()=>openBatch(files,''))};
$('sample').onchange=()=>action(()=>demo($('sample').value));
$('settingsBtn').onclick=()=>{
 if(!state)return error('请先选择样本或 PDF。');
 $('settings').hidden=false;$('settings').open=true;$('settingsBtn').setAttribute('aria-expanded','true');$('pattern').focus();
};
$('apply').onclick=()=>action(apply);
$('reset').onclick=()=>{
 state=null;seen.clear();templates.length=0;error();$('progress').textContent='';
 for(const x of document.querySelectorAll('textarea,input:not([type="range"])'))x.value='';
 for(const id of ['fileMap','source','badge','map','warn','contract','decision','plans','math','inspect','proof','comparison','sequences','scores','held','actual','result','cross','volumeNote'])$(id).replaceChildren();
 $('sample').value='';$('settings').hidden=true;$('settings').open=false;
 $('empty').hidden=false;show();
};
$('run').onclick=()=>action(run);
$('amount').oninput=()=>move($('amount').valueAsNumber);
$('slider').oninput=()=>move($('slider').valueAsNumber);
$('inspect').onchange=inspect;
$('export').onclick=()=>save('trial-report.json',report(state));
$('recipe').onclick=()=>save('settings.json',settings(state));
$('delivery').onclick=()=>{
 const s=state,m=s.audit?.chosen;if(!m)return;
 const pages=s.rows.filter(r=>r.method===m).sort((a,b)=>a.i-b.i).map(r=>({page:r.i,file:s.split.pages[r.i-1].file,local_page:s.split.pages[r.i-1].page,ids:r.result,accepted:r.accepted}));
 save('ids.json',{schema_version:1,method:m,pages});
};
globalThis.OfflineTrial={demo,openBatch,run,report:()=>report(state),ready:()=>!!state&&!job};
action(boot);
