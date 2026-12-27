'use strict';
// This file also runs in Node for parity tests.
const Engine = (() => {
  const pattern = 'ZX[0-9]{5}|[甲乙丙丁][0-9]{1,5}';
  function compile(expr) {
    const fail = () => {
      throw new Error('编号规则无效。请用字符组和简单重复，如 ZX[0-9]{5}，每个分支最多一处变长重复。');
    };
    if (
      typeof expr !== 'string' ||
      !expr.length ||
      expr.length > 160 ||
      /[\r\n]/.test(expr) ||
      expr.split('|').length > 8
    )
      fail();
    const atom =
      /(?:\[[^\[\]\\]{1,80}\]|\\[dws.+\-]|[^\\\[\]{}+*?()|])(?:(\+|\*|\?)|\{([0-9]{1,2})(?:,([0-9]{1,2}))?\})?/y;
    for (const branch of expr.split('|')) {
      let count = 0;
      for (let i = 0; i < branch.length; ) {
        atom.lastIndex = i;
        const m = atom.exec(branch);
        if (!m) fail();
        count += Number(!!(m[1] || m[3]));
        if (count > 1) fail();
        i = atom.lastIndex;
      }
    }
    let rx;
    try {
      rx = new RegExp(expr, 'gu');
    } catch {
      fail();
    }
    if (rx.test('')) fail();
    return rx;
  }
  function verify(want, expr) {
    compile(expr);
    const full = new RegExp('^(?:' + expr + ')$', 'u');
    if (!want.length || want.length > 500 || want.some((id) => id.length > 128 || !full.test(id)))
      throw new Error('答案需有 1 至 500 个符合规则的编号，每行一个，保留重复项。');
    return want;
  }
  function rows(boxes) {
    const mid = (b) => b.y + b.h / 2;
    const lines = [];
    for (const box of [...boxes].sort((a, b) => mid(a) - mid(b))) {
      const line = lines.at(-1);
      if (!line || mid(box) - line.y > 0.45 * Math.min(box.h, line.h))
        lines.push({ y: mid(box), h: box.h, items: [] });
      lines.at(-1).items.push(box);
    }
    return lines.flatMap((l) => l.items.sort((a, b) => a.x - b.x));
  }
  function divider(boxes, width) {
    if (boxes.length < 2) return width / 2;
    const sorted = [...boxes].sort((a, b) => a.x - b.x);
    let end = sorted[0].x + sorted[0].w,
      gap = Math.max(width * 0.045, sorted[0].h),
      split = width / 2;
    for (const b of sorted.slice(1)) {
      if (b.x - end > gap) {
        gap = b.x - end;
        split = (b.x + end) / 2;
      }
      end = Math.max(end, b.x + b.w);
    }
    return split;
  }
  function arrange(page, method, split) {
    if (method === 'native') return [...page.boxes];
    if (method === 'rows') return rows(page.boxes);
    if (method !== 'columns') throw new Error('不支持的读取方法。');
    const cut = split == null ? divider(page.boxes, page.width) : page.width * split;
    return [...rows(page.boxes.filter((b) => b.x < cut)), ...rows(page.boxes.filter((b) => b.x >= cut))];
  }
  const ids = (boxes) => boxes.map((b) => b.id);
  function counts(seq) {
    const m = new Map();
    for (const v of seq) m.set(v, (m.get(v) || 0) + 1);
    return m;
  }
  function grade(have, want) {
    if (!want)
      return {
        complete: null,
        exact: null,
        first: null,
        distance: null,
        missing: null,
        extra: null,
        duplicates: null,
        misplaced: null,
      };
    if (!want.length || Math.max(have.length, want.length) > 500) throw new Error('请提供有效答案。');
    const a = counts(have),
      b = counts(want),
      missing = [],
      extra = [];
    for (const [v, c] of b) for (let n = a.get(v) || 0; n < c; n++) missing.push(v);
    for (const [v, c] of a) for (let n = b.get(v) || 0; n < c; n++) extra.push(v);
    const duplicates = Object.fromEntries([...a].filter(([, n]) => n > 1));
    let first = null,
      misplaced = 0;
    for (let i = 0; i < Math.max(have.length, want.length); i++) {
      if (have[i] !== want[i]) {
        first ??= i + 1;
        misplaced++;
      }
    }
    let prev = Array.from({ length: want.length + 1 }, (_, i) => i);
    if (first)
      for (let i = 0; i < have.length; i++) {
        const line = [i + 1];
        for (let j = 0; j < want.length; j++)
          line.push(Math.min(line[j] + 1, prev[j + 1] + 1, prev[j] + Number(have[i] !== want[j])));
        prev = line;
      }
    return {
      complete: !missing.length && !extra.length,
      exact: !first,
      first,
      distance: first ? prev.at(-1) : 0,
      missing,
      extra,
      duplicates,
      misplaced,
    };
  }
  function recipe(obj) {
    if (
      obj?.schema_version !== 1 ||
      !['rows', 'columns', 'native'].includes(obj.method) ||
      (obj.split != null && !(typeof obj.split === 'number' && obj.split > 0 && obj.split < 1))
    )
      throw new Error('需要版本 1 的配方。分栏位置应在 0 和 1 之间。');
    compile(obj.pattern);
    return { schema_version: 1, method: obj.method, pattern: obj.pattern, split: obj.split ?? null };
  }
  function readPage(viewport, content, expr) {
    const rx = compile(expr),
      boxes = [],
      snippets = [];
    let angled = false;
    for (const item of content.items) {
      if (!item.str?.trim()) continue;
      if (snippets.length < 5) snippets.push(item.str.slice(0, 60));
      if (item.str.length > 4096) throw new Error('文本片段超过 4096 字符，请先重新导出 PDF。');
      const [a, b, , , tx, ty] = pdfjsLib.Util.transform(viewport.transform, item.transform);
      const h = Math.max(1, Math.hypot(a, b));
      const asc = content.styles[item.fontName]?.ascent;
      for (const word of item.str.matchAll(/\S+/gu))
        for (const m of word[0].matchAll(rx)) {
          if (boxes.length >= 500 || m[0].length > 128)
            throw new Error('本页超过 500 个编号或单个编号超过 128 字符，请收紧规则。');
          if (Math.abs(b) > 0.03 * h || a < 0) angled = true;
          const unit = (item.width * viewport.scale) / item.str.length;
          boxes.push({
            id: m[0],
            index: boxes.length,
            x: tx + (m.index + word.index) * unit,
            y: ty - h * (asc > 0 && asc < 1.5 ? asc : 0.8),
            w: unit * m[0].length,
            h,
          });
        }
    }
    return {
      boxes,
      width: viewport.width,
      height: viewport.height,
      snippets,
      status: angled ? 'rotated' : boxes.length ? 'ok' : snippets.length ? 'no_match' : 'no_text',
    };
  }
  return { pattern, compile, verify, rows, divider, arrange, ids, grade, recipe, readPage };
})();
if (typeof module !== 'undefined') module.exports = Engine;
