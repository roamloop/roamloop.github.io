'use strict';
const $=id=>document.getElementById(id);
const text=(id,s)=>{$(id).textContent=s;};
const fmt=x=>x==null?'空白':String(typeof x==='number'?+x.toFixed(8):x);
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
  pair.forEach((file,i)=>text('file'+i,file?.name??'选择文件或拖到这里'));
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
    else return problem('请一次拖入一份文件，或依次选中原表和修改表一起拖入。');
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
$('cancel').onclick=()=>{clear();problem('已取消。文件选择已保留，可重新核对。');};
$('setup').onsubmit=e=>{e.preventDefault();run(pair);};
async function run(input){
  clear();const token=job;
  $('loading').hidden=false;$('submit').disabled=true;
  try{
    if(!input[0]||!input[1])throw Error('还缺'+(!input[0]?'原表':'修改表')+'。请先选好两份文件。');
    const r=mode==='upload'?Check.ruleFrom($('address').value,$('before').value,$('after').value):Check.ruleFrom('城市标准!C6',450,500);
    const parsed=[];
    for(const [i,file] of input.entries()){
      try{parsed.push(await readBook(file,()=>job!==token));}
      catch(e){throw Error((i?'修改表':'原表')+'：'+e.message);}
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
  data=Check.compare(...books,rule,{amounts});
  const r=data,probe=r.probes.find(p=>p.amount===customAmount);
  $('result').hidden=$('save').hidden=false;$('result').className=r.outcome;
  text('source',mode==='upload'?'两份本地文件':'差旅演示表');
  text('verdict',{pass:'✓ 本次检查通过',fail:'!  需要修复',unknown:'?  还不能确认'}[r.outcome]);
  const bad=[probe,...r.probes].find(p=>p?.ok===false&&Number.isFinite(p.actual)&&p.actual!==p.expected);
  const delta=bad?+(bad.expected-bad.actual).toFixed(8):0;
  const issues=Array.from(new Set(r.issues.map(x=>x.address)));
  const headline=!r.target_ok?'指定的数字没有改对':bad?
    '实报 '+bad.amount+' 元，'+(delta>0?'少':'多')+'算了 '+Math.abs(delta)+' 元':
    r.issues.length?issues.length+' 处改动需要复查':
    r.unknown.length?'有些结果还无法确认':
    '实报 '+probe.amount+' 元，核准 '+probe.actual+' 元';
  text('decision',headline);
  text('rule',(r.city?r.city+'上限':'指定位置')+'（'+r.rule.address+'）从 '+r.rule.before+' 改为 '+fmt(r.observed)+(r.target_ok?'，符合要求。':'，预期为 '+r.rule.after+'。')+
    (bad?'新单应核准 '+bad.expected+' 元，实际 '+bad.actual+' 元。':
    r.totals.length?'原有单据合计从 '+fmt(r.totals[0])+' 变为 '+fmt(r.totals[1])+' 元。':''));
  text('count',issues.length?issues.length+' 处需要复查':r.unknown.length?'有未验证的项目':'未发现额外改动');
  $('sheets').replaceChildren();
  for(const [name,s] of books[1].sheets){
    const opt=el('option',name+(s.state!=='visible'?'（隐藏）':''));opt.value=name;$('sheets').append(opt);
  }
  text('scope','已重算 '+r.computed+' / '+r.formula_count+' 个公式，检查 '+r.charts.length+' 张图表和 '+r.hidden.length+' 张隐藏表。');
  $('probe').hidden=!probe;
  if(probe){
    text('question','试填一笔'+r.city+'报销');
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
  for(const [addr,details] of records)entry($('issues'),addr,details.join('。'),true);
  if(!records.size)$('issues').append(el('p',r.unknown.length?'请复核下方未确认的内容。':'指定位置已改对，其他城市的核准额保持不变。'));
  if(r.unknown.length){
    const box=group('未确认的内容',true);
    for(const u of r.unknown)box.append(el('p',u));
  }
  if(r.probes.length){
    const box=group('查看 '+r.probes.length+' 笔独立试算');
    for(const p of r.probes){
      const btn=el('button',p.amount+' 元 → '+fmt(p.actual)+' 元，'+(p.ok===true?'符合预期':p.ok===false?'不符':'未知'),'entry');
      btn.onclick=()=>{customAmount=p.amount;$('amount').value=p.amount;evaluate(data.rule,true);$('amount').focus();};
      box.append(btn);
    }
  }
  if(r.updates.length){
    const box=group('跟着规则变化的 '+r.updates.length+' 个公式',!records.size);
    for(const x of r.updates)entry(box,x.address,fmt(x.before)+' → '+fmt(x.after));
  }
  const box=group('图表、命名区域与隐藏表');
  for(const [i,book] of books.entries()){
    const label=i?'修改表':'原表';
    if(!book.charts.length)box.append(el('p',label+'中没有关联图表。'));
    for(const c of book.charts)entry(box,c.sheet,label+'图表取数于 '+c.sources.join('、'));
    for(const [,k,v] of book.defined)box.append(el('p',label+'  '+k+'　'+v));
  }
  for(const n of r.hidden)entry(box,n,'查看隐藏工作表');
  if(r.notes.length){
    const detail=group('另有 '+r.notes.length+' 项格式或缓存提示');
    for(const x of r.notes)entry(detail,x.address,x.message);
  }
}
function updateTrial(p){
  text('calculation','应核准 '+p.expected+' 元，实际'+(p.ok===null?'未知':'核准 '+fmt(p.actual)+' 元')+'。');
}
function locate(address){
  const [original,now]=books;
  const cut=address.lastIndexOf('!');
  const name=cut<0?address:address.slice(0,cut);
  if(!now.sheets.has(name)&&!original.sheets.has(name)){
    text('caption',address+' 属于工作簿级改动，请展开「图表、命名区域与隐藏表」对照。');
    $('more').querySelectorAll('details').forEach(d=>{if(d.firstChild.textContent.startsWith('图表'))d.open=true;});
    return;
  }
  if(!$('sheets').querySelector('option')||![...$('sheets').options].some(o=>o.value===name)){
    const opt=el('option',name+'（已删除）');opt.value=name;$('sheets').append(opt);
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
  text('formula',cell?.f?'='+cell.f:Object.hasOwn(override,active)?'试算输入　'+fmt(override[active]):cell?.v!=null?'固定值　'+fmt(cell.v):'空白');
  const table=$('sheet');table.replaceChildren();
  const h=el('tr');h.append(el('th',''));
  for(let col=x0;col<x0+4;col++)h.append(el('th',Formulas.column(col)));
  table.append(h);
  const errors=new Set(data.issues.map(e=>e.address)),updates=new Set([...data.updates.map(e=>e.address),data.rule.address]);
  for(let row=y0;row<y0+5;row++){
    const tr=el('tr');tr.append(el('th',row));
    if(row===5&&data.city)tr.className='titles';
    if(sample&&'报销!E'+row===probe.address)tr.className='new';
    for(let col=x0;col<x0+4;col++){
      const key=name+'!'+Formulas.column(col)+row,v=calc.get(key);
      const td=el('td'),btn=el('button',calc.unknown.has(key)?'未重算':v==null?'':fmt(v));
      if(row===5&&data.city&&name==='报销'&&typeof v==='string'&&v.endsWith('（元）')){
        btn.textContent=v.slice(0,-3);btn.append(el('span','（元）','unit'));
      }
      btn.setAttribute('aria-label',key+' '+(btn.textContent||'空白'));btn.tabIndex=key===active?0:-1;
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
  const caption=sample&&y===+probe.address.slice(probe.address.lastIndexOf('!')+2)?'第 '+y+' 行为临时试算，原件没有新增记录。':
    item?item.message+(old?.f?'。原公式 ='+old.f:''):
    !now.sheets.has(name)?'这张工作表已被删除。':
    '原值 '+fmt(old?.v)+'，修改后 '+(calc.unknown.has(active)?'未重算':fmt(calc.get(active)))+'。';
  text('caption',caption);
  $('copy').textContent='复制地址';
  for(const button of document.querySelectorAll('.entry'))button.classList.toggle('chosen',button.dataset.key===active||button.dataset.key===address);
}
$('sheets').onchange=()=>locate($('sheets').value);
$('probe').onsubmit=e=>{
  e.preventDefault();const raw=$('amount').value.trim(),amount=Number(raw);
  if(!/^\d{1,8}(\.\d{1,2})?$/.test(raw)){text('calculation','请输入非负金额，整数最多 8 位，小数最多 2 位。');return;}
  customAmount=amount;evaluate(data.rule,true);
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText(active);text('copy','已复制');}
  catch{const range=document.createRange();range.selectNodeContents($('location'));const s=window.getSelection();s.removeAllRanges();s.addRange(range);text('copy','已选中，请复制');}
};
function download(json){
  const str=json?JSON.stringify(data,null,2):Check.report(data);
  const link=el('a');link.href=URL.createObjectURL(new Blob([str],{type:json?'application/json':'text/plain;charset=utf-8'}));
  link.download='只改这一处-复核单.'+(json?'json':'txt');document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(link.href),2000);
}
$('save').onclick=()=>download(false);$('json').onclick=()=>download(true);
choose('bad');
