'use strict';
const Bench = ((G)=>{
  const colors={
    green:[15,147,127],violet:[141,70,211],blue:[39,98,223],red:[226,57,55],
    gold:[232,173,27],ink:[47,61,63],line:[115,126,122],light:[202,207,197],
    grid:[228,228,215],paper:[248,247,237],edge:[227,225,213],desk:[219,222,211]
  };
  // Synthetic planar scene, inverse sampled at pixel centers. No metadata returned.
  function render({angle=4,x=4,tilt=.05,noise=5,fault='none',seed=51,width=900}={}) {
    const height=Math.round(width*.8),data=new Uint8ClampedArray(width*height*4);
    const {green,violet,blue,red,gold,ink,line,light,grid,paper,edge,desk}=colors;
    const sin=Math.sin(angle*G.rad),cos=Math.cos(angle*G.rad);
    const length=fault==='lift'?46:50;
    const endX=x+sin*length,endY=-cos*length;
    const scale=width/180*(1-Math.abs(tilt)*.65);
    const keyX=G.check[0]+(fault==='skew'?2:0);
    let state=seed|0;
    for(let i=0,p=0;i<height;i++) {
      const v=(i+.5-height/2)/scale;
      const d=1/(1-v*tilt/72);
      const y=v*d,ay=Math.abs(y);
      for(let j=0;j<width;j++,p+=4) {
        const u=(j+.5-width/2)*d/scale,ax=Math.abs(u);
        let c=paper;
        if(ax>83||ay>66) c=desk;
        else if(ax>82.7||ay>65.7) c=edge;
        else {
          if(Math.abs(ax%10-5)>4.89||Math.abs(ay%10-5)>4.89)c=grid;
          if(ax<.11||ay<.11)c=light;
          const r2=u*u+y*y;
          if(r2<58*58) {
            const r=Math.sqrt(r2);
            if(Math.abs(r-50)<.19||Math.abs(r-57.5)<.11)c=line;
            if(Math.abs(r-25)<.14||Math.abs(r-48.5)<.11)c=light;
            if(r>50) {
              const tick=Math.atan2(u,-y)/(5*G.rad),nearest=Math.round(tick);
              const major=nearest%6===0;
              if(Math.abs(nearest-tick)<(major?.061:.037)&&r<(major?57:nearest%2?52:54)) c=major?ink:line;
            }
          }
          if(fault==='collinear') {
            if((ax-75)**2+y*y<10.24)c=u<0?violet:green;
            if((u-25)**2+y*y<10.24||(u+25)**2+y*y<10.24)c=green;
          } else if((ax-75)**2+(ay-60)**2<10.24) {
            c=u<0&&y<0?violet:green;
            if(fault==='crop'&&u>0&&y<0)c=desk;
          }
          if((u-keyX)**2+(y-G.check[1])**2<6.76)c=gold;
          const t=(u-x)*sin-y*cos,perp=Math.abs((u-x)*cos+y*sin);
          if(t>=0 && t<=length && perp<1.9-.021*t)c=ink;
          const base2=(u-x)**2+y*y,head2=(u-endX)**2+(y-endY)**2;
          if(base2<25||head2<14.44)c=ink;
          if(base2<16||head2<10.89)c=paper;
          if(base2<9)c=blue;
          if(head2<7.29)c=red;
          if(fault==='cover'&&head2<58)c=light;
        }
        state=(Math.imul(state,1664525)+1013904223)|0;
        const n=noise/127.5;
        data[p]=c[0]+n*((state&255)-127.5);
        data[p+1]=c[1]+n*(((state>>>8)&255)-127.5);
        data[p+2]=c[2]+n*(((state>>>16)&255)-127.5); data[p+3]=255;
      }
    }
    return {width,height,data};
  }
  const defaults={x:4,zero:4,target:15,tilt:.05,noise:5,fault:'none',gain:1};
  function config(input={}) {
    const cfg={...defaults};
    for(const k in input) {
      G.requireThat(Object.hasOwn(defaults,k),'Unknown input setting. Export the simulation again with the current version.');
      cfg[k]=input[k];
    }
    for(const [k,a,b] of [['x',-8,8],['zero',-12,12],['target',-95,95],['tilt',-.14,.14],['noise',0,30]])
      G.bounded(cfg[k],a,b);
    G.requireThat(['none','cover','crop','skew','lift','collinear'].includes(cfg.fault)&&[1,-1,1.25].includes(cfg.gain),
      'Choose a supported image condition and motion ratio.');
    return cfg;
  }
  function calibrate(frames) {
    G.requireThat(frames.length===1||frames.length===3,'Choose one zero image or three images of the same mount.');
    const observations=frames.map((img,i)=>({...G.measure(img),axis:[0,30,-25][i]}));
    const model=G.fit(observations,frames.length===1);
    return {observations,model};
  }
  function simulate(params={}) {
    const cfg=config(params);
    const picture=(axis,seed)=>render({...cfg,angle:cfg.zero+cfg.gain*axis,seed});
    const frames=cfg.gain===1?[picture(0,1)]:[picture(0,1),picture(30,2),picture(-25,3)];
    const {observations,model}=calibrate(frames);
    const result=G.plan(model,cfg.target);
    const readings={};
    for(const [i,k] of ['old','best'].entries()) {
      const img=picture(result[k].axis,4+i);
      const obs=G.measure(img),error=G.dist(obs.end,result.goal);
      readings[k]={angle:obs.angle,end:obs.end,error,hit:error<=G.tolerance};
    }
    return {cfg,frame:frames[0],observations,model,result,readings};
  }
  return {colors,render,defaults,config,calibrate,simulate};
})(typeof module==='undefined'?Gauge:require('./measure.js'));
if(typeof module!=='undefined') module.exports=Bench;
