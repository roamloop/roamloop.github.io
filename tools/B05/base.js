'use strict';
const C=FirstUse, $=id=>document.getElementById(id), en=location.hash==='#en'||(location.hash!=='#zh'&&document.documentElement.lang==='en');
document.documentElement.lang=en?'en':'zh-CN';
const t=(zh,eng)=>en?eng:zh, esc=s=>String(s).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const labels={
 entry:t('找入口','Finding export'),format:t('选格式','Choosing a format'),save:t('保存文件','Saving'),none:t('一路顺利','No detour'),unknown:t('不详','Unknown'),
 simulation:t('模拟轨迹','Simulation'),example:t('教学示例','Example'),observed:t('操作观察','Observation'),reported:t('本人自述','Self-report'),A16:t('A16 交付模拟','A16 delivery simulation'),
 completed:t('已请求下载','Download requested'),abandoned:t('主动结束','Gave up'),closed:t('关页未完成','Closed early'),lost:t('失访','Lost'),fault:t('技术故障','Fault'),repeat:t('非首次','Repeat'),
 export:t('导出报告','Export report'),detail:t('查看明细','View details'),more:t('更多','More'),about:t('统计口径','How totals work'),csv:t('CSV 表格','CSV'),json:t('JSON 数据','JSON'),back:t('返回报告','Back to report')
};
const action=k=>k==='save'?t('下载文件','Download'):labels[k];
const storage='heye.review.v1';
let state=null,ticket=null,selected=null,source='simulation',pending=Samples.prediction,raw=null,volatile=false,blocked=false;
const getKind=()=>source==='A16'?'simulation':source;
const origin=()=>source==='A16'?'A16':'B05';
const options=(arr,initial)=>arr.map(k=>`<option value="${k}" ${k===initial?'selected':''}>${labels[k]||k}</option>`).join('');
const combo=(id,label,arr,init)=>`<label>${label}<select id="${id}">${options(arr,init)}</select></label>`;
const btn=(id,label,cls='')=>`<button id="${id}" class="${cls}">${label}</button>`;
const fileButton=(id,label,accept='.json')=>`<label class="file">${label}<input type="file" id="${id}" accept="${accept}"></label>`;
const sec=ms=>ms===null?'—':+(ms/1000).toFixed(2)+t(' 秒',' s');
function randomCode(){return Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('')}
function status(message,error=false){
 const notice=$('notice');notice.textContent=message;notice.className=error?'error':'';
 if(message)notice.scrollIntoView({block:'nearest'});
}
function download(name,obj){
 if(!volatile&&state){
   let current;
   try{current=localStorage.getItem(storage)}catch{
     volatile=true;render();status(t('无法访问本机存储，请立即下载本页备份。','Storage unavailable. Save this review now.'),true);
   }
   if(!volatile&&current!==raw)throw Error('数据已更新，请刷新后再导出 / Refresh before exporting');
 }
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([C.encode(obj)],{type:'application/json'}));
 a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function commit(next,t=ticket){
 const data=C.encode(C.backup(next,t));
 if(!volatile){
   try{
     if(localStorage.getItem(storage)!==raw)throw new TypeError('本地记录已变更，请刷新页面 / Reload after a change in another tab');
     localStorage.setItem(storage,data);raw=data;
   }catch(e){if(e instanceof TypeError)throw e;volatile=true}
 }
 state=next;ticket=t;
}
async function restore(data){
 if(state)throw Error('已有锁定预测，请先备份并清除 / Clear the current workspace first');
 const x=C.parse(data),{ticket:t,sharedWithdrawn,withdrawalScopes,...payload}=x;
 if(!t?.lock||!Array.isArray(sharedWithdrawn))throw Error('请选择本工具导出的复核备份 / Choose a study backup');
 const proof=C.lock(t.lock.input,t.lock.frozen_at);
 const bets=t.bets;
 if(!bets||Object.keys(bets).length!==2)throw Error('预测选择无效 / Invalid choices');
 if(!['A','B'].every(g=>C.stages.slice(0,4).includes(bets?.[g]))||
    !/^[a-f0-9]{64}$/.test(t.digest)||t.digest!==await C.digest({lock:proof,bets})||
    C.stable(proof)!==C.stable(t.lock))throw Error('预测摘要不一致，未载入 / Prediction digest mismatch');
 const next=C.restoreState(proof,payload,sharedWithdrawn,withdrawalScopes);
 if(state)throw Error('已有锁定预测 / Prediction already frozen');
 commit(next,{lock:proof,bets,digest:t.digest});
 source=next.sessions[0]?.origin==='A16'?'A16':next.sessions[0]?.evidence_kind||'simulation';
}
function predictionText(p,g){
 const choice=p.predictions[g];
 return (choice.first_action?t('先点「','Click “')+action(choice.first_action)+t('」 · ','” · '):'')+labels[choice.first_obstacle];
}
const preview=g=>`<a href="try-${g}.html" target="_blank" rel="noopener noreferrer">${t('试用 '+g+'（中文）','Open '+g+' (Chinese)')} ↗</a>`;
const localOnly=kind=>kind==='observed'||kind==='reported';
function card(g){
 return `<section class="sheet">
 <div class="title"><h2>${g==='A'?t('A · 工具栏','A · Toolbar'):t('B · 更多菜单','B · More menu')}</h2>
 ${preview(g)}</div>
 <div class="sample" aria-hidden="true"><b>${t('六月','June')}</b>${g==='A'?'<span>'+labels.export+'</span>':''}<span>${labels.detail}</span><span>${labels.more} ▾</span></div>
 <fieldset><legend>${t('预测第一处困难','Where would someone struggle first?')}</legend><div class="chips">
 ${C.stages.slice(0,4).map(v=>`<label><input name="bet-${g}" type="radio" value="${v}" ${pending.predictions[g].first_obstacle===v?'checked':''}><span>${labels[v]}</span></label>`).join('')}</div></fieldset></section>`;
}
function welcome(){
 return `<section class="hero">
 <p class="kicker">${t('首次使用测试　/　只变动导出入口','First-use study　/　One change to the export location')}</p>
 <h1>${t('第一次导出，<span class="nosplit">哪里容易卡住？</span>','Where does the first export go wrong?')}</h1>
 <p>${t('把六月月报保存为 CSV 时，新手最先会遇到什么困难？选好两版，再看模拟轨迹。','Save the June sales report as CSV. Predict the first obstacle, then check the simulated actions.')}</p></section>
 <div class="pair">${card('A')}${card('B')}</div>
 <p id="prior" class="note">${pending.source.startsWith('local_')?t('离线模型预判 · ','Offline model · '):t('自备预判 · ','Imported forecast · ')}${t('可修改默认选项。你的判断与预测文件会一起锁定。','Change the defaults if needed. Your picks and the prediction file are frozen together.')}</p>
 <div class="actions">${btn('show',t('锁定预测，看模拟轨迹','Lock and reveal simulations'),'primary')}${btn('empty',t('仅锁定，导入自己的记录','Lock for my own records'))}</div>
 <details><summary>${t('换一份预测或恢复复核备份','Change the prediction or restore a review')}</summary>
 <p class="word">${esc(pending.model||t('手工预测','Manual forecast'))} · ${esc(pending.created_at)}</p>
 <p>A · ${predictionText(pending,'A')}<br>B · ${predictionText(pending,'B')}</p>
 <div class="actions">${fileButton('model',t('选择预测 JSON','Load prediction JSON'))}${fileButton('restore',t('恢复备份','Restore backup'))}</div>
 </details>`;
}
function summary(g,s){
 const pred=ticket.lock.input;
 const ai=pred.source.startsWith('local_');
 const unit=origin()==='A16'?t('已交付任务完成','Completed deliveries'):t('任务完成','Completed');
 return `<section class="sheet"><div class="title"><h2>${g==='A'?t('A · 工具栏','A · Toolbar'):t('B · 更多菜单','B · More menu')}</h2>
 ${preview(g)}</div>
 <div class="stat"><b>${ai?t('模型预判','Model forecast'):t('文件预判','File forecast')}</b>${predictionText(pred,g)}
 <small>${t('你的预判','Your pick')} · ${labels[ticket.bets[g]]}</small></div>
 ${!s.attempts?`<div class="stat">${t('尚无本组记录。','No records for this group yet.')}</div>`:
 `<div class="stat"><b>${t('简单漏斗','Event funnel')}</b>
 ${s.visible_traces?`<span>${t('有轨迹','Traces')} ${s.visible_traces} → ${t('打开','Open')} ${s.opened} → CSV ${s.csv} → ${t('下载','Get')} ${s.downloaded}</span>`:t('没有按钮轨迹。','No button traces.')}
 <small>${unit} ${s.completed}/${s.total} · ${t('主动结束','Gave up')} ${s.abandoned} · ${origin()==='A16'?t('未完成','Incomplete'):t('关页','Closed')} ${s.closed}</small></div>
 <div class="stat"><b>${t('首个障碍复核','First obstacle review')}</b>
 <span class="big">${t('漏判','Missed')} ${s.misses.length} ${t('例',s.misses.length===1?'case':'cases')}</span>
 <span>${t('障碍判断相符','Obstacle match')} ${s.hits}/${s.known} · ${t('首步相符','First click')} ${s.first_action_hits}/${s.first_action_n}</span>
 <small>${t('抵达入口中位耗时','Median time to export')} ${sec(s.median_entry_ms)} · ${s.earliest_n} ${t('条可用','known')}</small>
 <details><summary>${t('查看分母与排除项','Counts and exclusions')}</summary>
 <p>${s.people} ${t('个代号','codes')} · ${s.attempts} ${t('条任务','tasks')} · ${s.total} ${t('条纳入','eligible')}</p>
 <p>${['repeat','lost','fault'].map(k=>labels[k]+' '+s[k]).join(' · ')}</p>
 <p>${C.stages.map(k=>labels[k]+' '+s.stages[k]).join(' · ')}</p></details>
 </div>`}</section>`;
}
function correction(stage){
 return ({
   entry:t('只把“导出报告”从更多菜单移至报告标题旁。','Move only Export report from More to the report heading.'),
   format:t('仅将 CSV 设为默认格式，并保留切换选项。','Preselect CSV while keeping the format choice.'),
   save:t('只将下载按钮标明为“下载所选文件”，核对保存动作。','Change only the button label to “Download selected file”.')
 })[stage];
}
function task(r){
 const e=C.evidence(r);
 const step=correction(r.first_obstacle);
 return {...C.task,kind:'revision',origin:r.origin,evidence_kind:r.evidence_kind,group:r.group,reference:r.session_id,
  frozen:ticket.digest,prediction:ticket.lock.input.predictions[r.group],first_obstacle:r.first_obstacle,
  timing:e?{action:e.action,at_ms:e.at_ms}:null,elapsed_ms:r.elapsed_ms,delivery_min:r.delivery_min,outcome:r.outcome,
  observed:r.events,reported:r.reported,change:r.group==='A'&&r.first_obstacle==='entry'?
  t('只将标题旁的“导出报告”改为“下载报告”。','Rename Export report to Download report without moving it.'):step,
  regression:[t('另招一批未见过两版的自愿参与者，沿用同一任务。','Use fresh volunteers who have seen neither version.'),
   t('只改本项，记录第一次出现该动作的时间、完成与放弃。','Change one factor. Log the first occurrence, completion and abandonment.'),
   t('成功条件为请求下载六月全店 CSV。核对新旧分母、失访和故障。','Request the June CSV for all stores. Check denominators, losses and faults.')],
  limitation:t('单例仅用于提出假设，不能证明修改有效。','A case generates a hypothesis. It cannot establish an effect.')};
}
function titleFor(r){
 const p=ticket.lock.input.predictions[r.group];
 return r.exclude?labels[r.exclude]:r.first_obstacle==='unknown'?labels.unknown:r.first_obstacle===p.first_obstacle?
 t('预判相符','Matched'):r.first_obstacle==='none'?t('未见预期困难','No predicted detour'):t('漏判','Missed');
}
function detail(r){
 const e=C.evidence(r);
 const fix=!r.exclude&&correction(r.first_obstacle);
 const unavailable=t('没有可校验的按钮片段。','No verifiable button trace.');
 return `<section class="sheet" id="focus" tabindex="-1">
 <h2>${r.group} · ${labels[r.first_obstacle]}　${titleFor(r)}</h2>
 <p class="note">${labels[source]} · ${origin()==='A16'?t('交付于第 ','Delivered at ')+r.delivery_min+t(' 分钟',' min'):t('任务耗时 ','Task time ')+sec(r.elapsed_ms)}
 · ${r.origin==='A16'?(r.outcome==='completed'?t('完成','Completed'):t('未完成','Incomplete')):labels[r.outcome]}</p>
 ${r.events.length?`<ol class="trace">${r.events.map(o=>`<li class="${o===e?'hit':''}"><time>${sec(o.at_ms)}</time><span>${action(o.action)} ${o===e?t('· 复核点','· Check here'):''}</span></li>`).join('')}</ol>`:`<p>${unavailable}</p>`}
 <p>${t('自述','Self-report')} · ${labels[r.evidence_kind==='reported'?r.first_obstacle:r.reported]}</p>
 ${fix?`<p>${t('可复测的修改','Change to test')} · ${task(r).change}</p>`:''}
 <div class="actions">${fix?btn('issue',localOnly(source)?t('下载通用改版建议（不含记录）','Download suggestions without records'):t('下载改版任务','Download fix brief'),'primary'):''}${btn('remove',t('撤回本代号的记录','Withdraw this code'),'danger')}</div>
 <small class="word">${t('会话','Session')} · ${r.session_id}</small></section>`;
}
function traces(){
 const rows=C.classify(state,getKind(),origin());
 const misses=rows.filter(r=>!r.exclude&&titleFor(r)===t('漏判','Missed'));
 const ordered=[...misses,...rows.filter(r=>!misses.includes(r))];
 const focus=rows.find(r=>r.session_id===selected)||ordered[0];selected=focus?.session_id;
 if(!rows.length)return '';
 return `<section class="review"><h2>${t('逐条复核','Inspect a case')}</h2>
 <p class="note">${t('优先列出漏判。操作轨迹只能定位行为，自述可能不同。','Missed obstacles come first. A trace shows actions, which may differ from self-reports.')}</p>
 <div class="grid"><div class="sessions">${ordered.map(r=>`<button data-ref="${r.session_id}" aria-pressed="${focus===r}">
 ${r.group} · ${labels[r.first_obstacle]}　${titleFor(r)}<span>${labels[source]} · ${r.origin==='A16'?r.delivery_min+t(' 分钟交付',' min delivery'):labels[r.outcome]+' · '+sec(r.elapsed_ms)}</span></button>`).join('')}</div>${detail(focus)}</div></section>`;
}
function manual(){
 return `<details id="manual"><summary>${t('手工标注一条新会话','Annotate a new session')}</summary>
 <p>${t('为本次会话生成随机代号。已见过任一版本或不确定，请勿勾选首次。','A new random code is assigned. Leave first use unchecked if either version might be familiar.')}</p>
 <form id="entry">
 ${combo('kind',t('来源','Source'),['simulation','reported','observed'],'simulation')}
 ${combo('arm',t('版本','Version'),['A','B'])}
 ${combo('obstacle',t('首个障碍','First obstacle'),C.stages,'unknown')}
 ${combo('result',t('结果','Outcome'),C.outcomes,'closed')}
 <label>${t('耗时（秒，可空）','Seconds, optional')}<input type="number" min="0" max="86400" step="0.001" id="elapsed"></label>
 <label class="check"><input type="checkbox" id="new">${t('声明为首次接触','First exposure declared')}</label>
 <label class="check"><input type="checkbox" id="approved">${t('已获本地复核授权（观察和自述必选）','Consent for local review obtained (required for observation or self-report)')}</label>
 <button class="primary">${t('添加记录','Add session')}</button>
 </form></details>`;
}
function prioritize(groups){
 const misses=groups.flatMap(g=>g.misses).map(id=>state.sessions.find(r=>r.session_id===id));
 return misses.find(r=>r.outcome==='abandoned')||misses.find(r=>r.outcome==='closed')||misses[0];
}
function report(){
 const groups=C.report(state,getKind(),origin());
 const [a,b]=groups;
 const have=groups.some(g=>g.attempts);
 let headline=have?t('第一处困难，预测到了吗？','Did the forecast catch the first obstacle?'):t('预测已锁定，请选择记录','Forecast locked. Choose records.');
 const jump=prioritize(groups);
 const count=k=>C.rows(state,k==='A16'?'simulation':k,k==='A16'?'A16':'B05').length;
 const synthetic=['simulation','example','A16'].includes(source);
 return `<section class="hero tight"><p class="kicker">${synthetic?t('模拟材料 · 不计真人','Simulated · zero human evidence'):t('导入声明 · 未独立核验','Imported declarations · unverified')}　/　${t('预测已锁定','Forecast locked')}</p>
 <h1>${headline}</h1>
 ${jump?`<div class="lead">${t('值得复核','Check this case')}　<b>${jump.group} · ${labels[jump.first_obstacle]}</b>　${C.evidence(jump)?sec(C.evidence(jump).at_ms)+' · '+action(C.evidence(jump).action):labels[source]} ${btn('jump',t('查看这条漏判 ↓','Inspect this miss ↓'),'link')}</div>`:''}
 <div class="row">
 <select aria-label="${t('记录来源','Source')}" id="source">${[...C.kinds,'A16'].map(k=>`<option value="${k}" ${source===k?'selected':''}>${labels[k]} · ${count(k)}</option>`).join('')}</select>
 <div class="actions">${!count('simulation')?btn('demo',t('载入模拟首轮','Load round A')):!b.attempts&&source==='simulation'?btn('next',t('加入 B 版模拟复测','Add simulated B retest'),'primary'):''}
 ${fileButton('import',t('导入记录或撤回文件','Import records or withdrawals'),'.json,.csv')}</div>
 </div></section>
 ${have?`<div class="pair">${groups.map(g=>summary(g.group,g)).join('')}</div>
 ${a.total&&b.total?`<p><b>${t('完成记录','Completions')}</b>　A ${a.completed}/${a.total}　·　B ${b.completed}/${b.total}${t('。','.')}
 ${a.completed*b.total===b.completed*a.total?t('两组比例相同。','The fractions are equal.'):''}</p>`:''}
 <p class="note">${groups.some(g=>g.small)?t('每组不足 5 条时只看个案。','Fewer than five per group? Review cases only.'):''}
 ${t('关页计未完成。失访、故障和重复单列。组间差异无法证明因果。','Closures count as incomplete. Losses, faults and repeats are separate. Differences cannot prove causation.')}</p>
 ${source==='A16'?'<p>'+t('A16 只有交付时刻和完成标记。未完成原因未知，不能据此推算到达入口的耗时。','A16 records delivery time and completion only. Incompletion reasons and time to export are unknown.')+'</p>':''}
 ${traces()}`:t('<p>可以导入 B05 JSON、CSV 或 A16 模拟交付。每类独立显示。</p>','<p>Import B05 JSON, CSV or an A16 simulation. Sources stay separate.</p>')}
 ${manual()}
 <details id="io"><summary>${t('备份、导出与跨工具复核','Back up, export or review across tools')}</summary>
 <p>${t('完整备份仅供本机恢复，含所有轨迹和撤回代号。分组文件只带本组的记录和能归入本组的撤回代号。','Keep the full backup private. It includes all traces and withdrawals. Group files include only that source and its known withdrawals.')}</p>
 ${state.withdrawalScopes.includes('?')?'<p class="error">'+t('部分撤回代号无法确定来源，只留在完整备份里。请单独保留完整备份，并向原接收方交付对应撤回文件。','Some withdrawals have no known group. Keep the full backup separately and give original withdrawal files to the appropriate recipients.')+'</p>':''}
 <div class="actions">${btn('backup',t('下载复核备份','Save review'))}${btn('export',localOnly(source)?t('本机备份当前分组','Back up this group privately'):t('下载当前分组','Export this group'))}</div>
 <p>${t('A22 接收所有来源中符合条件的模拟事件、另行获准的精简记录及对应撤回代号，均不计实际需求。','A22 receives eligible simulations, separately approved summaries and their withdrawals across groups. None count as demand.')}</p>
 <div class="actions">${btn('a16',t('载入 A16 模拟','Load A16 demo'))}${btn('a22',t('导出给 A22','Export to A22'))}</div>
 <p class="word">${esc(ticket.lock.input.model||ticket.lock.input.source)} · ${esc(ticket.lock.input.created_at)}<br>
 ${t('锁定于','Locked')} ${esc(ticket.lock.frozen_at)} · ${ticket.lock.revision}<br>SHA-256 · ${ticket.digest}</p>
 ${btn('receipt',t('下载锁定凭据','Save forecast receipt'))}
 </details>`;
}
function render(){
 $('desk').innerHTML=`<header><div class="brand"><i aria-hidden="true"></i>${t('禾页','Heye')}<span>${t('首次使用复核','First-use review')}</span></div>
 <nav><a id="switch" href="${en?'#zh':'#en'}" lang="${en?'zh-CN':'en'}">${en?'中文':'English'}</a>${state||blocked?btn('reset',t('清除本地数据','Clear local data'),'link'):''}</nav></header>
 <div id="notice" role="status"></div>
 ${volatile&&state?'<p class="error" role="alert">'+t('本机保存失败。最新记录只在此页，旧副本可能仍在本机。离开、切换语言或刷新前，请下载完整备份。','Storage failed. The latest records are only on this page. Older copies may remain. Save a backup before leaving, switching language or reloading.')+' '+btn('rescue',t('立即备份','Save backup now'))+'</p>':''}
 ${blocked?'':state?report():welcome()}
 <footer><p>${volatile?t('存储不可用，关闭前请下载备份。','Storage unavailable. Back up before closing.'):t('记录只保存在本浏览器。文件需手动交付。','Records stay in this browser. Files are handed over manually.')}</p>
 <details><summary>${t('如何独立试用和复核？','How to run and review a study')}</summary>
 <p>${t('参与者只需收到一个独立的操作页。预览按钮会打开单独页面。默认练习不记录。使用同一任务、两批未见过页面的参与者，避免学习影响。','Give each participant only one standalone Chinese task file. The preview links open those files. Practice records nothing. Use two fresh groups to reduce learning effects.')}</p>
 <p>${t('本页把请求下载 CSV 作为完成。查看明细或统计口径视作入口绕行。未选格式就下载、改选 JSON 或在选格式前返回视作格式绕行。选 CSV 后返回视作保存绕行。动作不代表心理原因。','Completion means requesting the CSV download. Details or totals flag an entry detour. Saving too soon, picking JSON or going back before selecting a format flags a format detour. Going back after CSV flags saving. Actions do not establish motivation.')}</p>
 <p>${t('只处理匿名代号和预设标签。撤回后重新导出，不会清除已下载的旧文件。','Use random codes and preset labels only. Re-export after a withdrawal. Earlier downloads are unaffected.')}</p></details></footer>`;
 const bind=(id,run)=>{if($(id))$(id).onclick=async()=>{try{await run()}catch(e){status(e.message,true)}}};
 bind('reset',()=>{if(!confirm(t('这将清除预测、所有记录和撤回凭据。已下载的文件需另行删除。','Clear the forecast, all records and withdrawal history? Earlier files remain.')))return;
   if(!volatile||raw!==null){
     if(localStorage.getItem(storage)!==raw)throw Error('本地记录已变更，请刷新页面 / Reload after a change in another tab');
     localStorage.removeItem(storage);
   }
   location.reload()});
 $('switch').onclick=event=>{
   event.preventDefault();
   if(volatile&&state&&!confirm(t('切换语言会丢失尚未备份的更改。确认已下载最新备份？','Switching languages loses unsaved changes. Have you saved the latest backup?')))return;
   location.hash=en?'zh':'en';location.reload();
 };
 if(blocked)return;
 if(!state){
   bind('show',()=>start(true));bind('empty',()=>start(false));
   read('model',async text=>{pending=C.lock(C.parse(text)).input;render();status(t('新预判已载入，尚未锁定。','New prediction loaded, not yet locked.'))});
   read('restore',async text=>{await restore(text);render();status(t('已恢复备份。','Backup restored.'))});return;
 }
 $('source').onchange=()=>{source=$('source').value;selected=null;render();$('source').focus()};
 bind('jump',()=>{
  selected=prioritize(C.report(state,getKind(),origin())).session_id;
  render();$('focus').focus();$('focus').scrollIntoView({block:'center'});
 });
 bind('demo',()=>load(Samples.study));bind('next',()=>load(Samples.retest));
 bind('a16',()=>load(Samples.b05));bind('a22',()=>download('a22-feedback.json',C.demand(state)));
 const saveReview=()=>download('review.json',C.backup(state,ticket));
 bind('backup',saveReview);bind('rescue',saveReview);
 bind('receipt',()=>download('forecast-lock.json',ticket));
 bind('export',()=>{
   if(localOnly(source)&&!confirm(t('此文件含本组的详细记录和代号，仅限本机复核，不可转发。继续备份？','Detailed records and codes are for private review only. Do not forward this file. Save a private backup?')))return;
   download(source==='A16'?'a16-simulation.json':'sessions.json',C.groupPacket(state,source));
 });
 read('import',async text=>load(C.parse(text)));
 document.querySelectorAll('[data-ref]').forEach(b=>b.onclick=()=>{selected=b.dataset.ref;render();$('focus').focus();$('focus').scrollIntoView({block:'nearest'})});
 bind('issue',()=>{
   const brief=task(state.sessions.find(r=>r.session_id===selected));
   const {change,regression,limitation}=brief;
   download('revision.json',localOnly(brief.evidence_kind)?{...C.task,kind:'revision',change,regression,limitation}:brief);
 });
 bind('remove',()=>{
   if(!confirm(t('撤回此代号及其全部会话？旧文件需另行删除。','Withdraw this participant and all linked sessions? Delete older downloads separately.')))return;
   commit(C.withdraw(state,selected));selected=null;render();status(t('已撤回并重新统计。若已交付，请更新接收方副本。','Withdrawn and recomputed. Update previous recipients if needed.'));
 });
 $('entry').onsubmit=e=>{
   e.preventDefault();
   try{
    const id=randomCode();
    load({...C.task,sessions:[{session_id:id,participant_id:id,group:$('arm').value,evidence_kind:$('kind').value,first_use:$('new').checked,
     consent:$('approved').checked,reported:'unknown',first_obstacle:$('obstacle').value,outcome:$('result').value,
     elapsed_ms:$('elapsed').value===''?null:Math.round(Number($('elapsed').value)*1000),events:[]}]});
   }catch(err){status(err.message,true)}
 };
}
async function start(demo){
 if(state)return;
 const lock=C.lock(pending);
 const bets=Object.fromEntries(['A','B'].map(g=>[g,document.querySelector('input[name=bet-'+g+']:checked').value]));
 const digest=await C.digest({lock,bets});if(state)return;
 const base=C.create(lock);commit(demo?C.add(base,Samples.study):base,{lock,bets,digest});
 render();document.querySelector('h1').tabIndex=-1;document.querySelector('h1').focus();window.scrollTo(0,0);
}
function read(id,run){
 const input=$(id);
 input.onchange=async()=>{
   try{
     const f=input.files[0];if(!f)return;
     if(f.size>C.fileLimit)throw Error('文件超过 1 MB / File over 1 MB');
     await run(await f.text());
   }catch(e){status(e.message+' · '+t('原数据保留，请修正后重试。','Previous data retained. Correct the file and retry.'),true)}
   finally{input.value=''}
 };
}
function load(x){
 const before=state.sessions.length,old=state.withdrawn.length;
 const next=C.add(state,x);
 commit(next);selected=null;
 if(x.project_id==='A16')source='A16';else if(x.sessions?.length)source=x.sessions[0].evidence_kind;
 render();
 status(t('已更新。会话数 ','Updated. Sessions ')+before+' → '+state.sessions.length+t('，新增撤回代号 ',', new withdrawal codes ')+(state.withdrawn.length-old)+t('。重复记录不重计。','. Duplicates ignored.'));
}
(async()=>{
 try{raw=localStorage.getItem(storage)}catch{volatile=true}
 if(raw){
   try{await restore(raw)}catch{blocked=true}
 }
 render();
 if(blocked)status(t('本地备份无法校验。为避免覆盖，已停止写入。请核对已有备份后清除。','Local backup validation failed. Writes stopped. Check prior backups before clearing.'),true);
})();
