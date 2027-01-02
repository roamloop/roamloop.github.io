const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./plate--YjB8NB_.js","./three-core-BPysuBWH.js","./press-CGmuOMw9.js"])))=>i.map(i=>d[i]);
import{n as T,r as E,t as nr}from"./three-webgl-r11QDbdo.js";import{$ as ir,A as i,F as a,G as o,I as s,J as c,K as l,L as u,M as d,Qt as f,T as p,U as m,V as h,Vt as g,W as _,Xt as v,Yt as y,_ as b,_n as x,a as S,ct as C,d as w,en as e,et as t,f as D,fn as O,in as k,j as ee,k as te,l as ne,mn as re,o as ie,p as A,pn as ae,qt as oe,rn as j,rt as se,s as ce,st as le,tt as ue,u as de,x as M}from"./three-core-BPysuBWH.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var N=(e,t=0,n=1)=>Math.max(t,Math.min(n,e));function P(e,t,n){let r=t,i=-1,a=n,o=-1,s=0;for(let c=0;c<t*n;c++)if(e[c]>=128){let e=c%t,n=c/t|0;s++,r=Math.min(r,e),i=Math.max(i,e),a=Math.min(a,n),o=Math.max(o,n)}return{left:r,right:i,bottom:o,top:a,count:s,ratio:s/(t*n)}}function et(e,t){let n=0,r=0;for(;n<255;n++)if((r+=e[n])>=t)return n;return n}function tt(e,t,n,r){let i=new Float32Array(t*n);function a(e,t,n,i,a,o){for(let s=0;s<i;s++){let i=s*o,c=t=>e[i+N(t,0,n-1)*a],l=c(0)*r;for(let e=0;e<=r;e++)l+=c(e);for(let e=0;e<n;e++)t[i+e*a]=l/(r*2+1),l+=c(e+r+1)-c(e-r)}}let o=new Float32Array(t*n);for(let r=0;r<2;r++)a(r?o:e,i,t,n,1,t),a(i,o,n,t,t,1);return o}function nt({fields:e,width:t,height:n}){let r=(t,n,r,i)=>{let a=0,o=0;for(let s=0;s<t;s++){let c=n+s*r;if(e[c*4+1]>90&&e[(c+i)*4+1]>110){if(++a>=Math.max(3,Math.ceil(t*.014)))return 1;o++}else a=0}return+(o>t*.06)},i=Math.min(t-1,2),a=Math.min(n-1,2)*t;return[r(n,0,t,i),r(n,t-1,t,-i),r(t,t*(n-1),1,-a),r(t,0,1,a)]}function rt({width:e,height:t,fields:n,color:r,alpha:i,picture:a}){if(a)return r;let o=r.slice(),s=new Uint8Array(e*t),c=new Int32Array(e*t),l=0,u=0;for(let r=0;r<e*t;r++){if(n[4*r+1]<241)continue;s[r]=1;let t=r%e;(t&&n[4*r-3]<241||t+1<e&&n[4*r+5]<241||n[4*(r-e)+1]<241||n[4*(r+e)+1]<241)&&(c[u++]=r)}let d=(e,t)=>{if(s[e])return;let a=s[e]=s[t]+1,l=n[e*4+1]/255,d=N(i?1-l*4:(1-l)*1.18);for(let n=0;n<3;n++){let i=4*e+n;o[i]=Math.round(r[i]+d*(o[4*t+n]-r[i]))}a<11&&(c[u++]=e)};for(;l<u;){let n=c[l++];n%e&&d(n-1,n),n%e<e-1&&d(n+1,n),n>=e&&d(n-e,n),n<e*(t-1)&&d(n+e,n)}return o}function it(e){if(e.picture)return!0;if(e.alpha)return!1;let[t,n,,r]=nt(e);return!!(t&&n||r&&(t||n))}function at(e,t){let{width:n,height:r,fields:i,color:a}=e;if(t.length!==n*r)throw Error(`mask`);let o=new Uint8Array(t.length);for(let n=0;n<t.length;n++)o[n]=i[4*n+2],e.alpha&&(t[n]=Math.min(t[n],a[4*n+3]));if(!P(t,n,r).count)throw Error(`mask`);let s=function(e,t,n){let{width:r,height:i,color:a}=e,{mode:o,mask:s}=e.alpha?{mode:`alpha`,mask:t}:function(e,t,n,r){let i=n*r,a=0,o=0,s=0,c=0;for(let t=0;t<i;t++){let r=e[t];r>=128&&a++,r>=230&&o++,r>35&&r<220&&s++,r>=128!=(t>=n&&e[t-n]>=128)&&c++,r>=128!=(t%n!==0&&e[t-1]>=128)&&c++}let l={mode:`scene`,mask:e};if(a<i*.01||a>i*.955)return l;let u=c/Math.sqrt(a);if(s<a*.35&&o>a*.68&&u<26)return{mode:`model`,mask:e};if(!t)return l;let d=new Uint32Array(256),f=0,p=0;for(let e of t)d[e]++,f+=e,p+=e*e;let m=0,h=0,g=0,_=0;for(let e=0;e<255;e++){if(g+=d[e],_+=d[e]*e,!g||g===i)continue;let t=_/g-(f-_)/(i-g),n=g*(i-g)*t*t;n>m&&(m=n,h=e)}if(m<.68*(i*p-f*f)||!m)return l;let v=h+1;for(;v<255&&!d[v];)v++;h=(h+v)/2;let y=0,b=0,x=0,S=0,C=0;for(let r=0;r<i;r++){let i=t[r]>h;e[r]>175&&(y++,i&&b++),i&&(x++,e[r]>=128&&S++),i!==(r>=n&&t[r-n]>h)&&C++,i!==(r%n!==0&&t[r-1]>h)&&C++}if(x<i*.023||x>i*.9||y===0||b<y*.86||S<x*.265||C>16*Math.sqrt(x))return l;let w=new Uint8Array(i);for(let e=0;e<i;e++){let n=N(.5+(t[e]-h)/36);w[e]=Math.round(255*n*n*(3-2*n))}return{mode:`depth-assisted`,mask:w}}(t,n,r,i);t=s;let c=P(t,r,i),l=o===`scene`;l&&(t.fill(255),c=P(t,r,i));let{left:u,right:d,bottom:f,top:p,count:m}=c,h=(u+d+1)/(2*r)-.5,g=.5-(p+f+1)/(2*i),_=N(Math.min(r/(d-u+1),i/(f-p+1)),1,2.65),[v,y]=function(e,t,n){let r=new Float32Array(t*n),i=0;for(let i=0;i<n;i++)for(let n=0;n<t;n++){let a=n+i*t;e[a]<128||(r[a]=Math.min(n?r[a-1]+1:1,i?r[a-t]+1:1,n&&i?r[a-t-1]+1.414:2))}for(let e=n-1;e>=0;e--)for(let a=t-1;a>=0;a--){let o=a+e*t;r[o]=Math.min(r[o],a<t-1?r[o+1]+1:1,e<n-1?r[o+t]+1:1,a<t-1&&e<n-1?r[o+t+1]+1.414:2),i=Math.max(i,r[o])}return[r,Math.max(1,i)]}(t,r,i),b=new Uint32Array(256);if(n)for(let e=0;e<t.length;e++)t[e]>=128&&b[n[e]]++;let x=et(b,m*.049),S=et(b,m*.974),C=n&&S-x>5,w=new Uint8Array(r*i*4),T=Math.max(1,Math.min(y*.22,Math.min(r,i)*.033)),E=new Uint16Array(t.length),D=new Int32Array(t.length),O=0,k=0;for(let e=0;e<t.length;e++){let r=v[e],i=e*4,a=Math.sqrt(N(r/y)),o=C?N((n[e]-x)/(S-x)):a,s=C?.77*o+.23*a:a;w[i]=Math.round(255*(.075+.85*s)),w[i+1]=t[e],w[i+2]=n?n[e]:Math.round(255*a),w[i+3]=255,r>=T&&(E[e]=1,D[k++]=e)}let ee=(e,t)=>{E[e]||(E[e]=E[t]+1,w[4*e]=w[4*t],D[k++]=e)};for(;O<k;){let e=D[O++];if(E[e]>T+28)break;e%r>0&&ee(e-1,e),e%r!==r-1&&ee(e+1,e),e>=r&&ee(e-r,e),e<r*(i-1)&&ee(e+r,e)}if(C&&!l){let e=new Uint8Array(r*i);for(let t=0;t<e.length;t++)e[t]=w[t*4];let t=tt(e,r,i,Math.max(2,Math.round(T*.87)));for(let n=0;n<e.length;n++){let r=N(1.42-v[n]/(2.22*T));w[4*n]=Math.round(e[n]+r*(t[n]-e[n]))}}return l||function(e,t,n,r,i,a){let o=n*r,s=new Float32Array(o),c=new Float32Array(o);for(let t=0;t<o;t++)s[t]=c[t]=e[i*t];let l=(e,n,r)=>{t[n]&&(s[e]=Math.min(s[e],s[n]+r),c[e]=Math.max(c[e],c[n]-r))};for(let e of[1,-1])for(let r=0;r<o;r++){let i=e>0?r:o-1-r;if(!t[i])continue;let s=i%n;s-e>=0&&s-e<n&&l(i,i-e,a),l(i,i-e*n,a),s>0&&l(i,i-e*n-1,a*Math.SQRT2),s<n-1&&l(i,i-e*n+1,a*Math.SQRT2)}for(let n=0;n<o;n++)t[n]&&(e[i*n]=Math.round((s[n]+c[n])*.5))}(w,E,r,i,4,1505.28/Math.max(r,i)),{width:r,height:i,color:a,fields:w,focus:[h,g,_],picture:l,mode:o,alpha:e.alpha}}({width:n,height:r,color:a,alpha:!0},t,o);for(let e=0;e<t.length;e++)i[4*e+1]>20&&(s.fields[e*4]=i[e*4]);return{...e,fields:s.fields}}var ot={name:`CopyShader`,uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`},st=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error(`THREE.Pass: .render() must be implemented in derived pass.`)}dispose(){}},ct=new t(-1,1,1,-1,0,1),lt=new class extends ce{constructor(){super(),this.setAttribute(`position`,new p([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute(`uv`,new p([0,2,0,0,2,0],2))}},ut=class{constructor(e){this._mesh=new _(lt,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,ct)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}},dt=class extends st{constructor(e,t=`tDiffuse`){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof v?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=j.clone(e.uniforms),this.material=new v({name:e.name===void 0?`unspecified`:e.name,defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new ut(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?e.setRenderTarget(null):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil)),this._fsQuad.render(e)}dispose(){this.material.dispose(),this._fsQuad.dispose()}},en=class extends st{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let r=e.getContext(),i=e.state,a,o;i.buffers.color.setMask(!1),i.buffers.depth.setMask(!1),i.buffers.color.setLocked(!0),i.buffers.depth.setLocked(!0),this.inverse?(a=0,o=1):(a=1,o=0),i.buffers.stencil.setTest(!0),i.buffers.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),i.buffers.stencil.setFunc(r.ALWAYS,a,0xffffffff),i.buffers.stencil.setClear(o),i.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),i.buffers.color.setLocked(!1),i.buffers.depth.setLocked(!1),i.buffers.color.setMask(!0),i.buffers.depth.setMask(!0),i.buffers.stencil.setLocked(!1),i.buffers.stencil.setFunc(r.EQUAL,1,0xffffffff),i.buffers.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),i.buffers.stencil.setLocked(!0)}},tn=class extends st{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}},nn=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new O);this._width=n.width,this._height=n.height,t=new x(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:i}),t.texture.name=`EffectComposer.rt1`}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name=`EffectComposer.rt2`,this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new dt(ot),this.copyPass.material.blending=0,this.clock=new w}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let t=0,r=this.passes.length;t<r;t++){let r=this.passes[t];if(r.enabled!==!1){if(r.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(t),r.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),r.needsSwap){if(n){let t=this.renderer.getContext(),n=this.renderer.state.buffers.stencil;n.setFunc(t.NOTEQUAL,1,0xffffffff),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),n.setFunc(t.EQUAL,1,0xffffffff)}this.swapBuffers()}en!==void 0&&(r instanceof en?n=!0:r instanceof tn&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new O);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,(e=this.renderTarget1.clone()).setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,r=this._height*this._pixelRatio;this.renderTarget1.setSize(n,r),this.renderTarget2.setSize(n,r);for(let e=0;e<this.passes.length;e++)this.passes[e].setSize(n,r)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}},rn=class extends st{constructor(e,t,n=null,r=null,i=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=r,this.clearAlpha=i,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new D}render(e,t,n){let r=e.autoClear,i,a;e.autoClear=!1,this.overrideMaterial!==null&&(a=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(i=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==1&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(i),this.overrideMaterial!==null&&(this.scene.overrideMaterial=a),e.autoClear=r}},an={name:`LuminosityHighPassShader`,uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new D(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`},on=class e extends st{constructor(e,t=1,n,r){super(),this.strength=t,this.radius=n,this.threshold=r,this.resolution=e===void 0?new O(256,256):new O(e.x,e.y),this.clearColor=new D(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let a=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);this.renderTargetBright=new x(a,s,{type:i}),this.renderTargetBright.texture.name=`UnrealBloomPass.bright`,this.renderTargetBright.texture.generateMipmaps=!1;for(let e=0;e<this.nMips;e++){let t=new x(a,s,{type:i});t.texture.name=`UnrealBloomPass.h`+e,t.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(t);let n=new x(a,s,{type:i});n.texture.name=`UnrealBloomPass.v`+e,n.texture.generateMipmaps=!1,this.renderTargetsVertical.push(n),a=Math.round(a/2),s=Math.round(s/2)}let c=an;this.highPassUniforms=j.clone(c.uniforms),this.highPassUniforms.luminosityThreshold.value=r,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new v({uniforms:this.highPassUniforms,vertexShader:c.vertexShader,fragmentShader:c.fragmentShader}),this.separableBlurMaterials=[];let l=[3,5,7,9,11];a=Math.round(this.resolution.x/2),s=Math.round(this.resolution.y/2);for(let e=0;e<this.nMips;e++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(l[e])),this.separableBlurMaterials[e].uniforms.invSize.value=new O(1/a,1/s),a=Math.round(a/2),s=Math.round(s/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let u=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=u,this.bloomTintColors=[new ae(1,1,1),new ae(1,1,1),new ae(1,1,1),new ae(1,1,1),new ae(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=j.clone(ot.uniforms),this.blendMaterial=new v({uniforms:this.copyUniforms,vertexShader:ot.vertexShader,fragmentShader:ot.fragmentShader,blending:2,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new D,this._oldClearAlpha=1,this._basic=new o,this._fsQuad=new ut(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),r=Math.round(t/2);this.renderTargetBright.setSize(n,r);for(let e=0;e<this.nMips;e++)this.renderTargetsHorizontal[e].setSize(n,r),this.renderTargetsVertical[e].setSize(n,r),this.separableBlurMaterials[e].uniforms.invSize.value=new O(1/n,1/r),n=Math.round(n/2),r=Math.round(r/2)}render(t,n,r,i,a){t.getClearColor(this._oldClearColor),this._oldClearAlpha=t.getClearAlpha();let o=t.autoClear;t.autoClear=!1,t.setClearColor(this.clearColor,0),a&&t.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=r.texture,t.setRenderTarget(null),t.clear(),this._fsQuad.render(t)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,t.setRenderTarget(this.renderTargetBright),t.clear(),this._fsQuad.render(t);let s=this.renderTargetBright;for(let n=0;n<this.nMips;n++)this._fsQuad.material=this.separableBlurMaterials[n],this.separableBlurMaterials[n].uniforms.colorTexture.value=s.texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionX,t.setRenderTarget(this.renderTargetsHorizontal[n]),t.clear(),this._fsQuad.render(t),this.separableBlurMaterials[n].uniforms.colorTexture.value=this.renderTargetsHorizontal[n].texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionY,t.setRenderTarget(this.renderTargetsVertical[n]),t.clear(),this._fsQuad.render(t),s=this.renderTargetsVertical[n];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,t.setRenderTarget(this.renderTargetsHorizontal[0]),t.clear(),this._fsQuad.render(t),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,a&&t.state.buffers.stencil.setTest(!0),this.renderToScreen?t.setRenderTarget(null):t.setRenderTarget(r),this._fsQuad.render(t),t.setClearColor(this._oldClearColor,this._oldClearAlpha),t.autoClear=o}_getSeparableBlurMaterial(e){let t=[];for(let n=0;n<e;n++)t.push(.39894*Math.exp(-.5*n*n/(e*e))/e);return new v({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new O(.5,.5)},direction:{value:new O(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`#include <common>
				varying vec2 vUv;
				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {
					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;
					for( int i = 1; i < KERNEL_RADIUS; i ++ ) {
						float x = float(i);
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += (sample1 + sample2) * w;
						weightSum += 2.0 * w;
					}
					gl_FragColor = vec4(diffuseSum/weightSum, 1.0);
				}`})}_getCompositeMaterial(e){return new v({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
				void main() {
					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
				}`,fragmentShader:`varying vec2 vUv;
				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor(const in float factor) {
					float mirrorFactor = 1.2 - factor;
					return mix(factor, mirrorFactor, bloomRadius);
				}

				void main() {
					gl_FragColor = bloomStrength * ( lerpBloomFactor(bloomFactors[0]) * vec4(bloomTintColors[0], 1.0) * texture2D(blurTexture1, vUv) +
						lerpBloomFactor(bloomFactors[1]) * vec4(bloomTintColors[1], 1.0) * texture2D(blurTexture2, vUv) +
						lerpBloomFactor(bloomFactors[2]) * vec4(bloomTintColors[2], 1.0) * texture2D(blurTexture3, vUv) +
						lerpBloomFactor(bloomFactors[3]) * vec4(bloomTintColors[3], 1.0) * texture2D(blurTexture4, vUv) +
						lerpBloomFactor(bloomFactors[4]) * vec4(bloomTintColors[4], 1.0) * texture2D(blurTexture5, vUv) );
				}`})}};on.BlurDirectionX=new O(1,0),on.BlurDirectionY=new O(0,1);var sn={name:`OutputShader`,uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`},cn=class extends st{constructor(){super(),this.uniforms=j.clone(sn.uniforms),this.material=new g({name:sn.name,uniforms:this.uniforms,vertexShader:sn.vertexShader,fragmentShader:sn.fragmentShader}),this._fsQuad=new ut(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},A.getTransfer(this._outputColorSpace)===`srgb`&&(this.material.defines.SRGB_TRANSFER=``),this._toneMapping===1?this.material.defines.LINEAR_TONE_MAPPING=``:this._toneMapping===2?this.material.defines.REINHARD_TONE_MAPPING=``:this._toneMapping===3?this.material.defines.CINEON_TONE_MAPPING=``:this._toneMapping===4?this.material.defines.ACES_FILMIC_TONE_MAPPING=``:this._toneMapping===6?this.material.defines.AGX_TONE_MAPPING=``:this._toneMapping===7?this.material.defines.NEUTRAL_TONE_MAPPING=``:this._toneMapping===5&&(this.material.defines.CUSTOM_TONE_MAPPING=``),this.material.needsUpdate=!0),this.renderToScreen===!0?e.setRenderTarget(null):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil)),this._fsQuad.render(e)}dispose(){this.material.dispose(),this._fsQuad.dispose()}},ln={night:{sky:[329751,3422564],fog:2432585,shell:2502720,trim:4479091,led:7468287,room:157837,glass:1057080,light:0xffdfc9,sun:0xffede0,rim:6872831,ground:9347518,exposure:1,sheen:.83,id:0},dusk:{sky:[3751282,0xffb998],fog:0xad7480,shell:0xb3a199,trim:6443356,led:0xffd8b2,room:6643043,glass:3813955,light:0xffe0b0,sun:0xffceb2,rim:8630783,ground:0xdeb29e,exposure:.98,sheen:.38,id:1},gallery:{sky:[9150126,0xf2efe4],fog:0xd3d2cc,shell:0xd6d5cf,trim:7303277,led:0xfdf4db,room:9869715,glass:4542554,light:0xfff6d3,sun:0xfff4de,rim:0xf7fcff,ground:0xc2bcbc,exposure:.94,sheen:.18,id:2}};function un(e,t,n,r=``){let i=n+r;return e.customProgramCacheKey=()=>i,e.onBeforeCompile=e=>{Object.assign(e.uniforms,t),e.vertexShader=`varying vec2 vPanel; varying vec3 vLocal;
`+e.vertexShader.replace(`#include <uv_vertex>`,`#include <uv_vertex>
vPanel=uv;vLocal=position;`),e.fragmentShader=e.fragmentShader.replace(`#include <shadowmap_pars_fragment>`,`
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  // The return and the sill are close receivers. On the recessed face
  // integrate a much wider light source, without a hard centre sample.
  float lightArea(float radius, float core){
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec3 p=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
      if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
      float theta=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec2 disk=vec2(cos(theta),sin(theta))*radius;
      float visibility=0.;
      for(int i=0;i<24;i++){
        vec2 off=disk*vec2(.75,1.)*sqrt((float(i)+.5)/24.);
        visibility+=texture2DCompare(directionalShadowMap[0],p.xy+off,p.z-.00043);
        disk=mat2(-.737369,.67549,-.67549,-.737369)*disk;
      }
      if(core==0.)return visibility/24.;
      return mix(visibility/24.,getShadowMask(),core);
    #else
      return 1.;
    #endif
  }
  float lightArea(float radius){return lightArea(radius,.09);}
`).replace(`void main() {`,`varying vec2 vPanel; varying vec3 vLocal;
`+r+`
void main() {`).replace(`#include <opaque_fragment>`,n+`
#include <opaque_fragment>
gl_FragColor.a=glow;`)},e}var dn=`
  float grit(vec2 v){
    vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  float veins(vec2 p){
    vec2 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);
    return mix(mix(grit(i),grit(i+vec2(1.,0.)),v.x),
               mix(grit(i+vec2(0.,1.)),grit(i+vec2(1.)),v.x),v.y);
  }
  float formed(vec2 p){
    vec2 sz=vec2(1.43,1.152),band=p/sz;
    vec2 tile=fract(band);
    vec2 mm=min(tile,1.-tile)*sz;
    float seam=min(mm.x,mm.y);
    float a=min(.028,max(fwidth(p.x),fwidth(p.y)));
    float groove=1.-smoothstep(.003,.009+a,seam);
    float lip=1.-smoothstep(.0,.009+a,abs(seam-.014));
    float r=length(mm-vec2(.194,.176));
    float tie=1.-smoothstep(.012,.019+a,r);
    float edge=1.-smoothstep(.0,.009+a,abs(r-.022));
    float grain=veins(p*78.)-.5;
    float stain=veins(p*vec2(13.8,2.54))-.5;
    float run=veins(p*vec2(2.38,1.1))-.5;
    float pinhole=smoothstep(.794,.91,grain+.5);
    return 1.+.094*(grit(floor(band))-.5)+.108*run+.078*stain+
            (.19*grain-.16*pinhole)*(1.-smoothstep(.006,.023,a))
            +.087*lip-.32*groove-.49*tie+.075*edge;
  }
`,er=dn+`
  uniform float clockPhase,stageStyle,hasImage,surfaceMode,physical,water,photoShadow;
  uniform sampler2D plate,coverage;
  uniform mat4 worldToRelief;
  uniform vec2 reliefSize;
  uniform vec2 triads;
  uniform vec3 tint;
  // Triads are masked at pixel frequencies higher than the screen footprint.
  vec3 lattice(vec2 vUv){
    // 5 mm packages, 32 packages per display module. Preserve only
    // the seams that can actually be sampled at this camera distance.
    vec2 pitch=triads;
    vec2 footprint=fwidth(vUv)*pitch;
    vec2 point=fract(vUv*pitch);
    float lod=1.-smoothstep(.17,.58,max(footprint.x,footprint.y));
    float gap=smoothstep(.062,.156,min(point.y,1.-point.y))*smoothstep(.029,.086,min(point.x,1.-point.x));
    vec3 centre=vec3(.208,.50,.792);
    vec3 chip=1.-smoothstep(vec3(.079),vec3(.134),abs(point.xxx-centre));
    // Each colour die occupies about a fifth of a package. Separate its
    // light from the very dark resin, then integrate below Nyquist.
    vec3 rgb=mix(vec3(1.),chip*4.58+.013,1.-smoothstep(.115,.33,footprint.x));
    vec2 cells=vUv*pitch/32.;
    vec2 footprintModule=max(vec2(.0001),footprint/32.);
    vec2 edge=abs(fract(cells+.5)-.5);
    vec2 joint=(1.-smoothstep(vec2(.002),.009+.54*footprintModule,edge));
    joint*=1.-smoothstep(vec2(.11),vec2(.41),footprintModule);
    float seam=1.-.055*max(joint.x,joint.y);
    return seam*mix(vec3(1.),(rgb*gap+.0016)*1.43,lod);
  }
  float flow(vec2 p,float t){
    vec2 a=vec2(sin(p.y*.93+t),cos(p.x*.86-t));
    vec2 b=vec2(sin(dot(p,vec2(.58,1.36))-t),cos(dot(p,vec2(-1.31,.87))+t));
    vec2 c=p+a*.83+b*.32;
    float f=sin(c.x)+sin(c.y*1.26)+sin(c.x*.84+c.y*.92+t);
    return (.018/(.016+f*f));
  }
`,tr=Object.freeze({panelWidth:6800,height:3850,pitch:5});function n(e){let{panelWidth:t,height:n,pitch:r}=tr,i=(e.manual?e.yaw:0)*Math.PI/180;return{left:t,right:t,height:n,bend:e.angle-180,eye:[Math.round(15600*Math.sin(i)),Math.round(-1780+e.pitch*1e3),Math.round(15600*Math.cos(i))],pixels:[t/r,t/r,n/r],gap:[0,0]}}function rr(e,t,n){let r=t<.5?(t*2-1)*e.left:(t*2-1)*e.right,i=e.bend*Math.PI/360;return[r*Math.cos(i),e.height*(.5-n),Math.abs(r)*Math.sin(i)]}function r(e,t){let[n,r,i]=e.eye,[a,o,s]=t,c=e.bend*Math.PI/360,l=a*i-s*n<0?-1:1,u=Math.tan(c)*l,d=(i-u*n)/(i-s+u*(a-n));return[.5+.5*((n+(a-n)*d)/Math.cos(c))/(l<0?e.left:e.right),.5-(r+(o-r)*d)/e.height]}var ar=.8;function or(e){let t=Math.min(3.57,7.26/e);return{width:t*e,height:t,y:-.29}}function sr(e,t,n){let{width:r,height:i,y:a}=or(t),o=a+n.y,s=i*n.scale/2,c=[-.5,0,.5].map(e=>({x:n.x+e*r*n.scale,top:o+s,bottom:o-s}));return cr({...e,height:e.height*ar},c,.127)}function cr(e,t,n=.096){if(!t.length)return[1,0,0];let[r,i,a]=function(e){let[t,n,r]=e.eye,i=(i,a)=>{let[o,s,c]=rr(e,i,a),l=r/(r-c);return[(t+(o-t)*l)/1e3,(n+(s-n)*l)/1e3]},a=e=>{let[t,n]=i(e,0);return{x:t,top:n,bottom:i(e,1)[1]}};return[a(0),a(.5),a(1)]}(e),o=1/0,s=-1/0;for(let{x:e}of t)o=Math.min(o,e),s=Math.max(s,e);function c(e){let c=r.x+n-e*o,l=a.x-n-e*s;if(c>l)return null;let u=Math.max(c,Math.min(l,0)),d=-1/0,f=1/0;for(let{x:o,top:s,bottom:c}of t){let t=o*e+u,l=t<0?r:a,p=t/l.x,m=i.bottom+(l.bottom-i.bottom)*p+n,h=i.top+(l.top-i.top)*p-n;if(d=Math.max(d,m-e*c),(f=Math.min(f,h-e*s))<d)return null}return[e,u,Math.max(d,Math.min(f,0))]}let l=c(1);if(l)return l;let u=0,d=1;for(let e=0;e<17;e++){let e=(u+d)/2;c(e)?u=e:d=e}return c(u)}function lr(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new ce,l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let e in d.morphAttributes){if(!i.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;o[e]===void 0&&(o[e]=[]),o[e].push(d.morphAttributes[e])}if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=ur(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=ur(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}return c}function ur(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new ie(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var{sin:dr,cos:ei,abs:ti,max:ni,min:ri,PI:ii}=Math,F=tr.panelWidth/1e3,ai=tr.height/1e3,oi=1.54,si=F+.18,I=ai*.5;function ci(e){let t=(180-e)*ii/360,n=.56*t;return function(e,r,i=0){let a=ti(e),o=ri(t,a/.56),s=e<0?-1:1,c=ni(0,a-n);return[s*(.56*dr(o)+c*ei(t)),r,-(.56*(1-ei(o))+c*dr(t))+i]}}function li(e,t=.32,n=.41){return new c({color:e,metalness:t,roughness:n,side:2})}function ui(e,t=64){let n=[],r=[],i=[];for(let a=0;a<e.length;a++)for(let o=0;o<=t;o++){n.push(...e[a](o/t)),r.push(o/t,a/(e.length-1));let s=a*(t+1)+o,c=s+t+1;o<t&&a+1<e.length&&i.push(s,s+1,c,c,s+1,c+1)}let a=new ce;return a.setAttribute(`position`,new p(n,3)),a.setAttribute(`uv`,new p(r,2)),a.setIndex(i),a.computeVertexNormals(),a}function di(e){let t=new Set,n=new Set;e.traverse(e=>{e.material&&t.add(e.material),e.geometry&&n.add(e.geometry)}),n.forEach(e=>e.dispose()),t.forEach(e=>{e.userData.localMap&&e.map.dispose(),e.dispose()}),e.removeFromParent()}var ea=`
 float glow=0.;
 float scuff=fract(sin(dot(floor(vLocal.xy*vec2(155.,520.)),vec2(34.2,27.6)))*3671.45);
 float plate=1.-smoothstep(.002,.007,abs(fract(vPanel.x*16.+.5)-.5));
 outgoingLight *= (1.-.37*plate)*(.945+scuff*.11)*mix(.24,1.,lightArea(.0046));
`;function ta(e,t,n,r,i=!1){let{source:a,background:s}=r,c=new te,l=ci(t),u=new Map,d=(e,t,n)=>l(e*(i?.806:1),t,n),f=un(li(e.shell,e.sheen,e.id?.82:.38),{},e.id?`
 float glow=0.;
 vec2 section=vec2(vPanel.x*13.96-.22,vLocal.y+.41);
 float sun=smoothstep(.11,.86,vPanel.x);
 float rake=.32+.39*sun+.13*max(.0,sin(section.x*1.55));
 outgoingLight*=formed(section)*mix(.26,1.,lightArea(.0046));
 outgoingLight*=mix(vec3(.52,.61,.77),vec3(1.31,1.017,.876),rake);
`:ea,e.id?dn:``),p=un(li(e.trim,.68,.27),{},ea),h=un(li(1119777,.43,.31),{},ea),g=un(li(e.id?0xd5b599:0x9ab8c4,.49,.42),{},ea),v=new o({color:new D(e.led).multiplyScalar(2.46),side:2}),y=new o({color:new D(e.light).multiplyScalar(3.95),side:2}),b=new o({color:new D(3,.025,.008),side:2}),x={value:new D(e.led)},C=a.name===`silk`||a.name===`iris`?2:0,{color:w,data:T}=a.layers[C],E=r.root.children[C],{width:k,height:ee}=E.geometry.parameters,ne={value:new m},re={value:0};c.userData.physical=re;let ie={physical:re,water:r.water,plate:{value:s?.texture||w},hasImage:{value:+!!s},photoShadow:{value:s?1:a.photo?.72:0},clockPhase:n,stageStyle:{value:e.id},tint:x,worldToRelief:ne,reliefSize:{value:new O(k,ee)},subject:{value:w},coverage:{value:T}},A=e=>Math.round(1e3*e/tr.pitch),ae=A(F*2*(i?.806:1));function oe(t,n,r){let i={...ie,surfaceMode:{value:t},triads:{value:new O(n,r)}};return un(li(e.room,t?.23:.05,t?.43:.64),i,`
  vec2 p=vPanel;
  vec2 q=p*2.-1.;
  float ph=clockPhase;
  float topGlow=smoothstep(.06,1.,p.y);
  float seam=exp(-abs(q.x)*40.);
  vec2 r=vec2(13.*p.x,3.8*p.y);
  float lightpool=exp(-1.27*q.x*q.x-.95*(q.y-.17)*(q.y-.17));
  float rays=.6*sin(r.x*4.+q.y*2.+sin(r.x*3.+ph))+.25*cos(r.x*8.+q.y*3.+ph);
  vec3 c;
  if(stageStyle<.5){
    c=mix(vec3(.001,.023,.10),vec3(.003,.31,.58),topGlow);
    c+=vec3(.002,.185,.34)*lightpool+vec3(.06,.14,.17)*max(-.36,rays)*topGlow;
    c+=vec3(.07,.16,.22)*pow(topGlow,4.);
    c+=water*vec3(.035,.135,.155)*flow(r*2.35,ph)*(.09+.57*pow(abs(q.y),3.));
    c+=water*vec3(.011,.065,.08)*flow(r*4.3+1.,ph);
  }else if(stageStyle<1.5){
    vec2 slab=vec2(13.6*(p.x-.5)+.318,3.85*p.y+.327);
    c=mix(vec3(.047,.046,.073),vec3(.25,.249,.31),topGlow);
    float grazing=smoothstep(-.13,.12,q.y+q.x*1.48-.27);
    float wash=exp(-4.7*(1.-p.y));
    c+=vec3(.48,.209,.094)*grazing*(.23+.47*wash);
    c+=vec3(.34,.249,.193)*wash+.19*vec3(.43,.584,.79)*lightpool;
    c*=formed(slab);
  }else{
    c=mix(vec3(.25,.26,.25),vec3(.9,.9,.82),p.y);
    c+=.16*lightpool-.08*abs(q.x);
  }
  if(hasImage>.5){
    vec2 texSize=vec2(textureSize(plate,0));
    float coc=max(.0,log2(max(texSize.x,texSize.y)/175.));
    vec4 img=textureLod(plate,p*.94+.03,coc);
    vec4 distant=textureLod(plate,p*.94+.03,coc+1.72);
    img=mix(img,distant,.31);
    // Keep a trace of the original surroundings in the unmasked areas.
    // Desaturate the cabinet wash so it doesn't stain hair or foliage.
    float luma=dot(c,vec3(.2126,.7152,.0722));
    vec3 wash=mix(c,vec3(luma),.4);
    c=mix(wash,img.rgb*1.15+vec3(.012,.018,.025),img.a*.809);
  }
  float door=smoothstep(0.,.145,min(p.x,1.-p.x))*smoothstep(0.,.18,min(p.y,1.-p.y));
  c*=mix(.53,1.,door)*(1.-.12*seam)*(q.x>0.?1.:.81);
  if(surfaceMode>.5){
    float wash=smoothstep(.12,1.,p.y);
    c=mix(tint*.07,tint*.58+vec3(.08),wash);
    c+=tint*.16*water*flow(r*1.5,ph);
  }
  bool plaza=stageStyle>.5&&stageStyle<1.5;
  bool back=surfaceMode<.5;
  float radius=mix(plaza?.032:.025,.052,photoShadow);
  float visibility=back?lightArea(radius,0.):lightArea(.0052);
  if(plaza){
    if(surfaceMode>.5)c*=formed(vec2(13.6*p.x,1.54*p.y))*.77;
    // Broad occlusion near the subject complements the directional
    // shadow. The emitter is the moving mesh in the current scene.
    vec3 s=(worldToRelief*vec4(vLocal,1.)).xyz;
    vec2 st=s.xy/reliefSize+.5;
    float occ=textureLod(coverage,st,6.).g;
    float valid=step(max(abs(st.x-.5),abs(st.y-.5)),.5);
    c*=1.-occ*valid*mix(.31,.08,photoShadow)*exp(-abs(s.z)*.22)*(1.-physical);
  }
  vec3 dark=plaza?vec3(.108,.127,.179):vec3(.105,.17,.245);
  // The photographic backdrop already carries the original lighting.
  // A low-contrast penumbra avoids a second cutout behind the subject.
  if(back)dark=mix(dark,vec3(1.),plaza?.39:.27);
  dark=mix(dark,vec3(.784,.806,.842),photoShadow);
  c*=mix(dark,vec3(1.),visibility);
  outgoingLight=(c+outgoingLight*.076)*mix(lattice(p),vec3(1.),physical);
  // Broad optical bloom is for the blended display. Once the emitters
  // are resolved, the same blur would fill the black potting compound.
  vec2 footprint=fwidth(p)*triads;
  float glow=.66*mix(.014,1.,smoothstep(.145,.54,max(footprint.x,footprint.y)));
`,er)}let j=oe(0,ae,A(ai)),se=oe(1,ae,A(oi)),ce=oe(1,A(oi),A(ai)),le=un(li(e.glass,.76,.16),ie,`
 // The ray behind each pane hits a side, ceiling or back wall of a
 // shallow room. Interior features move more slowly than the mullions.
 vec2 f=vec2(24.,8.)*vPanel;
 vec2 w=fract(f),roomId=floor(f);
 float room=cell(roomId);
 float bayGroup=cell(vec2(floor(roomId.x/3.),roomId.y));
 float row=cell(vec2(roomId.y,8.17));
 vec3 view=normalize(vLocal-cameraPosition);
 vec3 face=normalize(cross(dFdx(vLocal),dFdy(vLocal)));
 vec3 along=normalize(cross(vec3(0.,1.,0.),face));
 vec2 ray=vec2(dot(view,along)*1.89,view.y)/max(.18,abs(dot(view,face)));
 vec2 box=(step(vec2(.0),ray)-w)/(ray+.00001);
 float through=max(.0,min(.91,min(box.x,box.y)));
 vec2 hit=w+through*ray;
 float side=step(box.x,min(box.y,.91));
 float overhead=step(box.y,min(box.x,.91))*step(.0,ray.y);
 float bright=cell(vec2(floor(roomId.x/3.),roomId.y));
 float occupied=smoothstep(.45,.67,bright)*(.46+.54*room);
 vec3 tungsten=mix(vec3(.14,.39,.51),vec3(.94,.55,.29),smoothstep(.27,.58,row+room*.23));
 float shade=mix(.46,1.,hit.y);
 vec3 office=vec3(.007,.013,.021)+occupied*tungsten*(.07+.12*room)*shade;
 office*=1.-.36*side;
 float endwall=smoothstep(.905,.91,through);
 float blind=step(.62,room)*endwall;
 office*=1.-blind*.39*(.48+.52*cos(hit.y*54.));
 float post=1.-smoothstep(.07,.13,abs(hit.x-.55));
 office*=1.-endwall*.43*post;
 float strip=(1.-smoothstep(.014,.046,abs(through-.37)))*smoothstep(.03,.22,hit.x)*smoothstep(.05,.23,1.-hit.x);
 office+=overhead*occupied*tungsten*(.09+.91*strip);
 float transom=smoothstep(.74,.76,w.y)*(1.-smoothstep(.84,.86,w.y));
 float bay=1.-smoothstep(.23,.38,abs(w.x-.5));
 office+=tungsten*(.01+occupied*1.18)*transom*bay*(.17+.49*room);
 office+=tungsten*.31*occupied*pow(w.y,3.);
 // A few shops sit behind the dark upper offices. Counters, chairs
 // and pendant lights move on separate depth planes behind the glazing.
 if(stageStyle<1.5&&roomId.y<7.){
   float block=floor(f.x/4.);
   float shop=cell(vec2(block+4.,roomId.y+30.23));
   float lit=smoothstep(.38,.83,shop);
   if(roomId.y==5.)lit=.22+.64*step(6.,f.x)*step(f.x,18.);
   if(roomId.y==6.)lit*=.58;
   vec3 warm=vec3(.96,.438,.153);
   vec2 wall=vec2(f.x,w.y)+ray*.57;
   vec2 front=vec2(f.x,w.y)+ray*.18;
   float z=fract(.5*wall.x+row)-.5;
   float lineAA=min(.5,fwidth(wall.x)*1.5);
   float timber=.75+.25*smoothstep(.012,.081+lineAA,abs(fract(wall.x*2.4+row)-.5));
   float pool=exp(-6.*z*z-3.*(wall.y-.45)*(wall.y-.45));
   float inRoom=smoothstep(.02,.12,wall.y)*(1.-smoothstep(.84,.89,wall.y));
   vec3 interior=warm*(.074+.37*pool)*inRoom*timber;
   float bulb=.49+.18*shop;
   float stem=1.-smoothstep(.001,.019+lineAA*.23,abs(z));
   float cord=stem*smoothstep(bulb-.04,bulb,wall.y);
   float spot=exp(-132.*z*z-450.*(wall.y-bulb)*(wall.y-bulb));
   interior*=1.-.8*cord;
   interior+=vec3(1.,.69,.44)*spot*.99;
   float tabletop=.16+.13*row;
   vec2 seat=vec2(fract(front.x*.75+row)-.5,front.y-tabletop);
   float chair=(1.-smoothstep(.129,.169,abs(seat.x)))*(1.-smoothstep(.072,.081,seat.y));
   float counter=1.-smoothstep(-.014,.002,seat.y);
   interior*=1.-.83*max(counter,chair);
   float horizon=1.-smoothstep(.005,.021,abs(seat.y));
   float pelmet=1.-smoothstep(.008,.037,abs(wall.y-.775));
   interior+=warm*(.19*horizon+.41*pelmet);
   float stanchion=1.-smoothstep(.028,.056,abs(fract(front.x*.33)-.33));
   interior*=1.-.9*stanchion;
   office=office*mix(1.,.57,lit)+interior*lit*.62;
 }
 office*=smoothstep(.0,.13,min(w.x,1.-w.x))*.46+.54;
 office*=smoothstep(.0,.12,min(w.y,1.-w.y))*.6+.4;
 // Broad coloured reflections travel from pane to pane with the lens.
 vec3 r=reflect(view,face);
 float streaks=.5+.5*sin(5.*vLocal.x+5.5*r.x+2.8*sin(vLocal.x*1.91)+room*.5);
 float gem=cell(floor(vec2(17.*r.x,8.*r.y)+f*vec2(.87,1.57)));
 float fuzz=smoothstep(.68,.91,gem);
 vec3 cityLight=mix(vec3(.007,.021,.047),vec3(.023,.087,.136),streaks);
 cityLight+=mix(vec3(.012,.054,.118),vec3(.139,.034,.051),row)*fuzz*.42;
 float upper=pow(vPanel.y,6.);
 float spill=smoothstep(.01,.35,1.-w.y);
 // Broad spill from the display's principal layer. Project the current
 // physical pose into the glass and sample a rough mip of its light.
 vec3 onSign=vec3(vLocal.x*.98+r.x*.82,-1.97+8.7*(1.-vPanel.y),.13);
 vec2 uv=.5+(worldToRelief*vec4(onSign,1.)).xy/reliefSize;
 uv+=vec2(.025,.036)*(room-.5);
 float a=textureLod(coverage,uv,5.7).g;
 vec2 edge=abs(uv-.5);
 float field=1.-smoothstep(.45,.54,max(edge.x,edge.y));
 vec3 refl=textureLod(subject,uv,5.7).rgb*a*field;
 vec3 c=cityLight*.39+office*(.73+.69*bayGroup);
 if(roomId.y>6.5&&roomId.x<10.)c+=vec3(.54,.217,.057)*smoothstep(.24,.58,bayGroup)*(.16+.22*room);
 c+=(tint*(.029+.084*streaks)+refl*.345*(.4+.5*streaks))*(.21+.79*spill)*upper;
 c+=tint*(.027+.032*room)*(1.-smoothstep(.0,.05,abs(w.y-.82)))*upper;
 float frame=smoothstep(.018,.043,min(w.x,1.-w.x))*smoothstep(.02,.036,min(w.y,1.-w.y));
 outgoingLight=outgoingLight*.42+c*frame*(stageStyle>1.5?.55:1.);
 float glow=.6;
`,`
 uniform float clockPhase,stageStyle;
 uniform vec3 tint;
 uniform sampler2D subject,coverage;
 uniform mat4 worldToRelief;
 uniform vec2 reliefSize;
 float cell(vec2 p){return fract(sin(dot(p,vec2(12.27,171.3)))*3383.794);}
`);function ue(e,t){u.has(e)||u.set(e,[]),u.get(e).push(t)}function de(e,t,n=-si,r=si,i=80){ue(e,ui(t.map(([e,t])=>i=>d(n+(r-n)*i,e,t)),i))}function M(e,t,n,r,i,a,o){de(e,[[t,r],[n,r]],i,a,o)}function N(e,t,n,r,i=.17,a=.022){de(e,[[t,r-i],[t,r-a],[t+.4*a,r-.24*a],[t+a,r],[n-a,r],[n-.4*a,r-.24*a],[n,r-a],[n,r-i]])}M(j,-I,I,-1.54,-F,F,100),de(se,[[I,-1.54],[I,.008]],-F,F),de(se,[[-I,.008],[-I,-1.54]],-F,F);for(let e of[-1,1]){let t=e*F;ue(ce,ui([e=>d(t,-I,-1.54+e*oi),e=>d(t,I,-1.54+e*oi)],2)),M(p,-I-.16,I+.16,.04,Math.min(t,si*e),Math.max(t,si*e),1),M(v,-I,I,.043,t-.009,t+.009,1),ue(f,ui([t=>d(e*si,-I-.29,-1.85+t*1.92),t=>d(e*si,I+.34,-1.85+t*1.92)],2))}for(let e of[-1,1]){let t=I*e,n=(n,r,i,a)=>M(n,Math.min(t+e*r,t+e*i),Math.max(t+e*r,t+e*i),a);n(v,.001,.029,.018),n(h,.029,.061,.016),N(p,Math.min(t+e*.06,t+e*.187),Math.max(t+e*.06,t+e*.187),.105,.28,.024),n(g,.065,.08,.108),n(h,.186,.222,.042)}if(e.id!==2){let t=I+.43,n=i?.83:1,r=(e,r,i,a,o,s,c)=>function(e,t,n,r,i,a,o){ue(e,new S(i,a,o).translate(t,n,r))}(e,r*n,t+i,a-2.61,o*n,s,c);r(f,-.67,.195,0,2.64,.584,.93),r(p,-.67,.493,0,2.72,.045,1.01),r(h,-.79,.229,.47,1.97,.36,.018);for(let e=0;e<6;e++)r(p,-.79,.097+e*.053,.497,1.93,.022,.025);r(h,-1.21,.572,0,1.04,.13,.53),r(f,-1.21,.653,0,1.18,.031,.63);for(let e=0;e<9;e++)r(p,.22+.241*e,.192,-1.19,.017,.518,.019);r(g,1.18,.45,-1.19,1.953,.022,.025),r(p,1.18,.311,-1.19,1.953,.02,.017),r(h,-1.59,.74,0,.024,.31,.024),e.id===0&&r(b,-1.59,.918,0,.047,.042,.047)}N(f,I+.205,I+.344,.145,1.89,.028),N(p,I+.335,I+.4,.265,2.07,.014),M(h,I+.394,I+.427,.2),M(f,I+.414,I+.5,-.025),N(f,-I-.55,-I-.21,.14,1.82,.047),M(p,-I-.48,-I-.468,.145),M(v,-I-.535,-I-.516,.114),N(h,-I-.72,-I-.55,.01,1.12,.018);let P=-I-.65;M(le,P-8.8,P,-.282,-si+.04,si-.04);for(let e=0;e<8;e++){let t=P-1.1*e-.01;N(f,t-.114,t-.002,-.14,.23,.013),M(p,t-.07,t-.062,-.13)}for(let e=-12;e<=12;e++){let t=e*(si-.06)/12,n=e===0?.055:.016;M(h,P-8.8,P,-.18,t-n,t+n,1),M(p,P-8.8,P,-.161,t-n,t-n+.013,1)}for(let e=-10;e<=10;e++){let t=.65*e;M(h,P+.141,P+.179,.148,t-.096,t+.096,1),M(y,P+.145,P+.163,.15,t-.032,t+.032,1),e%2==0&&(M(p,P+.192,P+.217,.151,t-.023,t+.023,1),M(g,P+.212,P+.217,.153,t-.023,t+.023,1))}for(let[e,t]of u){let n=new _(t.length===1?t[0]:lr(t),e);t.length>1&&t.forEach(e=>e.dispose()),(e===le||e===j||e===se||e===ce)&&(n.onBeforeRender=()=>ne.value.copy(E.matrixWorld).invert()),n.receiveShadow=!0,n.name=e===j?`LED • L / R`:e===se||e===ce?`Alcove`:e===le?`Curtain`:`Cabinet`,c.add(n)}return c}function na(e){return()=>(e=1664525*e+0x3c6ef35f>>>0)/4294967296}function ra(e,t,n=!1){let r=document.createElement(`canvas`);r.width=n?1024:168,r.height=n?180:640;let i=r.getContext(`2d`),a=!n&&e.length===2;if(i.fillStyle=a?`#151119`:`#0b101e`,i.fillRect(0,0,r.width,r.height),i.lineWidth=n?6:4,i.strokeStyle=t,a){i.beginPath(),i.roundRect(12,10,144,620,61),i.stroke();for(let e of[60,320,580])i.beginPath(),i.arc(84,e,6,0,Math.PI*2),i.stroke()}else if(n){i.fillStyle=t;for(let e of[28,696])i.fillRect(e,86,300,6);i.beginPath(),i.moveTo(21,15),i.lineTo(1005,15),i.moveTo(21,164),i.lineTo(1005,164),i.stroke()}else i.strokeRect(7,7,r.width-14,r.height-14);if(i.fillStyle=t,i.textAlign=`center`,i.textBaseline=`middle`,n)i.font=`bold 98px system-ui, sans-serif`,i.fillText(e,512,96);else{i.font=`800 111px system-ui, sans-serif`;for(let t=0;t<e.length;t++)i.fillText(e[t],84,a?200+249*t:640*(t+.5)/e.length)}let o=new ne(r);return o.colorSpace=oe,o}function ia(){let e=na(1591),t=[];for(let n=0;n<122;n++){let r=n%7,i=.009+.071*e()**3,a=[-3.2,3.65,2.82,-1.6,.4,2.12,-2.31][r];a+=(e()+e()-1)*(r===5?.72:1.25);let o=.08+.09*e(),s=r===5?1.65+e()*.66:-.41-1.06*e();t.push({phase:e(),rate:n%4==0?2:1,x:a,z:s,drift:o,size:i,cluster:r})}let n=new v({transparent:!0,depthWrite:!1,vertexShader:`
     varying vec3 N;
     varying vec3 V;
     void main(){
       vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);
       gl_Position=projectionMatrix*p;
       N=normalize(normalMatrix*mat3(instanceMatrix)*normal);
       V=normalize(-p.xyz);
     }
   `,fragmentShader:`
    varying vec3 N;
    varying vec3 V;
    void main(){
     vec3 n=normalize(N);
     // Two normalized vectors may round to a dot just above one at
     // normal incidence. A negative base poisons the entire bloom pyramid.
     float f=pow(1.-clamp(dot(normalize(V),n),0.,1.),1.3);
     float large=pow(max(0.,dot(n,normalize(vec3(-.4,.55,.41)))),32.);
     float pin=pow(max(0.,dot(n,normalize(vec3(.42,.53,.58)))),90.);
     float bounce=pow(max(0.,dot(n,normalize(vec3(.3,-.68,.43)))),13.);
     vec3 color=vec3(.059,.239,.315)+vec3(.26,.78,1.06)*f;
     color+=vec3(.62,.93,1.)*(large*2.58+pin*3.52)+vec3(.22,.75,1.)*bounce;
     float opacity=clamp(.11+f*.98+1.7*large+pin+.63*bounce,.05,.96);
     gl_FragColor=vec4(color,opacity);
    }
   `}),r=new d(new f(1,16,12),n,t.length);r.frustumCulled=!1;let i=new ir;return{mesh:r,update:function(e,{mouth:n,eye:a,jamb:o}){r.count=0;for(let s of t){let t=s.cluster===5,c=(e*s.rate+s.phase)%1,l=(c*2-1)*Math.PI,u=t?n.y+1.72*c:-1.82+3.65*c,d=s.drift*Math.sin(l*2+s.phase*14),f=t?n.x+.17+(.218+s.x-2.05)*c+d*.64:s.x+d+.122*Math.cos(l),p=(t?n.z+.1+(s.z-2.05)*c:s.z)+Math.sin(l)*.13,m=o.y/o.x*Math.sign(f*a.z-p*a.x),g=(a.z-m*a.x)/(a.z-p+m*(f-a.x));if(g<=0)continue;let _=o.x-Math.abs(a.x+g*(f-a.x)),v=ai/2-Math.abs(a.y+g*(u-a.y)),y=h.smoothstep(Math.min(_,v)-g*s.size,.14,.34)*s.size*(t?.9:.85)*Math.min(1,c*8,(1-c)*7);y<.001||(i.position.set(f,u,p),i.scale.set(y,y*(.96+.12*Math.sin(l*3)),y),i.updateMatrix(),r.setMatrixAt(r.count++,i.matrix))}r.instanceMatrix.needsUpdate=!0},dispose(){r.geometry.dispose(),n.dispose(),r.dispose()}}}var aa=`
uniform sampler2D src;
uniform vec2 dir;
void main(){
  vec2 c=texture2D(src,st).rg;
  float z=0., sum=0.;
  for(int i=-4; i<=4; ++i){
    float k=float(i);
    vec2 v=texture2D(src,st+dir*k).rg;
    float delta=abs(v.x-c.x);
    float w=exp(-.16*k*k - delta*delta*185.) * (1.-.97*abs(v.y-c.y));
    sum+=w; z+=v.x*w;
  }
  gl_FragColor=vec4(z/sum,c.y,0.,1.);
}`,oa=e=>`./`+e,sa=new e,ca={silk:[`silk-back`,`silk-tail`,`silk`,`silk-fin`],iris:[`iris-outer`,`iris-middle`,`iris`,`iris-heart`],frame:[`frame-body`,`frame`]};function la(e,t){return t&&(e.colorSpace=oe),e.anisotropy=4,e.wrapS=e.wrapT=de,e}function ua(e,t,n,r){let i=new b(e,t,n,C,k);return i.flipY=!0,i.generateMipmaps=!0,i.minFilter=s,i.magFilter=a,i.needsUpdate=!0,la(i,r)}async function da(e){let t=await Promise.all(ca[e].map(async e=>{let[t,n]=await Promise.all([e+`.webp`,e+`-da.png`].map(e=>sa.loadAsync(oa(`art/`+e))));return{color:la(t,!0),data:la(n,!1)}}));return{name:e,layers:t,aspect:t[0].color.image.width/t[0].color.image.height}}function eo(e){e?.layers.forEach(({color:e,data:t})=>{e.dispose(),t.dispose()})}var to=`
  #include <displacementmap_vertex>
  vPaper=vec2(.5);
  vGround=uv;
  vField=texture2D(displacementMap,uv).r;
  // A travelling bending wave along the caudal peduncle. The same field
  // drives the shadow camera so the fin never leaves its contact shadow.
  float sweep=1.-smoothstep(.0,.51,uv.x);
  float lobe=smoothstep(.42,.59,uv.y)-.5;
  float wave=sin(uTime*2.-uv.x*8.+lobe*.83);
  transformed.z+=sweep*(wave*.62-.82-.44*cos(uTime))*uTail;
  transformed.x+=uTail*(cos(uTime*2.-uv.x*8.)-.55)*.08*sweep;
  transformed.y+=uTail*sweep*(sin(uTime*2.-uv.x*9.+.8)*.17+lobe*.23*sin(3.*uTime-uv.x*7.));
  // The pelvic fin trails under the curved sill. Move its wet end behind
  // the actual extrusion, independently of the pectoral fin in front.
  if(uRear>.5){
    float pelvic=smoothstep(.106,.229,.5-uv.y)*(1.-smoothstep(.52,.65,uv.x))*smoothstep(.235,.31,uv.x);
    vec3 p=(modelMatrix*vec4(transformed,1.)).xyz;
    float trim=abs(p.x)*uJamb.y/uJamb.x+.13;
    p.z=mix(p.z,trim-.464,pelvic);
    p.y-=pelvic*(.248+.152*cos(uTime*2.-uv.x*4.));
    transformed=(inverse(modelMatrix)*vec4(p,1.)).xyz;
  }
  float fan=smoothstep(.27,.74,1.-uv.y);
  transformed.z+=uFin*fan*.278*sin(uTime*2.+uv.x*4.);
  transformed.y+=uFin*fan*.104*sin(uTime*2.-uv.x*3.);
  // Keep the upper lip on the snout. The lower jaw eases open from a
  // hinge in the cheek and settles when the fish turns towards the lens.
  float breath=(.5-.5*cos(3.*uTime-.22))*(.69+.31*cos(uTime));
  float jaw=uv.y-.49;
  float lip=uFace*smoothstep(.783,.867,uv.x)*exp(-162.*jaw*jaw);
  float lower=1.-smoothstep(-.028,.017,jaw);
  transformed.xy-=lip*lower*breath*vec2(.011,.048);
  vec2 eyeDistance=(uv-vec2(.7346,.56045))*vec2(10.,6.67);
  float pupil=1.-smoothstep(.15,.36,length(eyeDistance));
  transformed.xy+=uFace*pupil*vec2(.014*sin(uTime-.65),.007*cos(2.*uTime));
  vVolume=(modelMatrix*vec4(transformed,1.)).xyz;
  #if defined(CR_PICTURE)
  if(uWrap.x>0.){
    // Single continuous relief for vistas and for the "Use full photo"
    // option. Vertices around the perimeter always stay behind the sill.
    float s=(uv.x*2.-1.)*uWrap.x;
    float phi=min(uWrap.y,abs(s)/.56);
    float run=max(0.,abs(s)-.56*uWrap.y);
    float x=sign(s)*(.56*sin(phi)+run*cos(uWrap.y));
    float z=-.56*(1.-cos(phi))-run*sin(uWrap.y)-.42;
    bool plate=uLip<1.9;
    vec3 wall=vec3(x,(uv.y-.5)*(plate?${(ai*ar).toFixed(2)}:${ai.toFixed(2)}),z);
    vec3 designEye=plate?uEye:vec3(0.,-1.78,15.6);
    float projection=1.-z/designEye.z;
    vec2 projected=designEye.xy+(wall.xy-designEye.xy)/projection;
    if(plate) projected=(projected-uFit.yz)/uFit.x;
    vec2 st=(projected-uLayout.xy)/vec2(uLayout.w*uWrap.z,uLayout.w)/uWrap.w+.5;
    vPaper=st;
    vGround=clamp(st,.0,1.);
    vField=texture2D(displacementMap,vGround).r;
    float margin=min(min(uv.y,1.-uv.y),min(uv.x,1.-uv.x));
    float border=smoothstep(0.,.18,margin);
    float edge=max(abs(st.x-.5),abs(st.y-.5));
    float lift=displacementScale*(vField-.48)*.47+.14+.36*uLayout.z;
    lift*=border*(1.-smoothstep(.43,.615,edge));
    vec3 point=wall+(designEye-wall)*(lift/(designEye.z-z));
    transformed=(inverse(modelMatrix)*vec4(point,1.)).xyz;
    #ifdef USE_MAP
      vMapUv=vGround;
    #endif
    #ifdef USE_NORMALMAP
      vNormalMapUv=vGround;
    #endif
    #ifdef USE_AOMAP
      vAoMapUv=vGround;
    #endif
  }
  #else
  bool plate=uLip<1.9;
  #ifdef CR_CONTACTS
    vPaper=vec2(1.);
  #endif
  if(plate||dot(uEdge,vec4(1.))>.5){
    vec3 p=vVolume;
    float z=uEye.z;
    float t=(z-p.z)/z;
    vec2 q=uEye.xy+(p.xy-uEye.xy)/t;
    #ifdef CR_CONTACTS
      // Only the cropped edge curls into the wall. Pulling a narrow crop
      // out to a distant jamb turns hair into stripes.
      vec4 margin=vec4(uv.x,1.-uv.x,uv.y,1.-uv.y);
      // Sample the matte along the cut, averaging a few neighbouring rows
      // so an isolated strand cannot pull the rest of the outline inwards.
      float wide=smoothstep(.75,1.16,uWrap.z);
      float edgeX=step(.5,uv.x);
      float support=smoothstep(.025,.61,textureLod(alphaMap,vec2(edgeX,uv.y),5.).g);
      float taper=mix(.074,.195,wide);
      float arc=.003+support*taper*pow(abs(uv.y-.475)*1.9,2.);
      float cut=min(margin.x+1.-uEdge.x,margin.y+1.-uEdge.y)-arc;
      float crown=margin.w+1.-uEdge.w-.012-.112*pow(abs(uv.x-.5)*2.,2.);
      vPaper.y=smoothstep(.0,.026,min(cut,crown));
      float side=1.-smoothstep(-.006,mix(.082,.162,wide),cut);
      // A shallow return gives the shoulder a rounded silhouette at the
      // largest orbit. Keep its tip local even with a very narrow lens.
      float shoulder=1.-smoothstep(.016,mix(.152,.269,wide),cut);
      q.y-=mix(.125,.218,wide)*side*smoothstep(.57,.856,uv.y);
      float curveY=uv.y-mix(.537,.422,wide);
      q.x+=(uEdge.y-uEdge.x)*shoulder*(.148+.136*cos(curveY*9.15));
      float top=1.-smoothstep(.0,.132,crown);
      // At an oblique eye the cropped shoulder may reach the end of
      // a wall. Turn that margin under the metal side, without pulling
      // any part of a narrow composition toward the post.
      if(!plate && wide>0.){
        float dir=sign(q.x);
        float az=uEye.x+(dir*uJamb.x-uEye.x)*z/(z-uJamb.y);
        float room=dir*(az-q.x);
        float atSide=dir<0.?uEdge.x:uEdge.y;
        float affected=wide*atSide*(1.-smoothstep(.12,.36,cut));
        side=max(side,affected*(1.-smoothstep(.0,.35,room)));
        vPaper.y*=1.-affected*(1.-smoothstep(.0,.068,room));
      }
    #endif
    // Fit *before* curling into the recess. Otherwise a shoulder aimed
    // at a distant part of the original wall can end up behind the new one.
    if(plate) q=q*uFit.x+uFit.yz;
    float slope=(uJamb.y+.012)/uJamb.x*sign(q.x);
    float denom=max(1.,z+slope*(q.x-uEye.x));
    float face=(z-slope*uEye.x)/denom;
    float reach=face+.58/denom;
    #ifdef CR_CONTACTS
      float rail=uEye.y+(-uLip-uEye.y)/reach;
      float heel=(1.-smoothstep(.0,.173,uv.y))*uEdge.z;
      if(plate) q.y=mix(q.y,min(q.y,rail-.08),heel);
      else q.y+=heel*clamp(rail-.10-q.y,-.54,0.);
      float bottom=(1.-smoothstep(.0,.43,q.y-rail))*uEdge.z;
      float roll=max(max(bottom,heel),max(top,side));
      vPaper.x=1.-.48*smoothstep(.32,1.,roll);
      t=mix(t,reach,roll);
    #endif
    if (plate) {
      // Keep intact contours ahead of the solid wall or lip. Travel only
      // along the design ray, preserving the shape measured by the probe.
      vec2 onFace=uEye.xy+face*(q-uEye.xy);
      float head=smoothstep(uLip-.30,uLip-.095,onFace.y);
      float flank=smoothstep(uJamb.x-.47,uJamb.x-.15,abs(onFace.x));
      float base=smoothstep(uLip-.25,uLip-.055,-onFace.y)*(1.-uEdge.z)*(1.-uRear);
      float rim=max(max(head,flank),base);
      t=min(t,face+mix(.91,-.59,rim)/denom);
    }
    p=uEye+t*vec3(q-uEye.xy,-z);
    transformed=(inverse(modelMatrix)*vec4(p,1.)).xyz;
    if(plate)vVolume=p;
  }
  #endif
`;function no(e,t,n,r,i){let a={uWrap:t.wrap,uLayout:t.layout,uEye:t.eye,uEdge:t.edge,uJamb:t.jamb,uLip:t.lip,uFit:t.placement,uField:{value:t.depth.texture},uTime:t.clock,uTexel:{value:1/r},uCliff:{value:n?.155:.235},uMultisample:t.multisample,uFace:{value:t.face},uTail:{value:t.tail},uFin:{value:t.fin},uRear:{value:t.rear},uWater:t.water,uDirect:{value:n?.71:.77}};n&&(e.defines={...e.defines,[t.full?`CR_PICTURE`:`CR_CONTACTS`]:1},i&&!t.full&&(e.defines.CR_SOFT=1)),e.customProgramCacheKey=()=>i?`relief.2`:`caster.2`,e.onBeforeCompile=e=>{Object.assign(e.uniforms,a);let t=`uniform vec4 uWrap; uniform vec4 uLayout; varying vec2 vPaper, vGround; varying float vField; varying vec3 vVolume;
`;e.vertexShader=t+`#ifdef CR_CONTACTS
uniform sampler2D alphaMap;
#endif
`+`uniform vec3 uEye;uniform vec3 uFit;uniform vec4 uEdge;uniform vec2 uJamb;uniform float uLip,uTime,uTail,uFin,uFace,uRear;
`+e.vertexShader.replace(`#include <displacementmap_vertex>`,to),e.fragmentShader=t+`uniform sampler2D uField; uniform bool uMultisample; uniform float uTexel,uCliff,uDirect,uTime,uWater,uFace;
`+e.fragmentShader.replace(`#include <alphatest_fragment>`,`
  #ifdef CR_CONTACTS
    diffuseColor.a*=vPaper.y;
  #endif
  #ifdef CR_SOFT
    // Blend only through the matte's narrow transition.
    // Coverage below one byte should never write to the depth buffer.
    float coverage=clamp((diffuseColor.a-.014)*1.033,0.,1.);
    if(coverage<=.004)discard;
  #elif defined(ALPHA_TO_COVERAGE)
    // Center four-sample edge coverage on the exact shadow threshold.
    // The non-MSAA physical projection keeps the original hard cut.
    float halfWidth=uMultisample?clamp(fwidth(diffuseColor.a)*.62,.025,.5):.00001;
    float coverage=smoothstep(alphaTest-halfWidth,alphaTest+halfWidth,diffuseColor.a);
    if(coverage<=0.)discard;
  #else
    #include <alphatest_fragment>
  #endif
  vec2 dx=vec2(uTexel,0.),dy=dx.yx;
  vec2 dz=vec2(texture2D(uField,vGround+dx).r-texture2D(uField,vGround-dx).r,
               texture2D(uField,vGround+dy).r-texture2D(uField,vGround-dy).r);
  float actual=texture2D(uField,vGround).r;
  if(uWrap.x<=0. && length(dz)>uCliff && abs(actual-vField)>uCliff*.21) discard;
`),i&&(e.fragmentShader=e.fragmentShader.replace(`#include <map_fragment>`,`
          #include <map_fragment>
          // The separate green mask carries coverage in both render paths.
          // Transparent PNGs would otherwise multiply it by itself here.
          diffuseColor.a=opacity;
          #ifdef CR_PICTURE
          if(uWrap.x>0.){
            // Fill beyond the safe picture rectangle with defocused edge
            // colours. The original stays inside at its natural aspect.
            vec2 distance=abs(vPaper-.5);
            float border=length(pow(2.*distance,vec2(2.)));
            float edge=smoothstep(.82,1.01,border);
            // Fold the low frequencies back from the perimeter. A
            // clamped column here produced streaks across tall portraits.
            vec2 haze=.5+vec2(.418,.346)*sin((vPaper-.5)*vec2(3.03,2.36));
            vec3 sides=textureLod(map,haze,7.32).rgb;
            float surround=smoothstep(.46,1.35,max(distance.x,distance.y));
            sides=mix(sides*.39,vec3(.019,.045,.062),.32+.54*surround);
            diffuseColor.rgb=mix(diffuseColor.rgb,sides,edge);
          }
          #endif
        `).replace(`#include <normal_fragment_maps>`,T.normal_fragment_maps.replaceAll(`vNormalMapUv ).xyz`,`vNormalMapUv ).gba`)).replace(`#include <opaque_fragment>`,`
          vec3 lens=normalize(vViewPosition);
          float grazing=pow(1.-clamp(dot(lens,normal),.0,1.),2.4);
          float softbox=pow(max(dot(normal,normalize(lens+vec3(-.68,.88,.24))),0.),42.);
          outgoingLight=outgoingLight*.48 + diffuseColor.rgb*(uDirect-.054)*(.83+.17*texture2D(aoMap,vGround).r);
          outgoingLight+=vec3(.042,.125,.18)*grazing+vec3(.116,.158,.18)*softbox;
          #ifdef CR_CONTACTS
            outgoingLight*=vPaper.x;
          #endif
          if(uWater>.5){
            // The part of the body still inside the tank picks up the
            // blue bounce. Caustics travel through world space over folds.
            float immersed=1.-smoothstep(-.78,1.9,vVolume.z);
            vec2 cell=vVolume.xy*vec2(4.1,4.9)+vVolume.z*vec2(1.13,.72);
            vec2 tide=cell+vec2(cos(cell.y*.8+uTime),sin(cell.x*.73-uTime));
            float wave=sin(tide.x+.27*tide.y)+.68*cos(tide.y+.52*tide.x-uTime)+.36*cos(2.11*tide.y+uTime);
            float caustic=.027/(.032+wave*wave);
            float glint=pow(max(0.,dot(normal,normalize(vec3(.61*sin(uTime),.62,.79)))),10.);
            outgoingLight*=mix(vec3(1.),vec3(.66,.83,.98),immersed);
            outgoingLight+=immersed*vec3(.002,.008,.024);
            outgoingLight+=vec3(.075,.148,.19)*caustic*(.054+.42*immersed+.33*glint);
            outgoingLight+=vec3(.089,.069,.036)*glint;
          }
          if(uFace>.5){
            // The reflected light bank slides across the cornea as the
            // eye turns. Keep the dark pupil clear of the body's sheen.
            vec2 iris=(vGround-vec2(.7346,.56045))/vec2(.0294,.04575);
            float dome=1.-smoothstep(.77,1.,length(iris));
            vec2 sight=normalize(cameraPosition-vVolume).xy;
            vec2 catchlight=iris-vec2(-.136,.43)-sight*vec2(.48,.27);
            catchlight.y+=.41*catchlight.x*catchlight.x-.19*catchlight.x;
            float gleam=exp(-dot(catchlight*catchlight,vec2(30.,116.)));
            vec3 eye=diffuseColor.rgb*.84+vec3(1.28,1.55,1.72)*gleam;
            outgoingLight=mix(outgoingLight,eye,dome);
          }
          #include <opaque_fragment>
          #if defined(ALPHA_TO_COVERAGE) || defined(CR_SOFT)
            gl_FragColor.a=coverage;
          #else
            gl_FragColor.a=.38;
          #endif
        `))}}var ro=`modulepreload`,io={},ao={},oo=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},so=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=function(e,t){return new URL(e,t).href}(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=i.pathname.endsWith(`.css`);return oo(io,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?ao[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:ro,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete ao[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(ao[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},{min:co,max:lo,atan:uo,PI:es,sin:ts,cos:ns}=Math,rs={stage:`night`,angle:90,relief:1,breakout:1,scale:1,x:0,y:0,yaw:0,pitch:0,zoom:1,manual:!1,background:!0,whole:!1},is=(e,t,n=1)=>e.manual?e.yaw:-14.4*(n<.82?.76:1)*Math.cos(t*es*2+.25);function as(e,t){let n=e.getContext(`webgl2`,{antialias:!1,alpha:!1,powerPreference:`high-performance`,preserveDrawingBuffer:!0});if(!n)throw Error(`webgl2`);let r=new E({canvas:e,context:n,alpha:!1,preserveDrawingBuffer:!0});r.shadowMap.enabled=!0,r.shadowMap.type=2,r.toneMapping=4,r.outputColorSpace=oe;let s=new y,d=new ue(38,1,.15,190),p=r.extensions.has(`EXT_color_buffer_float`)||r.extensions.has(`EXT_color_buffer_half_float`),m=new nn(r,new x(1,1,{type:p?i:k,samples:t?0:Math.min(4,n.getParameter(n.MAX_SAMPLES))})),h=new on(new O(1,1),.55,.35,.78);h.materialHighPassFilter.fragmentShader=h.materialHighPassFilter.fragmentShader.replace(`texel, alpha`,`texel, texel.a * alpha`);let g=new cn;g.material.fragmentShader=g.material.fragmentShader.replace(`gl_FragColor = texture2D( tDiffuse, vUv );`,`
    gl_FragColor = texture2D( tDiffuse, vUv );
    vec2 corner=vUv-.5;
    gl_FragColor.rgb*=1.-.385*dot(corner,corner);
    gl_FragColor.a=1.;
 `),m.addPass(new rn(s,d)),p&&m.addPass(h),m.addPass(g);let b={value:0},C=function(e){let t=new ut,n=new Map,r=e.extensions.has(`EXT_color_buffer_float`)||e.extensions.has(`EXT_color_buffer_half_float`);function o(e,t,n=!1){return new x(e,t,{depthBuffer:!1,stencilBuffer:!1,type:n&&r?i:k,minFilter:a,magFilter:a})}function s(r,i,a){let o=n.get(r);if(!o){let e=Object.fromEntries(Object.keys(i).map(e=>[e,{value:null}]));o=new v({vertexShader:`
varying vec2 st;
void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,fragmentShader:`varying vec2 st;
`+r,uniforms:e,depthTest:!1,depthWrite:!1,toneMapped:!1}),n.set(r,o)}for(let[e,t]of Object.entries(i))o.uniforms[e].value=t;t.material=o,e.setRenderTarget(a),t.render(e);for(let e of Object.keys(i))o.uniforms[e].value=null;return a}let c=[];function l(e,t,n){return c[e]?c[e].setSize(t,n):c[e]=o(t,n),c[e]}return{relief:function(t,n){let{width:r,height:i}=t.image,a=Math.min(1,(n?512:896)/Math.max(r,i)),c=Math.max(2,Math.round(r*a)),l=Math.max(2,Math.round(i*a)),u=e.getRenderTarget(),d=s(aa,{src:t,dir:new O(1/c,0)},o(c,l,!0)),f=s(aa,{src:d.texture,dir:new O(0,1/l)},o(c,l,!0)),p=s(`
uniform sampler2D src;
uniform vec2 pixel;
float z(vec2 xy){ return texture2D(src,st+xy*pixel).r; }
void main(){
  float h=z(vec2(0.)),l=z(vec2(-1,0)),r=z(vec2(1,0));
  float t=z(vec2(0,1)),b=z(vec2(0,-1));
  float tl=z(vec2(-1,1)),tr=z(vec2(1,1)),bl=z(vec2(-1,-1)),br=z(vec2(1,-1));
  vec2 grad=vec2(tr+2.*r+br-tl-2.*l-bl,tl+2.*t+tr-bl-2.*b-br);
  vec3 n=normalize(vec3(-grad*10.,1.));
  float cavity=max(0.,(l+r+t+b)*.25-h)*21.;
  cavity+=max(0.,(z(vec2(-5,0))+z(vec2(5,0))+z(vec2(0,5))+z(vec2(0,-5)))*.25-h)*8.;
  // One texture shared by AO (.r) and tangent-space normals (.gba).
  gl_FragColor=vec4(1.-min(.82,cavity),n*.5+.5);
}`,{src:f.texture,pixel:new O(1/c,1/l)},o(c,l));return e.setRenderTarget(u),d.dispose(),{depth:f,surface:p}},inpaint:function(t,n){let r=e.getRenderTarget(),{width:i,height:a}=t.image,c=Math.max(2,Math.round(i*.5)),d=Math.max(2,Math.round(a*.5)),f=0,p=o(c,d);p.texture.generateMipmaps=!0,p.texture.minFilter=u;let m=function(){let t=e.getContext(),n=t.getExtension(`EXT_disjoint_timer_query_webgl2`);if(!n||t.getQuery(n.TIME_ELAPSED_EXT,t.CURRENT_QUERY))return()=>{};let r=t.createQuery(),i=performance.now();return r?(t.beginQuery(n.TIME_ELAPSED_EXT,r),()=>{function e(){if(t.isContextLost())return;if(t.getParameter(n.GPU_DISJOINT_EXT)||performance.now()-i>1e4){t.deleteQuery(r);return}if(!t.getQueryParameter(r,t.QUERY_RESULT_AVAILABLE)){requestAnimationFrame(e);return}let a=t.getQueryParameter(r,t.QUERY_RESULT)/1e6;t.deleteQuery(r),a>0&&performance.measure(`creaseray-inpaint-gpu`,{start:i,duration:a})}t.endQuery(n.TIME_ELAPSED_EXT),requestAnimationFrame(e)}):()=>{}}();try{let e=[s(`
uniform sampler2D rgb,mask;
uniform vec2 stepPx;
void main(){
  // Dilate the hole, not the cutout color. This excludes fringe pixels
  // before the background pyramid propagates a single sample.
  float a=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
    a=max(a,texture2D(mask,st+vec2(i,j)*stepPx).g);
  // Reject the footprint of fine partially covered hairs too. The
  // original colour texture is reserved for the background pyramid.
  a=max(a,textureLod(mask,st,3.).g);
  float known=1.-smoothstep(.005,.124,a);
  gl_FragColor=vec4(texture2D(rgb,st).rgb*known,known);
}`,{rgb:t,mask:n,stepPx:new O(1.55/c,1.55/d)},l(f++,c,d))];for(;c>1||d>1;){c=Math.ceil(c/4),d=Math.ceil(d/4);let t=new O(.25/c,.25/d);e.push(s(`
uniform sampler2D src;
uniform vec2 delta;
void main(){
  vec2 d=delta;
  vec4 v=texture2D(src,st+d)+texture2D(src,st-d)
        +texture2D(src,st+d*vec2(-1.,1.))+texture2D(src,st+d*vec2(1.,-1.));
  gl_FragColor=v/max(1.,v.a);
}`,{src:e.at(-1).texture,delta:t},l(f++,c,d)))}let r=e.pop();for(;e.length;){let t=e.pop(),n=e.length?l(f++,t.width,t.height):p;r=s(`
uniform sampler2D src,coarse;
void main(){
  vec4 known=texture2D(src,st);
  gl_FragColor=known+(1.-known.a)*texture2D(coarse,st);
}`,{src:t.texture,coarse:r.texture},n)}return p}catch(e){throw p.dispose(),e}finally{m(),e.setRenderTarget(r)}},dispose(){t.dispose(),c.forEach(e=>e.dispose()),n.forEach(e=>e.dispose())}}}(r),w=function(e,t){let n=new M(0xffefe0,.38),r=new M(9236223,.34),i=new ee(0xeaf3ff,9675706,1.16);n.castShadow=!0,n.shadow.mapSize.set(2048,2048),Object.assign(n.shadow.camera,{left:-7.2,right:7.2,bottom:-5.4,top:5.4,near:.2,far:30}),n.shadow.camera.updateProjectionMatrix(),n.shadow.bias=-36e-5,n.shadow.normalBias=.008,n.shadow.radius=3.5,n.target.position.set(0,0,-.54),r.position.set(-3,2,-5),e.add(n,n.target,r,i);let a=new nr(t),s,c;return{stage:function(l){c=l.id===1,n.color.set(l.sun),r.color.set(l.rim),i.groundColor.set(l.ground),i.intensity=l.id===0?1.12:l.id===1?1.75:2.05,t.toneMappingExposure=l.exposure;let u=new y;u.background=new D(l.sky[1]).multiplyScalar(.65);let d=new se(1,1);function f(e,t,n,r,i,a,s){let c=new _(d,new o({color:new D(a).multiplyScalar(s),side:2}));c.position.set(e,t,n),c.scale.set(r,i,1),c.lookAt(0,0,0),u.add(c)}f(0,5,0,10,9,l.sky[0],1.75),f(1,1,-4,8,3.5,l.led,1.2),f(-4,1,0,1,7,l.led,3.5),f(3,2,1,1.25,6,l.light,2.75),f(0,-2,4,6,.65,l.id===0?0xbc2452:l.sky[1],1.8),f(0,5,4,7,.38,l.light,5);let p=a.fromScene(u,.025,.1,30,{size:64});e.environment=p.texture,e.environmentIntensity=.65,s?.dispose(),s=p,d.dispose(),u.children.forEach(e=>e.material.dispose())},animate:function(e,t){t?n.position.set(1.61*Math.cos(e)+.48*Math.sin(e),1.25+.143*Math.cos(e),10.9):c?n.position.set(-.87*Math.cos(e)+.23*Math.sin(e),.54+.17*Math.cos(e),10.85):n.position.set(2.6*Math.cos(e)+.81*Math.sin(e),1.89+.32*Math.cos(e),9),n.intensity=.38+.038*Math.sin(e-.3),r.intensity=.36+.055*Math.cos(e)},dispose(){s?.dispose(),a.dispose(),n.shadow.dispose()}}}(s,r),T=ia();s.add(T.mesh);let ne=function(e,t,n,r){let a=r?i:k,s=new x(1,1,{type:a}),c=new x(1,1,{type:a,depthBuffer:!1}),l=new O(1,1),u=new ut(new v({uniforms:{tex:{value:s.texture},aperture:{value:l}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
    uniform sampler2D tex;
    uniform vec2 aperture;
    varying vec2 v;
    void main(){
      vec3 c=vec3(0.);
      float total=0.;
      for(int i=0;i<16;i++){
        float a=float(i)*2.399963;
        vec2 o=vec2(cos(a),sin(a))*sqrt((float(i)+.2)/16.);
        vec3 point=texture2D(tex,v+o*aperture).rgb;
        float weight=1.+.62*dot(point,vec3(.3,.57,.13));
        c+=point*weight;total+=weight;
      }
      gl_FragColor=vec4(c/total,.85);
    }
   `,depthTest:!1,depthWrite:!1})),d;return{stage:function(e){d&&di(d),d=function(e){let t=na(e.id===1?19128:3756),n=new y,r=new _(new f(130,40,22),new v({side:1,depthWrite:!1,uniforms:{horizon:{value:new D(e.sky[1])},zenith:{value:new D(e.sky[0])},stageStyle:{value:e.id}},vertexShader:`varying vec3 ray;void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 ray;
 uniform vec3 horizon,zenith;
 uniform float stageStyle;
 void main(){
   vec3 dir=normalize(ray);
   float x=dir.x,y=dir.y;
   float v=1.-smoothstep(-.26,.84,y);
   vec3 c=mix(zenith,horizon,pow(v,1.58));
   float warm=exp(-dot(dir.xy-vec2(-.29,.23),dir.xy-vec2(-.29,.23))*7.);
   c+=warm*(stageStyle<.5?vec3(.037,.003,.032):vec3(.26,.136,.062));
   gl_FragColor=vec4(c,0.);
 }
`}));if(r.renderOrder=-20,n.add(r),e.id===2)return n;let i=[],a=[];function s(e,n,r,o,s){let c=new S(o,n+24,s);c.translate(e,(n-24)/2,r),i.push(c),t()>.26&&(i.push(new S(o*.56,.84,s*.53).translate(e-.21,n+.415,r-.03)),t()>.36&&(i.push(new S(.036,2.4,.036).translate(e+.4,n+1.59,r)),a.push(new S(.074,.082,.074).translate(e+.4,n+2.8,r))))}for(let e=0;e<4;e++)for(let n=-10;n<=10;n++){let r=3+t()*3.8;s(7*n+t()*1.3,t()*6+e*3.6+(Math.abs(n)>=2?t()*9:-4),-15-e*10-t()*3,r,4+t()*3)}s(-9.9,2.35,-9.1,4.25,4),s(10.8,3.84,-10.2,5.1,4),s(-13.6,7.38,-6.6,4.35,4),s(12.16,1.82,-3.75,5.2,5),s(15,e.id?5.05:12.75,-16,4,6),s(-16,15,-19,6,7),s(-7.1,e.id?6.15:12.6,-19.85,4.78,5.13),s(7.4,e.id?8.21:14.65,-22.1,5.6,6.27),s(3.35,e.id?4.15:6.47,-19.35,2.73,5.38),s(-1.16,8.83,-26.9,3.86,4.37);let c=new v({uniforms:{fogTone:{value:new D(e.fog)},stageStyle:{value:e.id}},vertexShader:`varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec3 p,n;
 uniform float stageStyle;
 uniform vec3 fogTone;
 float random(vec2 v){return fract(sin(dot(v,vec2(133.7,19.36)))*5367.54);}
 void main(){
   float day=stageStyle<.5?0.:1.;
   float front=abs(n.z);
   float id=floor(mix(p.x,p.z,front)*2.);
   float signId=random(vec2(id,25.4));
   float col=mix(p.z,p.x,front);
   float pane=.275+signId*.18;
   float floorH=.65+.32*signId;
   vec2 tile=vec2(col/pane,p.y/floorH+.14);
   vec2 q=fract(tile),d=abs(q-.5);
   vec2 grid=floor(tile);
   float seed=random(grid+vec2(id,71.3));
   float floorId=random(vec2(grid.y,id));
   float floorBank=random(vec2(floor(grid.x/4.),grid.y+id));
   float light=step(.63+floorId*.28-floorBank*.29,seed);
   float service=step(.77,random(vec2(floor(grid.y/2.),id+12.3)));
   float blinds=step(.45,floorBank)*step(.56,seed);
   vec3 unlit=vec3(.008,.013,.029);
   vec3 base=mix(unlit,vec3(.14,.14,.17),day);
   base*=.24+.68*signId;
   float wall=step(.47,abs(n.y));
   vec3 win=mix(vec3(.017,.047,.086),vec3(.155,.124,.15),day);
   win*=.12+.72*floorId+.06*seed;
   vec3 tungsten=mix(vec3(.29,.485,.679),vec3(1.2,.66,.28),step(.43,floorId));
   float blind=step(.66+.19*seed,q.y);
   win+=vec3(.09,.18,.27)*.29*smoothstep(-.5,6.,p.y)*(.31+.4*sin(col*.94+floorId));
   win*=1.-.19*blinds*step(.4,fract(8.*q.y));
   win+=tungsten*(.018+.22*seed*seed)*light*(.15+.85*smoothstep(.3,.9,q.y));
   win+=tungsten*light*blind*(.215+seed*.29)*step(.23,q.x);
   win+=tungsten*step(.94,seed)*step(.75,floorId)*1.28;
   vec2 margin=vec2(.34+.105*signId,.215+.162*signId);
   float mask=(1.-smoothstep(margin.x,margin.x+.036,d.x))*(1.-smoothstep(margin.y,margin.y+.03,d.y));
   float column=step(.085,fract(col/(pane*7.)));
   float beams=step(.032,fract((p.y+.096)/3.88));
   float arch=step(.55,signId);
   mask*=1.-service*(1.-step(.8,q.y));
   float slab=1.-smoothstep(.008,.053,abs(q.y-.14));
   vec3 c=mix(base,win,mask*column*beams*(1.-wall));
   c+=vec3(.073,.062,.047)*slab*arch*(.22+floorBank);
   c+=vec3(.065,.034,.012)*service*slab*step(.4,seed);
   if(day<.5){
     // Pooled light at the mounting rails plus a narrow reflection
     // broken up by mullions and individual units of tinted glass.
     vec2 near=vec2(abs(p.x)-9.43,p.y+.35);
     vec3 neon=p.x>0.?vec3(.83,.065,.029):vec3(.98,.012,.126);
     if(p.x<0.)near.x+=1.49;
     float spread=exp(-abs(near.x)*1.48-max(0.,abs(near.y)-1.)*1.9-abs(p.z+8.08)*.79);
     float flare=exp(-9.*abs(near.x+.37+.14*floorId)-.33*abs(near.y));
     float blue=exp(-.92*abs(abs(p.x)-10.18)-.76*abs(p.y+1.76)-abs(p.z+8.)*.91);
     c+=(neon*(.237*spread+.51*flare*mask*column)+vec3(.01,.046,.23)*blue)*(.29+.75*seed);
   }else{
     // The west-facing return catches the last light above the plaza.
     float sun=smoothstep(.3,7.,p.y+.38*p.x+1.5)*(1.-front);
     c+=sun*vec3(.41,.146,.051)*(.32+.51*mask);
   }
   c+=vec3(.04,.052,.065)*step(.979,q.y)*step(.6,signId);
   c*=.62+.38*front;
   float fog=smoothstep(9.,73.,length(cameraPosition-p));
   gl_FragColor=vec4(mix(c,fogTone,fog*.76),.65);
 }
`});n.add(new _(lr(i),c)),n.add(new _(lr(a),new o({color:new D(5,.013,.005)}))),i.concat(a).forEach(e=>e.dispose());let l=[],u=[],d=[],p=(e,t,n,r,i,a,o,s=0)=>{let c=new S(i,a,o);s&&c.rotateZ(s),e.push(c.translate(t,n,r))};for(let t=0;t<9;t++){let n=-4.8+t*.96,r=e.id===0?8.14:8.38,i=t%2?1:-1;p(l,r,n,-7.87,1.46,.093,.59),p(u,r,n+.047,-7.56,1.47,.024,.04);for(let e of[-.68,0,.68])p(l,r+e,n+.21,-7.56,.025,.42,.027);p(u,r,n+.404,-7.56,1.39,.022,.033),t<8&&(p(l,r,n+.49,-7.88,1.5,.079,.23,i*.689),p(u,r,n+.83,-7.78,1.5,.029,.022,i*.689)),(t===2||t===5||t===8)&&p(d,r+.378,n-.071,-7.73,.45,.027,.049)}for(let e of[7.52,8.85])p(l,e,-.9,-7.59,.06,7.87,.07);for(let e=0;e<12;e++){let t=-11.82+e*.35;p(l,t,-2.35,-7.01,.078,9.23,.2),p(u,t+.038,-2.35,-6.91,.017,9.23,.06)}for(let e of[-4.89,-2.53,.48,2.36])p(l,-9.87,e,-6.99,4.3,.186,.59),p(u,-9.87,e+.083,-6.69,4.31,.042,.05),p(d,-9.6,e-.105,-6.82,3.21,.018,.025);if(e.id===1){for(let e=0;e<13;e++)p(u,13.23+e*.298,1.8,-12.96,.08,6.3,.32);for(let e=0;e<9;e++){let t=10.18+e*.616;p(l,t,-1.32,-1.15,.083,6.28,.28),p(u,t-.039,-1.32,-1,.031,6.28,.062)}for(let e=0;e<3;e++)p(u,-9.93,2.16+e*.254,-6.95,4.29,.081,.41)}for(let[t,r]of[[l,e.id?[.067,.061,.084]:[.005,.009,.017]],[u,e.id?[.52,.266,.18]:[.095,.115,.155]],[d,[1.74,.802,.323]]]){let e=new o({color:new D(...r)});n.add(new _(lr(t),e)),t.forEach(e=>e.dispose())}function m(e,t,r,i,a,s,c,l=0,u=!1,d=null){let f=ra(s,c,u),m=new o({map:f,color:new D(1.42,1.42,1.42)});m.userData.localMap=!0;let h=new te,g=new _(new se(i,a),m);h.add(g);let v=[],y=[],b=[];p(v,0,0,-.092,i+.058,a+.063,.178),p(y,0,0,-.039,i+.072,a+.082,.032);let x=Math.sign(e),S=u?.53:.91;for(let e of[-1,1]){let t=e*a*.367;p(b,0,t,-.41,.089,.086,.596),p(b,.39*x,t,-S,1.02,.085,.132),p(y,0,t,-.308,.102,.025,.292),u||(p(b,i*.59*x,t,-.212,i*.29,.11,.487),p(b,.21*x,t-.21,-.511,.719,.067,.089,x*.66),p(y,i*.528*e,0,-.109,.019,a*.85,.035))}let C=new D(c);for(let[e,t]of[[v,C.clone().multiplyScalar(.039).addScalar(.003)],[b,C.clone().multiplyScalar(.1).addScalar(.019)],[y,C.clone().multiplyScalar(.438).addScalar(.02)]]){let n=new o({color:t});h.add(new _(lr(e),n)),e.forEach(e=>e.dispose())}h.position.set(e,t,r),d&&(h.userData.placement=[[e,t],d]),h.rotation.y=l,n.add(h)}return e.id||(function(e){let t=[],n=[],r=[],i=(e,t,n,r,i,a,o)=>e.push(new S(i,a,o).translate(t,n,r));for(let[e,a,o]of[[-.79,0,10],[.54,.52,7.93]]){i(n,e,o/2,a,1.17,o,1.23);for(let n=.46;n<o;n+=.64)i(t,e,n,a,1.24,.044,1.29);for(let n of[-1,1])i(t,e+n*.52,o/2,a+.62,.056,o,.048);i(r,e,o-.12,a,1.24,.102,1.31),i(t,e,o+.34,a,.47,.68,.47),i(t,e,o+2.23,a,.088,3.43,.088);for(let t of[o+2.5,o+3.94])i(r,e,t,a,.13,.15,.13)}for(let[i,a]of[[t,[.137,.059,.048]],[r,[1.17,.058,.034]],[n,[.051,.049,.081]]]){let t=new _(lr(i),new o({color:new D(...a)}));t.userData.portraitOnly=!0,t.position.set(-1.67,6.22,-23.91),t.rotation.y=.17,e.add(t),i.forEach(e=>e.dispose())}}(n),m(-7.69,-.54,-6.51,.76,3.35,`音楽堂`,`#ff2864`,.43),m(-8.76,-1.33,-6.61,.69,2.58,`映画館`,`#30cbff`,.29),m(-9.16,1.82,-6.6,2.61,.54,`光　影`,`#ff859b`,.14,!0),m(9.53,-.55,-7.52,.805,2.96,`夜食`,`#ff6145`,-.64,!1,[7.4,-3.13]),m(9.836,-3.334,-7.04,.623,2.2,`珈琲`,`#5c95ff`,-.21),m(10.58,3.42,-7.78,3.17,.588,`青　空`,`#3e9adb`,-.13,!0),m(14.81,8.61,-12.76,2.9,.58,`食　堂`,`#d76e43`,-.2,!0)),n}(e)},size:function(e,t){let n=Math.min(.78,1136/Math.max(e,t));s.setSize(Math.round(e*n),Math.round(t*n)),c.setSize(s.width,s.height);let r=Math.max(.75,Math.min(e,t)*.00212);l.set(r/e,r/t)},draw:function(){let r=e.getRenderTarget(),i=n.aspect<.82;for(let e of d.children){let{portraitOnly:t,placement:n}=e.userData;t&&(e.visible=i),n&&e.position.set(...n[+i],e.position.z)}e.setRenderTarget(s),e.render(d,n),e.setRenderTarget(c),u.render(e),e.setRenderTarget(r),t.background=c.texture},dispose(){d&&di(d),s.dispose(),c.dispose(),u.material.dispose(),u.dispose()}}}(r,s,d,p),ie,A,j,ce,de,N=1,P=0,et=0,tt=`free`;function rt(e,t){if(j!==e.stage){j=e.stage;let t=ln[j];ne.stage(t),w.stage(t),ce=0}(ce!==e.angle||de!==t)&&(ie&&di(ie),ie=ta(ln[j],e.angle,b,A,t),s.add(ie),ce=e.angle,de=t)}function it(e,t,n=N<.82,r=null){let i=t*2*es;b.value=i,rt(e,n),w.animate(i,!!A.source.photo);let a=is(e,t,N)*es/180,o=11.6-(n?.155:.45)*ns(i),s=-2.96+e.pitch+.15*ts(i);d.position.set(o*ts(a),s,o*ns(a));let c=tt===`compact`,l=c?-1.194:N<.82?-1.02:tt===`free`?-.58:-.42;d.lookAt(0,l,0);let u=Math.max(c?8.57:N>1.62?6.83:7.42,(N<.82?6.94:7.83)/N);d.fov=2*uo(u/(23.2*e.zoom))*180/es,d.updateProjectionMatrix(),r?A.eye.fromArray(r).multiplyScalar(.001):A.eye.copy(d.position),A.pose(e,i,n,!!r),T.mesh.visible=e.stage===`night`&&A.source.name===`silk`,A.water.value=Number(T.mesh.visible),T.mesh.visible&&T.update(t,A)}let at=!1;async function ot(e,t){let{createPlate:n}=await so(async()=>{let{createPlate:e}=await import(`./plate--YjB8NB_.js`);return{createPlate:e}},__vite__mapDeps([0,1]),import.meta.url);rt(e,!1);let i=n=>it(e,n,!1,t.eye),a=n({scene:s,renderer:r,subject:A,cabinet:ie,air:T,rig:t,hdr:p,pose:i,state:e,key:JSON.stringify([e,t])});return{fit:a.fit,draw(e){return i(e),a.draw()},dispose:a.dispose}}return{canvas:e,draw:function(e,t){if(it(e,t),!at){let e=r.getRenderTarget();r.setRenderTarget(m.readBuffer),r.compile(s,d);for(let{color:e,data:t}of A.source.layers)r.initTexture(e),r.initTexture(t);r.setRenderTarget(e),at=!0}ne.draw(),m.render(0)},size:function(e,t,n=`free`){tt=n,e=lo(2,Math.round(e)),t=lo(2,Math.round(t)),(P!==e||et!==t)&&(P=e,et=t,N=e/t,r.setSize(e,t,!1),m.setSize(e,t),ne.size(e,t),d.aspect=N)},setSource:function(e){let n=function(e,t,n,r){var i;let a=new te,o=new ae,{name:s,layers:u,aspect:d}=e,f=s===`photo`,p={value:0},m=n?128:256,h={value:new re(0,0,d,0)},g={value:new re},v={value:new ae(0,-2,12)},y={value:(i=e.photo,new re(...i?nt(i):[0,0,0,0]))},b={value:new O},x={value:1.95},S={value:new ae(1,0,0)},C=Math.min(f?5.8:6.02,(f?3.65:4.42)*d),w=C/d,T=new se(C,w,m,m),E=u.map(({color:i,data:o},u)=>{let{depth:d,surface:C}=t.relief(o,n),w={depth:d,surface:C,clock:r,water:p,edge:y,jamb:b,lip:x,placement:S,eye:v,wrap:h,layout:g,multisample:{value:!1},full:e.photo?.picture,face:+(s===`silk`&&u===2),tail:+(s===`silk`&&u<3),rear:+(s===`silk`&&u===0),fin:+(s===`silk`&&u===3)},E={displacementMap:d.texture,displacementScale:1,displacementBias:0,alphaMap:o,alphaTest:.5,side:2},D=new c({...E,map:i,roughness:f?.71:.46,metalness:.025,normalMap:C.texture,normalScale:new O(.7,.7),aoMap:C.texture,aoMapIntensity:.77,envMapIntensity:.47});f&&!e.photo.picture?Object.assign(D,{blending:5,blendSrc:204,blendDst:205,blendSrcAlpha:213,blendDstAlpha:205,blendAlpha:.38}):n||Object.assign(D,{alphaToCoverage:!0,blending:5,blendSrc:201,blendDst:200,blendSrcAlpha:213,blendDstAlpha:200,blendAlpha:.38});let k=new _(T,D);return f&&!e.photo.picture&&(k.renderOrder=8),k.onBeforeRender=e=>{w.multisample.value=(e.getRenderTarget()?.samples??0)>1},k.customDepthMaterial=new l({...E,depthPacking:le}),no(D,w,f,m,!0),no(k.customDepthMaterial,w,f,m,!1),k.castShadow=!0,k.receiveShadow=!0,k.frustumCulled=!1,a.add(k),{...w,mesh:k}}),D=null;if(f&&e.photo.background&&!e.photo.alpha){let{color:n,width:r,height:i}=e.photo,a=ua(n,r,i,!0);try{D=t.inpaint(a,u[0].data)}finally{a.dispose()}}let k=f&&!e.photo.picture&&!!(y.value.x*y.value.y||y.value.w*(y.value.x+y.value.y));return{root:a,pose:function(t,n,r=!1,i=!1){let[c,,l]=ci(t.angle)(F*(r?.806:1),0);if(S.value.set(1,0,0),x.value=1.95*(i?ar:1),b.value.set(c+.017,l-.012),e.photo?.picture){h.value.set(F*(r?.806:1),(180-t.angle)*Math.PI/360,d,t.scale);let e=or(d);g.value.set(t.x,t.y+e.y,t.breakout,e.height)}let u=.5+.5*Math.cos(n),p=(s===`silk`?2.85:f?1.19:1.95)*t.relief,m=t.breakout;for(let{mesh:e}of E){for(let t of[e.material,e.customDepthMaterial])t.displacementScale=p,t.displacementBias=-p*.5;e.material.normalScale?.setScalar(.67*t.relief)}let _=s===`silk`,v=_&&!i?.85:1,T=e.photo?.focus??[0,0,1],D=(_?v:.99)*(k?.785:f&&!e.photo.picture&&d<.83?1.073:1)*t.scale*T[2]*(_?r?.995+.039*u:.868+.157*u:.955+.065*u);E.forEach(({mesh:e})=>e.position.set(-C*T[0],-w*T[1],0)),a.scale.set(D,D,D/v);let O=k?.035:.1;a.position.set(t.x+(_?r?.215:.345:.08)*Math.sin(n),t.y+(_?(i?-.53:-.67)-.26*u:k?-.25:-.33-.255*y.value.z+.16*y.value.w)+O*Math.sin(n+.35),-1.02+m*(_?r?1.24+1.225*u:.61+1.86*u:f?k?.58+.39*u:1.08+1.27*u:1.17+.84*u)),a.rotation.set(.06*Math.cos(n),(_?.12:.19)*Math.sin(n+.4)+(f?.35*t.yaw*Math.PI/180:0),(_?.068:.01)+.065*Math.sin(n-.9)),_&&(a.updateMatrixWorld(),o.set(2.16,-.024,.415*p).applyMatrix4(a.matrixWorld))},dispose:function(){for(let{mesh:e,depth:t,surface:n}of E)e.material.dispose(),e.customDepthMaterial.dispose(),t.dispose(),n.dispose();D?.dispose(),T.dispose(),eo(e)},background:D,source:e,water:p,grid:m,eye:v.value,jamb:b.value,placement:S.value,mouth:o}}(e,C,t,b);A&&(s.remove(A.root),A.dispose()),A=n,s.add(A.root),ce=0},dispose:function(){T.dispose(),ne.dispose(),ie&&di(ie),A?.dispose(),w.dispose(),C.dispose(),m.dispose(),h.dispose(),g.dispose(),r.dispose()},printPlate:async function(e,t,n){let r=await ot(e,n);try{return await r.draw(t)}finally{r.dispose()}},openPlate:ot,screen:()=>[P,et,tt],get info(){return{grid:A?.grid,gl:n.getParameter(n.VERSION),hdr:p,draws:r.info.render.calls,programs:r.info.programs.length}}}}var os;function ss(){os?.terminate(),os=null}function cs(e,{progress:t,done:n,error:r,wasmOnly:i=!1,fast:a=!1}){let o=os??=new Worker(new URL(new URL(`photo.worker-LnATuiIl.js`,import.meta.url).href,``+import.meta.url),{type:`module`});o.onerror=e=>{e.preventDefault(),ss(),r(`workerError`)},o.onmessage=({data:e})=>{e.type===`progress`?t(e.key,e.percent):(o.onmessage=null,o.onerror=null,e.type===`error`&&r(e.key),e.type===`result`&&n(e.photo,e.stats))},o.postMessage({file:e,base:new URL(`./`,document.baseURI).href,fast:a,wasmOnly:i})}var ls={studio:[`Studio`,`工作台`],vertical:[`Vertical reel`,`竖屏短片`],wide:[`Widescreen`,`宽屏视频`],open:[`Import photo`,`导入照片`],drop:[`Drop a file here`,`松开以导入文件`],dropHint:[`Photo, OBJ or project · Stays on this device`,`照片、OBJ 或工程 · 仅在本机处理`],orbit:[`Drag to orbit`,`拖动旋转视角`],resetView:[`Reset camera (R)`,`重置视角 (R)`],play:[`Play (Space)`,`播放（空格）`],pause:[`Pause (Space)`,`暂停（空格）`],timeline:[`Scrub six-second loop`,`拖动预览 6 秒循环`],lang:[`中文`,`EN`],language:[`Switch to Chinese`,`切换到英文`],export:[`Export`,`导出`],foldPrint:[`Fold / Print`,`折纸打印`],foldTitle:[`Print a fold card`,`打印折纸卡片`],foldGuide:[`Print at 100%, trim and fold at the center. Look from the marked eye position.`,`按实际大小打印，沿标记裁下卡片，对准中线折起。从图示视点观看。`],more:[`Other export formats`,`更多导出格式`],clip:[`Video & image`,`视频与图片`],still:[`Still image`,`静帧`],stillNote:[`Current view and frame`,`当前视角与画面`],letter:[`US Letter`,`美式信纸`],letterNote:[`Fold card · 11 × 8.5 in`,`折纸卡片 · 11 × 8.5 英寸`],stripLoop:[`Moving LED strip`,`LED 动态展开图`],stripLoopNote:[`2720 × 770 · Fixed eye position`,`2720 × 770 · 固定观察点`],editable:[`Project`,`工程`],project:[`Save offline project`,`保存离线工程`],projectNote:[`Editable in a browser`,`在浏览器中继续编辑`],projectPhoto:[`Includes the full resized photo`,`包含缩放后的完整照片`],projectError:[`This file isn’t a CreaseRay studio project.`,`无法打开此文件，请选择工作台工程。`],offlineDrop:[`Photo or saved project · Offline`,`照片或已保存的工程 · 离线`],returnToStudio:[`Back to studio`,`返回工作台`],measureHint:[`Screen tools · Export changes here`,`屏幕工具 · 在此导出修改`],measureError:[`Screen tools couldn’t open. Reload and try again.`,`无法打开屏幕工具，请刷新重试。`],offlineImport:[`Offline copies keep existing depth. Use the full studio to cut out a new photo.`,`离线副本保留原有深度，新照片抠图请使用完整工作台。`],refineMask:[`Refine mask`,`修整蒙版`],measure:[`Screen setup & OBJ`,`屏幕设置与 OBJ`],measureNote:[`Measure, refine or fit artwork`,`实测参数、修边与适配`],physical:[`Print & display`,`打印与屏幕`],gif:[`Animated GIF`,`动态 GIF`],fold:[`A4`,`A4`],strip:[`Raw LED strip`,`LED 展开图`],rig:[`Studio rig`,`工作台屏幕参数`],designEye:[`Design eye`,`设计视点`],plateTime:[`Print frame`,`打印帧`],projecting:[`Fitting to panels…`,`正在适配屏幕…`],previewError:[`Preview unavailable`,`预览不可用`],verticalNote:[`1080 × 1920 · 6 s`,`1080 × 1920 · 6 秒`],wideNote:[`1920 × 1080 · 6 s`,`1920 × 1080 · 6 秒`],gifNote:[`480 × 300 · 15 fps · 6 s`,`480 × 300 · 15 帧/秒 · 6 秒`],foldNote:[`Fold card · 297 × 210 mm`,`折纸卡片 · 297 × 210 毫米`],stripNote:[`2720 × 770 · Split at 1360 px`,`2720 × 770 · 在 1360 像素处分屏`],rigNote:[`Symmetric panels & design eye`,`对称双屏和设计视点`],night:[`Neon Crossing`,`霓虹十字`],dusk:[`Twilight Plaza`,`暮色广场`],gallery:[`Gallery`,`展厅`],nightLong:[`Neon Crossing at Night`,`霓虹十字 · 夜景`],duskLong:[`Twilight Plaza Concrete`,`暮色广场 · 黄昏清水混凝土`],galleryLong:[`Minimal Gallery Concrete`,`极简展厅 · 清水混凝土`],stage:[`Stage`,`场景`],adjust:[`Adjust`,`调节`],reset:[`Reset`,`重置`],close:[`Close`,`关闭`],cancel:[`Cancel`,`取消`],relief:[`Relief depth`,`浮雕深度`],breakout:[`Breakout`,`出屏距离`],angle:[`Crease angle`,`转角角度`],layout:[`Composition`,`构图`],scale:[`Subject size`,`主体大小`],x:[`Horizontal`,`水平位置`],y:[`Vertical`,`垂直位置`],zoom:[`Camera zoom`,`镜头缩放`],silk:[`Veiltail`,`流金`],frame:[`Rangefinder`,`旁轴相机`],iris:[`Water lily`,`睡莲`],photo:[`Your photo`,`你的照片`],canvas:[`Rotating corner billboard. Drag or use the arrow keys to orbit.`,`转角大屏。拖动或按方向键旋转视角。`],forget:[`Remove photo`,`移除照片`],photoSetting:[`Keep photo background`,`保留照片背景`],include:[`Use full photo`,`显示完整照片`],runtime:[`Opening local tools`,`正在准备本机工具`],decode:[`Reading photo`,`正在读取照片`],cutLoad:[`Loading cutout model`,`正在加载主体模型`],cut:[`Separating the subject`,`正在分离主体`],depthLoad:[`Loading depth model`,`正在加载深度模型`],depth:[`Building depth`,`正在生成深度`],finish:[`Lighting the scene`,`正在布光`],private:[`Your photo stays on this device.`,`照片仅在本机处理。`],size:[`Choose a photo under 64 MB and 110 megapixels.`,`请选择小于 64 MB 且低于 1.1 亿像素的照片。`],invalid:[`Can’t open this image. Try a JPG, PNG or WebP.`,`无法读取图片。请尝试 JPG、PNG 或 WebP。`],empty:[`This image is transparent. Try another photo.`,`图片完全透明，请换一张。`],workerError:[`The local photo worker stopped. Try a smaller photo.`,`本机处理已中断。请尝试更小的照片。`],flat:[`Using estimated relief. The depth model couldn’t load.`,`未能加载深度模型，已使用近似浮雕。`],noCut:[`Using the full photo for this scene.`,`已使用完整照片构图。`],failedCut:[`Cutout unavailable. Showing the whole photo.`,`无法抠图，已显示原图。`],retry:[`Try again`,`重试`],sampleError:[`This scene couldn’t load. Please try again.`,`无法加载场景，请重试。`],video:[`Rendering video`,`正在渲染视频`],recording:[`Recording in real time`,`正在实时录制`],encoding:[`Encoding frames`,`正在编码画面`],saving:[`Preparing download`,`正在准备下载`],exporting:[`Keep this tab open until the download starts.`,`请保持页面打开，直到开始下载。`],complete:[`Download ready`,`已生成文件`],again:[`Save again`,`再次保存`],noEncoder:[`This browser has no compatible video encoder. Try GIF.`,`浏览器不支持视频编码，请尝试 GIF。`],exportError:[`Couldn’t finish this export. Try another format.`,`未能导出，请尝试其他格式。`],webgl:[`This studio needs WebGL 2. Enable graphics acceleration and reload.`,`需要 WebGL 2，请打开浏览器图形加速后重新加载。`],context:[`Graphics interrupted. Reload the studio to continue.`,`图形连接中断，请重新加载工作台。`],reload:[`Reload`,`重新加载`],processing:[`Working locally`,`本机处理中`],view:[`Preview aspect`,`预览比例`],examples:[`Sample scenes`,`示例场景`],tools:[`Studio controls`,`工作台工具`],seconds6:[`6 s`,`6 秒`],firstPhoto:[`First photo uses ~130 MB including models from Hugging Face. Photo stays local.`,`首次导入约需下载 130 MB，含 Hugging Face 模型。照片留在本机。`],uploadPrompt:[`Open a photo, OBJ or project · Local processing`,`导入照片、OBJ 或工程 · 仅在本机处理`],select:[`Choose a format`,`选择格式`],hintVideo:[`Export a 6-second vertical reel`,`直接导出 6 秒竖屏短片`],hintWide:[`Export a 6-second widescreen video`,`直接导出 6 秒宽屏视频`]},us=`en`;function ds(e){us=e,document.documentElement.lang=e===`en`?`en`:`zh-CN`}var L=e=>ls[e]?.[us===`en`?0:1]||e,ec={still:`M3 5h18v14H3zM3 16l6-6 8 9m-2-4 3-3 3 3M16 8a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0`,letter:`M4 5h16v14H4zM12 5v2m0 4v2m0 4v2`,stripLoop:`M2 6h20v12H2zM10 9l5 3-5 3Z`,project:`M3 6V4h12l6 6v10H3zM7 4v6h7V4M7 20v-6h10v6`,measure:`m3 16 13-13 5 5-13 13ZM7 12l3 3m0-6 2 2m1-5 3 3`,refine:`M15 4a3 3 0 0 1 4 4l-7 8-4-4ZM8 13c-5 0-1 5-6 7 6 2 10 0 10-4`,plus:`M12 4v16M4 12h16`,upload:`M12 15V3m-5 5 5-5 5 5M4 13v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5`,export:`M12 3v12m-5-5 5 5 5-5M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4`,play:`M6 4.7A1.2 1.2 0 0 1 7.83 3.68L20 11a1.17 1.17 0 0 1 0 2L7.83 20.32A1.2 1.2 0 0 1 6 19.3Z`,pause:`M6 4h4v16H6zm8 0h4v16h-4z`,close:`m6 6 12 12M18 6 6 18`,down:`m6 9 6 6 6-6`,up:`m6 15 6-6 6 6`,right:`m9 5 7 7-7 7`,reset:`M3 10a9 9 0 1 1 2 8m-2-8h6m-6 0V4`,frame:`M9 4H6a2 2 0 0 0-2 2v3m16 0V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3m6 0h3a2 2 0 0 0 2-2v-3`,fit:`M12 2.8 21 8v9l-9 5-9-5V8zm0 9.9L3 8m9 4.7L21 8m-9 4.7V22`,vertical:`M8 2h8q1.5 0 1.5 1.5v17q0 1.5-1.5 1.5H8q-1.5 0-1.5-1.5v-17Q6.5 2 8 2Z`,wide:`M3 6h18q1.5 0 1.5 1.5v9Q22.5 18 21 18H3q-1.5 0-1.5-1.5v-9Q1.5 6 3 6Z`,stage:`M3 21V6l8-3v18M1 21h22M14 9l7-2v14M6 9h1m-1 4h1m-1 4h1m9-5h1m-1 4h1`,sliders:`M3 7h3m5 0h10M8.5 4.5a2.5 2.5 0 1 0 .001 5.001A2.5 2.5 0 0 0 8.5 4.5ZM3 17h10m5 0h3m-5.5-2.5a2.5 2.5 0 1 0 .001 5.001A2.5 2.5 0 0 0 15.5 14.5Z`,orbit:`m6 10-4 2 3 3m-3-3c0 3 5 5 10 5s10-2 10-5-5-5-10-5m0-4v4m0 10v4`,yes:`m4 12 5 5L20 6`,fold:`M2 6l10-3 10 3v15l-10-3-10 3zM12 3v3m0 3v3m0 3v3`,strip:`M2 6h20v12H2Zm10 0v12M5 9h1m-1 3h1m-1 3h1m12-6h1m-1 3h1m-1 3h1`,gif:`M7 6h14v12H7zM3 8v8m9-6 4 2-4 2z`,rig:`M9 4H7a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h2M15 4h2a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-2`,image:`M3 5h18v14H3Zm0 10 5-5 6 6 3-3 4 4M15 9h1`,globe:`M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0Zm-19 0h19M12 2.5c5 4.5 5 14.5 0 19-5-4.5-5-14.5 0-19Z`};function R(e){let t=e===`play`||e===`pause`;return`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="${t?`currentColor`:`none`}" stroke="currentColor" stroke-width="${t?.7:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${ec[e]}"/></svg>`}var z=e=>document.getElementById(e),B=e=>Array.from(document.querySelectorAll(e)),V=e=>`<span data-word="${e}">${L(e)}</span>`;function H(e){return`data-tip="${e}" aria-label="${L(e)}" title="${L(e)}"`}var tc=()=>`<button class="plain small" data-dismiss ${H(`close`)}>${R(`close`)}</button>`,nc={relief:[0,170,1,`%`],breakout:[0,155,1,`%`],angle:[65,135,1,`°`],scale:[50,144,1,`%`],x:[-170,170,1,``],y:[-110,110,1,``],zoom:[75,145,1,`%`]};function rc(e){let[t,n,r]=nc[e];return`<div class="slider"><label for="${e}">${V(e)}<output for="${e}" id="${e}-value"></output></label>
   <input id="${e}" data-var="${e}" min="${t}" max="${n}" step="${r}" type="range"></div>`}function ic(e,t){return`<button class="menu-row" data-save="${e}">
 <i>${R(e)}</i>
 <span>${V(e)}<small>${V(e+`Note`)}</small></span>
 <span class="format">${t}</span></button>`}function ac(e){z(`play`).innerHTML=R(e?`pause`:`play`),z(`play`).title=L(e?`pause`:`play`),z(`play`).setAttribute(`aria-label`,z(`play`).title)}function oc(e){z(`seek`).value=Math.round(e*6e3),z(`seek`).style.setProperty(`--part`,e*100+`%`),z(`clock`).textContent=`0:0`+Math.floor(e*6)}function sc(e,t,n){z(`place`).textContent=L(e.stage),z(`quick`).dataset.tip=n===`wide`?`hintWide`:`hintVideo`,z(`quick`).title=L(z(`quick`).dataset.tip),z(`quick`).setAttribute(`aria-label`,z(`quick`).title),z(`photo-settings`).hidden=t!==`photo`,z(`refine-mask`).hidden=t!==`photo`||e.whole,z(`backdrop`).checked=e.background,z(`whole`).checked=e.whole,B(`button[data-mode]`).forEach(e=>e.setAttribute(`aria-pressed`,e.dataset.mode===n)),B(`[data-location]`).forEach(t=>t.setAttribute(`aria-pressed`,t.dataset.location===e.stage)),B(`button[data-art]`).forEach(e=>e.setAttribute(`aria-pressed`,e.dataset.art===t)),function(e){for(let[t,[n,r,,i]]of Object.entries(nc)){let a=Math.round(e[t]*(t===`angle`?1:100));z(t).value=a,z(t).style.setProperty(`--part`,(a-n)/(r-n)*100+`%`),z(t+`-value`).value=(a>0&&!i?`+`:``)+a+i}}(e)}var cc=`creaseray/studio-1`,lc={angle:[65,135],relief:[0,1.7],breakout:[0,1.55],scale:[.5,1.44],x:[-1.7,1.7],y:[-1.1,1.1],yaw:[-18,18],pitch:[-1.6,1.6],zoom:[.75,1.45]};function U(e){if(!e)throw Error(`projectError`)}function uc(e,t,n){return U(Number.isFinite(e)&&e>=t&&e<=n),e}function dc(e,t){return U(t.includes(e)),e}function el(e){let t=[];for(let n=0;n<e.length;n+=24576)t.push(btoa(String.fromCharCode(...e.subarray(n,n+24576))));return t.join(``)}function tl(e,t){U(typeof e==`string`&&e.length===4*Math.ceil(t/3));let n=atob(e);U(n.length===t);let r=new Uint8Array(t);for(let e=0;e<t;e++)r[e]=n.charCodeAt(e);return r}function nl({art:e,state:t,phase:n,mode:r,language:i,playing:a,photo:o}){let s={format:cc,art:e,state:t,phase:n,mode:r,language:i,playing:a};if(e===`photo`){let{width:e,height:t,alpha:n,fields:r,color:i,picture:a,mode:c,focus:l}=o;s.photo={width:e,height:t,alpha:n,picture:a,mode:c,focus:l,color:el(i),fields:el(r)}}return s}var rl=`<script type="application/json" id="studio-project">`;async function il(e){U(e.size>0&&e.size<25165824);let t=await e.text(),n=t.indexOf(rl),r=t.indexOf(`<\/script>`,n+52);return U(n>=0&&r>n),function(e){U(e?.format===cc);let{art:t,phase:n,language:r,mode:i,playing:a}=e;dc(t,[`photo`,`silk`,`iris`,`frame`]),dc(r,[`en`,`zh`]),dc(i,[`free`,`wide`,`vertical`]),uc(n,0,1),U(typeof a==`boolean`);let o={stage:dc(e.state?.stage,[`dusk`,`gallery`,`night`])};for(let[t,n]of Object.entries(lc))o[t]=uc(e.state[t],...n);for(let t of[`whole`,`manual`,`background`])o[t]=dc(e.state[t],[!0,!1]);let s=null;if(t===`photo`){let{width:t,height:n,alpha:r,picture:i,mode:a,focus:c,color:l,fields:u}=e.photo;for(let e of[t,n])U(Number.isInteger(e)&&e>=1&&e<=1024);U(typeof r==`boolean`&&typeof i==`boolean`&&!(r&&i)),U(!r||!o.whole),U(!i||o.whole),U(Array.isArray(c)&&c.length===3),uc(c[0],-.5,.5),uc(c[1],-.5,.5),uc(c[2],1,2.65),dc(a,[`alpha`,`model`,`depth-assisted`,`scene`]);let d=t*n*4;s={width:t,height:n,alpha:r,picture:i,mode:a,focus:c,color:tl(l,d),fields:tl(u,d)}}return{art:t,state:o,phase:n,language:r,mode:i,playing:a,photo:s}}(JSON.parse(t.slice(n+52,r)))}var al=null,ol=al?.photo?null:da(al?.art??`silk`);z(`ui`).innerHTML=`
   <header class="top">
     <div class="brand"><img src="${oa(`mark.svg`)}" alt="" width="31" height="31"/>CreaseRay</div>
     <div class="actions">
       <button id="lang" ${H(`language`)}>${R(`globe`)}${V(`lang`)}</button>
       <div class="formats">
         <div class="modes panel" role="group" data-label="view">
           <button data-mode="free" aria-pressed="true">${R(`fit`)}${V(`studio`)}</button>
           <button data-mode="vertical" aria-pressed="false" ${H(`vertical`)}>${R(`vertical`)}9:16</button>
           <button data-mode="wide" aria-pressed="false" ${H(`wide`)}>${R(`wide`)}16:9</button>
         </div>
         <button id="fold-print" class="panel" data-toggle="save-menu" aria-controls="save-menu" aria-expanded="false">${R(`fold`)}${V(`foldPrint`)}</button>
       </div>
       <div class="export-control">
        <button id="quick" data-tip="hintVideo">${R(`export`)}${V(`export`)}</button>
        <button id="more" aria-haspopup="true" aria-expanded="false" aria-controls="save-menu" data-toggle="save-menu" ${H(`more`)}>${R(`down`)}</button>
       </div>
     </div>
   </header>
   <section id="save-menu" class="panel popup" hidden data-label="select">
      <div class="menu-title"><span class="export-only">${V(`clip`)}</span><span class="print-only">${V(`foldTitle`)}</span>${tc()}</div>
      <div class="export-only">
        ${ic(`vertical`,`9:16`)}${ic(`wide`,`16:9`)}${ic(`gif`,`GIF`)}${ic(`still`,`PNG`)}
        <div class="menu-title alt">${V(`physical`)}<span class="eye-label">${V(`designEye`)}</span></div>
      </div>
      <div id="plate-view">
       <canvas id="plate" width="624" height="290" data-label="designEye" role="img"></canvas>
       <span id="plate-status" role="status"></span>
       <label><input id="plate-phase" type="range" min="0" max="6000" step="1" data-label="plateTime"><output id="plate-clock" for="plate-phase"></output></label>
      </div>
      <div class="paper-options">${ic(`fold`,`PDF`)}${ic(`letter`,`PDF`)}</div>
      <div class="export-only">
        ${ic(`strip`,`PNG`)}${ic(`stripLoop`,V(`seconds6`))}${ic(`rig`,`JSON`)}
        <div class="menu-title alt">${V(`editable`)}</div>
        ${ic(`project`,`HTML`)}
        ${ic(`measure`,`↗`)}
      </div>
      <p class="print-only">${V(`foldGuide`)}</p>
   </section>
   <div class="bottom">
    <button id="refine-mask" class="panel" hidden>${R(`refine`)}${V(`refineMask`)}</button>
    <div id="hint">${R(`orbit`)}${V(`orbit`)}</div>
    <section id="locations" class="panel popup" hidden data-label="stage">
      <div class="menu-title">${V(`stage`)}${tc()}</div>
      ${[`night`,`dusk`,`gallery`].map(e=>`<button data-location="${e}" class="menu-row">
      <img width="68" height="44" src="${oa(`art/`+e+`-stage.webp`)}" alt="">${V(e+`Long`)}${R(`yes`)}</button>`).join(``)}
    </section>
    <section id="tune" class="panel popup" hidden data-label="adjust">
       <div class="tune-title">${V(`adjust`)}<button id="restore">${V(`reset`)}</button>${tc()}</div>
       ${rc(`relief`)}${rc(`breakout`)}${rc(`angle`)}
       <div id="photo-settings" hidden>
         <label>${V(`photoSetting`)}<input type="checkbox" id="backdrop" checked></label>
         <label>${V(`include`)}<input type="checkbox" id="whole"></label>
         <button id="forget">${V(`forget`)}</button>
       </div>
       <details id="composition"><summary>${V(`layout`)}${R(`down`)}</summary>
       ${rc(`scale`)}${rc(`x`)}${rc(`y`)}${rc(`zoom`)}
       </details>
    </section>
    <div id="progress" class="panel floating" role="status" aria-live="polite" hidden>
       <div class="info"><strong id="task"></strong><output id="pct"></output><button id="cancel" class="small" ${H(`cancel`)}>${R(`close`)}</button></div>
       <progress max="100" value="0" id="meter"></progress><small id="detail"></small>
    </div>
    <div id="toast" class="panel floating" role="status" hidden><span id="note"></span><button id="follow" hidden></button>${tc()}</div>
    <div id="dock" class="panel" role="group" data-label="tools">
     <div class="dock-row">
       <button id="open" aria-describedby="disclosure" ${H(`uploadPrompt`)}>${R(`plus`)}${V(`open`)}</button>
       <div class="samples" role="group" data-label="examples">
       ${[`silk`,`frame`,`iris`].map(e=>`<button class="thumbnail ${e}" data-art="${e}" ${H(e)}><img alt="" draggable="false" src="${oa(`art/`+e+`-sm.webp`)}"/></button>`).join(``)}
       <button id="personal" hidden class="thumbnail" data-art="photo" ${H(`photo`)}><canvas aria-hidden="true" width="112" height="88"></canvas></button>
       </div>
       <div class="sep"></div>
       <button id="stage" data-toggle="locations" aria-controls="locations" aria-expanded="false" ${H(`stage`)}>${R(`stage`)}<span id="place"></span>${R(`up`)}</button>
       <button id="settings" data-toggle="tune" aria-expanded="false" aria-controls="tune" ${H(`adjust`)}>${R(`sliders`)}${V(`adjust`)}</button>
     </div>
     <div class="transport">
       <button id="play" class="plain small"></button>
       <time id="clock">0:00</time>
       <input id="seek" type="range" min="0" max="6000" step="1" value="0" data-label="timeline"/>
       <time>0:06</time>
       <button id="reset-view" class="plain small" ${H(`resetView`)}>${R(`reset`)}</button>
     </div>
     <div id="disclosure">${V(`firstPhoto`)}<button id="got-it" class="plain small" ${H(`close`)}>${R(`close`)}</button></div>
    </div>
   </div>
   <input id="file" type="file" hidden accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,.html,.htm,.obj">
   <div id="drag" hidden>${R(`upload`)}<strong>${V(`drop`)}</strong>${V(`dropHint`)}</div>
   <div id="fatal" class="panel" hidden><p id="reason"></p><button id="reload">${V(`reload`)}</button></div>
 `;var W=z(`scene`),sl=z(`viewport`),G=document.documentElement,cl=matchMedia(`(max-width: 610px), (pointer: coarse) and (max-height: 610px)`).matches,K={...rs},q,J=`silk`,Y=`free`,X=0,ll=!0,ul=!1,Z=null,dl=!matchMedia(`(prefers-reduced-motion: reduce)`).matches,eu=0,tu=null,Q=``,nu,ru,iu=0,au=null,ou=(e,t,n)=>Math.max(t,Math.min(n,e)),$=()=>{ll=!0};function su(){B(`[data-word]`).forEach(e=>e.textContent=L(e.dataset.word)),B(`[data-tip]`).forEach(e=>{e.title=L(e.dataset.tip),e.setAttribute(`aria-label`,e.title)}),B(`[data-label]`).forEach(e=>e.setAttribute(`aria-label`,L(e.dataset.label))),ac(dl),sc(K,J,Y),G.dataset.subject=J;let e=document.querySelector(`[data-save="project"] small span`);e.dataset.word=J===`photo`?`projectPhoto`:`projectNote`,e.textContent=L(e.dataset.word)}function cu(){if(!q||Q===`export`)return;let e=Y===`free`,t=getComputedStyle(sl),n=sl.clientWidth-parseFloat(t.paddingLeft)-parseFloat(t.paddingRight),r=sl.clientHeight-parseFloat(t.paddingTop)-parseFloat(t.paddingBottom),i=Y===`wide`?16/9:9/16,a=e?n:Math.min(n,r*i),o=e?r:a/i;W.style.width=a+`px`,W.style.height=o+`px`;let s=Math.min(Math.max(devicePixelRatio,cl?2:1),cl?2.5:2,Math.sqrt(26e5/(a*o))),c=e&&n>r&&r<=620;q.size(a*s,o*s,c?`compact`:Y),$()}function lu(e){if(requestAnimationFrame(lu),!ul||Q===`export`||Q===`tools`||document.hidden){eu=0;return}let t=dl&&z(`save-menu`).hidden;!ll&&(!t||e-eu<31.25)||(t&&eu&&(X=(X+Math.min(100,e-eu)/6e3)%1),eu=t?e:0,q.draw(K,X),oc(X),ll=!1)}function uu(){Q||(dl=!dl,eu=0,ac(dl),$())}var du=0,ed=0;function td(){let e=++du,t=X,n=()=>e===du&&!z(`save-menu`).hidden&&!Q,r=z(`plate`);z(`plate-phase`).value=Math.round(t*6e3),z(`plate-phase`).style.setProperty(`--part`,t*100+`%`),z(`plate-clock`).value=(t*6).toFixed(2)+` s`,r.dataset.phase||(z(`plate-status`).textContent=L(`projecting`)),delete r.dataset.phase,cancelAnimationFrame(ed),ed=requestAnimationFrame(async()=>{try{let{previewPlate:e}=await so(async()=>{let{previewPlate:e}=await import(`./press-CGmuOMw9.js`);return{previewPlate:e}},__vite__mapDeps([2,1]),import.meta.url);if(!n())return;await e(q,{...K},t,r,n),n()&&(z(`plate-status`).textContent=``)}catch{n()&&(r.getContext(`2d`).clearRect(0,0,r.width,r.height),z(`plate-status`).textContent=L(`previewError`))}})}function nd(){z(`save-menu`).hidden||(du++,cancelAnimationFrame(ed),eu=0,z(`plate`).getContext(`2d`).clearRect(0,0,z(`plate`).width,z(`plate`).height),delete z(`plate`).dataset.phase,$()),B(`.popup`).forEach(e=>e.hidden=!0),B(`[data-toggle]`).forEach(e=>e.setAttribute(`aria-expanded`,`false`))}function rd(){clearTimeout(ru),z(`toast`).hidden=!0,z(`follow`).onclick=null,au&&=(URL.revokeObjectURL(au),null)}function id(){let e=document.querySelector(`[data-toggle][aria-expanded=true]`);nd(),rd(),e?.focus({preventScroll:!0})}var ad=!1;function od(){ad||(z(`hint`).hidden=!1)}function sd(){z(`hint`).hidden=!0}function cd(e,t,n){rd(),sd(),z(`note`).textContent=e,z(`toast`).hidden=!1,z(`follow`).hidden=!t,z(`follow`).textContent=t?L(t):``,z(`follow`).onclick=n||null,ru=setTimeout(rd,t?18e3:5500)}function ld(e){ul=!1,G.dataset.ready=`0`,z(`reason`).textContent=L(e),z(`fatal`).hidden=!1}function ud(e){Q=e,document.body.dataset.busy=String(!!e);for(let t of[z(`dock`),document.querySelector(`.actions`)])t.inert=!!e;Q&&(sd(),nd(),rd()),z(`progress`).hidden=!Q,z(`detail`).textContent=L(e===`import`?`private`:`exporting`)}function dd(e,t){z(`task`).textContent=L(e),z(`meter`).value=t,z(`pct`).value=Math.floor(t)+`%`}function ef(){Object.assign(K,{manual:!1,yaw:0,pitch:0,zoom:1}),sc(K,J,Y),$()}function tf(){Object.assign(K,{x:0,y:0,scale:1,whole:!1,background:!0}),ef()}async function nf(e){if(!ul||Q)return;let t=++iu;if(nd(),rd(),sd(),J!==e)try{if(e===`photo`&&Z){J=`photo`,tf(),K.whole=it(Z),af();return}let n=await da(e);if(t!==iu){eo(n);return}q.setSource(n),J=e,tf(),su(),$()}catch{cd(L(`sampleError`))}}function rf(){let e=z(`personal`);e.hidden=!Z,z(`dock`).classList.toggle(`has-photo`,!!Z);let t=e.querySelector(`canvas`),n=t.getContext(`2d`);if(n.clearRect(0,0,t.width,t.height),!Z)return;let{width:r,height:i,color:a}=Z,o=new OffscreenCanvas(r,i);o.getContext(`2d`).putImageData(new ImageData(new Uint8ClampedArray(a.buffer),r,i),0,0);let s=Math.max(t.width/r,t.height/i);n.imageSmoothingQuality=`high`,n.drawImage(o,(t.width-r*s)/2,(t.height-i*s)/2,r*s,i*s),o.width=0}function af(){let e={...Z,background:K.background&&!K.whole,picture:K.whole};if(K.whole&&!Z.alpha){if(!Z.wrap){let{width:e,height:t}=Z,n=new Uint8Array(e*t);for(let e=0;e<n.length;e++)n[e]=Z.fields[e*4+2];let r=tt(n,e,t,Math.max(2,Math.round(Math.min(e,t)*.034)));Z.wrap=Z.fields.slice();for(let e=0;e<r.length;e++)Z.wrap[4*e]=Math.round(r[e]),Z.wrap[4*e+1]=255}e.fields=Z.wrap,e.focus=[0,0,1]}q.setSource(function(e){let{width:t,height:n,fields:r}=e;return{name:`photo`,aspect:t/n,layers:[{color:ua(rt(e),t,n,!0),data:ua(r,t,n,!1)}],photo:e}}(e)),z(`whole`).disabled=Z.alpha||Z.picture,z(`backdrop`).disabled=Z.alpha||K.whole,su(),$()}function of(e,t){ss(),ds(e.language),Object.assign(K,e.state),dl=e.playing&&!matchMedia(`(prefers-reduced-motion: reduce)`).matches,eu=0,X=e.phase,Y=e.mode,sl.dataset.mode=Y,Z=e.photo,J=e.art,rf();for(let e of[`depth`,`matte`,`composition`,`photoSize`,`inferenceMs`])delete G.dataset[e];Z?(af(),G.dataset.composition=Z.mode,G.dataset.photoSize=Z.width+`x`+Z.height):q.setSource(t),su(),cu(),oc(X),sd()}async function sf(e){let t=++iu;ud(`import`),dd(`decode`,5);try{let n=await il(e),r=n.photo?null:await da(n.art);if(t!==iu){r&&eo(r);return}ud(``),of(n,r)}catch{if(t!==iu)return;ud(``),cd(L(`projectError`))}}async function cf(e=null,t=!1){if(ul&&!Q){++iu,nd(),rd(),sd(),Q=`tools`;try{let{screenTools:n}=await so(async()=>{let{screenTools:e}=await import(`./tools-xgWBMStD.js`);return{screenTools:e}},[],import.meta.url),r=await n({state:K,phase:X,language:us,playing:dl,art:J,photo:J===`photo`?Z:null,file:e,refine:t});if(r?.page){let e=URL.createObjectURL(r.page);df(e,`creaseray.html`),cd(L(`complete`)+` · creaseray.html`,`again`,()=>df(e,`creaseray.html`)),au=e}r?.mask&&Z&&t&&(Z=at(Z,r.mask),af())}catch{cd(L(`measureError`))}finally{Q=``,eu=0,$()}}}function lf(e,t=!1){if(!e||!ul||Q)return;if(/\.obj$/i.test(e.name))return cf(e);if(/\.html?$/i.test(e.name))return sf(e);++iu,ud(`import`),dd(`decode`,0);let n=()=>lf(e,!0);function r(e){ud(``),cd(L(e),`retry`,n)}try{cs(e,{progress:dd,error:r,fast:t,done(e,t){try{ud(``),Z=e,J=`photo`,rf(),tf(),K.whole=it(e),af(),z(`disclosure`)&&od(),G.dataset.matte=t.matte,G.dataset.depth=t.depth,G.dataset.composition=e.mode,G.dataset.photoSize=t.width+`x`+t.height,G.dataset.inferenceMs=t.elapsed,t.matte===`none`?cd(L(`failedCut`),`retry`,n):t.depth===`none`?cd(L(`flat`),`retry`,n):e.picture&&cd(L(`noCut`))}catch{r(`workerError`)}}})}catch{r(`workerError`)}}function uf(){Q===`import`&&(++iu,ss(),ud(``)),Q===`export`&&nu?.abort()}function df(e,t){let n=document.createElement(`a`);n.href=e,n.download=t,n.rel=`noopener`,document.body.append(n),n.click(),n.remove()}async function ep(e){if(!ul||Q)return;if(e===`measure`)return cf();let t={...K},n=[W.style.width,W.style.height,sl.dataset.mode];++iu,nu=new AbortController,ud(`export`),dd(`saving`,0);try{let{renderFile:n}=await so(async()=>{let{renderFile:e}=await import(`./export-CMH2p1xz.js`);return{renderFile:e}},[],import.meta.url),r=await n({kind:e,view:q,state:t,phase:X,art:J,mode:Y,language:us,playing:dl,photo:J===`photo`?Z:null,signal:nu.signal,progress:dd,frame(e,t){let n=e/t,r=Math.min(sl.clientWidth-20,(sl.clientHeight-64)*n);W.style.width=r+`px`,W.style.height=r/n+`px`,sl.dataset.mode=`export`,q.size(e,t,n>1?`wide`:`vertical`)}});if(nu.signal.aborted)return;let i=URL.createObjectURL(r.blob);df(i,r.name),cd(L(`complete`)+` · `+r.name,`again`,()=>df(i,r.name)),au=i}catch(e){nu.signal.aborted||cd(L(e.message===`noEncoder`?`noEncoder`:`exportError`))}finally{nu=null,ud(``),[W.style.width,W.style.height,sl.dataset.mode]=n,eu=0,cu()}}(async function(){su(),function(){z(`got-it`)&&(z(`got-it`).onclick=()=>{z(`disclosure`).hidden=!0,od()}),z(`lang`).onclick=()=>{ds(us===`en`?`zh`:`en`),nd(),rd(),su()},B(`button[data-mode]`).forEach(e=>e.onclick=()=>function(e){Y=e,sl.dataset.mode=Y,sd(),nd(),su(),cu()}(e.dataset.mode)),B(`[data-toggle]`).forEach(e=>e.onclick=()=>{let t=z(e.dataset.toggle),n=e.getAttribute(`aria-expanded`)!==`true`;if(nd(),sd(),rd(),t.hidden=!n,n&&t.id===`save-menu`){let n=e.id===`fold-print`;t.classList.toggle(`print`,n),t.dataset.label=n?`foldTitle`:`select`,t.setAttribute(`aria-label`,L(t.dataset.label)),t.scrollTop=0,eu=0,td()}e.setAttribute(`aria-expanded`,String(n)),n&&e.matches(`:focus-visible`)&&t.querySelector(`button:not([hidden])`)?.focus({preventScroll:!0})}),B(`[data-dismiss]`).forEach(e=>e.onclick=id),B(`[data-location]`).forEach(e=>e.onclick=()=>function(e){K.stage=e,nd(),su(),$()}(e.dataset.location)),B(`button[data-art]`).forEach(e=>e.onclick=()=>nf(e.dataset.art)),B(`[data-save]`).forEach(e=>e.onclick=()=>ep(e.dataset.save)),B(`[data-var]`).forEach(e=>e.oninput=()=>{let t=e.dataset.var;K[t]=Number(e.value)/(t===`angle`?1:100),sc(K,J,Y),$()}),z(`forget`).onclick=async()=>{if(await nf(`silk`),J!==`photo`){ss(),Z=null,rf();for(let e of[`depth`,`matte`,`composition`,`photoSize`,`inferenceMs`])delete G.dataset[e]}},z(`refine-mask`).onclick=()=>cf(null,!0),z(`quick`).onclick=()=>ep(Y===`wide`?`wide`:`vertical`),z(`restore`).onclick=()=>{Object.assign(K,{...rs,stage:K.stage}),J===`photo`&&(K.whole=it(Z),af()),su(),$()};for(let[e,t]of[[`backdrop`,`background`],[`whole`,`whole`]])z(e).onchange=()=>{K[t]=z(e).checked,af()};z(`play`).onclick=uu,z(`seek`).oninput=()=>{dl&&uu(),X=Number(z(`seek`).value)/6e3,oc(X),$()},z(`plate-phase`).oninput=()=>{X=Number(z(`plate-phase`).value)/6e3,oc(X),$(),td()},z(`reset-view`).onclick=ef,z(`open`).onclick=()=>{nd(),z(`file`).click()},z(`file`).onchange=()=>{lf(z(`file`).files[0]),z(`file`).value=``},z(`cancel`).onclick=uf,z(`reload`).onclick=()=>location.reload(),window.addEventListener(`pointerdown`,e=>{e.target.closest(`.popup,[data-toggle]`)||nd()}),window.addEventListener(`dragover`,e=>{e.preventDefault(),!Q&&e.dataTransfer.types.includes(`Files`)&&(e.dataTransfer.dropEffect=`copy`,z(`drag`).hidden=!1)}),window.addEventListener(`dragleave`,e=>{e.relatedTarget||(z(`drag`).hidden=!0)}),window.addEventListener(`drop`,e=>{e.preventDefault(),z(`drag`).hidden=!0,lf(e.dataTransfer.files[0])}),window.addEventListener(`paste`,e=>{e.clipboardData.files.length&&lf(e.clipboardData.files[0])}),W.addEventListener(`pointerdown`,e=>{ul&&!Q&&e.isPrimary&&e.button===0&&(tu={id:e.pointerId,start:e.clientX,y:e.clientY,yaw:is(K,X,W.clientWidth/W.clientHeight),pitch:K.pitch},W.setPointerCapture(e.pointerId),W.classList.add(`dragging`),sd())}),W.addEventListener(`pointermove`,e=>{tu&&e.pointerId===tu.id&&(ad=!0,K.manual=!0,K.yaw=ou(tu.yaw+(tu.start-e.clientX)/W.clientWidth*76,-18,18),K.pitch=ou(tu.pitch+(e.clientY-tu.y)*.012,-1.6,1.6),$())});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])W.addEventListener(e,e=>{tu?.id===e.pointerId&&(tu=null,W.classList.remove(`dragging`))});W.addEventListener(`dblclick`,ef),window.addEventListener(`keydown`,e=>{e.key===`Escape`?(uf(),id()):Q||e.metaKey||e.ctrlKey||e.altKey||e.target.matches(`input,summary`)||(e.code===`Space`&&!e.target.matches(`button`)&&(e.preventDefault(),uu()),e.code===`KeyR`&&ef(),[`ArrowLeft`,`ArrowRight`].includes(e.key)&&(K.yaw=ou(is(K,X,W.clientWidth/W.clientHeight)+(e.key===`ArrowRight`?3:-3),-18,18),K.manual=!0,ad=!0,sd(),$()))}),W.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),uf(),ld(`context`)}),window.addEventListener(`resize`,cu),window.addEventListener(`pagehide`,()=>{au&&URL.revokeObjectURL(au)})}();try{q=as(W,cl),cu(),al?(of(al,await ol),al=null):q.setSource(await ol),q.draw(K,X),performance.mark(`creaseray-first-draw`),ul=!0,ll=!1,G.dataset.ready=`1`,G.dataset.grid=q.info.grid,requestAnimationFrame(lu)}catch(e){ld(e.message===`webgl2`?`webgl`:`sampleError`)}})();export{ss as a,oa as c,ar as d,rr as f,ut as h,cs as i,sr as l,r as m,nl as n,so as o,n as p,L as r,ca as s,rl as t,cr as u};