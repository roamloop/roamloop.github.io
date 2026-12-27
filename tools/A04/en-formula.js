/* Bounded expression evaluator. No eval, no code generation, no cached fallback. */
(function(root){
'use strict';
function requireValue(b) { if(!b) throw new Error("Outside the supported calculation range"); }
function pos(a) {
  const m=/^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(a);
  requireValue(m);
  const x=[...m[1]].reduce((v,c)=>v*26+c.charCodeAt(0)-64,0);
  requireValue(x<=16384 && +m[2]<=1048576);
  return [x,+m[2]];
}
function column(x) {
  let s='';
  while(x>0) { x--; s=String.fromCharCode(65+x%26)+s; x=Math.floor(x/26); }
  return s;
}
function lex(source){
  requireValue(source.length<=2048);
  const re=/"(?:""|[^"])*"|(?:'(?:''|[^'])*'|[\p{L}_][\p{L}\d_.]*)!|\$?[A-Z]{1,3}\$?[1-9]\d*(?![\w.(])|[a-z_][\w.]*|\d+(?:\.\d+)?(?:E[+-]?\d+)?|>=|<=|<>|[-+*/(),=:<>]|\s+/iyu;
  const tokens=[];
  while(re.lastIndex<source.length) {
    const m=re.exec(source); requireValue(m);
    if(m[0].trim()) tokens.push(m[0]);
  }
  return tokens;
}
function same(a,b){
  if(a==null) a=typeof b==='number'?0:'';
  if(b==null) b=typeof a==='number'?0:'';
  if(typeof a==='string' && typeof b==='string')return a.toUpperCase()===b.toUpperCase();
  return a===b;
}
function decimal(x){ requireValue(Number.isFinite(x)); return x; }
function operator(op,a,b) {
  if(op==='='||op==='<>') return same(a,b)===(op==='=');
  a=decimal(a??0); b=decimal(b??0);
  switch(op){
    case '>':return a>b;
    case '<':return a<b;
    case '>=':return a>=b;
    case '<=':return a<=b;
    case '+':return decimal(a+b);
    case '-':return decimal(a-b);
    case '*':return decimal(a*b);
    case '/':return decimal(a/b);
  }
  throw Error();
}
function functions(name,argv) {
  const [a,b,c,d]=argv;
  const flat=argv.flat(2);
  const nums=flat.filter(Number.isFinite);
  const sum=vs=>decimal(vs.filter(Number.isFinite).reduce((x,y)=>x+y,0));
  function key(v) {requireValue(typeof v==='number'||(typeof v==='string'&&!/[~*?=<>]/.test(v)));return v;}
  switch(name) {
    case 'AND': requireValue(flat.every(v=>typeof v==='boolean')); return flat.every(Boolean);
    case 'OR': requireValue(flat.every(v=>typeof v==='boolean')); return flat.some(Boolean);
    case 'COUNT': return nums.length;
    case 'SUM': return sum(nums);
    case 'MIN': return nums.length?Math.min(...nums):0;
    case 'MAX': return nums.length?Math.max(...nums):0;
    case 'COUNTIF':
      requireValue(argv.length===2&&Array.isArray(a));
      return a.flat().filter(v=>same(v,key(b))).length;
    case 'SUMIFS': {
      requireValue(argv.length===3&&a.length===b.length&&a[0].length===b[0].length);
      const keys=b.flat();
      return sum(a.flat().filter((_,i)=>same(keys[i],key(c))));
    }
    case 'VLOOKUP': {
      requireValue(argv.length===4&&(d===0||d===false)&&Number.isInteger(c)&&c>0&&c<=b[0].length);
      const row=b.find(r=>same(r[0],key(a)));
      requireValue(row); return row[c-1]??0;
    }
  }
  throw Error();
}
// Parsing creates closures so IF evaluates only its selected branch.
function compile(source,local,range,names){
  const tok=lex(source); let i=0;
  function take(s){if(tok[i]===s){i++;return true;}return false;}
  function atom(){
    if(take('(')) {const v=expr();requireValue(take(')'));return v;}
    if(take('-')) {const v=atom();return ()=>-decimal(v());}
    let v=tok[i++];
    if(v.startsWith('"'))return ()=>v.slice(1,-1).replace(/""/g,'"');
    if(/^\d/.test(v))return ()=>decimal(+v);
    if(/^TRUE|^FALSE$/i.test(v)&&['TRUE','FALSE'].includes(v.toUpperCase())) return ()=>v.toUpperCase()==='TRUE';
    if(take('(')) {
      const name=v.toUpperCase(), args=[];
      do {args.push(expr());} while(take(','));
      requireValue(take(')'));
      if(name==='IF') {
        requireValue(args.length===3);
        return ()=>{const yes=args[0]();requireValue(typeof yes==='boolean');return args[yes?1:2]();};
      }
      return ()=>functions(name,args.map(f=>f()));
    }
    if(names.has(v.toUpperCase())) {
      const ref=names.get(v.toUpperCase());
      requireValue(/^('(?:''|[^'])+'|[\p{L}\d_.]+)!\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?$/u.test(ref));
      return compile(ref,local,range,new Map());
    }
    let sheet=local;
    if(v.endsWith('!')) {
      sheet=v.slice(0,-1);
      if(sheet[0]==="'")sheet=sheet.slice(1,-1).replace(/''/g,"'");
      v=tok[i++];
    }
    const a=v.toUpperCase().replaceAll('$','');
    const b=take(':')?tok[i++].toUpperCase().replaceAll('$',''):null;
    pos(a); if(b)pos(b);
    return ()=>range(sheet,a,b);
  }
  const levels=[['=','<>','>=','<=','>','<'],['+','-'],['*','/']];
  function expr(p=0){
    if(p===levels.length)return atom();
    let value=expr(p+1);
    while(levels[p].includes(tok[i])) {
      const left=value,op=tok[i++],right=expr(p+1);
      value=()=>operator(op,left(),right());
    }
    return value;
  }
  const tree=expr();
  requireValue(i===tok.length);return tree;
}
function recalc(book,overrides={},disabled=false) {
  const memo=new Map(),pending=new Set(),unknown=new Set();
  let budget=500000;
  function range(sheet,a,b){
    requireValue(book.sheets.has(sheet));
    if(!b)return read(sheet+'!'+a);
    const [x,y]=pos(a),[end,last]=pos(b);
    const size=(end-x+1)*(last-y+1);
    requireValue(end>=x&&last>=y&&size<=20000&&(budget-=size)>=0);
    const rows=[];
    for(let r=y;r<=last;r++){
      const row=[];
      for(let c=x;c<=end;c++)row.push(read(sheet+'!'+column(c)+r));
      rows.push(row);
    }
    return rows;
  }
  function read(address) {
    if(Object.hasOwn(overrides,address))return overrides[address];
    if(memo.has(address))return memo.get(address);
    const cell=book.cells.get(address);
    requireValue(!cell?.error && !unknown.has(address));
    if(!cell?.f)return cell?.v??null;
    requireValue(!pending.has(address)&&pending.size<80&&--budget>=0);
    pending.add(address);
    try {
      requireValue(!disabled&&!cell.special);
      const value=compile(cell.f,cell.sheet,range,book.names)()??0;
      requireValue(!Array.isArray(value)&&value!==undefined);
      memo.set(address,value);
      return value;
    } catch(e){unknown.add(address); throw e;}
    finally {pending.delete(address);}
  }
  function get(a){try{return read(a);}catch{unknown.add(a);return null;}}
  for(const [address,c] of book.cells)if(c.f||c.error)get(address);
  return {get,unknown,memo};
}
root.Formulas={pos,column,recalc};
})(globalThis);
