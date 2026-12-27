'use strict';
const $ = (id) => document.getElementById(id);
const methods = { native: '原始提取', rows: '按行', columns: '按栏' };
const EMPTY = { expr: Engine.pattern, split: null, method: 'native', zoom: 1, page: 1 };
let state = { ...EMPTY },
  marking = null,
  activeRecipe = null,
  batch = null,
  running = null,
  loading = false;
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const moduleURL = (s) => URL.createObjectURL(new Blob([bytes(s)], { type: 'text/javascript' }));
const click = (id, handler) => $(id).addEventListener('click', handler);
function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function error(msg = '') {
  $('error').textContent = msg;
  $('error').hidden = !msg;
  if (msg) $('error').scrollIntoView({ block: 'nearest' });
}
function describe(err) {
  if (err.name === 'PasswordException') return '文件有密码，请改用可读取的副本。';
  if (['InvalidPDFException', 'UnknownErrorException', 'FormatError'].includes(err.name))
    return 'PDF 损坏或格式不受支持。请重新导出完整 PDF。';
  return /[\u3400-\u9fff]/.test(err.message) ? err.message : '读取失败，请换一份完整 PDF，或改用命令行。';
}
const statusNames = {
  ok: '已提取',
  no_text: '没有可读文字，请先做 OCR，再打开文字版 PDF。',
  no_match: '未匹配到编号，请设置编号规则。',
  rotated: '编号方向异常，请把页面转正后重新导出。',
};
async function boot() {
  try {
    await import(moduleURL(viewer.modules.pdf));
    pdfjsLib.GlobalWorkerOptions.workerSrc = moduleURL(viewer.modules['pdf.worker']);
    // WebKit disallows a nested file:// blob import. Preload PDF.js's local fallback.
    if (location.protocol === 'file:' && navigator.vendor.includes('Apple'))
      await import(pdfjsLib.GlobalWorkerOptions.workerSrc);
    await example('columns');
  } catch {
    $('loading').hidden = true;
    error('无法加载本地 PDF.js，请保留 vendor 目录并使用较新的浏览器。');
  }
}
class LocalData {
  async fetch({ kind, filename }) {
    if (kind === 'cMapUrl' && Object.hasOwn(viewer.maps, filename)) return bytes(viewer.maps[filename]);
    throw new Error('未内置该字体或图像解码器。');
  }
}
async function openDoc(file) {
  if (file.size > 32 * 1024 * 1024) throw new Error('文件超过 32 MiB，请先拆分。');
  const data = new Uint8Array(await file.arrayBuffer());
  if (!new TextDecoder().decode(data.slice(0, 1024)).includes('%PDF-'))
    throw new Error('文件不是完整的 PDF，请重新选择。');
  const hash = await crypto.subtle.digest('SHA-256', data);
  const sha256 = Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('');
  const task = pdfjsLib.getDocument({
    data,
    verbosity: 0,
    disableWorkerRendering: true,
    useWorkerFetch: false,
    BinaryDataFactory: LocalData,
    isEvalSupported: false,
    useWasm: false,
    maxImageSize: 24000000,
    stopAtErrors: true,
  });
  try {
    const doc = await task.promise;
    if (!doc.numPages || doc.numPages > 200) throw new Error('仅处理 1 至 200 页，请先拆分。');
    doc.inputSha256 = sha256;
    return doc;
  } catch (err) {
    await task.destroy();
    throw err;
  }
}
async function pageData(doc, num, expr, preview) {
  const page = await doc.getPage(num);
  const vp = page.getViewport({ scale: 1 });
  if (
    !(vp.width > 0 && vp.height > 0 && vp.width < 1e6 && vp.height < 1e6) ||
    Math.max(vp.width / vp.height, vp.height / vp.width) > 20
  )
    throw new Error('页面比例异常，请拆页后重试。');
  const content = await page.getTextContent();
  const data = Engine.readPage(vp, content, expr);
  if (!preview) {
    page.cleanup();
    return data;
  }
  const canvas = el('canvas');
  const zoom = Math.min(1800 / vp.width, 2800 / vp.height, 5);
  const viewport = page.getViewport({ scale: zoom });
  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise;
  page.cleanup();
  return { data, canvas, vp, content };
}
async function openFile(file, key = null, num = 1) {
  if (loading || running) {
    error('请等当前文件读取完成，或先取消批处理。');
    return;
  }
  loading = true;
  error();
  $('loading').textContent = '正在本机读取第 ' + num + ' 页…';
  $('loading').hidden = false;
  $('workspace').inert = true;
  $('open').disabled = $('clear').disabled = $('sample').disabled = true;
  let doc;
  try {
    const start = performance.now();
    doc = file ? await openDoc(file) : state.doc;
    const expr = key ? Engine.pattern : state.expr;
    const item = await pageData(doc, num, expr, true);
    if (file && state.doc) await state.doc.loadingTask.destroy();
    state = {
      ...EMPTY,
      ...item,
      expr,
      split: key ? null : state.split,
      doc,
      page: num,
      name: file?.name ?? state.name,
      key,
      synthetic: !!key,
      want: key ? [...examples[key].want] : null,
      elapsed_ms: Math.round(performance.now() - start),
    };
    marking = null;
    const c = $('canvas');
    c.width = item.canvas.width;
    c.height = item.canvas.height;
    c.getContext('2d').drawImage(item.canvas, 0, 0);
    delete state.canvas;
    $('workspace').hidden = false;
    $('file').textContent = (key ? '示例 · ' : '') + state.name;
    $('page').textContent = num + ' / ' + doc.numPages;
    $('back').disabled = num === 1;
    $('next').disabled = num === doc.numPages;
    $('stats').open = $('tools').open = false;
    refresh();
  } catch (e) {
    if (doc && doc !== state.doc) await doc.loadingTask.destroy();
    error(describe(e) + (state.doc ? ' 上一份结果已保留。' : ''));
  } finally {
    loading = false;
    $('loading').hidden = true;
    $('empty').hidden = !!state.doc;
    $('workspace').inert = false;
    $('open').disabled = $('clear').disabled = $('sample').disabled = false;
  }
}
function example(key) {
  return openFile(new File([bytes(examples[key].data)], key + '.pdf'), key);
}

function inspect() {
  const { data, split, want, method } = state;
  const observed = Object.keys(methods).map((id) => {
    const tokens = Engine.ids(Engine.arrange(data, id, split));
    return { id, tokens, status: data.status, ...Engine.grade(tokens, data.status === 'rotated' ? null : want) };
  });
  state.observed = observed;
  state.ordered = Engine.arrange(data, method, split);
  state.score = observed.find((x) => x.id === method);
  state.best = observed.find((x) => x.exact && x.id !== 'native' && x.status === 'ok');
  state.focus = state.score.first ? state.score.first - 1 : 0;
}
function refresh() {
  inspect();
  const { data, observed, method, score, want, key, best } = state;
  const valid = data.status === 'ok';
  const show = valid && marking === null;
  $('goal').textContent = !want
    ? '未提供答案 · 只看分歧'
    : key
      ? key === 'pairs'
        ? '逐行配对'
        : key === 'scan'
          ? '从上到下'
          : '先读左栏，再读右栏'
      : '参考答案共 ' + want.length + ' 项';
  for (const id in methods) {
    $(id).setAttribute('aria-pressed', method === id);
    $(id).disabled = !show;
  }
  $('insight').hidden = marking !== null;
  $('insight').classList.toggle('warn', !valid || score.exact === false);
  $('locate').hidden = !score.first || !valid;
  $('recommend').hidden = !best || (!!score.exact && method !== 'native');
  if (best) $('recommend').textContent = methods[best.id] + '可完全吻合 →';
  let title, reason;
  if (!valid) {
    title =
      data.status === 'no_text'
        ? '这页需要文字层'
        : data.status === 'rotated'
          ? '请检查页面方向'
          : '没有找到编号';
    reason = statusNames[data.status];
  } else if (!want) {
    const variations = new Set(observed.map((x) => JSON.stringify(x.tokens))).size;
    title =
      '提取到 ' +
      score.tokens.length +
      ' 项，' +
      (variations > 1 ? '有 ' + variations + ' 种顺序' : '三种读法一致');
    reason = '请按原件点选目标顺序，或粘贴逐行编号后核对。';
  } else if (score.exact) {
    title = '✓ ' + want.length + ' 项全部吻合';
    reason =
      method === 'native'
        ? '原始提取顺序在本页正确。原始顺序因解析器而异。'
        : '本页无需调整。下一份请先核对版式和阅读方向。';
  } else {
    const i = score.first - 1;
    title = (score.complete ? '编号找齐' : '数量或内容不符') + '，第 ' + (i + 1) + ' 位起不同';
    reason =
      '读到 ' +
      (score.tokens[i] ?? '空位') +
      '，需要 ' +
      (want[i] ?? '空位') +
      '。预计至少编辑 ' +
      score.distance +
      ' 次。';
  }
  $('quick').hidden = marking !== null;
  $('quick').textContent =
    data.status === 'no_match' ? '未找到编号，设置规则' :
    !valid ? title + ' ↓' :
    !want ? score.tokens.length + ' 项，点选顺序' :
    !score.exact && best ? '第 ' + score.first + ' 位不同，试试' + methods[best.id] :
    score.exact ? want.length + ' 项吻合，查看结果 ↓' :
    '第 ' + score.first + ' 位不同，定位首错';
  $('verdict').textContent = title;
  $('reason').textContent = reason;
  $('mark').disabled = !show;
  $('edit').disabled = $('rule').disabled = marking !== null;
  $('marking').hidden = marking === null;
  $('scroll').hidden = !valid;
  $('stats').hidden = !show;
  $('tools').hidden = !!marking;
  paintTools();
  $('save').disabled = !show || !score.exact || method === 'native' || !!running;
  $('csv').disabled = !show;
  $('json').disabled = marking !== null;
  $('scope').textContent = !valid
    ? '可下载 JSON 查看原因。'
    : !score.exact
      ? '按行或按栏吻合后，即可保存配方。'
      : method === 'native'
        ? '请切换到吻合的按行或按栏方法，再保存跨工具配方。'
        : '配方仅保存编号规则与读法，适用于相同阅读约定。';
  const detail = $('detail');
  detail.replaceChildren();
  if (want && valid) {
    const d = Object.entries(score.duplicates)
      .map(([v, n]) => v + ' × ' + n)
      .join('、');
    for (const line of [
      '遗漏 ' + score.missing.length + ' 项 ' + score.missing.join('、'),
      '多出 ' + score.extra.length + ' 项 ' + score.extra.join('、'),
      '实际重复编号（含预期重复） ' + (d || '无'),
      '不同位置 ' + score.misplaced + ' 处。每次编辑指插入、删除或替换一个编号。',
    ])
      detail.append(el('p', line));
  }
  for (const x of observed) {
    detail.append(
      el(
        'p',
        methods[x.id] +
          ' · ' +
          (!want ? x.tokens.length + ' 项' : x.exact ? '吻合' : '第 ' + x.first + ' 位起不同') +
          '　' +
          x.tokens.slice(0, 4).join(' → ') +
          (x.tokens.length > 4 ? ' …' : ''),
      ),
    );
  }
  detail.append(
    el('p', '使用 PDF.js ' + viewer.version + '。拖动「需要读到」一列可调整答案，也可点「编辑答案」。'),
  );
  paintList();
  paintMarks();
}
function paintList() {
  const { score, want } = state;
  const target = marking?.map((b) => b.id) ?? want;
  const table = $('list');
  table.replaceChildren();
  $('wantTitle').textContent = marking ? '已点选' : '需要读到';
  if (marking) {
    $('marked').textContent =
      '已选 ' + marking.length + ' 项' + (marking.length ? ' · 最近为 ' + marking.at(-1).id : '');
    $('undo').disabled = $('finish').disabled = !marking.length;
  }
  let dragFrom = null;
  for (let i = 0; i < Math.max(score.tokens.length, target?.length || 0); i++) {
    const row = el('tr');
    if (target && !marking && score.tokens[i] !== target[i]) row.className = 'wrong';
    row.append(el('td', String(i + 1)));
    const cell = el('td'),
      button = el('button', score.tokens[i] ?? '—');
    button.disabled = !score.tokens[i];
    button.onclick = () => (marking ? addMark(state.ordered[i]) : locate(i));
    cell.append(button);
    const goal = el('td', target?.[i] ?? '—');
    if (target?.[i] && !marking) {
      goal.draggable = true;
      goal.ondragstart = (e) => {
        dragFrom = i;
        e.dataTransfer.setData('text/plain', String(i));
      };
      goal.ondragover = (e) => {
        if (dragFrom !== null) {
          e.preventDefault();
          goal.classList.add('over');
        }
      };
      goal.ondragleave = () => goal.classList.remove('over');
      goal.ondragend = () => {
        dragFrom = null;
      };
      goal.ondrop = (e) => {
        if (dragFrom === null) return;
        e.preventDefault();
        state.key = null;
        target.splice(i, 0, target.splice(dragFrom, 1)[0]);
        refresh();
      };
    }
    row.append(cell, goal);
    table.append(row);
  }
  $('scroll').scrollTop = 0;
}
function locate(i) {
  state.focus = i;
  paintMarks();
  const tr = $('list').children[i];
  if (tr) $('scroll').scrollTop = Math.max(0, tr.offsetTop - $('list').offsetTop - 45);
  const node = $('marks').querySelector('.actual') ?? $('marks').querySelector('.needed');
  if (node) {
    node.focus({ preventScroll: true });
    node.scrollIntoView({ block: 'center', inline: 'nearest' });
  } else {
    $('scroll').focus({ preventScroll: true });
    $('scroll').scrollIntoView({ block: 'center' });
  }
}
function addMark(box) {
  if (marking.length >= 500) return;
  marking.push(box);
  paintList();
  paintMarks();
  const current = $('marks').children[box.index];
  current?.focus({ preventScroll: true });
}
function paintMarks() {
  const { data, ordered, want, focus, zoom } = state;
  const { width: w, height: h } = data;
  const svg = $('line'),
    marks = $('marks');
  $('sheet').style.width = zoom * 100 + '%';
  $('scale').textContent = Math.round(zoom * 100) + '%';
  $('minus').disabled = zoom <= 1;
  $('plus').disabled = zoom >= 3;
  svg.replaceChildren();
  marks.replaceChildren();
  marks.classList.toggle('picking', !!marking);
  if (data.status !== 'ok') {
    $('legend').textContent = '原页预览';
    return;
  }
  const current = ordered[focus];
  let wanted = null;
  if (want?.[focus] && current?.id !== want[focus]) {
    const index = want.slice(0, focus).filter((v) => v === want[focus]).length;
    wanted = ordered.filter((v) => v.id === want[focus])[index];
  }
  for (const box of data.boxes) {
    const i = ordered.indexOf(box),
      b = el('button', null, 'mark');
    const numbers = marking?.flatMap((m, j) => (m.index === box.index ? [j + 1] : []));
    const tag = marking ? (numbers.length ? numbers.at(-1) : '+') : i + 1;
    if (box.x / w < 0.088) b.classList.add('inset');
    if (!marking && box === current) b.classList.add(wanted ? 'actual' : 'needed');
    if (!marking && box === wanted) b.classList.add('needed');
    if (numbers?.length) b.classList.add('needed');
    b.style.left = ((box.x - 3) * 100) / w + '%';
    b.style.top = ((box.y - 0.25 * box.h) * 100) / h + '%';
    b.style.width = ((box.w + 6) * 100) / w + '%';
    b.style.height = (box.h * 150) / h + '%';
    b.setAttribute('aria-label', (marking ? '点选 ' : '位置 ' + (i + 1) + ' ') + box.id);
    if (data.boxes.length <= 80 && box.h / h > 0.015) b.append(el('span', tag));
    b.onclick = () => (marking ? addMark(box) : locate(i));
    marks.append(b);
  }
  for (const [i, tr] of Array.from($('list').children).entries())
    tr.classList.toggle('here', !marking && i === focus);
  const legend = $('legend');
  legend.replaceChildren();
  if (marking) legend.textContent = '依次点选 · 已选 ' + marking.length + ' 项';
  else if (current && wanted) {
    legend.append(el('b', '实际 ' + current.id), ' → ', el('span', '需要 ' + wanted.id));
    svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    const left = current.x < wanted.x;
    const same = Math.abs(current.x - wanted.x) < 0.2 * w;
    const x1 = current.x + (left || same ? current.w + 4 : -4),
      y1 = current.y + current.h / 2;
    const x2 = wanted.x + (!left || same ? wanted.w + 4 : -4),
      y2 = wanted.y + wanted.h / 2;
    const xm = same ? Math.min(w - 8, Math.max(x1, x2) + 0.09 * w) : (x1 + x2) / 2;
    for (const wide of [true, false]) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute(
        'd',
        'M' + x1 + ' ' + y1 + ' C' + xm + ' ' + y1 + ' ' + xm + ' ' + y2 + ' ' + x2 + ' ' + y2,
      );
      path.setAttribute('stroke-width', wide ? 14 : 2.2);
      path.setAttribute('stroke', wide ? 'transparent' : '#b44816');
      if (!wide) path.setAttribute('stroke-dasharray', '5 3');
      path.onclick = () => locate(focus);
      svg.append(path);
    }
  } else if (want && want[focus] !== current?.id) {
    legend.textContent = '第 ' + (focus + 1) + ' 位 · 读到 ' + (current?.id ?? '空位') +
      '，需要 ' + (want[focus] ?? '空位') + (want[focus] ? '。原页未找到对应编号。' : '。');
  } else legend.textContent = '数字为实际读取位置 · 点击可定位';
}
function sameReport(r) {
  return (
    r?.schema_version === 1 &&
    r.project_id === 'A01' &&
    r.sha256 === state.doc.inputSha256 &&
    r.page === state.page &&
    r.pattern === state.expr &&
    r.split === state.split &&
    Array.isArray(r.observed) &&
    r.observed.length <= 12 &&
    r.observed.every(
      (x) =>
        typeof x.id === 'string' &&
        typeof x.status === 'string' &&
        Array.isArray(x.tokens) &&
        x.tokens.length <= 500 &&
        x.tokens.every((t) => typeof t === 'string' && t.length <= 128),
    )
  );
}
function paintTools() {
  const report = state.tools ?? toolResults,
    list = $('toolList');
  list.replaceChildren();
  $('importHint').textContent = '';
  if (!sameReport(report)) {
    $('toolSource').textContent = '本页还没有其他解析器的结果。';
    return;
  }
  $('toolSource').textContent =
    (state.tools ? '已导入本机试跑' : '随附试跑记录') + ' · ' + report.date + '。按当前答案重新核对。';
  for (const x of report.observed.filter((x) => !(x.id in methods))) {
    const score = Engine.grade(x.tokens, state.want);
    const line = el('details');
    const result =
      x.status !== 'ok'
        ? x.status === 'not_installed'
          ? '未安装'
          : '无法提取'
        : !state.want
          ? x.tokens.length + ' 项'
          : score.exact
            ? '全部吻合'
            : '第 ' + score.first + ' 位起不同';
    line.append(el('summary', x.id + ' · ' + result));
    line.append(el('p', '版本 ' + (x.version ?? '未知') + ' · ' + x.elapsed_ms + ' ms'));
    if (x.tokens.length) line.append(el('p', x.tokens.join(' → ')));
    list.append(line);
  }
  list.append(el('p', '耗时含首次导入或进程启动。pdfplumber 与 pdfminer.six 共享底层解析。', 'note'));
}
click('importTools', () => $('toolFile').click());
$('toolFile').onchange = async (e) => {
  const [file] = e.target.files;
  e.target.value = '';
  if (!file) return;
  try {
    if (file.size > 5 * 1024 * 1024) throw new Error();
    const r = JSON.parse(await file.text());
    if (!sameReport(r)) throw new Error();
    state.tools = r;
    paintTools();
    $('importHint').textContent = '已核对文件、页码与规则。';
  } catch {
    $('importHint').textContent = '报告不匹配。请核对 PDF、页码与编号规则，重新导出。';
  }
};
function currentRecipe() {
  return Engine.recipe({ schema_version: 1, method: state.method, pattern: state.expr, split: state.split });
}
function download(name, body, type = 'application/json') {
  const a = el('a');
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([typeof body === 'string' ? body : JSON.stringify(body, null, 2) + '\n'], { type }),
  );
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function csv(name, rows) {
  const quote = (value) => {
    const text = String(value ?? '');
    return '"' + (/^\s*[=+@-]|^[\r\t]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"';
  };
  download(
    name,
    '\ufeff' + rows.map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n',
    'text/csv;charset=utf-8',
  );
}
function savePage() {
  const { name, page, observed, score, method, want, synthetic, elapsed_ms } = state;
  download('comparison.json', {
    schema_version: 1,
    project_id: 'A01',
    file: name,
    page,
    sha256: state.doc.inputSha256,
    engine: 'PDF.js ' + viewer.version,
    case_id: state.doc.inputSha256.slice(0, 16) + '-' + page,
    cost: { external_calls: 0, price_cents: null },
    limitations: ['one page only', 'no OCR', 'template transfer unverified'],
    input_kind: synthetic ? 'synthetic_pdf' : 'provided_pdf',
    evidence_kind: 'local_execution',
    config: currentRecipe(),
    observed,
    expected: want,
    method,
    elapsed_ms,
    outcome: score.status !== 'ok' ? 'review' : !want ? 'unscored' : score.exact ? 'match' : 'review',
    selected: score.exact && method !== 'native' && score.status === 'ok' ? currentRecipe() : null,
  });
}
function useRecipe(r) {
  activeRecipe = r;
  $('batchHint').textContent = r
    ? '已载入 · ' +
      methods[r.method] +
      ' · ' +
      r.pattern +
      (r.split != null ? ' · 分栏 ' + (r.split * 100).toFixed(1) + '%' : '') +
      '。逐页提取，不自动判定正确。' +
      (r.method === 'native' ? ' 原始提取在不同解析器中可能不同。' : '')
    : '先核对一页并保存配方，或导入已有的 recipe.json。';
  $('many').disabled = $('folder').disabled = !r;
  batch = null;
  $('events').replaceChildren();
  $('progress').textContent = '';
  $('batchResults').hidden = true;
}
async function processFiles(files) {
  if (!activeRecipe || running || loading) return;
  const list = [...files].filter((f) => /\.pdf$/i.test(f.name));
  if (!list.length || list.length > 100) {
    $('progress').textContent = '请一次选择 1 至 100 份 PDF。';
    return;
  }
  error();
  useRecipe(activeRecipe);
  const config = activeRecipe;
  batch = {
    schema_version: 1,
    engine: 'PDF.js ' + viewer.version,
    recipe: config,
    scored: false,
    requested: list.length,
    files: [],
    cancelled: false,
  };
  running = batch;
  for (const id of ['folder', 'many', 'load', 'clear', 'save', 'open', 'sample']) $(id).disabled = true;
  $('stop').hidden = false;
  let review = 0,
    total = 0;
  try {
    for (const [i, file] of list.entries()) {
      if (batch.cancelled) break;
      const item = { index: i + 1, file: file.name, status: 'ok', pages: [] };
      let doc;
      try {
        $('progress').textContent = '正在打开第 ' + (i + 1) + ' / ' + list.length + ' 份';
        doc = await openDoc(file);
        for (let page = 1; page <= doc.numPages; page++) {
          if (batch.cancelled) {
            item.status = 'cancelled';
            break;
          }
          $('progress').textContent =
            '第 ' + (i + 1) + ' / ' + list.length + ' 份 · 第 ' + page + ' / ' + doc.numPages + ' 页';
          try {
            const data = await pageData(doc, page, config.pattern, false);
            const tokens =
              data.status === 'ok' ? Engine.ids(Engine.arrange(data, config.method, config.split)) : [];
            total += tokens.length;
            if (total > 100000) {
              batch.cancelled = true;
              throw new Error('本批超过 10 万项，请分批处理。');
            }
            item.pages.push({ page, status: data.status, tokens });
            if (data.status !== 'ok') item.status = 'review';
          } catch (e) {
            item.pages.push({ page, status: 'error', message: describe(e), tokens: [] });
            item.status = 'review';
          }
          await new Promise((resolve) => setTimeout(resolve, 0));
        }
      } catch (e) {
        item.status = 'error';
        item.message = describe(e);
      } finally {
        if (doc) await doc.loadingTask.destroy().catch(() => {});
      }
      batch.files.push(item);
      if (item.status !== 'ok') review++;
      const issues = item.pages.filter((p) => p.status !== 'ok');
      const msg =
        item.message ??
        (item.status === 'cancelled'
          ? '已取消'
          : issues.length
            ? '第 ' +
              issues[0].page +
              ' 页 ' +
              (issues[0].message || statusNames[issues[0].status]) +
              ' 共 ' +
              issues.length +
              ' 页需复查。'
            : '提取 ' + item.pages.length + ' 页');
      $('events').append(el('li', file.name + ' · ' + msg));
    }
  } finally {
    $('progress').textContent =
      (batch.cancelled ? '已取消，保留现有结果。' : '') +
      '已处理 ' +
      batch.files.length +
      ' / ' +
      list.length +
      ' 份，' +
      review +
      ' 份需复查。未与答案核对。';
    running = null;
    for (const id of ['folder', 'many', 'load', 'clear', 'open', 'sample']) $(id).disabled = false;
    if (state.doc)
      $('save').disabled =
        !state.score.exact || state.method === 'native' || state.data.status !== 'ok' || !!marking;
    $('stop').hidden = true;
    $('batchResults').hidden = !batch.files.length;
  }
}
click('batchCSV', () => {
  const rows = [['index', 'file', 'page', 'position', 'id', 'status']];
  for (const f of batch.files) {
    if (!f.pages.length) rows.push([f.index, f.file, null, null, null, f.status]);
    for (const p of f.pages) {
      if (!p.tokens.length) rows.push([f.index, f.file, p.page, null, null, p.status]);
      p.tokens.forEach((id, i) => rows.push([f.index, f.file, p.page, i + 1, id, p.status]));
    }
  }
  csv('batch.csv', rows);
});
click('batchJSON', () => download('batch.json', batch));
click('stop', () => {
  if (running) {
    running.cancelled = true;
    $('progress').textContent = '将在当前页结束后停止…';
  }
});
click('quick', () => {
  if (!state.doc || loading || marking) return;
  if (state.data.status === 'no_match') return $('rule').click();
  if (state.data.status === 'ok') {
    if (!state.want) return $('mark').click();
    if (!state.score.exact && state.best) return $('recommend').click();
    if (state.score.first) return $('locate').click();
  }
  $('insight').focus();
  $('insight').scrollIntoView({ block: 'center' });
});
click('goBatch', () => {
  $('batch').focus();
  $('batch').scrollIntoView({ block: 'start' });
});
for (const [id, input] of Object.entries({
  choose: 'pdfFile',
  open: 'pdfFile',
  load: 'recipe',
  folder: 'dir',
  many: 'pdfs',
}))
  click(id, () => $(input).click());
for (const id of ['dir', 'pdfs', 'pdfFile', 'recipe'])
  $(id).onchange = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    if (id === 'pdfFile') await openFile(files[0]);
    else if (id === 'recipe') {
      try {
        if (files[0].size > 8192) throw new Error('配方大于 8 KiB，请检查文件。');
        useRecipe(Engine.recipe(JSON.parse(await files[0].text())));
      } catch (e) {
        $('progress').textContent =
          '导入失败，现有配方未改变。' +
          (/[\u3400-\u9fff]/.test(e.message) ? e.message : '请选择 JSON 配方。');
      }
    } else await processFiles(files);
  };
click('save', () => {
  const r = currentRecipe();
  useRecipe(r);
  download('recipe.json', r);
  $('scope').textContent = '已载入下方批处理区。可直接选择下一批文件。';
});
click('json', savePage);
click('csv', () => {
  const rows = [['page', 'position', 'id', 'expected']];
  for (let i = 0; i < Math.max(state.ordered.length, state.want?.length || 0); i++)
    rows.push([state.page, i + 1, state.ordered[i]?.id, state.want?.[i]]);
  csv('page.csv', rows);
});
click('clear', async () => {
  const doc = state.doc;
  state = { ...EMPTY };
  marking = null;
  useRecipe(null);
  error();
  for (const id of [
    'goal',
    'legend',
    'file',
    'list',
    'marks',
    'line',
    'hints',
    'detail',
    'reason',
    'verdict',
    'marked',
    'editError',
    'ruleError',
    'toolList',
    'toolSource',
    'importHint',
  ])
    $(id).replaceChildren();
  for (const id of ['answer', 'pattern', 'example', 'split']) $(id).value = '';
  $('canvas').width = 0;
  $('quick').hidden = true;
  $('workspace').hidden = true;
  $('empty').hidden = false;
  $('choose').focus();
  if (doc) await doc.loadingTask.destroy();
});
$('sample').onchange = (e) => {
  const key = e.target.value;
  e.target.value = '';
  if (key) example(key);
};
click('back', () => openFile(null, null, state.page - 1));
click('next', () => openFile(null, null, state.page + 1));
for (const [id, delta] of Object.entries({ minus: -0.5, plus: 0.5, scale: 0 }))
  click(id, () => {
    state.zoom = delta ? Math.max(1, Math.min(3, state.zoom + delta)) : 1;
    paintMarks();
  });
for (const id in methods)
  click(id, () => {
    state.method = id;
    refresh();
  });
click('recommend', () => {
  const quick = document.activeElement === $('quick');
  state.method = state.best.id;
  refresh();
  if (!quick) $(state.method).focus({ preventScroll: true });
});
click('locate', () => locate(state.score.first - 1));
click('mark', () => {
  marking = [];
  refresh();
  $('marks').firstElementChild?.focus();
});
click('undo', () => {
  marking.pop();
  paintList();
  paintMarks();
});
click('abort', () => {
  marking = null;
  refresh();
  $('mark').focus();
});
click('finish', () => {
  state.want = Engine.ids(marking);
  state.key = null;
  marking = null;
  refresh();
  $('edit').focus();
});
click('edit', () => {
  $('answer').value = (state.want ?? []).join('\n');
  $('editError').textContent = '';
  $('editor').showModal();
});
click('compare', () => {
  try {
    const ids = $('answer')
      .value.split(/\r?\n/)
      .map((t) => t.trim())
      .filter(Boolean);
    state.want = Engine.verify(ids, state.expr);
    state.key = null;
    $('editor').close();
    refresh();
  } catch (e) {
    $('editError').textContent = e.message;
  }
});
click('forget', () => {
  state.want = null;
  state.key = null;
  $('editor').close();
  refresh();
});
click('rule', () => {
  $('pattern').value = state.expr;
  $('split').value = state.split == null ? '' : state.split * 100;
  $('ruleError').textContent = '';
  $('example').value = '';
  $('hints').textContent = '本页文字样例　' + (state.data.snippets.join(' · ') || '无可读文字');
  $('ruleDialog').showModal();
});
click('reset', () => {
  $('pattern').value = Engine.pattern;
  $('split').value = '';
});
click('build', () => {
  const id = $('example').value.trim();
  if (!/^[\p{L}0-9_\-]+$/u.test(id) || !/[0-9]/.test(id)) {
    $('ruleError').textContent = '请输入带数字的编号，仅限文字、数字、短横线或下划线。';
    return;
  }
  $('pattern').value = id.replace(/[0-9]+/g, (n) => '[0-9]{' + n.length + '}');
  $('ruleError').textContent = '';
});
click('applyRule', () => {
  try {
    const expr = $('pattern').value.trim(),
      split = $('split').value === '' ? null : $('split').valueAsNumber / 100;
    if (!$('split').checkValidity()) throw new Error('分栏线应在 0% 和 100% 之间。');
    Engine.recipe({ schema_version: 1, method: state.method, pattern: expr, split });
    const data = Engine.readPage(state.vp, state.content, expr);
    if (expr !== state.expr) {
      state.want = null;
      state.key = null;
    }
    Object.assign(state, { data, expr, split });
    $('ruleDialog').close();
    refresh();
  } catch (e) {
    $('ruleError').textContent = describe(e);
  }
});
document.querySelectorAll('[data-close]').forEach((b) => (b.onclick = () => b.closest('dialog').close()));
window.addEventListener('dragover', (e) => {
  if (!e.dataTransfer.types.includes('Files')) return;
  e.preventDefault();
  $('drag').hidden = false;
});
window.addEventListener('dragleave', (e) => {
  if (!e.relatedTarget) $('drag').hidden = true;
});
window.addEventListener('drop', (e) => {
  $('drag').hidden = true;
  if (!e.dataTransfer.files.length) return;
  e.preventDefault();
  if (document.querySelector('dialog[open]')) return;
  if (e.dataTransfer.files.length !== 1) {
    error('请拖入一份 PDF。批量处理请使用下方的文件夹入口。');
    return;
  }
  openFile(e.dataTransfer.files[0]);
});
useRecipe(null);
boot();
