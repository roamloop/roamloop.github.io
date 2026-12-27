'use strict';
const $ = (id) => document.getElementById(id);
const L = globalThis.Ledger,
  demo = globalThis.Samples;
const count = (n, one, many = one + 's') => n + ' ' + (n === 1 ? one : many);
const missingCost = {
  '调用费': 'call fees', '人工分钟': 'labor time', '时薪': 'hourly rate',
  '设备时间': 'equipment runtime', '设备费率': 'equipment rate',
};
const labels = {
  invoice: 'invoiced',
  estimate: 'estimate',
  virtual: 'hypothetical',
  reported: 'provider report',
  external_zero: 'zero external fee',
  unknown: 'Unknown',
};
const routes = { cheap: 'Lower-priced route only', strong: 'Higher-priced route only', escalate: 'Switch after failure' };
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
  if (value == null) return 'Unknown';
  const [integer, fraction = ''] = L.fmt(value).split('.');
  return integer + '.' + fraction.padEnd(2, '0');
}
const pct = (n, d) => (d ? ((100 * n) / d).toFixed(1).replace(/\.0$/, '') + '%' : '—');
const time = (ms) =>
  ms == null ? 'Unrecorded' : ms < 1000 ? ms + ' ms' : Number((ms / 1000).toFixed(3)) + ' s';
const value = (x) => (x == null ? 'Unknown' : L.fmt(x));
const moneyUnit = () => (cc === 'LOCAL' ? 'LOCAL units' : cc);
const fraction = (n) =>
  n == null
    ? 'Unknown'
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
    L.money(d.budget, 'Budget');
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
    if (!Object.hasOwn(prefs, qcc)) throw Error('The queue currency is missing from the ledger');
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
  $('reset').textContent = example ? 'Reset example' : 'Restore example';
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
    L.money(settings[cc].budget, 'Call budget');
    const next = L.report(input, settings);
    group = next.groups.find((g) => g.currency === cc);
    record = next;
    const g = group;
    $('export').disabled = false;
    const evaluation = g.roots.every((r) => r.source === 'local_weights');
    set(
      'source',
      (evaluation
        ? 'Local model · ' + count(g.roots.length, 'evaluation')
        : example
          ? 'Sample ledger · ' + count(g.tasks.length, 'report')
          : 'Imported ledger · ' + count(g.tasks.length, 'task')) +
        ' · ' +
        count(g.roots.length, 'charge') +
        (next.groups.length > 1 ? ' · ' + next.groups.length + ' currencies tracked separately' : ''),
    );
    set('unit', moneyUnit());
    $('headline').innerHTML =
      (g.delivered ? (g.per == null ? 'Cost incomplete' : fraction(g.per)) : evaluation ? 'No passes' : 'No deliveries') +
      (g.per == null ? '' : '<small>' + moneyUnit() + '</small>');
    set(
      'formula',
      g.total == null
        ? amount(g.known) + ' ' + moneyUnit() + ' in known costs · ' + count(g.unknown, 'entry', 'entries') + ' with missing costs'
        : g.delivered
          ? amount(g.total) + ' total ÷ ' + count(g.delivered,
              evaluation ? 'passed evaluation' : example ? 'accepted report' : 'accepted delivery',
              evaluation ? 'passed evaluations' : example ? 'accepted reports' : 'accepted deliveries')
          : amount(g.total) + ' ' + moneyUnit() + ' total · No qualifying results',
    );
    const parts = [
      [evaluation ? 'External calls' : 'Calls', g.fee, '#b6efa6'],
      ['Labor', g.human, '#ffca85'],
      ['Tools', g.tool, '#b5d8ff'],
      ['Equipment', g.gpu, '#e4bcfb'],
      ['Credits', -g.credit, '#ffbca2'],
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
            ((k === 'External calls' || k === 'Calls') && g.unbilled.length ? 'incomplete' : amount(v)) +
            '</span>',
        )
        .join('') +
      '</div>';
    const missingMins = g.roots.filter((r) => r.mins == null).length;
    set(
      'labor',
      missingMins
        ? count(missingMins, 'entry', 'entries') + ' missing labor time. Total labor cost is unknown.'
        : value(g.mins) + ' min of labor · ' +
            (g.roots.some((r) => r.human == null)
              ? 'Enter an hourly rate to price it.'
              : amount(g.human) + ' ' + moneyUnit()),
    );
    const warn = [];
    const assumptions = g.roots.filter((r) => r.assumed).length;
    $('assumption').hidden = !assumptions && !missingMins;
    if (assumptions) warn.push(count(assumptions, 'entry', 'entries') + ' with assumed labor time. Labor and equipment costs are estimates.');
    document.querySelector('.overline').textContent = evaluation
      ? 'Estimated cost per passed evaluation'
      : assumptions
        ? 'Estimated cost per accepted delivery'
        : 'Cost per accepted delivery';
    if (evaluation) warn.push('These independent evaluations are test runs. They do not represent customer orders.');
    if (g.external)
      warn.push(count(g.external, 'entry', 'entries') + ' with zero external API fees. Check equipment and labor costs separately.');
    if (g.estimated) warn.push(count(g.estimated, 'entry', 'entries') + ' with estimated, hypothetical or provider-reported fees. Verify these against your bill.');
    if (g.unknown)
      warn.push(
        'Missing ' +
          [...new Set(g.roots.flatMap((r) => r.unknown))].map(k => missingCost[k]).join(', ') +
          '. Unit cost is unavailable until all costs are known.',
      );
    if (g.missingResult.length || g.unallocated.length || g.over.length)
      warn.push('Open Bill check to review flagged entries.');
    if (g.unknownJudgment) warn.push(count(g.unknownJudgment, 'attempt') + ' excluded from passes because acceptance data is incomplete.');
    alertBox('warning', warn.join(' '));
    const stats = [
      [
        evaluation ? 'Evaluations passed' : 'Accepted deliveries',
        g.delivered + ' / ' + g.tasks.length,
        'Pass rate ' + pct(g.delivered, g.tasks.length),
      ],
      ['Retry cost', (g.unknown ? 'Known ' : '') + amount(g.retry), count(g.retries, 'retry', 'retries') + ' incl. labor'],
      [
        evaluation ? 'Failed evaluations' : 'Undelivered work',
        (g.unknown ? 'Known ' : '') + amount(g.undelivered),
        count(g.tasks.length - g.delivered, evaluation ? 'failed evaluation' : 'undelivered task'),
      ],
      [evaluation ? 'Median time to pass' : 'Median delivery time', time(g.p50), 'P95 ' + time(g.p95)],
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
    alertBox('error', e.message + '. Showing the last valid results. Fix the value to recalculate.');
    record = null;
    $('export').disabled = true;
  }
}
function step(r, index) {
  const status =
    r.kind === 'trial'
      ? 'Trial'
      : r.kind === 'refund'
        ? 'Refund'
        : r.kind === 'shared'
          ? 'Shared call'
          : !r.task_id
            ? 'Unmatched'
            : r.unjudged
              ? 'Pending'
              : r.pass
                ? 'Passed'
                : 'Failed';
  const detail = ['Call fee ' + amount(r.fee) + ' (' + labels[r.basis] + ')'];
  if (r.tool) detail.push('Tools ' + amount(r.tool));
  if (r.credit) detail.push('Credit ' + amount(r.credit));
  if (r.mins !== 0n) detail.push('Labor ' + value(r.mins) + ' min at a cost of ' + amount(r.human));
  if (r.ms !== 0) detail.push('Equipment ' + time(r.ms) + ' at a cost of ' + amount(r.gpu));
  if (r.allocated) detail.push('Allocated share ' + amount(r.allocated));
  if (r.split)
    detail.push('Split across ' + r.split.map((x) => esc(x.task_id) + ' ' + amount(x.amount)).join(', '));
  if (r.cap != null) detail.push('Call cap ' + amount(r.cap));
  const meta = [esc(r.run_id), time(r.duration), esc(r.price_date), esc(r.source)]
    .filter(Boolean)
    .join(' · ');
  return (
    '<div class="step"><div class="item"><strong>' +
    (index != null ? (index ? 'Retry ' + index : 'First try') + ' · ' : '') +
    status +
    '</strong><b>' +
    (r.unknown.length ? 'Known ' : '') +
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
        count(t.lines.length, 'attempt') +
        '</strong><span class="tag ' +
        (t.delivered ? '' : 'lost') +
        '">' +
        (t.delivered ? 'Delivered' : t.judged ? 'Undelivered' : 'Pending') +
        '</span><span class="amount">' +
        (t.complete ? '' : 'Known ') +
        amount(t.known) +
        '</span></summary>' +
        t.lines.map(step).join('') +
        '</details>'
      );
    })
    .join('');
  const extra =
    g.other.length && f === 'all'
      ? '<details class="task"><summary><strong>Trials, shared fees and other entries</strong>' +
        count(g.other.length, 'entry', 'entries') +
        '</summary>' +
        g.other.map((r) => step(r, null)).join('') +
        '</details>'
      : '';
  $('attempts').innerHTML =
    (example ? '<p class="small">In the sample IDs, <span lang="zh">报告</span> means “report”.</p>' : '') +
    (html || '<p>No matching tasks. Open Bill check to find unmatched charges.</p>') +
    extra +
    '<p class="small">Retries, rework and undelivered tasks can overlap. The total already includes them. Each shared fee counts once, even when split across tasks.</p>';
  $('more').hidden = list.length <= pageSize;
}
function renderAudit() {
  const g = group,
    rows = [
      ['Invoiced call fees · ' + count(g.booked, 'entry', 'entries'), g.invoice == null ? 'None invoiced' : amount(g.invoice)],
      [
        'Bill minus invoiced fees',
        g.statement == null ? 'No bill entered' : g.delta == null ? 'Some fees are pending' : amount(g.delta),
      ],
      ['Total call caps · ' + count(g.capCount, 'entry', 'entries'), g.cap == null ? 'None specified' : amount(g.cap)],
      ['Caps minus matching charges', g.capDelta == null ? 'Unverified' : amount(g.capDelta)],
      ['Tasks with known outcomes', pct(g.judged, g.tasks.length)],
      ['Deliveries with recorded times', pct(g.timed, g.delivered)],
      [
        'Costliest failed attempt with complete costs',
        g.loss ? amount(g.loss.known) + ' · ' + esc(g.loss.run_id) : 'No qualifying record',
      ],
      ['Known trial costs', amount(g.trial)],
      ['Input / output tokens', g.input_tokens + ' / ' + g.output_tokens],
      ['Total recorded time', time(g.total_ms)],
    ];
  const lists = [
    ['Unmatched or missing an outcome', g.missingResult],
    ['Missing call fee', g.unbilled],
    ['Unallocated', g.unallocated],
    ['Charges above their cap', g.over],
    ['Child records included in parent totals', g.rows.filter((x) => x.parent_id).map((x) => x.run_id)],
  ];
  $('match').innerHTML =
    '<dl>' +
    rows.map(([k, v]) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>').join('') +
    '</dl><h3>Check individual entries</h3><ul><li>' +
    count(duplicates, 'exact duplicate') + ' removed across all inputs.</li>' +
    lists
      .map(
        ([k, v]) =>
          '<li>' +
          k +
          ' · ' +
          v.length +
          (v.length ? ' — ' : '') +
          v.slice(0, 20).map(esc).join(', ') +
          (v.length > 20 ? ' … Export the ledger for the full list.' : '') +
          '</li>',
      )
      .join('') +
    '</ul><p>A cap limits spending. Actual charges can differ. The total includes unallocated fees. If any required rate is missing, the ledger shows only known costs.</p>';
}
function renderPlan() {
  plan = null;
  const q = queue.length && queue[0].currency === cc;
  $('jump').firstChild.textContent = q ? 'Compare costs ' : 'Compare with a paired queue ';
  for (const k of ['budget', 'budgetSlide', 'planRate', 'planSlide']) $(k).disabled = !q;
  $('planRate').value = $('hourly').value;
  $('planSlide').max = $('rate').max;
  $('planSlide').value = $('rate').value;
  set(
    'queueLabel',
    q
      ? (queueExample ? 'Separate sample queue' : 'Imported queue') +
          ' · Uses the hourly rate and acceptance rules above. Budget in ' +
          moneyUnit() +
          '.'
      : 'Import a paired queue in the selected currency to compare strategies. Your ledger stays intact.',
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
        ? ({
            cheap: 'Using the lower-priced route for every task',
            strong: 'Using the higher-priced route for every task',
            escalate: 'Switching routes only after a failure',
          })[plan.best] + ' gives the lowest cost for the full batch.'
        : 'No clear winner. At least two strategies must deliver every task without stopping, and one must cost less than the others.') +
      '</p>' +
      plan.policies
        .map((p) => {
          const win = p.policy === plan.best;
          const stats = [
            ['Accepted deliveries', p.passed.length + ' / ' + p.count],
            ['Total cost', amount(p.total)],
            ['Per delivery', p.per == null ? 'No deliveries' : fraction(p.per)],
            ['Median time', time(p.p50)],
          ];
          return (
            '<div class="task ' +
            (win ? 'winner' : '') +
            '"><div class="panelhead" style="margin:15px 0 0"><h3>' +
            routes[p.policy] +
            '</h3>' +
            (win ? 'Lowest full delivery cost' : '') +
            '</div><div class="metrics">' +
            stats.map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('') +
            '</div><p>Calls ' +
            amount(p.spent) +
            ' + labor ' +
            amount(p.human) +
            '</p>' +
            (p.stop
              ? '<p class="note">' +
                esc(p.stop.run_id) +
                (p.stop.reason === 'over'
                  ? ' exceeded its cap. Replay stopped.'
                  : ' skipped. The cap of ' +
                    amount(p.stop.cap) +
                    ' exceeds the balance of ' +
                    amount(p.stop.before) +
                    '. Replay stopped.') +
                '</p>'
              : '') +
            '<details><summary>Replay details · ' +
            count(p.trace.length, 'call') + '</summary>' +
            p.trace
              .map(
                (x) =>
                  '<p>' +
                  esc(x.run_id) +
                  ' · Balance ' +
                  amount(x.before) +
                  ' · Cap ' +
                  amount(x.cap) +
                  ' · Call fee ' +
                  amount(x.fee) +
                  ' · Labor ' +
                  amount(x.human) +
                  ' · ' +
                  (x.ok ? 'Passed' : 'Failed') +
                  '</p>',
              )
              .join('') +
            '</details></div>'
          );
        })
        .join('');
  } catch (e) {
    set('plans', e.message + '. Check the budget, hourly rate and queue.');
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
  set('dialogTitle', q ? 'Import budget queue' : 'Import ledger');
  set('chooseLabel', q ? 'Choose file' : 'Choose files');
  $('paste').placeholder = q ? demo.queue.split('\n')[0] : 'run_id,task_id,accepted,currency,amount';
  document.querySelector('dialog .aux').textContent = q
    ? 'This replaces only the queue. If the import fails, the previous queue stays in place.'
    : 'A successful import replaces the current ledger. If it fails, the ledger stays intact. Keep exports private. They include your IDs and amounts.';
  set(
    'help',
    q
      ? 'Choose a queue with one cheap and one strong row per task. Enter hourly rate before importing a queue with labor costs.'
      : 'Choose a CSV, JSONL or exported JSON ledger. To match charges with task outcomes, select both files together. They must share run_id values. You can also use individual OpenRouter generation records.',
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
    if (!files.length && !paste) throw Error('Choose a file or paste data first');
    if (
      files.length > 2 ||
      files.reduce((n, f) => n + f.size, 0) + paste.length >
        (files.length === 1 && files[0].name.endsWith('.json') ? 90000000 : 12000000)
    )
      throw Error('Choose up to two files totaling 12 MB or less. Open larger exported JSON ledgers individually (up to 90 MB)');
    const texts = await Promise.all(files.map((x) => x.text()));
    if (token !== reading) return;
    if (paste) texts.push(paste);
    if (texts.length > 2) throw Error('Provide up to two inputs, including pasted data');
    const datasets = texts.map(L.parse);
    const saved = datasets.find((d) => d.settings);
    if (saved && datasets.length !== 1) throw Error('Open the exported ledger by itself');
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
    alertBox('importError', e.message + '. Your data is unchanged. Correct the input and try again.');
  } finally {
    $('load').disabled = false;
  }
}
$('files').onchange = () => set('selected', Array.from($('files').files, file => file.name).join(', '));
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
set('name', LedgerBrand.english);
document.title = LedgerBrand.english;
reset();
