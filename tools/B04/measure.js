/* Pixel-only measurement. Dimensions are in millimetres on the printed sheet. */
'use strict';
const Gauge = (() => {
  const refs = [[-75,-60],[75,-60],[75,60],[-75,60]];
  const check = [-47,57];
  const radius = 50, tolerance = 1.5, travel = 110;
  const rad = Math.PI / 180;
  const delta = (a,b) => ((a-b+180)%360+360)%360-180;
  const dist = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  const bearing = (a,b) => Math.atan2(b[0]-a[0], a[1]-b[1])/rad;
  const tip = ([x,y],angle) => [x+radius*Math.sin(angle*rad), y-radius*Math.cos(angle*rad)];
  function requireThat(condition,message) {
    if (!condition) throw new Error(message);
  }
  function bounded(n,min,max) {
    requireThat(Number.isFinite(n) && n>=min && n<=max, '数据缺失或超出可用范围，请核对输入。');
    return n;
  }
  function project(h,[x,y]) {
    const d=h[6]*x+h[7]*y+1;
    requireThat(Math.abs(d)>1e-8,'标尺透视退化，请正对纸面。');
    return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d];
  }
  function homography(source,dest) {
    requireThat(source.length===4 && dest.length===4,'需要四角标记，请保留整张标尺。');
    const a=[];
    for(let i=0;i<4;i++) {
      const [x,y]=source[i], [s,t]=dest[i];
      a.push([x,y,1,0,0,0,-s*x,-s*y,s], [0,0,0,x,y,1,-t*x,-t*y,t]);
    }
    // Gaussian elimination with partial pivoting, h33 fixed to one.
    for(let i=0;i<8;i++) {
      let k=i;
      for(let j=i+1;j<8;j++) if(Math.abs(a[j][i])>Math.abs(a[k][i])) k=j;
      [a[i],a[k]]=[a[k],a[i]];
      const d=a[i][i];
      requireThat(Math.abs(d)>1e-9,'四角共线或几何退化，请展开纸面。');
      for(let c=i;c<9;c++) a[i][c]/=d;
      for(let j=0;j<8;j++) if(j!==i) {
        const f=a[j][i];
        for(let c=i;c<9;c++) a[j][c]-=a[i][c]*f;
      }
    }
    return a.map(row=>row[8]);
  }
  function color(r,g,b) {
    if(g-r>45 && b-r>35 && g>b-28) return 1; // teal
    if(r-g>23 && b-g>60 && b>r+14) return 2; // violet
    if(r-g>65 && r-b>70 && b>=g-50) return 3; // red
    if(b-r>65 && b-g>43 && g>r+8) return 4; // blue
    if(r-b>85 && g-b>50 && r-g>15) return 5; // yellow
    return 0;
  }
  function components({width:w,height:h,data}) {
    requireThat(Number.isInteger(w)&&Number.isInteger(h)&&w>=320&&h>=240&&w*h<=4000000&&
      data?.length===w*h*4,'需要完整的彩色标尺图，至少 320 × 240 像素。');
    const mask=new Uint8Array(w*h);
    for(let i=0,p=0;i<mask.length;i++,p+=4)
      if(data[p+3]>200) mask[i]=color(data[p],data[p+1],data[p+2]);
    const blobs=[[],[],[],[],[],[]], stack=new Int32Array(w*h);
    function add(i,c,n) {
      if(mask[i]!==c) return n;
      mask[i]=0;
      stack[n]=i;
      return n+1;
    }
    for(let p=0;p<mask.length;p++) {
      const c=mask[p];
      if(!c) continue;
      let n=add(p,c,0),sx=0,sy=0,count=0,x0=w,y0=h,x1=0,y1=0;
      while(n) {
        const i=stack[--n],x=i%w,y=(i/w)|0;
        count++; sx+=x; sy+=y;
        x0=Math.min(x0,x); y0=Math.min(y0,y);
        x1=Math.max(x1,x); y1=Math.max(y1,y);
        if(x>0) n=add(i-1,c,n);
        if(x<w-1) n=add(i+1,c,n);
        if(y>0) n=add(i-w,c,n);
        if(y<h-1) n=add(i+w,c,n);
      }
      if(count<16) continue;
      requireThat(blobs[c].length<100,'干扰色过多，请用纯色背景重拍。');
      blobs[c].push({p:[sx/count+.5,sy/count+.5],count,
        border:x0<=1||y0<=1||x1>=w-2||y1>=h-2,
        fill:count/((x1-x0+1)*(y1-y0+1))});
    }
    function pick(c,k,name) {
      const list=blobs[c].sort((a,b)=>b.count-a.count);
      requireThat(list.length>=k && !list.slice(0,k).some(b=>b.border), name+'缺失或被截断，请移开遮挡并重拍。');
      requireThat(!list[k]||list[k].count<.35*list[k-1].count,name+'有多个候选，请移走相近颜色物品。');
      return list.slice(0,k);
    }
    const head=pick(2,1,'四角标记')[0], rest=pick(1,3,'四角标记');
    const cx=(head.p[0]+rest.reduce((s,b)=>s+b.p[0],0))/4;
    const cy=(head.p[1]+rest.reduce((s,b)=>s+b.p[1],0))/4;
    const angle=b=>Math.atan2(b.p[1]-cy,b.p[0]-cx);
    const ring=[head,...rest].sort((a,b)=>angle(a)-angle(b));
    const i=ring.indexOf(head);
    return {corners:[...ring.slice(i),...ring.slice(0,i)],pivot:pick(4,1,'蓝色轴心')[0],
      point:pick(3,1,'红色针尖')[0],key:pick(5,1,'黄色校验点')[0]};
  }
  function measure(image) {
    const {corners,pivot,point,key}=components(image);
    const pixels=corners.map(b=>b.p);
    for(let i=0;i<4;i++) {
      const [a,b,c]=[0,1,2].map(k=>pixels[(i+k)%4]);
      const cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);
      requireThat(cross>10000&&cross>.42*dist(a,b)*dist(b,c),
        '四角近乎共线或几何退化，请靠近并正对纸面。');
    }
    const toMM=homography(pixels,refs),toPX=homography(refs,pixels);
    // Check local marker area after accounting for the local change of scale.
    function validate(b,size,name) {
      const [x,y]=project(toMM,b.p);
      const [u,v]=project(toPX,[x+1,y]),[q,r]=project(toPX,[x,y+1]);
      const area=Math.abs((u-b.p[0])*(r-b.p[1])-(v-b.p[1])*(q-b.p[0]));
      const ratio=b.count/(area*size*size*Math.PI);
      requireThat(ratio>(area*size*size>70?.90:.78)&&ratio<1.24&&b.fill>.5&&b.fill<.94,name+'形状异常，请检查遮挡、纸样尺寸和拍摄角度。');
      return [x,y];
    }
    corners.forEach(b=>validate(b,3.2,'四角标记'));
    const error=dist(validate(key,2.6,'黄色校验点'),check);
    requireThat(error<=.5,'黄色校验点偏差超过 0.5 mm，请检查纸样、镜像或弯折。');
    const center=validate(pivot,3,'轴心'),end=validate(point,2.7,'针尖');
    requireThat(dist(center,[0,0])<=10,'轴心超出中心 10 mm 范围，请重新定位。');
    const length=dist(center,end);
    requireThat(Math.abs(length-radius)<.9,'针长与 50 mm 不符，请确认指针和刻度共面。');
    return {center,end,angle:bearing(center,end),length,error,toPX,pixels,
      pivot:pivot.p,point:point.p,key:key.p};
  }
  function fit(samples,known=true) {
    requireThat(Array.isArray(samples)&&samples.length>0,'请先提供零位图。');
    const [a,b,c]=samples;
    for(const s of samples) {
      bounded(s.axis,-150,150); bounded(s.angle,-720,720);
      if(a.center) requireThat(Array.isArray(s.center)&&dist(s.center,a.center)<.4,
        '安装位置已变，请清空并重新拍摄同一支架。');
    }
    requireThat(a.axis===0,'第一张必须为轴位 0°。');
    const zero=delta(a.angle,0);
    let gain=1,residual=null;
    if(!known) {
      requireThat(b,'方向未知，请提供第二个不同轴位。');
      requireThat(Math.abs(b.axis)>=7&&Math.abs(b.axis)<=70,'两个观测轴位太近或过远，请相隔 7° 至 70°。');
      gain=delta(b.angle,a.angle)/b.axis;
      requireThat(Math.abs(gain)>=.45&&Math.abs(gain)<=2.05,'方向或比例不可靠，请检查空程和轴位。');
      requireThat(c&&Math.abs(c.axis)>=7&&Math.abs(c.axis-b.axis)>=7,'需要一个独立复核轴位。');
      residual=delta(c.angle,zero+c.axis*gain);
      requireThat(Math.abs(residual)<=.5,'独立复核残差超过 0.5°，请检查空程、打滑或重装。');
    }
    return {zero,gain,residual,center:a.center??null};
  }
  function plan(model,target) {
    const {zero,gain,center}=model;
    bounded(target,-110,110);
    const goal=tip([0,0],target), ideal=bearing(center,goal);
    const axis=delta(ideal,zero)/gain;
    requireThat(Number.isFinite(axis)&&Math.abs(axis)<=travel,'修正后超出 ±110° 行程，请复位支架或换目标。');
    function trial(cmd) {
      const angle=zero+gain*cmd,end=tip(center,angle);
      const error=dist(end,goal);
      return {axis:cmd,angle,end,error,hit:error<=tolerance};
    }
    return {target,goal,ideal,old:trial(target),best:trial(axis)};
  }
  // B01 has angular evidence only. No synthetic pixel locations are inferred.
  function fromB01(record) {
    const c=record?.config,o=record?.observed;
    requireThat(record?.schema_version==='1.0'&&record.project_id==='B01'&&
      record.input_kind==='synthetic'&&['simulation','replay'].includes(record.evidence_kind)&&
      c?.body==='pointer'&&c.fault==='none'&&o?.axis_reached===true,'需要 B01 1.0 纸指针的完整校准记录。');
    const samples=o.calibration?.samples;
    requireThat(Array.isArray(samples)&&samples.length===3&&
      samples.map(s=>s?.role).join('/')==='zero/probe/verify','需要零位、探测和复核三点，请先排除空程。');
    const probes=samples.map(s=>({axis:s.axis_deg,angle:s.angle_deg}));
    const model=fit(probes,false);
    const target=bounded(c.target_deg,-150,150),limit=bounded(c.travel_deg,15,150);
    const axis=(target-model.zero)/model.gain;
    requireThat(Math.abs(axis)<=limit,'计算轴角超出本次记录的行程。');
    const end=o.end, t=o.timeline, last=Array.isArray(t)&&t.at(-1);
    requireThat(last&&end&&last.axis_deg===end.axis_deg&&last.angle_deg===end.angle_deg&&
      last.t_ms===end.t_ms&&target===record.expected?.target_deg&&
      Math.abs(axis-bounded(end.axis_deg,-limit,limit))<=.02&&
      Math.abs(record.expected.axis_target_deg-axis)<.02,'B01 末帧、指令或目标不一致。');
    const angle=bounded(end.angle_deg,-720,720);
    return {...model,target,axis,probes,end_error:delta(angle,target),angle,
      mount:bounded(c.mount,1,999),hit:Math.abs(delta(angle,target))<=2};
  }
  return {refs,check,rad,radius,tolerance,travel,dist,delta,tip,project,homography,
    measure,fit,plan,fromB01,bounded,requireThat};
})();
if(typeof module!=='undefined') module.exports=Gauge;
