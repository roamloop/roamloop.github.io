(() => {
'use strict';
const $=id=>document.getElementById(id), P=window.TrialPolicy, source=window.TrialBatch;
const titles={none:'No trial',paid:'Buyer pays',discount:'Discount',sponsored:'B funds trial'};
const label={A:'A',B:'B',C:'C'};
const layouts={single:'Single column',columns:'Left then right',pairs:'Row pairs',scan:'Scanned column'};
const reason={exit:'Buyer exited',budget:'Insufficient funds',ordinary:'Paid list price',hidden:'Offers off',depleted:'No credits left',notEligible:'Budget too low',declined:'Buyer declined to pay',samplePass:'B passed the trial',sampleFail:'B failed the trial',discountUsed:'Saved one credit',discountNotUsed:'No discount used'};
const presets={match:{priceA:10,priceB:9,riskA:30,riskB:50},flat:{priceA:9,priceB:10,riskA:50,riskB:10},reverse:{priceA:11,priceB:7,riskA:20,riskB:10}};
const fields={priceA:'A price',priceB:'B price',priceC:'C price',riskA:'A failure',riskB:'B failure',riskC:'C failure',loss:'Loss per miss',value:'Value per hit',cost:'Order cost',sampleCost:'Trial cost',credits:'B credits'};
let jobs=source.jobs, cfg=P.settings(),focus='sponsored',mode='paired',picked='J15',paired,view;
let changes=false, version=0;
const signed=x=>x>0?'+'+x:String(x).replace('-','−');
const say=(x,unit='orders')=>x===0?'unchanged':(x>0?'up ':'down ')+Math.abs(x)+' '+unit;
const paid=()=>focus==='sponsored';
const own=()=>jobs!==source.jobs;
const element=(tag,txt,cls='')=>{const n=document.createElement(tag);n.textContent=txt;n.className=cls;return n};
const txt=(id,t)=>{$(id).textContent=t};
function go(id) {$(id).scrollIntoView({block:'start'});}
function heading(merchant,buyer) {
  const first=merchant===0?'B stayed level.':'B got '+Math.abs(merchant)+(merchant>0?' more right.':' fewer right.');
  const second=buyer===0?'Buyers stayed level.':'Buyers '+(buyer>0?'gained ':'lost ')+Math.abs(buyer)+'.';
  $('headline').replaceChildren(document.createTextNode(cfg.enabled?first:'Offers are off.'),document.createElement('br'),
      document.createTextNode(cfg.enabled?second:'Compare list prices.'));
}
function summary() {
  const g=paired.groups[focus],b=paired.groups.none,delta=g.vsNone, t=g.total;
  heading(delta.sponsorLift,delta.lift);
  txt('stamp',own()?'Imported results · simulated orders':'Test PDFs · measured results · simulated orders');
  txt('story',!cfg.enabled?
    'At list price, out of '+t.n+' orders, the readers delivered '+t.delivered+' correctly. See the prices below.':
    (paid()?'B funded '+t.trial+' one-page trials. ':'B gave a one-credit discount on '+t.spent+' orders. ')+
    'On the same orders, correct deliveries went from '+b.total.delivered+' to '+t.delivered+'. '+
    (delta.pointsPerExtra!==null?'Each extra success cost '+Number(delta.pointsPerExtra.toFixed(2))+' credits. ': 'No net gain in correct deliveries.'));
  txt('switch',cfg.enabled?'Turn offers off':'Turn offers on');
  $('switch').setAttribute('aria-pressed',String(cfg.enabled));
  txt('flip',paid()?'Try a discount':'Fund the trial');
  txt('n',t.n+' orders');
  txt('basis',cfg.enabled?(paid()?'Free trial':'Discount')+' vs. list price':'At list price');
  const eq=$('equation');eq.replaceChildren();
  for(const [title,n,cls] of [['Gained',delta.gained.length,'up'],['Lost',delta.lost.length,'down'],['Net',delta.lift,'']]) {
    const item=element('div','',cls);item.append(element('span',title),element('b',String(n).replace('-','−')));eq.append(item);
    if(cls)eq.append(element('span',cls==='up'?'−':'=','op'));
  }
  const holder=$('stamps');holder.replaceChildren();
  g.rows.forEach((r,i)=>{
    const cls=r.exit?'left':delta.gained.includes(r.id)?'gained':delta.lost.includes(r.id)?'lost':'same';
    const mark={left:'×',gained:'＋',lost:'−',same:'='}[cls];
    const note={left:'Exited',gained:'Gained',lost:'Lost',same:'Same'}[cls];
    const btn=element('button','','stamp '+cls);
    btn.type='button';btn.setAttribute('aria-label',r.id+' '+note+', open order');btn.dataset.order=r.id;
    btn.setAttribute('aria-pressed',String(r.id===picked));
    btn.append(element('i',mark),element('span',r.id.slice(1)));
    btn.addEventListener('click',()=>{setJob(r.id);go('order');$('job').focus({preventScroll:true})});
    const matches=b.rows[i].seller!==r.seller&&b.rows[i].delivered&&r.delivered;
    btn.title=r.id+' '+(matches?'New seller, still correct':note);
    holder.append(btn);
  });
}
function organic() {
  const node=$('organic');
  node.replaceChildren();
  for (const x of paired.organic.entries) {
    const item=element('div','','quote');
    item.append(element('b',label[x.id]),element('span',x.price+' cr + '+x.risk5/5+'% × '+cfg.loss),element('strong',(x.score/500).toFixed(2)));
    node.append(item);
  }
  txt('finger',paired.organic.fingerprint);
  const g=paired.groups[focus],t=g.total;
  txt('badge',cfg.enabled?'Funded by B':'Offers off');
  txt('balance','Balance '+g.left+' / '+cfg.credits+' cr');
  txt('offerTitle',cfg.enabled?(paid()?'First page free':'Save one credit with B'):'List prices only');
  txt('terms',!cfg.enabled?'Compare list prices. B keeps all credits for this offer.':paid()?
    'A budget of '+cfg.priceB+' credits covers a trial. Buyers can switch. A failed trial still costs B one credit.':
    'B lists the order at '+cfg.priceB+' credits and charges '+(cfg.priceB-1)+' after the discount. B spends a credit only if chosen. There is no trial.');
  const out=$('offerResult');
  out.replaceChildren(element('b',t.shown+' offers shown · credits used '+t.spent+' cr'),
    element('span','Buyers paid '+t.paid+' credits. Compared with no trial, B’s net value is '+say(g.vsNone.netB,'credits')+'. '));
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
  txt('modeHint',same?'Replay the same '+jobs.length+' orders four times. Each offer starts with '+cfg.credits+' credits. Orders that exit stay in the denominator.':
      (own()?'Use the groups in the imported file. ':'Within each of five layouts, one order goes to each offer at random. ')+
      'Different groups get different orders, so this view cannot show which orders were rescued. The headline above uses paired orders.');
  const first={},second={};
  for(const arm of P.arms) {
    const g=view.groups[arm],a=g.total;
    first[arm]=[a.trial,a.spent,a.checkedOut+'/'+a.n,a.delivered+'/'+a.n,a.won,arm==='none'?'Baseline':signed(g.vsNone.lift)];
    second[arm]=[a.paid,a.buyer,a.margin.A,a.margin.B,a.margin.C];
  }
  $('table').replaceChildren(table(['Offer','Trials','B spent','Ordered','Passed','B passed','Net gain'],first));
  $('margins').replaceChildren(table(['Offer','Paid','Buyer net','A net','B net','C net'],second),
     element('p','All figures use simulated credits. Buyer net includes the value of successful deliveries, payments and losses.'));
  const d=view.groups.discount,s=view.groups.sponsored;
  let take='Trials and discounts used '+s.total.spent+' and '+d.total.spent+' credits respectively, with '+s.total.delivered+' and '+d.total.delivered+' correct deliveries respectively.';
  if(s.total.spent===d.total.spent&&s.total.delivered===d.total.delivered&&d.total.spent>0)
    take='Each offer used '+d.total.spent+' credits and produced '+s.total.delivered+' correct deliveries.';
  if(!cfg.enabled)take='Offers are off. Buyers can still pay for a trial.';
  txt('takeaway',take+' Against no trial, B’s net value with sponsorship is '+say(s.vsNone.netB,'credits')+'. With a discount it is '+say(d.vsNone.netB,'credits')+'. ');
}
function sequence(parent,job,seller,n,title) {
  const data=job.results[seller],ref=job.truth[n],got=data.pages[n];
  const figure=element('div','','sequence');
  figure.append(element('b',title+' · '+layouts[job.pages[n].kind]));
  const differs=Math.max(0,ref.findIndex((t,i)=>t!==got[i]));
  const message=data.passed[n]?'All 12 IDs in order':got.length===0?'No IDs found':'Position '+(differs+1)+' should be '+(ref[differs]??'empty')+'. Read '+(got[differs]??'nothing');
  figure.append(element('p',message,data.passed[n]?'ok':'bad'));
  const ol=element('ol','');
  got.forEach((v,i)=>{const li=element('li',v,v===ref[i]?'':'wrong');if(v!==ref[i])li.title='Expected '+ref[i]; ol.append(li)});
  figure.append(ol);parent.append(figure);
}
function receipt(){
  const i=jobs.findIndex(j=>j.id===picked),job=jobs[i],r=paired.groups[focus].rows[i],before=paired.groups.none.rows[i];
  const box=$('receipt');box.replaceChildren();
  const pick=row=>row.seller?label[row.seller]+' · '+(row.delivered?'Passed':'Failed'):'No order';
  const head=element('div','','orderHead');
  head.append(element('b',picked+' · Budget '+r.budget+' cr'),element('span','No trial → '+pick(before)),element('span',(cfg.enabled?titles[focus]:'List price')+' → '+pick(r)));
  box.append(head);
  let sentence=r.trial?'B’s trial '+(r.sample?'passed. Estimated risk falls to '+cfg.riskB/5+'%. ':'failed. Choose between A and C. '):reason[r.reason]+'. ';
  if(r.seller) sentence+=' Buyer paid '+label[r.seller]+' '+r.batch+' credits. ';
  sentence+=' B spent '+r.spent+' credits here and has '+r.remaining+' credits. ';
  if(r.seller!==before.seller&&r.delivered&&before.delivered) sentence+=' The seller changed. Buyers received the same number of correct deliveries.';
  if(r.seller&&r.sample&&r.seller==='B'&&!r.delivered) sentence+=' Page one passed but page two failed.';
  box.append(element('p',sentence));
  const proof=$('proof');proof.replaceChildren();
  if(!own()) {
    const link=element('a','Open both PDF pages ↗');
    link.href='samples/'+job.id+'.pdf';link.target='_blank';link.rel='noopener';proof.append(link);
    const cols=element('div','','seqs');
    if(r.trial)sequence(cols,job,'B',0,'B trial');
    if(r.seller)sequence(cols,job,r.seller,1,label[r.seller]+' delivery');
    proof.append(cols);
  } else {
    proof.append(element('p','Imported page two results · '+P.ids.map(id=>label[id]+' '+(job.results[id].passed[1]?'Passed':'Failed')).join('　')));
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
      txt('notice','Set '+fields[f.name]+' to a whole number from '+f.min+' to '+f.max+'.');f.focus();return false;
    }
    next[f.name]=f.valueAsNumber;
  }
  cfg=P.settings(next);form(false);return true;
}
function recalc() {
  render();
  const s=paired.groups.sponsored,d=paired.groups.discount;
  txt('notice','Same orders · Trial passes '+s.total.delivered+'/'+jobs.length+', B net change '+signed(s.vsNone.netB)+'. Discount passes '+d.total.delivered+'/'+jobs.length+', B net change '+signed(d.vsNone.netB)+'. ');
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
  txt('notice','Saved both comparisons with simulated costs and each order decision.');
}
$('switch').onclick=()=>{cfg=P.settings({...cfg,enabled:!cfg.enabled});render()};
$('flip').onclick=()=>{focus=paid()?'discount':'sponsored';cfg=P.settings({...cfg,enabled:true});render()};
for(const name of ['paired','blocked'])$(name).onclick=()=>{mode=name;render()};
for(const name of ['match','flat','reverse','reset'])$(name).onclick=()=>preset(name);
$('options').oninput=()=>{changes=true;txt('notice','Prices changed. Recalculate to update the results.')};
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
    if (file.size>65536) throw new Error('Choose a file up to 64 KiB.');
    const rows=window.TrialCSV.read(await file.text());
    if(token===version)selectJobs(rows,'Loaded '+rows.length+' orders. Recalculated using only these results.');
  } catch(err) { if(token===version)txt('loaded',(err instanceof Error?err.message:'Could not read the file.')+' Previous results kept.'); }
};
$('original').onclick=()=>{version++;selectJobs(source.jobs,'Restored the 20 test PDFs.')};
form(true);render();
})();
