'use strict';
const $ = (id) => document.getElementById(id);
const methods = { native: 'PDF order', rows: 'Rows', columns: 'Columns' };
const countOf = (n, one) => n + ' ' + one + (n === 1 ? '' : 's');
const idsOf = n => countOf(n, 'ID');
const messages = {
  "\u7f16\u53f7\u89c4\u5219\u65e0\u6548\u3002\u8bf7\u7528\u5b57\u7b26\u7ec4\u548c\u7b80\u5355\u91cd\u590d\uff0c\u5982 ZX[0-9]{5}\uff0c\u6bcf\u4e2a\u5206\u652f\u6700\u591a\u4e00\u5904\u53d8\u957f\u91cd\u590d\u3002": "Invalid ID pattern. Try ZX[0-9]{5}. Use at most one variable-length repeat per alternative.",
  "\u7b54\u6848\u9700\u6709 1 \u81f3 500 \u4e2a\u7b26\u5408\u89c4\u5219\u7684\u7f16\u53f7\uff0c\u6bcf\u884c\u4e00\u4e2a\uff0c\u4fdd\u7559\u91cd\u590d\u9879\u3002": "Enter 1 to 500 IDs that match the pattern, one per line. Keep duplicates.",
  "\u4e0d\u652f\u6301\u7684\u8bfb\u53d6\u65b9\u6cd5\u3002": "Choose PDF order, rows or columns.",
  "\u8bf7\u63d0\u4f9b\u6709\u6548\u7b54\u6848\u3002": "Check the expected IDs and try again.",
  "\u9700\u8981\u7248\u672c 1 \u7684\u914d\u65b9\u3002\u5206\u680f\u4f4d\u7f6e\u5e94\u5728 0 \u548c 1 \u4e4b\u95f4\u3002": "Use a version 1 recipe. If set, the column split must be greater than 0 and less than 1.",
  "\u6587\u672c\u7247\u6bb5\u8d85\u8fc7 4096 \u5b57\u7b26\uff0c\u8bf7\u5148\u91cd\u65b0\u5bfc\u51fa PDF\u3002": "A text block exceeds 4,096 characters. Export a fresh copy of the PDF.",
  "\u672c\u9875\u8d85\u8fc7 500 \u4e2a\u7f16\u53f7\u6216\u5355\u4e2a\u7f16\u53f7\u8d85\u8fc7 128 \u5b57\u7b26\uff0c\u8bf7\u6536\u7d27\u89c4\u5219\u3002": "Narrow the pattern to at most 500 IDs per page and 128 characters per ID.",
  "\u6587\u4ef6\u6709\u5bc6\u7801\uff0c\u8bf7\u6539\u7528\u53ef\u8bfb\u53d6\u7684\u526f\u672c\u3002": "This PDF requires a password. Choose an unlocked copy.",
  "PDF \u635f\u574f\u6216\u683c\u5f0f\u4e0d\u53d7\u652f\u6301\u3002\u8bf7\u91cd\u65b0\u5bfc\u51fa\u5b8c\u6574 PDF\u3002": "The PDF is damaged or uses an unsupported format. Export a complete copy and try again.",
  "\u8bfb\u53d6\u5931\u8d25\uff0c\u8bf7\u6362\u4e00\u4efd\u5b8c\u6574 PDF\uff0c\u6216\u6539\u7528\u547d\u4ee4\u884c\u3002": "Unable to read this PDF. Try a complete copy or the command-line tool.",
  "\u672a\u5185\u7f6e\u8be5\u5b57\u4f53\u6216\u56fe\u50cf\u89e3\u7801\u5668\u3002": "This reader lacks a required font or image decoder. Try another copy.",
  "\u6587\u4ef6\u8d85\u8fc7 32 MiB\uff0c\u8bf7\u5148\u62c6\u5206\u3002": "This PDF exceeds 32 MiB. Split it into smaller files first.",
  "\u6587\u4ef6\u4e0d\u662f\u5b8c\u6574\u7684 PDF\uff0c\u8bf7\u91cd\u65b0\u9009\u62e9\u3002": "Choose a complete PDF file.",
  "\u4ec5\u5904\u7406 1 \u81f3 200 \u9875\uff0c\u8bf7\u5148\u62c6\u5206\u3002": "Choose a PDF with 1 to 200 pages. Split longer files first.",
  "\u9875\u9762\u6bd4\u4f8b\u5f02\u5e38\uff0c\u8bf7\u62c6\u9875\u540e\u91cd\u8bd5\u3002": "Unsupported page dimensions. Split the page and try again.",
  "\u672c\u6279\u8d85\u8fc7 10 \u4e07\u9879\uff0c\u8bf7\u5206\u6279\u5904\u7406\u3002": "This batch exceeds 100,000 IDs. Try smaller batches.",
  "\u914d\u65b9\u5927\u4e8e 8 KiB\uff0c\u8bf7\u68c0\u67e5\u6587\u4ef6\u3002": "The recipe exceeds 8 KiB. Check the file and try again.",
  "\u5206\u680f\u7ebf\u5e94\u5728 0% \u548c 100% \u4e4b\u95f4\u3002": "Set the column split between 0.01% and 99.99%."
};
function messageFor(key, fallback = 'Unable to read this PDF. Choose a complete copy and try again.') {
  return Object.hasOwn(messages, key) ? messages[key] : fallback;
}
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
  ok: 'Extracted',
  no_text: 'Run optical character recognition (OCR) first, then open the PDF with selectable text.',
  no_match: 'Set an ID pattern that matches this page.',
  rotated: 'Rotate the page until the IDs read horizontally, then export it again.',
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
    error('Unable to load PDF.js. Keep the full collection folder together and use a recent browser.');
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
    error('Wait for the current file to open or cancel the batch first.');
    return;
  }
  loading = true;
  error();
  $('loading').textContent = 'Reading page ' + num + ' on this device…';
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
    $('file').textContent = (key ? 'Sample · ' : '') + state.name;
    $('page').textContent = num + ' / ' + doc.numPages;
    $('back').disabled = num === 1;
    $('next').disabled = num === doc.numPages;
    $('stats').open = $('tools').open = false;
    refresh();
  } catch (e) {
    if (doc && doc !== state.doc) await doc.loadingTask.destroy();
    error(messageFor(describe(e)) + (state.doc ? ' Your previous result is still available.' : ''));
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
    ? 'No expected list yet'
    : key
      ? key === 'pairs'
        ? 'Read across each row'
        : key === 'scan'
          ? 'Read from top to bottom'
          : 'Read down the left column first'
      : 'Expected · ' + idsOf(want.length);
  for (const id in methods) {
    $(id).setAttribute('aria-pressed', method === id);
    $(id).disabled = !show;
  }
  $('insight').hidden = marking !== null;
  $('insight').classList.toggle('warn', !valid || score.exact === false);
  $('locate').hidden = !score.first || !valid;
  $('recommend').hidden = !best || (!!score.exact && method !== 'native');
  if (best) $('recommend').textContent = 'Use ' + methods[best.id].toLowerCase() + ' for a match →';
  let title, reason;
  if (!valid) {
    title =
      data.status === 'no_text'
        ? 'This page needs a text layer'
        : data.status === 'rotated'
          ? 'Check the page orientation'
          : 'No matching IDs';
    reason = statusNames[data.status];
  } else if (!want) {
    const variations = new Set(observed.map((x) => JSON.stringify(x.tokens))).size;
    title =
      idsOf(score.tokens.length) + ' found · ' +
      (variations > 1 ? variations + ' distinct orders' : 'All three methods agree');
    reason = 'Select the IDs in the expected order on the page, or choose “Edit list” and paste one ID per line.';
  } else if (score.exact) {
    title = '✓ ' + (want.length === 1 ? '1 ID matches' : 'All ' + idsOf(want.length) + ' match');
    reason =
      method === 'native'
        ? 'PDF order matches this page. Other readers may extract the IDs in a different order.'
        : 'This page matches the expected list. Check the layout and reading direction on the next file.';
  } else {
    const i = score.first - 1;
    title = (score.complete ? 'All IDs found' : 'Missing or extra IDs') + ' · First mismatch at position ' + (i + 1);
    reason =
      'Found ' + (score.tokens[i] ?? 'a blank') +
      ', expected ' + (want[i] ?? 'a blank') + '. At least ' +
      countOf(score.distance, 'edit') + ' needed.';
  }
  $('quick').hidden = marking !== null;
  $('quick').textContent =
    data.status === 'no_match' ? 'No IDs · Set pattern' :
    !valid ? title + ' ↓' :
    !want ? 'Select ' + idsOf(score.tokens.length) + ' in order' :
    !score.exact && best ? 'Mismatch at ' + score.first + ' · Try ' + methods[best.id].toLowerCase() :
    score.exact ? 'Match · View ' + idsOf(want.length) + ' ↓' :
    'Find mismatch at ' + score.first;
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
    ? 'Export JSON for details.'
    : !score.exact
      ? 'Save a recipe when the row or column order matches your list.'
      : method === 'native'
        ? 'To save a recipe, switch to a row or column order that matches your list.'
        : 'A recipe saves the ID pattern, reading method and column split. Use it with files that follow the same order.';
  const detail = $('detail');
  detail.replaceChildren();
  if (want && valid) {
    const d = Object.entries(score.duplicates)
      .map(([v, n]) => v + ' × ' + n)
      .join(', ');
    for (const line of [
      'Missing · ' + score.missing.length + ' ' + score.missing.join(', '),
      'Extra · ' + score.extra.length + ' ' + score.extra.join(', '),
      'Repeated IDs (including expected repeats) · ' + (d || 'None'),
      'Positions that differ · ' + score.misplaced + '. Each edit inserts, deletes or replaces one ID.',
    ])
      detail.append(el('p', line));
  }
  for (const x of observed) {
    detail.append(
      el(
        'p',
        methods[x.id] +
          ' · ' +
          (!want ? idsOf(x.tokens.length) : x.exact ? 'Exact match' : 'First mismatch at position ' + x.first) +
          ' · ' +
          x.tokens.slice(0, 4).join(' → ') +
          (x.tokens.length > 4 ? ' …' : ''),
      ),
    );
  }
  detail.append(
    el('p', 'PDF.js ' + viewer.version + '. PDF order follows the extracted text. Choose Rows to read across each line or Columns to read down the left column first. To change the expected order, drag IDs in the Expected column or choose “Edit list”.'),
  );
  paintList();
  paintMarks();
}
function paintList() {
  const { score, want } = state;
  const target = marking?.map((b) => b.id) ?? want;
  const table = $('list');
  table.replaceChildren();
  $('wantTitle').textContent = marking ? 'Selected' : 'Expected';
  if (marking) {
    $('marked').textContent =
      idsOf(marking.length) + ' selected' + (marking.length ? ' · Last ID ' + marking.at(-1).id : '');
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
    $('legend').textContent = 'Original page preview';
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
    b.setAttribute('aria-label', (marking ? 'Select ' : 'Position ' + (i + 1) + ', ID ') + box.id);
    if (data.boxes.length <= 80 && box.h / h > 0.015) b.append(el('span', tag));
    b.onclick = () => (marking ? addMark(box) : locate(i));
    marks.append(b);
  }
  for (const [i, tr] of Array.from($('list').children).entries())
    tr.classList.toggle('here', !marking && i === focus);
  const legend = $('legend');
  legend.replaceChildren();
  if (marking) legend.textContent = 'Select in order · ' + idsOf(marking.length) + ' selected';
  else if (current && wanted) {
    legend.append(el('b', 'Found ' + current.id), ' → ', el('span', 'Expected ' + wanted.id));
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
    legend.textContent = 'Position ' + (focus + 1) + ' · Found ' + (current?.id ?? 'a blank') +
      ', expected ' + (want[focus] ?? 'a blank') + (want[focus] ? '. This occurrence is missing from the page.' : '.');
  } else legend.textContent = 'Numbers show reading order. Select one to find it in the list.';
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
    $('toolSource').textContent = 'No results from other readers for this page yet.';
    return;
  }
  $('toolSource').textContent =
    (state.tools ? 'Imported results' : 'Included sample results') + ' · ' + report.date + (state.want ? ' · Checked against the current list.' : ' · No expected list yet.');
  for (const x of report.observed.filter((x) => !(x.id in methods))) {
    const score = Engine.grade(x.tokens, state.want);
    const line = el('details');
    const result =
      x.status !== 'ok'
        ? x.status === 'not_installed'
          ? 'Not installed'
          : 'Extraction failed'
        : !state.want
          ? idsOf(x.tokens.length)
          : score.exact
            ? 'Exact match'
            : 'First mismatch at position ' + score.first;
    line.append(el('summary', x.id + ' · ' + result));
    line.append(el('p', 'Version ' + (x.version ?? 'unknown') + ' · ' + x.elapsed_ms + ' ms'));
    if (x.tokens.length) line.append(el('p', x.tokens.join(' → ')));
    list.append(line);
  }
  list.append(el('p', 'Timings include initial imports or process startup. pdfplumber uses the same parser as pdfminer.six.', 'note'));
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
    $('importHint').textContent = 'The PDF, page, pattern and column split match the report.';
  } catch {
    $('importHint').textContent = 'Report mismatch. Check the PDF, page, pattern and column split, then export a fresh report.';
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
    ? 'Recipe loaded · ' +
      methods[r.method] +
      ' · ' +
      r.pattern +
      (r.split != null ? ' · Split at ' + (r.split * 100).toFixed(1) + '%' : '') +
      '. Each page is extracted without checking the order.' +
      (r.method === 'native' ? ' PDF order may differ across readers.' : '')
    : 'Check one page and save a recipe, or import a recipe.json file.';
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
    $('progress').textContent = 'Choose 1 to 100 PDFs per batch.';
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
        $('progress').textContent = 'Opening file ' + (i + 1) + ' of ' + list.length;
        doc = await openDoc(file);
        for (let page = 1; page <= doc.numPages; page++) {
          if (batch.cancelled) {
            item.status = 'cancelled';
            break;
          }
          $('progress').textContent =
            'File ' + (i + 1) + ' of ' + list.length + ' · Page ' + page + ' of ' + doc.numPages;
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
        item.message ? messageFor(item.message)
        : item.status === 'cancelled'
          ? 'Canceled'
          : issues.length
            ? 'Page ' + issues[0].page + ' · ' +
              (issues[0].message ? messageFor(issues[0].message) : statusNames[issues[0].status]) +
              ' Review ' + countOf(issues.length, 'page') + '.'
            : 'Extracted ' + countOf(item.pages.length, 'page');
      $('events').append(el('li', file.name + ' · ' + msg));
    }
  } finally {
    $('progress').textContent =
      (batch.cancelled ? 'Canceled. Completed results are still available. ' : '') +
      'Processed ' + batch.files.length + ' of ' + countOf(list.length, 'file') +
      '. ' + countOf(review, 'file') + ' to review. Reading order was not checked.';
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
    $('progress').textContent = 'Stopping after the current page…';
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
          'Import failed. Your current recipe is unchanged. ' +
          messageFor(e.message, 'Choose a valid JSON recipe.');
      }
    } else await processFiles(files);
  };
click('save', () => {
  const r = currentRecipe();
  useRecipe(r);
  download('recipe.json', r);
  $('scope').textContent = 'Recipe loaded. Choose files under “Run a batch” below.';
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
    $('editError').textContent = messageFor(e.message, 'Check the expected IDs and try again.');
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
  $('hints').textContent = 'Text on this page · ' + (state.data.snippets.join(' · ') || 'No readable text');
  $('ruleDialog').showModal();
});
click('reset', () => {
  $('pattern').value = Engine.pattern;
  $('split').value = '';
});
click('build', () => {
  const id = $('example').value.trim();
  if (!/^[\p{L}0-9_\-]+$/u.test(id) || !/[0-9]/.test(id)) {
    $('ruleError').textContent = 'Include at least one digit. Use only letters, digits, hyphens and underscores.';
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
    $('ruleError').textContent = messageFor(e.message, 'Check the ID pattern and column split.');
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
    error('Drop one PDF at a time. To open several, use “Run a batch” below.');
    return;
  }
  openFile(e.dataTransfer.files[0]);
});
useRecipe(null);
boot();
