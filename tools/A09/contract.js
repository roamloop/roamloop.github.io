/* Offline JSON Schema 2020-12 input checks for plain JSON. No I/O or code generation. */
(function () {
  "use strict";

  const dialect = "https://json-schema.org/draft/2020-12/schema";
  const types = new Set(["null", "boolean", "string", "integer", "number", "object", "array"]);
  const counts = new Set(["minLength", "maxLength", "minItems", "maxItems", "minProperties", "maxProperties"]);
  const bounds = new Set(["minimum", "maximum", "exclusiveMinimum", "exclusiveMaximum"]);
  const strings = new Set(["title", "description", "$comment", "format", "x-mcp-header"]);
  const flags = new Set(["deprecated", "readOnly", "writeOnly", "uniqueItems"]);
  const single = new Set(["additionalProperties", "items", "propertyNames", "not"]);
  const lists = new Set(["allOf", "oneOf", "anyOf", "prefixItems"]);
  const array = Array.isArray;
  const object = x => x !== null && typeof x === "object" && !array(x);
  const string = x => typeof x === "string";
  const ptr = (p, k) => p + "/" + String(k).replaceAll("~", "~0").replaceAll("/", "~1");

  class Issue {
    constructor(code, path, keyword) {
      this.code = code;
      this.path = path;
      this.keyword = keyword;
    }
  }
  function stop(code, path = "", keyword = "") {
    throw new Issue(code, path, keyword);
  }

  // Copy only JSON data descriptors. Internal schema maps have no inherited keywords.
  // Values can have keys such as "__proto__" without altering a prototype.
  function copyJSON(raw) {
    let nodes = 65536, units = 1048576;
    function copy(x, depth) {
      if (--nodes < 0 || depth > 64) stop("data_limit");
      if (string(x)) {
        if ((units -= x.length) < 0) stop("data_limit");
        return x;
      }
      if (x === null || typeof x === "boolean") return x;
      if (typeof x === "number") {
        if (!Number.isFinite(x) || (Number.isInteger(x) && !Number.isSafeInteger(x)))
          stop("number_limit");
        return x;
      }
      if (typeof x !== "object") stop("non_json");
      const list = array(x), proto = Object.getPrototypeOf(x);
      if (!list && proto !== null && Object.getPrototypeOf(proto) !== null) stop("non_json");
      if (list && x.length > nodes) stop("data_limit");
      const keys = Reflect.ownKeys(x);
      if (keys.length > nodes + Number(list)) stop("data_limit");
      if (list && keys.length !== x.length + 1) stop("non_json");
      const out = list ? [] : Object.create(null);
      for (const k of keys) {
        if (list && k === "length") continue;
        if (!string(k) || (list && k !== String(out.length))) stop("non_json");
        if (k.length > 512 || (units -= k.length) < 0) stop("data_limit");
        const d = Object.getOwnPropertyDescriptor(x, k);
        if (!d.enumerable || !Object.hasOwn(d, "value")) stop("non_json");
        out[k] = copy(d.value, depth + 1);
      }
      return out;
    }
    return copy(raw, 0);
  }

  // Parse a finite anchored language. A digit token consumes one ASCII digit.
  // Groups contain literal alternatives only. No user text becomes executable.
  function pattern(source, path) {
    const reject = () => stop("unsupported_pattern", path, "pattern");
    if (!string(source) || source.length > 128 || !source.startsWith("^")) reject();
    const end = source.endsWith("$");
    const body = source.slice(1, end ? -1 : undefined);
    const literal = c => /^[a-zA-Z0-9 _:=/-]+$/.test(c);
    const tokens = [];
    for (let i = 0; i < body.length;) {
      if (body.startsWith("\\d", i)) {
        tokens.push(null);
        i += 2;
      } else if (body[i] === "(") {
        const close = body.indexOf(")", i + 1);
        if (close < 0) reject();
        const choices = body.slice(i + 1, close).split("|");
        if (!choices.every(literal)) reject();
        i = close + 1;
        if (body[i] === "?") {
          choices.push("");
          i++;
        }
        tokens.push(choices);
      } else {
        if (!literal(body[i])) reject();
        tokens.push([body[i++]]);
      }
    }
    return {end, tokens};
  }

  function matches(rule, value, spend) {
    // Merge paths at each position, even for many overlapping optional groups.
    let positions = new Set([0]);
    for (const choices of rule.tokens) {
      const next = new Set();
      for (const offset of positions) {
        if (choices === null) {
          spend();
          const c = value.charCodeAt(offset);
          if (c >= 48 && c <= 57) next.add(offset + 1);
        } else {
          for (const word of choices) {
            spend(word.length + 1);
            if (value.startsWith(word, offset)) next.add(offset + word.length);
          }
        }
      }
      if (!next.size) return false;
      positions = next;
    }
    return !rule.end || positions.has(value.length);
  }

  function compile(raw) {
    const locations = new Map();
    function scan(s, path) {
      if (locations.size >= 8192) stop("schema_limit", path);
      const node = {s, path, edges: []};
      locations.set(path, node);
      if (typeof s === "boolean") return node;
      if (!object(s)) stop("invalid_schema", path);
      for (const k of Object.keys(s)) {
        const v = s[k], p = ptr(path, k);
        const need = ok => { if (!ok) stop("invalid_schema", p, k); };
        const child = (x, at) => {
          const sub = scan(x, at);
          if (k !== "$defs") node.edges.push(sub);
          return sub;
        };
        if (k === "$schema") {
          if (path || v !== dialect) stop("unsupported_dialect", p, k);
        } else if (k === "$ref") {
          need(string(v));
          if (!v.startsWith("#")) stop("external_ref", p, k);
          if (v.length > 2048) stop("ref_limit", p, k);
          if (!/^#[a-zA-Z0-9._~!$&'()*+,;=:@/?%-]*$/.test(v)) stop("invalid_ref", p, k);
          try { s[k] = decodeURIComponent(v.slice(1)); }
          catch { stop("invalid_ref", p, k); }
        } else if (k === "properties" || k === "$defs") {
          need(object(v));
          for (const key of Object.keys(v)) v[key] = child(v[key], ptr(p, key));
        } else if (single.has(k)) {
          s[k] = child(v, p);
        } else if (lists.has(k)) {
          need(array(v) && v.length > 0);
          s[k] = v.map((x, i) => child(x, ptr(p, i)));
        } else if (k === "type") {
          const names = array(v) ? v : [v];
          need(names.length > 0 && names.every(t => types.has(t)) && new Set(names).size === names.length);
          s[k] = names;
        } else if (k === "required") {
          need(array(v) && v.every(string) && new Set(v).size === v.length);
        } else if (k === "enum" || k === "examples") {
          need(array(v));
        } else if (counts.has(k)) {
          need(Number.isSafeInteger(v) && v >= 0);
        } else if (bounds.has(k)) {
          need(typeof v === "number");
        } else if (strings.has(k)) {
          need(string(v));
        } else if (flags.has(k)) {
          need(typeof v === "boolean");
        } else if (k === "pattern") {
          s[k] = pattern(v, p);
        } else if (k !== "const" && k !== "default") {
          stop("unsupported_keyword", p, k);
        }
      }
      return node;
    }

    const root = scan(copyJSON(raw), "");
    // Match only canonical pointers to schema positions. Never walk arbitrary data,
    // annotations, array aliases or prototype properties to follow a reference.
    for (const node of locations.values()) {
      if (node.s.$ref === undefined) continue;
      const target = locations.get(node.s.$ref);
      if (!target) stop("unresolved_ref", ptr(node.path, "$ref"), "$ref");
      node.s.$ref = target;
      node.edges.push(target);
    }
    // Count the expanded graph without materializing it. Definitions count only
    // when referenced, but unsupported rules and cycles are checked everywhere.
    function measure(n, depth) {
      if (depth > 64) stop("expansion_limit", n.path);
      if (n.active) stop("cyclic_ref", n.path, "$ref");
      if (n.size) return;
      n.active = true;
      n.size = 1;
      n.height = 1;
      for (const child of n.edges) {
        measure(child, depth + 1);
        n.height = Math.max(n.height, 1 + child.height);
        n.size += child.size;
        if (n.size > 16384 || n.height > 64) stop("expansion_limit", n.path);
      }
      n.active = false;
    }
    for (const node of locations.values()) measure(node, 1);
    return root;
  }

  function evaluate(root, value) {
    let remaining = 1000000;
    function spend(n = 1) {
      if ((remaining -= n) < 0) stop("work_limit");
    }
    const names = new WeakMap();
    function keys(x) {
      if (!names.has(x)) names.set(x, Object.keys(x));
      return names.get(x);
    }
    function same(a, b) {
      spend();
      if (string(a) && string(b)) spend(Math.min(a.length, b.length));
      if (a === b) return true;
      if (array(a)) return array(b) && a.length === b.length && a.every((v, i) => same(v, b[i]));
      if (!object(a) || !object(b) || keys(a).length !== keys(b).length) return false;
      return keys(a).every(k => {
        spend(k.length + 1);
        return Object.hasOwn(b, k) && same(a[k], b[k]);
      });
    }

    // An ordinary mismatch returns a diagnostic. Resource limits throw past
    // combinators, so e.g. "not" cannot turn an incomplete check into success.
    function visit(node, x, path) {
      spend();
      const {s, path: at} = node;
      const fail = (keyword, where = path) => ({
        code: "invalid", keyword, path: where, schemaPath: ptr(at, keyword)
      });
      if (s === true) return null;
      if (s === false) return {code: "invalid", keyword: "false", path, schemaPath: at};
      if (s.$ref) {
        const err = visit(s.$ref, x, path);
        if (err) return err;
      }
      const kind = x === null ? "null" : array(x) ? "array" : typeof x;
      if (s.type && !s.type.includes(kind) && !(Number.isInteger(x) && s.type.includes("integer")))
        return fail("type");
      if (Object.hasOwn(s, "const") && !same(s.const, x)) return fail("const");
      if (s.enum && !s.enum.some(v => same(v, x))) return fail("enum");
      if (s.allOf) for (const sub of s.allOf) {
        const err = visit(sub, x, path);
        if (err) return err;
      }
      if (s.anyOf && !s.anyOf.some(sub => !visit(sub, x, path))) return fail("anyOf");
      if (s.oneOf) {
        let hits = 0;
        for (const sub of s.oneOf) {
          if (!visit(sub, x, path) && ++hits > 1) return fail("oneOf");
        }
        if (hits !== 1) return fail("oneOf");
      }
      if (s.not && !visit(s.not, x, path)) return fail("not");
      if (kind === "number") {
        if (x < s.minimum) return fail("minimum");
        if (x > s.maximum) return fail("maximum");
        if (x <= s.exclusiveMinimum) return fail("exclusiveMinimum");
        if (x >= s.exclusiveMaximum) return fail("exclusiveMaximum");
      } else if (kind === "string") {
        if (s.minLength !== undefined || s.maxLength !== undefined) {
          spend(x.length);
          let length = 0;
          for (const _ of x) length++;
          if (length < s.minLength) return fail("minLength");
          if (length > s.maxLength) return fail("maxLength");
        }
        if (s.pattern && !matches(s.pattern, x, spend)) return fail("pattern");
      } else if (kind === "array") {
        if (x.length < s.minItems) return fail("minItems");
        if (x.length > s.maxItems) return fail("maxItems");
        if (s.items || s.prefixItems) {
          for (let i = 0; i < x.length; i++) {
            const sub = s.prefixItems?.[i] ?? s.items;
            if (!sub) break;
            if (sub.s === false && sub === s.items) return fail("items", ptr(path, i));
            const err = visit(sub, x[i], ptr(path, i));
            if (err) return err;
          }
        }
        if (s.uniqueItems) {
          for (let i = 1; i < x.length; i++)
            for (let j = 0; j < i; j++)
              if (same(x[i], x[j])) return fail("uniqueItems", ptr(path, i));
        }
      } else if (kind === "object") {
        if (keys(x).length < s.minProperties) return fail("minProperties");
        if (keys(x).length > s.maxProperties) return fail("maxProperties");
        for (const k of s.required ?? []) {
          spend(k.length + 1);
          if (!Object.hasOwn(x, k)) return fail("required", ptr(path, k));
        }
        if (s.propertyNames || s.properties || s.additionalProperties) {
          for (const k of keys(x)) {
            spend(k.length + 1);
            const where = ptr(path, k);
            if (s.propertyNames) {
              const err = visit(s.propertyNames, k, where);
              if (err) return err;
            }
            const sub = s.properties?.[k] ?? s.additionalProperties;
            if (sub) {
              if (sub.s === false && sub === s.additionalProperties)
                return fail("additionalProperties", where);
              const err = visit(sub, x[k], where);
              if (err) return err;
            }
          }
        }
      }
      return null;
    }
    return visit(root, value, "");
  }

  function inspect(schema) {
    try {
      compile(schema);
      return {supported: true, issues: [], format: "annotation"};
    } catch (problem) {
      if (!(problem instanceof Issue)) throw problem;
      return {supported: false, issues: [{...problem}], format: "annotation"};
    }
  }

  function check(schema, value) {
    let root;
    try {
      root = compile(schema);
      const mismatch = evaluate(root, copyJSON(value));
      return {valid: !mismatch, errors: mismatch ? [mismatch] : [], format: "annotation"};
    } catch (problem) {
      if (!(problem instanceof Issue)) throw problem;
      const {code, keyword, path} = problem;
      const error = {code, keyword, path: root ? path : "", schemaPath: root ? "" : path};
      return {valid: null, errors: [error], format: "annotation"};
    }
  }

  const api = Object.freeze({inspect, check});
  if (typeof module === "object" && module.exports) module.exports = api;
  else globalThis.A09Contract = api;
})();
