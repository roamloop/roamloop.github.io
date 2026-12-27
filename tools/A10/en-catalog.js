"use strict";
globalThis.CapabilityDeskCatalog = (() => {
  const dict = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const requireThat = (ok, why) => { if (!ok) throw new Error(why); };
  function text(value, what = "Name") {
    requireThat(typeof value === "string" && !!value.trim() && value.length <= 512 && !/[\x00-\x1f]/.test(value), what+" must be a single line of 1 to 512 characters.");
    return value.trim();
  }
  function list(value, what) {
    requireThat(Array.isArray(value), what+" must be an array.");
    return value;
  }
  function unique(items, get = x=>x) {
    requireThat(new Set(items.map(get)).size === items.length, "Duplicate name. Check the sources, tool names and parameter names.");
    return items;
  }
  function schema(value) {
    requireThat(dict(value) && (!value.type || value.type === "object") && dict(value.properties ?? {}), "Use an object for inputSchema and list parameters under properties.");
    const required = unique(list(value.required ?? [], "required").map(k=>text(k,"Parameter name")));
    for (const [k,v] of Object.entries(value.properties ?? {})) {
      text(k,"Parameter name");
      requireThat(dict(v), "Describe each parameter with a JSON Schema object.");
    }
    return {...value,type:"object",required,properties:value.properties ?? {}};
  }
  function describe(kind, source, entry, version, input, defaults = {}) {
    requireThat(dict(entry), "Each tool must be an object.");
    const name = text(entry.name);
    const metadata = entry["x-capability"] ?? {};
    requireThat(dict(metadata), "x-capability must be an object.");
    const offline = metadata.offline ?? defaults.offline ?? null;
    const read_only = metadata.read_only ?? defaults.read_only ?? null;
    const cost = metadata.cost ?? null;
    for (const b of [offline,read_only]) requireThat(b===null || typeof b==="boolean", "Use true, false or null for offline and read_only.");
    requireThat(cost===null || Number.isFinite(cost) && cost>=0, "Set cost to a nonnegative amount in USD or null.");
    const input_kind = metadata.input_kind ?? null;
    requireThat([null,"pdf","image","text","json","csv"].includes(input_kind), "Set input_kind to pdf, image, text, json or csv.");
    const inputSchema = schema(input);
    const v = metadata.version ?? entry.version ?? version;
    const description = [entry.title,entry.summary,entry.description,defaults.route].filter(Boolean);
    requireThat(description.every(t=>typeof t==="string"),"Tool descriptions must be text.");
    const record = {
      id: [source,kind,name].join(":"), kind, source, name, version: v==null?null:text(v,"Version"),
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
      requireThat(dict(option), "Each command line option needs a name.");
      const name = text(option.name, "Option name");
      requireThat(option.required==null || typeof option.required==="boolean","Set required to true or false.");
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
      const ref=text(value.$ref,"Reference");
      requireThat(ref.startsWith("#/"),"External $ref links are disabled. Include the definitions in this JSON file.");
      requireThat(!seen.has(ref) && seen.size<20,"A reference loops or goes too deep.");
      seen.add(ref);
      value=doc;
      for (const item of ref.slice(2).split("/")) {
        const key=item.replaceAll("~1","/").replaceAll("~0","~");
        requireThat(dict(value) && Object.hasOwn(value,key),"Missing local reference "+ref);
        value=value[key];
      }
    }
    return value;
  }
  function openapi(doc,source) {
    requireThat(typeof doc.openapi==="string" && /^3\./.test(doc.openapi) && dict(doc.paths),"Use OpenAPI 3 JSON with a paths object.");
    const records=[];
    for (const [path,item] of Object.entries(doc.paths)) {
      if (path.startsWith("x-")) continue;
      const group=resolve(doc,item);
      requireThat(path.startsWith("/") && dict(group),"Check your OpenAPI paths.");
      for (const [verb,op] of Object.entries(group)) {
        if (!["get","put","post","patch","delete","head","options","trace"].includes(verb)) continue;
        requireThat(dict(op),"Each operation must be an object.");
        const route=verb.toUpperCase()+" "+path;
        const params = new Map();
        for (const ref of [...list(group.parameters ?? [],"parameters"),...list(op.parameters ?? [],"parameters")]) {
          const p=resolve(doc,ref);
          requireThat(dict(p) && ["query","path","header","cookie"].includes(p.in),"Check the parameter location (in).");
          const name=text(p.name,"Parameter name");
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
          requireThat(dict(body?.content),"Add content to requestBody.");
          const media=body.content["application/json"] ?? Object.values(body.content)[0];
          requireThat(dict(media),"Specify a media type for the request body.");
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
    source=text(source,"Source");
    requireThat(!source.includes(":"),"Remove the colon from the source name.");
    requireThat(dict(doc),"Provide an MCP, OpenAPI or CLI JSON object.");
    const data=doc.result ?? doc;
    const version=doc.serverInfo?.version ?? doc.version;
    let tools;
    if (data?.tools) tools=list(data.tools,"tools").map(t=>describe("mcp",source,t,version,t?.inputSchema,
      {read_only:t?.annotations?.readOnlyHint,partial:!!data.nextCursor}));
    else if (doc.openapi) tools=openapi(doc,source);
    else if (doc.commands) tools=list(doc.commands,"commands").map(c=>describe("cli",source,c,version,cliSchema(c)));
    else throw new Error("Expected tools, result.tools, OpenAPI paths or commands. Check the file format.");
    requireThat(tools.length>0 && tools.length<=5000,"Import 1 to 5,000 tools at a time.");
    return unique(tools,t=>t.id);
  }
  function normalized(rows) {
    requireThat(rows.length<=5000,"Split this catalog into groups of up to 5,000 tools.");
    return unique(rows.map(t=>{
      requireThat(dict(t) && ["mcp","cli","openapi"].includes(t.kind),"Use a list of tools from import_catalog.");
      const record=describe(t.kind,text(t.source,"Source"),{name:t.name,description:t.description,"x-capability":t},null,t.inputSchema,{partial:t.partial});
      requireThat(t.id===record.id,"The catalog source and tool ID disagree.");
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
        errors.push(path+" must have type "+s.type);return;
      }
      if (Array.isArray(s.enum) && !s.enum.some(v=>JSON.stringify(v)===JSON.stringify(value))) errors.push(path+" is outside the allowed values");
      if (typeof value==="number" && (value<s.minimum || value>s.maximum)) errors.push(path+" is outside the numeric range");
      if (typeof value==="string" && ([...value].length<s.minLength || [...value].length>s.maxLength)) errors.push(path+" has the wrong length");
      if (Array.isArray(value) && s.items) value.forEach((v,i)=>visit(s.items,v,path+"["+i+"]",depth+1));
      if (!dict(value)) return;
      for (const key of s.required ?? []) if (!Object.hasOwn(value,key)) errors.push("Missing "+path+"."+key);
      for (const [key,v] of Object.entries(value)) {
        if (Object.hasOwn(s.properties ?? {},key)) visit(s.properties[key],v,path+"."+key,depth+1);
        else if (s.additionalProperties===false) errors.push("Unknown parameter "+path+"."+key);
        else if (dict(s.additionalProperties)) visit(s.additionalProperties,v,path+"."+key,depth+1);
      }
    }
    visit(schema(candidate.inputSchema),args,"$",0);
    return {valid:!errors.length && !unchecked.size?true:errors.length?false:null,errors,unchecked:[...unchecked],invoked:false};
  }
  return {dict,requireThat,importCatalog,normalized,validateArguments};
})();
