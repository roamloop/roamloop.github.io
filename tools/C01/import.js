((root,make)=>{
  if(typeof module!=='undefined'&&module.exports) module.exports=make();
  else root.TrialCSV=make();
})(typeof window!=='undefined'?window:globalThis,()=>{
  const fields='id,group,arm,budget,willingness,exit,trial_B,A,B,C';
  function read(text) {
    if(typeof text!=='string'||text.length>65536) throw new Error('文件过大。最多 64 KiB。');
    const [header,...rows]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    if(header!==fields) throw new Error('表头与样表不同，请保留首行及英文逗号。');
    if(!rows.length||rows.length>80||rows.length%4!==0) throw new Error('每组需要四单。总数须在 4 至 80 单之间。');
    const unique=new Set(),groups=new Map();
    const output=rows.map((line,i)=>{
      const x=line.split(',').map(s=>s.trim()), [id,group,arm,budget,willingness,exit,trial,a,b,c]=x;
      const wrong=msg=>{throw new Error('第 '+(i+2)+' 行'+msg+'。')};
      if(x.length!==10) wrong('需要 10 列');
      if(!/^J[0-9]{2,4}$/.test(id)||unique.has(id))wrong('订单号必须以 J 开头加 2 至 4 位数字且不能重复');
      unique.add(id);
      if(!/^G[0-9]{1,2}$/.test(group)) wrong('组号必须为 G 加一或两位数字');
      if(!['none','paid','discount','sponsored'].includes(arm))wrong('比较组拼写错误');
      if(!groups.has(group))groups.set(group,new Set());
      if(groups.get(group).has(arm)) wrong('同组内的比较条件重复');
      groups.get(group).add(arm);
      if(!/^(?:[0-9]|[1-9][0-9]|100)$/.test(budget)) wrong('预算应在 0 到 100 点之间');
      if(x.slice(4).some(k=>k!=='1'&&k!=='0'))wrong('最后六列只能填 0 或 1，缺失值请先核实');
      return {id,arm,family:group,budget:Number(budget),willingness:Number(willingness),exit:exit==='1',
        results:{A:{passed:[null,a==='1']},B:{passed:[trial==='1',b==='1']},C:{passed:[null,c==='1']}}};
    });
    for(const values of groups.values())if(values.size!==4)throw new Error('每组都要覆盖四种条件。');
    return output;
  }
  const stringify=jobs=>fields+'\n'+jobs.map(j=>[j.id,j.family,j.arm,j.budget,j.willingness,+j.exit,+j.results.B.passed[0],
    +j.results.A.passed[1],+j.results.B.passed[1],+j.results.C.passed[1]].join(',')).join('\n')+'\n';
  return {read,stringify};
});
