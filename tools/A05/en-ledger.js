/* Browser + Node. All arithmetic uses integer trillionths; round halves away from zero. */
(function (scope) {
  'use strict';
  const S = 1000000000000n,
    absent = (x) => x == null || x === '',
    must = (b, msg) => {
      if (!b) throw Error(msg);
    };
  function div(n, d) {
    return n < 0n ? -div(-n, d) : (n + d / 2n) / d;
  }
  function money(s, field = 'Amount', signed = false) {
    if (absent(s)) return null;
    const m = /^(-?)(\d{1,15})(?:\.(\d{1,12}))?$/.exec(String(s));
    must(m && (!m[1] || signed), field + (signed ? ' must be a decimal' : ' must be a nonnegative decimal') + ' with up to 15 digits before the point and 12 after it');
    return (BigInt(m[2]) * S + BigInt((m[3] || '').padEnd(12, '0'))) * (m[1] ? -1n : 1n);
  }
  function fmt(n) {
    if (n == null) return null;
    if (n < 0n) return '-' + fmt(-n);
    return String(n / S) + ('.' + String(n % S).padStart(12, '0')).replace(/\.?0+$/, '');
  }
  function uint(x, f) {
    if (absent(x)) return null;
    must(/^\d{1,12}$/.test(String(x)), f + ' must be a whole number from 0 to 999999999999');
    return Number(x);
  }
  function bool(x, f) {
    if (absent(x)) return null;
    must(['true', '1', 'false', '0'].includes(String(x)), f + ' must be true, false, 1, 0 or blank');
    return ['true', '1'].includes(String(x));
  }
  function id(x, f, required = false) {
    if (absent(x) && !required) return '';
    must(
      typeof x === 'string' && x.trim().length && x.length <= 200 && !/[\x00-\x1f]/.test(x),
      f + ' must contain 1 to 200 characters without control characters',
    );
    return x.trim();
  }
  function csv(text) {
    const lines = [];
    let line = [],
      v = '',
      state = 0;
    function cell() {
      line.push(v.trim());
      state = 0;
      v = '';
    }
    function end() {
      cell();
      if (line.some(Boolean)) lines.push(line);
      line = [];
    }
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (state === 1) {
        if (ch !== '"') v += ch;
        else if (text[i + 1] === '"') {
          v += '"';
          i++;
        } else state = 2;
      } else if (ch === ',') cell();
      else if (ch === '\n' || ch === '\r') {
        end();
        if (ch === '\r' && text[i + 1] === '\n') i++;
      } else if (ch === '"' && !v && state === 0) state = 1;
      else {
        must(state !== 2 && ch !== '"', 'Invalid quotation marks in CSV row ' + (lines.length + 1));
        v += ch;
      }
    }
    must(state !== 1, 'A quoted CSV field is missing its closing quotation mark');
    end();
    const keys = lines.shift() || [];
    must(
      keys.length && keys.every(Boolean) && new Set(keys).size === keys.length,
      'Give every column a unique, nonempty header',
    );
    return lines.map((row, i) => {
      must(row.length === keys.length, 'CSV row ' + (i + 2) + ' has a different number of columns from the header');
      return Object.fromEntries(keys.map((k, i) => [k, row[i]]));
    });
  }
  // Preserve source digits before JSON.parse. No floating-point money conversion.
  function json(s) {
    const literal = /"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?/g;
    const raw = s.replace(literal, (v) => (v[0] === '"' ? v : '"' + v + '"'));
    return JSON.parse(raw);
  }
  function parse(text) {
    const s = text.trim();
    must(s.length, 'This file is empty. Choose a file with records');
    must(
      s.length <= 12000000 ||
        (s.length <= 90000000 && s.slice(0, 150).includes('delivery-ledger/1')),
      'This file is too large. Split the data into files of up to 12 MB each',
    );
    let lines;
    if (s[0] === '[' || s[0] === '{') {
      try {
        const obj = json(s);
        if (obj?.format === 'delivery-ledger/1')
          return {
            rows: obj.input,
            settings: obj.settings,
            queue: obj.queue,
            example: obj.example,
            queueExample: obj.queueExample,
            currency: obj.currency,
            duplicates: obj.duplicates,
          };
        lines = Array.isArray(obj) ? obj : [obj];
      } catch {
        lines = s.split(/\r?\n/).flatMap((v, i) => {
          if (!v.trim()) return [];
          try {
            return [json(v)];
          } catch {
            throw Error('Invalid JSON on line ' + (i + 1));
          }
        });
      }
    } else lines = csv(s);
    must(lines.length, 'No records found. Add at least one row of data');
    return { rows: lines };
  }
  const fields =
    'run_id task_id attempt_id parent_id kind accepted reviewed currency amount basis tool_fee human_minutes machine_ms duration_ms cap price_date input_tokens output_tokens cached_tokens input_price output_price cached_price credit allocation route source estimated_amount'.split(
      ' ',
    );
  function convert(src) {
    must(src && typeof src === 'object' && !Array.isArray(src), 'Each record must be a JSON object or CSV row');
    if (src.schema) {
      must(
        src.schema === 'task-evidence/1.0' &&
          src.stages &&
          Object.hasOwn(src, 'accepted') &&
          src.accepted === src.stages.deliver,
        'Use task-evidence/1.0 and make sure accepted matches stages.deliver',
      );
      const c = src.charge;
      must(
        c &&
          (c.micros == null) === (c.basis === 'unknown') &&
          (c.micros == null || /^-?\d{1,15}$/.test(String(c.micros))),
        'Check that charge.micros matches charge.basis',
      );
      const local = src.source === 'local_weights';
      // Independent experimental conditions do not constitute retries.
      const keys = ['presentation', 'route', 'order', 'arm', 'category'];
      const task = keys.every((k) => Object.hasOwn(src.constraints || {}, k))
        ? JSON.stringify([src.task_id, ...keys.map((k) => String(src.constraints[k]))])
        : src.task_id;
      return {
        run_id: src.run_id,
        task_id: task,
        accepted: src.accepted,
        attempt_id: String(src.attempt),
        duration_ms: src.duration_ms,
        source: src.source,
        currency: c.currency,
        basis: c.basis,
        amount: c.micros == null ? null : fmt(BigInt(c.micros) * 1000000n),
        machine_ms: local ? src.duration_ms : '0',
        human_minutes: local ? null : '0',
      };
    }
    const x = src.data || src;
    if (x.id && Object.hasOwn(x, 'total_cost') && (src.data || String(x.id).startsWith('gen-'))) {
      return {
        run_id: x.id,
        currency: 'USD',
        amount: x.total_cost,
        basis: absent(x.total_cost) ? 'unknown' : 'reported',
        source: 'OpenRouter',
        input_tokens: x.native_tokens_prompt,
        output_tokens: x.native_tokens_completion,
        cached_tokens: x.native_tokens_cached,
      };
    }
    const row = Object.fromEntries(
      fields.filter((k) => Object.hasOwn(src, k)).map((k) => [k, src[k]]),
    );
    if (src.usage)
      for (const k of ['input_tokens', 'cached_tokens', 'output_tokens'])
        if (k in src.usage) row[k] = src.usage[k];
    if (src.source === 'local_weights' && Object.hasOwn(src, 'fee_micros')) {
      must(
        String(src.fee_micros) === '0' && src.currency === 'LOCAL',
        'Raw local runs require fee_micros set to 0 and currency set to LOCAL',
      );
      Object.assign(row, {
        task_id: [src.task_id, src.version, src.template, src.arm, src.seed].join(' · '),
        machine_ms: src.elapsed_ms,
        duration_ms: src.elapsed_ms,
        human_minutes: null,
        amount: '0',
        basis: 'external_zero',
      });
    }
    for (const [k, v] of Object.entries(row))
      must(v == null || ['string', 'number', 'boolean'].includes(typeof v), k + ' cannot contain a nested object or array');
    return row;
  }
  function clean(records) {
    must(
      Array.isArray(records) && records.length > 0 && records.length <= 20000,
      'Import 1 to 20,000 records',
    );
    const found = new Map(),
      unique = [],
      sigs = new Set();
    let duplicates = 0;
    for (const [i, src] of records.entries()) {
      try {
        const r = convert(src);
        r.run_id = id(r.run_id, 'run_id', true);
        const sig = JSON.stringify(fields.map((k) => (r[k] == null ? null : String(r[k]))));
        if (sigs.has(sig)) {
          duplicates++;
          continue;
        }
        sigs.add(sig);
        const existing = found.get(r.run_id);
        if (!existing) {
          found.set(r.run_id, r);
          unique.push(r);
          continue;
        }
        const resultOnly = (x) =>
          ![
            'amount',
            'basis',
            'cap',
            'tool_fee',
            'credit',
            'input_tokens',
            'estimated_amount',
          ].some((k) => !absent(x[k]));
        must(resultOnly(existing) !== resultOnly(r), 'Conflicting records share the same run_id');
        for (const [key, val] of Object.entries(r)) {
          if (absent(val)) continue;
          must(
            absent(existing[key]) || String(existing[key]) === String(val),
            key + ' conflicts with the other file',
          );
          existing[key] = val;
        }
      } catch (e) {
        throw Error('Record ' + (i + 1) + ' · ' + e.message);
      }
    }
    const currencies = new Set(unique.map((x) => x.currency).filter(Boolean));
    for (const r of unique) {
      if (
        absent(r.currency) &&
        currencies.size === 1 &&
        absent(r.amount) &&
        absent(r.basis) &&
        absent(r.cap) &&
        absent(r.tool_fee) &&
        absent(r.estimated_amount) &&
        absent(r.credit)
      ) {
        r.currency = [...currencies][0];
        r.basis = 'unknown';
      }
      must(
        /^(?:[A-Z]{3}|LOCAL)$/.test(r.currency || ''),
        r.run_id + ' · Enter a three-letter uppercase currency code or LOCAL',
      );
    }
    return { input: unique, duplicates };
  }
  function price(r, settings) {
    const hourly = money(settings.hourly, 'Hourly rate'),
      machine = money(settings.machine, 'Equipment cost per hour');
    const amount = money(r.amount, 'amount', true),
      estimated = money(r.estimated_amount, 'estimated_amount');
    const tool = money(r.tool_fee, 'tool_fee') ?? 0n,
      credit = money(r.credit, 'credit') ?? 0n;
    const cap = money(r.cap, 'cap');
    let basis = r.basis || (amount == null ? 'unknown' : 'invoice'),
      fee = amount;
    must(
      ['invoice', 'external_zero', 'virtual', 'estimate', 'reported', 'unknown'].includes(basis) &&
        (basis === 'unknown') === (fee == null) &&
        (basis !== 'external_zero' || fee === 0n),
      'Check that amount and basis agree',
    );
    const input = uint(r.input_tokens, 'input_tokens'),
      cached = uint(r.cached_tokens, 'cached_tokens') ?? 0,
      output = uint(r.output_tokens, 'output_tokens');
    must(cached <= (input ?? 0), 'cached_tokens cannot exceed input_tokens');
    const ip = money(r.input_price, 'input_price'),
      cp = money(r.cached_price, 'cached_price'),
      op = money(r.output_price, 'output_price');
    if (fee == null && estimated != null) {
      fee = estimated;
      basis = 'estimate';
    }
    if (
      fee == null &&
      input != null &&
      output != null &&
      (!cached || cp != null) &&
      (input === cached || ip != null) &&
      (!output || op != null) &&
      (input || output)
    ) {
      fee = div(
        BigInt(input - cached) * (ip ?? 0n) +
          BigInt(cached) * (cp ?? 0n) +
          BigInt(output) * (op ?? 0n),
        1000000n,
      );
      basis = 'estimate';
    }
    const kind = r.kind || 'run';
    must(
      ['run', 'trial', 'refund', 'shared'].includes(kind),
      'Use run, trial, refund or shared for kind',
    );
    must(kind !== 'refund' || fee == null || fee <= 0n, 'A refund must be zero or negative');
    must(!r.allocation || kind === 'shared', 'Set kind to shared to allocate a charge');
    const observedMinutes = Object.hasOwn(r, 'human_minutes')
      ? money(r.human_minutes, 'human_minutes')
      : 0n;
    const mins = observedMinutes ?? money(settings.assumed, 'Assumed labor time in minutes');
    const assumed = observedMinutes == null && mins != null;
    const ms = Object.hasOwn(r, 'machine_ms') ? uint(r.machine_ms, 'machine_ms') : 0;
    const human =
      mins === 0n ? 0n : mins == null || hourly == null ? null : div(mins * hourly, 60n * S);
    const gpu =
      ms === 0 ? 0n : ms == null || machine == null ? null : div(BigInt(ms) * machine, 3600000n);
    const known = (fee ?? 0n) + tool - credit + (human ?? 0n) + (gpu ?? 0n);
    let unknown = [];
    if (fee == null) unknown.push('调用费');
    if (human == null) unknown.push(mins == null ? '人工分钟' : '时薪');
    if (gpu == null) unknown.push(ms == null ? '设备时间' : '设备费率');
    const cash = fee == null ? null : fee + tool - credit;
    const route = r.route || '';
    must(['', 'cheap', 'strong'].includes(route), 'Use cheap or strong for route');
    return {
      run_id: r.run_id,
      task_id: id(r.task_id, 'task_id'),
      parent_id: id(r.parent_id, 'parent_id'),
      attempt_id: id(r.attempt_id == null ? '' : String(r.attempt_id), 'attempt_id'),
      currency: r.currency,
      accepted: bool(r.accepted, 'accepted'),
      reviewed: bool(r.reviewed, 'reviewed'),
      duration: uint(r.duration_ms, 'duration_ms'),
      allocation: r.allocation || '',
      kind,
      route,
      basis,
      fee,
      cap,
      cash,
      tool,
      credit,
      mins,
      assumed,
      ms,
      human,
      gpu,
      known,
      unknown,
      input,
      output,
      cached,
      price_date: id(r.price_date, 'price_date'),
      source: id(r.source, 'source'),
      allocated: 0n,
    };
  }
  function sum(rows, field) {
    return rows.reduce((n, r) => n + (r[field] ?? 0n), 0n);
  }
  function quantile(values, q) {
    return values.length
      ? values.slice().sort((a, b) => a - b)[Math.ceil(values.length * q) - 1]
      : null;
  }
  function pass(r, elapsed, settings) {
    const wait = uint(settings.wait, 'Time limit in seconds');
    return (
      r.accepted === true &&
      (!settings.review || r.reviewed === true) &&
      (wait == null || (elapsed != null && elapsed <= wait * 1000))
    );
  }
  function report(records, settings = {}) {
    const { input, duplicates } = clean(records);
    const byId = new Map(),
      currencies = [...new Set(input.map((r) => r.currency))];
    must(currencies.length <= 50, 'Use up to 50 currencies at a time');
    const groups = currencies.map((currency) => {
      const config = settings[currency] || {};
      money(config.hourly, 'Hourly rate');
      money(config.machine, 'Equipment cost per hour');
      money(config.assumed, 'Assumed labor time in minutes');
      uint(config.wait, 'Time limit in seconds');
      const rows = input
        .filter((x) => x.currency === currency)
        .map((x) => {
          try {
            const r = price(x, config);
            byId.set(r.run_id, r);
            return r;
          } catch (e) {
            throw Error(x.run_id + ' · ' + e.message);
          }
        });
      const roots = rows.filter((r) => !r.parent_id);
      for (const row of rows) {
        let r = row;
        for (let depth = 0; r.parent_id; depth++) {
          r = byId.get(r.parent_id);
          must(
            r && r.currency === currency && depth < 64,
            row.run_id + ' · Check for a missing parent, mismatched currency, circular reference or more than 64 parent levels',
          );
          if (!r.parent_id && row.task_id)
            must(!r.task_id || row.task_id === r.task_id, 'Parent and child task IDs must match');
        }
      }
      const tasks = new Map(),
        other = [];
      for (const row of roots) {
        if (row.kind !== 'run' || !row.task_id) {
          other.push(row);
          continue;
        }
        if (!tasks.has(row.task_id))
          tasks.set(row.task_id, {
            id: row.task_id,
            lines: [],
            elapsed: 0,
            delivered: false,
            first: null,
            judged: true,
          });
        tasks.get(row.task_id).lines.push(row);
      }
      const unallocated = [];
      for (const r of other) {
        if (r.kind === 'trial' || r.kind === 'refund') continue;
        const ids =
          r.kind === 'shared' && r.allocation ? r.allocation.split('|').map((x) => x.trim()) : [];
        if (
          !ids.length ||
          r.unknown.length ||
          !ids.every((k) => tasks.has(k)) ||
          new Set(ids).size !== ids.length
        ) {
          unallocated.push(r.run_id);
          continue;
        }
        let rest = r.known;
        r.split = [];
        for (let i = 0; i < ids.length; i++) {
          const n = rest / BigInt(ids.length - i);
          rest -= n;
          tasks.get(ids[i]).lines[0].allocated += n;
          r.split.push({ task_id: ids[i], amount: n });
        }
      }
      let retry = 0n,
        retries = 0,
        failed = 0n,
        unknownJudgment = 0,
        loss = null;
      for (const t of tasks.values()) {
        t.known = 0n;
        t.complete = true;
        for (const [index, r] of t.lines.entries()) {
          t.elapsed = t.elapsed == null || r.duration == null ? null : t.elapsed + r.duration;
          t.known += r.known + r.allocated;
          if (r.unknown.length) t.complete = false;
          if (index) {
            retries++;
            retry += r.known;
          }
          r.pass = pass(r, t.elapsed, config);
          if (r.pass && !t.delivered) {
            t.delivered = true;
            t.first = t.elapsed;
          }
          r.unjudged =
            r.accepted == null ||
            (r.accepted && config.review && r.reviewed == null) ||
            (r.accepted && !absent(config.wait) && t.elapsed == null);
          if (r.unjudged) {
            unknownJudgment++;
            t.judged = false;
          }
          if (!r.unjudged && !r.pass) {
            failed += r.known;
            if (!r.unknown.length && (!loss || r.known > loss.known))
              loss = { run_id: r.run_id, known: r.known };
          }
        }
      }
      const list = [...tasks.values()],
        passList = list.filter((t) => t.delivered),
        times = passList.map((t) => t.first).filter((x) => x != null),
        delivered = passList.length;
      const unknown = roots.filter((x) => x.unknown.length).length;
      const known = sum(roots, 'known'),
        total = unknown ? null : known;
      const booked = roots.filter((r) => r.basis === 'invoice'),
        capped = roots.filter((r) => r.cap != null);
      const invoice = booked.length ? sum(booked, 'fee') : null;
      const statement = money(config.statement, 'Call fees on bill', true);
      const per = delivered && total != null ? div(total, BigInt(delivered)) : null;
      const unbilled = roots.filter((r) => r.fee == null).map((r) => r.run_id);
      const missingResult = roots
        .filter((r) => r.kind === 'run' && (!r.task_id || r.accepted == null))
        .map((r) => r.run_id);
      return {
        currency,
        rows,
        roots,
        other,
        tasks: list,
        delivered,
        judged: list.filter((t) => t.judged || t.delivered).length,
        unknownJudgment,
        unallocated,
        missingResult,
        unbilled,
        unknown,
        known,
        total,
        per,
        invoice,
        booked: booked.length,
        statement,
        delta: statement == null || booked.length !== roots.length ? null : statement - invoice,
        capCount: capped.length,
        cap: capped.length ? sum(capped, 'cap') : null,
        capDelta:
          capped.length && capped.every((r) => r.basis === 'invoice')
            ? sum(capped, 'cap') - sum(capped, 'fee')
            : null,
        over: capped.filter((r) => r.basis === 'invoice' && r.fee > r.cap).map((r) => r.run_id),
        external: roots.filter((r) => r.basis === 'external_zero').length,
        estimated: roots.filter((r) => ['estimate', 'virtual', 'reported'].includes(r.basis))
          .length,
        p50: quantile(times, 0.5),
        p95: quantile(times, 0.95),
        timed: times.length,
        retry,
        retries,
        failed,
        loss,
        trial: sum(
          roots.filter((r) => r.kind === 'trial'),
          'known',
        ),
        undelivered: list.filter((t) => !t.delivered).reduce((n, t) => n + t.known, 0n),
        total_ms: roots.reduce((n, r) => n + (r.duration ?? 0), 0),
        input_tokens: roots.reduce((n, r) => n + (r.input ?? 0), 0),
        output_tokens: roots.reduce((n, r) => n + (r.output ?? 0), 0),
        fee: sum(roots, 'fee'),
        tool: sum(roots, 'tool'),
        credit: sum(roots, 'credit'),
        human: sum(roots, 'human'),
        mins: sum(roots, 'mins'),
        gpu: sum(roots, 'gpu'),
      };
    });
    return { input, duplicates, groups };
  }
  // Policy replays see only recorded queue order and predeclared provider caps before choosing.
  function replay(data, currency, settings) {
    const configs = { [currency]: settings },
      g = report(data, configs).groups;
    must(g.length === 1 && g[0].currency === currency, 'Use the selected ledger currency for every queue entry');
    const group = g[0];
    must(
      !group.unknown && !group.other.length && group.rows.length === group.roots.length,
      'The queue needs independent attempts with a task ID and complete costs. Check the hourly rate if labor is recorded',
    );
    const queue = group.tasks.map((t) => {
      const cheap = t.lines.find((r) => r.route === 'cheap'),
        strong = t.lines.find((r) => r.route === 'strong');
      must(t.lines.length === 2 && cheap && strong, t.id + ' · Provide one cheap row and one strong row per task');
      for (const r of t.lines)
        must(
          r.cap != null &&
            r.fee >= 0n &&
            r.accepted !== null &&
            r.tool === 0n &&
            r.credit === 0n &&
            r.gpu === 0n &&
            r.duration != null &&
            (!settings.review || r.reviewed != null),
          'Each queue entry needs a nonnegative call fee, cap, duration, acceptance result and any required review. Only call fees and labor are supported',
        );
      return { cheap, strong };
    });
    const budget = money(settings.budget, 'Call budget');
    must(budget !== null, 'Enter a call budget');
    const policies = ['cheap', 'strong', 'escalate'].map((policy) => {
      let spent = 0n,
        human = 0n,
        stop = null;
      const passed = [],
        trace = [],
        time = [];
      outer: for (const pair of queue) {
        let elapsed = 0;
        for (const route of policy === 'escalate' ? ['cheap', 'strong'] : [policy]) {
          const r = pair[route],
            before = budget - spent;
          if (r.cap > before) {
            stop = { reason: 'cap', run_id: r.run_id, before, cap: r.cap };
            break outer;
          }
          spent += r.fee;
          human += r.human;
          elapsed += r.duration;
          const ok = pass(r, elapsed, settings);
          trace.push({
            run_id: r.run_id,
            before,
            cap: r.cap,
            fee: r.fee,
            human: r.human,
            elapsed,
            ok,
          });
          if (ok) {
            passed.push(r.task_id);
            time.push(elapsed);
          }
          if (r.fee > r.cap) {
            stop = { reason: 'over', run_id: r.run_id };
            break outer;
          }
          if (ok) break;
        }
      }
      return {
        policy,
        spent,
        human,
        stop,
        passed,
        trace,
        p50: quantile(time, 0.5),
        count: queue.length,
        total: spent + human,
        per: passed.length ? div(spent + human, BigInt(passed.length)) : null,
      };
    });
    const eligible = policies.filter((x) => x.passed.length === queue.length && !x.stop);
    eligible.sort((a, b) => (a.total === b.total ? 0 : a.total < b.total ? -1 : 1));
    const best =
      eligible.length > 1 && eligible[0].total !== eligible[1].total ? eligible[0].policy : null;
    return { policies, best };
  }
  function serialize(obj) {
    return JSON.stringify(obj, (_, v) => (typeof v === 'bigint' ? fmt(v) : v), 2);
  }
  const api = { money, fmt, div, parse, clean, report, replay, serialize };
  if (typeof module !== 'undefined') module.exports = api;
  else scope.Ledger = api;
})(globalThis);
