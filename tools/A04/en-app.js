'use strict';
const $=id=>document.getElementById(id);
const text=(id,s)=>{$(id).textContent=s;};
const fmt=x=>x==null?'blank':String(typeof x==='number'?+x.toFixed(8):x);

const sampleNames={'报销':'Claims','汇总':'Summary','城市标准':'Limits','备用金':'Petty cash'};
const columnKeys={
  '报销':['','City','Claimed','Limit','Approved'],
  '汇总':['','City','Approved'],
  '城市标准':['','City','Nightly cap'],
  '备用金':['','Category','Amount']
};
const amountText=x=>typeof x==='number'?'¥'+x.toLocaleString('en-US',{maximumFractionDigits:8}):fmt(x);
const countLabel=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
function el(tag,str,cls){
  const n=document.createElement(tag);
  if(str!==undefined)n.textContent=str;
  if(cls)n.className=cls;
  return n;
}
let pair=[null,null], books, data, active, mode='bad', job=0, customAmount=520;
const examples={bad:'frozen',good:'correct'};
function demo(name){return new File([Uint8Array.from(atob(Samples[name]),c=>c.charCodeAt(0))],name+'.xlsx');}
function clear(){
  job++; books=data=active=null;
  for(const id of ['result','error','save','loading'])$(id).hidden=true;
  $('submit').disabled=false;
  for(const id of ['sheet','issues','more','source','location','formula','caption','decision','calculation','rule','sheets','error','scope','question'])text(id,'');
}
function choose(which){
  clear();mode=which;
  for(const id of ['bad','good','upload'])$(id).setAttribute('aria-pressed',id===which);
  $('setup').hidden=mode!=='upload';
  if(which!=='upload')run([demo('original'),demo(examples[which])]);
}
function problem(msg){
  $('error').hidden=false;text('error',msg);
}
function files(){
  clear();
  pair.forEach((file,i)=>text('file'+i,file?.name??'Choose or drop a file'));
}
for(const [i,k] of ['left','right'].entries()){
  const field=$(k),drop=field.parentElement;
  field.onchange=()=>{if(field.files[0]){pair[i]=field.files[0];files();}field.value='';};
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag');};
  drop.ondragleave=()=>drop.classList.remove('drag');
  drop.ondrop=e=>{
    e.preventDefault();drop.classList.remove('drag');
    const list=[...e.dataTransfer.files];
    if(list.length===2)pair=list;
    else if(list.length===1)pair[i]=list[0];
    else return problem('Drop one file at a time, or drop the original and edited copy together, in that order.');
    files();
  };
}
for(const k of ['address','before','after'])$(k).oninput=clear;
for(const k of ['bad','good','upload'])$(k).onclick=()=>choose(k);
$('clear').onclick=()=>{
  pair=[null,null];$('setup').reset();$('probe').reset();
  files();choose('upload');$('left').focus();
};
$('swap').onclick=()=>{pair.reverse();files();};
$('cancel').onclick=()=>{clear();problem('Canceled. Your files are still selected. Choose Compare to try again.');};
$('setup').onsubmit=e=>{e.preventDefault();run(pair);};
async function run(input){
  clear();const token=job;
  $('loading').hidden=false;$('submit').disabled=true;
  try{
    if(!input[0]||!input[1])throw Error('Choose the '+(!input[0]?'original workbook':'edited copy')+' to compare both files.');
    const r=mode==='upload'?Check.ruleFrom($('address').value,$('before').value,$('after').value):Check.ruleFrom('城市标准!C6',450,500);
    const parsed=[];
    for(const [i,file] of input.entries()){
      try{parsed.push(await readBook(file,()=>job!==token));}
      catch(e){throw Error((i?'Edited copy':'Original')+' — '+e.message);}
    }
    if(job!==token)return;
    books=parsed;customAmount=520;$('amount').value='520';
    evaluate(r);
    if(mode==='upload')$('decision').focus();
  }catch(e){if(job===token)problem(e.message);}
  finally{if(job===token){$('loading').hidden=true;$('submit').disabled=false;}}
}
function evaluate(rule,trial=false){
  const amounts=[480,520];
  if(!amounts.includes(customAmount))amounts.push(customAmount);
  data=Check.compare(...books,rule,{amounts,english:true});
  const r=data,probe=r.probes.find(p=>p.amount===customAmount);
  $('result').hidden=$('save').hidden=false;$('result').className=r.outcome;
  text('source',mode==='upload'?'Your files':'Travel sample · CNY');
  text('verdict',{pass:'✓ Passed',fail:'Needs correction',unknown:'Inconclusive'}[r.outcome]);
  const bad=[probe,...r.probes].find(p=>p?.ok===false&&Number.isFinite(p.actual)&&p.actual!==p.expected);
  const delta=bad?+(bad.expected-bad.actual).toFixed(8):0;
  const issues=Array.from(new Set(r.issues.map(x=>x.address)));
  const headline=!r.target_ok?'The requested change is missing or incorrect':bad?
    (delta>0?'Underpaid':'Overpaid')+' by ¥'+Math.abs(delta)+' on a ¥'+bad.amount+' claim':
    r.issues.length?countLabel(issues.length,'change')+' to review':
    r.unknown.length?'Some results are unverified':
    'Approved '+amountText(probe.actual)+' for this claim';
  text('decision',headline);
  const target=r.city?'The limit for '+r.city+' ('+r.rule.address+')':r.rule.address;
  const describe=r.city?amountText:fmt;
  const changed=r.target_ok?target+' changed from '+describe(r.rule.before)+' to '+describe(r.observed)+' as requested.':
    target+' should change from '+describe(r.rule.before)+' to '+describe(r.rule.after)+'. The edited value is '+describe(r.observed)+'.';
  const summary=bad?' The sheet approved '+amountText(bad.actual)+' instead of '+amountText(bad.expected)+'.':
    probe?' The claim was '+amountText(probe.amount)+'.':'';
  const totals=r.totals.length?' Existing claims total '+amountText(r.totals[1])+' (previously '+amountText(r.totals[0])+').':'';
  text('rule',changed+summary+totals);
  text('count',issues.length?countLabel(issues.length,'item')+' to review':r.unknown.length?'Unverified items':'No unexpected changes');
  $('sheets').replaceChildren();
  for(const [name,s] of books[1].sheets){
    const opt=el('option',name+(mode!=='upload'&&s.state==='visible'&&sampleNames[name]?' · '+sampleNames[name]:'')+(s.state!=='visible'?' (hidden)':''));opt.value=name;$('sheets').append(opt);
  }
  text('scope','Recalculated '+r.computed+' of '+countLabel(r.formula_count,'formula')+'. Checked '+countLabel(r.charts.length,'chart')+' and '+countLabel(r.hidden.length,'hidden sheet')+'.');
  $('probe').hidden=!probe;
  if(probe){
    text('question','Try a claim for '+r.city);
    updateTrial(probe);
  }
  renderChanges();
  locate((trial?probe?.address:null)??bad?.address??issues[0]??probe?.address??r.rule.address);
}
function group(title,open=false){
  const wrap=el('details');wrap.open=open;wrap.append(el('summary',title));$('more').append(wrap);return wrap;
}
function entry(container,address,message,negative=false){
  const btn=el('button',undefined,'entry'+(negative?' negative':''));
  btn.append(el('strong',address),el('span',message));
  btn.dataset.key=address;
  btn.onclick=()=>{locate(address);$('sheets').focus({preventScroll:true});$('sheets').scrollIntoView({block:'center'});};
  container.append(btn);
}
function renderChanges(){
  const r=data;
  $('issues').replaceChildren();$('more').replaceChildren();
  const records=new Map();
  for(const item of r.issues){
    const list=records.get(item.address)??[];
    list.push(item.message);records.set(item.address,list);
  }
  for(const [addr,details] of records)entry($('issues'),addr,details.join('. '),true);
  if(!records.size)$('issues').append(el('p',r.unknown.length?'Review the items below in your spreadsheet app.':'The change matches your request. Approved amounts for other cities stayed the same.'));
  if(r.unknown.length){
    const box=group('What to check manually',true);
    for(const u of r.unknown)box.append(el('p',u));
  }
  if(r.probes.length){
    const box=group(countLabel(r.probes.length,'independent trial'));
    for(const p of r.probes){
      const btn=el('button',amountText(p.amount)+' → '+amountText(p.actual)+' · '+(p.ok===true?'Passed':p.ok===false?'Failed':'Unverified'),'entry');
      btn.onclick=()=>{customAmount=p.amount;$('amount').value=p.amount;evaluate(data.rule,true);$('amount').focus();};
      box.append(btn);
    }
  }
  if(r.updates.length){
    const box=group(countLabel(r.updates.length,'expected formula update'),!records.size);
    for(const x of r.updates)entry(box,x.address,fmt(x.before)+' → '+fmt(x.after));
  }
  const box=group('Charts, names and hidden sheets');
  for(const [i,book] of books.entries()){
    const label=i?'Edited copy':'Original';
    if(!book.charts.length)box.append(el('p',label+' · No linked charts.'));
    for(const c of book.charts)entry(box,c.sheet,label+' chart data · '+c.sources.join(', '));
    for(const [,k,v] of book.defined)box.append(el('p',label+' · '+k+' · '+v));
  }
  for(const n of r.hidden)entry(box,n,'View hidden sheet');
  if(r.notes.length){
    const detail=group(countLabel(r.notes.length,'note')+' on formatting or saved results');
    for(const x of r.notes)entry(detail,x.address,x.message);
  }
}
function updateTrial(p){
  $('calculation').classList.toggle('matched',p.ok===true);
  text('calculation','Expected '+amountText(p.expected)+' · '+(p.ok===null?'Approval unverified':'Approved '+amountText(p.actual)));
}
function locate(address){
  const [original,now]=books;
  const cut=address.lastIndexOf('!');
  const name=cut<0?address:address.slice(0,cut);
  if(!now.sheets.has(name)&&!original.sheets.has(name)){
    text('caption',address+' · Review the workbook change under “Charts, names and hidden sheets”.');
    $('more').querySelectorAll('details').forEach(d=>{if(d.firstChild.textContent.startsWith('Charts'))d.open=true;});
    return;
  }
  if(!$('sheets').querySelector('option')||![...$('sheets').options].some(o=>o.value===name)){
    const opt=el('option',name+' (removed)');opt.value=name;$('sheets').append(opt);
  }
  const ref=cut<0?'C6':address.slice(cut+1);
  active=name+'!'+ref;$('sheets').value=name;
  const probe=data.probes.find(p=>p.amount===customAmount);
  const sample=probe&&name==='报销';
  const override=sample?{[probe.address.replace('!E','!B')]:probe.city,[probe.address.replace('!E','!C')]:probe.amount}:{};
  const calc=Formulas.recalc(now,override);
  const [x,y]=Formulas.pos(ref);
  const x0=Math.max(1,x<=5&&x>=2?2:x-2),y0=y>=5&&y<=9?5:Math.max(y-2,1);
  const cell=now.cells.get(active);
  text('location',active);
  text('formula',cell?.f?'='+cell.f:Object.hasOwn(override,active)?'Test value · '+fmt(override[active]):cell?.v!=null?'Fixed value · '+fmt(cell.v):'blank');
  const table=$('sheet');table.replaceChildren();
  const h=el('tr');h.append(el('th',''));
  for(let col=x0;col<x0+4;col++){
    const th=el('th',Formulas.column(col));
    const key=mode==='upload'?null:columnKeys[name]?.[col-1];
    if(key)th.append(el('span',key,'column-key'));
    h.append(th);
  }
  table.append(h);
  const errors=new Set(data.issues.map(e=>e.address)),updates=new Set([...data.updates.map(e=>e.address),data.rule.address]);
  for(let row=y0;row<y0+5;row++){
    const tr=el('tr');tr.append(el('th',row));
    if(row===5&&data.city)tr.className='titles';
    if(sample&&'报销!E'+row===probe.address)tr.className='new';
    for(let col=x0;col<x0+4;col++){
      const key=name+'!'+Formulas.column(col)+row,v=calc.get(key);
      const td=el('td'),btn=el('button',calc.unknown.has(key)?'Unverified':v==null?'':fmt(v));
      if(row===5&&data.city&&name==='报销'&&typeof v==='string'&&v.endsWith('（元）')){
        btn.textContent=v.slice(0,-3);btn.append(el('span','（元）','unit'));
      }
      btn.setAttribute('aria-label',key+' '+(btn.textContent||'blank'));btn.tabIndex=key===active?0:-1;
      btn.onclick=()=>{locate(key);$('sheet').querySelector('.selected button')?.focus({preventScroll:true});};
      btn.onkeydown=e=>{
        const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if(!move)return;e.preventDefault();
        locate(name+'!'+Formulas.column(Math.min(16384,Math.max(1,col+move[0])))+Math.min(1048576,Math.max(1,row+move[1])));
        $('sheet').querySelector('.selected button').focus({preventScroll:true});
      };
      if(col===2)td.classList.add('name');
      if(key===active)td.classList.add('selected');
      if(errors.has(key))td.classList.add('problem');else if(updates.has(key))td.classList.add('change');
      td.append(btn);tr.append(td);
    }
    table.append(tr);
  }
  const selected=table.querySelector('.selected'),scroll=table.parentElement;
  scroll.scrollLeft=selected.offsetLeft-table.offsetLeft+selected.offsetWidth-scroll.clientWidth+4;
  const old=original.cells.get(active),item=data.issues.find(e=>e.address===active);
  const caption=sample&&y===+probe.address.slice(probe.address.lastIndexOf('!')+2)?'Row '+y+' is a temporary test. Neither file has changed.':
    item?item.message+(old?.f?'. Original formula ='+old.f:''):
    !now.sheets.has(name)?'This sheet was removed.':
    'Original · '+fmt(old?.v)+'   →   Edited · '+(calc.unknown.has(active)?'Unverified':fmt(calc.get(active)));
  text('caption',caption);
  $('copy').textContent='Copy address';
  for(const button of document.querySelectorAll('.entry'))button.classList.toggle('chosen',button.dataset.key===active||button.dataset.key===address);
}
$('sheets').onchange=()=>locate($('sheets').value);
$('probe').onsubmit=e=>{
  e.preventDefault();const raw=$('amount').value.trim(),amount=Number(raw);
  if(!/^\d{1,8}(\.\d{1,2})?$/.test(raw)){$('calculation').classList.remove('matched');text('calculation','Enter zero or more, with up to 8 digits before the decimal point and 2 after it.');return;}
  customAmount=amount;evaluate(data.rule,true);
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(active);text('copy','Copied');}
  catch{const range=document.createRange();range.selectNodeContents($('location'));const s=window.getSelection();s.removeAllRanges();s.addRange(range);text('copy','Selected. Copy now');}
};
function download(json){
  const str=json?JSON.stringify(Check.compare(...books,data.rule,{amounts:data.probes.map(p=>p.amount)}),null,2):Check.report(data);
  const link=el('a');link.href=URL.createObjectURL(new Blob([str],{type:json?'application/json':'text/plain;charset=utf-8'}));
  link.download='workbook-review.'+(json?'json':'txt');document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
$('save').onclick=()=>download(false);$('json').onclick=()=>download(true);
choose('bad');
