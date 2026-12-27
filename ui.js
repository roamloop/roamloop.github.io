(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const en = document.documentElement.lang === 'en';
  const say = (zh, english) => en ? english : zh;
  // Some browsers treat every file as a separate origin and ignore download.
  if (location.protocol === 'file:') {
    for (const a of document.querySelectorAll('a[data-local]')) {
      const raw = atob(a.dataset.local);
      const bytes = Uint8Array.from(raw, c=>c.charCodeAt(0));
      a.download = a.getAttribute('href').split('/').pop();
      a.href = URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
    }
  }
  const filters = [...document.querySelectorAll('[data-line]')];
  function filter() {
    const kind = ['work','tools','body','people'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'all';
    for (const b of filters) b.setAttribute('aria-pressed', b.dataset.line === kind);
    for (const item of document.querySelectorAll('.entry')) {
      item.hidden = kind !== 'all' && item.dataset.kind !== kind;
      item.querySelector('.detail').href = item.dataset.path + (kind === 'all' ? '' : '#'+kind);
    }
    $('locale').href = $('locale').dataset.path + (kind === 'all' ? '' : '#'+kind);
    if (kind !== 'all' && !filters.length) {
      for (const a of document.querySelectorAll('.back')) a.href = a.dataset.path + '#'+kind;
    }
  }
  for (const item of filters) item.onclick = () => {
    location.hash = item.dataset.line;
    filter();
  };
  window.addEventListener('hashchange', filter);
  filter();
  if ($('experiments') && filters.some(b=>'#'+b.dataset.line === location.hash)) {
    $('experiments').scrollIntoView();
  }
  if (!$('settings')) return;
  const {slug, record, version, project} = JSON.parse($('settings').textContent);
  const choices = [...document.querySelectorAll('button[data-choice]')];
  const formatter = new Intl.NumberFormat('en-US', {maximumFractionDigits: 2});
  const amount = n => formatter.format(n / 100);
  let snapshot;
  function show(value) {
    let result, message;
    if (record.values) {
      value=String(value);
      result=record.values[value];
      const isMoney=document.querySelector('.sheetlet').dataset.units==='fen';
      const selected=choices.find(b=>b.dataset.choice===value);
      $('mark').textContent=selected.textContent;
      result.forEach((v,i)=>{
        $('n'+i).textContent=isMoney?(v<0?'−':'')+'¥'+(Math.abs(v)/100).toFixed(2):v;
      });
      message=$('reply-'+value).content.textContent;
      if (slug==='gaps') for (const a of document.querySelectorAll('.prompt .tool')){
        const url=new URL(a.href);url.hash=value;a.href=url.href;
      }
    } else if (slug==='delivery') {
      const line=record[value], full=value==='schema';
      const n=line.length, files=[...line].filter(x=>x==='Y').length, picked=n-[...line].filter(x=>x==='N').length;
      result=[picked,files];
      $('round').textContent=full?say('完整参数表','Full schema'):say('参数简写','Compact');
      $('picked').textContent=picked+' / '+n;
      $('files').textContent=files+' / '+n;
      $('marks').replaceChildren(...[...line].map(c=>{
        const el=document.createElement('i'); el.className=c; return el;
      }));
      message=full ? say('选对工具少了 1 次，交对文件却多了 20 次。去重时，模型这次只填了 colors。','One fewer correct pick, but 20 more correct files. This time the model passed just colors to the deduplication tool.') :
        say('21 次选对了工具，却填错了参数。比如只要处理 colors，模型把 colors|books 整串抄了进去。','In 21 runs the tool was right but the arguments failed. Asked to deduplicate colors, the model supplied colors|books.');
      for (const link of document.querySelectorAll('.prompt .deep, #locale')) {
        const dest = new URL(link.href);
        dest.searchParams.set('round',value);
        link.href=dest.href;
      }
      const jump=document.querySelector('.prompt .tool');
      if(jump) {
        const dest=new URL(jump.href);
        dest.searchParams.set('source',value);
        jump.href=dest.href;
      }
    } else if (slug==='quotes') {
      const vendors=record.vendors.map(row=>[...row]);
      if (value==='shipping') vendors[0][2]=record.newShipping;
      if (value==='added') vendors.push(record.added);
      const ranked=vendors.map(([id,price,fee,days])=>[id,price*40+fee,days]);
      const best=ranked.filter(row=>row[2]<=5).sort((a,b)=>a[1]-b[1])[0];
      result=best.slice(0,2);
      $('bids').replaceChildren(...ranked.map(([id,total,days])=>{
        const tr=document.createElement('tr');
        if(id===best[0]) tr.className='winner';
        for(const text of [id,total,days>5?say('超时','Late'):days+say(' 天',' d')]) {
          const td=document.createElement('td');td.textContent=text;tr.append(td);
        }
        return tr;
      }));
      $('stamp').textContent=say('最低价 ','Best ')+best[0]+' · '+best[1]+say(' 分','¢');
      message=value==='base' ? say('原表上，两条查询都答对了。试试改运费或加一家店。','Both queries pass. Try changing shipping or adding a vendor.') :
        say('最低价变为 '+best[0]+' 的 '+best[1]+' 分，两条查询仍报 V2 的 500 分。',best[0]+' wins at '+best[1]+'¢. Both queries still say V2 at 500¢.');
    } else if (slug==='expense') {
      value=Number(value);
      $('estimate').value=value;
      $('rate').value=value;
      const labor=record.minutes*value/60;
      result=+((record.base+labor)/record.passed).toFixed(2);
      $('labor').textContent='¥'+labor.toFixed(2);
      $('score').textContent='¥'+result.toFixed(2);
      message=say('总成本 '+(record.base+labor).toFixed(2)+' 元。每份合格报告分摊 '+result.toFixed(2)+' 元。','Total ¥'+(record.base+labor).toFixed(2)+'. Each accepted report costs ¥'+result.toFixed(2)+'.');
    } else if (slug === 'receipts') {
      const raw = String(value).trim().normalize('NFKC');
      if (!/^[0-9]{1,6}(?:\.[0-9]{1,2})?$/.test(raw)) {
        $('error').textContent = say('请填 0 到 999999.99 元，最多两位小数。','Enter ¥0–999999.99 with up to two decimals.')+
          (snapshot?say('上次试算保留在表中。',' The previous result is still shown.'):'');
        $('error').hidden = false;
        $('amount').setAttribute('aria-invalid','true');
        $('amount').focus();
        return;
      }
      $('error').hidden = true;
      $('amount').removeAttribute('aria-invalid');
      const [whole, digits=''] = raw.split('.');
      const cents = Number(whole)*100+Number(digits.padEnd(2,'0'));
      value = cents / 100;
      $('amount').value = value;
      const expected = Math.min(record.cap*100, cents), actual = record.frozen*100;
      result = [expected/100, actual/100];
      const diff = expected - actual, delta = amount(Math.abs(diff));
      $('left').textContent = amount(expected);
      $('right').textContent = amount(actual);
      $('trial').classList.toggle('miss', diff !== 0);
      $('trial').classList.add('filled');
      $('stamp').textContent = diff ? say('乙表'+(diff > 0 ? '少算' : '多算')+' '+delta+' 元', 'B '+(diff>0?'underpays':'overpays')+' ¥'+delta) : say('这笔恰好相同','These happen to match');
      message = diff ?
        say('实报 '+amount(cents)+' 元，甲表核准 '+amount(expected)+' 元。乙表对每笔新单都给 480 元。','A applies the cap and pays ¥'+amount(expected)+' on ¥'+amount(cents)+'. B always pays ¥480.') :
        say('填 480 元，两张表都对。换成 520 元再试一次。','Both pass at ¥480. Try ¥520 to see the difference.');
      if (diff) message = $('stamp').textContent+say('。','. ')+message;
      $('retry').hidden = value===520;
    } else if (slug==='spool') {
      value = Number(value);
      $('slip').value = value;
      $('percent').value = value+'%';
      const ideal = record.radius * record.degrees * Math.PI / 180;
      result = +(ideal*(1-value/100)).toFixed(2);
      $('length').value = result.toFixed(2)+' mm';
      $('tape').style.width = (100-value)+'%';
      message = value===0 ? say('纸带没有打滑，收回了 15.71 毫米。','With no slip, the spool takes up 15.71 mm.') : value===100 ? say('轴到了 90°，纸带没动。只看轴角就会漏掉故障。','The shaft reached 90°. The tape did not move.') :
        say('轴转了 90°，比理想情况少收 '+(ideal*value/100).toFixed(2)+' 毫米。','At 90° the tape falls '+(ideal*value/100).toFixed(2)+' mm short.');
    } else if (slug==='handoff') {
      value = Number(value);
      const [n,size] = record.changes.filter(([i])=>i<=value).pop();
      result = size;
      $('sample').style.fontSize = size+'pt';
      $('size').value = size+say(' 磅',' pt');
      $('message').textContent = '#'+value+'　'+(value===19 ? say('助手说标题已改好。','The assistant reports it is done.') :
        say('只改标题字号到 '+size+' 磅。','Set only the heading to '+size+' pt.'));
      message = say('交接稿用第 '+n+' 句的 '+size+' 磅。','Keep '+size+' pt from #'+n+'. ')+(value===19 ? say('助手的回复没有改动要求。','The reply leaves the instruction unchanged.') : value===20 ? say('上一版的 20 磅已失效。','This replaces 20 pt.') : say('还没有后面的改动。','The later change has not happened yet.'));
    } else if (slug==='columns') {
      const cells = [...document.querySelectorAll('.pdf span')], rows = cells.length/2;
      cells.forEach((el,i)=>{
        el.dataset.step = 1+(value==='rows'?2*(i%rows)+Math.floor(i/rows):i);
        el.classList.toggle('second',el.dataset.step==='2');
      });
      result = cells.find(el=>el.dataset.step==='2').textContent;
      message = say('第 2 个读到 ','The second ID is ')+result+(result===record.expected ? say('，顺序正确。',' as required.') : say('，应为 '+record.expected+'。',' instead of '+record.expected+'.'));
    } else {
      const methods = value==='explicit' ? [...record.required] : ['columns','columns'];
      result=0;
      methods.forEach((method,i)=>{
        const ok = method===record.required[i];
        result+=Number(ok);
        $(i?'pairs':'list').textContent = (method==='columns'?say('按栏','Columns'):say('按行','Rows'))+(ok?' ✓':' ×');
      });
      $('score').textContent=result+' / 2 '+say('页正确','correct');
      message=result===2 ? say('按栏读清单，按行读配对表。两页都读对了。','Use columns for the list, rows for the pairs. Both pass.') : say('只按栏读，对了 1 页。配对表的左右两项被拆散了。','One page passes. Reading by column splits the pairs.');
    }
    for (const b of choices) b.setAttribute('aria-pressed',String(value)===b.dataset.choice);
    $('answer').textContent=message;
    $('answer').hidden=false;
    $('export').hidden = false;
    snapshot = {schema_version:1, case_id:slug, source:project, version, input:value, observed:result, kind:'rule-replay'};
  }
  for(const b of choices) b.onclick = () => show(b.dataset.choice);
  if ($('try')) {
    $('try').onsubmit = ev => { ev.preventDefault(); show($('amount').value); };
    $('retry').onclick = () => show(520);
    $('amount').onfocus = () => $('amount').select();
  } else {
    if ($('estimate')) $('estimate').oninput = () => show($('estimate').value);
    if ($('slip')) $('slip').oninput = () => show($('slip').value);
    show(({delivery:new URL(location.href).searchParams.get('round')==='schema'?'schema':'trial',quotes:'base',expense:90,spool:0,handoff:18,columns:'rows',choice:'keyword'})[slug] ?? choices[0].dataset.choice);
  }
  $('export').onclick = () => {
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([JSON.stringify(snapshot,null,2)+'\n'],{type:'application/json'}));
    a.download=slug+'-result.json';
    a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
})();
