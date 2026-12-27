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
        fail('Invalid hidden row or column range. Export a new copy.');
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
  if(!target||/[\\?#]/.test(target))fail('An internal reference is incomplete. Save a fresh copy of the original.');
  const path=file.split('/').slice(0,-1);
  if(target.startsWith('/'))path.length=0;
  for(const s of target.split('/')){
    if(!s||s==='.')continue;
    if(s==='..'){if(!path.length)fail('The workbook contains an invalid internal path.');path.pop();}
    else path.push(s);
  }
  return path.join('/');
}
function decode(parts){
  const xml=name=>Object.hasOwn(parts,name)?parts[name]:null;
  if(!xml('[Content_Types].xml')||!xml('_rels/.rels'))fail('No Excel workbook found. Choose an unencrypted .xlsx file.');
  for(const name of Object.keys(parts)){
    if(/vbaProject|macrosheets|externalLinks|activeX|embeddings|^xl\/connections/i.test(name))
      fail('Choose an .xlsx copy without macros, embedded objects or external data connections.');
    if(name.endsWith('.rels')&&kids(xml(name),'Relationship').some(e=>attr(e,'TargetMode')==='External'))
      fail('External link detected. Remove external links from the copy and try again.');
  }
  if(/macroEnabled|vbaProject/i.test(JSON.stringify(xml('[Content_Types].xml'))))fail('This file contains macros. Choose a macro-free copy.');
  function relations(path){
    const chunks=path.split('/'),name=chunks.pop();
    return kids(xml([...chunks,'_rels',name+'.rels'].join('/')),'Relationship').map(e=>({
      id:attr(e,'Id'),type:attr(e,'Type')?.split('/').at(-1),path:resolve(path,attr(e,'Target'))
    }));
  }
  const wbPath=relations('').find(r=>r.type==='officeDocument')?.path,wb=xml(wbPath);
  if(!wb||wb[0]!=='workbook')fail('A workbook link is missing. Choose an .xlsx file that opens in your spreadsheet app.');
  if(Object.entries(first(wb,'workbookProtection')?.[1]??{}).some(([key,v])=>/password|hash/i.test(key)||/^lock/.test(key)&&['1','true'].includes(v)))fail('This workbook is protected. Choose an unprotected copy.');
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
    if(!name||sheets.has(name)||!src||src[0]!=='worksheet')fail('A sheet is missing or unsupported. Check the sheets in your spreadsheet app.');
    if(first(src,'sheetProtection'))fail('A worksheet is protected. Choose an unprotected copy.');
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
        if(cells.size>=30000)fail('This workbook exceeds 30,000 cells. Choose a smaller copy.');
        const ref=attr(e,'r')?.toUpperCase(),type=attr(e,'t')??'n',address=name+'!'+ref;
        let pos;
        try{pos=Formulas.pos(ref);}catch{fail('A cell address is invalid. Save a new copy in your spreadsheet app.');}
        if(cells.has(address))fail('Duplicate cell address. Export a new copy.');
        const formula=first(e,'f'),raw=first(e,'v'),text=value(raw);
        let v=null;
        if(type==='inlineStr')v=rich(first(e,'is'));
        else if(raw&&text!==''){
          if(type==='s'){v=strings[+text];if(v==null)fail('The workbook is missing shared text.');}
          else if(type==='n'){v=Number(text);if(!Number.isFinite(v))fail('The workbook contains an invalid number.');}
          else if(type==='b')v=text==='1'||text==='true';
          else v=text;
        }
        const f=formula?(norm(value(formula))||'(shared)'):null;
        if(f||v!=null){
          const [col,line]=pos;
          if(!anchors.row.has(line))anchors.row.set(line,ref);
          if(!anchors.column.has(col))anchors.column.set(col,ref);
        }
        if(f&&/\[[^\]]+\][^!]*!|\b(?:WEBSERVICE|DDE|RTD|HYPERLINK)\s*\(/i.test(f))fail('An external formula was found. Choose a copy that uses only data in this workbook.');
        cells.set(address,{sheet:name,ref,v,f,error:type==='e'&&!f,special:formula&&!!attr(formula,'t')&&attr(formula,'t')!=='normal',
          style:formats[+(attr(e,'s')||0)]??attr(e,'s')??'0'});
      }
    }
  }
  if(!sheets.size)fail('This workbook has no worksheets to check.');
  return {sheets,cells,charts,problems,names,defined:defined.sort(),manual:attr(first(wb,'calcPr'),'calcMode')==='manual'};
}
root.Book={decode};
})(globalThis);
