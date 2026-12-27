((root,make)=>{
  if(typeof module!=='undefined'&&module.exports) module.exports=make();
  else root.TrialCSV=make();
})(typeof window!=='undefined'?window:globalThis,()=>{
  const fields='id,group,arm,budget,willingness,exit,trial_B,A,B,C';
  function read(text) {
    if(typeof text!=='string'||text.length>65536) throw new Error('Choose a file up to 64 KiB.');
    const [header,...rows]=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/);
    if(header!==fields) throw new Error('Keep the sample header and use commas between fields.');
    if(!rows.length||rows.length>80||rows.length%4!==0) throw new Error('Use four orders per group, 4–80 orders in total.');
    const unique=new Set(),groups=new Map();
    const output=rows.map((line,i)=>{
      const x=line.split(',').map(s=>s.trim()), [id,group,arm,budget,willingness,exit,trial,a,b,c]=x;
      const wrong=msg=>{throw new Error('Row '+(i+2)+' · '+msg+'. ')};
      if(x.length!==10) wrong('expected 10 columns');
      if(!/^J[0-9]{2,4}$/.test(id)||unique.has(id))wrong('use a unique order ID starting with J and two to four digits');
      unique.add(id);
      if(!/^G[0-9]{1,2}$/.test(group)) wrong('use a group ID starting with G and one or two digits');
      if(!['none','paid','discount','sponsored'].includes(arm))wrong('check the offer name');
      if(!groups.has(group))groups.set(group,new Set());
      if(groups.get(group).has(arm)) wrong('this offer repeats within the group');
      groups.get(group).add(arm);
      if(!/^(?:[0-9]|[1-9][0-9]|100)$/.test(budget)) wrong('use a budget of 0–100 credits');
      if(x.slice(4).some(k=>k!=='1'&&k!=='0'))wrong('use 0 or 1 in each of the last six columns');
      return {id,arm,family:group,budget:Number(budget),willingness:Number(willingness),exit:exit==='1',
        results:{A:{passed:[null,a==='1']},B:{passed:[trial==='1',b==='1']},C:{passed:[null,c==='1']}}};
    });
    for(const values of groups.values())if(values.size!==4)throw new Error('Include all four offers in every group.');
    return output;
  }
  const stringify=jobs=>fields+'\n'+jobs.map(j=>[j.id,j.family,j.arm,j.budget,j.willingness,+j.exit,+j.results.B.passed[0],
    +j.results.A.passed[1],+j.results.B.passed[1],+j.results.C.passed[1]].join(',')).join('\n')+'\n';
  return {read,stringify};
});
