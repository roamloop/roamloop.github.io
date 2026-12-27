(() => {
'use strict';
const $=id=>document.getElementById(id), P=window.TrialPolicy, source=window.TrialBatch;
const titles={none:'不试用',paid:'买家自费',discount:'直接折扣',sponsored:'乙赞助试用'};
const label={A:'甲',B:'乙',C:'丙'};
const layouts={single:'单栏',columns:'先左后右',pairs:'逐行配对',scan:'图片单栏'};
const reason={exit:'买家退出',budget:'余额不足',ordinary:'按原价买',hidden:'已关闭优惠',depleted:'点数已用完',notEligible:'预算不够参与',declined:'买家不自费',samplePass:'乙试页合格',sampleFail:'乙试页读错',discountUsed:'已折抵一点',discountNotUsed:'没用折扣'};
const presets={match:{priceA:10,priceB:9,riskA:30,riskB:50},flat:{priceA:9,priceB:10,riskA:50,riskB:10},reverse:{priceA:11,priceB:7,riskA:20,riskB:10}};
const fields={priceA:'甲标价',priceB:'乙标价',priceC:'丙标价',riskA:'甲失败率',riskB:'乙失败率',riskC:'丙失败率',loss:'失败损失',value:'成功价值',cost:'每单成本',sampleCost:'试页成本',credits:'乙可出点数'};
let jobs=source.jobs, cfg=P.settings(),focus='sponsored',mode='paired',picked='J15',paired,view;
let changes=false, version=0;
const signed=x=>x>0?'+'+x:String(x).replace('-','−');
const say=(x,unit='单')=>x===0?'没有变化':(x>0?'多了':'少了')+Math.abs(x)+' '+unit;
const paid=()=>focus==='sponsored';
const own=()=>jobs!==source.jobs;
const element=(tag,txt,cls='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=cls;return n};
const txt=(id,t)=>{$(id).textContent=t};
function go(id) {$(id).scrollIntoView({block:'start'});}
function heading(merchant,buyer) {
  const line=merchant===0?'乙交对的单数没变，':'乙'+(merchant>0?'多':'少')+'交对 '+Math.abs(merchant)+' 单，';
  const line2=buyer===0?'买家也没多拿。':'买家'+ (buyer>0 && merchant>buyer?'只':'')+(buyer>0?'多':'少')+'拿 '+Math.abs(buyer)+' 份。';
  $('headline').replaceChildren(document.createTextNode(!cfg.enabled?'关掉了补贴，':line),document.createElement('br'),
    document.createTextNode(!cfg.enabled?'按原价重新选。': buyer===0&&merchant<0?'买家总数没变。':line2));
}
function summary() {
  const g=paired.groups[focus],b=paired.groups.none,delta=g.vsNone, t=g.total;
  heading(delta.sponsorLift,delta.lift);
  txt('stamp',own()?'导入成绩 · 模拟订单':'自制 PDF · 实际读页 · 模拟订单');
  txt('story',!cfg.enabled?
    '不看试用和折扣，'+t.n+' 单里交对 '+t.delivered+' 份。三家原价都在下面。':
    (paid()?'乙请买家试了 '+t.trial+' 次，每次先读一页。':'乙给 '+t.spent+' 单各减了 1 点。')+
    '同一批订单，合格交付从 '+b.total.delivered+' 份变到 '+t.delivered+' 份。'+
    (delta.pointsPerExtra!==null?'平均多交对一份，花 '+Number(delta.pointsPerExtra.toFixed(2))+' 点。': '没有净增合格交付。'));
  txt('switch',cfg.enabled?'关掉赞助':'打开赞助');
  $('switch').setAttribute('aria-pressed',String(cfg.enabled));
  txt('flip',paid()?'换成直接折扣':'换成赞助试用');
  txt('n',t.n+' 单');
  txt('basis',cfg.enabled?(paid()?'赞助试用':'直接折扣')+' 与原价相比':'按原价重放');
  const eq=$('equation');eq.replaceChildren();
  for(const [title,n,cls] of [['改对',delta.gained.length,'up'],['改错',delta.lost.length,'down'],['净增',delta.lift,'']]) {
    const item=element('div','',cls);item.append(element('span',title),element('b',String(n).replace('-','−')));eq.append(item);
    if(cls)eq.append(element('span',cls==='up'?'−':'=','op'));
  }
  const holder=$('stamps');holder.replaceChildren();
  g.rows.forEach((r,i)=>{
    const cls=r.exit?'left':delta.gained.includes(r.id)?'gained':delta.lost.includes(r.id)?'lost':'same';
    const mark={left:'×',gained:'＋',lost:'−',same:'='}[cls];
    const note={left:'退出',gained:'改对',lost:'改错',same:'没变'}[cls];
    const btn=element('button','','stamp '+cls);
    btn.type='button';btn.setAttribute('aria-label',r.id+' '+note+'，查看订单');btn.dataset.order=r.id;
    btn.setAttribute('aria-pressed',String(r.id===picked));
    btn.append(element('i',mark),element('span',r.id.slice(1)));
    btn.addEventListener('click',()=>{setJob(r.id);go('order');$('job').focus({preventScroll:true})});
    const matches=b.rows[i].seller!==r.seller&&b.rows[i].delivered&&r.delivered;
    btn.title=r.id+' '+(matches?'换了商户，仍然合格':note);
    holder.append(btn);
  });
}
function organic() {
  const node=$('organic');
  node.replaceChildren();
  for (const x of paired.organic.entries) {
    const item=element('div','','quote');
    item.append(element('b',label[x.id]),element('span',x.price+' 点 + '+x.risk5/5+'% × '+cfg.loss),element('strong',(x.score/500).toFixed(2)));
    node.append(item);
  }
  txt('finger',paired.organic.fingerprint);
  const g=paired.groups[focus],t=g.total;
  txt('badge',cfg.enabled?'乙出资':'补贴已隐藏');
  txt('balance','还剩 '+g.left+' / '+cfg.credits+' 点');
  txt('offerTitle',cfg.enabled?(paid()?'免费试读第一页':'买乙，整单减一点'):'只比较原价');
  txt('terms',!cfg.enabled?'按原价选商户。试用和折扣都停用，乙的点数原样保留。':paid()?
    '整单预算够 '+cfg.priceB+' 点就能试，试完可以换商家。试样读错也扣乙一点。':
    '乙的标价 '+cfg.priceB+' 点，折后 '+(cfg.priceB-1)+' 点。最终选乙才扣一点，不看试页。');
  const out=$('offerResult');
  out.replaceChildren(element('b',t.shown+' 单看到优惠，核销 '+t.spent+' 点'),
    element('span','整批买家付了 '+t.paid+' 点。乙的净值比不试用'+say(g.vsNone.netB,'点')+'。'));
}
function table(headers,rows) {
  const table=element('table','');
  const thead=element('thead',''),theadRow=element('tr','');
  for(const h of headers) {const cell=element('th',h);cell.scope='col';theadRow.append(cell)}
  thead.append(theadRow); table.append(thead);
  const body=element('tbody','');
  for(const [id,data] of Object.entries(rows)){
    const r=element('tr','',focus===id?'emph':'');
    const key=element('th',titles[id]);key.scope='row';r.append(key);
    data.forEach((x,i)=>{const td=element('td',x);td.dataset.key=headers[i+1];r.append(td)});
    body.append(r);
  }
  table.append(body);return table;
}
function ledger() {
  const same=mode==='paired';
  $('paired').setAttribute('aria-pressed',String(same));$('blocked').setAttribute('aria-pressed',String(!same));
  txt('modeHint',same?'同一批 '+jobs.length+' 单各算四遍。每组重新领 '+cfg.credits+' 点，退出者也计入分母。':
      (own()?'按导入文件的分组。':'按五种版式分组，每种随机分一单给每个条件。')+
      '这里各组的订单不同，算不出哪一单被救回。第一屏保留同单重放。');
  const first={},second={};
  for(const arm of P.arms) {
    const g=view.groups[arm],a=g.total;
    first[arm]=[a.trial,a.spent,a.checkedOut+'/'+a.n,a.delivered+'/'+a.n,a.won,arm==='none'?'基线':signed(g.vsNone.lift)];
    second[arm]=[a.paid,a.buyer,a.margin.A,a.margin.B,a.margin.C];
  }
  $('table').replaceChildren(table(['条件','试页','乙核销','下单','合格','乙交对','合格变化'],first));
  $('margins').replaceChildren(table(['条件','买家实付','买家净值','甲净值','乙净值','丙净值'],second),
     element('p','全部按模拟点数计。买家净值合并计算成功价值、失败损失和实付。'));
  const d=view.groups.discount,s=view.groups.sponsored;
  let take='赞助试用和直接折扣分别核销 '+s.total.spent+' 和 '+d.total.spent+' 点，合格 '+s.total.delivered+' 和 '+d.total.delivered+' 单。';
  if(s.total.spent===d.total.spent&&s.total.delivered===d.total.delivered&&d.total.spent>0)
    take='两种补贴都核销 '+d.total.spent+' 点，各交对 '+s.total.delivered+' 单。';
  if(!cfg.enabled)take='赞助和直接折扣已关闭。买家仍可以自费试样。';
  txt('takeaway',take+' 相比不试用，乙的净值在赞助时'+say(s.vsNone.netB,'点')+'，直接减价时'+say(d.vsNone.netB,'点')+'。');
}
function sequence(parent,job,seller,n,title) {
  const data=job.results[seller],ref=job.truth[n],got=data.pages[n];
  const figure=element('div','','sequence');
  figure.append(element('b',title+' · '+layouts[job.pages[n].kind]));
  const differs=Math.max(0,ref.findIndex((t,i)=>t!==got[i]));
  const message=data.passed[n]?'12 个编号顺序全对':got.length===0?'没读出编号':'第 '+(differs+1)+' 个应是 '+ref[differs]+'，读成 '+got[differs];
  figure.append(element('p',message,data.passed[n]?'ok':'bad'));
  const ol=element('ol','');
  got.forEach((v,i)=>{const li=element('li',v,v===ref[i]?'':'wrong');if(v!==ref[i])li.title='应为 '+ref[i]; ol.append(li)});
  figure.append(ol);parent.append(figure);
}
function receipt(){
  const i=jobs.findIndex(j=>j.id===picked),job=jobs[i],r=paired.groups[focus].rows[i],before=paired.groups.none.rows[i];
  const box=$('receipt');box.replaceChildren();
  const pick=row=>row.seller?label[row.seller]+' · '+(row.delivered?'合格':'不合格'):'没下单';
  const head=element('div','','orderHead');
  head.append(element('b',picked+'　预算 '+r.budget+' 点'),element('span','不试用 → '+pick(before)),element('span',(cfg.enabled?titles[focus]:'原价')+' → '+pick(r)));
  box.append(head);
  let sentence=r.trial?'乙试读'+(r.sample?'正确，风险估计调到 '+cfg.riskB/5+'%。':'失败，改从甲和丙中挑。'):reason[r.reason]+'。';
  if(r.seller) sentence+='买家给'+label[r.seller]+' '+r.batch+' 点。';
  sentence+=' 乙在这单核销 '+r.spent+' 点，还剩 '+r.remaining+' 点。';
  if(r.seller!==before.seller&&r.delivered&&before.delivered) sentence+='换了商户，买家拿到的合格份数没变。';
  if(r.seller&&r.sample&&r.seller==='B'&&!r.delivered) sentence+='第一页读对，第二页没过。';
  box.append(element('p',sentence));
  const proof=$('proof');proof.replaceChildren();
  if(!own()) {
    const link=element('a','打开这两页 PDF ↗');
    link.href='samples/'+job.id+'.pdf';link.target='_blank';link.rel='noopener';proof.append(link);
    const cols=element('div','','seqs');
    if(r.trial)sequence(cols,job,'B',0,'乙的试页');
    if(r.seller)sequence(cols,job,r.seller,1,label[r.seller]+'的交付');
    proof.append(cols);
  } else {
    proof.append(element('p','读入的第二页结果　'+P.ids.map(id=>label[id]+(job.results[id].passed[1]?'合格':'不合格')).join('　')));
  }
  $('job').value=picked;
  document.querySelectorAll('[data-order]').forEach(n=>n.setAttribute('aria-pressed',String(n.dataset.order===picked)));
}
function setJob(id){picked=id;receipt()}
function render() {
  paired=P.simulate(jobs,cfg);
  view=mode==='paired'?paired:P.simulate(jobs,cfg,mode);
  if (!jobs.some(j=>j.id===picked))picked=jobs[0].id;
  $('job').replaceChildren(...jobs.map(j=>new Option(j.id,j.id)));
  summary();organic();ledger();receipt();
}
function form(fill) {
  if(fill) {
    $('options').replaceChildren();
    for(const [k,title] of Object.entries(fields)) {
      const label=element('label',title+(k.startsWith('risk')?' %':''));
      const input=document.createElement('input');
      input.type='number';input.min=P.ranges[k][0];input.max=P.ranges[k][1];input.name=k;input.required=true;
      input.inputMode='numeric';input.value=cfg[k];label.append(input);$('options').append(label);
    }
  }
  changes=false;
  txt('notice','');
}
function saveInputs() {
  const next={enabled:cfg.enabled};
  for(const f of $('options').querySelectorAll('input')){
    if(!f.checkValidity()) {
      txt('notice','请把'+fields[f.name]+'填成 '+f.min+' 到 '+f.max+' 之间的整数。');f.focus();return false;
    }
    next[f.name]=f.valueAsNumber;
  }
  cfg=P.settings(next);form(false);return true;
}
function recalc() {
  render();
  const s=paired.groups.sponsored,d=paired.groups.discount;
  txt('notice','同单重放 · 赞助合格 '+s.total.delivered+'/'+jobs.length+'，乙净值变化 '+signed(s.vsNone.netB)+'。直接折扣合格 '+d.total.delivered+'/'+jobs.length+'，乙净值变化 '+signed(d.vsNone.netB)+'。');
}
function preset(name) {
  cfg=P.settings(presets[name]||{});focus='sponsored';mode='paired';
  if(name==='reset')picked=own()?jobs[0].id:'J15';
  form(true);recalc();go('ledger');
}
function download(name,data,type) {
  const a=document.createElement('a'),u=URL.createObjectURL(new Blob([data],{type}));
  a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000);
}
function exportData(asCSV) {
  if(changes) {if(!saveInputs())return;render()}
  const blocked=P.simulate(jobs,cfg,'blocked');
  if(!asCSV) {
    download('comparison.json',JSON.stringify({schema:1,source:'simulation',matrix:own()?'imported':'local_tool',
      config:cfg,realPayments:null,experiment:own()?null:source.lock,orders:jobs,paired,blocked},null,2),'application/json');
  } else {
    const columns=['id','family','arm','budget','exit','shown','trial','sample','seller','paidSample','batch','paid','spent','remaining','delivered','won','buyer'];
    const output=[['mode',...columns,'margin_A','margin_B','margin_C','basis','real_payments'].join(',')];
    for(const record of [paired,blocked])for(const arm of P.arms)for(const x of record.groups[arm].rows)
      output.push([record.mode,...columns.map(key=>x[key]),...P.ids.map(k=>x.margin[k]),'simulation','unknown'].join(','));
    download('comparison.csv',output.join('\r\n')+'\r\n','text/csv');
  }
  txt('notice','已生成两种分组的账单，包含模拟点数和每一笔选择。');
}
$('switch').onclick=()=>{cfg=P.settings({...cfg,enabled:!cfg.enabled});render()};
$('flip').onclick=()=>{focus=paid()?'discount':'sponsored';cfg=P.settings({...cfg,enabled:true});render()};
for(const name of ['paired','blocked'])$(name).onclick=()=>{mode=name;render()};
for(const name of ['match','flat','reverse','reset'])$(name).onclick=()=>preset(name);
$('options').oninput=()=>{changes=true;txt('notice','参数已改，重算后生效。')};
$('controls').onsubmit=e=>{e.preventDefault();if(saveInputs())recalc()};
$('save').onclick=()=>exportData(false);$('csv').onclick=()=>exportData(true);
$('job').onchange=e=>setJob(e.target.value);
for(const [id,n] of [['prev',-1],['next',1]])$(id).onclick=()=>setJob(jobs[(jobs.findIndex(j=>j.id===picked)+jobs.length+n)%jobs.length].id);
function selectJobs(next,message) {
  jobs=next;picked=own()?jobs[0].id:'J15';render();txt('loaded',message);
  for (const id of Object.keys(presets))$(id).disabled=own();
  document.querySelector('.presets').hidden=own();
}
$('upload').onchange=async e=>{
  const file=e.target.files[0],token=++version;
  e.target.value='';
  if(!file)return;
  try {
    if (file.size>65536) throw new Error('文件超过 64 KiB。');
    const rows=window.TrialCSV.read(await file.text());
    if(token===version)selectJobs(rows,'已读入 '+rows.length+' 单，只按导入的成绩重算。');
  } catch(err) { if(token===version)txt('loaded',(err instanceof Error?err.message:'无法读取。')+' 保留上一次数据。'); }
};
$('original').onclick=()=>{version++;selectJobs(source.jobs,'已换回 20 份自制 PDF。')};
form(true);render();
})();
