/* Pure contract operations. No transport and no dynamic code execution. */
"use strict";
function trialEngine(yaml) {
  const own = (v, k) => v != null && Object.hasOwn(v, k);
  const obj = (x) => x !== null && typeof x === "object" && !Array.isArray(x);
  const ptr = (p, k) =>
    p + "/" + String(k).replaceAll("~", "~0").replaceAll("/", "~1");
  const ensure = (ok, msg) => {
    if (!ok) throw Error(msg);
  };
  const stable = (x) =>
    JSON.stringify(x, (k, v) =>
      obj(v)
        ? Object.fromEntries(
            Object.keys(v)
              .sort()
              .map((k) => [k, v[k]]),
          )
        : v,
    );
  const eq = (a, b) => stable(a) === stable(b);
  const pathID = (verb, path) => {
    // Digest distinguishes paths that differ only in punctuation or case.
    let h = 14695981039346656037n;
    for (const b of new TextEncoder().encode(verb + " " + path))
      h = BigInt.asUintN(64, (h ^ BigInt(b)) * 1099511628211n);
    return (
      verb.toLowerCase() +
      path
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .slice(0, 38) +
      "_" +
      h.toString(16).padStart(16, "0")
    );
  };
  function checkTree(x, n = 0) {
    ensure(n < 45, "嵌套过深 · Depth exceeds 44");
    if (typeof x === "number")
      ensure(
        Number.isFinite(x) && (!Number.isInteger(x) || Number.isSafeInteger(x)),
        "数值超限 · Use strings for large integers",
      );
    if (obj(x) || Array.isArray(x))
      for (const [k, v] of Object.entries(x)) {
        ensure(
          !["__proto__", "constructor", "prototype"].includes(k),
          "请更换保留字段名 · Reserved field " + k,
        );
        checkTree(v, n + 1);
      }
    return x;
  }
  function data(raw) {
    ensure(
      typeof raw === "string" && raw.trim(),
      "请输入文档 · Enter a document",
    );
    ensure(
      new TextEncoder().encode(raw).length <= 1048576,
      "请拆成 1 MiB 以内 · Split into ≤1 MiB",
    );
    const t = raw.trimStart(),
      json = /^[{[]/.test(t);
    let x;
    if (json) {
      try {
        x = JSON.parse(t);
      } catch (e) {
        throw Error("JSON 格式错误 · Invalid JSON. " + e.message.slice(0, 150));
      }
    }
    if (yaml) {
      try {
        const parsed = yaml.load(t, {
          schema: yaml.JSON_SCHEMA,
          maxDepth: 44,
          maxAliases: 0,
        });
        if (!json) x = parsed;
      } catch (e) {
        throw Error(
          "检查缩进、重名键或别名 · Check indentation, duplicate keys and aliases. " +
            String(e.reason ?? e.message).slice(0, 165) +
            (e.mark ? " · L" + (e.mark.line + 1) : ""),
        );
      }
    } else ensure(json, "JSON required");
    return checkTree(x);
  }
  function parse(raw, format = "auto") {
    ensure(
      typeof raw === "string" && raw.trim(),
      "内容为空 · Paste a specification or README",
    );
    ensure(
      new TextEncoder().encode(raw).length <= 1048576,
      "请拆成 1 MiB 以内 · Split into ≤1 MiB",
    );
    if (
      format === "readme" ||
      (format === "auto" &&
        !/^\s*[{[]/.test(raw) &&
        !/^["']?(?:openapi|tools|commands|result)["']?\s*:/m.test(raw.trimStart()) &&
        /^\s*(?:#|[-*] |[\x60]*\s*(?:GET|POST|PATCH|PUT|DELETE)\s+\/)/im.test(
          raw,
        ))
    ) {
      const candidates = [];
      raw.split(/\r?\n/).forEach((s, i) => {
        const match = s.match(
          /\b(GET|HEAD|POST|PATCH|PUT|DELETE|OPTIONS|TRACE)\s+(\/[^\s\x60)<>]*)/i,
        );
        if (match)
          candidates.push({
            line: i + 1,
            route: match[1].toUpperCase() + " " + match[2],
            text: s.trim(),
            evidence_kind: "candidate",
            verified: null,
          });
      });
      return { format: "README", cards: [], candidates };
    }
    return inspect(data(raw));
  }
  function inspect(doc) {
    const structured = obj(doc) && !own(doc,"openapi") &&
      (own(doc,"commands") || own(doc,"tools") || own(doc.result,"tools"));
    if (!structured) ensure(
      obj(doc) && /^3\.[01]\.\d+$/.test(doc.openapi) && obj(doc.paths),
      "请提供 OpenAPI 3.0 / 3.1、MCP tools 或 CLI commands · Expected OpenAPI 3.0/3.1 with paths, tools or commands",
    );
    checkTree(doc);
    const cards = [],
      ids = new Set();
    let budget = 16000, schemaRoot = doc;
    function resolve(v, src, chain = []) {
      while (obj(v) && own(v, "$ref")) {
        const ref = v.$ref;
        ensure(
          typeof ref === "string" && ref.startsWith("#/"),
          "不读取外部引用 · Only local references at " + src,
        );
        ensure(
          !chain.includes(ref) && chain.length < 24,
          "引用循环或过深 · Cyclic or deep reference at " + src,
        );
        ensure(
          Object.keys(v).every((k) =>
            ["$ref", "summary", "description"].includes(k),
          ),
          "请展开引用的附加条件 · Inline siblings of $ref at " + src,
        );
        chain = [...chain, ref];
        src = decodeURIComponent(ref);
        v = schemaRoot;
        for (const k of src.slice(2).split("/")) {
          ensure(!/~(?![01])/.test(k), "错误引用 · Invalid pointer " + src);
          const key = k.replace(/~1/g, "/").replace(/~0/g, "~");
          ensure(own(v, key), "找不到引用 · Missing reference " + src);
          v = v[key];
        }
      }
      ensure(obj(v), "缺少对象 · Object expected at " + src);
      return { v, src, chain };
    }
    function schema(raw, p, paths, label, stack = []) {
      const { v, src, chain } = resolve(raw, p, stack);
      ensure(
        --budget >= 0 && label.length < 900,
        "请减小模式 · Reduce schema size",
      );
      paths[label] = src;
      const s = { ...v };
      if (structured) {
        if (own(s, "$schema")) {
          ensure(s.$schema === "https://json-schema.org/draft/2020-12/schema",
            "仅支持 2020-12 子集 · Unsupported dialect at " + src);
          delete s.$schema;
        }
        if (obj(s.$defs)) delete s.$defs;
        ensure(!own(s,"nullable"), "请用 type 指定空值 · Use a type union at " + src);
      }
      for (const k of Object.keys(s)) {
        ensure(
          [
            "title",
            "type",
            "properties",
            "required",
            "additionalProperties",
            "items",
            "minimum",
            "maximum",
            "minLength",
            "maxLength",
            "minItems",
            "maxItems",
            "enum",
            "const",
            "description",
            "example",
            "examples",
            "default",
            "nullable",
            "deprecated",
          ].includes(k) || k.startsWith("x-"),
          "不支持的规则 · Unsupported keyword " + ptr(src, k),
        );
      }
      if (!s.type && s.properties) s.type = "object";
      if (
        s.nullable === true &&
        !structured && doc.openapi.startsWith("3.0.") &&
        typeof s.type === "string"
      )
        s.type = [s.type, "null"];
      delete s.nullable;
      ensure(
        s.type &&
          [s.type].flat().length > 0 &&
          [s.type]
            .flat()
            .every((t) =>
              [
                "number",
                "integer",
                "boolean",
                "null",
                "string",
                "array",
                "object",
              ].includes(t),
            ),
        "请补充 type · Specify type at " + src,
      );
      for (const k of [
        "minimum",
        "maximum",
        "minItems",
        "maxItems",
        "minLength",
        "maxLength",
      ])
        if (own(s, k))
          ensure(
            Number.isFinite(s[k]) &&
              (!/Items|Length/.test(k) ||
                (Number.isInteger(s[k]) && s[k] >= 0)),
            "无效范围 · Invalid bound " + ptr(src, k),
          );
      if (own(s, "enum"))
        ensure(
          Array.isArray(s.enum) && s.enum.length,
          "无效枚举 · Invalid enum " + src,
        );
      if (own(s, "required"))
        ensure(
          Array.isArray(s.required) &&
            s.required.every((k) => typeof k === "string"),
          "无效必填列表 · Invalid required " + src,
        );
      if (own(s, "properties")) {
        ensure(obj(s.properties), "对象属性错误 · Expected properties " + src);
        s.properties = Object.fromEntries(
          Object.entries(s.properties).map(([k, v]) => [
            k,
            schema(
              v,
              ptr(src + "/properties", k),
              paths,
              label + "." + k,
              chain,
            ),
          ]),
        );
      }
      if (own(s, "items"))
        s.items = schema(s.items, src + "/items", paths, label + "[]", chain);
      if (
        own(s, "additionalProperties") &&
        typeof s.additionalProperties !== "boolean"
      )
        s.additionalProperties = schema(
          s.additionalProperties,
          src + "/additionalProperties",
          paths,
          label + ".*",
          chain,
        );
      return s;
    }
    function example(v) {
      if (own(v, "example")) return { value: v.example, origin: "example" };
      if (Array.isArray(v.examples) && v.examples.length)
        return { value: v.examples[0], origin: "examples/0" };
      if (obj(v.examples))
        for (const [k, e] of Object.entries(v.examples))
          if (own(e, "value"))
            return { value: e.value, origin: ptr("examples", k) + "/value" };
      if (own(v, "default")) return { value: v.default, origin: "default" };
      if (own(v, "const")) return { value: v.const, origin: "const" };
      if (Array.isArray(v.enum) && v.enum.length)
        return { value: v.enum[0], origin: "enum/0" };
    }
    function sample(s, depth = 0) {
      ensure(depth < 25 && --budget > 0, "示例过大 · Reduce sample size");
      const x = example(s);
      if (x) return x.value;
      const t = [s.type].flat()[0];
      if (t === "object")
        return Object.fromEntries(
          Object.entries(s.properties ?? {})
            .filter(([k, v]) => s.required?.includes(k) || example(v))
            .map(([k, v]) => [k, sample(v, depth + 1)]),
        );
      if (t === "array")
        return s.items
          ? Array.from(
              {
                length: Math.min(
                  s.maxItems ?? 10,
                  Math.max(1, s.minItems ?? 0),
                  10,
                ),
              },
              () => sample(s.items, depth + 1),
            )
          : [];
      if (t === "string")
        return "value"
          .padEnd(Math.min(s.minLength ?? 1, 120), "x")
          .slice(0, s.maxLength ?? 120);
      if (t === "boolean") return false;
      if (t === "null") return null;
      const n = Math.max(
        s.minimum ?? -Infinity,
        Math.min(s.maximum ?? Infinity, 1),
      );
      return t === "integer" ? Math.ceil(n) : n;
    }
    const warnings = [];
    if (structured) {
      const cli = own(doc, "commands"),
        kind = cli ? "cli" : "mcp",
        method = kind.toUpperCase(),
        nested = own(doc, "result"),
        list = cli ? doc.commands : nested ? doc.result?.tools : doc.tools,
        prefix = cli ? "#/commands" : nested ? "#/result/tools" : "#/tools";
      ensure(Number(cli) + Number(nested) + Number(own(doc, "tools")) === 1 &&
        Array.isArray(list) && list.length > 0 && list.length <= 250 &&
        !own(doc, "error") && !own(doc, "paths"),
        "一次只导入一种清单，含 1–250 项 · Use one tools, result.tools or commands list with 1–250 entries");
      ensure(!own(doc,"schema") || doc.schema !== "capability-catalog/1",
        "请使用原始定义。导出的目录请在选型工具中打开 · Use the original definition here. Open a catalog in the tool picker.");
      const oneLine = (x) => typeof x === "string" && x.trim() === x &&
        x.length > 0 && x.length <= 512 && !/[\x00-\x1f\x7f]/.test(x);
      if (!cli && (nested ? doc.result : doc).nextCursor)
        warnings.push("仅含本页工具 · More pages exist. Only this one was checked.");
      for (const [i, op] of list.entries()) {
        const src = ptr(prefix, i);
        ensure(obj(op) && oneLine(op.name), "名称无效 · Invalid name at " + src);
        const path = op.name, id = pathID(method, "/" + path), route = method + " " + path;
        ensure(!ids.has(id), "同名项 · Duplicate entry at " + src);
        ids.add(id);
        const m = op["x-capability"] ?? {};
        const hint = cli ? undefined : op.annotations?.readOnlyHint;
        const versionPath = own(m, "version") ? src + "/x-capability/version" :
          own(op, "version") ? src + "/version" :
          own(doc.serverInfo, "version") ? "#/serverInfo/version" : own(doc, "version") ? "#/version" : null;
        const meta = {
          version: m.version ?? op.version ?? doc.serverInfo?.version ?? doc.version ?? null,
          offline: m.offline ?? null, read_only: m.read_only ?? hint ?? null,
          cost: m.cost ?? null, input_kind: m.input_kind ?? null,
        };
        const sources = {
          route: src, operationId: src + "/name", security: null,
          summary: own(op,"title") ? src + "/title" : own(op,"summary") ? src + "/summary" : null,
          description: own(op,"description") ? src + "/description" : null,
          metadata: Object.fromEntries(Object.keys(meta).map((k) => [k, k === "version" ? versionPath :
            own(m,k) ? src + "/x-capability/" + k :
            k === "read_only" && hint !== undefined ? src + "/annotations/readOnlyHint" : null])),
          input: {}, output: {}, sample: {}, response: null,
        };
        const c = {
          kind, id, route, path, method, operationId: path, summary: String(op.title ?? op.summary ?? ""),
          description: String(op.description ?? ""), mode: meta.read_only === false ? "preview" : "mock",
          security: null, grant: null, quota: null, "x-capability": meta, sources,
          inputSchema: {type:"object", properties:{}, required:[]}, outputSchema:null,
          request:{}, status:null, errors:[], notes:[],
        };
        try {
          ensure(obj(m) && [null,true,false].includes(meta.offline) &&
            [null,true,false].includes(meta.read_only) &&
            (hint === undefined || (typeof hint === "boolean" && hint === meta.read_only)) &&
            [null,"text","image","json","pdf","csv"].includes(meta.input_kind) &&
            (meta.cost === null || (Number.isFinite(meta.cost) && meta.cost >= 0)) &&
            (meta.version === null || oneLine(meta.version)),
            "请检查版本或能力声明 · Check version and capability metadata at " + src);
          for (const k of ["title","summary","description"])
            ensure(!own(op,k) || typeof op[k] === "string","文字格式错误 · Expected text at " + ptr(src,k));
          const options = cli && own(op, "options");
          ensure(!options || !own(op,"inputSchema"),
            "请保留一种参数定义 · Choose options or inputSchema at " + src);
          if (options) {
            ensure(Array.isArray(op.options),"选项应为列表 · Expected options array at " + src);
            const s = c.inputSchema;
            s.additionalProperties = false;
            sources.input.$ = src + "/options";
            for (const [j,o] of op.options.entries()) {
              const p = ptr(sources.input.$,j);
              ensure(obj(o) && oneLine(o.name) && !own(s.properties,o.name) &&
                !["__proto__","constructor","prototype"].includes(o.name) &&
                (!own(o,"required") || typeof o.required === "boolean"),
                "参数名重复或选项不合法 · Duplicate or invalid option at " + p);
              const {name,required,...rules} = o;
              schemaRoot = rules;
              s.properties[name] = schema({type:"string",...rules},p,sources.input,"$."+name);
              if (required) s.required.push(name);
            }
          } else {
            schemaRoot = op.inputSchema;
            const s = schema(op.inputSchema,src + "/inputSchema",sources.input,"$");
            ensure(s.type === "object","参数应为对象 · Expected object input at " + src);
            s.properties ??= {};
            s.required ??= [];
            ensure(new Set(s.required).size === s.required.length && s.required.every(k => own(s.properties,k)) &&
              Object.keys(s.properties).every(oneLine), "请为必填参数提供定义 · Check required fields and names at " + src);
            c.inputSchema = s;
          }
          c.request = sample(c.inputSchema);
          if (own(op,"outputSchema")) {
            schemaRoot = op.outputSchema;
            const output = schema(op.outputSchema, src + "/outputSchema",sources.output,"$");
            ensure(cli || output.type === "object","MCP 输出应为对象 · Expected object output at " + src);
            c.outputSchema = output;
            const fixed = example(output);
            c.response = fixed ? fixed.value : sample(output);
            sources.response = fixed ? sources.output.$ + "/" + fixed.origin : "synthetic";
          }
        } catch (e) {
          c.errors.push(e.message);
        }
        c.fits = [route,"检查参数 / check arguments","版本对比 / compare versions"];
        c.excludes = ["执行命令 / run commands","访问服务 / contact servers"];
        c.unknowns = ["security","grant","quota",...Object.keys(meta).filter(k=>meta[k]===null),
          ...(!c.outputSchema ? ["outputSchema"] : [])];
        cards.push(c);
      }
      ensure(JSON.stringify(cards).length <= 4*1024*1024, "展开后过大 · Split expanded document");
      return {format:cli ? "CLI · commands" : "MCP · tools/list", cards, warnings};
    }
    for (const path of Object.keys(doc.paths).sort()) {
      if (path.startsWith("x-")) continue;
      ensure(
        /^\/[^\s?#]*$/.test(path) && path.length < 400,
        "请检查路径 · Check path " + path,
      );
      let group;
      try {
        group = resolve(doc.paths[path], ptr("#/paths", path));
      } catch (e) {
        warnings.push(e.message);
        continue;
      }
      for (const method of [
        "get",
        "head",
        "options",
        "post",
        "put",
        "patch",
        "delete",
        "trace",
      ]) {
        if (!own(group.v, method)) continue;
        ensure(
          cards.length < 250,
          "单次最多 250 个操作 · Split into ≤250 operations",
        );
        const op = group.v[method],
          src = group.src + "/" + method,
          verb = method.toUpperCase();
        ensure(obj(op), "操作须为对象 · Expected operation at " + src);
        const id = pathID(verb, path),
          route = verb + " " + path;
        ensure(!ids.has(id), "路径 ID 冲突 · Route collision");
        ids.add(id);
        const m = op["x-capability"] ?? {},
          security = own(op, "security") ? op.security : doc.security;
        const read =
          ["get", "head", "options"].includes(method) && m.read_only !== false;
        const meta = {
          version:
            String(m.version ?? doc.info?.version ?? "").slice(0, 512) || null,
          offline: typeof m.offline === "boolean" ? m.offline : null,
          read_only: read,
          cost: Number.isFinite(m.cost) && m.cost >= 0 ? m.cost : null,
          input_kind: ["text", "json", "csv", "image", "pdf"].includes(
            m.input_kind,
          )
            ? m.input_kind
            : null,
        };
        const sources = {
          route: src,
          summary: own(op, "summary") ? src + "/summary" : null,
          operationId: own(op, "operationId") ? src + "/operationId" : null,
          security: own(op, "security")
            ? src + "/security"
            : security !== undefined
              ? "#/security"
              : null,
          description: own(op, "description") ? src + "/description" : null,
          metadata: Object.fromEntries(
            Object.keys(meta).map((k) => [
              k,
              own(m, k)
                ? src + "/x-capability/" + k
                : k === "read_only"
                  ? src
                  : k === "version" && doc.info?.version
                    ? "#/info/version"
                    : null,
            ]),
          ),
          input: { $: src },
          output: {},
          sample: {},
        };
        const errors = [],
          notes = [];
        const input = {
            type: "object",
            properties: {},
            required: [],
            additionalProperties: false,
          },
          request = {};
        const c = {
          id,
          route,
          path,
          method: verb,
          operationId:
            typeof op.operationId === "string" ? op.operationId : null,
          summary: String(op.summary ?? ""),
          description: String(op.description ?? ""),
          mode: read ? "mock" : "preview",
          security: security ?? null,
          grant: null,
          quota: null,
          "x-capability": meta,
          sources,
          inputSchema: input,
          outputSchema: null,
          request,
          status: null,
          errors,
          notes,
        };
        if (!c.operationId) notes.push("缺少操作名 · No operationId");
        try {
          if (security !== undefined)
            ensure(
              Array.isArray(security) &&
                security.every(
                  (o) =>
                    obj(o) &&
                    Object.values(o).every(
                      (a) =>
                        Array.isArray(a) &&
                        a.every((k) => typeof k === "string"),
                    ),
                ),
              "鉴权声明无效 · Invalid security at " + src,
            );
          const params = new Map();
          for (const { v, src: root } of [group, { v: op, src }]) {
            const keys = new Set();
            ensure(
              v.parameters === undefined || Array.isArray(v.parameters),
              "参数列表应为数组 · Check " + root + "/parameters",
            );
            for (const [i, raw] of (v.parameters ?? []).entries()) {
              const p = resolve(raw, root + "/parameters/" + i),
                x = p.v,
                key = x.in + "." + x.name;
              ensure(
                typeof x.name === "string" &&
                  x.name.trim() === x.name &&
                  x.name.length > 0 &&
                  x.name.length <= 512 &&
                  !/[\x00-\x1f]/.test(x.name) &&
                  !["__proto__", "constructor", "prototype"].includes(x.name) &&
                  ["query", "path"].includes(x.in),
                "只接受 query/path 和普通名称 · Check " + p.src,
              );
              ensure(!keys.has(key), "参数重名 · Duplicate parameter " + p.src);
              keys.add(key);
              ensure(
                x.required === undefined || typeof x.required === "boolean",
                "必填声明应为布尔值 · Check " + p.src,
              );
              if (x.in === "path")
                ensure(
                  path.includes("{" + x.name + "}") && x.required === true,
                  "检查路径必填参数 · Path parameter must be required " + p.src,
                );
              params.set(key, p);
            }
          }
          for (const [, k] of path.matchAll(/\{([^{}]+)\}/g))
            ensure(
              params.has("path." + k),
              "缺少路径参数 · Missing path parameter " + k + " at " + src,
            );
          function field(k, p, r, required) {
            ensure(
              !own(input.properties, k),
              "参数名冲突 · Name conflict " + k,
            );
            const s = schema(r.schema, p + "/schema", sources.input, "$." + k);
            input.properties[k] = s;
            if (required) input.required.push(k);
            const ex = example(r) ?? example(s);
            if (required || ex) {
              request[k] = ex ? ex.value : sample(s);
              sources.sample[k] = ex
                ? (example(r) ? p : sources.input["$." + k]) + "/" + ex.origin
                : "synthetic";
            }
          }
          for (const [key, { v: x, src: p }] of params) {
            const k =
              x.name === "body" ||
              [...params.values()].filter((o) => o.v.name === x.name).length > 1
                ? key
                : x.name;
            field(k, p, x, x.required === true);
            input.properties[k]["x-in"] = x.in;
            if (x.description) input.properties[k].description = x.description;
          }
          if (own(op, "requestBody")) {
            const { v: b, src: p } = resolve(
              op.requestBody,
              src + "/requestBody",
            );
            ensure(
              b.required === undefined || typeof b.required === "boolean",
              "请检查请求体 · Check required at " + p,
            );
            const mime = b.content?.["application/json"];
            ensure(
              obj(mime),
              "仅支持 JSON 请求体 · Expected application/json at " + p,
            );
            field(
              "body",
              ptr(p + "/content", "application/json"),
              mime,
              b.required === true,
            );
          }
        } catch (e) {
          errors.push(e.message);
        }
        try {
          const status = Object.keys(op.responses ?? {})
            .sort()
            .find((k) => /^2\d\d$/.test(k));
          if (status) {
            c.status = Number(status);
            const { v: r, src: p } = resolve(
              op.responses[status],
              src + "/responses/" + status,
            );
            const mime = r.content?.["application/json"],
              loc = ptr(p + "/content", "application/json");
            if (mime?.schema) {
              c.outputSchema = schema(
                mime.schema,
                loc + "/schema",
                sources.output,
                "$",
              );
              const ex = example(mime) ?? example(c.outputSchema);
              c.response = ex ? ex.value : sample(c.outputSchema);
              sources.response = ex
                ? (example(mime) ? loc : sources.output.$) + "/" + ex.origin
                : "synthetic";
            }
          }
          if (!c.outputSchema)
            notes.push(
              "缺少成功响应的 JSON 模式 · No 2xx JSON schema at " +
                src +
                "/responses",
            );
        } catch (e) {
          errors.push(e.message);
        }
        c.fits = [
          route + " · 核对参数 / inspect inputs",
          read ? "离线试填 / mock locally" : "检查写入预演 / preview writes",
          "版本对比 / compare versions",
        ];
        c.excludes = [
          "真实业务结果 / live business data",
          "判断授权 / permission checks",
          "测试线上写入 / external writes",
        ];
        c.unknowns = [
          "grant",
          "quota",
          ...Object.keys(meta).filter((k) => meta[k] === null),
          ...(!sources.security ? ["security"] : []),
          ...(!c.outputSchema ? ["outputSchema"] : []),
        ];
        cards.push(c);
      }
    }
    for (const c of cards) {
      if (
        c.operationId &&
        cards.filter((x) => x.operationId === c.operationId).length > 1
      )
        c.notes.push("操作名重复 · Duplicate operationId");
      if (c.summary && cards.filter((x) => x.summary === c.summary).length > 1)
        c.notes.push("摘要重复 · Duplicate summary");
    }
    ensure(
      cards.length || warnings.length,
      "未找到接口 · No operations under paths",
    );
    ensure(
      JSON.stringify(cards).length <= 4 * 1024 * 1024,
      "展开后过大 · Split expanded document",
    );
    return { format: "OpenAPI " + doc.openapi, cards, warnings };
  }
  function validate(s, v, source) {
    const errors = [];
    function visit(s, v, k, p) {
      const location = source[p] ?? source.$;
      const fail = (message, path = k, src = location) => {
        if (errors.length < 30) errors.push({ path, message, source: src });
      };
      const type = Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
      if (
        ![s.type]
          .flat()
          .some((t) => t === type || (t === "integer" && Number.isInteger(v)))
      )
        return fail("应为 / expected " + s.type);
      if (
        (s.enum && !s.enum.some((x) => eq(x, v))) ||
        (own(s, "const") && !eq(v, s.const))
      )
        fail("不在允许值中 · Value not allowed");
      if (
        type === "number" &&
        (v < s.minimum || v > s.maximum || !Number.isFinite(v))
      )
        fail("数值超限 · Out of bounds");
      if (
        type === "string" &&
        ([...v].length < s.minLength || [...v].length > s.maxLength)
      )
        fail("长度超限 · Check length");
      if (type === "array") {
        if (v.length < s.minItems || v.length > s.maxItems)
          fail("数组长度错误 · Check item count");
        if (s.items)
          v.forEach((x, i) => visit(s.items, x, k + "[" + i + "]", p + "[]"));
      } else if (obj(v)) {
        for (const name of s.required ?? [])
          if (!own(v, name))
            fail(
              "缺少必填值 · Required",
              k + "." + name,
              source[p + "." + name] ?? location,
            );
        for (const [name, x] of Object.entries(v)) {
          if (own(s.properties, name))
            visit(s.properties[name], x, k + "." + name, p + "." + name);
          else if (s.additionalProperties === false)
            fail("未知字段 · Unexpected field", k + "." + name);
          else if (obj(s.additionalProperties))
            visit(s.additionalProperties, x, k + "." + name, p + ".*");
        }
      }
    }
    visit(s, v, "$", "$");
    return errors;
  }
  function run(c, args = c.request, response = undefined) {
    const out = {
      schema_version: "trial-result/1",
      route: c.route,
      id: c.id,
      request: args,
      evidence_kind: "declaration",
      grant: null,
      invoked: false,
      external_requests: 0,
      request_valid: null,
      response_valid: null,
      errors: [],
    };
    function finish(outcome, values = {}) {
      return { ...out, ...values, outcome };
    }
    if (c.errors.length)
      return finish("unsupported", {
        errors: c.errors.map((message) => ({
          message,
          path: "$",
          source: c.sources.route,
        })),
      });
    const bad = validate(c.inputSchema, args, c.sources.input);
    out.request_valid = !bad.length;
    if (bad.length) return finish("invalid_request", { errors: bad });
    if (c.mode === "preview") return finish("preview");
    if (!c.outputSchema) return finish(c.kind && response === undefined ? "input_pass" : "unverified");
    out.evidence_kind = response === undefined ? "mock" : "provided_sample";
    out.status = c.status;
    out.response = response === undefined ? c.response : response;
    const issues = validate(c.outputSchema, out.response, c.sources.output);
    return finish(issues.length ? "invalid_response" : "contract_pass", {
      errors: issues,
      response_valid: !issues.length,
    });
  }
  function catalog(doc, source = "trials") {
    ensure(/^[a-zA-Z0-9_-]{1,80}$/.test(source), "Use a short source name");
    const tools = doc.cards
      .filter((c) => !c.errors.length)
      .map((c) => {
        const name = c.kind ? c.path : c.id,
          meta = c["x-capability"];
        return {
          id: source + ":" + (c.kind || "openapi") + ":" + name,
          kind: c.kind || "openapi",
          source,
          name,
          description: [c.summary, c.description, c.kind ? null : c.operationId, c.route]
            .filter(Boolean)
            .join(" · ")
            .slice(0, 8000),
          inputSchema: c.inputSchema,
          required: c.inputSchema.required,
          route: c.route,
          ...meta,
          partial:
            !!doc.warnings?.length ||
            doc.cards.some((x) => x.errors.length > 0),
          "x-capability": meta,
        };
      });
    ensure(
      tools.length,
      "无可导出接口 · Resolve unsupported definitions first",
    );
    return { schema: "capability-catalog/1", tools };
  }
  function diff(a, b, trial = null) {
    ensure(
      a.cards.length && b.cards.length,
      "需要两份同类定义 · Provide two specifications of the same kind",
    );
    ensure((a.cards[0].kind ?? "openapi") === (b.cards[0].kind ?? "openapi"),
      "请比较同一类型的定义 · Compare two specifications of the same kind");
    const changes = [];
    const map = (doc) => new Map(doc.cards.map((c) => [c.route, c]));
    const old = map(a),
      now = map(b);
    for (const route of [...new Set([...old.keys(), ...now.keys()])].sort()) {
      const x = old.get(route),
        y = now.get(route);
      const checked = trial && x && trial.route === x.route && trial.id === x.id;
      const args = checked ? trial.request : x?.request;
      const response = checked && own(trial,"response") ? trial.response : x?.response;
      const before = x ? run(x, args, response) : null;
      if (!x || !y) {
        changes.push({
          route,
          change: x ? "removed" : "added",
          before: before?.outcome ?? null,
          sample: checked ? "last_run" : "default",
          invalidated: !!x && before.request_valid === true,
          after: y ? run(y).outcome : null,
          fields: [],
        });
        continue;
      }
      const fields = [];
      function walk(a, b, p) {
        if (eq(a, b)) return;
        if (obj(a) && obj(b))
          for (const k of [
            ...new Set([...Object.keys(a), ...Object.keys(b)]),
          ].sort())
            walk(a[k], b[k], ptr(p, k));
        else fields.push({ field: p, old: a ?? null, new: b ?? null });
      }
      for (const k of [
        "inputSchema",
        "outputSchema",
        "mode",
        "status",
        "request",
        "response",
        "security",
        "errors",
        "summary",
        "description",
        "operationId",
        "x-capability",
      ]) {
        const select = (o) =>
          k === "x-capability" ? { ...o[k], version: undefined } : o[k];
        walk(select(x), select(y), "/" + k);
      }
      if (fields.length) {
        const after = run(y, args, response);
        changes.push({
          route,
          change: "modified",
          sample: checked ? "last_run" : "default",
          fields,
          before: before.outcome,
          after: after.outcome,
          issues: after.errors,
          invalidated:
            (before.request_valid === true && after.request_valid !== true) ||
            (before.outcome === "contract_pass" &&
              (after.outcome !== "contract_pass" || x.status !== y.status)),
        });
      }
    }
    return changes;
  }
  return {
    inspect,
    parse,
    data,
    validate,
    run,
    catalog,
    diff,
    stable,
    checkTree,
  };
}
if (typeof module !== "undefined" && module.exports)
  module.exports = trialEngine(require("./vendor/yaml.js"));
else globalThis.Trials = trialEngine(globalThis.jsyaml);

// A downloaded client runs only this local program. Documents remain data.
function sampleClient() {
  const fs = require("node:fs");
  const read = (name) => fs.readFileSync(name, "utf8");
  const args = process.argv.slice(2);
  const base = JSON.parse(read("case.json"));
  const src = args[0] || base.input_file;
  const input = read(src);
  const fixed = input === base.input;
  const actual = workshop(
    base.source === "js-yaml" ? require("./yaml.cjs") : null,
    base.source === "fflate" ? require("./zip.cjs") : null,
  )(base.id, input);
  if (fixed && actual !== base.expected)
    throw Error("Output differs from the original expectation");
  const path = args[1] || base.output_file;
  fs.writeFileSync(path, actual, { flag: "wx" });
  if (read(path) !== actual) throw Error("Output failed its read-back check");
  console.log(
    (fixed ? "PASS · verified fixture" : "CUSTOM · no gold output") +
      " · " +
      path,
  );
}
function contractClient() {
  const fs = require("node:fs");
  const read = (name) => JSON.parse(fs.readFileSync(name, "utf8"));
  const c = read("card.json");
  const args = read(process.argv[2] || "request.json");
  const api = trialEngine();
  const receipt = read("receipt.json");
  const hasResponse = fs.existsSync("response.json");
  if (!hasResponse && Object.hasOwn(receipt,"response"))
    throw Error("Restore response.json to replay this trial");
  const response = hasResponse ? read("response.json") : undefined;
  const unchanged = receipt.evidence_kind === "mock" &&
    api.stable(response) === api.stable(c.response) &&
    api.stable(response) === api.stable(receipt.response);
  const check = api.run(c, args, unchanged ? undefined : response);
  console.log(JSON.stringify(check, null, 2));
  if (!["contract_pass","input_pass"].includes(check.outcome))
    process.exitCode = check.outcome === "preview" ? 4 : 3;
}
function packageFiles(card, report) {
  const json = (x) => JSON.stringify(x, null, 2) + "\n";
  const files = {
    "card.json": json(card),
    "request.json": json(report.request),
    "receipt.json": json(report),
    "client.cjs":
      '"use strict";\n' +
      trialEngine.toString() +
      "\n(" +
      contractClient.toString() +
      ")();\n",
    "README.md":
      "# " +
      card.route +
      "\n\nNode.js 18+\n\n    node client.cjs\n    node client.cjs other.json\n\n本地检查已保存的请求和响应。不会联网或测试授权。退出 0 表示契约相符或仅参数通过（input_pass），3 代表失败或证据不足，4 表示写入预演。先检查文件中的示例再分享。\n\nLocal contract check only. No connection or authorization test. Exit 0 means a schema match or an input-only check (input_pass), 3 invalid or unverified, 4 preview. Review all example data before sharing.\n",
  };
  if (Object.hasOwn(report, "response"))
    files["response.json"] = json(report.response);
  return files;
}
function sampleFiles(book, r, input = r.input) {
  const files = {
    "case.json": JSON.stringify(r, null, 2) + "\n",
    [r.input_file]: input,
    "run.cjs":
      '"use strict";\n' +
      book.workshop.toString() +
      "\n(" +
      sampleClient.toString() +
      ")();\n",
    "README.md":
      "# " +
      r.title +
      " · " +
      r.title_en +
      "\n\nNode.js 18+\n\n    node run.cjs\n    node run.cjs " +
      r.input_file +
      " result-2." +
      r.output_file.split(".").pop() +
      "\n\n" +
      r.assertion +
      "\n\n" +
      r.assertion_en +
      "\n\n核对原始试样的全部输出字节。自定义输入无标准答案。新文件名可避免覆盖。\n\nOriginal fixture checked byte for byte. Custom inputs have no oracle. Choose a fresh filename to rerun.\n",
  };
  const dep = { "js-yaml": "yaml", fflate: "zip" }[r.source];
  if (dep) {
    files[dep + ".cjs"] = book.vendors[dep + ".js"];
    files["LICENSE-" + dep + ".txt"] = book.vendors["LICENSE-" + dep + ".txt"];
  }
  return files;
}
function exampleCatalog(book, source = "samples") {
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(source))
    throw Error("Use a short source name");
  return {
    schema: "capability-catalog/1",
    tools: book.entries.map((r) => {
      const name = r.id;
      const meta = {
        offline: true,
        read_only: true,
        cost: 0,
        version: r.version,
        input_kind: r.input_file.endsWith(".csv") ? "csv" : "text",
      };
      const inputSchema = {
        type: "object",
        properties: {
          input: {
            type: "string",
            description: "UTF-8 text (up to 200000 bytes)",
          },
        },
        required: ["input"],
        additionalProperties: false,
      };
      return {
        id: source + ":cli:" + name,
        kind: "cli",
        source,
        name,
        ...meta,
        "x-capability": meta,
        inputSchema,
        required: inputSchema.required,
        route: null,
        partial: false,
        description: [
          r.title,
          r.title_en,
          r.assertion,
          r.assertion_en,
          r.command,
        ].join(" · "),
      };
    }),
  };
}
function fresh(r, records, at = Date.now()) {
  const row = records
    .filter(
      (x) => x.id === r.id && x.version === r.version && x.digest === r.digest,
    )
    .at(-1);
  if (
    !row ||
    row.mode !== "child_process" ||
    row.input_kind !== "synthetic" ||
    !row.environment ||
    r.account ||
    r.network
  )
    return "untested";
  const age = at - Date.parse(row.at);
  return !Number.isFinite(age) || age < 0 || age > 30 * 86400000
    ? "expired"
    : row.outcome;
}
if (typeof module !== "undefined" && module.exports)
  Object.assign(module.exports, {
    sampleFiles,
    packageFiles,
    fresh,
    exampleCatalog,
  });
else
  Object.assign(globalThis.Trials, {
    sampleFiles,
    packageFiles,
    fresh,
    exampleCatalog,
  });
