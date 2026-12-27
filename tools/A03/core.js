/* Pure transcript -> annotated ledger -> bounded handoff. No network or file access. */
'use strict'
const Relay=(()=>{
  const roles={user:'用户',assistant:'助手',other:'未指定',context:'资料'}
  const states={active:'执行',guard:'限制',pending:'待确认',verify:'待核对',paused:'暂缓',done:'已完成',revoked:'已撤回',superseded:'已替代',proposal:'提案',quote:'引用',note:'背景'}
  const inactive=['superseded','revoked','proposal','quote','note','done']
  const chars=t=>/[\uD800-\uDBFF]/.test(t)?[...t].length:t.length
  const num=id=>String(id).replace(/^n/,'').padStart(2,'0')
  const idRef=row=>'#'+num(row.turn)
  const rawRole=r=> /^(用户|我|人类|user|you|human|提问者|客户)$/i.test(r)?'user':/^(助手|assistant|ai|chatgpt|claude|答复|模型)$/i.test(r)?'assistant':/^(system|developer|tool|系统|工具|context|资料)$/i.test(r)?'context':'other'
  const asText=x=>typeof x==='string'?x:Array.isArray(x)?x.map(asText).filter(Boolean).join('\n'):typeof x?.text==='string'?x.text:Array.isArray(x?.parts)?asText(x.parts):''
  function parse(text){
    if(typeof text!=='string'||!text.trim()) throw Error('请粘贴对话，或选择一份 Markdown、文本或 JSON 文件。')
    if(text.includes('\0'))throw Error('检测到二进制内容，请改用 UTF-8 文本文件。')
    if(text.length>2000000) throw Error('对话超过 200 万字符，请只导入正在处理的部分。')
    const s=text.replace(/^\uFEFF/,'').trimEnd()
    const nodes=[], lookup=new Map()
    function push(source,role,raw,parent,line){
      const id='n'+(nodes.length+1),key=String(source??id)
      if(key.length>240)throw Error('对话编号过长，请精简到 240 字以内。')
      if(!key||lookup.has(key))throw Error('对话编号缺失或重复，请为每条消息设置唯一 id。')
      if(nodes.length>=4000) throw Error('对话超过 4,000 条，请按任务拆分后再试。')
      lookup.set(key,id)
      nodes.push({id,source:key,role:rawRole(role),raw:asText(raw).trim(),parent:parent==null?null:String(parent),line:line??null})
    }
    let head
    if(/^\s*(?:\{|\[\s*(?:\{|["\[]|\]))/.test(s)){
      let doc
      try{doc=JSON.parse(s)}catch{throw Error('JSON 格式不完整，请检查引号、括号和多余的逗号。')}
      if(Array.isArray(doc)&&doc.some(x=>x?.mapping||x?.messages)) {
        if(doc.length!==1)throw Error('文件含多段对话。为防止串入其他任务，请先单独导出所需一段。')
        doc=doc[0]
      }
      const tree=doc.mapping??doc.nodes
      const items=tree??doc.messages??doc
      if(!Array.isArray(items)&&(!tree||typeof tree!=='object'))throw Error('JSON 需要 messages 列表或 mapping 分支树。')
      for(const [key,val] of Object.entries(items)){
        if(!val||typeof val!=='object')throw Error('每条消息都应包含 role 和 content。')
        const msg=val.message??val
        const source=Array.isArray(items)?val.id??null:key
        const parent=Object.hasOwn(val,'parent')?val.parent:tree?null:nodes.at(-1)?.source
        push(source,msg.author?.role??msg.role,msg.content??msg.text,parent)
      }
      head=doc.current_node??doc.head
    }else{
      const lines=s.split(/\r?\n/), parts=[]
      let fenced=false, current
      const tag=/^\s*(?:#{1,6}\s*)?(?:\*\*)?(用户|我|人类|User|You|Human|提问者|客户|助手|Assistant|AI|ChatGPT|Claude|答复|模型|System|Developer|Tool|系统|资料|工具)(?:\*\*)?\s*(?:[：:]\s*(?:\*\*)?\s*(.*)|\s*)$/i
      for(let i=0;i<lines.length;i++){
        const l=lines[i],m=!fenced&&l.match(tag)
        if(/^\s*(?:```|~~~)/.test(m?m[2]||'':l)) fenced=!fenced
        if(m) {current={role:m[1],line:i+1,raw:[m[2]||'']};parts.push(current)}
        else if(current) current.raw.push(l)
        else if(l.trim()) parts.push({line:i+1,role:/^# |^\*Exported conversation/.test(l)?'context':null,raw:[l]})
      }
      for(const p of parts) push(null,p.role,p.raw.join('\n'),nodes.at(-1)?.source,p.line)
    }
    const parentIds=new Set()
    for(const n of nodes){
      if(!n.parent&&n.parent!==null) throw Error('分支缺少父节点。')
      if(n.parent!==null){
        const key=lookup.get(n.parent)
        if(!key)throw Error('父节点找不到，请补全对话树再导入。')
        n.parent=key;parentIds.add(key)
      }
    }
    const checked=new Set()
    for(const n of nodes){
      let cur=n
      const walk=new Set()
      while(cur&&!checked.has(cur.id)){
        if(walk.has(cur.id)) throw Error('分支形成循环，请检查 parent。')
        walk.add(cur.id);cur=cur.parent?nodes[+cur.parent.slice(1)-1]:null
      }
      walk.forEach(id=>checked.add(id))
    }
    if(!nodes.some(r=>r.raw)) throw Error('没有找到文本消息。图片和附件不会被读取。')
    const leaves=nodes.filter(n=>!parentIds.has(n.id)).map(n=>n.id)
    if(head!=null&&!lookup.has(String(head))) throw Error('指定的结束节点不存在。')
    return {nodes,leaves,head:head==null?(leaves.length===1?leaves[0]:null):lookup.get(String(head))}
  }
  function path(doc,leaf=doc.head){
    const index=new Map(doc.nodes.map(n=>[n.id,n]))
    if(!index.has(leaf)) throw Error('请选择有效的结束节点。')
    let p=index.get(leaf),out=[]
    while(p){
      if(out.length>=index.size)throw Error('对话树循环。')
      if(p.raw)out.push(p)
      p=index.get(p.parent)
    }
    if(!out.length)throw Error('这条分支没有文本消息，请选择其他结束位置。')
    return out.reverse()
  }
  const language=/(?:英|中|日|法|德|韩|俄|西班牙|意大利|葡萄牙|阿拉伯)(?:文|语)|汉语|语言|english|chinese/i
  const privateLabel=/私密|私人|隐私|保密|机密|\bprivate\b|\bconfidential\b|内部(?:代号|备注|编号|资料)|不公开|仅限本地/i
  const denial=/(?:不要|不可|不许|不准|禁止|不得|别|勿|不能|不允许|不再|不)/
  const sharing=/(?:交接(?:稿|中)?|外发|上传|发给|转发|分享|公开|传给|外传|发送|泄露|(?:带(?:到|入|去)|出现在)下(?:一)?(?:个|次|轮)?(?:会话|对话|窗口|聊天|任务)?)/
  const noShare=new RegExp(denial.source+'.{0,40}'+sharing.source)
  const standaloneBan=new RegExp('^(?:请)?'+denial.source+'(?:再)?(?:把|将)?(?:它)?(?:写到|写入|放进|带到|加入|添加到)?'+sharing.source+'(?:里|中|了|给?(?:别人|他人|外人|任何人))?$')
  const recentRef=/(?:上|前|这|那|最后)(?:一)?(?:句(?:话)?|个|条|项|段)(?:消息|内容|要求|指令|话)?|该要求|刚才的?/
  const localLabel=/^(?:私密|私人|隐私|保密|机密|private|confidential|仅限本地)(?:[：:，,。；;！\s]|$)/i
  // A named object ("不要外发其他文件") is not a reference to a previous request.
  function hideReference(t,current,previous,hidden){
    const plain=t.replace(/\s/g,''),ref=plain.match(recentRef)?.[0]??''
    const ban=plain.replace(ref,'')
    if(!standaloneBan.test(ban)&&ban!=='仅限本地')return
    const usePrevious=/^(?:上|前|最后)/.test(ref)&&previous.length
    const held=usePrevious||!current.length?previous:current
    for(const row of held)hidden.add(row.id)
  }
  function message(raw){
    let content=raw,project,local=false
    // Project and privacy labels may occur in either order.
    for(let i=0;i<2;i++){
      const tag=content.match(/^(?:【([^\n】]{1,60})】|\[([^\]\n]{1,60})\])\s*/)
      if(!tag)break
      const value=(tag[1]??tag[2]).trim()
      if(privateLabel.test(value))local=true
      else if(!project&&value)project=value
      else break
      content=content.slice(tag[0].length)
    }
    local=local||localLabel.test(content)
    return {content:content||raw,scope:project??'本任务',scoped:!!project,local}
  }
  const omitQuoted=/(?:不要|禁止|不许|不准|不得|别|勿)(?:再)?(?:写入|写上|提及|提到|包含|带上|记录|保留|出现|展示|显示)\s*[“「『"]/
  const patterns=[
    ['私密内容',privateLabel],['插图',/插图|配图/],
    ['字号',/字号|字体大小|font.size/i],['颜色',/颜色|改色|配色|色调|[红蓝绿紫黑灰黄橙白青粉]色|colou?r/i],
    ['字体',/字体|黑体|宋体|font/i],['页边距',/边距|margin/i],['行距',/行距|行高|line.height/i],
    ['语言',language],['字数',/字数|篇幅|\d{1,8}\s*字(?!号)/],
    ['格式',/pdf|docx|html|markdown|txt|pptx|xlsx|格式|后缀/i],['期限',/截至|截止|期限|交期|deadline/i],
    ['预算',/预算|上限|限额/i],
  ]
  // Use one area vocabulary for guards, edits and named withdrawals across
  // languages. A region and a property (e.g. footer + color) are independent.
  const englishAreas={subtitle:'副标题',title:'标题',body:'正文',footer:'页脚',header:'页眉',
    abstract:'摘要',summary:'摘要',cover:'封面',introduction:'引言',caption:'图注',footnote:'脚注',appendix:'附录',button:'按钮'}
  const areaPattern=new RegExp('副标题|标题|正文|页脚|页眉|摘要|封面|引言|封底|图注|脚注|附录|目录|表头|按钮|\\b('+Object.keys(englishAreas).join('|')+')\\b','i')
  function where(s){
    const match=s.match(areaPattern)
    return match?.[1]?englishAreas[match[1].toLowerCase()]:match?.[0]??s.match(/背景色|字体/)?.[0]
  }
  const classify=t=>patterns.find(([,re])=>re.test(t))?.[0]??where(t)??''
  const question=/^(假设|假如|如果|或许|也许|万一|考虑|示例|比如|建议|能否|可以吗|要不要|要是|能不能|是否|what if|suppose|maybe)|[?？]$|我(?:在)?(?:想知道|假设|考虑)|假设一下/i
  const quote=/^(?:>|“|「|「|『|"|原话|之前(?:说|提到|要求)|以前说|你说|我说过|曾经|当时|昨天说|引用|摘录|复述|回顾|代码|例子|[`~]{3})/
  const cancel=/(?:这|上|前|那|最后)(?:一)?(?:句(?:话)?|个|条|项)(?:消息|要求|指令)?(?:不算|不要了|不用了|不需要了|算了)|撤回|取消|作废|撤销|不用再|不再改|恢复(?:原样|默认|原色)?|还原|收回|撤掉|撤了|(?:改色|颜色|字号|标题)不改(?:了)?$|^(?:please\s+)?(?:revert|cancel|undo|withdraw|retract)\b/i
  const replaceOnly=/^(?:现在|最后|这次|改成|最终|那就|还是)?(?:仅|只)(?:要|需|保留)?(?:改|动|调|做|留|把|用|输出|更新|修改|提交|交付|处理|导出|检查|增加|补|修|看|变更|写)|^only\b/i
  const oldValue=/(?:还是|按|照|用|保持|恢复|改回|换回|调回|变回|沿用)(?:用|按|照|到|成|为)?(?:原样|原来|原稿|原版|底稿|初始|默认|原有)|照旧/
  const echo=/(?:按|照|沿用|保持|跟)(?:照|用)?(?:刚才|刚刚|前面|上次|上一条|之前)(?:的|说的|定的|那样|一样|不变|即可|就好)*$|(?:继续|照办|照做)$/
  const keepOnly=/^(?:先|暂时)?(?:照旧|按原样|按原稿|算了|不用了?|不需要了?)$|^(?:其余|其他)(?:的)?(?:要求|改动|设置|内容)?(?:都|全部)?(?:照旧|保留|保持不变|不变)$/
  const sameArea=(a,b)=>!where(a)||!where(b)||where(a)===where(b)
  const oneTime=/(?:(?:仅限于?|只限于?|仅用于|只用于|仅在|只在)?(?:(?:当前|本|这项|这个)(?:任务|会话|对话)|(?:本次|此次|这次|本轮)(?:任务|会话|对话|聊天)?|临时)|仅此一次|只此一次)/
  const leadingLimit=new RegExp('^'+oneTime.source+'[，,]\\s*')
  const trailingLimit=new RegExp('[，,]\\s*'+oneTime.source+'$')
  // Only split unambiguous combinations. A question or quoted proposal owns the entire segment.
  function chunks(raw){
    if(/(?:^|\n)\s*(?:```|~~~)/.test(raw))return [{text:raw,start:true}]
    const out=[]
    for(const rawSegment of raw.split(/[。；;！\n]|(?<=[？?])/)){
      let segment=rawSegment.trim()
      const prefix=segment.match(leadingLimit)?.[0]??'',suffix=segment.match(trailingLimit)?.[0]??''
      if(prefix||suffix)segment=segment.slice(prefix.length,segment.length-suffix.length)||segment
      const protect=quote.test(segment)||question.test(segment)
      const pieces=protect?[segment]:segment.split(/[，,]\s*(?=(?:只|仅|改为|撤回|撤销|取消|先别|不要|不许|不准|不可|不允许|不改|也别|别改|不得|不能|保留|勿|暂缓|改成|请|恢复|还原|禁止|但|现在|其他|其余|换成|不外发|不上传|不公开|私密|保密|【私密】|(?:上|前|这|那|最后)一?(?:条|句|项|段)|(?:另外|再|同时)?(?:字号|行距|行高|页(?:面)?边距|边距|字色|颜色|语言|格式|字体|标题|正文|(?:英|日|法|德|中|韩|俄|西班牙)(?:文|语))))/)
      for(const [i,piece] of pieces.entries()){
        const text=piece.trim().replace(/^[-*]\s+/,'')
        if(!text)continue
        const pair=!protect&&text.match(/^(?:请)?(?:(?:将|把)?(?:全文|文稿|文件|文档))?(?:导出|生成|做|转|改|输出|另存|转换|交付|制作|保存|用|换)(?:为|成|一份|一个)?\s*((?:英|中|日|法|德|韩|俄|西班牙|意大利|葡萄牙|阿拉伯)(?:文|语))版?\s*(PDF|DOCX|TXT|HTML|Markdown|PPTX|XLSX)(?:格式|文件)?$/i)
        if(pair)out.push({text:'改为'+pair[1],start:i===0,prefix,suffix},{text:'导出 '+pair[2],start:false,prefix,suffix})
        else out.push({text,start:i===0,prefix,suffix})
      }
    }
    return out
  }
  function extract(doc,leaf=doc.head){
    const ledger=[], live=new Map()
    const hidden=new Set(), privateTerms=new Set(), priorUser=new Map()
    let priorProposal = null,lastUser=[]
    for(const n of path(doc,leaf)){
      let seq=0
      const {scope,scoped,local,content}=message(n.raw)
      const previousUser=scoped?(priorUser.get(scope)??[]):lastUser
      const liveHere=live.get(scope)??[]
      live.set(scope,liveHere)
      const parts=chunks(content), turnStart=ledger.length
      let proposed=false,quoted=false,privateTail=local
      for(const part of parts){
        if(ledger.length>=5000)throw Error('分句超过 5,000 条，请拆分任务。')
        const t=part.text,id=n.id+'.'+(++seq)
        let target=classify(t),text=t,state='active',reason='',related=null
        const localRef=t.replace(recentRef,'')==='仅限本地'&&(t!=='仅限本地'||seq===parts.length)
        const restrict=noShare.test(t)||omitQuoted.test(t)||localRef
        if(!localRef&&(localLabel.test(t)||/【私密】|\[private\]/i.test(t)))privateTail=true
        const privateContent=privateTail||privateLabel.test(t)||restrict
        if(privateContent)hidden.add(id)
        const last=liveHere.findLast(x=>x.state==='active')
        const previous=priorProposal?.scope===scope?priorProposal:null
        const quotedChange=t.match(/[“「『"]([^”」』"]+)[”」』"][，, ]*(?:那句|这句|那条|的要求|这条)?(?:已经|已|请)?(?:撤回|取消|撤销|作废|不要了)(?:了)?$/)
        const referenced=quotedChange&&liveHere.findLast(x=>['active','guard','paused'].includes(x.state)&&x.text.includes(quotedChange[1]))
        const fenced=/(?:^|\n)\s*(?:```|~~~)/.test(t)
        if(part.start){proposed=false;quoted=false}
        if(n.role==='other'){state='pending';reason='未标角色，需确认发言人'}
        else if(n.role==='context'){state='note';reason='系统、工具与资料不作为用户指令'}
        else if(referenced&&n.role==='user'&&!fenced&&!question.test(t)){state='revoked';reason='用户在引号外撤回了此前的原话'}
        else if(fenced||quote.test(t)||quoted||quotedChange){state='quote';quoted=true;reason='引文或代码仅作参考'}
        else if(n.role==='assistant'){
          state=/已(?:经)?(?:完成|改|做|处理|发|更新|修|提交|导出|验证|调整)|做完|改好|测试通过|\bdone\b/i.test(t)?'verify':'proposal'
          reason=state==='verify'?'助手自述完成，需要独立检查':'助手发言需用户明确采纳'
        }
        else if(question.test(t)||proposed){state='proposal';proposed=true;reason='假设或询问，未明确采纳'}
        else if(/^(?:同意|可以|采纳|就按你说的|按这个办|就这么办|确认采纳|照做)(?:了|吧)?$/.test(t)){
          if(previous && parts.length===1){
            target=previous.target;text=previous.text.replace(/^建议/,'');related=previous.id;reason='用户采纳了前述提案'
          }else{state='pending';reason='找不到同一范围的明确提案'}
        } else if(/(?:不是|并非|并不是|并没有)(?:说|要)?(?:不要|不用|不改|不保留|不想|不再|不许|撤回|取消)/.test(t)){
          state='pending';reason='多重否定，先确认要保留还是撤回'
          for(const x of liveHere){
            if(target===x.target&&sameArea(t,x.text)&&['guard','active'].includes(x.state)){
              x.state='pending';x.related=id;x.reason='后续否定可能改变这项要求'
            }
          }
        } else if(/(?:不要|别|不必|不用|不许|不能|不准|不得|禁止|勿|不)(?:再)?(?:撤回|撤销|取消|作废|还原|恢复)/.test(t)||echo.test(t)&&target){
          const earlier=liveHere.findLast(x=>x.state==='active'&&(!target||x.target===target)&&sameArea(t,x.text))
          state=earlier?'note':'pending';related=earlier?.id??null
          reason=earlier?'沿用同范围内仍有效的决定':'没有可沿用的明确决定，请确认'
        } else if(/^(?:只|仅)(?:换|改|调|修改|调整)(?:语言|格式|颜色|字号|行距|页边距)$/.test(t)&&target&&liveHere.some(x=>x.state==='active'&&x.target===target)){
          const earlier=liveHere.findLast(x=>x.state==='active'&&x.target===target)
          text=earlier.text;related=earlier.id;reason='沿用该项的有效设定，其余操作撤回'
        } else if(keepOnly.test(t)&&(parts.length>1||ledger.at(-1)?.role==='assistant'||/^(?:其余|其他)/.test(t))){
          state='note';reason='未增加新要求'
        } else if(restrict&&!cancel.test(t)){
          state='guard';reason='内容仅供本地核对'
          hideReference(t,ledger.slice(turnStart),previousUser,hidden)
        } else if(/(?:恢复|还原)(?:为|到|成)/.test(t)&&!oldValue.test(t)&&target){
          state='active';reason='用户给出了恢复后的具体值'
        } else if(cancel.test(t)||oldValue.test(t)&&!/(?:保留|保持|不要|不改|不动)/.test(t)) {state='revoked';reason='用户明确撤回或恢复'}
        else if(/暂缓|暂停|搁置|先别|(?:先|暂时)不(?:做|改|动|要|用)|稍后再|先放|推迟|^pause/i.test(t)) {state='paused';reason='暂时搁置'}
        else if(/已(?:经)?(?:完成|验收|确认通过|通过|核实)|确认完成|验收通过/.test(t)) {state='done';reason='用户确认完成'}
        else if(/不要|不得|不能|不许|禁止|别改|别动|别碰|避免|保持|不变|不动|保留|勿|不允许|不可|无需|^[^，]{0,15}不改|^(?:please\s+)?(?:do not|never|don['’]t)\b/i.test(t)) {state='guard';reason='用户限制'}
        else if(/^(本(?:文件|文档|稿件)只有|背景(?!色)|说明|备注|附件|材料|这是|收到|谢谢|好的|没问题|继续$)/.test(t)) {state='note';reason='背景或寒暄'}
        else if(!target&&!/请|务必|需要|要求|决定|改|用|写|样式|发|导出|提交|检查|核对|完成|保留|删除|添加|生成|交付|更新|^only\b|^please\b|^change\b/i.test(t)){
          state='pending';reason='未识别明确动作，请核实'
        }
        if(privateContent&&state==='active'){
          state='pending';reason='私密内容只在原话中显示'
        }
        if(!reason&&state==='active')reason='识别到用户要求'
        if(state==='active'&&replaceOnly.test(t)&&target==='标题'&&last?.target==='颜色'&&!/文字|文案|内容/.test(t)){
          const color=last.text.match(/(?:为|成|用)([深浅]?[红蓝绿紫黑灰黄橙白青粉]色)/)?.[1]
          target='颜色';text=t+'颜色'+(color?'，沿用'+color:'')
          related=last.id;reason='按上一条改色要求理解，需核对范围'
        }
        // Repeat a task qualifier on each independent decision exported to another tool.
        if(part.prefix||part.suffix)text=part.prefix+text+part.suffix
        const row={id,turn:n.id,role:n.role,line:n.line,scope,target:target||'其他',text,state,reason,related,by:null}
        if(['revoked','paused','done','guard','active'].includes(state)){
          const area=where(text)
          const same=x=>!area||!where(x.text)||area===where(x.text)
          const conflict=liveHere.findLast(x=>x.state==='guard' && same(x) &&
            (target && target===x.target||area && area===where(x.text) && x.target===area ||
            /全部|所有|整份/.test(text)&&where(x.text) && !area))
          if(state==='active' && conflict){
            row.state='pending'
            row.reason='这句和之前的限制冲突，请确认适用范围'
            row.related=conflict.id
          }
          const replaceAll=state==='active'&&(replaceOnly.test(t)||/^(?:只|仅)换/.test(t))
          const allWords=/全部|所有|都撤|之前的要求/.test(t)
          const withdrawAll=state==='revoked'&&allWords&&(target||/^(?:请)?(?:(?:取消|撤回|撤销|作废|收回)?(?:之前的?|以上的?|所有的?|全部的?|都|要求|请求|指令|决定|修改|改动|限制|禁令|暂缓|暂停)+(?:取消|撤回|撤销|作废|收回)?)(?:了)?$/.test(t))
          const recent=recentRef.test(t)
          let hits=liveHere.filter(x=>x.state==='active'&&(
             replaceAll || same(x) && (target && x.target===target ||
             area && target===area && where(x.text)===area && state!=='active')))
          if(referenced)hits=[referenced]
          else if(state==='revoked'){
            const kind=/暂缓|暂停/.test(t)?'paused':/限制|禁令|(?:取消|撤回|撤销)(?:不要|别|禁止|不得)/.test(t)?'guard':null
            const applies=x=>x.role==='user'&&['active','guard','paused','pending'].includes(x.state)&&
              (!kind||x.state===kind)&&same(x)&&(!target||target===x.target||target===area&&where(x.text)===area)
            if(target==='私密内容'){
              hits=ledger.filter(x=>x.scope===scope&&hidden.has(x.id)&&['active','pending','verify','paused'].includes(x.state))
            }else if(withdrawAll){
              // Without a project, "全部撤回" refers to the entire selected path.
              hits=ledger.filter(x=>(!scoped||x.scope===scope)&&applies(x))
            }else if(recent){
              const current=ledger.slice(turnStart)
              const prior=/上(?:一)?条|前(?:一)?条|最后一条/.test(t)&&previousUser.length
              hits=(prior||!current.length?previousUser:current).filter(applies)
              if(/句|项/.test(t))hits=hits.slice(-1)
            }else if(kind)hits=liveHere.filter(applies)
          }
          if(!hits.length && !referenced && !target && !recent && !allWords && ['revoked','paused','done'].includes(state)){
            const candidates=liveHere.filter(x=>x.state==='active')
            if(candidates.length===1 && /^(撤回|取消|暂缓|暂停|不用再改了|已完成|验收通过|作废|还原|恢复原样)$/.test(t))hits=candidates
            else if(candidates.length){
              for(const x of candidates) {
                x.state='pending'; x.related=id; x.reason='后续指令对象不明，先核实是否仍需执行'
              }
              row.state='pending';row.reason='可能影响其他操作，需逐项确认'
            }
          }
          if(!hits.length&&state==='revoked'&&last){row.state='pending';row.reason='撤回对象不明确，请核对旧要求'}
          if(row.state!=='pending'){
            if(state==='active' && target) {
              for(const x of liveHere) if(['paused','verify'].includes(x.state)&&x.target===target&&same(x)) hits.push(x)
            }
            const affectedScopes=new Set(hits.map(x=>x.scope))
            if(hits.length){
              const finished=new Set(hits.map(x=>x.id))
              for(const key of affectedScopes)for(const x of live.get(key))if(x.state==='verify'&&finished.has(x.related))hits.push(x)
            }
            for(const old of hits){
              old.state='superseded';old.by=id
              old.reason=state==='active'?'后续要求替代了这项操作':'后续用户消息使这项操作失效'
            }
            for(const key of affectedScopes){
              // Keep the full audit trail in ledger, not in the hot lookup list.
              const list=live.get(key)
              let size=0
              for(const x of list)if(x.state!=='superseded')list[size++]=x
              list.length=size
            }
            if(['active','guard','paused'].includes(row.state)) liveHere.push(row)
          }
        }
        if(row.state==='verify'){
          const claim=liveHere.findLast(x=>x.state==='active' && (!target||x.target===target) && sameArea(text,x.text))
          if(claim)row.related=claim.id
          liveHere.push(row)
        }
        ledger.push(row)
      }
      if(n.role==='user'){
        lastUser=ledger.slice(turnStart)
        priorUser.set(scope,lastUser)
      }
      const only=ledger.at(-1)
      priorProposal=n.role==='assistant' && parts.length===1 && only?.state==='proposal' &&
          !question.test(only.text.replace(/^(?:我)?建议/,'')) ? only : null
    }
    // Keep sensitive text in the in-memory source only, never in a generated decision.
    // A later restriction can also mask an earlier clause or an assistant's echo.
    if(hidden.size){
      const copies=new Map(),allCopies=new Set()
      const privateRetractions=new Set(ledger.filter(r=>r.state==='revoked'&&hidden.has(r.id)).map(r=>r.id))
      const wording=t=>t.replace(/^(?:我)?(?:请|建议|已经|已)\s*/,'')
      for(const r of ledger){
        if(privateRetractions.has(r.by))hidden.add(r.id)
        if(!hidden.has(r.id))continue
        for(const m of r.text.matchAll(/[“「『"]([^”」』"]{1,240})[”」』"]/g))privateTerms.add(m[1])
        if(r.role==='user'){
          if(!copies.has(r.scope))copies.set(r.scope,new Set())
          copies.get(r.scope).add(wording(r.text))
          allCopies.add(wording(r.text))
        }
      }
      const terms=[...privateTerms]
      for(const r of ledger){
        const repeated=r.role==='assistant'&&(r.scope==='本任务'?allCopies:copies.get(r.scope))?.has(wording(r.text))
        if(!repeated&&!hidden.has(r.id)&&!hidden.has(r.related)&&!terms.some(t=>r.text.includes(t)||r.scope.includes(t)))continue
        hidden.add(r.id)
        if(r.state==='active')r.state='pending'
        r.text=r.state==='guard'?'私密内容不得外发':'私密内容已隐藏'
        r.target='私密内容';r.scope='本任务';r.reason='只在本页原话中显示'
      }
    }
    return ledger
  }
  function apply(rows,patches,source='人工'){
    if(!Array.isArray(patches)||patches.length>5000)throw Error('标注应为数组。')
    const map=new Map(rows.map(r=>[r.id,{...r}]))
    const ranks=new Map(rows.map((r,i)=>[r.id,i]))
    for(const p of patches){
      const row=map.get(p?.id)
      if(!row) throw Error('找不到对应的句子编号，请核对当前分支。')
      if(typeof p.state!=='string'||!Object.hasOwn(states,p.state))throw Error('状态无效，请重新选择。')
      for(const k of ['text','scope','target','reason']){
        if(!Object.hasOwn(p,k))continue
        if(typeof p[k]!=='string'||!p[k].trim()||p[k].length>(k==='text'?2000000:240))throw Error('内容、范围和说明都要填写，短字段限 240 字。')
        row[k]=p[k].trim()
      }
      row.state=p.state
      row.by=row.state==='superseded'?(p.by??row.by):null
      if(row.state==='superseded'&&(!map.has(row.by)||ranks.get(row.by)<=ranks.get(row.id))) throw Error('替代项指向了无效编号。')
      if(!p.reason)row.reason=source+'标注'
      row.origin=source
    }
    return [...map.values()]
  }
  function compose(rows,refs=true){
    const order=['guard','pending','active','paused','verify','done']
    let headings=['限制','先确认，暂不执行','下一步','暂缓','需核对','已完成']
    const next=rows.filter(r=>r.state==='active').at(-1)
    const lines=[],overflow=[]
    let remaining=600
    const fallback=next?null:'先确认下一步，没有可直接执行的要求。'
    if(fallback){lines.push(fallback);remaining-=chars(fallback)+1}
    const ordered=order.flatMap((state,i)=>rows.filter(r=>r.state===state).reverse().map(r=>{
      const item=r.scope==='本任务'?r.text:'【'+r.scope+'】'+r.text
      return headings[i]+'　'+item+(refs?' '+idRef(r)+(r.related?' ← #'+num(r.related.split('.')[0]):''):'')
    }))
    if(next)ordered.unshift(ordered.splice(ordered.findIndex(line=>line.startsWith('下一步')),1)[0])
    const suffix='另有未列内容，执行前先看 handoff.md 附页。'
    for(let j=0;j<ordered.length;j++){
      const l=ordered[j],cost=chars(l)+1
      if(cost+(j===ordered.length-1&&!overflow.length?0:chars(suffix)+1)<=remaining) {lines.push(l);remaining-=cost}
      else overflow.push(l)
    }
    if(overflow.length)lines.push(suffix)
    return {main:lines.join('\n'),extra:overflow.join('\n'),next:next?.text??fallback}
  }
  function markdown(main,extra='',refs=true){
    if(!main.trim()||chars(main)>600) throw Error('正文要有内容且不超过 600 字。可把细节移入附页。')
    if(extra.trim()&&!main.includes('附页'))throw Error('正文中须说明有附页。')
    const literal=t=>'    '+t.trim().replace(/\r\n?|\n/g,'\n    ')
    return '# 交接稿\n\n'+literal(main)+'\n'+(extra.trim()?'\n## 附页\n\n'+literal(extra)+'\n':'')+(refs===false?'\n<!-- a03:refs=off -->\n':'')
  }
  function check(rows){
    const rowsToCheck=rows.filter(r=>['pending','verify'].includes(r.state))
    const next=rows.findLast(r=>r.state==='active')
    if(rowsToCheck.length) return '先核对 '+idRef(rowsToCheck[0])+'，未确认的内容暂不执行。'
    if(!next)return '先向发起人确认下一步。'
    return '核对 '+idRef(next)+' 的改动，逐项检查其余限制。'
  }
  function stripped(rows){
    return rows.map(r=>inactive.includes(r.state)&&r.state!=='done'?
      {...r,scope:'已移除',target:'已移除',reason:'未保留历史文字',text:'（内容已移除）'}:{...r})
  }
  function pack(rows,info={}){
    const {main,extra}=compose(rows,info.refs)
    return {schema_version:1,next_check:check(rows),project_id:'A03',branch:info.head??null,main:info.main??main,extra:info.extra??extra,decisions:rows,
       sources:info.sources??[],modified:!!info.modified,refs:info.refs!==false}
  }
  function unpack(value){
    if(value?.project_id!=='A03'||value.schema_version!==1||!Array.isArray(value.decisions)||value.decisions.length>5000||
       typeof value.main!=='string'||typeof value.extra!=='string')throw Error('不是受支持的交接文件，请重新选择 decisions.json。')
    const ids=new Map()
    if(!value.decisions.length) throw Error('交接文件没有决定。')
    const clean=value.decisions.map((r,i)=>{
      if(!r||typeof r.id!=='string'||!/^n[1-9]\d{0,3}\.[1-9]\d{0,3}$/.test(r.id)||r.turn!==r.id.split('.')[0]||ids.has(r.id)||
         typeof r.state!=='string'||!Object.hasOwn(states,r.state)||
         !['text','target','scope','reason'].every(k=>typeof r[k]==='string' && r[k].trim() && r[k].length<=(k==='text'?2000000:240)))
        throw Error('交接项编号、状态或文字不完整。')
      ids.set(r.id,i)
      return {id:r.id,turn:r.turn,role:typeof r.role==='string'&&Object.hasOwn(roles,r.role)?r.role:'other',line:Number.isSafeInteger(r.line)?r.line:null,
        text:r.text,target:r.target,scope:r.scope,reason:r.reason,state:r.state,by:r.by??null,related:r.related??null,
        origin:['人工','本地模型'].includes(r.origin)?r.origin:undefined}
    })
    for(const r of clean){
      if((r.by!==null&&(!ids.has(r.by)||ids.get(r.by)<=ids.get(r.id))) ||
         (r.state==='superseded')!==(r.by!==null) ||
         (r.related!==null&&(!ids.has(r.related)||r.related===r.id))) throw Error('有一条来源或替代关系指向了错误的编号。')
    }
    if(value.branch!=null && (typeof value.branch!=='string'||!/^n[1-9]\d{0,3}$/.test(value.branch))) throw Error('交接文件的分支编号有误。')
    return {rows:clean,main:value.main,extra:value.extra,modified:!!value.modified,head:value.branch,refs:value.refs!==false}
  }
  return {roles,states,inactive,check,parse,path,extract,compose,apply,chars,num,idRef,markdown,pack,unpack,stripped}
})()
if(typeof module!=='undefined')module.exports=Relay
