(function(root){
'use strict';
const equal=(a,b)=>a===b||(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<1e-8);
const show=x=>x==null?'blank':String(x);
const money=x=>typeof x==='number'?'¥'+x:show(x);
const chartProblem=m=>m==='绘图关系已断开'?'Broken drawing link':'Broken chart link';
const changed=(x,y)=>JSON.stringify(x)!==JSON.stringify(y);
function ruleFrom(address,before,after){
  const a=String(address).trim().replace(/\$([A-Z]+\$?\d+)$|(\$)(?=\d+$)/g,'$1').replace(/\$(?=\d+$)/,'');
  const m=/^(.+)!([A-Za-z]{1,3}[1-9]\d{0,6})$/.exec(a);
  if(!m)throw Error('Enter a sheet name and cell address, for example 城市标准!C6.');
  const n=x=>typeof x==='number'?x:/^-?\d+(\.\d+)?$/.test(String(x).trim())?+x:NaN;
  if(![before,after].every(x=>Number.isFinite(n(x)))||n(before)===n(after))throw Error('Enter two different numbers for the original and new values.');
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
  const show=x=>x==null?(options.english?'blank':'空白'):String(x);
  const {address,before,after}=rule,from=old.cells.get(address),to=now.cells.get(address);
  if(!from)throw Error('The original has no cell at '+address+'. Check the sheet name and address.');
  if(from.v===after&&to?.v===before)throw Error('The files appear to be reversed. Select Swap and compare again.');
  if(from.v!==before||from.f)throw Error('The original contains '+(from.f?'a formula':show(from.v))+' at '+address+'. Check the original value and file version.');
  const english=options.english===true;
  const target_ok=to?.v===after&&!to?.f, issues=[],updates=[],notes=[],unknown=[];
  function issue(kind,address,message){issues.push({kind,address,message});}
  function note(kind,address,message){notes.push({kind,address,message});}
  if(!target_ok)issue('target',address,(english?('Expected '+after+', found '+(to?.f?'a formula':show(to?.v))):('应改为 '+after+'，实际'+(to?.f?'填入了公式':'为 '+show(to?.v)))));
  const stop=!!options.disabled;
  const a=Formulas.recalc(old,{},stop), b=Formulas.recalc(now,{},stop);
  const expected=Formulas.recalc(old,{[address]:after},stop);
  for(const name of new Set([...old.sheets.keys(),...now.sheets.keys()])){
    const x=old.sheets.get(name),y=now.sheets.get(name);
    if(!x||!y)issue('sheet',name,(english?(!x?'Sheet added':'Sheet removed'):(!x?'多出工作表':'工作表已丢失')));
    else{
      if(x.state!==y.state)issue('visibility',name,(english?('Sheet visibility changed'):('工作表的隐藏状态变了')));
      for(const axis of ['row','column']){
        const label=axis==='row'?String:Formulas.column;
        for(const {ref,start,end,hidden} of visibilityChanges(x,y,axis)){
          const range=start===end?label(start):label(start)+'–'+label(end);
          const message=(english?((hidden?'Hidden ':'Unhidden ')+(axis==='row'?'row':'column')+(start===end?' ':'s ')+range):((axis==='row'?'第 '+range+' 行':range+' 列')+(hidden?'已隐藏':'已取消隐藏')));
          issues.push({kind:'visibility',address:name+'!'+ref,message,axis,start,end,hidden});
        }
      }
      if(changed(x.rules,y.rules))issue('rules',name,(english?('Conditional formatting, data validation or merged cells changed'):('条件格式、输入限制或合并区域有改动')));
    }
    const l=old.charts.filter(o=>o.sheet===name),r=now.charts.filter(o=>o.sheet===name);
    const broken=now.problems.find(p=>p[0]===name);
    if(broken||changed(l,r))issue('chart',name,(english?(broken?chartProblem(broken[1]):l.length>r.length?'Missing chart':'Chart type or data source changed'):(broken?.[1]??(l.length>r.length?'图表缺失':'图表类型或数据源更改'))));
  }
  old.problems.forEach(([name,m])=>unknown.push((english?('Original sheet '+name+' · '+chartProblem(m)):('原表 '+name+' 的'+m))));
  if(changed(old.defined,now.defined))issue('names',(english?('Workbook'):('工作簿')),(english?('A named range or its name changed'):('命名区域的范围或名称已改变')));
  if(now.manual)unknown.push((english?('This workbook uses manual calculation. Enable automatic calculation in your spreadsheet app.'):('工作簿设为手动计算，请在表格软件中启用自动计算。')));
  const hidden=[...now.sheets].filter(([,s])=>s.state!=='visible').map(([s])=>s);
  for(const key of new Set([...old.cells.keys(),...now.cells.keys()])){
    const x=old.cells.get(key),y=now.cells.get(key), u=a.get(key),v=b.get(key);
    const f=x?.f??null,g=y?.f??null;
    if(f!==g||!!x?.special!==!!y?.special){
      issue('formula',key,(english?(f&&!g?(y?.v==null?'Formula removed. The cell is blank':'A fixed value of '+show(y.v)+' replaced the formula'):!f?'Formula added':'The formula or a reference changed'):(f&&!g?'公式被替换为'+(y?.v==null?'空白':'固定值 '+show(y.v)):!f?'新增了公式':'公式内容或引用变了')));
    }else if(!g&&key!==address&&(x?.v??null)!==(y?.v??null)){
      issue('value',key,(english?(hidden.includes(y?.sheet)?'Hidden sheet changed · ':'Unapproved change · '):((hidden.includes(y?.sheet)?'隐藏表也被改了，':'允许范围外，')))+show(x?.v)+' → '+show(y?.v));
    }
    if((x?.style??'0')!==(y?.style??'0'))note('style',key,(english?('Check the change in formatting'):('显示格式有变化，请确认')));
    if(a.unknown.has(key)||b.unknown.has(key)||expected.unknown.has(key)) {unknown.push(key);continue;}
    if(g){
      if(y.v!=null&&!equal(y.v,v))issue('cache',key,(english?('Saved result '+show(y.v)+', recalculated result '+show(v)+'. Recalculate before saving'):('缓存为 '+show(y.v)+'，重算为 '+show(v)+'。请重算后再保存')));
      if(y.v==null&&v!=='')note('cache',key,(english?('No saved result. The checker recalculated the formula'):('没有保存缓存，已按公式重算')));
      if(f===g&&!equal(u,v)){
        if(equal(v,expected.get(key)))updates.push({address:key,before:u,after:v,formula:g});
        else issue('unexpected',key,(english?('Expected '+show(expected.get(key))+', recalculated '+show(v)):('公式结果偏离预期，应为 '+show(expected.get(key))+'，重算为 '+show(v))));
      }
    }
    if(f&&x.v!=null&&!equal(x.v,u))note('original',key,(english?('The saved result in the original differs from the recalculated result'):('原表缓存与重算不一致')));
  }
  const travel=/^城市标准!C([678])$/.exec(address);
  const totals=[],probes=[],city=travel?a.get('城市标准!B'+travel[1]):null;
  if(!stop&&travel&&typeof city==='string'&&[old,now].every(w=>w.sheets.has('报销')&&w.sheets.has('汇总')))checkTravel();
  else unknown.push((english?(stop?'Recalculation is off. Saved values cannot verify formulas.':'This layout differs from the travel template. The checker compared cells and structure but could not test a new claim.'):(stop?'已关闭重算。缓存不能证明公式正确。':'当前表格不符合差旅模板。只核对单元格和结构，新增记录未知。')));
  function checkTravel(){
    // Establish that the original follows the sample rules before using them
    // to judge the copy. Independent file and formula checks above still apply.
    let probeRow=null,valid=true;
    function unsupported(reason){unknown.push(reason);valid=false;}
    const cap=new Map(),payments=[];
    for(let row=6;row<=8;row++){
      const name=a.get('城市标准!B'+row),n=a.get('城市标准!C'+row);
      if(typeof name!=='string'||!name||cap.has(name)||!Number.isFinite(n)||n<0)unsupported((english?('A city or limit in the original is missing, invalid or duplicated.'):('原表城市标准缺失或重复')));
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
      if(!cap.has(name)||!Number.isFinite(n)||n<0){unsupported((english?('Missing or invalid claim data in 报销, row '+row+'.'):('报销第 '+row+' 行缺数据')));continue;}
      const oldValue=Math.min(n,cap.get(name)), newValue=Math.min(n,name===city?after:cap.get(name));
      sumOld+=oldValue;sumNew+=newValue;
      if(!equal(a.get(key),oldValue))unsupported((english?('The original value at '+key+' does not follow the city limit.'):('原表 '+key+' 不符合限额规则')));
      payments.push({key,newValue});
    }
    if(!valid)return;
    if(!equal(totals[0],sumOld)){
      unknown.push((english?('The original total at 汇总!C9 differs from the sample travel rule. Check whether it includes only approved claims.'):('原表的汇总!C9 不符合差旅模板。请核对合计是否只包含报销核准额。')));
      return;
    }
    for(const {key,newValue} of payments){
      if(!b.unknown.has(key)&&!equal(b.get(key),newValue))issue('payment',key,(english?('Expected approval of ¥'+newValue+', found '+money(b.get(key))):('应核准 '+newValue+' 元，实际为 '+show(b.get(key)))));
    }
    if(!b.unknown.has(totalKey)&&!equal(totals[1],sumNew))issue('total',totalKey,(english?('Expected a total of ¥'+sumNew+', found '+money(totals[1])):('应合计 '+sumNew+' 元，实际为 '+show(totals[1]))));
    if(!probeRow)unknown.push((english?('Leave one row free between rows 6 and 12 for a test claim.'):('第 6 至 12 行没有空位，请预留一行试算。')));
    else for(const amount of options.amounts??[480,520]){
      const fields={['报销!B'+probeRow]:city,['报销!C'+probeRow]:amount};
      const x=Formulas.recalc(old,fields),y=Formulas.recalc(now,fields);
      const key='报销!E'+probeRow, actual=y.get(key), wanted=Math.min(after,amount);
      let ok=equal(actual,wanted)&&equal(y.get(totalKey),sumNew+wanted);
      if(!equal(x.get(key),Math.min(before,amount))||!equal(x.get(totalKey),sumOld+Math.min(before,amount))){
        unknown.push((english?('The original workbook failed the test for the new claim or total.'):('原表新增记录没有正确计入核准额和汇总')));ok=null;
      }
      if(y.unknown.has(key)||y.unknown.has(totalKey)){unknown.push((english?('The checker could not recalculate the new claim or total.'):('无法重算新增行')));ok=null;}
      if(ok===false)issue('probe',equal(actual,wanted)?totalKey:key,(english?(equal(actual,wanted)?'The total does not include the new claim correctly':'Claimed ¥'+amount+'. Expected ¥'+wanted+', approved '+money(actual)):(equal(actual,wanted)?'新增记录没有正确计入汇总':'实报 '+amount+' 元，应核准 '+wanted+' 元，实际为 '+show(actual))));
      probes.push({amount,city,address:key,expected:wanted,actual,original:x.get(key),total:y.get(totalKey),ok});
    }
  }
  return {schema_version:1,project_id:'A04',rule,target_ok,observed:to?.v??null,
    outcome:issues.length?'fail':unknown.length?'unknown':'pass',issues,updates,notes,unknown:[...new Set(unknown)],totals,probes,
    charts:now.charts,original_charts:old.charts,hidden,city,computed:b.memo.size,formula_count:[...now.cells.values()].filter(v=>v.f).length};
}
function report(r){
  const lines=['Workbook comparison', {pass:'Passed the checks',fail:'Needs correction',unknown:'Inconclusive'}[r.outcome],
    'Allowed change at '+r.rule.address+' · '+r.rule.before+' → '+r.rule.after+'. Observed '+show(r.observed),
    'Recalculated '+r.computed+' of '+r.formula_count+' formulas.'+(r.totals.length?' Original total '+money(r.totals[0])+', edited total '+money(r.totals[1])+'.':'')];
  for(const p of r.probes)lines.push(p.address+' · '+p.city+' · Claimed ¥'+p.amount+', expected ¥'+p.expected+', approved '+money(p.actual)+' · '+(p.ok===true?'Passed':p.ok===false?'Failed':'Unverified'));
  if(!r.probes.length)lines.push('New claim unverified.');
  for(const [title,list] of [['Changes to fix',r.issues],['Expected formula updates',r.updates],['Notes for review',r.notes]]){
    if(list.length)lines.push('',title);
    for(const d of list)lines.push(d.address+' · '+(d.message??(d.before+' → '+d.after+' · ='+d.formula)));
  }
  if(r.unknown.length)lines.push('','Unverified',...r.unknown);
  lines.push('','Hidden sheets · '+(r.hidden.join(', ')||'None'));
  for(const [label,list] of [['Original',r.original_charts],['Edited copy',r.charts]])for(const c of list)lines.push(label+' chart on '+c.sheet+' · '+c.sources.join(', '));
  return lines.concat('','Each trial uses a separate copy in memory. Both files remain unchanged. This report covers only the checks listed and supported formulas.','').join('\n');
}
root.Check={ruleFrom,compare,report};
})(globalThis);
