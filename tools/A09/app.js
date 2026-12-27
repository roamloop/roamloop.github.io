"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const kit = Trials,
    book = RecipeBook,
    compute = book.workshop(jsyaml, fflate);
  const app = $("app"),
    modal = $("modal");
  let en = new URL(location.href).searchParams.get("lang") === "en",
    examples = location.hash === "#examples";
  const t = (zh, eng) => (en ? eng : zh);
  const escape = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const pretty = (x) => JSON.stringify(x, null, 2);
  const code = (x, cls = "") =>
    '<pre class="' +
    cls +
    '">' +
    escape(typeof x === "string" ? x : pretty(x)) +
    "</pre>";
  const icons = {
    logo: "M8 3H4v18h4M16 3h4v18h-4M8 12l3 3 5-7",
    upload: "M12 15V3m-5 5 5-5 5 5M4 15v5h16v-5",
    download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
    run: "M6 4v16l13-8z",
    list: "M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11",
    edit: "M18 13v7H4V6h7m3 0 4 4M9 15l4-1 8-8-4-4-8 8z",
    reply: "M8 5 3 10l5 5m-5-5h15v8h-6",
    copy: "M8 8h12v13H8zM4 16V3h11",
    lock: "M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3",
  };
  const icon = (k) =>
    !k
      ? ""
      : '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
        icons[k] +
        '"/></svg>';
  const button = (key, label, cls = "", sym = "") =>
    '<button type="button" data-action="' +
    key +
    '" class="' +
    cls +
    '">' +
    icon(sym) +
    escape(label) +
    "</button>";
  const detail = (title, html, extra = "") =>
    "<details " +
    extra +
    "><summary>" +
    title +
    "</summary><div>" +
    html +
    "</div></details>";
  const p = (s) => "<p>" + s + "</p>";
  const small = (s) => '<div class="hint">' + s + "</div>";
  const notice = (s, err = false) =>
    '<div class="notice' + (err ? " error" : "") + '">' + s + "</div>";
  const actions = (...v) => '<div class="actions">' + v.join("") + "</div>";
  const row = (...v) => '<div class="row">' + v.join("") + "</div>";
  let doc,
    mcpInputs = null,
    preferInput = false,
    inputCheck = null,
    original,
    name,
    idx = 0,
    ridx = 0,
    rawArgs = "",
    rawResponse = "",
    useResponse = false,
    text = "",
    result = null,
    output = null,
    error = "",
    search = "",
    category = "",
    timer,
    changes = null;
  const demoSource = pretty(book.store);
  const isDemo = () => original === demoSource;
  const seatSample = [
    "查车站余票。把 seats 改为 0，看看哪条规则没通过。",
    "Check seat availability. Change seats to 0 to see which rule fails."
  ];
  const current = () => (examples ? book.entries[ridx] : doc?.cards[idx]);
  const inputEntry = () => !examples && mcpInputs?.[idx];
  const inputOnly = () => !!inputEntry() && (preferInput || current().errors.length > 0);
  function resetField() {
    changes = null;
    const item = current();
    error = "";
    result = null;
    inputCheck = null;
    output = null;
    if (examples) text = item.input;
    else {
      rawArgs = pretty(inputOnly()
        ? A09Inputs.sample(inputEntry().schema, item.request)
        : item?.request ?? {});
      rawResponse = pretty(item?.response ?? null);
      useResponse = false;
    }
  }
  function load(raw = pretty(book.store), file = "store.json", kind = "auto") {
    const {doc: parsed, inputs} = A09Inputs.parse(raw, kind);
    const invalidAuth = parsed.cards.flatMap(c => c.errors).find(s => s.includes("Invalid security at "));
    if (invalidAuth) throw Error(invalidAuth);
    doc = parsed;
    mcpInputs = inputs;
    preferInput = false;
    original = raw;
    name = file;
    idx = Math.max(
      0,
      doc.cards.findIndex(
        (c) => c.mode === "mock" && c.outputSchema && !c.errors.length,
      ),
    );
    changes = null;
    search = "";
    category = "";
    resetField();
  }
  load();
  function feedback(s) {
    clearTimeout(timer);
    $("announce").textContent = s;
    timer = setTimeout(() => ($("announce").textContent = ""), 3200);
  }
  function download(name, content, type = "application/json") {
    const url = URL.createObjectURL(new Blob([content], { type })),
      link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  function zip(files) {
    const { LICENSE, NOTICE } = globalThis.RoamLoopTerms;
    const entries = Object.fromEntries(
      Object.entries({ ...files, LICENSE, NOTICE }).map(([k, s]) => [k, fflate.strToU8(s)]),
    );
    return fflate.zipSync(entries, { level: 5, mtime: new Date(2020, 0, 1) });
  }
  async function copy(s) {
    try {
      if (!navigator.clipboard) throw Error();
      await navigator.clipboard.writeText(s);
      feedback(t("已复制", "Copied"));
    } catch {
      show(
        t("选中并复制", "Select and copy"),
        '<textarea aria-label="Command" id="manual" readonly>' +
          escape(s) +
          "</textarea>",
      );
      $("manual").select();
    }
  }
  function show(title, html) {
    modal.innerHTML =
      '<header><h2 id="dialogTitle">' +
      escape(title) +
      "</h2>" +
      button("close", t("关闭", "Close"), "plain") +
      "</header>" +
      html +
      '<div id="dialogError" role="alert"></div>';
    if (!modal.open) modal.showModal();
  }
  function problem(s) {
    if (!modal.open)
      show(
        t("检查文件", "Check the file"),
        p(
          t(
            "保留了原有内容。修正后重新导入。",
            "Your prior work is intact. Correct the file and retry.",
          ),
        ),
      );
    $("dialogError").innerHTML = notice(escape(s), true);
  }
  function editor(compare = false) {
    show(
      compare
        ? t("只看受影响的样例", "Compare affected examples")
        : t("导入产品文档", "Import documentation"),
      p(
        compare
          ? t(
              "粘贴新版定义。当前项用刚试过的请求，其余项用原样例。",
              "Paste the revision. The current item uses your latest run, if available. Others use their original samples.",
            )
          : t(
              "粘贴 OpenAPI 3.0 / 3.1、MCP tools/list 或 CLI commands 清单（JSON、YAML）。README 只提取路径。",
              "Paste OpenAPI 3.0 / 3.1, MCP tools/list or a CLI commands manifest in JSON or YAML. A README gives route hints only.",
            ),
      ) +
        '<label for="paste">' +
        (compare ? t("新版规范", "Revision") : t("文档原文", "Source")) +
        '</label><textarea id="paste" spellcheck="false" placeholder="openapi: 3.1.1&#10;paths: …"></textarea>' +
        actions(
          button(
            compare ? "compare" : "import",
            compare ? t("对比样例", "Compare") : t("读取文档", "Inspect"),
            "primary",
          ),
          button(
            compare ? "revfile" : "dialog-browse",
            t("选择文件", "Choose file"),
            "",
            "upload",
          ),
          !compare ? button("sample-mcp", t("MCP 示例","MCP sample"),"plain") : "",
          !compare ? button("sample-input", t("仅查输入示例", "Input-only sample"), "plain") : "",
          !compare ? button("sample-cli", t("CLI 示例","CLI sample"),"plain") : "",
          compare && isDemo()
            ? button(
                "demo-rev",
                t("填入示例新版", "Use sample revision"),
                "plain",
              )
            : "",
        ),
    );
    $("paste").focus();
  }
  function exampleSpec(kind) {
    const field = {type:"integer",minimum:1,maximum:10,default:5};
    const spec = kind === "input" ? {result: {tools: [{
      name: "seat_availability",
      description: t(...seatSample),
      annotations: {readOnlyHint: true},
      inputSchema: {
        type: "object", required: ["station", "seats"], additionalProperties: false,
        properties: {
          station: {type: "string", enum: ["N1", "N2"]},
          seats: {$ref: "#/$defs/count"},
          day: {anyOf: [{type: "string", format: "date"}, {type: "null"}]}
        },
        $defs: {count: {type: "integer", exclusiveMinimum: 0, maximum: 8, default: 2}}
      }
    }]}} : kind === "mcp" ? {tools:[{
      name:"list_trains", description:t("查车次，最多十条。","List up to ten trains."),
      inputSchema:{type:"object",properties:{limit:field},required:["limit"],additionalProperties:false},
      annotations:{readOnlyHint:true}
    }]} : {commands:[{
      name:"table head", description:t("显示表格的前几行。","Print the first rows in a table."),
      options:[{name:"--rows",required:true,...field}], "x-capability":{offline:true,read_only:true}
    }]};
    if ($("paste").value.trim()) {
      $("dialogError").textContent=t("请先清空输入框，避免覆盖。","Clear the field before inserting an example.");
      return;
    }
    $("dialogError").textContent="";
    $("paste").value=pretty(spec);
    $("paste").focus();
  }
  function compare(raw) {
    changes = kit.diff(doc, A09Inputs.parse(raw).doc, result);
    modal.close();
    render();
    $("changeList").focus();
  }
  function clear() {
    doc = null;
    mcpInputs = null;
    preferInput = false;
    original = "";
    name = "";
    idx = 0;
    search = "";
    changes = null;
    resetField();
    render();
  }
  async function readFile(file, compareOnly = false, task = false) {
    if (!file) return;
    try {
      if (file.size > (task ? 200000 : 1048576))
        throw Error(
          t("文件过大，请拆分后再试。", "Too large. Split the file and retry."),
        );
      const raw = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (task) {
        text = raw;
        output = null;
        error = "";
        render();
        $("args").focus();
        return;
      }
      if (compareOnly) {
        compare(raw);
        return;
      }
      load(raw, file.name, /\.md$/i.test(file.name) ? "readme" : "auto");
      modal.close();
      render();
      feedback(t("已读取文档", "Loaded"));
    } catch (e) {
      problem(e.message);
    }
  }
  function pick(compareOnly = false, task = false) {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = task
      ? ".json,.txt,.csv,.yaml,.yml,.jsonl"
      : ".json,.yaml,.yml,.md,.txt";
    input.onchange = () => readFile(input.files[0], compareOnly, task);
    input.click();
  }
  function englishSummary(c) {
    if (c.kind === "mcp" && c.path === "seat_availability" && seatSample.includes(c.description))
      return t(...seatSample);
    if (
      !en &&
      c.description &&
      c.notes.some((x) => x.includes("Duplicate summary"))
    )
      return c.description.replace(/。$/, "");
    if (!en || !isDemo())
      return c.summary || c.description || c.operationId || c.route;
    return {
      "GET /orders": "Look up order status",
      "GET /users": "Look up user status",
      "DELETE /orders": "Delete an order",
      "POST /tags/{item}": "Add a tag",
    }[c.route];
  }
  const what = (r) => (en ? r.title_en : r.title);
  const groups = [
    ...new Map(book.entries.map((x) => [x.category, x.category_en])).entries(),
  ];
  function selectList() {
    const entries = examples ? book.entries : doc.cards,
      picked = examples ? ridx : idx;
    const visible = entries
      .map((c, i) => [c, i])
      .filter(([c]) =>
        examples
          ? !category || c.category === category
          : [c.route, c.operationId, c.summary, c.description]
              .join(" ")
              .toLowerCase()
              .includes(search.trim().toLowerCase()),
      );
    if (!visible.length)
      return notice(
        t("没有匹配项，请修改筛选。", "No matches. Adjust the filter."),
      );
    const route = (c) =>
      '<span class="method ' +
      (c.mode === "preview" ? "warn" : "") +
      '">' +
      escape(c.method) +
      '</span><span class="code">' +
      escape(c.path) +
      "</span>";
    const list = visible
      .map(
        ([c, i]) =>
          '<button class="item" data-select="' +
          i +
          '" aria-pressed="' +
          (i === picked) +
          '">' +
          (examples
            ? escape(what(c)) +
              '<span class="hint">' +
              escape(c.input_file.split(".").pop().toUpperCase()) +
              " → " +
              escape(c.output_file.split(".").pop().toUpperCase()) +
              " · " +
              t(c.category, c.category_en) +
              "</span>"
            : route(c) +
              '<span class="hint">' +
              escape(englishSummary(c)).slice(0, 160) +
              "</span>") +
          "</button>",
      )
      .join("");
    const choices = visible
      .map(
        ([c, i]) =>
          '<option value="' +
          i +
          '" ' +
          (i === picked ? "selected" : "") +
          ">" +
          escape(examples ? what(c) : c.route) +
          "</option>",
      )
      .join("");
    return (
      '<div class="desktop list">' +
      list +
      '</div><div class="mobile"><select id="compact" aria-label="' +
      t("选择任务", "Choose task") +
      '">' +
      (visible.some(([, i]) => i === picked)
        ? ""
        : '<option value="" selected disabled>' +
          t("选择任务", "Choose task") +
          "</option>") +
      choices +
      "</select></div>"
    );
  }
  function picker() {
    const filter = examples
      ? '<select aria-label="' +
        t("按用途筛选", "Filter by use") +
        '" id="filter"><option value="">' +
        t("全部任务", "All tasks") +
        "</option>" +
        groups
          .map(
            ([v, n]) =>
              "<option " +
              (category === v ? "selected" : "") +
              ' value="' +
              v +
              '">' +
              t(v, n) +
              "</option>",
          )
          .join("") +
        "</select>"
      : '<input type="search" aria-label="' +
        t("查找接口", "Search operations") +
        '" id="filter" placeholder="' +
        t("搜索路径或操作名", "Search path or name") +
        '" value="' +
        escape(search) +
        '">';
    const count = (examples ? book.entries : doc.cards).length;
    return detail(
      icon("list") +
        (examples ? t("示例目录", "Examples") : t("接口清单", "Operations")) +
        " <small>" +
        count +
        "</small>",
      (count > 5 ? filter : "") +
        '<div id="choices">' +
        selectList() +
        "</div>",
      "open",
    );
  }
  function latest(r) {
    return book.history
      .filter((x) => x.digest === r.digest && x.version === r.version)
      .at(-1);
  }
  function state(r) {
    const label = kit.fresh(r, book.history);
    return label === "pass"
      ? t("试样通过", "Fixture passed")
      : label === "expired"
        ? t("记录已过期", "Expired")
        : label === "untested"
          ? t("尚未核验", "Untested")
          : t("需要复查", "Review needed");
  }
  function authorization(c) {
    if (c.security === null) return t("未声明鉴权", "Authentication unknown");
    if (!c.security.length) return t("未要求鉴权", "No auth required by spec");
    return c.security
      .map(
        (group) =>
          Object.entries(group)
            .map(
              ([k, v]) =>
                escape(k) + (v.length ? " · " + escape(v.join(", ")) : ""),
            )
            .join(" + ") || t("匿名", "anonymous"),
      )
      .join(t(" 或 ", " or "));
  }
  function trialModes(c) {
    if (!inputEntry()) return "";
    const selected = inputOnly();
    return '<div class="trial-modes" role="group" aria-label="' +
      t("检查范围", "Check scope") + '">' +
      '<button type="button" data-action="full-trial" aria-pressed="' + !selected + '"' +
      (c.errors.length ? " disabled" : "") + ">" + t("完整试跑", "Full trial") + "</button>" +
      '<button type="button" data-action="input-only" aria-pressed="' + selected + '">' +
      t("仅查输入", "Input only") + "</button></div>";
  }
  function switchTrial(input) {
    if (!inputEntry() || input === inputOnly() || (!input && current().errors.length)) return;
    preferInput = input;
    inputCheck = result = changes = null;
    error = "";
    useResponse = false;
    const y = document.querySelector(".list")?.scrollTop;
    render();
    if (y) document.querySelector(".list").scrollTop = y;
    document.querySelector('[data-action="' + (input ? "input-only" : "full-trial") + '"]').focus();
  }
  function inputDetails(c) {
    const entry = inputEntry();
    return '<div class="cardmeta">' +
      detail(t("原始输入定义", "Original input schema"),
        small(escape(entry.source)) + code(entry.schema)) +
      (c.errors.length ? detail(t("为什么只能查输入？", "Why input only?"),
        p(t("完整试跑无法处理这份定义中的部分规则。", "Some rules are outside the full trial's scope.")) +
        c.errors.map(s => small(escape(s))).join("")) : "") +
      "</div>";
  }
  function operationInfo(c) {
    const summary = (en && isDemo()) || (inputEntry() && !c.summary)
      ? englishSummary(c) : c.description || englishSummary(c);
    const description = inputEntry() && summary.length > 180
      ? p(escape(summary.slice(0, 150)) + "…") + detail(t("展开完整说明", "Full description"), p(escape(summary)))
      : p(escape(summary));
    return description + trialModes(c) +
      (inputOnly()
        ? ""
        : small(t("文档要求", "Documented auth") + " · " + authorization(c)) +
          small(t("实际授权未知。此处不收集密钥。", "Permissions unknown. No credentials needed here.")) +
          (c.errors.length ? notice(c.errors.map(escape).join("<br>"), true) : ""));
  }
  function inputs() {
    const c = current();
    return detail(
      icon("edit") +
        (examples ? t("输入试样", "Sample input") : t("试用请求", "Request")),
      (examples
        ? "<h3>" +
          escape(what(c)) +
          "</h3>" +
          p(escape(t(c.assertion, c.assertion_en))) +
          small(
            c.simulation
              ? t(
                  "仅作仿真，不连接设备。",
                  "Simulation only. No device connected.",
                )
              : t(
                  "在本页计算，可换自己的输入。",
                  "Local computation. Try your own input.",
                ),
          )
        : '<div class="route"><span class="method ' +
          (c.mode === "preview" ? "warn" : "") +
          '">' +
          c.method +
          '</span> <span class="code">' +
          escape(c.path) +
          "</span></div>" +
          operationInfo(c)) +
        '<div class="columnLabel"><label for="args">' +
        (examples ? c.input_file : t("参数 · JSON", "Arguments · JSON")) +
        "</label>" +
        (examples
          ? button("sample-file", t("打开文件", "Open file"), "plain")
          : "") +
        "</div>" +
        '<textarea id="args" ' + (inputOnly() ? 'class="input-args" ' : "") + 'rows="' +
        (examples ? 6 : inputOnly() ? Math.min(10, Math.max(4, rawArgs.split("\n").length)) : 4) +
        '" spellcheck="false" autocomplete="off">' +
        escape(examples ? text : rawArgs) +
        "</textarea>" +
        actions(
          button(
            "run",
            examples
              ? t("运行并检查", "Run and check")
              : inputOnly() ? t("检查输入", "Check input")
              : c.mode === "preview"
                ? t("预演请求", "Preview request")
                : t("本地试跑", "Run locally"),
            "primary",
            "run",
          ),
          button("reset", t("还原试样", "Reset"), "plain"),
        ) +
        '<div id="inline" role="alert"></div>' +
        (examples ? recipeInfo(c) : inputOnly() ? inputDetails(c) : specInfo(c)),
      "open",
    );
  }
  const sampleCommand = (r) => r.command + " --dir result-" + r.id + " --brief";
  function recipeInfo(r) {
    const v = latest(r);
    return (
      '<div class="cardmeta">' +
      detail(
        t("复制终端命令", "Terminal command"),
        small(
          t(
            "在完整项目目录运行。复跑时请更换输出目录。",
            "Run in the full project. Choose a new directory for each rerun.",
          ),
        ) +
          code(sampleCommand(r)) +
          button("command", t("复制命令", "Copy command"), "", "copy"),
      ) +
      detail(
        t("环境和验证记录", "Environment and checks"),
        p(
          escape(
            [
              r.environment,
              r.source,
              r.dependency_version,
              r.license,
            ]
              .filter(Boolean)
              .join(" · "),
          ),
        ) +
          p(
            t(
              "依赖随包提供，运行无需账号、网络和额外费用。",
              "Bundled. No account, network, or service charges.",
            ),
          ) +
          (v ? code(v) : p(t("尚未验证", "No record"))),
      ) +
      "</div>"
    );
  }
  function specInfo(c) {
    const fields = Object.entries(c.inputSchema.properties)
      .map(
        ([k, s]) =>
          '<div class="field"><b>' +
          escape(k) +
          "</b> · " +
          escape(s.type) +
          " · " +
          (c.inputSchema.required.includes(k)
            ? t("必填", "required")
            : t("可选", "optional")) +
          small(escape(c.sources.input["$." + k])) +
          "</div>",
      )
      .join("");
    const meta = c["x-capability"];
    return (
      '<div class="cardmeta">' +
      detail(
        t("必填项与来源", "Fields and sources"),
        fields || p(t("未声明参数", "No declared parameters")),
      ) +
      detail(
        t("适用范围与限制", "Scope and limitations"),
        p(
          t(
            "可用于检查参数、预演样例、对比版本。",
            "Check parameters, rehearse samples and compare versions.",
          ),
        ) +
          p(
            t(
              "不能确认业务结果、授权有效性或线上写入。",
              "Cannot confirm business outcomes, access rights or live writes.",
            ),
          ) +
          small(
            t("价格", "Price") +
              " · " +
              (meta.cost === null ? t("未知", "unknown") : "USD " + meta.cost) +
              " · " +
              t("额度未知", "Quota unknown"),
          ),
      ) +
      detail(t("完整定义与提示", "Definition and notes"), code(c)) +
      "</div>"
    );
  }

  function message(r) {
    const messages = {
      contract_pass: t("请求与响应均符合契约", "Request and response match"),
      input_pass: t("参数通过，未声明输出格式", "Inputs match. No output schema."),
      invalid_request: t("请修正请求参数", "Fix the request"),
      invalid_response: t("响应与定义不符", "Response does not match"),
      preview: t("预演完成，未执行写入", "Preview only. No write."),
      unsupported: t("暂不支持此定义", "Unsupported definition"),
      unverified: t(
        "请求有效，响应缺少定义",
        "Request valid. No response schema.",
      ),
    };
    return notice(
      "<h3>" +
        messages[r.outcome] +
        "</h3>" +
        r.errors
          .map(
            (e) =>
              p("<b>" + escape(e.path) + "</b> · " + escape(e.message)) +
              small(escape(e.source)),
          )
          .join(""),
      !["contract_pass", "input_pass", "preview"].includes(r.outcome),
    );
  }
  function history(r) {
    const v = latest(r);
    const fault = book.history.find(
      (x) =>
        x.id === r.id &&
        x.version === r.version &&
        x.digest === r.digest &&
        x.outcome === "output" &&
        x.input_kind === "fault_injection",
    );
    show(
      t("本机验证记录", "Local check history"),
      p(escape(r.command)) +
        p(
          escape(v.environment) +
            " · " +
            r.version +
            " · " +
            escape(v.at.slice(0, 10)),
        ) +
        notice(escape(state(r)) + " · " + v.bytes + " B") +
        (fault
          ? notice(
              t(
                "故障注入。程序退出 0，但文件为空。校验器拦截了这次输出。",
                "Injected failure. Exit 0, empty file. Rejected by the checker.",
              ),
              true,
            ) + code(fault)
          : small(
              t(
                "此例没有历史失败记录。",
                "No recorded failure for this example.",
              ),
            )) +
        (kit.fresh(r, book.history) === "pass"
          ? button(
              "badge",
              t("下载本次验证标记", "Save dated badge"),
              "",
              "download",
            )
          : "") +
        small(
          t(
            "只涵盖所列版本与环境。30 天后请复验。",
            "Covers this environment and version. Recheck after 30 days.",
          ),
        ),
    );
  }
  function badge(r) {
    const v = latest(r);
    if (kit.fresh(r, book.history) !== "pass") return;
    const text = escape(
      [
        r.id,
        r.version,
        "fixture passed",
        v.environment,
        v.at.slice(0, 10),
      ].join(" · "),
    );
    download(
      r.id + ".svg",
      '<svg xmlns="http://www.w3.org/2000/svg" width="740" height="48" viewBox="0 0 740 48"><rect width="740" height="48" rx="7" fill="#105c50"/><text x="370" y="30" text-anchor="middle" fill="white" font-size="16" font-family="sans-serif">' +
        text +
        "</text></svg>",
      "image/svg+xml",
    );
  }
  function inputReason(issue, schema) {
    if (issue.code !== "invalid") {
      const why = {
        unsupported_keyword: t("尚不支持这条规则。", "This rule is unsupported."),
        invalid_schema: t("请检查这条规则的写法。", "Check how this rule is declared."),
        unsupported_pattern: t("该模式超出可检查范围。", "This pattern exceeds the supported syntax."),
        unsupported_dialect: t("请使用 JSON Schema 2020-12。", "Use JSON Schema 2020-12."),
        external_ref: t("只读取本定义内的引用。", "Only references within this schema are supported."),
        unresolved_ref: t("找不到引用的定义。", "The local reference has no target."),
        invalid_ref: t("请检查引用路径。", "Check the reference path."),
        cyclic_ref: t("请展开循环引用。", "Resolve the circular reference."),
        number_limit: t("数值超出安全范围。", "A number exceeds the supported range.")
      };
      return why[issue.code] || t("超出检查上限，请缩小定义或输入。", "Check limit reached. Reduce the schema or input.");
    }
    const expected = A09Inputs.pointer(schema, issue.schemaPath);
    const rule = issue.keyword;
    if (rule === "type") return t("需要的类型为 ", "Expected type ") + [expected].flat().join(" / ");
    if (["enum", "const"].includes(rule)) {
      const value = JSON.stringify(expected);
      if (value.length <= 100) return (rule === "const"
        ? t("必须等于 ", "Must equal ") : t("允许的值为 ", "Allowed values are ")) + value;
    }
    const bound = {
      minimum: t("最小值为", "Minimum"), maximum: t("最大值为", "Maximum"),
      exclusiveMinimum: t("必须大于", "Must be greater than"),
      exclusiveMaximum: t("必须小于", "Must be less than"),
      minLength: t("字符数 ≥", "Length ≥"), maxLength: t("字符数 ≤", "Length ≤"),
      minItems: t("项数 ≥", "Items ≥"), maxItems: t("项数 ≤", "Items ≤"),
      minProperties: t("字段数 ≥", "Fields ≥"), maxProperties: t("字段数 ≤", "Fields ≤")
    };
    if (bound[rule]) return bound[rule] + " " + expected;
    return {
      required: t("缺少必填字段。", "Required field missing."),
      additionalProperties: t("请移除多余字段。", "Remove this extra field."),
      uniqueItems: t("数组项重复。", "Duplicate array item."),
      anyOf: t("至少要满足一种条件。", "Match at least one alternative."),
      oneOf: t("只能且必须满足一种条件。", "Match exactly one alternative."),
      pattern: t("文本格式与规则不符。", "String does not match the pattern.")
    }[rule] || t("请对照原始定义修正此值。", "Check this value against the original schema.");
  }
  function inputReport() {
    const {schema, source} = inputEntry();
    let status = '<span class="signal">' + t("等待检查", "Ready to check") + '</span>' +
      p(t("编辑 JSON 参数后，点“检查输入”。", "Edit the JSON arguments and choose Check input."));
    if (error) status = notice(escape(error), true);
    else if (inputCheck) {
      const issue = inputCheck.errors[0];
      if (inputCheck.valid === true)
        status = notice("<h3>" + t("输入符合定义", "Input matches the schema") + "</h3>");
      else {
        const invalid = inputCheck.valid === false;
        status = notice("<h3>" + (invalid
          ? t("请修正输入", "Fix the input")
          : t("无法核验输入", "Input could not be verified")) + "</h3>" +
          (invalid ? '<b class="code">' + escape(issue.path || t("根对象", "Root value")) + "</b> · " : "") +
          escape(inputReason(issue, schema)) +
          (issue.schemaPath ? '<div class="rule-path">' + escape(source + issue.schemaPath) + "</div>" : ""), true);
      }
    }
    const required = schema.required ?? [];
    return '<div id="inputVerdict">' + status + "</div>" +
      p(t("仅检查输入。未调用工具，也未检查响应。", "Inputs only. No tool call or response check.")) +
      small(t("按原始 inputSchema 检查，format 仅作注解。", "Uses the original inputSchema. format is an annotation.")) +
      '<div class="input-fields"><b>' + t("必填字段", "Required fields") + "</b>" +
      (required.length
        ? '<div class="code">' + required.map(escape).join(", ") + "</div>"
        : small(t("顶层未列出必填字段。", "No top-level fields listed as required."))) + "</div>";
  }
  function report() {
    const c = current();
    if (inputOnly()) return inputReport();
    if (error && examples) return notice(escape(error), true);
    if (examples) {
      const v = latest(c),
        status = state(c);
      return (
        (output === null
          ? '<span class="signal">' +
            t("预期结果", "Expected output") +
            "</span>" +
            code(c.expected, "output") +
            small(
              escape(c.output_file) +
                " · " +
                t("运行后可下载文件。", "Run to download."),
            )
          : notice(
              text === c.input
                ? output === c.expected
                  ? t("与原始试样逐字节一致", "Exact match to expected bytes")
                  : t("输出不符，请检查试样", "Output differs from fixture")
                : t(
                    "已计算。自定义输入没有标准答案。",
                    "Computed. No reference for custom input.",
                  ),
              text === c.input && output !== c.expected,
            ) +
            code(output, "output") +
            actions(
              button(
                "output",
                t("下载结果", "Save output"),
                "primary",
                "download",
              ),
              button("copy-result", t("复制", "Copy")),
            )) +
        '<div class="cardmeta">' +
        detail(
          t("下载独立示例", "Standalone example"),
          small(
            t(
              "含当前输入、程序和原始断言。解压后在目录运行。",
              "Includes the current input, program and original assertion. Unzip and run.",
            ),
          ) +
            code("node run.cjs") +
            actions(
              button(
                "example-zip",
                t("下载 ZIP", "Download ZIP"),
                "",
                "download",
              ),
              button("run-copy", t("复制命令", "Copy command")),
            ),
        ) +
        "</div>" +
        (v
          ? button(
              "history",
              v.at.slice(0, 10) + " · " + status,
              "plain kicker",
            ) + small(escape(v.environment) + " · " + v.bytes + " B")
          : p(status))
      );
    }
    const preview = !result,
      write = c.mode === "preview";
    const body = preview ? c.response : result.response;
    return (
      (error ? notice(escape(error), true) : result ? message(result) : "") +
      (write
        ? notice(
            t(
              "写入类接口只检查参数，不会发送请求。",
              "Write operations only check arguments. Nothing is sent.",
            ),
          )
        : preview || result.response_valid !== null
          ? body === undefined
            ? c.kind
              ? small(t("这份定义只列了输入，试跑时检查参数。", "This definition declares inputs only. Run to check them."))
              : notice(t("未提供成功响应模式，无法核验响应。", "A successful response schema is required."), true)
            : '<p><span class="signal">' +
              (preview
                ? t("未运行 · 预览", "Preview only")
                : result.evidence_kind === "provided_sample"
                  ? t("自备样例", "Provided sample")
                  : t("模拟响应", "Mock response")) +
              "</span> · " +
              (c.kind ? c.method : c.status) +
              " JSON</p>" +
              code(body, "output") +
              small(
                c.sources.response === "synthetic" &&
                  result?.evidence_kind !== "provided_sample"
                  ? t(
                      "依据模式合成，不对应真实业务。",
                      "Generated from the schema. No live data.",
                    )
                  : result?.evidence_kind === "provided_sample"
                    ? t("检查您粘贴的样例。", "Checks the sample you provided.")
                    : t(
                        "固定示例，不随参数变化。",
                        "From the specification. Editing arguments does not change the mock.",
                      ),
              )
          : "") +
      (result
        ? actions(
            button(
              "bundle",
              t("导出试跑 ZIP", "Export trial ZIP"),
              "",
              "download",
            ),
            button("receipt", t("保存记录", "Receipt")),
          ) +
          small(
            t(
              "包含当前样例。分享前检查内容。解压后运行 node client.cjs。",
              "Includes samples. Review before sharing. Unzip, then run node client.cjs.",
            ),
          )
        : "") +
      '<div class="cardmeta">' +
      (!write && c.outputSchema
        ? detail(
            t("检查自己的响应", "Check another response"),
            '<label for="response">' +
              t("响应内容 · JSON", "Response · JSON") +
              '</label><textarea spellcheck="false" id="response" rows="4">' +
              escape(rawResponse) +
              "</textarea>" +
              actions(
                button("response-check", t("检查该响应", "Check response")),
                button("bad", t("填入错误反例", "Try bad data"), "plain"),
              ),
            'id="provide" ' + (useResponse ? "open" : ""),
          ) +
          detail(
            t("响应定义和出处", "Schema and origin"),
            small(escape(c.sources.output.$)) + code(c.outputSchema),
          )
        : "") +
      detail(
        t("导出为工具清单", "Export tool catalog"),
        small(
          t(
            "仅包含可解析的文档声明。不会转移授权。",
            "Supported declarations only. No authorization transferred.",
          ),
        ) +
          actions(
            button("catalog", t("下载目录 JSON", "Catalog JSON")),
            button("card", t("当前定义", "Definition")),
          ),
      ) +
      "</div>"
    );
  }
  function updateResult() {
    const el = $("report");
    if (!el) return;
    el.innerHTML = report();
    $("inline").innerHTML = inputOnly() ? "" : error
      ? notice(escape(error), true)
      : result?.outcome === "invalid_request"
        ? message(result)
        : "";
    $("args").setAttribute(
      "aria-invalid",
      String(!!error || result?.outcome === "invalid_request" || inputCheck?.valid === false),
    );
  }
  function run(check = false) {
    error = "";
    output = null;
    result = null;
    inputCheck = null;
    useResponse = check;
    const c = current();
    if (changes) { changes = null; $("changeList")?.remove(); }
    try {
      if (examples) output = compute(c.id, text);
      else {
        let args, response;
        try {
          args = JSON.parse(rawArgs);
        } catch {
          throw Error(
            t(
              "参数不是有效 JSON。检查逗号、引号和括号。",
              "Invalid argument JSON. Check commas, quotes and brackets.",
            ),
          );
        }
        kit.checkTree(args);
        if (inputOnly()) {
          inputCheck = A09Contract.check(inputEntry().schema, args);
        } else {
          if (check) {
            try {
              response = kit.checkTree(JSON.parse(rawResponse));
            } catch {
              throw Error(
                t(
                  "响应不是有效 JSON。请检查语法。",
                  "Invalid response JSON. Check syntax.",
                ),
              );
            }
          }
          result = kit.run(c, args, response);
        }
      }
    } catch (e) {
      error = e.message;
    }
    updateResult();
    const focus =
      !inputOnly() && (error || result?.outcome === "invalid_request")
        ? $(check && error ? "response" : "args")
        : $("report");
    focus?.focus({ preventScroll: true });
    focus?.scrollIntoView({ block: "nearest" });
  }
  function revision() {
    if (!changes) return "";
    return (
      '<div class="empty" id="changeList" tabindex="-1">' +
      row(
        "<h2>" +
          t("受影响的接口", "Affected operations") +
          " · " +
          changes.length +
          "</h2>",
        button("hide-diff", t("收起", "Dismiss"), "plain"),
      ) +
      changes
        .map((c) =>
          detail(
            escape(c.route) +
              (c.sample === "last_run" ? t(" · 本次请求", " · Your request") : t(" · 原样例", " · Default sample")) +
              " · " +
              (c.invalidated
                ? t("旧试样失效", "Old sample failed")
                : escape(c.change)),
            code(c),
            "open",
          ),
        )
        .join("") +
      "</div>"
    );
  }
  function render() {
    $("announce").textContent = "";
    const title = examples
      ? t("可运行示例", "Runnable examples")
      : t("在本机试跑接口", "Try an API locally");
    document.documentElement.lang = en ? "en" : "zh-CN";
    document.title = title + " · " + t("接口试跑", "API trials");
    const top =
      '<header><div class="wrap top"><div class="brand">' +
      icon("logo") +
      t("接口试跑", "API trials") +
      '</div><nav aria-label="' +
      t("主导航", "Navigation") +
      '"><a href="#trials" ' +
      (!examples ? 'aria-current="page"' : "") +
      ">" +
      t("文档试跑", "Try a spec") +
      '</a><a href="#examples" ' +
      (examples ? 'aria-current="page"' : "") +
      ">" +
      t("可运行示例", "Examples") +
      "</a></nav>" +
      button("lang", t("English", "中文"), "plain") +
      "</div></header>";
    const lead = examples
      ? t(
          "选一项任务，在本页计算，再下载结果或独立示例。",
          "Choose a task, run it here and download the output or a standalone example.",
        )
      : t(
          "用自己的参数试跑 OpenAPI、MCP 或 CLI 清单。",
          "Try your arguments against an OpenAPI, MCP or CLI definition.",
        );
    const tools = examples
      ? actions(
          button(
            "manifest",
            t("下载示例清单", "Example index"),
            "",
            "download",
          ),
          button("sample-catalog", t("导出工具目录", "Export tools")),
        )
      : actions(
          button("browse", t("导入文档", "Open file"), "", "upload"),
          button("paste-open", t("粘贴文本", "Paste")),
          doc?.cards.length && !inputOnly() ? button("revision", t("对比新版", "Compare")) : "",
        );
    const intro =
      '<div class="intro"><div><h1>' +
      title +
      "</h1><p>" +
      lead +
      "</p></div>" +
      tools +
      "</div>";
    const status =
      '<div class="sub">' +
      (examples
        ? row(
            icon("lock"),
            t(
              "全部离线 · 无需账号 · 无调用费",
              "All offline · No account or service fee",
            ),
          )
        : doc
          ? row(
              "<b>" + escape(name ?? t("粘贴内容", "Pasted document")) + "</b>",
              escape(doc.format) + " · ",
              isDemo() ? t("内置示例", "Sample") : t("本地文件", "Local input"),
            )
          : t("可拖放到此处", "Drop a file here")) +
      (examples
        ? small(t("验证记录 30 天后过期。", "Checks expire after 30 days."))
        : row(
            icon("lock"),
            t(
              "只在本页处理 · 不发送请求",
              "Local processing · No requests sent",
            ),
          )) +
      "</div>";
    const empty =
      '<section class="empty"><h2>' +
      t("拖入一份接口文档", "Drop a specification here") +
      "</h2>" +
      p(
        t(
          "支持 1 MiB 以内的 JSON、YAML 或 Markdown。",
          "JSON, YAML or Markdown, up to 1 MiB.",
        ),
      ) +
      button("demo", t("打开订单示例", "Load order sample")) +
      "</section>";
    const candidate = () =>
      '<section class="empty"><h2>' +
      t("待核对的文档线索", "Unverified leads") +
      "</h2>" +
      p(
        t(
          "仅提取带行号的方法和路径。需要请求与响应定义才能试跑。",
          "Methods and paths only. Supply request and response definitions to run.",
        ),
      ) +
      (doc.candidates?.length
        ? doc.candidates.map((c) => code("L" + c.line + "  " + c.text)).join("")
        : notice(
            t(
              "没有找到 GET /orders 这类接口行。",
              "No lines such as GET /orders found.",
            ),
          )) +
      button("candidates", t("保存线索", "Save leads")) +
      "</section>";
    const main =
      examples || doc?.cards.length
        ? '<div class="grid">' +
          picker() +
          inputs() +
          detail(
            icon("reply") +
              (examples ? t("输出文件", "Output") : t("检查结果", "Result")),
            '<div id="report" tabindex="-1" class="result" aria-live="polite">' +
              report() +
              "</div>",
            'open id="resultPanel"',
          ) +
          "</div>"
        : doc
          ? candidate()
          : empty;
    const foot =
      "<footer>" +
      small(
        examples
          ? t(
              "只有原始试样有预期值。仿真结果与设备实测分开。",
              "Only fixtures have reference outputs. Simulations do not measure devices.",
            )
          : t(
              "支持拖放 · JSON、YAML、Markdown，最多 1 MiB。刷新后清空。",
              "Drop JSON, YAML or Markdown up to 1 MiB. Reload to clear.",
            ),
      ) +
      (examples
        ? ""
        : actions(
            !isDemo()
              ? button("demo", t("载入示例", "Load sample"), "plain")
              : "",
            doc ? button("clear", t("清空文档", "Clear"), "plain") : "",
          )) +
      "</footer>";
    app.innerHTML =
      top +
      '<main class="wrap">' +
      intro +
      status +
      (!examples
        ? revision() +
          (doc?.warnings?.length
            ? notice(doc.warnings.map(escape).join("<br>"), true)
            : "")
        : "") +
      main +
      foot +
      "</main>";
    if ($("inline") && (error || inputCheck)) updateResult();
  }
  function choose(i) {
    if (i === (examples ? ridx : idx)) {
      render();
      return;
    }
    if (examples) ridx = i;
    else idx = i;
    resetField();
    const scroll = document.querySelector(".list")?.scrollTop ?? 0;
    render();
    const list = document.querySelector(".list");
    if (list) list.scrollTop = scroll;
    const q = matchMedia("(max-width:916px)").matches
      ? $("compact")
      : document.querySelector('[data-select="' + i + '"]');
    q?.focus({ preventScroll: true });
  }
  document.addEventListener("input", (ev) => {
    const el = ev.target;
    if (el.id === "args" || el.id === "response") {
      if (changes) {
        changes = null;
        $("changeList")?.remove();
      }
      if (el.id === "response") rawResponse = el.value;
      else if (examples) text = el.value;
      else rawArgs = el.value;
      if (result || inputCheck || output !== null || error) {
        result = null;
        inputCheck = null;
        output = null;
        error = "";
        if (el.id === "response") {
          const slot = $("report");
          while (
            slot.firstElementChild &&
            !slot.firstElementChild.classList.contains("cardmeta")
          )
            slot.firstElementChild.remove();
          slot.insertAdjacentHTML(
            "afterbegin",
            notice(t("响应已修改，请重新检查。", "Edited. Check again.")),
          );
          $("inline").innerHTML = "";
        } else updateResult();
      }
    }
    if (el.id === "filter" && !examples) {
      search = el.value;
      $("choices").innerHTML = selectList();
    }
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "compact") choose(+e.target.value);
    if (e.target.id === "filter" && examples) {
      category = e.target.value;
      choose(
        book.entries.findIndex((c) => !category || c.category === category),
      );
      $("filter").focus();
    }
  });
  const acts = {
    close: () => modal.close(),
    lang: () => {
      en = !en;
      render();
      document.querySelector('[data-action="lang"]').focus();
    },
    "paste-open": () => editor(),
    revision: () => editor(true),
    browse: () => pick(),
    "dialog-browse": () => pick(),
    revfile: () => pick(true),
    "sample-file": () => pick(false, true),
    "sample-mcp": () => exampleSpec("mcp"),
    "sample-input": () => exampleSpec("input"),
    "input-only": () => switchTrial(true),
    "full-trial": () => switchTrial(false),
    "sample-cli": () => exampleSpec("cli"),
    "demo-rev": () => {
      $("paste").value = pretty(book.next);
      $("paste").focus();
    },
    import: () => {
      load($("paste").value, null);
      modal.close();
      render();
    },
    compare: () => compare($("paste").value),
    "hide-diff": () => {
      changes = null;
      render();
    },
    demo: () => {
      load();
      render();
    },
    clear,
    reset: () => {
      resetField();
      render();
      $("args").focus();
    },
    run: () => {
      $("resultPanel").open = true;
      run();
    },
    "response-check": () => run(true),
    bad: () => {
      rawResponse = pretty(
        current().outputSchema.type === "object" &&
          current().outputSchema.properties?.status?.type === "string"
          ? { status: 12 }
          : current().outputSchema.type === "string"
            ? false
            : "!",
      );
      $("response").value = rawResponse;
      $("response").dispatchEvent(new Event("input", { bubbles: true }));
      $("response").focus();
    },
    history: () => history(current()),
    badge: () => badge(current()),
    "sample-catalog": () =>
      download("examples-catalog.json", pretty(kit.exampleCatalog(book))),
    receipt: () => download("receipt.json", pretty(result)),
    card: () => download("definition.json", pretty(current())),
    bundle: () =>
      download(
        "trial.zip",
        zip(kit.packageFiles(current(), result)),
        "application/zip",
      ),
    candidates: () => download("candidates.json", pretty(doc.candidates ?? [])),
    catalog: () => download("catalog.json", pretty(kit.catalog(doc))),
    manifest: () =>
      download(
        "examples.json",
        pretty({ schema: "runnable-examples/1", entries: book.entries }),
      ),
    output: () =>
      download(current().output_file, output, "text/plain;charset=utf-8"),
    "copy-result": () => copy(output),
    "example-zip": () =>
      download(
        current().id + ".zip",
        zip(kit.sampleFiles(book, current(), text)),
        "application/zip",
      ),
    command: () => copy(sampleCommand(current())),
    "run-copy": () => copy("node run.cjs"),
  };
  document.addEventListener("click", (e) => {
    const target = e.target.closest("button");
    if (!target) return;
    try {
      if (target.dataset.select !== undefined) choose(+target.dataset.select);
      else acts[target.dataset.action]?.();
    } catch (e) {
      problem(e.message);
    }
  });
  for (const action of ["dragover", "drop", "dragleave"])
    document.addEventListener(action, (e) => {
      e.preventDefault();
      document.body.classList.toggle("drag", action === "dragover");
      if (action === "drop") readFile(e.dataTransfer.files[0], false, examples);
    });
  window.addEventListener("hashchange", () => {
    examples = location.hash === "#examples";
    resetField();
    render();
  });
  modal.addEventListener("close", () => {
    if (!modal.open) modal.replaceChildren();
  });
  render();
})();
