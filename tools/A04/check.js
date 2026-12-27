(function(root){
'use strict';
const equal=(a,b)=>a===b||(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8);
const show=x=>x==null?'空白':String(x);
const changed=(x,y)=>JSON.stringify(x)!==JSON.stringify(y);
function ruleFrom(address,before,after){
  const a=String(address).trim().replace(/\$([A-Z]+\$?\d+)$|(\$)(?=\d+$)/g,'$1').replace(/\$(?=\d+$)/,'');
  const m=/^(.+)!([A-Za-z]{1,3}[1-9]\d{0,6})$/.exec(a);
  if(!m)throw Error('请填写工作表名和单元格，例如 城市标准!C6。');
  const n=x=>typeof x==='number'?x:/^-?\d+(\.\d+)?$/.test(String(x).trim())?+x:NaN;
  if(![before,after].every(x=>Number.isFinite(n(x)))||n(before)===n(after))throw Error('请填入两个不同的数字，分别代表改前和改后。');
  return {address:m[1]+'!'+m[2].toUpperCase(),before:n(before),after:n(after)};
}
function* visibilityChanges(x,y,axis){
  const a=x.visibility[axis],b=y.visibility[axis];
  let was=false,hidden=false,start=1;
  for(const edge of [...new Set([...a,...b])].sort((i,j)=>i-j)){
    if(was!==hidden){
      const ref=y.anchors[axis].get(start)??x.anchors[axis].get(start)??
        (axis==='row'?'A'+start:Formulas.column(start)+'1');
      yield {ref,start,end:edge-1,hidden};
    }
    if(a.has(edge))was=!was;
    if(b.has(edge))hidden=!hidden;
    start=edge;
  }
}
function compare(old,now,rule,options={}){
  const {address,before,after}=rule,from=old.cells.get(address),to=now.cells.get(address);
  if(!from)throw Error('原表中找不到 '+address+'。请检查工作表名和地址。');
  if(from.v===after&&to?.v===before)throw Error('两份表可能放反了。请交换文件后再核对。');
  if(from.v!==before||from.f)throw Error('原表 '+address+' 的内容是 '+(from.f?'公式':show(from.v))+'。请检查原值和文件版本。');
  const target_ok=to?.v===after&&!to?.f, issues=[],updates=[],notes=[],unknown=[];
  function issue(kind,address,message){issues.push({kind,address,message});}
  function note(kind,address,message){notes.push({kind,address,message});}
  if(!target_ok)issue('target',address,'应改为 '+after+'，实际'+(to?.f?'填入了公式':'为 '+show(to?.v)));
  const stop=!!options.disabled;
  const a=Formulas.recalc(old,{},stop), b=Formulas.recalc(now,{},stop);
  const expected=Formulas.recalc(old,{[address]:after},stop);
  for(const name of new Set([...old.sheets.keys(),...now.sheets.keys()])){
    const x=old.sheets.get(name),y=now.sheets.get(name);
    if(!x||!y)issue('sheet',name,!x?'多出工作表':'工作表已丢失');
    else{
      if(x.state!==y.state)issue('visibility',name,'工作表的隐藏状态变了');
      for(const axis of ['row','column']){
        const label=axis==='row'?String:Formulas.column;
        for(const {ref,start,end,hidden} of visibilityChanges(x,y,axis)){
          const range=start===end?label(start):label(start)+'–'+label(end);
          const message=(axis==='row'?'第 '+range+' 行':range+' 列')+(hidden?'已隐藏':'已取消隐藏');
          issues.push({kind:'visibility',address:name+'!'+ref,message,axis,start,end,hidden});
        }
      }
      if(changed(x.rules,y.rules))issue('rules',name,'条件格式、输入限制或合并区域有改动');
    }
    const l=old.charts.filter(o=>o.sheet===name),r=now.charts.filter(o=>o.sheet===name);
    const broken=now.problems.find(p=>p[0]===name);
    if(broken||changed(l,r))issue('chart',name,broken?.[1]??(l.length>r.length?'图表缺失':'图表类型或数据源更改'));
  }
  old.problems.forEach(([name,m])=>unknown.push('原表 '+name+' 的'+m));
  if(changed(old.defined,now.defined))issue('names','工作簿','命名区域的范围或名称已改变');
  if(now.manual)unknown.push('工作簿设为手动计算，请在表格软件中启用自动计算。');
  const hidden=[...now.sheets].filter(([,s])=>s.state!=='visible').map(([s])=>s);
  for(const key of new Set([...old.cells.keys(),...now.cells.keys()])){
    const x=old.cells.get(key),y=now.cells.get(key), u=a.get(key),v=b.get(key);
    const f=x?.f??null,g=y?.f??null;
    if(f!==g||!!x?.special!==!!y?.special){
      issue('formula',key,f&&!g?'公式被替换为'+(y?.v==null?'空白':'固定值 '+show(y.v)):!f?'新增了公式':'公式内容或引用变了');
    }else if(!g&&key!==address&&(x?.v??null)!==(y?.v??null)){
      issue('value',key,(hidden.includes(y?.sheet)?'隐藏表也被改了，':'允许范围外，')+show(x?.v)+' → '+show(y?.v));
    }
    if((x?.style??'0')!==(y?.style??'0'))note('style',key,'显示格式有变化，请确认');
    if(a.unknown.has(key)||b.unknown.has(key)||expected.unknown.has(key)) {unknown.push(key);continue;}
    if(g){
      if(y.v!=null&&!equal(y.v,v))issue('cache',key,'缓存为 '+show(y.v)+'，重算为 '+show(v)+'。请重算后再保存');
      if(y.v==null&&v!=='')note('cache',key,'没有保存缓存，已按公式重算');
      if(f===g&&!equal(u,v)){
        if(equal(v,expected.get(key)))updates.push({address:key,before:u,after:v,formula:g});
        else issue('unexpected',key,'公式结果偏离预期，应为 '+show(expected.get(key))+'，重算为 '+show(v));
      }
    }
    if(f&&x.v!=null&&!equal(x.v,u))note('original',key,'原表缓存与重算不一致');
  }
  const travel=/^城市标准!C([678])$/.exec(address);
  const totals=[],probes=[],city=travel?a.get('城市标准!B'+travel[1]):null;
  if(!stop&&travel&&typeof city==='string'&&[old,now].every(w=>w.sheets.has('报销')&&w.sheets.has('汇总')))checkTravel();
  else unknown.push(stop?'已关闭重算。缓存不能证明公式正确。':'当前表格不符合差旅模板。只核对单元格和结构，新增记录未知。');
  function checkTravel(){
    // Establish that the original follows the sample rules before using them
    // to judge the copy. Independent file and formula checks above still apply.
    let probeRow=null,valid=true;
    function unsupported(reason){unknown.push(reason);valid=false;}
    const cap=new Map(),payments=[];
    for(let row=6;row<=8;row++){
      const name=a.get('城市标准!B'+row),n=a.get('城市标准!C'+row);
      if(typeof name!=='string'||!name||cap.has(name)||!Number.isFinite(n)||n<0)unsupported('原表城市标准缺失或重复');
      cap.set(name,n);
    }
    const totalKey='汇总!C9';
    totals.push(a.get(totalKey),b.get(totalKey));
    let sumOld=0,sumNew=0;
    for(let row=6;row<=12;row++){
      const name=a.get('报销!B'+row),n=a.get('报销!C'+row),key='报销!E'+row;
      if(name==null&&n==null&&!a.unknown.has('报销!B'+row)&&!a.unknown.has('报销!C'+row)){
        if(!probeRow&&b.get('报销!B'+row)==null&&b.get('报销!C'+row)==null)probeRow=row;
        continue;
      }
      if(!cap.has(name)||!Number.isFinite(n)||n<0){unsupported('报销第 '+row+' 行缺数据');continue;}
      const oldValue=Math.min(n,cap.get(name)), newValue=Math.min(n,name===city?after:cap.get(name));
      sumOld+=oldValue;sumNew+=newValue;
      if(!equal(a.get(key),oldValue))unsupported('原表 '+key+' 不符合限额规则');
      payments.push({key,newValue});
    }
    if(!valid)return;
    if(!equal(totals[0],sumOld)){
      unknown.push('原表的汇总!C9 不符合差旅模板。请核对合计是否只包含报销核准额。');
      return;
    }
    for(const {key,newValue} of payments){
      if(!b.unknown.has(key)&&!equal(b.get(key),newValue))issue('payment',key,'应核准 '+newValue+' 元，实际为 '+show(b.get(key)));
    }
    if(!b.unknown.has(totalKey)&&!equal(totals[1],sumNew))issue('total',totalKey,'应合计 '+sumNew+' 元，实际为 '+show(totals[1]));
    if(!probeRow)unknown.push('第 6 至 12 行没有空位，请预留一行试算。');
    else for(const amount of options.amounts??[480,520]){
      const fields={['报销!B'+probeRow]:city,['报销!C'+probeRow]:amount};
      const x=Formulas.recalc(old,fields),y=Formulas.recalc(now,fields);
      const key='报销!E'+probeRow, actual=y.get(key), wanted=Math.min(after,amount);
      let ok=equal(actual,wanted)&&equal(y.get(totalKey),sumNew+wanted);
      if(!equal(x.get(key),Math.min(before,amount))||!equal(x.get(totalKey),sumOld+Math.min(before,amount))){
        unknown.push('原表新增记录没有正确计入核准额和汇总');ok=null;
      }
      if(y.unknown.has(key)||y.unknown.has(totalKey)){unknown.push('无法重算新增行');ok=null;}
      if(ok===false)issue('probe',equal(actual,wanted)?totalKey:key,equal(actual,wanted)?'新增记录没有正确计入汇总':'实报 '+amount+' 元，应核准 '+wanted+' 元，实际为 '+show(actual));
      probes.push({amount,city,address:key,expected:wanted,actual,original:x.get(key),total:y.get(totalKey),ok});
    }
  }
  return {schema_version:1,project_id:'A04',rule,target_ok,observed:to?.v??null,
    outcome:issues.length?'fail':unknown.length?'unknown':'pass',issues,updates,notes,unknown:[...new Set(unknown)],totals,probes,
    charts:now.charts,original_charts:old.charts,hidden,city,computed:b.memo.size,formula_count:[...now.cells.values()].filter(v=>v.f).length};
}
function report(r){
  const lines=['只改这一处　工作簿核对', {pass:'通过本次检查',fail:'发现需要修复的改动',unknown:'尚不能确认'}[r.outcome],
    '只允许 '+r.rule.address+' 从 '+r.rule.before+' 改为 '+r.rule.after+'，实际为 '+show(r.observed),
    '重算公式 '+r.computed+' / '+r.formula_count+' 处。'+(r.totals.length?'原表合计 '+show(r.totals[0])+' 元，修改后 '+show(r.totals[1])+' 元。':'')];
  for(const p of r.probes)lines.push(p.address+'　'+p.city+' 实报 '+p.amount+' 元，预期 '+p.expected+' 元，核准 '+show(p.actual)+' 元。'+(p.ok===true?'符合预期':p.ok===false?'需修复':'未知'));
  if(!r.probes.length)lines.push('新增行未验证。');
  for(const [title,list] of [['需要修复',r.issues],['随规则重算',r.updates],['供复查',r.notes]]){
    if(list.length)lines.push('',title);
    for(const d of list)lines.push(d.address+'　'+(d.message??(d.before+' → '+d.after+'　='+d.formula)));
  }
  if(r.unknown.length)lines.push('','未确认',...r.unknown);
  lines.push('','隐藏工作表　'+(r.hidden.join('、')||'无'));
  for(const [label,list] of [['原表',r.original_charts],['修改表',r.charts]])for(const c of list)lines.push(label+'图表　'+c.sheet+'　'+c.sources.join('、'));
  return lines.concat('','试算使用各自独立的副本，不会写回原表。仅验证支持的公式与已列检查项。','').join('\n');
}
root.Check={ruleFrom,compare,report};
})(globalThis);
