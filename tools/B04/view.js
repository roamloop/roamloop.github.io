'use strict';
(()=>{
  const $=id=>document.getElementById(id);
  const txt=(id,s)=>{$(id).textContent=s;};
  const show=(id,state)=>{$(id).hidden=!state;};
  const fmt=(n,d=2)=>Number(n.toFixed(d)).toString().replace('-','−');
  const deg=n=>fmt(n)+'°';
  const mm=n=>n.toFixed(2).replace('-','−')+' mm';
  const ids=Object.keys(Bench.defaults);
  const origin=document.createElement('canvas');
  let mode='simulation',layer='compare',current=null,frames=[],version=0;
  function source(frame) {
    origin.width=frame.width;origin.height=frame.height;
    origin.getContext('2d').putImageData(new ImageData(frame.data,frame.width,frame.height),0,0);
  }
  function clearImage(){origin.width=0; $('dial').width=0;frames=[];}
  const oldColor='#af390d',newColor='#006856',ink='#182e31';
  function paint() {
    const el=$('dial');
    if(!origin.width||mode==='b01'||mode==='empty')return;
    const c=el.getContext('2d');
    el.width=origin.width;el.height=origin.height;
    c.drawImage(origin,0,0);
    const active=layer!=='raw'&&!!current;
    show('legend',active);
    for(const id of ['compare','zeroMode','raw']){
      $(id).setAttribute('aria-pressed',String((active?layer:'raw')===id));
      $(id).disabled=!current&&id!=='raw';
    }
    if(!active) {el.setAttribute('aria-label','用于标定的零位图');return;}
    const {result,observations,model,readings}=current.run;
    const ref=observations[0], p=v=>Gauge.project(ref.toPX,v);
    const units=el.width/Math.max(280,el.clientWidth);
    const line=(a,b,color,w,dash=[])=>{
      c.beginPath();c.strokeStyle=color;c.lineWidth=w*units;
      c.setLineDash(dash.map(x=>x*units));c.moveTo(...p(a));c.lineTo(...p(b));c.stroke();c.setLineDash([]);
    };
    const ring=(point,color,size,width,fill)=>{
      c.beginPath();c.arc(...p(point),size*units,0,Math.PI*2);
      if(fill){c.fillStyle=fill;c.fill();}
      c.strokeStyle=color;c.lineWidth=width*units;c.stroke();
    };
    function ray(a,b,color,dash) {
      line(a,b,'#fffdf2',5,dash);line(a,b,color,3,dash);
      ring(b,'white',4,1.6,color);
    }
    const label=(point,text,align='center')=>{
      const [x,y]=p(point);
      c.font='600 '+(15*units)+'px system-ui';
      c.fillStyle=ink;c.textAlign=align;c.textBaseline='middle';
      c.lineWidth=4*units;c.strokeStyle='#faf9f0';
      c.strokeText(text,x,y);c.fillText(text,x,y);
    };
    const pts=ref.pixels;
    c.lineWidth=1.2*units;c.strokeStyle='#005f5785';c.setLineDash([5*units,5*units]);
    c.beginPath(); pts.forEach(([x,y])=>c.lineTo(x,y));c.closePath();c.stroke();c.setLineDash([]);
    if(mode==='simulation') {
      for(const t of [-90,-60,-30,0,30,60,90]){
        const a=t*Gauge.rad, pt=[39*Math.sin(a),-39*Math.cos(a)];
        const [x,y]=p(pt);
        const near=end=>{
          const [u,v]=p(model.center),[w,h]=p(end);
          return Math.hypot(x-u,y-v)+Math.hypot(x-w,y-h)-Math.hypot(w-u,h-v)<9*units;
        };
        if(![ref.end,result.old.end,result.best.end].some(near)) label(pt,deg(t));
      }
    }
    const zero=layer==='zeroMode';
    const oldEnd=zero?[0,-50]:(readings??result).old.end;
    const bestEnd=zero?ref.end:(readings??result).best.end;
    ray(zero?[0,0]:model.center,oldEnd,oldColor,[8,5]);
    ray(model.center,bestEnd,newColor,[]);
    if(!zero) {
      ring(result.goal,'white',8,4);
      ring(result.goal,ink,8,2.1);
    } else ring(model.center,ink,8,2);
    ring(model.center,'white',4,1.5,ink);
    txt('oldLabel',zero?'原零位':'旧指令');
    txt('newLabel',zero?'新零位':'修正后');
    txt('goalLabel',zero?'新轴心':'目标');
    if(mode==='simulation'&&Math.abs(result.target)<105) {
      // Enlarged view is expressed in paper coordinates, independent of the camera tilt.
      const center=p([0,29]), [sx,sy]=center, px=12*units;
      if(!zero){
        const size=Math.min(el.clientWidth*.092,47);
        const scale=size*units/Math.max(10,Gauge.dist(oldEnd,result.goal)*1.22);
        c.save();c.translate(sx,sy);c.lineWidth=1.5*units;c.strokeStyle=ink;
        c.beginPath();c.arc(0,0,size*units,0,Math.PI*2);c.fillStyle='#fffef6';c.fill();c.stroke();c.clip();
        const q=a=>[(a[0]-result.goal[0])*scale,(a[1]-result.goal[1])*scale];
        c.beginPath();c.arc(0,0,Gauge.tolerance*scale,0,2*Math.PI);c.fillStyle='#c0e5cf';c.fill();c.stroke();
        for(const [pt,color] of [[oldEnd,oldColor],[bestEnd,newColor]]) {
          c.beginPath();c.arc(...q(pt),3.6*units,0,2*Math.PI);c.fillStyle=color;c.fill();
        }
        c.restore();
        if(el.clientWidth>=530&&Math.max(result.old.error,result.best.error)<20) {
          c.textAlign='left';c.fillStyle=ink;c.fillText('局部放大',sx+size*units+px,sy);
        }
      }
    }
    el.setAttribute('aria-label',zero?'原零位与新零位。零位偏角 '+deg(model.zero):$('next').textContent);
  }
  function ticks(model){
    $('ticks').replaceChildren();
    for (const t of [-90,-60,-30,0,15,60,90]) {
      const btn=document.createElement('button');
      const a=document.createElement('strong'),b=document.createElement('span');
      a.textContent=deg(t);
      const goal=Gauge.tip([0,0],t);
      const err=Gauge.dist(goal,Gauge.tip(model.center,model.zero+model.gain*t));
      const hit=err<=Gauge.tolerance;
      b.textContent=hit?'能用':'偏 '+fmt(err,1)+' mm';
      b.className=hit?'ok':'miss';btn.append(a,b);
      btn.setAttribute('aria-pressed',String(+$('target').value===t));
      btn.addEventListener('click',()=>{$('target').value=t;layer='compare';update();
        $('summary').scrollIntoView({block:'center'});});
      $('ticks').append(btn);
    }
  }
  function display() {
    const {run}=current;
    const {model,observations,result,readings}=run;
    const obs=observations[0], demo=!!readings;
    const {old,best}=readings??result;
    const changed=!old.hit&&best.hit;
    txt('verdict',old.hit?'旧指令仍在容差内':changed?(demo?'校准后对准了':'预计校准后可对准'):'只转动指针还不够');
    $('verdict').dataset.hit=String(old.hit||best.hit);
    const cmd=deg(result.best.axis);
    txt('next',old.hit?'保留轴角 '+deg(result.target)+' 即可。切换刻度，检查其他指令。':
      changed?'目标 '+deg(result.target)+'，把轴角改为 '+cmd+'，针尖'+(demo?'':'预计')+'距目标 '+mm(best.error)+'。':
      '最接近的轴角为 '+cmd+'，仍差 '+mm(best.error)+'。请先让轴心回到标尺中心。');
    txt('oldCmd','旧指令 '+deg(result.target));txt('bestCmd','修正后 '+cmd);
    txt('oldVal',mm(old.error));txt('bestVal',mm(best.error));
    txt('basis',(demo?'两张新合成图的针尖误差':'按读数预测的误差，未拍终点')+' · 容差 1.5 mm');
    txt('quality','四角内有效 · 校验点误差 '+mm(obs.error));
    txt('details','测得针长 '+mm(obs.length)+'，轴心 ('+fmt(model.center[0])+', '+fmt(model.center[1])+') mm，右、下为正。零位 '+deg(model.zero)+
      '，传动比 '+fmt(model.gain,3)+'。'+(model.residual===null?'按同向 1∶1 计算，未测方向。':
        '独立复核残差 '+deg(model.residual)+'。')+' 共 '+observations.length+' 张标定图。径向距离决定的最小误差为 '+mm(Math.abs(Gauge.dist(model.center,result.goal)-50))+'。');
    ticks(model);
    source(run.frame);paint();
  }
  function b01(run) {
    txt('bSummary','目标 '+deg(run.target)+'，反算轴角 '+deg(run.axis));
    txt('bOutcome','B01 纸指针 · 安装 '+run.mount+' · 末帧角度 '+deg(run.angle)+'，误差 '+deg(run.end_error)+'。'+(run.hit?'在 ±2° 容差内。':'超过 ±2° 容差。'));
    $('probes').replaceChildren();
    run.probes.forEach((s,i)=>{
      const el=document.createElement('div'),val=document.createElement('strong');
      el.textContent=['零位','探测','独立复核'][i]+' · 轴角 '+deg(s.axis);
      val.textContent='指针 '+deg(s.angle);el.append(val);$('probes').append(el);
    });
    txt('bDetail','零位 '+deg(run.zero)+'，传动比 '+fmt(run.gain,3)+'，'+(run.gain<0?'反向':'同向')+'安装。复核残差 '+deg(run.residual)+'。');
  }
  function sync() {
    const sim=mode==='simulation',photo=mode==='image',valid=!!current;
    txt('title',mode==='b01'?'从探测角度复核安装方向':photo?'测量纸面上的指针偏移':'重装后，指针还能对准吗？');
    txt('lead',mode==='b01'?'用两点拟合方向和比例，再用第三个轴位和末帧复核。':
      photo?'拖动目标刻度查看预测。重装或换件后，请整组重新导入。':
      mode==='empty'?'本页已清空。可恢复示例，或导入纸样图片与仿真记录。':'拖动支架，比较同一刻度的两次落点。也可以导入纸样照片，在本机测量。');
    show('verifyGroup',photo&&valid);$('endpoint').value='';txt('verification','');
    show('board',sim||photo);show('angular',mode==='b01');
    for(const k of ['mountControl','advanced','presets'])show(k,sim);
    for(const k of ['sweep','evidence','summary'])show(k,valid&&(sim||photo));
    show('png',sim);show('save',valid);show('retry',photo||!valid);
    txt('source',sim?'合成图像':'本地图片');txt('retry',sim?'恢复完整标尺':'重新选图');
  }
  function getConfig() {
    return Object.fromEntries(ids.map(id=>[id,id==='fault'?$(id).value:+$(id).value]));
  }
  function setConfig(cfg) {
    for(const k of ids) $(k).value=cfg[k];
  }
  function update() {
    version++;show('error',false);
    const cfg=getConfig();
    for(const k of ['x','target','zero','noise','tilt'])
      txt(k+'Value',fmt(cfg[k])+({x:' mm',target:'°',zero:'°'}[k]??''));
    try {
      const start=performance.now();
      if(mode==='simulation') {
        const run=Bench.simulate(cfg);
        current={run,id:mode,data:Reports.report(run,mode,performance.now()-start)};
      } else if(mode==='image')current=Reports.photo(frames,cfg.target);
      sync();
      if(mode==='simulation'||mode==='image') display();
      if(mode==='b01') b01(current.run);
    } catch(e) {
      current=null;sync();show('error',true);txt('error',e.message+' 未生成校准建议。');
      txt('quality','请检查原图或换一个目标。');
      source(mode==='image'?frames[0]:Bench.render({...cfg,angle:cfg.zero,seed:1}));paint();
    }
  }
  function reset(overrides={}) {
    version++;clearImage();mode='simulation';layer='compare';$('advanced').open=false;
    setConfig({...Bench.defaults,...overrides});update();
  }
  for(const id of ids) $(id).addEventListener('input',update);
  for(const id of ['compare','zeroMode','raw']) $(id).onclick=()=>{layer=id;paint();};
  $('reset').onclick=()=>reset();
  $('near').onclick=()=>reset({x:-3});
  $('far').onclick=()=>reset({target:75});
  $('retake').onclick=()=>{$('fault').value='none';layer='compare';update();};
  $('clear').onclick=()=>{
    version++;mode='empty';clearImage();current=null;show('error',false);
    for(const id of ['probes','ticks','details','bSummary','bOutcome','bDetail','quality','next','oldCmd','bestCmd','oldVal','bestVal','verdict'])txt(id,'');
    setConfig(Bench.defaults);sync();window.scrollTo(0,0);
  };
  const files=['f0','f1','f2','json'];
  const clearFiles=()=>files.forEach(k=>$(k).value='');
  function open() {
    $('kind').value=mode==='b01'?'record':frames.length===3?'triple':'single';
    selectKind();$('loader').showModal();
  }
  function selectKind(){
    clearFiles();show('loadError',false);
    version++;const kind=$('kind').value;
    show('images',kind!=='record');show('records',kind==='record');show('extra',kind==='triple');
  }
  $('kind').onchange=selectKind;
  $('import').onclick=open;
  $('retry').onclick=()=>{if(mode==='simulation')$('retake').click();else open();};
  $('close').onclick=()=>$('loader').close();
  $('loader').onclose=()=>{version++;clearFiles();$('load').disabled=false;};
  function file(id,limit=8000000) {
    const f=$(id).files[0];
    Gauge.requireThat(f&&f.size>0&&f.size<=limit,'文件缺失、为空或超过大小限制，请重新选择。');
    return f;
  }
  async function picture(id) {
    const f=file(id);
    const bytes=new Uint8Array(await f.slice(0,8).arrayBuffer());
    Gauge.requireThat((bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71)||
      (bytes[0]===255&&bytes[1]===216&&bytes[2]===255),'请选择 PNG 或 JPEG 图片。');
    const url=URL.createObjectURL(f),img=new Image();
    try {
      img.src=url;
      try{await img.decode();}catch{throw Error('图片不能解码，请换一张完整的 PNG 或 JPEG。');}
      const w=img.naturalWidth,h=img.naturalHeight;
      Gauge.requireThat(w*h<=24000000,'图片过大，请缩小到 2400 万像素以内。');
      const scale=Math.min(1,1700/Math.max(w,h));
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
      const ctx=canvas.getContext('2d');
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      return ctx.getImageData(0,0,canvas.width,canvas.height);
    } finally { URL.revokeObjectURL(url); }
  }
  $('endpoint').onchange=async()=>{
    const id=++version;
    delete current.data.observed.endpoint;
    txt('verification','正在测量终点…');
    try{
      const frame=await picture('endpoint');
      if(id!==version)return;
      const v=Reports.verifyImage(frame,current.run.result.target,current.run.model.center);
      current.data.observed.endpoint=v;
      txt('verification','终点图距目标 '+mm(v.error)+'，'+(v.hit?'在容差内。':'超过容差。')+' 图片不能证明当时的轴指令。');
    }catch(e){if(id===version)txt('verification',e.message);}
    finally{if(id===version)$('endpoint').value='';}
  };
  $('load').onclick=async()=>{
    const v=++version, kind=$('kind').value;
    show('loadError',false);$('load').disabled=true;txt('load','正在读取…');
    try {
      let chosen,imgs=[];
      if(kind==='record'){
        const s=await file('json',2000000).text();
        let data;
        try {data=JSON.parse(s);}catch{throw Error('JSON 无法读取，请重新导出。');}
        chosen=Reports.runJSON(data);
      } else {
        for(const id of files.slice(0,kind==='triple'?3:1)){
          imgs.push(await picture(id));
          if(v!==version)return;
        }
        chosen=Reports.photo(imgs,15);
      }
      if(v!==version)return;
      if(chosen.id==='simulation') {
        for(const k of ['x','zero','target','tilt','noise']){
          const probe=$(k).cloneNode();
          probe.value=chosen.run.cfg[k];
          Gauge.requireThat(Math.abs(+probe.value-chosen.run.cfg[k])<1e-7,'记录精度超过网页滑块范围，请用命令行回放。');
        }
      }
      clearImage();frames=imgs;mode=chosen.id;current=chosen;layer='compare';
      setConfig(chosen.run.cfg??Bench.defaults);
      $('loader').close();update();window.scrollTo(0,0);
    } catch(e) {
      if(v===version){
        show('loadError',true);txt('loadError',e.message+' 上一次结果未改动。');
        $('loadError').scrollIntoView({block:'nearest'});
      }
    } finally {$('load').disabled=false;txt('load','在本机测量');}
  };
  function download(blob,name) {
    const url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
  }
  $('save').onclick=()=>download(new Blob([JSON.stringify(current.data,null,2)],{type:'application/json'}),'pivot-'+mode+'.json');
  $('paper').onclick=()=>download(new Blob([PivotPaper],{type:'image/svg+xml'}),'ruler.svg');
  $('png').onclick=()=>{
    const a=document.createElement('a');a.href=origin.toDataURL();a.download='zero.png';a.click();
  };
  new ResizeObserver(()=>paint()).observe($('dial').parentElement);
  reset();
})();
