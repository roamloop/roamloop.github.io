'use strict';
const $ = (id) => document.getElementById(id);
const L = globalThis.Ledger,
  demo = globalThis.Samples;
const labels = {
  invoice: '已入账',
  estimate: '估算',
  virtual: '假设',
  reported: '服务返回',
  external_zero: '外部调用 0',
  unknown: '未知',
};
const routes = { cheap: '全程用低价方案', strong: '全程用高价方案', escalate: '失败后升级' };
let input = [],
  settings = {},
  cc = 'CNY',
  example = true,
  queue = [],
  duplicates = 0,
  queueExample = true;
let record = null,
  plan = null,
  group = null,
  pageSize = 30,
  reading = 0;
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
function amount(value) {
  if (value == null) return '未知';
  const [integer, fraction = ''] = L.fmt(value).split('.');
  return integer + '.' + fraction.padEnd(2, '0');
}
const pct = (n, d) => (d ? ((100 * n) / d).toFixed(1).replace(/\.0$/, '') + '%' : '—');
const time = (ms) =>
  ms == null ? '未记录' : ms < 1000 ? ms + ' 毫秒' : Number((ms / 1000).toFixed(3)) + ' 秒';
const value = (x) => (x == null ? '未知' : L.fmt(x));
const moneyUnit = () => (cc === 'LOCAL' ? '本地单位' : cc);
const fraction = (n) =>
  n == null
    ? '未知'
    : amount(n).split('.')[1].length > 6 && (n < 0n ? -n : n) >= 1000000n
      ? '≈ ' + amount(L.div(n, 1000000n) * 1000000n)
      : amount(n);
const set = (id, s) => {
  $(id).textContent = s;
};
function alertBox(id, message) {
  set(id, message);
  $(id).hidden = !message;
}
function openTab(tab, jump = false) {
  for (const b of document.querySelectorAll('.tab')) {
    const on = b.dataset.tab === tab;
    b.setAttribute('aria-pressed', String(on));
    $(b.dataset.tab).hidden = !on;
    if (on && jump) {
      b.focus({ preventScroll: true });
      b.scrollIntoView({ block: 'start' });
    }
  }
}
function defaultSettings(sample) {
  return {
    hourly: sample ? '90' : '',
    machine: '',
    assumed: '',
    review: false,
    wait: '',
    statement: '',
    budget: sample ? '18' : '',
  };
}
function normalizeSettings(currencies, stored, sample) {
  const out = {};
  for (const key of currencies) {
    const d = defaultSettings(sample),
      prev = stored?.[key] || {};
    for (const k of Object.keys(d)) {
      if (k === 'review') {
        d[k] = prev[k] === true;
        continue;
      }
      if (prev[k] != null) d[k] = String(prev[k]);
    }
    L.money(d.budget, '预算');
    out[key] = d;
  }
  return out;
}
function sync() {
  const conf = settings[cc];
  for (const k of ['hourly', 'machine', 'assumed', 'wait', 'statement', 'budget'])
    $(k).value = conf[k];
  $('quality').value = conf.review ? 'review' : 'pass';
  $('rate').max = String(Math.max(300, Number(conf.hourly) || 0));
  $('rate').value = conf.hourly || '0';
  $('budgetSlide').max = String(Math.max(25, Number(conf.budget) || 0));
  $('budgetSlide').value = conf.budget || '0';
  $('currency').value = cc;
}
function install(
  rows,
  saved = {},
  isSample = false,
  trialQueue = [],
  isSampleQueue = false,
  dup = 0,
) {
  const cleaned = L.clean(rows),
    currencies = [...new Set(cleaned.input.map((x) => x.currency))];
  const prefs = normalizeSettings(currencies, saved, isSample);
  L.report(cleaned.input, prefs);
  let q = [];
  if (trialQueue.length) {
    q = L.clean(trialQueue).input;
    const qcc = q[0].currency;
    if (!Object.hasOwn(prefs, qcc)) throw Error('预算队列币种与账本不符');
    L.replay(q, qcc, {
      ...prefs[qcc],
      hourly: prefs[qcc].hourly || '0',
      review: false,
      budget: prefs[qcc].budget || '0',
    });
  }
  cc = currencies[0];
  settings = prefs;
  input = cleaned.input;
  queue = q;
  duplicates = cleaned.duplicates + Number(dup || 0);
  example = isSample;
  queueExample = isSampleQueue;
  $('currency').innerHTML = currencies.map((k) => '<option>' + k + '</option>').join('');
  $('currLabel').hidden = currencies.length < 2;
  $('filter').value = 'all';
  pageSize = 30;
  document.body.classList.toggle('loaded', !example);
  $('reset').textContent = example ? '重置示例' : '恢复示例';
  sync();
  openTab('timeline');
  render();
}
function reset() {
  install(L.parse(demo.attempts).rows, {}, true, L.parse(demo.queue).rows, true);
}
function render() {
  try {
    alertBox('error', '');
    L.money(settings[cc].budget, '调用预算');
    const next = L.report(input, settings);
    group = next.groups.find((g) => g.currency === cc);
    record = next;
    const g = group;
    $('export').disabled = false;
    const evaluation = g.roots.every((r) => r.source === 'local_weights');
    set(
      'source',
      (evaluation
        ? '本机权重 · ' + g.roots.length + ' 次评测'
        : example
          ? '模拟账本 · ' + g.tasks.length + ' 份报告'
          : '本地账本 · ' + g.tasks.length + ' 个任务') +
        ' · ' +
        g.roots.length +
        ' 笔费用' +
        (next.groups.length > 1 ? ' · ' + next.groups.length + ' 种币种，分开核算' : ''),
    );
    set('unit', moneyUnit());
    $('headline').innerHTML =
      (g.delivered ? (g.per == null ? '成本待补' : fraction(g.per)) : '暂无交付') +
      (g.per == null ? '' : '<small>' + moneyUnit() + '</small>');
    set(
      'formula',
      g.total == null
        ? '已知费用 ' + amount(g.known) + ' · ' + g.unknown + ' 笔缺少成本信息'
        : g.delivered
          ? '总成本 ' + amount(g.total) + ' ÷ ' + g.delivered + ' 份合格交付'
          : '总成本 ' + amount(g.total) + ' · 没有可用分母',
    );
    const parts = [
      [evaluation ? '外部调用' : '调用', g.fee, '#b6efa6'],
      ['人工', g.human, '#ffca85'],
      ['工具', g.tool, '#b5d8ff'],
      ['设备', g.gpu, '#e4bcfb'],
      ['抵扣', -g.credit, '#ffbca2'],
    ].filter((x, i) => !i || x[1] !== 0n);
    const track = g.known > 0n && parts.every((x) => x[1] >= 0n);
    $('breakdown').innerHTML =
      (track
        ? '<div class="track">' +
          parts
            .map(
              ([, v, c]) =>
                '<span style="background:' +
                c +
                ';flex:' +
                Number(v) / Number(g.known) +
                '"></span>',
            )
            .join('') +
          '</div>'
        : '<br>') +
      '<div class="legend">' +
      parts
        .map(
          ([k, v, c]) =>
            '<span><i style="background:' +
            c +
            '"></i>' +
            k +
            ' ' +
            (k.endsWith('调用') && g.unbilled.length ? '待补' : amount(v)) +
            '</span>',
        )
        .join('') +
      '</div>';
    const missingMins = g.roots.filter((r) => r.mins == null).length;
    set(
      'labor',
      missingMins
        ? missingMins + ' 笔未记录人工时间，无法推算全部人工费。'
        : '返工 ' +
            value(g.mins) +
            ' 分钟，' +
            (g.roots.some((r) => r.human == null)
              ? '填入时薪即可折算。'
              : '折合 ' + amount(g.human) + ' ' + moneyUnit() + '。'),
    );
    const warn = [];
    const assumptions = g.roots.filter((r) => r.assumed).length;
    $('assumption').hidden = !assumptions && !missingMins;
    if (assumptions) warn.push(assumptions + ' 笔人工时长使用假设值，人工和设备折算不能证明实付。');
    document.querySelector('.overline').textContent = evaluation
      ? '每次通过评测的成本试算'
      : assumptions
        ? '每份合格交付的成本试算'
        : '每份合格交付的成本';
    if (evaluation) warn.push('独立评测只用于复核，不代表真实订单。');
    if (g.external)
      warn.push('外部 API 调用费为零的有 ' + g.external + ' 笔。设备和人工成本需单独核实。');
    if (g.estimated) warn.push(g.estimated + ' 笔含估价、假设或服务返回金额，尚未核实入账。');
    if (g.unknown)
      warn.push(
        '缺少' +
          [...new Set(g.roots.flatMap((r) => r.unknown))].join('、') +
          '，暂不计算完整单价。',
      );
    if (g.missingResult.length || g.unallocated.length || g.over.length)
      warn.push('请到「账单核对」查看异常。');
    if (g.unknownJudgment) warn.push(g.unknownJudgment + ' 次验收依据不全，未计通过。');
    alertBox('warning', warn.join(' '));
    const stats = [
      [
        evaluation ? '评测通过' : '合格交付',
        g.delivered + ' / ' + g.tasks.length,
        '通过率 ' + pct(g.delivered, g.tasks.length),
      ],
      ['重试成本', (g.unknown ? '已知 ' : '') + amount(g.retry), g.retries + ' 次，含人工'],
      [
        evaluation ? '未通过成本' : '未交付成本',
        (g.unknown ? '已知 ' : '') + amount(g.undelivered),
        g.tasks.length - g.delivered + (evaluation ? ' 次评测未通过' : ' 个任务未交付'),
      ],
      [evaluation ? '通过耗时中位数' : '交付耗时中位数', time(g.p50), 'P95 ' + time(g.p95)],
    ];
    $('stats').innerHTML = stats
      .map(
        ([k, v, d]) => '<div><span>' + k + '</span><b>' + v + '</b><small>' + d + '</small></div>',
      )
      .join('');
    renderTimeline();
    renderAudit();
    renderPlan();
  } catch (e) {
    alertBox('error', e.message + '。保留上次有效结果，修正后自动重算。');
    record = null;
    $('export').disabled = true;
  }
}
function step(r, index) {
  const status =
    r.kind === 'trial'
      ? '试跑'
      : r.kind === 'refund'
        ? '退款'
        : r.kind === 'shared'
          ? '共享调用'
          : !r.task_id
            ? '待配对'
            : r.unjudged
              ? '待验收'
              : r.pass
                ? '合格'
                : '未通过';
  const detail = ['调用 ' + amount(r.fee) + '（' + labels[r.basis] + '）'];
  if (r.tool) detail.push('工具 ' + amount(r.tool));
  if (r.credit) detail.push('抵扣 ' + amount(r.credit));
  if (r.mins !== 0n) detail.push('人工 ' + value(r.mins) + ' 分钟，折合 ' + amount(r.human));
  if (r.ms !== 0) detail.push('设备 ' + time(r.ms) + '，折合 ' + amount(r.gpu));
  if (r.allocated) detail.push('分入 ' + amount(r.allocated));
  if (r.split)
    detail.push('分给 ' + r.split.map((x) => esc(x.task_id) + ' ' + amount(x.amount)).join('、'));
  if (r.cap != null) detail.push('调用上限 ' + amount(r.cap));
  const meta = [esc(r.run_id), time(r.duration), esc(r.price_date), esc(r.source)]
    .filter(Boolean)
    .join(' · ');
  return (
    '<div class="step"><div class="item"><strong>' +
    (index != null ? (index ? '重试 ' + index : '首次') + ' · ' : '') +
    status +
    '</strong><b>' +
    (r.unknown.length ? '已知 ' : '') +
    amount(r.known + r.allocated) +
    '</b></div><p>' +
    detail.join(' · ') +
    '</p><p>' +
    meta +
    '</p></div>'
  );
}
function renderTimeline() {
  const g = group,
    f = $('filter').value;
  const existed = new Set(
    Array.from($('attempts').querySelectorAll('details[open]'), (x) => x.dataset.task),
  );
  const list = g.tasks.filter(
    (t) => f === 'all' || (f === 'extra' ? t.lines.length > 1 : !t.delivered),
  );
  const html = list
    .slice(0, pageSize)
    .map((t, i) => {
      const open = existed.has(t.id) || (!i && t.lines.length > 1 && g.tasks.length < 50);
      return (
        '<details class="task" data-task="' +
        esc(t.id) +
        '" ' +
        (open ? 'open' : '') +
        '><summary><strong>' +
        esc(t.id) +
        ' · ' +
        t.lines.length +
        ' 次</strong><span class="tag ' +
        (t.delivered ? '' : 'lost') +
        '">' +
        (t.delivered ? '已交付' : t.judged ? '未交付' : '待验收') +
        '</span><span class="amount">' +
        (t.complete ? '' : '已知 ') +
        amount(t.known) +
        '</span></summary>' +
        t.lines.map(step).join('') +
        '</details>'
      );
    })
    .join('');
  const extra =
    g.other.length && f === 'all'
      ? '<details class="task"><summary><strong>试跑、共享费用与其他记录</strong>' +
        g.other.length +
        ' 笔</summary>' +
        g.other.map((r) => step(r, null)).join('') +
        '</details>'
      : '';
  $('attempts').innerHTML =
    (html || '<p>没有符合条件的任务。查看账单核对可定位尚未配对的费用。</p>') +
    extra +
    '<p class="small">重试、返工和未交付可能重叠，已计入总额。共享费用分入任务后，账本只计一次。</p>';
  $('more').hidden = list.length <= pageSize;
}
function renderAudit() {
  const g = group,
    rows = [
      ['入账调用费 · ' + g.booked + ' 笔', g.invoice == null ? '暂无入账' : amount(g.invoice)],
      [
        '账单总额减入账费',
        g.statement == null ? '未填账单总额' : g.delta == null ? '尚未全部入账' : amount(g.delta),
      ],
      ['调用费上限合计 · ' + g.capCount + ' 笔', g.cap == null ? '未声明' : amount(g.cap)],
      ['上限减对应实付', g.capDelta == null ? '待核实' : amount(g.capDelta)],
      ['验收覆盖率', pct(g.judged, g.tasks.length)],
      ['交付耗时覆盖率', pct(g.timed, g.delivered)],
      [
        '最高单次未通过成本（已知）',
        g.loss ? amount(g.loss.known) + ' · ' + esc(g.loss.run_id) : '无可核实记录',
      ],
      ['试跑已知费用', amount(g.trial)],
      ['输入 / 输出 token', g.input_tokens + ' / ' + g.output_tokens],
      ['已记录的累计时长', time(g.total_ms)],
    ];
  const lists = [
    ['未配对或缺少验收', g.missingResult],
    ['缺少调用价格', g.unbilled],
    ['暂未分配', g.unallocated],
    ['实付超过调用上限', g.over],
    ['父项已包含，排除明细', g.rows.filter((x) => x.parent_id).map((x) => x.run_id)],
  ];
  $('match').innerHTML =
    '<dl>' +
    rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
    '</dl><h3>逐笔检查</h3><ul><li>整份输入去除 ' +
    duplicates +
    ' 条完全重复的记录。</li>' +
    lists
      .map(
        ([k, v]) =>
          '<li>' +
          k +
          ' · ' +
          v.length +
          ' 笔 ' +
          v.slice(0, 20).map(esc).join('、') +
          (v.length > 20 ? ' … 其余见导出账本' : '') +
          '</li>',
      )
      .join('') +
    '</ul><p>上限只用于控制调用，不能当作实付。未分配费用仍进入总成本。缺失任何一笔必要费率时，仅汇总已知金额。</p>';
}
function renderPlan() {
  plan = null;
  const q = queue.length && queue[0].currency === cc;
  $('jump').firstChild.textContent = q ? '看看哪种方案更省 ' : '导入配对队列做比较 ';
  for (const k of ['budget', 'budgetSlide', 'planRate', 'planSlide']) $(k).disabled = !q;
  $('planRate').value = $('hourly').value;
  $('planSlide').max = $('rate').max;
  $('planSlide').value = $('rate').value;
  set(
    'queueLabel',
    q
      ? (queueExample ? '独立模拟队列' : '已导入的队列') +
          ' · 与上方共用时薪和验收标准，预算单位为 ' +
          moneyUnit() +
          '。'
      : '请导入同币种的配对历史队列。原账本不会被替换。',
  );
  if (!q) {
    set('plans', '');
    return;
  }
  try {
    plan = L.replay(queue, cc, settings[cc]);
    $('plans').innerHTML =
      '<p class="lead">' +
      (plan.best
        ? '同批全交付，' + routes[plan.best] + '更省。'
        : '暂无法分出更省的方案。需至少两种方案全数交付且成本不同。') +
      '</p>' +
      plan.policies
        .map((p) => {
          const win = p.policy === plan.best;
          const stats = [
            ['合格交付', p.passed.length + ' / ' + p.count],
            ['总成本', amount(p.total)],
            ['每份交付', p.per == null ? '无分母' : fraction(p.per)],
            ['耗时中位数', time(p.p50)],
          ];
          return (
            '<div class="task ' +
            (win ? 'winner' : '') +
            '"><div class="panelhead" style="margin:15px 0 0"><h3>' +
            routes[p.policy] +
            '</h3>' +
            (win ? '同批交付更省' : '') +
            '</div><div class="metrics">' +
            stats.map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('') +
            '</div><p>调用 ' +
            amount(p.spent) +
            ' ＋ 人工 ' +
            amount(p.human) +
            '</p>' +
            (p.stop
              ? '<p class="note">' +
                esc(p.stop.run_id) +
                (p.stop.reason === 'over'
                  ? ' 实付超过上限，已停止。'
                  : ' 上限 ' +
                    amount(p.stop.cap) +
                    '，高于余额 ' +
                    amount(p.stop.before) +
                    '，未执行。') +
                '</p>'
              : '') +
            '<details><summary>回放 ' +
            p.trace.length +
            ' 次调用</summary>' +
            p.trace
              .map(
                (x) =>
                  '<p>' +
                  esc(x.run_id) +
                  ' · 余额 ' +
                  amount(x.before) +
                  ' · 上限 ' +
                  amount(x.cap) +
                  ' · 调用 ' +
                  amount(x.fee) +
                  ' · 人工 ' +
                  amount(x.human) +
                  ' · ' +
                  (x.ok ? '通过' : '未通过') +
                  '</p>',
              )
              .join('') +
            '</details></div>'
          );
        })
        .join('');
  } catch (e) {
    set('plans', e.message + '。请检查预算、时薪与队列。');
  }
}
function download(filename, data, type = 'application/json') {
  const a = document.createElement('a'),
    url = URL.createObjectURL(new Blob([data], { type: type + ';charset=utf-8' }));
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 12000);
}
function template(mode) {
  download(
    mode === 'queue' ? 'queue.csv' : 'attempts.csv',
    '\ufeff' + (mode === 'queue' ? demo.queue : demo.attempts),
    'text/csv',
  );
}
let mode = 'ledger';
function show(m) {
  mode = m;
  const q = mode === 'queue';
  set('dialogTitle', q ? '导入预算队列' : '导入账本');
  set(
    'help',
    q
      ? '选择一份含 cheap 和 strong 的配对队列。先填时薪，再导入涉及人工的队列。'
      : '选一份 CSV、JSONL 或导出的 JSON。也可同时选择账单和任务结果表，按 run_id 配对。支持 OpenRouter 单次生成记录。',
  );
  $('files').value = '';
  $('files').multiple = !q;
  $('paste').value = '';
  set('selected', '');
  alertBox('importError', '');
  $('load').disabled = false;
  $('importDialog').showModal();
}
async function load() {
  const token = ++reading;
  const files = Array.from($('files').files),
    paste = $('paste').value.trim();
  try {
    $('load').disabled = true;
    alertBox('importError', '');
    if (!files.length && !paste) throw Error('还没有输入，请选择文件或粘贴内容');
    if (
      files.length > 2 ||
      files.reduce((n, f) => n + f.size, 0) + paste.length >
        (files.length === 1 && files[0].name.endsWith('.json') ? 90000000 : 12000000)
    )
      throw Error('最多选两份文件，合计不超过 12 MB');
    const texts = await Promise.all(files.map((x) => x.text()));
    if (token !== reading) return;
    if (paste) texts.push(paste);
    if (texts.length > 2) throw Error('最多选择两份输入');
    const datasets = texts.map(L.parse);
    const saved = datasets.find((d) => d.settings);
    if (saved && datasets.length !== 1) throw Error('已导出的账本须单独打开');
    const rows = datasets.flatMap((d) => d.rows);
    if (mode === 'queue') {
      const next = L.clean(rows).input;
      L.replay(next, cc, { ...settings[cc], budget: settings[cc].budget || '0' });
      queue = next;
      queueExample = false;
      if (!settings[cc].budget) settings[cc].budget = '0';
      sync();
      render();
      openTab('plan');
    } else {
      const back = saved || {};
      install(
        rows,
        back.settings,
        back.example === true,
        back.queue || [],
        back.queueExample === true,
        back.duplicates,
      );
      if (back.currency && Object.hasOwn(settings, back.currency)) {
        cc = back.currency;
        sync();
        render();
      }
    }
    $('importDialog').close();
  } catch (e) {
    alertBox('importError', e.message + '。原账本已保留，请修正后再试。');
  } finally {
    $('load').disabled = false;
  }
}
$('files').onchange = () => set('selected', '已选 ' + $('files').files.length + ' 份文件');
$('importDialog').addEventListener('close', () => {
  reading++;
  $('files').value = '';
  $('paste').value = '';
});
$('importOpen').onclick = () => show('ledger');
$('chooseQueue').onclick = () => show('queue');
$('template').onclick = () => template(mode);
$('queueTemplate').onclick = () => template('queue');
$('load').onclick = load;
$('reset').onclick = reset;
$('clear').onclick = () => location.reload();
$('filter').onchange = () => {
  pageSize = 30;
  renderTimeline();
};
$('more').onclick = () => {
  pageSize += 30;
  renderTimeline();
};
$('currency').onchange = () => {
  cc = $('currency').value;
  sync();
  render();
};
$('export').onclick = () => {
  if (record)
    download(
      'delivery-ledger.json',
      L.serialize({
        format: 'delivery-ledger/1',
        currency: cc,
        example,
        input,
        duplicates,
        settings,
        queue,
        queueExample,
        groups: record.groups.map(({ roots, other, tasks, ...summary }) => ({
          ...summary,
          tasks: tasks.map(({ lines, ...task }) => ({
            ...task,
            run_ids: lines.map((r) => r.run_id),
          })),
        })),
        plan,
      }),
    );
};
for (const b of document.querySelectorAll('.tab')) b.onclick = () => openTab(b.dataset.tab);
$('jump').onclick = () => openTab('plan', true);
$('quality').onchange = () => {
  settings[cc].review = $('quality').value === 'review';
  render();
};
for (const [inputId, slider] of [
  ['hourly', 'rate'],
  ['budget', 'budgetSlide'],
]) {
  $(slider).oninput = () => {
    $(inputId).value = $(slider).value;
    $(inputId).dispatchEvent(new Event('input'));
  };
}
for (const k of ['hourly', 'wait', 'statement', 'machine', 'assumed', 'budget']) {
  $(k).oninput = () => {
    const v = $(k).value.trim();
    settings[cc][k] = v;
    if (k === 'hourly' || k === 'budget') {
      const slide = $(k === 'hourly' ? 'rate' : 'budgetSlide');
      if (Number.isFinite(+v)) {
        slide.max = String(Math.max(k === 'hourly' ? 300 : 25, +v));
        slide.value = v || '0';
      }
    }
    render();
  };
}
for (const k of ['planRate', 'planSlide']) {
  $(k).oninput = () => {
    $('hourly').value = $(k).value;
    $('hourly').dispatchEvent(new Event('input'));
  };
}
set('name', LedgerBrand.name);
set('english', LedgerBrand.english);
document.title = LedgerBrand.name;
reset();
