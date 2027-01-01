import{n,t}from"./index-C1mkPQD9.js";var e=n=>JSON.stringify(n).replaceAll(`<`,`\\u003c`);async function r(n,t){let e=await fetch(`./`+n,{signal:t,mode:`same-origin`,redirect:`error`});if(!e.ok)throw Error(`Missing project resource`);return e}async function i(n,t){let e=await(await r(n,t)).blob(),i=new FileReader;return new Promise((t,r)=>{i.onload=()=>t([n,i.result]),i.onerror=()=>r(i.error),i.readAsDataURL(e)})}async function a(n){let{code:t,css:e,names:a,terms:o}=await(await r(`offline.json`,n)).json();return{code:t,css:e,terms:o,assets:Object.fromEntries(await Promise.all(a.map(t=>i(t,n))))}}async function o(r){r.progress(`saving`,8);let{code:i,css:o,terms:s,assets:c}=await a(r.signal);r.signal.throwIfAborted(),r.progress(`saving`,78);let l=e(n(r)),u=i.replace(/<\/script/gi,`<\\/script`),d=`<!doctype html>
<html lang="${r.language}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; base-uri 'none'; form-action 'none'; style-src 'unsafe-inline'; img-src data: blob:; script-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#080b12"><title>CreaseRay · Offline project</title>
<link rel="icon" href="${c[`mark.svg`]}">
<style id="studio-css">${o}</style></head>
<body><main id="viewport" data-mode="free"><canvas id="scene" tabindex="0" data-label="canvas"></canvas></main>
<div id="ui"></div>
${t}${l}<\/script>
<script type="application/json" id="studio-assets">${e(c)}<\/script>
<script type="application/json" id="studio-notices">${e(s)}<\/script>
<script id="studio-editor">${u}<\/script></body></html>`;return{name:`creaseray-project.html`,blob:new Blob([d],{type:`text/html;charset=utf-8`})}}export{o as projectFile};