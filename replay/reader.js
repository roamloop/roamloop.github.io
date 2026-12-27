'use strict';
(() => {
  const $=name=>document.getElementById(name);
  const label=(name,text)=>{$(name).textContent=text};
  const records=globalThis.OBSERVED;
  const tabs=['Excel MCP','LeRobot','Memory MCP','DevTools'];
  let zh=!/^#en(\b|\/)/.test(location.hash) && (/^#zh\b/.test(location.hash)||navigator.language.startsWith('zh'));
  let active=records.findIndex(r=>location.hash.split('/')[1]===r.id);
  if(active<0)active=0;
  const text=(en,cn)=>zh?cn:en;
  let index=0, mode='observed', revision=0;
  const custom=new Map();
  function notes(r){
    const x={
      excel:[
        text('Where did the 1 go?','最前面的 1 去了哪里？'),
        text('The delimiter is a vertical bar. Changing only the case setting turns 1234 into 234 in the saved workbook response.','分隔符是竖线。只改一次大小写匹配设置，读回的数字从 1234 变成了 234。'),
        text('The string used for matching expands ß to ss. Using the resulting position to cut the shorter original skips one digit. The local change maps the cut back to the original. This is the MCP server’s formula engine, not desktop Excel.','查找时 ß 展开成 ss，匹配位置多了一格。按这个位置截取原文会跳过第一位。对照把位置映射回原文。测试对象是 MCP 服务的公式引擎，未运行桌面 Excel。'),
        ['A1: Weiß|1234 → C1: TEXTAFTER(A1,"|",1,1) → VALUE(C1)'],
        [text('Case-insensitive |','不区分大小写的竖线')]],
      robot:[
        text('One frame, one extra answer','同一帧，多了一条空答案'),
        text('With no language annotations, this frame has no assistant target. Put the frame in a batch of one and index 1 becomes a training target.','这一帧的两个语言标注列都是空列表。单帧渲染不含监督目标，装进大小为 1 的批次后，索引 1 却变成了目标。'),
        text('The collator changes how empty lists reach the two-turn recipe. The local control preserves the empty case across batching. The effect on training loss is unknown.','拼批后，空列表进入两轮配方的形式变了。对照让同一帧拼批前后的标注语义一致。对训练损失的影响尚未测量。'),
        ['[frame 0] → 0','[frame 0, frame 2] → 0','[frame 0, frame 2] → 2','[frame 2, frame 0] → 2','[frame 2, frame 0] → 0'],
        [text('Frame 0 alone','仅第 0 帧'),text('Frame 0 first','第 0 帧在前'),text('Annotated frame last','有标注帧在后'),text('Annotated frame first','有标注帧在前'),text('Frame 0 last','第 0 帧在后')]],
      memory:[
        text('The first match moved','第一个匹配结果变了'),
        text('Save ΟΣΛΟ first, then ΒΟΛΟΣ. Both contain ΟΣ. A one-result search returns only the second city.','先存 ΟΣΛΟ，再存 ΒΟΛΟΣ。两者都有 ΟΣ。限制只取第一条时，返回的却是第二座城市。'),
        text('Lowercasing a word-final Greek sigma and an interior sigma gives different characters. The control comes from a local change to a source snapshot. Upstream issue #6042 is separate.','希腊字母 Σ 在词尾和词中转为小写时写法不同。对照来自本地源码修改。上游进度见 #6042。'),
        ['ΟΣ · limit 1','ΟΣ','ΟΣ · limit 2','ος','οσ','Σ','CiTy','absent'].map(s=>'ΟΣΛΟ, ΒΟΛΟΣ   →   '+s),
        ['ΟΣ · limit 1','ΟΣ','ΟΣ · limit 2','ος','οσ','Σ','CiTy','absent']],
      browser:[
        text('Which line printed “ready”?','到底哪一行输出了 ready？'),
        text('Two identical strings came from different lines. With stacks requested, the grouped entry only shows the first location. Reverse the input and the surviving line changes.','两行代码输出相同的字符串。要求返回堆栈后，合并结果只保留第一处位置。交换输入顺序，留下的位置也会换。'),
        text('The saved cases use synthetic frames. A separate Chrome run also showed one location in the list. Asking for each message returned both lines. The intended grouping is still open.','这里回放合成堆栈。另用真实 Chrome 复查，列表只显示第 1 行，逐条查询能读出两行。现有合并行为是否符合设计，仍需上游确认。'),
        ['1 ready, 2 ready','2 ready, 1 ready','1 ready, 2 done','1 ready, 1 ready','1 ready, 2 ready   ·   traces off'],
        [text('Line 1 then 2','先第 1 行再第 2 行'),text('Reverse order','交换顺序'),text('Different strings','不同字符串'),text('Same call site','同一调用位置'),text('No stack requested','关闭堆栈')]]
    };
    return x[r.id];
  }
  const resetSelect=(el,entries,val)=>{
    el.replaceChildren();
    for(const [key,name] of entries)el.add(new Option(name,key));
    el.value=val;
  };
  function display(kind,items){
    const s=!items?text('No result','未返回'):items.length?items.map(v=>v===''?'\"\"':v).join('\n'):text('No matches','无匹配');
    label(kind,s);
    $(kind).classList.toggle('long',s.length>14);
  }
  const refs={"excel": "https://github.com/haris-musa/excel-mcp-server/issues/408", "robot": "https://github.com/huggingface/lerobot/issues/5899", "memory": "https://github.com/modelcontextprotocol/servers/issues/6042", "browser": "https://github.com/ChromeDevTools/chrome-devtools-mcp/releases/tag/chrome-devtools-mcp-v1.17.0"};
  function draw(){
    const r=records[active],n=notes(r);
    const results=mode==='mine'?custom.get(r.id):r[mode];
    const verdict=globalThis.RoamLoop.grade(r.suite,results);
    const t=r.suite.cases[index], row=results.find(q=>q.id===t.id), v=verdict.rows[index];
    document.documentElement.lang=zh?'zh-CN':'en';
    document.title=n[0]+' · '+tabs[active]+' · RoamLoop';
    label('language',text('中文','English'));
    $('language').lang=zh?'en':'zh-CN';
    label('edition',text('Replay','回放'));
    $('tabs').setAttribute('aria-label',text('Choose a project','选择项目'));
    $('stage').setAttribute('aria-label',text('Compare observations','对比观测'));
    for(const [i,el] of [...$('tabs').children].entries()) el.setAttribute('aria-pressed',String(i===active));
    label('meta',tabs[active]+' '+r.version+'   /   '+(mode==='mine'?text('Local file','本机文件'):text('Recorded outputs','已保存的输出')));
    label('title',n[0]);label('story',n[1]);label('why',n[2]);
    label('labelrun',text('Run','输出'));label('labelcase',text('Case','用例'));
    const runNames=[['observed',text('Released version','发布版记录')],['control',text('Local change','本地修改对照')]];
    if(custom.has(r.id)) runNames.push(['mine',text('Your file','导入的文件')]);
    resetSelect($('which'),runNames,mode);
    resetSelect($('row'),n[4].map((title,i)=>[String(i),title]),String(index));
    $('row').disabled=n[4].length===1;
    label('input',n[3][index]);
    const exact=t.checks.find(c=>c.rule==='exact');
    label('expected',text('Expected','期望'));
    label('actual',text('Observed','实际'));
    const headline=items=>r.id==='excel'&&mode!=='mine'?(items?.[4]===undefined?undefined:[items[4]]):items;
    display('want',headline(exact.items)); display('got',headline(row?.items));
    const tag={
      PASS:text('Matches','一致'),FAIL:text('Differs','有差异'),
      UNKNOWN:text('Missing evidence','缺少记录')
    };
    const total=verdict.rows.length, count=verdict.rows.filter(q=>q.verdict==='PASS').length;
    $('out').dataset.status=v.verdict;
    const summary=total===1?'':text('   ·   '+count+' of '+total+' cases match','   ·   '+count+'/'+total+' 条用例符合预期');
    const missingCalls=mode==='mine'&&row&&v.verdict==='UNKNOWN'&&row.items&&!row.calls;
    const extra=missingCalls?text('   ·   Include the calls array','   ·   缺少 calls 调用记录'):
      (mode==='mine'&&v.verdict==='FAIL'&&JSON.stringify(row?.items)===JSON.stringify(exact.items)?
      text('   ·   Check the call names and effects','   ·   请核对调用名与操作类型'):'');
    label('verdict',tag[v.verdict]+extra+summary);
    label('expand',text('All fields and checks','全部字段与判定'));
    label('record',JSON.stringify({test:t,observation:row??null,checks:v.checks},null,2));
    label('import',text('Check your output','验证自己的输出'));
    label('download',text('Save tests','下载用例'));label('example',text('Save sample output','下载输出样例'));
    label('hint',text('The browser checks your JSON array locally. To repeat in a terminal, unzip the kit and save the sample output inside replay-kit. This recorded sample should exit 1.','导入与样例格式相同的 JSON 数组，只在本机判分。用命令行复查时，解压工具包，把输出样例存进 replay-kit 目录。原版样例预期退出码为 1。'));
    label('cmd','node replay.mjs check '+r.id+' '+r.id+'-sample.json');
    label('kit',text('CLI kit · ZIP','命令行工具包 · ZIP'));
    label('cases',text('All 19 cases · JSON','19 条用例与输出 · JSON'));
    label('readme',r.id!=='browser'?text('Upstream issue ↗','原始讨论 ↗'):text('Version page ↗','对应版本 ↗'));
    $('readme').href=refs[r.id];
    label('transfer',text('Another version gave a different answer? A synthetic input, a version and a single control are enough to check it. Keep private data and logs off GitHub.','新版本有不同结果？只用一条虚构输入、版本号和一个对照就能复查。请保留私人数据与日志，不要发到公开页面。'));
    label('discuss',text('Open the public case template on GitHub ↗','打开 GitHub 公开案例模板 ↗'));
  }
  function linkHere(){
    location.replace('#'+(zh?'zh':'en')+'/'+records[active].id);
  }
  window.addEventListener('hashchange',()=>{
    const match=location.hash.match(/^#(en|zh)\/(excel|robot|memory|browser)$/);
    if(!match)return;
    const pos=records.findIndex(r=>r.id===match[2]);
    if(active===pos&&zh===(match[1]==='zh'))return;
    active=pos;zh=match[1]==='zh';index=0;mode='observed';$('raw').open=false;label('feedback','');draw();
  });
  tabs.forEach((tab,i)=>{
    const el=document.createElement('button'); el.textContent=tab;el.type='button';
    el.addEventListener('click',()=>{revision++;active=i;index=0;mode='observed';$('raw').open=false;label('feedback','');draw();linkHere()});
    $('tabs').append(el);
  });
  $('language').onclick=()=>{zh=!zh;label('feedback','');draw();linkHere()};
  $('row').onchange=e=>{revision++;label('feedback','');index=Number(e.target.value);draw()};
  $('which').onchange=e=>{revision++;label('feedback','');mode=e.target.value;draw()};
  $('import').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    const r=records[active],request=++revision;e.target.value='';
    try{
      if(file.size>256*1024)throw Error('size');
      const rows=JSON.parse(await file.text());
      if(!Array.isArray(rows))throw Error('format');
      globalThis.RoamLoop.grade(r.suite,rows);
      if(records[active]!==r||request!==revision)return;
      custom.set(r.id,rows);mode='mine';index=0;label('feedback','');draw();
    }catch{
      if(records[active]!==r||request!==revision)return;
      label('feedback',text('Cannot grade this file. Use a JSON array under 256 KiB with unique case IDs from this project. The previous result is unchanged.','无法判分。请使用不超过 256 KiB 的 JSON 数组，用例编号需对应本项目且不重复。上次结果未改变。'));
    }
  };
  function save(what){
    const r=records[active], a=document.createElement('a');
    const obj=what==='tests'?r.suite:r.observed;
    const url=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)+'\n'],{type:'application/json'}));
    a.href=url;a.download=r.id+'-'+what+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),8000);
  }
  $('download').onclick=()=>save('tests');$('example').onclick=()=>save('sample');
  draw();
})();
