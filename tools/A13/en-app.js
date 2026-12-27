'use strict';
const $=id=>document.getElementById(id);
const add=(node,tag,text,cls)=>{
  const x=document.createElement(tag);
  if(text!=null)x.textContent=text;
  if(cls)x.className=cls;
  node.append(x);
  return x;
};
const key={rows:'Row order',columns:'Column order',native:'PDF order'};
const names={direct:'Columns from the start',first:'Test the first page',strata:'Test each layout',all:'All three on every page'};
const kinds={single:'One column',dual:'Two columns',no_match:'No matching IDs',rotated:'Rotated text',no_text:'No text layer'};
const why={budget:'Over budget',time:'Time limit exceeded',unknown:'Prices missing',coverage:'Incomplete coverage',
    quality:'Failed quality check',unscored:'Missing checks',holdout:'No independent holdout'};
const date=()=>{const d=new Date();return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const cash=x=>x==null?'—':'¥'+(x/100).toFixed(2);
const seconds=x=>+(x/1000).toFixed(3)+' s';
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const moduleUrl=s=>URL.createObjectURL(new Blob([bytes(s)],{type:'text/javascript'}));
const pause=()=>new Promise(resolve=>setTimeout(resolve,12));

class InputError extends Error {}
const countOf=(n,one,many=one+'s')=>n+' '+(n===1?one:many);
const pagesOf=n=>countOf(n,'page');
const orderName=m=>m==='native'?key[m]:key[m].toLowerCase();
const errorLabels={
  "\u7f16\u53f7\u89c4\u5219\u65e0\u6548\u3002\u8bf7\u7528\u5b57\u7b26\u7ec4\u548c\u7b80\u5355\u91cd\u590d\uff0c\u5982 ZX[0-9]{5}\uff0c\u6bcf\u4e2a\u5206\u652f\u6700\u591a\u4e00\u5904\u53d8\u957f\u91cd\u590d\u3002": "Invalid ID pattern. Try ZX[0-9]{5}. Use at most one variable-length repeat per alternative.",
  "\u7b54\u6848\u9700\u6709 1 \u81f3 500 \u4e2a\u7b26\u5408\u89c4\u5219\u7684\u7f16\u53f7\uff0c\u6bcf\u884c\u4e00\u4e2a\uff0c\u4fdd\u7559\u91cd\u590d\u9879\u3002": "Enter 1 to 500 IDs per page that match the pattern. Keep duplicates and use spaces between IDs.",
  "\u4e0d\u652f\u6301\u7684\u8bfb\u53d6\u65b9\u6cd5\u3002": "Choose PDF order, row order or column order.",
  "\u8bf7\u63d0\u4f9b\u6709\u6548\u7b54\u6848\u3002": "Check the expected IDs for this page.",
  "\u9700\u8981\u7248\u672c 1 \u7684\u914d\u65b9\u3002\u5206\u680f\u4f4d\u7f6e\u5e94\u5728 0 \u548c 1 \u4e4b\u95f4\u3002": "Use version 1 settings and a column split between 0 and 1.",
  "\u6587\u672c\u7247\u6bb5\u8d85\u8fc7 4096 \u5b57\u7b26\uff0c\u8bf7\u5148\u91cd\u65b0\u5bfc\u51fa PDF\u3002": "A text block exceeds 4,096 characters. Export a new copy of the PDF.",
  "\u672c\u9875\u8d85\u8fc7 500 \u4e2a\u7f16\u53f7\u6216\u5355\u4e2a\u7f16\u53f7\u8d85\u8fc7 128 \u5b57\u7b26\uff0c\u8bf7\u6536\u7d27\u89c4\u5219\u3002": "Narrow the pattern to at most 500 IDs per page and 128 characters per ID.",
  "\u8bf7\u68c0\u67e5\u6279\u91cf\u3001\u8d28\u91cf\u3001\u9884\u7b97\u3001\u7b49\u5f85\u65f6\u95f4\u4e0e\u6bcf\u9875\u62a5\u4ef7\u3002\u5404\u9879\u9700\u5728\u6807\u660e\u7684\u8303\u56f4\u5185\u3002": "Check the page count, pass rate, budget, time limit and prices. Keep each within its allowed range.",
  "\u6709\u514d\u8d39\u989d\u5ea6\u65f6\uff0c\u8bf7\u586b\u5199\u771f\u5b9e\u5b58\u5728\u7684\u622a\u6b62\u65e5\u671f\u3002": "Enter a valid expiry date for the free attempts."
};
function str(e){
 if(e instanceof InputError)return e.message;
 if(e.name==='PasswordException')return 'This PDF requires a password. Choose an unlocked copy.';
 if(Object.hasOwn(errorLabels,e.message))return errorLabels[e.message];
 return 'Unable to open this file. Check the format, page count and file version, then try again.';
}

const dayNote=c=>c.credit&&c.expires<date()?'Credits expired. Full rates apply. ':'';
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
 if(job?.cancel)throw new InputError('Canceled. Previous results are still here. Resume to reuse completed checks.');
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
   throw new InputError('Font data is missing. Choose another copy of this PDF.');
 }
}
async function parse(files,pattern){
 Engine.compile(pattern);
 if(!files.length||files.length>40||files.reduce((n,f)=>n+f.size,0)>32*1024*1024)throw new InputError('Choose 1 to 40 PDFs totaling at most 32 MiB.');
 const out=[],hashes=[],start=performance.now();
 let count=0;
 for(const [k,file] of files.entries()){
   progress('Reading file '+(k+1)+' / '+files.length);
   const data=new Uint8Array(await file.arrayBuffer());
   if(!new TextDecoder().decode(data.slice(0,1024)).includes('%PDF-'))throw new InputError('File '+(k+1)+' is not a valid PDF. Choose a complete copy.');
   const hash=await crypto.subtle.digest('SHA-256',data);
   hashes.push(Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join(''));
   const loading=pdfjsLib.getDocument({data,verbosity:0,disableWorkerRendering:true,useWorkerFetch:false,
    BinaryDataFactory:LocalData,isEvalSupported:false,useWasm:false,maxImageSize:24000000,stopAtErrors:true});
   try{
     const doc=await loading.promise;
     if(doc.numPages+out.length>200)throw new InputError('Select at most 200 pages. Split larger samples into smaller batches.');
     for(let j=1;j<=doc.numPages;j++){
        progress('File '+(k+1)+' / '+files.length+' · Page '+j+' / '+doc.numPages);
        const page=await doc.getPage(j), content=await page.getTextContent();
        const x=Engine.readPage(page.getViewport({scale:1}),content,pattern);
        if(page.rotate)x.status='rotated';
        count+=x.boxes.length;
        if(count>20000)throw new InputError('More than 20,000 IDs found. Split the files or narrow the pattern.');
        delete x.snippets;
        out.push({...x,i:out.length+1,file:k+1,page:j});
        if(j%4===0)await pause();
     }
   }finally{await loading.destroy()}
 }
 return {pages:out,hashes,preflight_ms:Math.round(performance.now()-start)};
}
function assign(raw,wants,count,groups,pattern){
 if(!Array.isArray(wants)||wants.length&&wants.length!==raw.pages.length)throw new InputError(pagesOf(raw.pages.length)+' loaded. Enter one line per page. Use a hyphen (-) for a missing answer.');
 if(!Array.isArray(groups)||groups.some(g=>typeof g!=='string'||!g||g.length>64)||groups.length&&groups.length!==raw.pages.length)throw new InputError('Enter one template label per page, up to 64 characters each.');
 if(count!=null&&(!Number.isInteger(count)||count<1||count>500))throw new InputError('Use a whole number from 1 to 500 for the ID count.');
 const pages=raw.pages.map((p,i)=>{
   const want=wants[i]??null;
   if(want!==null){if(!Array.isArray(want)||want.some(x=>typeof x!=='string'))throw new InputError('Check the expected IDs for page '+(i+1)+'.');Engine.verify(want,pattern)}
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
   $('settings').open=true;
   throw new InputError('Enter a valid value for “'+(f.labels?.[0]?.textContent.trim()||'Planned pages')+'” between '+f.min+' and '+f.max+'.');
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
 progress('Pages grouped');
 state={files,sample,raw,wants,groups,count,split,pattern,config,n,
   ledger:new Trial.Ledger(),replay:wasSeen(raw,split),pilot:null,audit:null};
 $('sample').value=sample;
 $('settings').open=!sample;
 $('fileMap').textContent=files.map((f,i)=>'File '+(i+1)+' · '+f.name).join(' / ');
 writeInputs(state);show();
}
async function demo(k,opts){
 if(!Object.hasOwn(Samples,k))throw new InputError('Sample unavailable. Choose another sample.');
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
 $('source').textContent=(s.sample?'Sample':'Your PDFs')+' · '+pagesOf(t.pages.length);
 $('badge').textContent=t.strata.map(k=>kinds[k]).join(', ');
 const answered=t.pages.filter(p=>p.want).length;
 $('contract').textContent=(answered?'ID order on '+pagesOf(answered)+' · ':'')+
   (answered<t.pages.length?s.count?'Without answers, check only the count of '+countOf(s.count,'ID')+' per page. ':'Preview only for pages without answers. ':'')+s.config.floor+'% to pass';
 $('map').replaceChildren();
 for(const [label,pages,desc] of [['Trial',t.pilot,'One per layout'],[s.replay?'Rerun':'Holdout',t.hold,s.audit?'Checked':'Check after locking'],['Related',t.repeat,'Shared template']]){
    if(label==='Related'&&!pages.length)continue;
    const row=add($('map'),'div',null,'group');
    add(row,'strong',label+' '+pages.length);
    const icons=add(row,'div');
    icons.setAttribute('role','img');
    icons.setAttribute('aria-label',pages.length?(pages.length===1?'Page ':'Pages ')+pages.map(p=>p.i).join(', '):'None');
    for(const p of pages.slice(0,4))icons.append(pageIcon(p));
    if(pages.length>4)add(icons,'span','+'+(pages.length-4)+' more');
    add(row,'span',desc);
 }
 const unread=t.pages.filter(p=>p.status!=='ok');
 $('warn').textContent= [
   unread.length?'Unable to read '+(unread.length===1?'page ':'pages ')+unread.slice(0,5).map(p=>p.i).join(', ')+(unread.length>5?' and others':'')+'. Try OCR, check the ID pattern or rotate the page upright.':'',
   t.missing.length?'Missing independent holdout pages ('+t.missing.map(k=>kinds[k]).join(', ')+'). Add pages from another template.':'',
   s.replay?'This is a rerun. The file or a similar holdout layout has already been checked.':''
 ].filter(Boolean).join(' ');
}
function renderPlans(s){
 const {n,config:c}=s, t=s.split.pilot.length;
 const plan=s.pilot?Trial.plan(s.pilot,n,c,date()):null;
 s.plan=plan;
 const box=$('plans');box.replaceChildren();
 $('basis').textContent=c.prices?'Simulated prices · CNY':'Prices unknown';
 $('volumeNote').textContent='Includes the '+s.split.pages.length+'-page sample · ' + (c.prices?'Budget '+cash(c.budget)+' · ':'')+'Limit '+seconds(c.deadline);
 const all=Trial.bill('all',null,n,n,c,date()),fixed=Trial.bill('direct','columns',n,0,c,date());
 const before=[fixed,Trial.bill('first',null,n,1,c,date()),Trial.bill('strata',null,n,t,c,date()),all];
 for(const item of plan?[plan.direct,plan.first,plan.strata,plan.all]:before){
   const win=plan?.selected===item&&s.audit?.outcome!=='reject';
   const row=add(box,'div',null,'cost'+(win?' win':''));
   const only=!plan&&['first','strata'].includes(item.strategy);
   add(row,'strong',names[item.strategy]);
   add(row,'strong',((only||item.total==null&&c.prices&&item.strategy!=='all')?'Trial ':'')+(c.prices?cash(item.total??item.trial):countOf(item.units,'attempt')));
   let note=(item.reason&&item.reason!=='unknown'?why[item.reason]+' · ':'')+
   (only?'Full estimate after the trial':item.method?key[item.method]+' · '+seconds(item.wait):item.strategy==='all'?(c.prices?countOf(item.units,'attempt')+' · ':'')+seconds(item.wait):'Trial only');
   if(plan&&item.method&&item.trial_pages&&c.prices)note+=' · Includes '+cash(item.trial)+' trial';
   if(!only&&item.strategy==='direct'&&!plan)note+=' · Unchecked';
   if(item.reason==='coverage')note+=' · Untested layouts ('+s.split.strata.slice(1).map(k=>kinds[k].toLowerCase()).join(', ')+')';
   add(row,'div',note,'hint');
 }
 const note=dayNote(c);
 $('cross').textContent=note||(!c.prices?'Add prices to estimate savings.':plan?'':'Run the trial to find the break-even point.');
 $('math').replaceChildren();
 add($('math'),'p','One attempt reads one page with one method. The trial tests all three methods and reuses the chosen output. All trial attempts count toward the total. The baseline uses column order from the start, with no trial.');
 add($('math'),'p','Running all three methods uses three attempts per page. The estimate adds the time for each attempt and rounds retries up per method. It excludes labor and equipment. Actual costs are unknown.');
 if(plan){
    const x=plan.strata;
    if(c.prices&&plan.delta!=null){
      if(!s.ranges||s.ranges.day!==plan.day)s.ranges={day:plan.day,values:Trial.ranges(s.pilot,c,plan.day)};
      const slices=s.ranges.values;
      if(slices){
        $('cross').textContent=note+'Trial vs. columns alone · '+slices.slice(0,3).map(a=>
          (a.sign===0?'break-even at ':a.sign>0?'cheaper at ':'costlier at ')+
          (a.start===a.end?pagesOf(a.start):a.start.toLocaleString('en-US')+'–'+a.end.toLocaleString('en-US')+' pages')
        ).join(', ')+(slices.length>3?'. See the report for other ranges.':'.');
        add($('math'),'p','The page ranges compare the cheapest method that passed the trial against the baseline. They ignore budget and time limits. Later pages can still fail.');
      }
    }
    if(x.method)add($('math'),'p','The trial covers '+pagesOf(x.trial_pages)+', leaving '+pagesOf(x.remaining)+'. The batch takes '+countOf(x.units,'attempt')+', including '+countOf(x.retries,'retry','retries')+'. Credits cover '+countOf(x.free,'attempt')+'.'+(c.prices?' Trial '+cash(x.trial)+' · Remaining pages '+cash(x.total-x.trial-x.fee)+' · Switching fee '+cash(x.fee):''));
 }
 if(s.audit?.outcome==='reject')$('cross').textContent='Validation failed. These estimates cannot establish savings.';
 else if(plan&&!plan.selected&&c.prices)$('cross').textContent=note+'No option meets all the requirements.';
 return plan;
}
function inspect(){
 const s=state, i=Number($('inspect').value);
 const page=s.split.pages.find(p=>p.i===i);
 const rows=(s.audit?s.rows:s.pilot.rows).filter(r=>r.i===i);
 $('proof').replaceChildren();
 add($('proof'),'p','File '+page.file+' · Page '+page.page+' · '+kinds[page.stratum]+' · '+
    (page.want?'Full ID sequence':page.count?'Count only, order unchecked':'No answer to check against'));
 $('comparison').replaceChildren();$('sequences').replaceChildren();
 function column(title,values){
    const box=add($('sequences'),'div',null,'cell');add(box,'h3',title);
    add(box,'p',values?.join(' · ')||'—');
 }
 column('Expected IDs',page.want);
 for(const r of rows){
   const cell=add($('comparison'),'div',null,'cell');
   add(cell,'h3',key[r.method]+' · '+(r.accepted==null?'Unscored':r.accepted?'Pass':'Fail'),r.accepted===false?'fail':r.accepted?'pass':'');
   const k=r.first;
   add(cell,'p',page.status!=='ok'?kinds[page.status]:k?'ID '+k+' was '+(r.result[k-1]??'missing')+'. Expected '+(page.want[k-1]??'no ID')+'.':countOf(r.result.length,'ID')+' found');
   column(key[r.method],r.result);
 }
}
function showEvidence(s){
 $('evidence').hidden=!s.pilot;
 if(!s.pilot)return;
 $('inspect').replaceChildren();
 const visible=s.audit?s.split.pages:s.split.pilot;
 for(const p of visible){
   const label=s.split.pilot.includes(p)?'Trial':s.split.hold.includes(p)?(s.replay?'Rerun':'Holdout'):'Related';
   add($('inspect'),'option',label+' · Page '+p.i).value=p.i;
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
    b.textContent='Run trial on '+pagesOf(s.split.pilot.length);
    add(el,'p','Compare PDF, row and column order.');
 }else if(s.audit){
    const a=s.audit;
    add(el,'strong',a.outcome==='pass'?key[a.chosen]+' passed the sample checks':a.outcome==='reject'?'Validation failed. No method recommended.':'No method selected',a.outcome==='pass'?'pass':'fail');
    add(el,'p',(a.held?(s.replay?'Rerun':'Holdout')+' · '+a.held.passed+' / '+a.held.total+' passed. ':'Comparison only. ')+'Only the supplied pages were checked.');
    b.hidden=false;b.textContent='View results and downloads';
 }else if(!plan.selected){
    const reasons=Array.from(new Set([plan.direct,plan.strata,...(plan.after_trial?[plan.after_trial]:[])].map(x=>why[x.reason]).filter(Boolean)));
    add(el,'strong','No selection · '+reasons.join(' · '),'fail');
    add(el,'p','Adjust the settings or add samples. Once you check all the pages, they can only be used for reruns.');
    b.textContent='Compare results for '+pagesOf(s.split.pages.length);
 }else{
    const x=plan.selected;
    const win=x.strategy!=='direct';
    const saved=plan.direct.total-x.total;
    const text=plan.after_trial?.reason&&win?'Columns after the trial · '+why[plan.after_trial.reason]:win&&saved>0&&plan.direct.reason!=='quality'?'Estimated savings of '+cash(saved):win?'Columns alone fall short':'Use columns from the start'+(plan.delta===0?' · Costs break even':'');
    add(el,'strong',text,'pass');
    const bad=s.pilot.rows.find(r=>r.first&&r.accepted===false);
    if(bad)add(el,'p',key[bad.method]+' first differs at ID '+bad.first+' on page '+bad.i+'.','fail');
    add(el,'p','Best fit so far · '+key[x.method]+'. '+(win?'Includes all trial costs.':'Costs compared before the trial.')+' '+(s.replay?'Rerun':'Holdout check')+' pending.');
    if(!win)add(el,'p','With the trial on '+pagesOf(plan.after_trial.trial_pages)+', column order would cost '+cash(plan.after_trial.total)+'.');
    b.textContent='Lock '+orderName(x.method)+(s.replay?' and rerun ':' and check ')+pagesOf(s.split.hold.length);
 }
}
function receipt(s){
 $('receipt').hidden=!s.audit;
 if(!s.audit)return;
 const a=s.audit;
 $('result').textContent=a.outcome==='pass'?'Sample passed · '+key[a.chosen]:a.outcome==='reject'?'Validation failed. No automatic switch.':'Comparison only · No method selected';
 $('result').className=a.outcome==='pass'?'pass':'fail';
 $('held').textContent=(s.replay?'This rerun adds no independent evidence. ':'')+(a.held?key[s.plan.selected.method]+' passed '+a.held.passed+' / '+a.held.total+(s.replay?' on the rerun. ':' on holdout pages. '):'No method qualified for validation. ')+
   'Scores cover only the '+pagesOf(s.split.pages.length)+' loaded, including trial and related pages.';
 const initial=s.plan.first.method;
 const counter=a.methods_checked.find(g=>g.method===initial);
 if(counter&&s.plan.first.reason==='coverage')$('held').textContent+=' Testing only the first page would pick '+orderName(initial)+', which passed '+counter.passed+' / '+counter.total+' pages.';
 $('scores').replaceChildren();
 for(const g of a.methods_checked){
    const cell=add($('scores'),'div',null,'cell');
    add(cell,'h3',key[g.method]);
    add(cell,'p',g.passed+' passed · '+(g.total-g.unknown-g.passed)+' failed · '+g.unknown+' unscored');
 }
 $('actual').textContent='This device ran '+countOf(s.rows.length,'attempt')+'. Reading the PDFs took '+s.raw.preflight_ms+' ms. Trial and checks took '+s.elapsed+' ms. Actual costs, including labor and equipment, are unknown.';
 $('delivery').hidden=!a.chosen;
 $('cmdHint').textContent='To reuse settings, download settings.json, choose new PDFs, then select “Open report or settings” and load the file. Enter new answers under “Prices and checks”. To reopen a report for your own PDFs, choose the original files in the same order first.';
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
   progress('Checking page '+p.i+' · '+(ix+1)+' / '+pages.length);
   if(ix%4===0)await pause();
   progress($('progress').textContent);
   for(const m of Trial.methods)s.ledger.once(p,m);
 }
}
async function run(){
 const s=state;
 if(s.audit&&!$('settings').open){$('result').focus();return}
 if(!$('amount').checkValidity())throw new InputError('Correct the planned page count before running the trial.');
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
      show();throw new InputError('The date or prices changed. Review the new estimate before confirming the method.');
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
 if(!s?.audit)throw new InputError('Finish checking the imported pages first.');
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
      $('cross').textContent='The estimate changed. The report still uses '+pagesOf(old.n)+'. '+$('cross').textContent;
      if(p.selected?.method!==old.selected?.method)$('cross').textContent+=' The new choice has yet to be checked.';
    }else decide(s,renderPlans(s));
    error();
 }catch(e){$('error').textContent='Enter a whole number from '+state.split.pages.length+' to 5,000 pages, including the sample. The previous estimate is unchanged.';$('error').hidden=false;}
}
async function restore(file){
 if(file.size>40*1024*1024)throw new InputError('Choose a report or settings file up to 40 MiB.');
 let doc;try{doc=JSON.parse(await file.text());}catch{throw new InputError('Invalid JSON. Choose a report or settings file downloaded from this tool.')}
 if(doc.project_id!=='A13'||doc.schema_version!==1||!doc.config||typeof doc.pattern!=='string')throw new InputError('Choose a version 1 report or settings file from this tool.');
 if(!doc.observed){
   if(!state)throw new InputError('Choose PDFs before opening a settings file.');
   return openBatch(state.files,state.sample,{config:doc.config,count:doc.count,pattern:doc.pattern,wants:state.wants,groups:state.groups,n:state.n});
 }
 const opts={config:doc.config,pattern:doc.pattern,count:doc.count,wants:doc.expected,groups:doc.groups,n:doc.projection.n};
 if(doc.input_kind==='synthetic')await demo(doc.case_id,opts);
 else{
   if(!state||JSON.stringify(doc.hashes)!==JSON.stringify(state.raw.hashes))throw new InputError('Choose the original PDFs in the same order, then reopen this report.');
   await openBatch(state.files,'',opts);
 }
 state.replay=true;
 $('settings').open=false;
 await run();
 if(state.plan.selected?.method!==doc.projection.selected?.method){
   show();throw new InputError('Prices or expiry dates changed. Check the updated estimate and confirm the new choice.');
 }
 await run();
}
async function boot(){
 $('brand').textContent='Try a few pages';
 for(const prefix of ['price','wait']){
    for(const m of Trial.methods){
       const label=add($('quotes'),'label',key[m]+(prefix==='price'?' (fen/page)':' (ms/page)'),prefix==='price'?'priced':'');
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
 if(!state)return error('Choose a sample or open a PDF first.');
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
