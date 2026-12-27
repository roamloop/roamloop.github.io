/* Browser companion to the original trial engine. Keep raw inputs outside trial cards. */
(function () {
  "use strict";
  const node = typeof module === "object" && module.exports;
  const kit = node ? require("./core.js") : globalThis.Trials;
  const contract = node ? require("./contract.js") : globalThis.A09Contract;
  const own = Object.hasOwn;
  const object = x => x !== null && typeof x === "object" && !Array.isArray(x);
  const text = x => typeof x === "string";
  const line = x => text(x) && x.trim() === x && x.length > 0 &&
    x.length <= 512 && !/[\x00-\x1f\x7f]/.test(x);

  // The classic parser verifies the envelope, list size and unique names. Its
  // cards can also have errors *before* reaching the input schema. Validate the
  // declaration on every row before offering a separate, input-only verdict.
  function parse(raw, kind = "auto") {
    const doc = kit.parse(raw, kind);
    if (doc.cards[0]?.kind !== "mcp") return {doc, inputs: null};
    const source = kit.data(raw);
    const page = source.result ?? source;
    const need = (ok, at) => {
      if (!ok) throw Error("请检查工具声明 · Invalid tool declaration at " + at);
    };
    if (own(page, "nextCursor")) need(text(page.nextCursor), "#/nextCursor");
    if (own(source, "serverInfo")) need(object(source.serverInfo), "#/serverInfo");
    for (const holder of [source, source.serverInfo])
      if (holder?.version != null) need(line(holder.version), "#/version");

    const inputs = page.tools.map((tool, i) => {
      const card = doc.cards[i];
      const at = card.sources.route;
      need(card.kind === "mcp" && card.operationId === tool.name && line(tool.name), at + "/name");
      for (const k of ["title", "summary", "description"])
        if (own(tool, k)) need(text(tool[k]), at + "/" + k);
      for (const k of ["annotations", "x-capability", "_meta", "execution"])
        if (own(tool, k)) need(object(tool[k]), at + "/" + k);
      const a = tool.annotations ?? {};
      if (own(a, "title")) need(text(a.title), at + "/annotations/title");
      for (const k of ["readOnlyHint", "destructiveHint", "idempotentHint", "openWorldHint"])
        if (own(a, k)) need(typeof a[k] === "boolean", at + "/annotations/" + k);
      if (tool.execution && own(tool.execution, "taskSupport"))
        need(["forbidden", "optional", "required"].includes(tool.execution.taskSupport), at + "/execution/taskSupport");
      if (own(tool, "icons"))
        need(Array.isArray(tool.icons) && tool.icons.every(icon => object(icon) && text(icon.src)
          && (!own(icon, "mimeType") || text(icon.mimeType))
          && (!own(icon, "sizes") || (Array.isArray(icon.sizes) && icon.sizes.every(text)))
          && (!own(icon, "theme") || ["light", "dark"].includes(icon.theme))), at + "/icons");
      const meta = card["x-capability"];
      need([null, true, false].includes(meta.offline) && [null, true, false].includes(meta.read_only) &&
        (!own(a, "readOnlyHint") || a.readOnlyHint === meta.read_only) &&
        [null, "text", "image", "json", "pdf", "csv"].includes(meta.input_kind) &&
        (meta.cost === null || (Number.isFinite(meta.cost) && meta.cost >= 0)) &&
        (meta.version === null || line(meta.version)) &&
        (tool.version == null || line(tool.version)), at + "/x-capability");
      for (const k of ["inputSchema", "outputSchema"]) {
        if (k === "outputSchema" && !own(tool, k)) continue;
        const s = tool[k];
        need(object(s) && s.type === "object", at + "/" + k);
        if (own(s, "properties"))
          need(object(s.properties) && Object.keys(s.properties).every(line), at + "/" + k + "/properties");
        if (own(s, "required"))
          need(Array.isArray(s.required) && s.required.every(line) &&
            new Set(s.required).size === s.required.length, at + "/" + k + "/required");
      }
      return {schema: tool.inputSchema, source: at + "/inputSchema"};
    });
    return {doc, inputs};
  }

  function pointer(root, path) {
    let value = root;
    if (!path) return value;
    for (const raw of path.slice(1).split("/")) {
      const key = raw.replaceAll("~1", "/").replaceAll("~0", "~");
      if (value == null || !own(value, key)) return undefined;
      value = value[key];
    }
    return value;
  }

  // Suggestions are bounded and editable. A suggestion never supplies a verdict.
  function sample(schema, previous) {
    const trial = contract.check(schema, previous);
    if (trial.valid === true) return previous;
    if (trial.valid === null) return {};
    let budget = 256;
    function pick(s, depth = 0) {
      if (--budget < 0 || depth > 12 || !object(s)) return null;
      for (const key of ["const", "default"]) {
        if (own(s, key) && JSON.stringify(s[key]).length <= 512) return s[key];
      }
      if (s.enum?.length && JSON.stringify(s.enum[0]).length <= 512) return s.enum[0];
      if (s.$ref) return pick(pointer(schema, decodeURIComponent(s.$ref.slice(1))), depth + 1);
      const union = s.anyOf ?? s.oneOf;
      if (union) return pick(union[0], depth + 1);
      const type = Array.isArray(s.type) ? s.type[0] : s.type;
      switch (type) {
        case "object":
          return Object.fromEntries((s.required ?? []).slice(0, 32)
            .map(k => [k, pick(s.properties?.[k], depth + 1)]));
        case "array":
          return Array.from({length: Math.min(4, s.minItems ?? 0)}, (_, i) =>
            pick(s.prefixItems?.[i] ?? s.items, depth + 1));
        case "string":
          return "x".repeat(Math.min(60, s.maxLength ?? 60, Math.max(1, s.minLength ?? 1)));
        case "boolean": return true;
        case "integer":
        case "number": {
          const n = Math.max(1, s.minimum ?? 0, (s.exclusiveMinimum ?? -1) + 1);
          return Math.min(s.maximum ?? n, (s.exclusiveMaximum ?? n + 1) - 1, n);
        }
        default: return null;
      }
    }
    const candidate = pick(schema);
    return object(candidate) && JSON.stringify(candidate).length <= 8192 ? candidate : {};
  }

  const api = Object.freeze({parse, sample, pointer});
  if (node) module.exports = api;
  else globalThis.A09Inputs = api;
})();
