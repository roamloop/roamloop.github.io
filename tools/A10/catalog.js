"use strict";
globalThis.CapabilityDeskCatalog = (() => {
  const dict = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const requireThat = (ok, why) => { if (!ok) throw new Error(why); };
  function text(value, what = "名称") {
    requireThat(typeof value === "string" && !!value.trim() && value.length <= 512 && !/[\x00-\x1f]/.test(value), what+"应为 1 到 512 个字符的单行文字");
    return value.trim();
  }
  function list(value, what) {
    requireThat(Array.isArray(value), what+" 应为数组");
    return value;
  }
  function unique(items, get = x=>x) {
    requireThat(new Set(items.map(get)).size === items.length, "有重名项，请检查来源、工具名和参数名");
    return items;
  }
  function schema(value) {
    requireThat(dict(value) && (!value.type || value.type === "object") && dict(value.properties ?? {}), "inputSchema 应为对象，properties 应列出参数");
    const required = unique(list(value.required ?? [], "required").map(k=>text(k,"参数名")));
    for (const [k,v] of Object.entries(value.properties ?? {})) {
      text(k,"参数名");
      requireThat(dict(v), "参数应有 JSON Schema 描述");
    }
    return {...value,type:"object",required,properties:value.properties ?? {}};
  }
  function describe(kind, source, entry, version, input, defaults = {}) {
    requireThat(dict(entry), "工具条目应为对象");
    const name = text(entry.name);
    const metadata = entry["x-capability"] ?? {};
    requireThat(dict(metadata), "x-capability 应为对象");
    const offline = metadata.offline ?? defaults.offline ?? null;
    const read_only = metadata.read_only ?? defaults.read_only ?? null;
    const cost = metadata.cost ?? null;
    for (const b of [offline,read_only]) requireThat(b===null || typeof b==="boolean", "offline、read_only 只能是布尔值或 null");
    requireThat(cost===null || Number.isFinite(cost) && cost>=0, "cost 应为非负美元金额或 null");
    const input_kind = metadata.input_kind ?? null;
    requireThat([null,"pdf","image","text","json","csv"].includes(input_kind), "input_kind 应为 pdf、image、text、json 或 csv");
    const inputSchema = schema(input);
    const v = metadata.version ?? entry.version ?? version;
    const description = [entry.title,entry.summary,entry.description,defaults.route].filter(Boolean);
    requireThat(description.every(t=>typeof t==="string"),"工具说明应为文字");
    const record = {
      id: [source,kind,name].join(":"), kind, source, name, version: v==null?null:text(v,"版本"),
      description: description.join(" · ").slice(0,8192), required:inputSchema.required, inputSchema,
      offline,read_only,cost,input_kind, route:defaults.route ?? null,
      partial:defaults.partial===true
    };
    return record;
  }
  function cliSchema(entry) {
    if (entry.inputSchema != null) return entry.inputSchema;
    const options = list(entry.options ?? [], "options");
    const required = [], props = [];
    for (const option of options) {
      requireThat(dict(option), "每个命令行参数都需要 name");
      const name = text(option.name, "命令行参数名");
      requireThat(option.required==null || typeof option.required==="boolean","required 需为布尔值");
      if (option.required) required.push(name);
      const {name:ignored,required:flag,...other}=option;
      props.push([name,{type:"string",...other}]);
    }
    return {type:"object",properties:Object.fromEntries(unique(props,p=>p[0])),required,additionalProperties:false};
  }
  // Only follow pointers inside this document. Never read files, URLs or servers.
  function resolve(doc, value) {
    const seen = new Set();
    while (value?.$ref) {
      const ref=text(value.$ref,"引用");
      requireThat(ref.startsWith("#/"),"不读取外部 $ref，请先将引用合并到本地 JSON");
      requireThat(!seen.has(ref) && seen.size<20,"引用出现循环或过深");
      seen.add(ref);
      value=doc;
      for (const item of ref.slice(2).split("/")) {
        const key=item.replaceAll("~1","/").replaceAll("~0","~");
        requireThat(dict(value) && Object.hasOwn(value,key),"找不到本地引用 "+ref);
        value=value[key];
      }
    }
    return value;
  }
  function openapi(doc,source) {
    requireThat(typeof doc.openapi==="string" && /^3\./.test(doc.openapi) && dict(doc.paths),"仅支持带 paths 的 OpenAPI 3 JSON");
    const records=[];
    for (const [path,item] of Object.entries(doc.paths)) {
      if (path.startsWith("x-")) continue;
      const group=resolve(doc,item);
      requireThat(path.startsWith("/") && dict(group),"请检查 OpenAPI 的路径");
      for (const [verb,op] of Object.entries(group)) {
        if (!["get","put","post","patch","delete","head","options","trace"].includes(verb)) continue;
        requireThat(dict(op),"操作定义需要是对象");
        const route=verb.toUpperCase()+" "+path;
        const params = new Map();
        for (const ref of [...list(group.parameters ?? [],"parameters"),...list(op.parameters ?? [],"parameters")]) {
          const p=resolve(doc,ref);
          requireThat(dict(p) && ["query","path","header","cookie"].includes(p.in),"请检查参数位置 in");
          const name=text(p.name,"参数名");
          if(p.in==="header" && /^(authorization|content-type|accept)$/i.test(name)) continue;
          params.set(p.in+"."+name,p);
        }
        for (const [,name] of path.matchAll(/\{([^{}]+)\}/g)) {
          if (!params.has("path."+name)) params.set("path."+name,{name,in:"path",schema:{}});
        }
        const required=[],fields=[];
        for (const [location,p] of params) {
          const field=Array.from(params.values()).filter(o=>o.name===p.name).length>1 || p.name==="body" ? location : p.name;
          if (p.in==="path" || p.required) required.push(field);
          const parameter=p.schema ?? Object.values(p.content ?? {})[0]?.schema;
          fields.push([field,{description:p.description,...resolve(doc,parameter),"x-in":p.in}]);
        }
        if (op.requestBody) {
          const body=resolve(doc,op.requestBody);
          requireThat(dict(body?.content),"requestBody 缺少 content");
          const media=body.content["application/json"] ?? Object.values(body.content)[0];
          requireThat(dict(media),"请求体缺少媒体类型");
          fields.push(["body",resolve(doc,media.schema) ?? {}]);
          if (body.required) required.push("body");
        }
        const servers=op.servers ?? group.servers ?? doc.servers;
        const remote=Array.isArray(servers) && servers.length && servers.every(s=>/^https?:\/\/(?!localhost\b|127\.|\[::1\])/.test(s?.url));
        records.push(describe("openapi",source,{...op,name:op.operationId ?? route},doc.info?.version,
          {type:"object",required,properties:Object.fromEntries(unique(fields,p=>p[0])),additionalProperties:false},
          {route,offline:remote?false:null,read_only:["get","head","options"].includes(verb)}));
      }
    }
    return records;
  }
  function importCatalog(doc,source="local") {
    source=text(source,"来源");
    requireThat(!source.includes(":"),"来源名称不能包含冒号");
    requireThat(dict(doc),"请提供 MCP、OpenAPI 或 CLI 的 JSON 对象");
    const data=doc.result ?? doc;
    const version=doc.serverInfo?.version ?? doc.version;
    let tools;
    if (data?.tools) tools=list(data.tools,"tools").map(t=>describe("mcp",source,t,version,t?.inputSchema,
      {read_only:t?.annotations?.readOnlyHint,partial:!!data.nextCursor}));
    else if (doc.openapi) tools=openapi(doc,source);
    else if (doc.commands) tools=list(doc.commands,"commands").map(c=>describe("cli",source,c,version,cliSchema(c)));
    else throw new Error("缺少 tools、result.tools、OpenAPI paths 或 commands。请检查文件类型");
    requireThat(tools.length>0 && tools.length<=5000,"每次请导入 1 到 5000 个工具");
    return unique(tools,t=>t.id);
  }
  function normalized(rows) {
    requireThat(rows.length<=5000,"目录超过 5000 项，请拆分");
    return unique(rows.map(t=>{
      requireThat(dict(t) && ["mcp","cli","openapi"].includes(t.kind),"需要 import_catalog 返回的列表");
      const record=describe(t.kind,text(t.source,"来源"),{name:t.name,description:t.description,"x-capability":t},null,t.inputSchema,{partial:t.partial});
      requireThat(t.id===record.id,"目录来源与工具 ID 不一致");
      record.route=t.route==null?null:text(t.route);
      return record;
    }),t=>t.id);
  }
  function validateArguments(candidate,args) {
    const errors=[], unchecked=new Set();
    function visit(s,value,path,depth) {
      if (!dict(s) || depth>12) {unchecked.add(path);return;}
      for (const key of Object.keys(s)) {
        if (!["type","properties","required","enum","items","additionalProperties","title","description","default","examples","x-in","minimum","maximum","minLength","maxLength"].includes(key)) unchecked.add(path+"."+key);
      }
      const type=Array.isArray(value)?"array":value===null?"null":typeof value;
      if (s.type && ![s.type].flat().some(k=>k===type || k==="integer" && Number.isInteger(value))) {
        errors.push(path+" 应为 "+s.type);return;
      }
      if (Array.isArray(s.enum) && !s.enum.some(v=>JSON.stringify(v)===JSON.stringify(value))) errors.push(path+" 不在候选值中");
      if (typeof value==="number" && (value<s.minimum || value>s.maximum)) errors.push(path+" 超出数值范围");
      if (typeof value==="string" && ([...value].length<s.minLength || [...value].length>s.maxLength)) errors.push(path+" 长度不符");
      if (Array.isArray(value) && s.items) value.forEach((v,i)=>visit(s.items,v,path+"["+i+"]",depth+1));
      if (!dict(value)) return;
      for (const key of s.required ?? []) if (!Object.hasOwn(value,key)) errors.push("缺少 "+path+"."+key);
      for (const [key,v] of Object.entries(value)) {
        if (Object.hasOwn(s.properties ?? {},key)) visit(s.properties[key],v,path+"."+key,depth+1);
        else if (s.additionalProperties===false) errors.push("未知参数 "+path+"."+key);
        else if (dict(s.additionalProperties)) visit(s.additionalProperties,v,path+"."+key,depth+1);
      }
    }
    visit(schema(candidate.inputSchema),args,"$",0);
    return {valid:!errors.length && !unchecked.size?true:errors.length?false:null,errors,unchecked:[...unchecked],invoked:false};
  }
  return {dict,requireThat,importCatalog,normalized,validateArguments};
})();
