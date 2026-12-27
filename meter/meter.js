/* RoamLoop • A meter from two reads. Apache-2.0. Browser and Node, no dependencies.
 * Public SDM120C readings: https://github.com/volkszaehler/mbmd/issues/144#issuecomment-669762858
 * Only the first voltage was labelled in the original report. Numeric frames, no device connection.
 */
'use strict'
const Meter = (() => {
  const sample = {
    trace: '01 04 00 00 00 02 71 CB\n01 04 04 43 65 CC CD 6A 8A\n\n01 04 00 00 00 02 71 CB\n01 04 04 43 66 19 9A 85 E4',
    known: '229.80', unit: 'V',
    source: 'https://github.com/volkszaehler/mbmd/issues/144#issuecomment-669762858'
  }
  const charger = {
    trace: '00 4c 00 00 00 06 01 03 40 16 00 06\n00 4c 00 00 00 0f 01 03 0c 00 00 08 eb 00 00 09 1b 00 00 09 2e',
    known: '228', unit: 'V',
    source: 'https://github.com/evcc-io/evcc/discussions/8445#discussioncomment-12151799'
  }
  // Byte order names follow hardware-anything 0.4.0. Here "le" swaps words.
  const types = [
    ['float32_be','ABCD','getFloat32'],['float32_le','CDAB','getFloat32'],
    ['float32_badc','BADC','getFloat32'],['float32_dcba','DCBA','getFloat32'],
    ['uint32_be','ABCD','getUint32'],['uint32_le','CDAB','getUint32'],
    ['int32_be','ABCD','getInt32'],['int32_le','CDAB','getInt32'],
    ['int16','AB','getInt16'],['uint16','AB','getUint16']
  ]
  const scales = [1,0.1,0.01,0.001,10,100,1000]
  function check(ok, code, line = 0) {
    if (!ok) throw Object.assign(new Error(code + (line ? ' @'+line : '')), {code,line})
  }
  function bytes(text,line) {
    check(text.length<=2600,'line_size',line)
    text=text.trim().replace(/^(?:.*?\bmodbus:\s*)?(?:tx|rx|send|recv|request|response)\s*[:> ]\s*/i,'')
    const parts=text.split(/[\s,]+/)
    check(parts.every(s=>/^(?:0x)?(?:[0-9a-f]{2})+$/i.test(s)),'hex',line)
    const data=parts.map(x=>x.replace(/^0x/i,'')).join('')
    check(data.length>=14 && data.length<=520,'length',line)
    return Uint8Array.from(data.match(/../g),v=>Number.parseInt(v,16))
  }
  function crcOK(b) {
    let c=65535
    for(const v of b) {
      c ^= v
      for(let i=0;i<8;i++) c = (c>>>1)^((c&1)?40961:0)
    }
    return c===0
  }
  const word=(a,i)=>256*a[i]+a[i+1]
  function pair(q,p,ql,pl) {
    let transport
    if(q.length===8) {
      transport='RTU'
      check(crcOK(q),'crc',ql)
      check(crcOK(p),'crc',pl)
      q=q.slice(0,-2); p=p.slice(0,-2)
    } else {
      transport='TCP'
      check(q.length===12 && word(q,2)===0 && word(q,4)===6,'request',ql)
      check(p.length>=9 && word(p,2)===0 && word(p,4)===p.length-6,'mbap',pl)
      check(word(q,0)===word(p,0),'transaction',pl)
      q=q.slice(6); p=p.slice(6)
    }
    check(q[1]===3||q[1]===4,'read_only',ql)
    check((q[0]>=1&&q[0]<=247)||(transport==='TCP'&&(q[0]===255||!q[0])),'station',ql)
    const address=word(q,2), count=word(q,4)
    check(count>0 && count<=125 && address+count<=65536,'span',ql)
    check(p[0]===q[0] && p[1]===q[1],'reply',pl)
    check(p[2]===count*2 && p.length===count*2+3,'count',pl)
    return {transport,unit_id:q[0],function_code:q[1],address,count,data:p.slice(3)}
  }
  function capture(text) {
    check(typeof text==='string' && text.length<=65536,'trace_size')
    const rows = text.split(/\r?\n/).map((x,i)=>[x.trim(),i+1]).filter(([x])=>x)
    check(rows.length>0 && rows.length%2===0 && rows.length<=32,'pairs')
    const out=[]
    for(let i=0;i<rows.length;i+=2) {
      const p=pair(bytes(...rows[i]),bytes(...rows[i+1]),rows[i][1],rows[i+1][1])
      for(const k of ['transport','unit_id','function_code','address','count'])
        check(!out.length||p[k]===out[0][k],'different',rows[i][1])
      out.push(p)
    }
    return out
  }
  function decode(buf,start,order,fn) {
    const tmp=new Uint8Array(order.length)
    for(let i=0;i<order.length;i++) tmp[i]=buf[start+order.charCodeAt(i)-65]
    return new DataView(tmp.buffer)[fn](0,false)
  }
  function observe(v) {
    if(v==='?') return null
    check(/^[+-]?\d{1,11}(\.\d{1,6})?$/.test(v),'number')
    const digits=(v.split('.')[1]||'').length
    return {x:Number(v),digits,step:10**(-digits)}
  }
  const validUnit=unit=>typeof unit==='string' && /^[A-Za-z0-9°%Ωµμ][A-Za-z0-9_°%Ωµμ.\/-]{0,15}$/.test(unit)
  function fit({trace,known,unit,address,kind}) {
    const rows=capture(trace), head=rows[0]
    check(typeof known==='string' && known.length<=460,'number')
    const keys=known.trim().split(/[,\s]+/).map(observe)
    check(keys.length<=rows.length && keys.some(k=>k!==null),'keys')
    check(validUnit(unit),'unit')
    const field=String(address??'').trim()
    const pin=field===''?null:Number(field)
    check(pin===null||(/^(0x[a-f0-9]{1,4}|[0-9]{1,5})$/i.test(field)&&pin>=head.address&&pin<head.address+head.count),'start')
    kind=kind??''
    check(['','uint16','int16','int32','uint32','float32'].includes(kind),'kind')
    const found=[]
    let tested=0
    for(let offset=0;offset<head.count;offset++) for(const [dtype,order,fn] of types) {
      if(pin!==null&&head.address+offset!==pin)continue
      if(kind&&dtype.split('_')[0]!==kind)continue
      if(offset+order.length/2>head.count) continue
      const raw=rows.map(r=>decode(r.data,2*offset,order,fn))
      for(const scale of scales) {
        tested++
        const values=raw.map(y=>y*scale)
        // A hidden reading may not break a training tie. Reject it only at export.
        // Accept both endpoints of a half-unit interval. Never break ties by popularity.
        if(!keys.every((t,i)=>!t || (Number.isFinite(values[i]) &&
          Math.abs(t.x-values[i])<=t.step/2+Number.EPSILON*Math.max(1,Math.abs(t.x))))) continue
        const address=head.address+offset
        found.push({address,dtype,order,scale,values:values.map(x=>Number.isFinite(x)?x:null)})
      }
    }
    check(tested>0,'room')
    const r={status:found.length===1?'unique':found.length?'ambiguous':'no_match',
      transport:head.transport,station:head.unit_id,fc:head.function_code,base:head.address,
      constraints:{address:pin,kind:kind||null},words:head.count,unit,examples:rows.length,labelled:keys.filter(Boolean).length,
      tested,matches:found.length,candidates:found.slice(0,10)}
    if(found.length===1) {
      if(found[0].values.includes(null)){r.status='unreadable';return r}
      const {address,dtype,scale}=found[0]
      r.readWords=found[0].order.length/2
      r.requiresSubread=r.readWords!==head.count
      r.tcpTemplate={name:'hw_modbus_read',arguments:{host:'meter.invalid',port:502,
        unit_id:head.unit_id,function_code:head.function_code,address,dtype,scale,unit}}
      r.cliTemplate='hw modbus meter.invalid --unit-id '+head.unit_id+' --fc '+head.function_code+
        ' --address '+address+' --dtype '+dtype+' --scale '+scale+' --unit '+unit
    }
    return r
  }
  // Apply just the chosen field. No labels, candidate search, endpoint resolution or I/O.
  function reuse(plan,trace) {
    const a=plan?.arguments
    check(plan?.name==='hw_modbus_read' && a && a.host==='meter.invalid' && a.port===502,'plan')
    const fmt=types.find(([type])=>type===a.dtype)
    check(fmt && scales.includes(a.scale) && validUnit(a.unit) && Number.isInteger(a.address),'plan')
    const reads=capture(trace)
    const head=reads[0], offset=a.address-head.address
    check(head.unit_id===a.unit_id && head.function_code===a.function_code,'wrong_source')
    check(offset>=0 && offset+fmt[1].length/2<=head.count,'wrong_span')
    const values=reads.map(r=>decode(r.data,2*offset,fmt[1],fmt[2])*a.scale)
    check(values.every(Number.isFinite),'unreadable')
    return {status:'applied',station:head.unit_id,fc:head.function_code,address:a.address,
      dtype:a.dtype,scale:a.scale,unit:a.unit,values}
  }
  return {sample,charger,fit,reuse,capture}
})()
if(typeof module==='object' && module.exports) {
  module.exports=Meter
  if(require.main===module) {
    const args=process.argv.slice(2), fs=require('node:fs')
    function input() {
      const buf=Buffer.alloc(65537)
      let n=0,size=0
      while(size<buf.length && (n=fs.readSync(0,buf,size,buf.length-size,null))>0)size+=n
      if(size>65536)throw Object.assign(Error(),{code:'trace_size'})
      return buf.toString('utf8',0,size)
    }
    const emit=out=>console.log(JSON.stringify(out,null,2))
    try {
      if(args[0]==='--help'||args.length===0) {
        const f='node '+require('node:path').basename(process.argv[1])
        console.log([
          f+' --demo',f+' --charger [0x4016 uint32]',f+' "229.80" V [address [kind]] < reads.txt',
          f+' --plan "229.80" V < first.txt > plan.json',f+' --use plan.json < later.txt',
          'Pair TX and RX lines in hex (RTU with CRC or TCP with MBAP). Limit 16 pairs from one block.',
          'Readings are comma-separated. Use ? for withheld labels. Offset is a zero-based word (decimal, hex, or "" for unknown).',
          'Kinds: uint16, int16, uint32, int32, float32. Show up to ten layouts. Only a single match produces a TCP template.',
          '--plan emits only the MCP params for a unique fit. Check exit status before keeping stdout. Keep the placeholder as saved.',
          '--use applies saved params offline. It needs no labels. Verify device and map version independently.',
          'No network calls. Replace meter.invalid only in an authorized live client. Exit 0 unique or applied, 2 invalid, 3 multiple, 4 no fit or unreadable.'
        ].join('\n'))
      } else if(args[0]==='--use') {
        if(args.length!==2)throw Error()
        const info=fs.statSync(args[1])
        if(!info.isFile()||info.size>8192)throw Object.assign(Error(),{code:'plan_file'})
        const plan=JSON.parse(fs.readFileSync(args[1],'utf8'))
        emit(Meter.reuse(plan,input()))
      } else {
        const plan=args[0]==='--plan'
        if(plan)args.shift()
        const demo=args[0]==='--demo'||args[0]==='--charger'
        const sample=args[0]==='--charger'?Meter.charger:Meter.sample
        const [address,kind]=args.slice(demo?1:2)
        if(args.length>(demo?3:4)||(!demo&&args.length<2))throw Error()
        const out=Meter.fit({...(demo?sample:{trace:input(),known:args[0],unit:args[1]}),address,kind})
        if(demo)out.source=sample.source
        if(!plan)emit(out)
        else if(out.status==='unique')emit(out.tcpTemplate)
        else console.error(JSON.stringify({status:out.status,matches:out.matches}))
        process.exitCode=out.status==='unique'?0:out.status==='ambiguous'?3:4
      }
    } catch(e) {
      console.error(JSON.stringify({error:e.code||'invalid',line:e.line||0}))
      process.exitCode=e.code==='unreadable'?4:2
    }
  }
}

if(typeof document==='object' && document.getElementById('headline')) {
  const $=id=>document.getElementById(id)
  const txt=(id,s)=>{$(id).textContent=s}
  const pad=n=>String(n).padStart(2,'0')
  const source=Meter.sample
  let en=!/^#zh\b/.test(location.hash), show=false, own=false, data=source, result=Meter.fit(data), tab='cli', error=null, timer=0, dirty=false
  const t=(a,b)=>en?a:b
  function setFields(item) {
    for(const [k,f] of [['trace','raw'],['unit','unit'],['known','known'],['address','pin'],['kind','kind']]) $(f).value=item[k]??''
  }
  function errorText(e) {
    const a={
      hex:['Use hex bytes only, one frame per line.','每行用十六进制字节表示一帧。'],
      pairs:['Enter a request and reply for each read (1–16 pairs).','每条记录需要请求、响应各一行，共 1 到 16 组。'],
      line_size:['Frame too long.','帧过长。'],trace_size:['Paste a smaller log.','请粘贴较短的一段记录。'],
      length:['Paste a full frame including its header and any CRC.','请粘贴完整帧，含帧头，RTU 还需含 CRC。'],
      request:['Start with an RTU or TCP read request.','请先贴 RTU 或 TCP 的读请求。'],
      crc:['RTU checksum mismatch. Recopy the original.','RTU 校验不符，请核对原帧。'],
      mbap:['TCP length or header mismatch.','TCP 帧头或长度不符。'],
      transaction:['The TCP transaction IDs differ.','两行的 TCP 事务编号不同。'],
      read_only:['Only FC03 and FC04 reads are supported.','仅支持 FC03、FC04 读请求。'],
      station:['Check the unit ID.','请核对站号。'],span:['Check the register range.','请核对寄存器范围。'],
      reply:['Check the unit ID and function code in this reply.','请核对响应的站号和功能码。'],
      count:['Reply length differs from the requested count.','响应长度与请求数量不符。'],
      different:['Read the same station, function, address and word count each time.','每组的站号、功能码、地址与字数必须一致。'],
      number:['Enter a decimal with up to six decimal places, or ?.','请填写十进制读数，最多 6 位小数，或用 ?。'],
      keys:['Supply at least one known value. No more than one per pair.','至少提供一次已知读数，每组最多一个值。'],
      start:['Use a zero-based offset inside this block, decimal or 0x hex.','请提供块内的实际偏移，用十进制或 0x 十六进制表示。'],
      kind:['Select a data type from the list.','请在列表中选择类型。'],
      room:['This type needs two words. Check the offset.','该类型需要两个寄存器，请核对偏移。'],
      unit:['Use a short unit such as V, kWh, °C or %.','请填写简短单位，如 V、kWh、°C 或 %。']
    }
    return (e.line?t('Line '+e.line+'. ','第 '+e.line+' 行。'):'')+t(...(a[e.code]||a.pairs))
  }
  function output(){
    if(!result||result.status!=='unique'||dirty)return
    for(const k of ['cli','mcp','values']) $(k).setAttribute('aria-pressed',String(k===tab))
    const r=result
    txt('code',tab==='mcp'?JSON.stringify(r.tcpTemplate,null,2).replace(/,\n    ("(?:port|function_code|dtype|unit)":)/g,', $1'):tab==='values'?r.candidates[0].values.map((v,i)=>pad(i+1)+'    '+v+' '+r.unit).join('\n'):r.cliTemplate)
    txt('hint',tab==='values'?t('Decoded values before display rounding. The unit is supplied by you.','显示舍入前的解码值，单位由输入提供。'):
       t('TCP template · Replace meter.invalid with your authorized TCP endpoint. ','TCP 模板 · 把 meter.invalid 换成获准使用的 TCP 地址。')+
       (r.transport==='RTU'?t('A serial meter needs a gateway with the same register map.','串口仪表需要相同映射的网关。'):'')+
       (r.requiresSubread?t('The command reads a smaller block. Confirm the device accepts it. ','命令只读选中子块，须确认设备允许分段读。'):'')+
       (tab==='mcp'?t(' Use as tools/call params.',' 这是 tools/call 的 params。'):t(' Install with pip install hardware-anything==0.4.0.',' 安装命令为 pip install hardware-anything==0.4.0。')))
    clearTimeout(timer)
    txt('copy',t('Copy','复制'))
  }
  function render(){
    document.documentElement.lang=t('en','zh')
    document.title=t('Show one reading. Decode the next.','输入已知电压，读懂下一帧。')+' · RoamLoop'
    txt('lang',t('中文','English'))
    const abb=own&&$('raw').value.trim()===Meter.charger.trace&&$('unit').value.trim()==='V'&&$('known').value.trim()==='228'
    $('abb').hidden=!abb;$('other').hidden=own
    txt('auto',t('Any','全部类型'))
    txt('apply',$('pin').value==='0x4016'&&$('kind').value==='uint32'?t('Remove both clues','撤去两条线索'):t('Use register + type','加入地址和类型'))
    txt('story',abb?t('The charger reports 228 V on phase one. Six layouts fit. What changes when you use the driver’s starting register and type?','充电桩日志里第一相是 228 V，六种读法都说得通。加上驱动中的地址和类型，会怎样？'):own?t('Paste two frames and the number on the display. Get a read your agent can reuse.','粘贴一对通信帧和屏幕上的数字，生成助手能反复使用的读取参数。'):
       t('A public meter log labels the first reading 229.80 V. Can the same rule read the second, nine minutes later?','一份公开日志标出了 229.80 V。九分钟后，同一台电表又回了一串字节。它是多少伏？'))
    txt('go',own?t('Edit frames','编辑记录'):show?t('Show first','看第一条'):t('Read next frame','读下一帧'))
    txt('own',own?t('Public sample','回到样本'):t('Try my data','试我的数据'))
    txt('run',t('Find the read','匹配读法'));txt('example',t('Load sample','填入样本'))
    $('editor').hidden=!own; $('source').hidden=own
    $('inspect').hidden=own;txt('inspect',t('Inspect frames','查看原始帧'))
    $('error').hidden=!error;txt('error',error?errorText(error):'')
    $('r1').hidden=$('r2').hidden=dirty||!result
    $('result').hidden=dirty||!result
    $('r2').hidden=dirty||!result||result.examples<2
    txt('model',abb?t('Charger · L1','充电桩 · L1'):own?t('My log','我的记录'):'SDM120C')
    if(dirty||!result){
      txt('code','');txt('hex1','');txt('hex2','');$('rivals').replaceChildren()
      txt('addr','FC03 / FC04');txt('digit','—');txt('suffix','');txt('step',t('INPUT','输入'));txt('type','HEX')
      txt('paneltext',error?t('Check the input below.','请检查下方输入。'):t('No data is sent. Paste your reads below.','在下方粘贴记录，不会联网传输。'))
      return
    }
    const r=result, good=r.status==='unique', rows=Meter.capture(data.trace), index=show?r.examples-1:0
    const d=data.known.trim().split(/[,\s]+/).find(s=>s!=='?').split('.')[1]?.length||0
    const c=r.candidates[0],v=good?c.values[index]:null
    const digits=good&&own&&c.scale<1?Math.max(d,Math.round(-Math.log10(c.scale))):d
    const n=good?(Math.abs(v)>9999999||v&&Math.abs(v)<.5*10**(-digits)?v.toExponential(4):v.toFixed(digits)):'—'
    txt('digit',n);$('digit').classList.toggle('minor',n.length>=9)
    txt('suffix',good?r.unit:'');txt('addr',r.transport+' · FC'+pad(r.fc));txt('step',pad(index+1)+' / '+pad(r.examples))
    txt('type',good?(own||show?t('DECODED','解码值'):t('LABEL','已知值')):t('UNRESOLVED','待确定'))
    for(const [i,j] of [[1,0],[2,rows.length-1]]) {
      const bytes=rows[j].data
      const start=good?2*(c.address-r.base):0, count=good?c.order.length:Math.min(4,bytes.length)
      txt('hex'+i,[...bytes.slice(start,start+count)].map(x=>x.toString(16).padStart(2,'0')).join(' ').toUpperCase())
      txt('clock'+i,own?t('Read ','读数 ')+pad(j+1):i===1?'08:27:10':'08:36:13')
      $('r'+i).classList.toggle('active',show&&rows.length>1?i===2:i===1)
    }
    txt('paneltext',!good?t('No template issued.','尚未生成模板。'):own?(t('Decoded · unit ID ','解码值 · 站号 ')+r.station+t(' · offset ',' · 偏移 ')+c.address):
      (show?t('Computed from the second reply. No live connection.','由第二条响应计算，未连接设备。'):t('Public recording · voltage on input registers 0–1.','公开记录 · 输入寄存器 0–1 的电压。')))
    txt('caption',t('Matches ','匹配 ')+r.matches+' / '+r.tested)
    $('kit').hidden=!good;$('rivalbox').hidden=good
    if(good)$('rivals').replaceChildren()
    if(good) {
      txt('status',t('Offset ','偏移 ')+c.address+' · '+c.order+' × '+c.scale)
      txt('explain',(own?n+' '+r.unit+' · ':'')+t((r.constraints.kind||r.constraints.address!==null?'With your constraints, one':'One')+' format fits. Hardware-Anything calls it '+c.dtype+'. Check against a second display reading.','按当前条件只剩一种读法。Hardware-Anything 类型为 '+c.dtype+'。请用另一组独立读数确认。'))
      output()
    } else {
      txt('code','')
      const many=r.status==='ambiguous', invalid=r.status==='unreadable'
      txt('status',t(many?'Several layouts fit.':invalid?'No finite reading.':'No layout fits.',many?'多种读法都匹配':invalid?'后续数据无法解码':'没有匹配读法'))
      txt('explain',many?t('Check the offset or data type in your manual, or label another read of the same block at a different value.','在上方补充已知偏移或类型，或再加一组相同地址、不同值的读数。'):t('Check the display, data type and scaling in the device manual.','请核对显示值、类型和倍率。'))
      txt('why',many?t('Candidates, up to ten shown. No command until the result is unique.','最多列出十项候选，暂不生成命令。'):t('No command was generated.','未生成读取命令。'))
      $('rivals').replaceChildren(...r.candidates.map(x=>{
        const li=document.createElement('li');li.textContent='@'+x.address+'  '+x.dtype+' × '+x.scale+(Number.isFinite(x.values[index])?' → '+Number(x.values[index].toPrecision(8)):'');return li
      }))
    }
  }
  function enter(item,clear=false){
    setFields(item);own=true;error=null;data=item;show=true;dirty=clear;result=clear?null:Meter.fit(item)
    render();$('raw').focus()
  }
  $('lang').onclick=()=>{en=!en;render()}
  $('own').onclick=()=>{
    if(!own){enter({trace:'',unit:'V',known:''},true);$('editor').scrollIntoView();return}
    own=false;dirty=false;error=null;data=source;result=Meter.fit(source);show=false;tab='cli'
    setFields({trace:'',unit:'',known:''});render();$('headline').scrollIntoView({block:'nearest'})
  }
  $('go').onclick=()=>{
    if(own){$('raw').focus();$('editor').scrollIntoView();return}
    show=!show;render()
  }
  $('inspect').onclick=$('example').onclick=()=>enter(source)
  $('charger').onclick=()=>{enter(Meter.charger);$('editor').scrollIntoView()}
  $('apply').onclick=()=>{
    const undo=$('pin').value==='0x4016'&&$('kind').value==='uint32'
    $('pin').value=undo?'':'0x4016'; $('kind').value=undo?'':'uint32'
    $('run').onclick()
  }
  for(const key of ['raw','known','unit','pin','kind']) $(key).oninput=()=>{
    error=null;dirty=true;render();txt('code','')
  }
  $('run').onclick=()=>{
    data={trace:$('raw').value,known:$('known').value,unit:$('unit').value.trim(),address:$('pin').value,kind:$('kind').value}
    result=null;dirty=false;error=null
    try{result=Meter.fit(data)}catch(e){error=e}
    render()
    if(!error){$('result').focus();$('result').scrollIntoView({block:'nearest'})}
  }
  for(const key of ['cli','mcp','values'])$(key).onclick=()=>{tab=key;output()}
  $('copy').onclick=async()=>{
    const s=$('code').textContent
    try{await navigator.clipboard.writeText(s);txt('copy',t('Copied','已复制'))}
    catch{
      const r=document.createRange();r.selectNodeContents($('code'));const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r)
      txt('copy',t('Selected','已选中'))
    }
    clearTimeout(timer);timer=setTimeout(()=>txt('copy',t('Copy','复制')),2400)
  }
  window.addEventListener('pagehide',()=>{
    if(own){setFields({trace:'',unit:'',known:''});own=false;data=source;result=Meter.fit(source);dirty=show=false;error=null;tab='cli';render()}
  })
  render()
  if(/^#(?:zh|en)\/charger$/.test(location.hash))enter(Meter.charger)
}
