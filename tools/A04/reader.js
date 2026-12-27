/* XLSX container reader for local File objects. No network requests. */
(function(root){
'use strict';
const LIMIT=8*1024*1024, decoder=new TextDecoder('utf-8',{fatal:true});
function check(ok,msg){if(!ok)throw Error(msg||'文件不完整。请确认它是未加密的 .xlsx，再重新选择。');}
function parse(bytes){
  const text=decoder.decode(bytes);
  check(!/<!DOCTYPE|<!ENTITY/i.test(text),'不支持包含实体声明的 XML。');
  const doc=new DOMParser().parseFromString(text,'application/xml');
  check(!doc.querySelector('parsererror'),'工作簿中的 XML 已损坏。请重新导出文件。');
  function pack(e,depth=0){
    check(depth<65,'XML 层级过深。');
    const attrs=Object.create(null);
    for(const a of e.attributes)if(a.prefix!=='xmlns'&&a.name!=='xmlns')attrs[a.localName]=a.value;
    let content='';const children=[];
    for(const n of e.childNodes){
      if(n.nodeType===1)children.push(pack(n,depth+1));
      else if(n.nodeType===3||n.nodeType===4)content+=n.nodeValue;
    }
    return [e.localName,attrs,content,children];
  }
  return pack(doc.documentElement);
}
async function decompress(bytes,len){
  let ds;
  try{ds=new DecompressionStream('deflate-raw');}
  catch{throw Error('浏览器缺少解压功能。请换用新版浏览器，或使用命令行核对。');}
  const reader=new Blob([bytes]).stream().pipeThrough(ds).getReader();
  let offset=0;
  const out=new Uint8Array(len);
  try{
    while(true){
      const {value,done}=await reader.read();if(done)break;
      if(offset+value.length>len){await reader.cancel();throw Error();}
      out.set(value,offset);offset+=value.length;
    }
    check(offset===len);
  }catch{throw Error('无法展开工作簿。请重新导出。');}
  return out;
}
const table=Uint32Array.from({length:256},(_,n)=>{
  for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;
  return n;
});
function crc(bytes){let v=0xffffffff;for(const b of bytes)v=table[(v^b)&255]^(v>>>8);return (v^0xffffffff)>>>0;}
async function read(file,cancelled){
  check(/\.xlsx$/i.test(file.name),'请选择 .xlsx 文件。旧版 .xls、宏表和 CSV 暂不支持。');
  check(file.size>0&&file.size<=LIMIT,'请选择非空、8 MiB 以内的工作簿。');
  const bytes=new Uint8Array(await file.arrayBuffer()),data=new DataView(bytes.buffer);
  const u16=i=>data.getUint16(i,true),u32=i=>data.getUint32(i,true);
  let end=bytes.length-22;
  while(end>=0&&end>=bytes.length-65557&&u32(end)!==0x06054b50)end--;
  check(end>=0&&u32(end)===0x06054b50&&u16(end+4)===0&&u16(end+6)===0);
  const count=u16(end+10),parts=Object.create(null);
  let p=u32(end+16),total=0;
  check(count<=512,'工作簿有超过 512 个部件。请先拆分。');
  for(let i=0;i<count;i++){
    check(!cancelled(),'已取消。');
    check(p+46<=end&&u32(p)===0x02014b50&&!(u16(p+8)&1));
    const method=u16(p+10),sum=u32(p+16),size=u32(p+20),len=u32(p+24);
    const name=decoder.decode(bytes.subarray(p+46,p+46+u16(p+28))),h=u32(p+42);
    p+=46+u16(p+28)+u16(p+30)+u16(p+32);
    check(!Object.hasOwn(parts,name)&&!name.split('/').includes('..')&&h+30<end&&u32(h)===0x04034b50);
    check((total+=len)<=2*LIMIT,'工作簿展开后超过 16 MiB。请先拆分。');
    parts[name]=null;
    if(!/\.(xml|rels)$/i.test(name))continue;
    const start=h+30+u16(h+26)+u16(h+28);
    check(start+size<=end&&(method===0||method===8));
    const src=bytes.subarray(start,start+size);
    const raw=method===8?await decompress(src,len):src;
    check(raw.length===len&&crc(raw)===sum);
    parts[name]=parse(raw);
  }
  return Book.decode(parts);
}
root.readBook=read;
})(globalThis);
