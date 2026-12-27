/* Optional on-device character Naive Bayes. All training phrases are synthetic. */
'use strict'
const LocalIntent=(()=>{
  const examples={
    active:['请重写开头','把标题改成蓝色','需要缩小字号','增加一段介绍','完成修改','改用中文','更新封面图案','扩写末段','仅调整行距','输出两个版本'],
    guard:['不要动封面','保持正文原样','禁止更改','其余不动','不得修改','别碰这段','保持不变','不能添加','保留原文字体','只读不要写入'],
    paused:['以后再排版','先放一放','暂时搁置','先暂停','先别做','留到下周','稍后再处理','暂不考虑','下次再改','暂缓提交'],
    revoked:['取消上一版','恢复原样','撤回那条要求','那句话不算了','作废之前的建议','配色还原','撤销上面的修改','收回要求','不用再改了','取消这项工作'],
    done:['已经验收','确认完成','我核过了','检查通过','已经解决','问题已修好','已核实','上一项通过','确认无误','我已检查过'],
    proposal:['要不要换颜色','如果先改结构呢','假设是蓝色','可以这样吗','是否可行','我在考虑','比如说','如果这样做','建议更换','也许可以']
  }
  const grams=t=>{
    const a=Array.from(t.slice(0,2000).toLowerCase().replace(/\s+/g,''))
    return [...a,...a.slice(1).map((c,i)=>a[i]+c)]
  }
  const vocab=new Set()
  const classes=Object.entries(examples).map(([state,phrases])=>{
    const freq=new Map(),terms=phrases.flatMap(grams)
    for(const term of terms){vocab.add(term);freq.set(term,(freq.get(term)||0)+1)}
    return {state,freq,total:terms.length}
  })
  function suggest(row) {
    if(row.role!=='user'||['quote','superseded'].includes(row.state))return null
    const terms=grams(row.text).filter(term=>vocab.has(term))
    if(terms.length<2)return null
    const scores=classes.map(c=>({state:c.state,score:terms.reduce((s,w)=>
      s+Math.log(((c.freq.get(w)||0)+1)/(c.total+vocab.size)),0)})).sort((a,b)=>b.score-a.score)
    return scores[0].score-scores[1].score>=0.75?scores[0].state:null
  }
  return {suggest}
})()
if(typeof module!=='undefined')module.exports=LocalIntent
