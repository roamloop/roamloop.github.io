/* Shared package model for the browser's DOMParser and the Python CLI. */
(function(root){
'use strict';
const fail=m=>{throw Error(m);};
function kids(e,k){return (e?.[3]??[]).filter(x=>!k||x[0]===k);}
function attr(e,k){return e?.[1]?.[k];}
function all(e,k){
  const list=[];
  function walk(x){if(x[0]===k)list.push(x);for(const child of x[3])walk(child);}
  if(e)walk(e);
  return list;
}
const first=(e,k)=>kids(e,k)[0];
const value=e=>e?.[2]??'';
const rich=e=>all(e,'t').map(value).join('');
const stable=e=>!e?null:[e[0],Object.entries(e[1]).sort(),e[2].trim(),kids(e).map(stable)];
// Normalize optional sheet-name quoting and zero-argument booleans only
// outside Excel text literals. Both forms appear in Calc's XLSX export.
function norm(expression) {
  return expression.replace(/"(?:""|[^"])*"|'([\p{L}_][\p{L}\d_.]*)'!|\b(FALSE|TRUE)\(\)/gu,
    (full,name,boolean)=>name?name+'!':boolean||full);
}
function ruleSet(source){
  const rules=[];
  for(const e of kids(source,'conditionalFormatting')){
    rules.push(['conditional',attr(e,'sqref'),kids(e,'cfRule')
      .sort((a,b)=>+attr(a,'priority')-attr(b,'priority')).map(rule=>[
        attr(rule,'type'),attr(rule,'operator'),attr(rule,'dxfId'),attr(rule,'stopIfTrue')||'0',
        kids(rule).map(stable)])]);
  }
  for(const e of all(source,'dataValidation')){
    const op=attr(e,'operator')||'between',type=attr(e,'type');
    rules.push(['validation',attr(e,'sqref'),type,op,attr(e,'allowBlank')==='true'||attr(e,'allowBlank')==='1',
      norm(value(first(e,'formula1'))),type!=='list'&&['between','notBetween'].includes(op)?norm(value(first(e,'formula2'))):null]);
  }
  for(const e of all(source,'mergeCell'))rules.push(['merge',attr(e,'ref')]);
  return rules;
}
// Store the boundaries of hidden runs, so equivalent split column records
// compare equally and a sheet-wide range never expands into individual cells.
function visibility(src){
  const enabled=(e,k)=>['true','1'].includes(attr(e,k));
  const hidden=(e,k)=>enabled(e,'hidden')||Number(attr(e,k))===0;
  const rows=[],cols=[];
  const defaultHidden=enabled(first(src,'sheetFormatPr'),'zeroHeight');
  let index=0;
  for(const row of kids(first(src,'sheetData'),'row')){
    index=Number(attr(row,'r')??index+1);
    if(hidden(row,'ht')!==defaultHidden)rows.push([index,index]);
  }
  for(const group of kids(src,'cols'))for(const col of kids(group,'col')){
    if(hidden(col,'width'))cols.push([Number(attr(col,'min')),Number(attr(col,'max'))]);
  }
  function boundaries(ranges,max,invert=false){
    const edges=new Set();
    let last=0;
    for(const [start,end] of ranges.sort((a,b)=>a[0]-b[0])){
      if(!Number.isInteger(start)||!Number.isInteger(end)||start<1||end<start||end>max)
        fail('隐藏行或列的范围无效。请重新导出工作簿。');
      if(end<=last)continue;
      if(last&&start<=last+1)edges.delete(last+1);
      else edges.add(start);
      edges.add(end+1);
      last=end;
    }
    if(invert)for(const n of [1,max+1]){if(!edges.delete(n))edges.add(n);}
    return edges;
  }
  return {row:boundaries(rows,1048576,defaultHidden),column:boundaries(cols,16384)};
}
function resolve(file,target){
  if(!target||/[\\?#]/.test(target))fail('文件内部的引用地址不完整。请从原件重新另存。');
  const path=file.split('/').slice(0,-1);
  if(target.startsWith('/'))path.length=0;
  for(const s of target.split('/')){
    if(!s||s==='.')continue;
    if(s==='..'){if(!path.length)fail('工作簿内部路径无效。');path.pop();}
    else path.push(s);
  }
  return path.join('/');
}
function decode(parts){
  const xml=name=>Object.hasOwn(parts,name)?parts[name]:null;
  if(!xml('[Content_Types].xml')||!xml('_rels/.rels'))fail('没有找到 Excel 工作簿。请使用未加密的 .xlsx 文件。');
  for(const name of Object.keys(parts)){
    if(/vbaProject|macrosheets|externalLinks|activeX|embeddings|^xl\/connections/i.test(name))
      fail('不读取宏、嵌入对象或外部数据连接。请换用普通 .xlsx 副本。');
    if(name.endsWith('.rels')&&kids(xml(name),'Relationship').some(e=>attr(e,'TargetMode')==='External'))
      fail('检测到外部链接。请移除链接后重新选择副本。');
  }
  if(/macroEnabled|vbaProject/i.test(JSON.stringify(xml('[Content_Types].xml'))))fail('无法核对含宏的文件。请使用无宏副本。');
  function relations(path){
    const chunks=path.split('/'),name=chunks.pop();
    return kids(xml([...chunks,'_rels',name+'.rels'].join('/')),'Relationship').map(e=>({
      id:attr(e,'Id'),type:attr(e,'Type')?.split('/').at(-1),path:resolve(path,attr(e,'Target'))
    }));
  }
  const wbPath=relations('').find(r=>r.type==='officeDocument')?.path,wb=xml(wbPath);
  if(!wb||wb[0]!=='workbook')fail('工作簿关系缺失。请换用能正常打开的 .xlsx。');
  if(Object.entries(first(wb,'workbookProtection')?.[1]??{}).some(([key,v])=>/password|hash/i.test(key)||/^lock/.test(key)&&['1','true'].includes(v)))fail('工作簿受保护。请选择未受保护的副本。');
  const rels=relations(wbPath);
  const related=type=>xml(rels.find(r=>r.type===type)?.path);
  const strings=kids(related('sharedStrings'),'si').map(rich);
  const styles=related('styles'),formats=kids(first(styles,'cellXfs'),'xf').map(x=>{
    const deps=[['fonts','fontId'],['borders','borderId'],['fills','fillId']].map(([list,key])=>stable(kids(first(styles,list))[+attr(x,key)]));
    const custom=kids(first(styles,'numFmts')).find(y=>attr(y,'numFmtId')===attr(x,'numFmtId'));
    return JSON.stringify([stable(x),deps,stable(custom)]);
  });
  const names=new Map(),cells=new Map(),sheets=new Map(),charts=[],problems=[],defined=[];
  for(const d of all(wb,'definedName')){
    const name=attr(d,'name'),scope=attr(d,'localSheetId');
    defined.push([scope??'',name,norm(value(d))]);
    if(scope==null)names.set(name.toUpperCase(),value(d));
  }
  for(const tab of kids(first(wb,'sheets'),'sheet')){
    const name=attr(tab,'name'),state=attr(tab,'state')||'visible';
    const path=rels.find(r=>r.type==='worksheet'&&r.id===attr(tab,'id'))?.path;
    const src=xml(path);
    if(!name||sheets.has(name)||!src||src[0]!=='worksheet')fail('工作表缺失或类型不支持。请在原软件中检查工作表。');
    if(first(src,'sheetProtection'))fail('工作表受保护。请选择未受保护的副本。');
    const rules=ruleSet(src);
    const anchors={row:new Map(),column:new Map()};
    sheets.set(name,{state,path,rules,visibility:visibility(src),anchors});
    const link=relations(path);
    for(const dr of kids(src,'drawing')){
      const draw=link.find(r=>r.type==='drawing'&&r.id===attr(dr,'id'));
      if(!draw||!xml(draw.path)){problems.push([name,'绘图关系已断开']); continue;}
      const chartLinks=relations(draw.path);
      for(const ref of all(xml(draw.path),'chart')){
        const rel=chartLinks.find(r=>r.type==='chart'&&r.id===attr(ref,'id'));
        const chart=xml(rel?.path);
        if(!chart){problems.push([name,'图表关系已断开']);continue;}
        charts.push({sheet:name,sources:all(chart,'f').map(value).filter(v=>!v.startsWith('"')).map(norm),type:kids(all(chart,'plotArea')[0]).find(e=>e[0].endsWith('Chart'))?.[0]||'chart'});
      }
    }
    for(const row of kids(first(src,'sheetData'),'row')){
      for(const e of kids(row,'c')){
        if(cells.size>=30000)fail('超过 30,000 个单元格。请先用较小的副本。');
        const ref=attr(e,'r')?.toUpperCase(),type=attr(e,'t')??'n',address=name+'!'+ref;
        let pos;
        try{pos=Formulas.pos(ref);}catch{fail('单元格地址不完整。请在表格软件里重新另存。');}
        if(cells.has(address))fail('有重复的单元格地址。请重新导出。');
        const formula=first(e,'f'),raw=first(e,'v'),text=value(raw);
        let v=null;
        if(type==='inlineStr')v=rich(first(e,'is'));
        else if(raw&&text!==''){
          if(type==='s'){v=strings[+text];if(v==null)fail('工作簿的共享文本不完整。');}
          else if(type==='n'){v=Number(text);if(!Number.isFinite(v))fail('工作簿中有无效数字。');}
          else if(type==='b')v=text==='1'||text==='true';
          else v=text;
        }
        const f=formula?(norm(value(formula))||'(shared)'):null;
        if(f||v!=null){
          const [col,line]=pos;
          if(!anchors.row.has(line))anchors.row.set(line,ref);
          if(!anchors.column.has(col))anchors.column.set(col,ref);
        }
        if(f&&/\[[^\]]+\][^!]*!|\b(?:WEBSERVICE|DDE|RTD|HYPERLINK)\s*\(/i.test(f))fail('发现外部公式。请选择仅使用本表数据的副本。');
        cells.set(address,{sheet:name,ref,v,f,error:type==='e'&&!f,special:formula&&!!attr(formula,'t')&&attr(formula,'t')!=='normal',
          style:formats[+(attr(e,'s')||0)]??attr(e,'s')??'0'});
      }
    }
  }
  if(!sheets.size)fail('没有可核对的工作表。');
  return {sheets,cells,charts,problems,names,defined:defined.sort(),manual:attr(first(wb,'calcPr'),'calcMode')==='manual'};
}
root.Book={decode};
})(globalThis);
