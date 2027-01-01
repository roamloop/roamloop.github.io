const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./plate-CBF3-Mb1.js","./three-core-CCzYkhnQ.js","./press-BXyBGi8Y.js"])))=>i.map(i=>d[i]);
import{n as ir,r as i,t as nr}from"./three-webgl-B1bGbrsK.js";import{$ as e,$t as t,A as a,Bt as o,F as s,G as c,H as l,I as u,Jt as d,Kt as f,L as p,M as m,Q as h,T as g,U,W,Yt as y,Zt as b,_ as x,a as S,d as C,dn as w,et as T,f as E,fn as D,gn as O,j as ee,k as te,l as ne,nn as re,nt as ie,o as ae,ot as oe,p as se,pn as ce,q as le,rn as ue,s as de,st as k,u as A,x as et}from"./three-core-CCzYkhnQ.js";(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var j=(e,t=0,n=1)=>Math.max(t,Math.min(n,e));function M(e,t,n){let r=t,i=-1,a=n,o=-1,s=0;for(let c=0;c<t*n;c++)if(e[c]>=128){let e=c%t,n=c/t|0;s++,r=Math.min(r,e),i=Math.max(i,e),a=Math.min(a,n),o=Math.max(o,n)}return{left:r,right:i,bottom:o,top:a,count:s,ratio:s/(t*n)}}function N(e,t){let n=0,r=0;for(;n<255;n++)if((r+=e[n])>=t)return n;return n}function tt(e,t,n,r){let i=new Float32Array(t*n);function a(e,t,n,i,a,o){for(let s=0;s<i;s++){let i=s*o,c=t=>e[i+j(t,0,n-1)*a],l=c(0)*r;for(let e=0;e<=r;e++)l+=c(e);for(let e=0;e<n;e++)t[i+e*a]=l/(r*2+1),l+=c(e+r+1)-c(e-r)}}let o=new Float32Array(t*n);for(let r=0;r<2;r++)a(r?o:e,i,t,n,1,t),a(i,o,n,t,t,1);return o}function nt({fields:e,width:t,height:n}){let r=(t,n,r,i)=>{let a=0,o=0;for(let s=0;s<t;s++){let c=n+s*r;if(e[c*4+1]>90&&e[(c+i)*4+1]>110){if(++a>=Math.max(3,Math.ceil(t*.014)))return 1;o++}else a=0}return+(o>t*.06)},i=Math.min(t-1,2),a=Math.min(n-1,2)*t;return[r(n,0,t,i),r(n,t-1,t,-i),r(t,t*(n-1),1,-a),r(t,0,1,a)]}function rt({width:e,height:t,fields:n,color:r,alpha:i,picture:a}){if(a)return r;let o=r.slice(),s=new Uint8Array(e*t),c=new Int32Array(e*t),l=0,u=0;for(let r=0;r<e*t;r++){if(n[4*r+1]<241)continue;s[r]=1;let t=r%e;(t&&n[4*r-3]<241||t+1<e&&n[4*r+5]<241||n[4*(r-e)+1]<241||n[4*(r+e)+1]<241)&&(c[u++]=r)}let d=(e,t)=>{if(s[e])return;let a=s[e]=s[t]+1,l=n[e*4+1]/255,d=j(i?1-l*4:(1-l)*1.18);for(let n=0;n<3;n++){let i=4*e+n;o[i]=Math.round(r[i]+d*(o[4*t+n]-r[i]))}a<11&&(c[u++]=e)};for(;l<u;){let n=c[l++];n%e&&d(n-1,n),n%e<e-1&&d(n+1,n),n>=e&&d(n-e,n),n<e*(t-1)&&d(n+e,n)}return o}function it(e){if(e.picture)return!0;if(e.alpha)return!1;let[t,n,,r]=nt(e);return!!(t&&n||r&&(t||n))}function at(e,t){let{width:n,height:r,fields:i,color:a}=e;if(t.length!==n*r)throw Error(`mask`);let o=new Uint8Array(t.length);for(let n=0;n<t.length;n++)o[n]=i[4*n+2],e.alpha&&(t[n]=Math.min(t[n],a[4*n+3]));if(!M(t,n,r).count)throw Error(`mask`);let s=function(e,t,n){let{width:r,height:i,color:a}=e,{mode:o,mask:s}=e.alpha?{mode:`alpha`,mask:t}:function(e,t,n,r){let i=n*r,a=0,o=0,s=0,c=0;for(let t=0;t<i;t++){let r=e[t];r>=128&&a++,r>=230&&o++,r>35&&r<220&&s++,r>=128!=(t>=n&&e[t-n]>=128)&&c++,r>=128!=(t%n!==0&&e[t-1]>=128)&&c++}let l={mode:`scene`,mask:e};if(a<i*.01||a>i*.955)return l;let u=c/Math.sqrt(a);if(s<a*.35&&o>a*.68&&u<26)return{mode:`model`,mask:e};if(!t)return l;let d=new Uint32Array(256),f=0,p=0;for(let e of t)d[e]++,f+=e,p+=e*e;let m=0,h=0,g=0,U=0;for(let e=0;e<255;e++){if(g+=d[e],U+=d[e]*e,!g||g===i)continue;let t=U/g-(f-U)/(i-g),n=g*(i-g)*t*t;n>m&&(m=n,h=e)}if(m<.68*(i*p-f*f)||!m)return l;let W=h+1;for(;W<255&&!d[W];)W++;h=(h+W)/2;let y=0,b=0,x=0,S=0,C=0;for(let r=0;r<i;r++){let i=t[r]>h;e[r]>175&&(y++,i&&b++),i&&(x++,e[r]>=128&&S++),i!==(r>=n&&t[r-n]>h)&&C++,i!==(r%n!==0&&t[r-1]>h)&&C++}if(x<i*.023||x>i*.9||y===0||b<y*.86||S<x*.265||C>16*Math.sqrt(x))return l;let w=new Uint8Array(i);for(let e=0;e<i;e++){let n=j(.5+(t[e]-h)/36);w[e]=Math.round(255*n*n*(3-2*n))}return{mode:`depth-assisted`,mask:w}}(t,n,r,i);t=s;let c=M(t,r,i),l=o===`scene`;l&&(t.fill(255),c=M(t,r,i));let{left:u,right:d,bottom:f,top:p,count:m}=c,h=(u+d+1)/(2*r)-.5,g=.5-(p+f+1)/(2*i),U=j(Math.min(r/(d-u+1),i/(f-p+1)),1,2.65),[W,y]=function(e,t,n){let r=new Float32Array(t*n),i=0;for(let i=0;i<n;i++)for(let n=0;n<t;n++){let a=n+i*t;e[a]<128||(r[a]=Math.min(n?r[a-1]+1:1,i?r[a-t]+1:1,n&&i?r[a-t-1]+1.414:2))}for(let e=n-1;e>=0;e--)for(let a=t-1;a>=0;a--){let o=a+e*t;r[o]=Math.min(r[o],a<t-1?r[o+1]+1:1,e<n-1?r[o+t]+1:1,a<t-1&&e<n-1?r[o+t+1]+1.414:2),i=Math.max(i,r[o])}return[r,Math.max(1,i)]}(t,r,i),b=new Uint32Array(256);if(n)for(let e=0;e<t.length;e++)t[e]>=128&&b[n[e]]++;let x=N(b,m*.049),S=N(b,m*.974),C=n&&S-x>5,w=new Uint8Array(r*i*4),T=Math.max(1,Math.min(y*.22,Math.min(r,i)*.033)),E=new Uint16Array(t.length),D=new Int32Array(t.length),O=0,ee=0;for(let e=0;e<t.length;e++){let r=W[e],i=e*4,a=Math.sqrt(j(r/y)),o=C?j((n[e]-x)/(S-x)):a,s=C?.77*o+.23*a:a;w[i]=Math.round(255*(.075+.85*s)),w[i+1]=t[e],w[i+2]=n?n[e]:Math.round(255*a),w[i+3]=255,r>=T&&(E[e]=1,D[ee++]=e)}let te=(e,t)=>{E[e]||(E[e]=E[t]+1,w[4*e]=w[4*t],D[ee++]=e)};for(;O<ee;){let e=D[O++];if(E[e]>T+28)break;e%r>0&&te(e-1,e),e%r!==r-1&&te(e+1,e),e>=r&&te(e-r,e),e<r*(i-1)&&te(e+r,e)}if(C&&!l){let e=new Uint8Array(r*i);for(let t=0;t<e.length;t++)e[t]=w[t*4];let t=tt(e,r,i,Math.max(2,Math.round(T*.87)));for(let n=0;n<e.length;n++){let r=j(1.42-W[n]/(2.22*T));w[4*n]=Math.round(e[n]+r*(t[n]-e[n]))}}return l||function(e,t,n,r,i,a){let o=n*r,s=new Float32Array(o),c=new Float32Array(o);for(let t=0;t<o;t++)s[t]=c[t]=e[i*t];let l=(e,n,r)=>{t[n]&&(s[e]=Math.min(s[e],s[n]+r),c[e]=Math.max(c[e],c[n]-r))};for(let e of[1,-1])for(let r=0;r<o;r++){let i=e>0?r:o-1-r;if(!t[i])continue;let s=i%n;s-e>=0&&s-e<n&&l(i,i-e,a),l(i,i-e*n,a),s>0&&l(i,i-e*n-1,a*Math.SQRT2),s<n-1&&l(i,i-e*n+1,a*Math.SQRT2)}for(let n=0;n<o;n++)t[n]&&(e[i*n]=Math.round((s[n]+c[n])*.5))}(w,E,r,i,4,1505.28/Math.max(r,i)),{width:r,height:i,color:a,fields:w,focus:[h,g,U],picture:l,mode:o,alpha:e.alpha}}({width:n,height:r,color:a,alpha:!0},t,o);for(let e=0;e<t.length;e++)i[4*e+1]>20&&(s.fields[e*4]=i[e*4]);return{...e,fields:s.fields}}var ot={name:`CopyShader`,uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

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


		}`},st=class{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error(`THREE.Pass: .render() must be implemented in derived pass.`)}dispose(){}},ct=new e(-1,1,1,-1,0,1),lt=new class extends de{constructor(){super(),this.setAttribute(`position`,new g([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute(`uv`,new g([0,2,0,0,2,0],2))}},ut=class{constructor(e){this._mesh=new U(lt,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,ct)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}},dt=class extends st{constructor(e,t=`tDiffuse`){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof y?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=re.clone(e.uniforms),this.material=new y({name:e.name===void 0?`unspecified`:e.name,defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new ut(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?e.setRenderTarget(null):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil)),this._fsQuad.render(e)}dispose(){this.material.dispose(),this._fsQuad.dispose()}},en=class extends st{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){let r=e.getContext(),i=e.state,a,o;i.buffers.color.setMask(!1),i.buffers.depth.setMask(!1),i.buffers.color.setLocked(!0),i.buffers.depth.setLocked(!0),this.inverse?(a=0,o=1):(a=1,o=0),i.buffers.stencil.setTest(!0),i.buffers.stencil.setOp(r.REPLACE,r.REPLACE,r.REPLACE),i.buffers.stencil.setFunc(r.ALWAYS,a,0xffffffff),i.buffers.stencil.setClear(o),i.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),i.buffers.color.setLocked(!1),i.buffers.depth.setLocked(!1),i.buffers.color.setMask(!0),i.buffers.depth.setMask(!0),i.buffers.stencil.setLocked(!1),i.buffers.stencil.setFunc(r.EQUAL,1,0xffffffff),i.buffers.stencil.setOp(r.KEEP,r.KEEP,r.KEEP),i.buffers.stencil.setLocked(!0)}},tn=class extends st{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}},nn=class{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){let n=e.getSize(new w);this._width=n.width,this._height=n.height,t=new O(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:a}),t.texture.name=`EffectComposer.rt1`}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name=`EffectComposer.rt2`,this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new dt(ot),this.copyPass.material.blending=0,this.clock=new C}swapBuffers(){let e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){let t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){e===void 0&&(e=this.clock.getDelta());let t=this.renderer.getRenderTarget(),n=!1;for(let t=0,r=this.passes.length;t<r;t++){let r=this.passes[t];if(r.enabled!==!1){if(r.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(t),r.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),r.needsSwap){if(n){let t=this.renderer.getContext(),n=this.renderer.state.buffers.stencil;n.setFunc(t.NOTEQUAL,1,0xffffffff),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),n.setFunc(t.EQUAL,1,0xffffffff)}this.swapBuffers()}en!==void 0&&(r instanceof en?n=!0:r instanceof tn&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){let t=this.renderer.getSize(new w);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,(e=this.renderTarget1.clone()).setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;let n=this._width*this._pixelRatio,r=this._height*this._pixelRatio;this.renderTarget1.setSize(n,r),this.renderTarget2.setSize(n,r);for(let e=0;e<this.passes.length;e++)this.passes[e].setSize(n,r)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}},rn=class extends st{constructor(e,t,n=null,r=null,i=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=r,this.clearAlpha=i,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this._oldClearColor=new E}render(e,t,n){let r=e.autoClear,i,a;e.autoClear=!1,this.overrideMaterial!==null&&(a=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(i=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==1&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(i),this.overrideMaterial!==null&&(this.scene.overrideMaterial=a),e.autoClear=r}},an={name:`LuminosityHighPassShader`,uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new E(0)},defaultOpacity:{value:0}},vertexShader:`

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

		}`},on=class e extends st{constructor(e,t=1,n,r){super(),this.strength=t,this.radius=n,this.threshold=r,this.resolution=e===void 0?new w(256,256):new w(e.x,e.y),this.clearColor=new E(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let i=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);this.renderTargetBright=new O(i,o,{type:a}),this.renderTargetBright.texture.name=`UnrealBloomPass.bright`,this.renderTargetBright.texture.generateMipmaps=!1;for(let e=0;e<this.nMips;e++){let t=new O(i,o,{type:a});t.texture.name=`UnrealBloomPass.h`+e,t.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(t);let n=new O(i,o,{type:a});n.texture.name=`UnrealBloomPass.v`+e,n.texture.generateMipmaps=!1,this.renderTargetsVertical.push(n),i=Math.round(i/2),o=Math.round(o/2)}let s=an;this.highPassUniforms=re.clone(s.uniforms),this.highPassUniforms.luminosityThreshold.value=r,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new y({uniforms:this.highPassUniforms,vertexShader:s.vertexShader,fragmentShader:s.fragmentShader}),this.separableBlurMaterials=[];let c=[3,5,7,9,11];i=Math.round(this.resolution.x/2),o=Math.round(this.resolution.y/2);for(let e=0;e<this.nMips;e++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(c[e])),this.separableBlurMaterials[e].uniforms.invSize.value=new w(1/i,1/o),i=Math.round(i/2),o=Math.round(o/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;let l=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=l,this.bloomTintColors=[new D(1,1,1),new D(1,1,1),new D(1,1,1),new D(1,1,1),new D(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=re.clone(ot.uniforms),this.blendMaterial=new y({uniforms:this.copyUniforms,vertexShader:ot.vertexShader,fragmentShader:ot.fragmentShader,blending:2,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new E,this._oldClearAlpha=1,this._basic=new W,this._fsQuad=new ut(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),r=Math.round(t/2);this.renderTargetBright.setSize(n,r);for(let e=0;e<this.nMips;e++)this.renderTargetsHorizontal[e].setSize(n,r),this.renderTargetsVertical[e].setSize(n,r),this.separableBlurMaterials[e].uniforms.invSize.value=new w(1/n,1/r),n=Math.round(n/2),r=Math.round(r/2)}render(t,n,r,i,a){t.getClearColor(this._oldClearColor),this._oldClearAlpha=t.getClearAlpha();let o=t.autoClear;t.autoClear=!1,t.setClearColor(this.clearColor,0),a&&t.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=r.texture,t.setRenderTarget(null),t.clear(),this._fsQuad.render(t)),this.highPassUniforms.tDiffuse.value=r.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,t.setRenderTarget(this.renderTargetBright),t.clear(),this._fsQuad.render(t);let s=this.renderTargetBright;for(let n=0;n<this.nMips;n++)this._fsQuad.material=this.separableBlurMaterials[n],this.separableBlurMaterials[n].uniforms.colorTexture.value=s.texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionX,t.setRenderTarget(this.renderTargetsHorizontal[n]),t.clear(),this._fsQuad.render(t),this.separableBlurMaterials[n].uniforms.colorTexture.value=this.renderTargetsHorizontal[n].texture,this.separableBlurMaterials[n].uniforms.direction.value=e.BlurDirectionY,t.setRenderTarget(this.renderTargetsVertical[n]),t.clear(),this._fsQuad.render(t),s=this.renderTargetsVertical[n];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,t.setRenderTarget(this.renderTargetsHorizontal[0]),t.clear(),this._fsQuad.render(t),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,a&&t.state.buffers.stencil.setTest(!0),this.renderToScreen?t.setRenderTarget(null):t.setRenderTarget(r),this._fsQuad.render(t),t.setClearColor(this._oldClearColor,this._oldClearAlpha),t.autoClear=o}_getSeparableBlurMaterial(e){let t=[];for(let n=0;n<e;n++)t.push(.39894*Math.exp(-.5*n*n/(e*e))/e);return new y({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new w(.5,.5)},direction:{value:new w(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`varying vec2 vUv;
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
				}`})}_getCompositeMaterial(e){return new y({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`varying vec2 vUv;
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
				}`})}};on.BlurDirectionX=new w(1,0),on.BlurDirectionY=new w(0,1);var sn={name:`OutputShader`,uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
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

		}`},cn=class extends st{constructor(){super(),this.uniforms=re.clone(sn.uniforms),this.material=new o({name:sn.name,uniforms:this.uniforms,vertexShader:sn.vertexShader,fragmentShader:sn.fragmentShader}),this._fsQuad=new ut(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},se.getTransfer(this._outputColorSpace)===`srgb`&&(this.material.defines.SRGB_TRANSFER=``),this._toneMapping===1?this.material.defines.LINEAR_TONE_MAPPING=``:this._toneMapping===2?this.material.defines.REINHARD_TONE_MAPPING=``:this._toneMapping===3?this.material.defines.CINEON_TONE_MAPPING=``:this._toneMapping===4?this.material.defines.ACES_FILMIC_TONE_MAPPING=``:this._toneMapping===6?this.material.defines.AGX_TONE_MAPPING=``:this._toneMapping===7?this.material.defines.NEUTRAL_TONE_MAPPING=``:this._toneMapping===5&&(this.material.defines.CUSTOM_TONE_MAPPING=``),this.material.needsUpdate=!0),this.renderToScreen===!0?e.setRenderTarget(null):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil)),this._fsQuad.render(e)}dispose(){this.material.dispose(),this._fsQuad.dispose()}},ln={night:{sky:[329751,3422564],fog:2432585,shell:2502720,trim:4479091,led:7468287,room:157837,glass:1057080,light:0xffdfc9,sun:0xffede0,rim:6872831,ground:9347518,exposure:1,sheen:.83,id:0},dusk:{sky:[3751282,0xffb998],fog:0xad7480,shell:0xb3a199,trim:6443356,led:0xffd8b2,room:6643043,glass:3813955,light:0xffe0b0,sun:0xffceb2,rim:8630783,ground:0xdeb29e,exposure:.98,sheen:.38,id:1},gallery:{sky:[9150126,0xf2efe4],fog:0xd3d2cc,shell:0xd6d5cf,trim:7303277,led:0xfdf4db,room:9869715,glass:4542554,light:0xfff6d3,sun:0xfff4de,rim:0xf7fcff,ground:0xc2bcbc,exposure:.94,sheen:.18,id:2}};function un(e,t,n,r=``){let i=n+r;return e.customProgramCacheKey=()=>i,e.onBeforeCompile=e=>{Object.assign(e.uniforms,t),e.vertexShader=`varying vec2 vPanel; varying vec3 vLocal;
`+e.vertexShader.replace(`#include <uv_vertex>`,`#include <uv_vertex>
vPanel=uv;vLocal=position;`),e.fragmentShader=e.fragmentShader.replace(`#include <shadowmap_pars_fragment>`,`
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  float lightArea(float radius){
    float centre=getShadowMask();
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      vec3 p=vDirectionalShadowCoord[0].xyz/vDirectionalShadowCoord[0].w;
      float theta=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec2 disk=vec2(cos(theta),sin(theta))*radius;
      float visibility=0.;
      for(int i=0;i<24;i++){
        vec2 off=disk*sqrt((float(i)+.5)/24.);
        visibility+=texture2DCompare(directionalShadowMap[0],p.xy+off,p.z-.00043);
        disk=mat2(-.737369,.67549,-.67549,-.737369)*disk;
      }
      return mix(centre,visibility/24.,.91);
    #else
      return centre;
    #endif
  }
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
  uniform float clockPhase,stageStyle,hasImage,surfaceMode,physical,water;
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
`,tr=Object.freeze({panelWidth:6800,height:3850,pitch:5});function n(e){let{panelWidth:t,height:n,pitch:r}=tr,i=(e.manual?e.yaw:0)*Math.PI/180;return{left:t,right:t,height:n,bend:e.angle-180,eye:[Math.round(15600*Math.sin(i)),Math.round(-1780+e.pitch*1e3),Math.round(15600*Math.cos(i))],pixels:[t/r,t/r,n/r],gap:[0,0]}}function rr(e,t,n){let r=t<.5?(t*2-1)*e.left:(t*2-1)*e.right,i=e.bend*Math.PI/360;return[r*Math.cos(i),e.height*(.5-n),Math.abs(r)*Math.sin(i)]}function r(e,t){let[n,r,i]=e.eye,[a,o,s]=t,c=e.bend*Math.PI/360,l=a*i-s*n<0?-1:1,u=Math.tan(c)*l,d=(i-u*n)/(i-s+u*(a-n));return[.5+.5*((n+(a-n)*d)/Math.cos(c))/(l<0?e.left:e.right),.5-(r+(o-r)*d)/e.height]}var ar=.8;function or(e){let t=Math.min(3.57,7.26/e);return{width:t*e,height:t,y:-.29}}function sr(e,t,n){let{width:r,height:i,y:a}=or(t),o=a+n.y,s=i*n.scale/2,c=[-.5,0,.5].map(e=>({x:n.x+e*r*n.scale,top:o+s,bottom:o-s}));return cr({...e,height:e.height*ar},c,.127)}function cr(e,t,n=.096){if(!t.length)return[1,0,0];let[r,i,a]=function(e){let[t,n,r]=e.eye,i=(i,a)=>{let[o,s,c]=rr(e,i,a),l=r/(r-c);return[(t+(o-t)*l)/1e3,(n+(s-n)*l)/1e3]},a=e=>{let[t,n]=i(e,0);return{x:t,top:n,bottom:i(e,1)[1]}};return[a(0),a(.5),a(1)]}(e),o=1/0,s=-1/0;for(let{x:e}of t)o=Math.min(o,e),s=Math.max(s,e);function c(e){let c=r.x+n-e*o,l=a.x-n-e*s;if(c>l)return null;let u=Math.max(c,Math.min(l,0)),d=-1/0,f=1/0;for(let{x:o,top:s,bottom:c}of t){let t=o*e+u,l=t<0?r:a,p=t/l.x,m=i.bottom+(l.bottom-i.bottom)*p+n,h=i.top+(l.top-i.top)*p-n;if(d=Math.max(d,m-e*c),(f=Math.min(f,h-e*s))<d)return null}return[e,u,Math.max(d,Math.min(f,0))]}let l=c(1);if(l)return l;let u=0,d=1;for(let e=0;e<17;e++){let e=(u+d)/2;c(e)?u=e:d=e}return c(u)}function lr(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new de,l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let e in d.morphAttributes){if(!i.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;o[e]===void 0&&(o[e]=[]),o[e].push(d.morphAttributes[e])}if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=ur(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=ur(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}return c}function ur(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new ae(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}var{sin:dr,cos:ei,abs:ti,max:ni,min:ri,PI:ii}=Math,P=tr.panelWidth/1e3,ai=tr.height/1e3,oi=1.54,si=P+.18,F=ai*.5;function ci(e){let t=(180-e)*ii/360,n=.56*t;return function(e,r,i=0){let a=ti(e),o=ri(t,a/.56),s=e<0?-1:1,c=ni(0,a-n);return[s*(.56*dr(o)+c*ei(t)),r,-(.56*(1-ei(o))+c*dr(t))+i]}}function li(e,t=.32,n=.41){return new le({color:e,metalness:t,roughness:n,side:2})}function ui(e,t=64){let n=[],r=[],i=[];for(let a=0;a<e.length;a++)for(let o=0;o<=t;o++){n.push(...e[a](o/t)),r.push(o/t,a/(e.length-1));let s=a*(t+1)+o,c=s+t+1;o<t&&a+1<e.length&&i.push(s,s+1,c,c,s+1,c+1)}let a=new de;return a.setAttribute(`position`,new g(n,3)),a.setAttribute(`uv`,new g(r,2)),a.setIndex(i),a.computeVertexNormals(),a}function di(e){let t=new Set,n=new Set;e.traverse(e=>{e.material&&t.add(e.material),e.geometry&&n.add(e.geometry)}),n.forEach(e=>e.dispose()),t.forEach(e=>{e.userData.localMap&&e.map.dispose(),e.dispose()}),e.removeFromParent()}var ea=`
 float glow=0.;
 float scuff=fract(sin(dot(floor(vLocal.xy*vec2(155.,520.)),vec2(34.2,27.6)))*3671.45);
 float plate=1.-smoothstep(.002,.007,abs(fract(vPanel.x*16.+.5)-.5));
 outgoingLight *= (1.-.37*plate)*(.945+scuff*.11)*mix(.24,1.,lightArea(.0046));
`;function ta(e,t,n,r,i=!1){let{source:a,background:o}=r,s=new te,c=ci(t),u=new Map,d=(e,t,n)=>c(e*(i?.806:1),t,n),f=un(li(e.shell,e.sheen,e.id?.82:.38),{},e.id?`
 float glow=0.;
 vec2 section=vec2(vPanel.x*13.96-.22,vLocal.y+.41);
 float sun=smoothstep(.11,.86,vPanel.x);
 float rake=.32+.39*sun+.13*max(.0,sin(section.x*1.55));
 outgoingLight*=formed(section)*mix(.26,1.,lightArea(.0046));
 outgoingLight*=mix(vec3(.52,.61,.77),vec3(1.31,1.017,.876),rake);
`:ea,e.id?dn:``),p=un(li(e.trim,.68,.27),{},ea),m=un(li(1119777,.43,.31),{},ea),h=un(li(e.id?0xd5b599:0x9ab8c4,.49,.42),{},ea),g=new W({color:new E(e.led).multiplyScalar(2.46),side:2}),y=new W({color:new E(e.light).multiplyScalar(3.95),side:2}),b=new W({color:new E(3,.025,.008),side:2}),x={value:new E(e.led)},C=a.name===`silk`||a.name===`iris`?2:0,{color:T,data:D}=a.layers[C],O=r.root.children[C],{width:ee,height:ne}=O.geometry.parameters,re={value:new l},ie={value:0};s.userData.physical=ie;let ae={physical:ie,water:{value:+(a.name===`silk`)},plate:{value:o?.texture||T},hasImage:{value:+!!o},clockPhase:n,stageStyle:{value:e.id},tint:x,worldToRelief:re,reliefSize:{value:new w(ee,ne)},subject:{value:T},coverage:{value:D}},oe=e=>Math.round(1e3*e/tr.pitch),se=oe(P*2*(i?.806:1));function ce(t,n,r){let i={...ae,surfaceMode:{value:t},triads:{value:new w(n,r)}};return un(li(e.room,t?.23:.05,t?.43:.64),i,`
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
  float visibility=lightArea(plaza?.0052:.0095);
  if(plaza){
    if(surfaceMode>.5)c*=formed(vec2(13.6*p.x,1.54*p.y))*.77;
    // Broad occlusion near the subject complements the directional
    // shadow. The emitter is the moving mesh in the current scene.
    vec3 s=(worldToRelief*vec4(vLocal,1.)).xyz;
    vec2 st=s.xy/reliefSize+.5;
    float occ=textureLod(coverage,st,6.).g;
    float valid=step(max(abs(st.x-.5),abs(st.y-.5)),.5);
    c*=1.-occ*valid*.52*exp(-abs(s.z)*.139)*(1.-physical);
  }
  vec3 dark=plaza?vec3(.108,.127,.179):vec3(.105,.17,.245);
  dark=mix(dark,vec3(.225,.267,.333),hasImage);
  c*=mix(dark,vec3(1.),visibility);
  outgoingLight=(c+outgoingLight*.076)*mix(lattice(p),vec3(1.),physical);
  // Broad optical bloom is for the blended display. Once the emitters
  // are resolved, the same blur would fill the black potting compound.
  vec2 footprint=fwidth(p)*triads;
  float glow=.66*mix(.014,1.,smoothstep(.145,.54,max(footprint.x,footprint.y)));
`,er)}let le=ce(0,se,oe(ai)),ue=ce(1,se,oe(oi)),de=ce(1,oe(oi),oe(ai)),k=un(li(e.glass,.76,.16),ae,`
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
`);function A(e,t){u.has(e)||u.set(e,[]),u.get(e).push(t)}function et(e,t,n=-si,r=si,i=80){A(e,ui(t.map(([e,t])=>i=>d(n+(r-n)*i,e,t)),i))}function j(e,t,n,r,i,a,o){et(e,[[t,r],[n,r]],i,a,o)}function M(e,t,n,r,i=.17,a=.022){et(e,[[t,r-i],[t,r-a],[t+.4*a,r-.24*a],[t+a,r],[n-a,r],[n-.4*a,r-.24*a],[n,r-a],[n,r-i]])}j(le,-F,F,-1.54,-P,P,100),et(ue,[[F,-1.54],[F,.008]],-P,P),et(ue,[[-F,.008],[-F,-1.54]],-P,P);for(let e of[-1,1]){let t=e*P;A(de,ui([e=>d(t,-F,-1.54+e*oi),e=>d(t,F,-1.54+e*oi)],2)),j(p,-F-.16,F+.16,.04,Math.min(t,si*e),Math.max(t,si*e),1),j(g,-F,F,.043,t-.009,t+.009,1),A(f,ui([t=>d(e*si,-F-.29,-1.85+t*1.92),t=>d(e*si,F+.34,-1.85+t*1.92)],2))}for(let e of[-1,1]){let t=F*e,n=(n,r,i,a)=>j(n,Math.min(t+e*r,t+e*i),Math.max(t+e*r,t+e*i),a);n(g,.001,.029,.018),n(m,.029,.061,.016),M(p,Math.min(t+e*.06,t+e*.187),Math.max(t+e*.06,t+e*.187),.105,.28,.024),n(h,.065,.08,.108),n(m,.186,.222,.042)}if(e.id!==2){let t=F+.43,n=i?.83:1,r=(e,r,i,a,o,s,c)=>function(e,t,n,r,i,a,o){A(e,new S(i,a,o).translate(t,n,r))}(e,r*n,t+i,a-2.61,o*n,s,c);r(f,-.67,.195,0,2.64,.584,.93),r(p,-.67,.493,0,2.72,.045,1.01),r(m,-.79,.229,.47,1.97,.36,.018);for(let e=0;e<6;e++)r(p,-.79,.097+e*.053,.497,1.93,.022,.025);r(m,-1.21,.572,0,1.04,.13,.53),r(f,-1.21,.653,0,1.18,.031,.63);for(let e=0;e<9;e++)r(p,.22+.241*e,.192,-1.19,.017,.518,.019);r(h,1.18,.45,-1.19,1.953,.022,.025),r(p,1.18,.311,-1.19,1.953,.02,.017),r(m,-1.59,.74,0,.024,.31,.024),e.id===0&&r(b,-1.59,.918,0,.047,.042,.047)}M(f,F+.205,F+.344,.145,1.89,.028),M(p,F+.335,F+.4,.265,2.07,.014),j(m,F+.394,F+.427,.2),j(f,F+.414,F+.5,-.025),M(f,-F-.55,-F-.21,.14,1.82,.047),j(p,-F-.48,-F-.468,.145),j(g,-F-.535,-F-.516,.114),M(m,-F-.72,-F-.55,.01,1.12,.018);let N=-F-.65;j(k,N-8.8,N,-.282,-si+.04,si-.04);for(let e=0;e<8;e++){let t=N-1.1*e-.01;M(f,t-.114,t-.002,-.14,.23,.013),j(p,t-.07,t-.062,-.13)}for(let e=-12;e<=12;e++){let t=e*(si-.06)/12,n=e===0?.055:.016;j(m,N-8.8,N,-.18,t-n,t+n,1),j(p,N-8.8,N,-.161,t-n,t-n+.013,1)}for(let e=-10;e<=10;e++){let t=.65*e;j(m,N+.141,N+.179,.148,t-.096,t+.096,1),j(y,N+.145,N+.163,.15,t-.032,t+.032,1),e%2==0&&(j(p,N+.192,N+.217,.151,t-.023,t+.023,1),j(h,N+.212,N+.217,.153,t-.023,t+.023,1))}for(let[e,t]of u){let n=new U(t.length===1?t[0]:lr(t),e);t.length>1&&t.forEach(e=>e.dispose()),(e===k||e===le||e===ue||e===de)&&(n.onBeforeRender=()=>re.value.copy(O.matrixWorld).invert()),n.receiveShadow=!0,n.name=e===le?`LED • L / R`:e===ue||e===de?`Alcove`:e===k?`Curtain`:`Cabinet`,s.add(n)}return s}function na(e){return()=>(e=1664525*e+0x3c6ef35f>>>0)/4294967296}function ra(e,t,n=!1){let r=document.createElement(`canvas`);r.width=n?1024:168,r.height=n?180:640;let i=r.getContext(`2d`),a=!n&&e.length===2;if(i.fillStyle=a?`#151119`:`#0b101e`,i.fillRect(0,0,r.width,r.height),i.lineWidth=n?6:4,i.strokeStyle=t,a){i.beginPath(),i.roundRect(12,10,144,620,61),i.stroke();for(let e of[60,320,580])i.beginPath(),i.arc(84,e,6,0,Math.PI*2),i.stroke()}else if(n){i.fillStyle=t;for(let e of[28,696])i.fillRect(e,86,300,6);i.beginPath(),i.moveTo(21,15),i.lineTo(1005,15),i.moveTo(21,164),i.lineTo(1005,164),i.stroke()}else i.strokeRect(7,7,r.width-14,r.height-14);if(i.fillStyle=t,i.textAlign=`center`,i.textBaseline=`middle`,n)i.font=`bold 98px system-ui, sans-serif`,i.fillText(e,512,96);else{i.font=`800 111px system-ui, sans-serif`;for(let t=0;t<e.length;t++)i.fillText(e[t],84,a?200+249*t:640*(t+.5)/e.length)}let o=new ne(r);return o.colorSpace=f,o}var ia=`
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
}`,aa=e=>`./`+e,oa=new t,sa={silk:[`silk-back`,`silk-tail`,`silk`,`silk-fin`],iris:[`iris-outer`,`iris-middle`,`iris`,`iris-heart`],frame:[`frame-body`,`frame`]};function ca(e,t){return t&&(e.colorSpace=f),e.anisotropy=4,e.wrapS=e.wrapT=A,e}function la(e,t,n,r){let i=new x(e,t,n,k,ue);return i.flipY=!0,i.generateMipmaps=!0,i.minFilter=u,i.magFilter=s,i.needsUpdate=!0,ca(i,r)}async function ua(e){let t=await Promise.all(sa[e].map(async e=>{let[t,n]=await Promise.all([e+`.webp`,e+`-da.png`].map(e=>oa.loadAsync(aa(`art/`+e))));return{color:ca(t,!0),data:ca(n,!1)}}));return{name:e,layers:t,aspect:t[0].color.image.width/t[0].color.image.height}}function da(e){e?.layers.forEach(({color:e,data:t})=>{e.dispose(),t.dispose()})}var eo=`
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
  vWater=uTail+uFin;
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
  // Articulate the jaw from a hinge behind the lips and track the lens
  // with a slight pupil turn. Only the front body sheet owns this motion.
  float gasp=.5+.5*cos(3.*uTime+.34);
  // Fade across the cheek continuously. With d*exp(-k*d*d) the
  // vertical derivative cannot invert the surface at the jaw line.
  float jaw=uv.y-.491;
  float lip=uFace*smoothstep(.781,.836,uv.x)*exp(-229.*jaw*jaw);
  transformed.x+=lip*(.045*gasp-.021);
  transformed.y+=lip*jaw*1.98*gasp;
  vec2 eyeDistance=(uv-vec2(.741,.563))*vec2(10.,6.67);
  float pupil=1.-smoothstep(.17,.40,length(eyeDistance));
  transformed.xy+=uFace*pupil*vec2(.031*sin(uTime-.65),.014*cos(2.*uTime));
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
      float arc=.008+.195*pow(abs(uv.y-.475)*1.9,2.);
      float cut=min(margin.x+1.-uEdge.x,margin.y+1.-uEdge.y)-arc;
      float crown=margin.w+1.-uEdge.w-.012-.112*pow(abs(uv.x-.5)*2.,2.);
      float wide=smoothstep(.75,1.16,uWrap.z);
      vPaper.y=smoothstep(.0,mix(.079,.027,wide),min(cut,crown));
      float side=1.-smoothstep(-.006,.162,cut);
      // A shallow return gives the shoulder a rounded silhouette at the
      // largest orbit. Keep its tip local even with a very narrow lens.
      float shoulder=1.-smoothstep(.045,.269,cut);
      q.y-=.218*side*smoothstep(.57,.856,uv.y);
      q.x+=(uEdge.y-uEdge.x)*shoulder*(.158+.144*cos((uv.y-.422)*9.15));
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
`;function to(e,t,n,r,i){let a={uWrap:t.wrap,uLayout:t.layout,uEye:t.eye,uEdge:t.edge,uJamb:t.jamb,uLip:t.lip,uFit:t.placement,uField:{value:t.depth.texture},uTime:t.clock,uTexel:{value:1/r},uCliff:{value:n?.155:.235},uMultisample:t.multisample,uFace:{value:t.face},uTail:{value:t.tail},uFin:{value:t.fin},uRear:{value:t.rear},uDirect:{value:n?.71:.77}};n&&(e.defines={...e.defines,[t.full?`CR_PICTURE`:`CR_CONTACTS`]:1},i&&!t.full&&(e.defines.CR_SOFT=1)),e.customProgramCacheKey=()=>i?`relief.2`:`caster.2`,e.onBeforeCompile=e=>{Object.assign(e.uniforms,a);let t=`uniform vec4 uWrap; uniform vec4 uLayout; varying vec2 vPaper, vGround; varying float vField, vWater; varying vec3 vVolume;
`;e.vertexShader=t+`uniform vec3 uEye;uniform vec3 uFit;uniform vec4 uEdge;uniform vec2 uJamb;uniform float uLip,uTime,uTail,uFin,uFace,uRear;
`+e.vertexShader.replace(`#include <displacementmap_vertex>`,eo),e.fragmentShader=t+`uniform sampler2D uField; uniform bool uMultisample; uniform float uTexel,uCliff,uDirect,uTime;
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
        `).replace(`#include <normal_fragment_maps>`,ir.normal_fragment_maps.replaceAll(`vNormalMapUv ).xyz`,`vNormalMapUv ).gba`)).replace(`#include <opaque_fragment>`,`
          vec3 lens=normalize(vViewPosition);
          float grazing=pow(1.-clamp(dot(lens,normal),.0,1.),2.4);
          float softbox=pow(max(dot(normal,normalize(lens+vec3(-.68,.88,.24))),0.),42.);
          outgoingLight=outgoingLight*.48 + diffuseColor.rgb*(uDirect-.054)*(.83+.17*texture2D(aoMap,vGround).r);
          outgoingLight+=vec3(.042,.125,.18)*grazing+vec3(.116,.158,.18)*softbox;
          #ifdef CR_CONTACTS
            outgoingLight*=vPaper.x;
          #endif
          if(vWater>.5){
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
          #include <opaque_fragment>
          #if defined(ALPHA_TO_COVERAGE) || defined(CR_SOFT)
            gl_FragColor.a=coverage;
          #else
            gl_FragColor.a=.38;
          #endif
        `))}}var no=`modulepreload`,ro={},io={},ao=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},oo=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=function(e,t){return new URL(e,t).href}(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=i.pathname.endsWith(`.css`);return ao(ro,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?io[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:no,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete io[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(io[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},{min:so,max:co,atan:lo,PI:uo,sin:es,cos:ts}=Math,ns={stage:`night`,angle:90,relief:1,breakout:1,scale:1,x:0,y:0,yaw:0,pitch:0,zoom:1,manual:!1,background:!0,whole:!1},rs=(e,t,n=1)=>e.manual?e.yaw:-14.4*(n<.82?.76:1)*Math.cos(t*uo*2+.25);function is(e,t){let n=e.getContext(`webgl2`,{antialias:!1,alpha:!1,powerPreference:`high-performance`,preserveDrawingBuffer:!0});if(!n)throw Error(`webgl2`);let r=new i({canvas:e,context:n,alpha:!1,preserveDrawingBuffer:!0});r.shadowMap.enabled=!0,r.shadowMap.type=2,r.toneMapping=4,r.outputColorSpace=f;let o=new d,l=new T(38,1,.15,190),u=r.extensions.has(`EXT_color_buffer_float`)||r.extensions.has(`EXT_color_buffer_half_float`),g=new nn(r,new O(1,1,{type:u?a:ue,samples:t?0:Math.min(4,n.getParameter(n.MAX_SAMPLES))})),x=new on(new w(1,1),.55,.35,.78);x.materialHighPassFilter.fragmentShader=x.materialHighPassFilter.fragmentShader.replace(`texel, alpha`,`texel, texel.a * alpha`);let C=new cn;C.material.fragmentShader=C.material.fragmentShader.replace(`gl_FragColor = texture2D( tDiffuse, vUv );`,`
    gl_FragColor = texture2D( tDiffuse, vUv );
    vec2 corner=vUv-.5;
    gl_FragColor.rgb*=1.-.385*dot(corner,corner);
    gl_FragColor.a=1.;
 `),g.addPass(new rn(o,l)),u&&g.addPass(x),g.addPass(C);let ne={value:0},re=function(e){let t=new ut,n=new Map,r=e.extensions.has(`EXT_color_buffer_float`)||e.extensions.has(`EXT_color_buffer_half_float`);function i(e,t,n=!1){return new O(e,t,{depthBuffer:!1,stencilBuffer:!1,type:n&&r?a:ue,minFilter:s,magFilter:s})}function o(r,i,a){let o=n.get(r);if(!o){let e=Object.fromEntries(Object.keys(i).map(e=>[e,{value:null}]));o=new y({vertexShader:`
varying vec2 st;
void main(){ st=uv; gl_Position=vec4(position.xy,0.,1.); }`,fragmentShader:`varying vec2 st;
`+r,uniforms:e,depthTest:!1,depthWrite:!1,toneMapped:!1}),n.set(r,o)}for(let[e,t]of Object.entries(i))o.uniforms[e].value=t;t.material=o,e.setRenderTarget(a),t.render(e);for(let e of Object.keys(i))o.uniforms[e].value=null;return a}let c=[];function l(e,t,n){return c[e]?c[e].setSize(t,n):c[e]=i(t,n),c[e]}return{relief:function(t,n){let{width:r,height:a}=t.image,s=Math.min(1,(n?512:896)/Math.max(r,a)),c=Math.max(2,Math.round(r*s)),l=Math.max(2,Math.round(a*s)),u=e.getRenderTarget(),d=o(ia,{src:t,dir:new w(1/c,0)},i(c,l,!0)),f=o(ia,{src:d.texture,dir:new w(0,1/l)},i(c,l,!0)),p=o(`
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
}`,{src:f.texture,pixel:new w(1/c,1/l)},i(c,l));return e.setRenderTarget(u),d.dispose(),{depth:f,surface:p}},inpaint:function(t,n){let r=e.getRenderTarget(),{width:a,height:s}=t.image,c=Math.max(2,Math.round(a*.5)),u=Math.max(2,Math.round(s*.5)),d=0,f=i(c,u);f.texture.generateMipmaps=!0,f.texture.minFilter=p;let m=function(){let t=e.getContext(),n=t.getExtension(`EXT_disjoint_timer_query_webgl2`);if(!n||t.getQuery(n.TIME_ELAPSED_EXT,t.CURRENT_QUERY))return()=>{};let r=t.createQuery(),i=performance.now();return r?(t.beginQuery(n.TIME_ELAPSED_EXT,r),()=>{function e(){if(t.isContextLost())return;if(t.getParameter(n.GPU_DISJOINT_EXT)||performance.now()-i>1e4){t.deleteQuery(r);return}if(!t.getQueryParameter(r,t.QUERY_RESULT_AVAILABLE)){requestAnimationFrame(e);return}let a=t.getQueryParameter(r,t.QUERY_RESULT)/1e6;t.deleteQuery(r),a>0&&performance.measure(`creaseray-inpaint-gpu`,{start:i,duration:a})}t.endQuery(n.TIME_ELAPSED_EXT),requestAnimationFrame(e)}):()=>{}}();try{let e=[o(`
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
}`,{rgb:t,mask:n,stepPx:new w(1.55/c,1.55/u)},l(d++,c,u))];for(;c>1||u>1;){c=Math.ceil(c/4),u=Math.ceil(u/4);let t=new w(.25/c,.25/u);e.push(o(`
uniform sampler2D src;
uniform vec2 delta;
void main(){
  vec2 d=delta;
  vec4 v=texture2D(src,st+d)+texture2D(src,st-d)
        +texture2D(src,st+d*vec2(-1.,1.))+texture2D(src,st+d*vec2(1.,-1.));
  gl_FragColor=v/max(1.,v.a);
}`,{src:e.at(-1).texture,delta:t},l(d++,c,u)))}let r=e.pop();for(;e.length;){let t=e.pop(),n=e.length?l(d++,t.width,t.height):f;r=o(`
uniform sampler2D src,coarse;
void main(){
  vec4 known=texture2D(src,st);
  gl_FragColor=known+(1.-known.a)*texture2D(coarse,st);
}`,{src:t.texture,coarse:r.texture},n)}return f}catch(e){throw f.dispose(),e}finally{m(),e.setRenderTarget(r)}},dispose(){t.dispose(),c.forEach(e=>e.dispose()),n.forEach(e=>e.dispose())}}}(r),ae=function(e,t){let n=new et(0xffefe0,.38),r=new et(9236223,.34),i=new ee(0xeaf3ff,9675706,1.16);n.castShadow=!0,n.shadow.mapSize.set(2048,2048),Object.assign(n.shadow.camera,{left:-7.2,right:7.2,bottom:-5.4,top:5.4,near:.2,far:30}),n.shadow.camera.updateProjectionMatrix(),n.shadow.bias=-36e-5,n.shadow.normalBias=.008,n.shadow.radius=3.5,n.target.position.set(0,0,-.54),r.position.set(-3,2,-5),e.add(n,n.target,r,i);let a=new nr(t),o,s;return{stage:function(c){s=c.id===1,n.color.set(c.sun),r.color.set(c.rim),i.groundColor.set(c.ground),i.intensity=c.id===0?1.12:c.id===1?1.75:2.05,t.toneMappingExposure=c.exposure;let l=new d;l.background=new E(c.sky[1]).multiplyScalar(.65);let u=new ie(1,1);function f(e,t,n,r,i,a,o){let s=new U(u,new W({color:new E(a).multiplyScalar(o),side:2}));s.position.set(e,t,n),s.scale.set(r,i,1),s.lookAt(0,0,0),l.add(s)}f(0,5,0,10,9,c.sky[0],1.75),f(1,1,-4,8,3.5,c.led,1.2),f(-4,1,0,1,7,c.led,3.5),f(3,2,1,1.25,6,c.light,2.75),f(0,-2,4,6,.65,c.id===0?0xbc2452:c.sky[1],1.8),f(0,5,4,7,.38,c.light,5);let p=a.fromScene(l,.025,.1,30,{size:64});e.environment=p.texture,e.environmentIntensity=.65,o?.dispose(),o=p,u.dispose(),l.children.forEach(e=>e.material.dispose())},animate:function(e,t){t?n.position.set(1.61*Math.cos(e)+.48*Math.sin(e),1.25+.143*Math.cos(e),10.9):s?n.position.set(-.87*Math.cos(e)+.23*Math.sin(e),.54+.17*Math.cos(e),10.85):n.position.set(2.6*Math.cos(e)+.81*Math.sin(e),1.89+.32*Math.cos(e),9),n.intensity=.38+.038*Math.sin(e-.3),r.intensity=.36+.055*Math.cos(e)},dispose(){o?.dispose(),a.dispose(),n.shadow.dispose()}}}(o,r),se=function(){let e=na(1591),t=[];for(let n=0;n<122;n++){let r=n%7,i=.009+.071*e()**3,a=[-3.2,3.65,2.82,-1.6,.4,2.12,-2.31][r];a+=(e()+e()-1)*(r===5?.72:1.25);let o=.08+.09*e(),s=r===5?1.65+e()*.66:r===6?.27+e()*.84:-.41-1.06*e();t.push({phase:e(),rate:n%4==0?2:1,x:a,z:s,drift:o,size:i,cluster:r})}let n=new y({transparent:!0,depthWrite:!1,vertexShader:`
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
   `}),r=new m(new b(1,16,12),n,t.length);r.frustumCulled=!1;let i=new h;return{mesh:r,update:function(e,n){for(let a=0;a<t.length;a++){let o=t[a],s=o.cluster===5,c=(e*o.rate+o.phase)%1,l=(c*2-1)*Math.PI,u=s?n.y+1.72*c:-1.82+3.65*c,d=o.drift*Math.sin(l*2+o.phase*14),f=s?n.x+.17+(.218+o.x-2.05)*c+d*.64:o.x+d+.122*Math.cos(l),p=o.size*(s?.9:.85)*Math.min(1,c*8,(1-c)*7);i.position.set(f,u,(s?n.z+.1+(o.z-2.05)*c:o.z)+Math.sin(l)*.13),i.scale.set(p,p*(.96+.12*Math.sin(l*3)),p),i.updateMatrix(),r.setMatrixAt(a,i.matrix)}r.instanceMatrix.needsUpdate=!0},dispose(){r.geometry.dispose(),n.dispose(),r.dispose()}}}();o.add(se.mesh);let de=function(e,t,n,r){let i=r?a:ue,o=new O(1,1,{type:i}),s=new O(1,1,{type:i,depthBuffer:!1}),c=new w(1,1),l=new ut(new y({uniforms:{tex:{value:o.texture},aperture:{value:c}},vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:`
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
   `,depthTest:!1,depthWrite:!1})),u;return{stage:function(e){u&&di(u),u=function(e){let t=na(e.id===1?19128:3756),n=new d,r=new U(new b(130,40,22),new y({side:1,depthWrite:!1,uniforms:{horizon:{value:new E(e.sky[1])},zenith:{value:new E(e.sky[0])},stageStyle:{value:e.id}},vertexShader:`varying vec3 ray;void main(){ray=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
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
`}));if(r.renderOrder=-20,n.add(r),e.id===2)return n;let i=[],a=[];function o(e,n,r,o,s){let c=new S(o,n+24,s);c.translate(e,(n-24)/2,r),i.push(c),t()>.26&&(i.push(new S(o*.56,.84,s*.53).translate(e-.21,n+.415,r-.03)),t()>.36&&(i.push(new S(.036,2.4,.036).translate(e+.4,n+1.59,r)),a.push(new S(.074,.082,.074).translate(e+.4,n+2.8,r))))}for(let e=0;e<4;e++)for(let n=-10;n<=10;n++){let r=3+t()*3.8;o(7*n+t()*1.3,t()*6+e*3.6+(Math.abs(n)>=2?t()*9:-4),-15-e*10-t()*3,r,4+t()*3)}o(-9.9,2.35,-9.1,4.25,4),o(10.8,3.84,-10.2,5.1,4),o(-13.6,7.38,-6.6,4.35,4),o(12.16,1.82,-3.75,5.2,5),o(15,e.id?5.05:12.75,-16,4,6),o(-16,15,-19,6,7),o(-7.1,e.id?6.15:12.6,-19.85,4.78,5.13),o(7.4,e.id?8.21:14.65,-22.1,5.6,6.27),o(3.35,e.id?4.15:6.47,-19.35,2.73,5.38),o(-1.16,8.83,-26.9,3.86,4.37);let s=new y({uniforms:{fogTone:{value:new E(e.fog)},stageStyle:{value:e.id}},vertexShader:`varying vec3 p,n;void main(){p=position;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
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
`});n.add(new U(lr(i),s)),n.add(new U(lr(a),new W({color:new E(5,.013,.005)}))),i.concat(a).forEach(e=>e.dispose());let c=[],l=[],u=[],f=(e,t,n,r,i,a,o,s=0)=>{let c=new S(i,a,o);s&&c.rotateZ(s),e.push(c.translate(t,n,r))};for(let t=0;t<9;t++){let n=-4.8+t*.96,r=e.id===0?8.14:8.38,i=t%2?1:-1;f(c,r,n,-7.87,1.46,.093,.59),f(l,r,n+.047,-7.56,1.47,.024,.04);for(let e of[-.68,0,.68])f(c,r+e,n+.21,-7.56,.025,.42,.027);f(l,r,n+.404,-7.56,1.39,.022,.033),t<8&&(f(c,r,n+.49,-7.88,1.5,.079,.23,i*.689),f(l,r,n+.83,-7.78,1.5,.029,.022,i*.689)),(t===2||t===5||t===8)&&f(u,r+.378,n-.071,-7.73,.45,.027,.049)}for(let e of[7.52,8.85])f(c,e,-.9,-7.59,.06,7.87,.07);for(let e=0;e<12;e++){let t=-11.82+e*.35;f(c,t,-2.35,-7.01,.078,9.23,.2),f(l,t+.038,-2.35,-6.91,.017,9.23,.06)}for(let e of[-4.89,-2.53,.48,2.36])f(c,-9.87,e,-6.99,4.3,.186,.59),f(l,-9.87,e+.083,-6.69,4.31,.042,.05),f(u,-9.6,e-.105,-6.82,3.21,.018,.025);if(e.id===1){for(let e=0;e<13;e++)f(l,13.23+e*.298,1.8,-12.96,.08,6.3,.32);for(let e=0;e<9;e++){let t=10.18+e*.616;f(c,t,-1.32,-1.15,.083,6.28,.28),f(l,t-.039,-1.32,-1,.031,6.28,.062)}for(let e=0;e<3;e++)f(l,-9.93,2.16+e*.254,-6.95,4.29,.081,.41)}for(let[t,r]of[[c,e.id?[.067,.061,.084]:[.005,.009,.017]],[l,e.id?[.52,.266,.18]:[.095,.115,.155]],[u,[1.74,.802,.323]]]){let e=new W({color:new E(...r)});n.add(new U(lr(t),e)),t.forEach(e=>e.dispose())}function p(e,t,r,i,a,o,s,c=0,l=!1,u=null){let d=ra(o,s,l),p=new W({map:d,color:new E(1.42,1.42,1.42)});p.userData.localMap=!0;let m=new te,h=new U(new ie(i,a),p);m.add(h);let g=[],y=[],b=[];f(g,0,0,-.092,i+.058,a+.063,.178),f(y,0,0,-.039,i+.072,a+.082,.032);let x=Math.sign(e),S=l?.53:.91;for(let e of[-1,1]){let t=e*a*.367;f(b,0,t,-.41,.089,.086,.596),f(b,.39*x,t,-S,1.02,.085,.132),f(y,0,t,-.308,.102,.025,.292),l||(f(b,i*.59*x,t,-.212,i*.29,.11,.487),f(b,.21*x,t-.21,-.511,.719,.067,.089,x*.66),f(y,i*.528*e,0,-.109,.019,a*.85,.035))}let C=new E(s);for(let[e,t]of[[g,C.clone().multiplyScalar(.039).addScalar(.003)],[b,C.clone().multiplyScalar(.1).addScalar(.019)],[y,C.clone().multiplyScalar(.438).addScalar(.02)]]){let n=new W({color:t});m.add(new U(lr(e),n)),e.forEach(e=>e.dispose())}m.position.set(e,t,r),u&&(m.userData.placement=[[e,t],u]),m.rotation.y=c,n.add(m)}return e.id||(function(e){let t=[],n=[],r=[],i=(e,t,n,r,i,a,o)=>e.push(new S(i,a,o).translate(t,n,r));for(let[e,a,o]of[[-.79,0,10],[.54,.52,7.93]]){i(n,e,o/2,a,1.17,o,1.23);for(let n=.46;n<o;n+=.64)i(t,e,n,a,1.24,.044,1.29);for(let n of[-1,1])i(t,e+n*.52,o/2,a+.62,.056,o,.048);i(r,e,o-.12,a,1.24,.102,1.31),i(t,e,o+.34,a,.47,.68,.47),i(t,e,o+2.23,a,.088,3.43,.088);for(let t of[o+2.5,o+3.94])i(r,e,t,a,.13,.15,.13)}for(let[i,a]of[[t,[.137,.059,.048]],[r,[1.17,.058,.034]],[n,[.051,.049,.081]]]){let t=new U(lr(i),new W({color:new E(...a)}));t.userData.portraitOnly=!0,t.position.set(-1.67,6.22,-23.91),t.rotation.y=.17,e.add(t),i.forEach(e=>e.dispose())}}(n),p(-7.69,-.54,-6.51,.76,3.35,`音楽堂`,`#ff2864`,.43),p(-8.76,-1.33,-6.61,.69,2.58,`映画館`,`#30cbff`,.29),p(-9.16,1.82,-6.6,2.61,.54,`光　影`,`#ff859b`,.14,!0),p(9.53,-.55,-7.52,.805,2.96,`夜食`,`#ff6145`,-.64,!1,[7.4,-3.13]),p(9.836,-3.334,-7.04,.623,2.2,`珈琲`,`#5c95ff`,-.21),p(10.58,3.42,-7.78,3.17,.588,`青　空`,`#3e9adb`,-.13,!0),p(14.81,8.61,-12.76,2.9,.58,`食　堂`,`#d76e43`,-.2,!0)),n}(e)},size:function(e,t){let n=Math.min(.78,1136/Math.max(e,t));o.setSize(Math.round(e*n),Math.round(t*n)),s.setSize(o.width,o.height);let r=Math.max(.75,Math.min(e,t)*.00212);c.set(r/e,r/t)},draw:function(){let r=e.getRenderTarget(),i=n.aspect<.82;for(let e of u.children){let{portraitOnly:t,placement:n}=e.userData;t&&(e.visible=i),n&&e.position.set(...n[+i],e.position.z)}e.setRenderTarget(o),e.render(u,n),e.setRenderTarget(s),l.render(e),e.setRenderTarget(r),t.background=s.texture},dispose(){u&&di(u),o.dispose(),s.dispose(),l.material.dispose(),l.dispose()}}}(r,o,l,u),k,A,j,M,N,tt=1,rt=0,it=0,at=`free`;function ot(e,t){if(j!==e.stage){j=e.stage;let t=ln[j];de.stage(t),ae.stage(t),M=0}(M!==e.angle||N!==t)&&(k&&di(k),k=ta(ln[j],e.angle,ne,A,t),o.add(k),M=e.angle,N=t)}function st(e,t,n=tt<.82,r=null){let i=t*2*uo;ne.value=i,ot(e,n),ae.animate(i,!!A.source.photo);let a=rs(e,t,tt)*uo/180,o=11.6-(n?.155:.45)*ts(i),s=-2.96+e.pitch+.15*es(i);l.position.set(o*es(a),s,o*ts(a));let c=at===`compact`,u=c?-1.194:tt<.82?-1.02:at===`free`?-.58:-.42;l.lookAt(0,u,0);let d=Math.max(c?8.57:tt>1.62?6.83:7.42,(tt<.82?6.94:7.83)/tt);l.fov=2*lo(d/(23.2*e.zoom))*180/uo,l.updateProjectionMatrix(),r?A.eye.fromArray(r).multiplyScalar(.001):A.eye.copy(l.position),A.pose(e,i,n,!!r),se.mesh.visible=A.source.name===`silk`,se.mesh.visible&&se.update(t,A.mouth)}let ct=!1;async function lt(e,t){let{createPlate:n}=await oo(async()=>{let{createPlate:e}=await import(`./plate-CBF3-Mb1.js`);return{createPlate:e}},__vite__mapDeps([0,1]),import.meta.url);ot(e,!1);let i=n=>st(e,n,!1,t.eye),a=n({scene:o,renderer:r,subject:A,cabinet:k,air:se,rig:t,hdr:u,pose:i,state:e,key:JSON.stringify([e,t])});return{fit:a.fit,draw(e){return i(e),a.draw()},dispose:a.dispose}}return{canvas:e,draw:function(e,t){if(st(e,t),!ct){let e=r.getRenderTarget();r.setRenderTarget(g.readBuffer),r.compile(o,l);for(let{color:e,data:t}of A.source.layers)r.initTexture(e),r.initTexture(t);r.setRenderTarget(e),ct=!0}de.draw(),g.render(0)},size:function(e,t,n=`free`){at=n,e=co(2,Math.round(e)),t=co(2,Math.round(t)),(rt!==e||it!==t)&&(rt=e,it=t,tt=e/t,r.setSize(e,t,!1),g.setSize(e,t),de.size(e,t),l.aspect=tt)},setSource:function(e){let n=function(e,t,n,r){var i;let a=new te,o=new D,{name:s,layers:l,aspect:u}=e,d=s===`photo`,f=n?128:256,p={value:new ce(0,0,u,0)},m={value:new ce},h={value:new D(0,-2,12)},g={value:(i=e.photo,new ce(...i?nt(i):[0,0,0,0]))},W={value:new w},y={value:1.95},b={value:new D(1,0,0)},x=Math.min(d?5.8:6.02,(d?3.65:4.42)*u),S=x/u,C=new ie(x,S,f,f),T=l.map(({color:i,data:o},l)=>{let{depth:u,surface:x}=t.relief(o,n),S={depth:u,surface:x,clock:r,edge:g,jamb:W,lip:y,placement:b,eye:h,wrap:p,layout:m,multisample:{value:!1},full:e.photo?.picture,face:+(s===`silk`&&l===2),tail:+(s===`silk`&&l<3),rear:+(s===`silk`&&l===0),fin:+(s===`silk`&&l===3)},T={displacementMap:u.texture,displacementScale:1,displacementBias:0,alphaMap:o,alphaTest:.5,side:2},E=new le({...T,map:i,roughness:d?.71:.46,metalness:.025,normalMap:x.texture,normalScale:new w(.7,.7),aoMap:x.texture,aoMapIntensity:.77,envMapIntensity:.47});d&&!e.photo.picture?Object.assign(E,{blending:5,blendSrc:204,blendDst:205,blendSrcAlpha:213,blendDstAlpha:205,blendAlpha:.38}):n||Object.assign(E,{alphaToCoverage:!0,blending:5,blendSrc:201,blendDst:200,blendSrcAlpha:213,blendDstAlpha:200,blendAlpha:.38});let D=new U(C,E);return d&&!e.photo.picture&&(D.renderOrder=8),D.onBeforeRender=e=>{S.multisample.value=(e.getRenderTarget()?.samples??0)>1},D.customDepthMaterial=new c({...T,depthPacking:oe}),to(E,S,d,f,!0),to(D.customDepthMaterial,S,d,f,!1),D.castShadow=!0,D.receiveShadow=!0,D.frustumCulled=!1,a.add(D),{...S,mesh:D}}),E=null;if(d&&e.photo.background&&!e.photo.alpha){let{color:n,width:r,height:i}=e.photo,a=la(n,r,i,!0);try{E=t.inpaint(a,l[0].data)}finally{a.dispose()}}let O=d&&!e.photo.picture&&!!(g.value.x*g.value.y||g.value.w*(g.value.x+g.value.y));return{root:a,pose:function(t,n,r=!1,i=!1){let[c,,l]=ci(t.angle)(P*(r?.806:1),0);if(b.value.set(1,0,0),y.value=1.95*(i?ar:1),W.value.set(c+.017,l-.012),e.photo?.picture){p.value.set(P*(r?.806:1),(180-t.angle)*Math.PI/360,u,t.scale);let e=or(u);m.value.set(t.x,t.y+e.y,t.breakout,e.height)}let f=.5+.5*Math.cos(n),h=(s===`silk`?2.85:d?1.19:1.95)*t.relief,U=t.breakout;for(let{mesh:e}of T){for(let t of[e.material,e.customDepthMaterial])t.displacementScale=h,t.displacementBias=-h*.5;e.material.normalScale?.setScalar(.67*t.relief)}let C=s===`silk`,w=C&&!i?.85:1,E=e.photo?.focus??[0,0,1],D=(C?w:.99)*(O?.785:d&&!e.photo.picture&&u<.83?1.073:1)*t.scale*E[2]*(C?r?.995+.039*f:.868+.157*f:.955+.065*f);T.forEach(({mesh:e})=>e.position.set(-x*E[0],-S*E[1],0)),a.scale.set(D,D,D/w);let ee=O?.035:.1;a.position.set(t.x+(C?r?.215:.345:.08)*Math.sin(n),t.y+(C?(i?-.53:-.67)-.26*f:O?-.25:-.33-.255*g.value.z+.16*g.value.w)+ee*Math.sin(n+.35),-1.02+U*(C?r?1.24+1.225*f:.61+1.86*f:d?O?.58+.39*f:1.08+1.27*f:1.17+.84*f)),a.rotation.set(.06*Math.cos(n),(C?.12:.19)*Math.sin(n+.4)+(d?.35*t.yaw*Math.PI/180:0),(C?.068:.01)+.065*Math.sin(n-.9)),C&&(a.updateMatrixWorld(),o.set(2.16,-.024,.415*h).applyMatrix4(a.matrixWorld))},dispose:function(){for(let{mesh:e,depth:t,surface:n}of T)e.material.dispose(),e.customDepthMaterial.dispose(),t.dispose(),n.dispose();E?.dispose(),C.dispose(),da(e)},background:E,source:e,grid:f,eye:h.value,placement:b.value,mouth:o}}(e,re,t,ne);A&&(o.remove(A.root),A.dispose()),A=n,o.add(A.root),M=0},dispose:function(){se.dispose(),de.dispose(),k&&di(k),A?.dispose(),ae.dispose(),re.dispose(),g.dispose(),x.dispose(),C.dispose(),r.dispose()},printPlate:async function(e,t,n){let r=await lt(e,n);try{return await r.draw(t)}finally{r.dispose()}},openPlate:lt,screen:()=>[rt,it,at],get info(){return{grid:A?.grid,gl:n.getParameter(n.VERSION),hdr:u,draws:r.info.render.calls,programs:r.info.programs.length}}}}var as;function os(){as?.terminate(),as=null}function ss(e,{progress:t,done:n,error:r,wasmOnly:i=!1,fast:a=!1}){let o=as??=new Worker(new URL(new URL(`photo.worker-LnATuiIl.js`,import.meta.url).href,``+import.meta.url),{type:`module`});o.onerror=e=>{e.preventDefault(),os(),r(`workerError`)},o.onmessage=({data:e})=>{e.type===`progress`?t(e.key,e.percent):(o.onmessage=null,o.onerror=null,e.type===`error`&&r(e.key),e.type===`result`&&n(e.photo,e.stats))},o.postMessage({file:e,base:new URL(`./`,document.baseURI).href,fast:a,wasmOnly:i})}var cs={studio:[`Studio`,`工作台`],vertical:[`Vertical reel`,`竖屏短片`],wide:[`Widescreen`,`宽屏视频`],open:[`Import photo`,`导入照片`],drop:[`Drop a file here`,`松开以导入文件`],dropHint:[`Photo, OBJ or project · Stays on this device`,`照片、OBJ 或工程 · 仅在本机处理`],orbit:[`Drag to orbit`,`拖动旋转视角`],resetView:[`Reset camera (R)`,`重置视角 (R)`],play:[`Play (Space)`,`播放（空格）`],pause:[`Pause (Space)`,`暂停（空格）`],timeline:[`Scrub six-second loop`,`拖动预览 6 秒循环`],lang:[`中文`,`EN`],language:[`Switch to Chinese`,`切换到英文`],export:[`Export`,`导出`],more:[`Other export formats`,`更多导出格式`],clip:[`Video & image`,`视频与图片`],still:[`Still image`,`静帧`],stillNote:[`Current view and frame`,`当前视角与画面`],letter:[`Letter paper fold`,`美式信纸折纸`],letterNote:[`Landscape · Print at 100%`,`横向 · 按实际大小打印`],stripLoop:[`Moving LED strip`,`LED 动态展开图`],stripLoopNote:[`2720 × 770 · Fixed eye position`,`2720 × 770 · 固定观察点`],editable:[`Project`,`工程`],project:[`Save offline project`,`保存离线工程`],projectNote:[`Editable in a browser`,`在浏览器中继续编辑`],projectPhoto:[`Includes the full resized photo`,`包含缩放后的完整照片`],projectError:[`This file isn’t a CreaseRay studio project.`,`无法打开此文件，请选择工作台工程。`],offlineDrop:[`Photo or saved project · Offline`,`照片或已保存的工程 · 离线`],returnToStudio:[`Back to studio`,`返回工作台`],measureHint:[`Screen tools · Export changes here`,`屏幕工具 · 在此导出修改`],measureError:[`Screen tools couldn’t open. Reload and try again.`,`无法打开屏幕工具，请刷新重试。`],offlineImport:[`Offline copies keep existing depth. Use the full studio to cut out a new photo.`,`离线副本保留原有深度，新照片抠图请使用完整工作台。`],refineMask:[`Refine mask`,`修整蒙版`],measure:[`Screen setup & OBJ`,`屏幕设置与 OBJ`],measureNote:[`Measure, refine or fit artwork`,`实测参数、修边与适配`],physical:[`Print & display`,`打印与屏幕`],gif:[`Animated GIF`,`动态 GIF`],fold:[`A4 paper fold`,`A4 折纸`],strip:[`Raw LED strip`,`LED 展开图`],rig:[`Studio rig`,`工作台屏幕参数`],designEye:[`Design eye`,`设计视点`],plateTime:[`Print frame`,`打印帧`],projecting:[`Fitting to panels…`,`正在适配屏幕…`],previewError:[`Preview unavailable`,`预览不可用`],verticalNote:[`1080 × 1920 · 6 s`,`1080 × 1920 · 6 秒`],wideNote:[`1920 × 1080 · 6 s`,`1920 × 1080 · 6 秒`],gifNote:[`480 × 300 · 15 fps · 6 s`,`480 × 300 · 15 帧/秒 · 6 秒`],foldNote:[`Print at 100%`,`按实际大小打印`],stripNote:[`2720 × 770 · Split at 1360 px`,`2720 × 770 · 在 1360 像素处分屏`],rigNote:[`Symmetric panels & design eye`,`对称双屏和设计视点`],night:[`Neon Crossing`,`霓虹十字`],dusk:[`Twilight Plaza`,`暮色广场`],gallery:[`Gallery`,`展厅`],nightLong:[`Neon Crossing at Night`,`霓虹十字 · 夜景`],duskLong:[`Twilight Plaza Concrete`,`暮色广场 · 黄昏清水混凝土`],galleryLong:[`Minimal Gallery Concrete`,`极简展厅 · 清水混凝土`],stage:[`Stage`,`场景`],adjust:[`Adjust`,`调节`],reset:[`Reset`,`重置`],close:[`Close`,`关闭`],cancel:[`Cancel`,`取消`],relief:[`Relief depth`,`浮雕深度`],breakout:[`Breakout`,`出屏距离`],angle:[`Crease angle`,`转角角度`],layout:[`Composition`,`构图`],scale:[`Subject size`,`主体大小`],x:[`Horizontal`,`水平位置`],y:[`Vertical`,`垂直位置`],zoom:[`Camera zoom`,`镜头缩放`],silk:[`Veiltail`,`流金`],frame:[`Rangefinder`,`旁轴相机`],iris:[`Water lily`,`睡莲`],photo:[`Your photo`,`你的照片`],canvas:[`Rotating corner billboard. Drag or use the arrow keys to orbit.`,`转角大屏。拖动或按方向键旋转视角。`],forget:[`Remove photo`,`移除照片`],photoSetting:[`Keep photo background`,`保留照片背景`],include:[`Use full photo`,`显示完整照片`],runtime:[`Opening local tools`,`正在准备本机工具`],decode:[`Reading photo`,`正在读取照片`],cutLoad:[`Loading cutout model`,`正在加载主体模型`],cut:[`Separating the subject`,`正在分离主体`],depthLoad:[`Loading depth model`,`正在加载深度模型`],depth:[`Building depth`,`正在生成深度`],finish:[`Lighting the scene`,`正在布光`],private:[`Your photo stays on this device.`,`照片仅在本机处理。`],size:[`Choose a photo under 64 MB and 110 megapixels.`,`请选择小于 64 MB 且低于 1.1 亿像素的照片。`],invalid:[`Can’t open this image. Try a JPG, PNG or WebP.`,`无法读取图片。请尝试 JPG、PNG 或 WebP。`],empty:[`This image is transparent. Try another photo.`,`图片完全透明，请换一张。`],workerError:[`The local photo worker stopped. Try a smaller photo.`,`本机处理已中断。请尝试更小的照片。`],flat:[`Using estimated relief. The depth model couldn’t load.`,`未能加载深度模型，已使用近似浮雕。`],noCut:[`Using the full photo for this scene.`,`已使用完整照片构图。`],failedCut:[`Cutout unavailable. Showing the whole photo.`,`无法抠图，已显示原图。`],retry:[`Try again`,`重试`],sampleError:[`This scene couldn’t load. Please try again.`,`无法加载场景，请重试。`],video:[`Rendering video`,`正在渲染视频`],recording:[`Recording in real time`,`正在实时录制`],encoding:[`Encoding frames`,`正在编码画面`],saving:[`Preparing download`,`正在准备下载`],exporting:[`Keep this tab open until the download starts.`,`请保持页面打开，直到开始下载。`],complete:[`Download ready`,`已生成文件`],again:[`Save again`,`再次保存`],noEncoder:[`This browser has no compatible video encoder. Try GIF.`,`浏览器不支持视频编码，请尝试 GIF。`],exportError:[`Couldn’t finish this export. Try another format.`,`未能导出，请尝试其他格式。`],webgl:[`This studio needs WebGL 2. Enable graphics acceleration and reload.`,`需要 WebGL 2，请打开浏览器图形加速后重新加载。`],context:[`Graphics interrupted. Reload the studio to continue.`,`图形连接中断，请重新加载工作台。`],reload:[`Reload`,`重新加载`],processing:[`Working locally`,`本机处理中`],view:[`Preview aspect`,`预览比例`],examples:[`Sample scenes`,`示例场景`],tools:[`Studio controls`,`工作台工具`],seconds6:[`6 s`,`6 秒`],firstPhoto:[`First photo uses ~130 MB including models from Hugging Face. Photo stays local.`,`首次导入约需下载 130 MB，含 Hugging Face 模型。照片留在本机。`],uploadPrompt:[`Open a photo, OBJ or project · Local processing`,`导入照片、OBJ 或工程 · 仅在本机处理`],select:[`Choose a format`,`选择格式`],hintVideo:[`Export a 6-second vertical reel`,`直接导出 6 秒竖屏短片`],hintWide:[`Export a 6-second widescreen video`,`直接导出 6 秒宽屏视频`]},ls=`en`;function us(e){ls=e,document.documentElement.lang=e===`en`?`en`:`zh-CN`}var I=e=>cs[e]?.[ls===`en`?0:1]||e,ds={still:`M3 5h18v14H3zM3 16l6-6 8 9m-2-4 3-3 3 3M16 8a1.2 1.2 0 1 1-2.4 0 1.2 1.2 0 0 1 2.4 0`,letter:`M4 5h16v14H4zM12 5v2m0 4v2m0 4v2`,stripLoop:`M2 6h20v12H2zM10 9l5 3-5 3Z`,project:`M3 6V4h12l6 6v10H3zM7 4v6h7V4M7 20v-6h10v6`,measure:`m3 16 13-13 5 5-13 13ZM7 12l3 3m0-6 2 2m1-5 3 3`,refine:`M15 4a3 3 0 0 1 4 4l-7 8-4-4ZM8 13c-5 0-1 5-6 7 6 2 10 0 10-4`,plus:`M12 4v16M4 12h16`,upload:`M12 15V3m-5 5 5-5 5 5M4 13v5a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5`,export:`M12 3v12m-5-5 5 5 5-5M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4`,play:`M6 4.7A1.2 1.2 0 0 1 7.83 3.68L20 11a1.17 1.17 0 0 1 0 2L7.83 20.32A1.2 1.2 0 0 1 6 19.3Z`,pause:`M6 4h4v16H6zm8 0h4v16h-4z`,close:`m6 6 12 12M18 6 6 18`,down:`m6 9 6 6 6-6`,up:`m6 15 6-6 6 6`,right:`m9 5 7 7-7 7`,reset:`M3 10a9 9 0 1 1 2 8m-2-8h6m-6 0V4`,frame:`M9 4H6a2 2 0 0 0-2 2v3m16 0V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3m6 0h3a2 2 0 0 0 2-2v-3`,fit:`M12 2.8 21 8v9l-9 5-9-5V8zm0 9.9L3 8m9 4.7L21 8m-9 4.7V22`,vertical:`M8 2h8q1.5 0 1.5 1.5v17q0 1.5-1.5 1.5H8q-1.5 0-1.5-1.5v-17Q6.5 2 8 2Z`,wide:`M3 6h18q1.5 0 1.5 1.5v9Q22.5 18 21 18H3q-1.5 0-1.5-1.5v-9Q1.5 6 3 6Z`,stage:`M3 21V6l8-3v18M1 21h22M14 9l7-2v14M6 9h1m-1 4h1m-1 4h1m9-5h1m-1 4h1`,sliders:`M3 7h3m5 0h10M8.5 4.5a2.5 2.5 0 1 0 .001 5.001A2.5 2.5 0 0 0 8.5 4.5ZM3 17h10m5 0h3m-5.5-2.5a2.5 2.5 0 1 0 .001 5.001A2.5 2.5 0 0 0 15.5 14.5Z`,orbit:`m6 10-4 2 3 3m-3-3c0 3 5 5 10 5s10-2 10-5-5-5-10-5m0-4v4m0 10v4`,yes:`m4 12 5 5L20 6`,fold:`M2 6l10-3 10 3v15l-10-3-10 3zM12 3v3m0 3v3m0 3v3`,strip:`M2 6h20v12H2Zm10 0v12M5 9h1m-1 3h1m-1 3h1m12-6h1m-1 3h1m-1 3h1`,gif:`M7 6h14v12H7zM3 8v8m9-6 4 2-4 2z`,rig:`M9 4H7a2 2 0 0 0-2 2v4l-2 2 2 2v4a2 2 0 0 0 2 2h2M15 4h2a2 2 0 0 1 2 2v4l2 2-2 2v4a2 2 0 0 1-2 2h-2`,image:`M3 5h18v14H3Zm0 10 5-5 6 6 3-3 4 4M15 9h1`,globe:`M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 0 1 19 0Zm-19 0h19M12 2.5c5 4.5 5 14.5 0 19-5-4.5-5-14.5 0-19Z`};function L(e){let t=e===`play`||e===`pause`;return`<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="${t?`currentColor`:`none`}" stroke="currentColor" stroke-width="${t?.7:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${ds[e]}"/></svg>`}var R=e=>document.getElementById(e),z=e=>Array.from(document.querySelectorAll(e)),B=e=>`<span data-word="${e}">${I(e)}</span>`;function V(e){return`data-tip="${e}" aria-label="${I(e)}" title="${I(e)}"`}var ec=()=>`<button class="plain small" data-dismiss ${V(`close`)}>${L(`close`)}</button>`,tc={relief:[0,170,1,`%`],breakout:[0,155,1,`%`],angle:[65,135,1,`°`],scale:[50,144,1,`%`],x:[-170,170,1,``],y:[-110,110,1,``],zoom:[75,145,1,`%`]};function nc(e){let[t,n,r]=tc[e];return`<div class="slider"><label for="${e}">${B(e)}<output for="${e}" id="${e}-value"></output></label>
   <input id="${e}" data-var="${e}" min="${t}" max="${n}" step="${r}" type="range"></div>`}function rc(e,t){return`<button class="menu-row" data-save="${e}">
 <i>${L(e)}</i>
 <span>${B(e)}<small>${B(e+`Note`)}</small></span>
 <span class="format">${t}</span></button>`}function ic(e){R(`play`).innerHTML=L(e?`pause`:`play`),R(`play`).title=I(e?`pause`:`play`),R(`play`).setAttribute(`aria-label`,R(`play`).title)}function ac(e){R(`seek`).value=Math.round(e*6e3),R(`seek`).style.setProperty(`--part`,e*100+`%`),R(`clock`).textContent=`0:0`+Math.floor(e*6)}function oc(e,t,n){R(`place`).textContent=I(e.stage),R(`quick`).dataset.tip=n===`wide`?`hintWide`:`hintVideo`,R(`quick`).title=I(R(`quick`).dataset.tip),R(`quick`).setAttribute(`aria-label`,R(`quick`).title),R(`photo-settings`).hidden=t!==`photo`,R(`refine-mask`).hidden=t!==`photo`||e.whole,R(`backdrop`).checked=e.background,R(`whole`).checked=e.whole,z(`button[data-mode]`).forEach(e=>e.setAttribute(`aria-pressed`,e.dataset.mode===n)),z(`[data-location]`).forEach(t=>t.setAttribute(`aria-pressed`,t.dataset.location===e.stage)),z(`button[data-art]`).forEach(e=>e.setAttribute(`aria-pressed`,e.dataset.art===t)),function(e){for(let[t,[n,r,,i]]of Object.entries(tc)){let a=Math.round(e[t]*(t===`angle`?1:100));R(t).value=a,R(t).style.setProperty(`--part`,(a-n)/(r-n)*100+`%`),R(t+`-value`).value=(a>0&&!i?`+`:``)+a+i}}(e)}var sc=`creaseray/studio-1`,cc={angle:[65,135],relief:[0,1.7],breakout:[0,1.55],scale:[.5,1.44],x:[-1.7,1.7],y:[-1.1,1.1],yaw:[-18,18],pitch:[-1.6,1.6],zoom:[.75,1.45]};function H(e){if(!e)throw Error(`projectError`)}function lc(e,t,n){return H(Number.isFinite(e)&&e>=t&&e<=n),e}function uc(e,t){return H(t.includes(e)),e}function dc(e){let t=[];for(let n=0;n<e.length;n+=24576)t.push(btoa(String.fromCharCode(...e.subarray(n,n+24576))));return t.join(``)}function el(e,t){H(typeof e==`string`&&e.length===4*Math.ceil(t/3));let n=atob(e);H(n.length===t);let r=new Uint8Array(t);for(let e=0;e<t;e++)r[e]=n.charCodeAt(e);return r}function tl({art:e,state:t,phase:n,mode:r,language:i,playing:a,photo:o}){let s={format:sc,art:e,state:t,phase:n,mode:r,language:i,playing:a};if(e===`photo`){let{width:e,height:t,alpha:n,fields:r,color:i,picture:a,mode:c,focus:l}=o;s.photo={width:e,height:t,alpha:n,picture:a,mode:c,focus:l,color:dc(i),fields:dc(r)}}return s}var nl=`<script type="application/json" id="studio-project">`;async function rl(e){H(e.size>0&&e.size<25165824);let t=await e.text(),n=t.indexOf(nl),r=t.indexOf(`<\/script>`,n+52);return H(n>=0&&r>n),function(e){H(e?.format===sc);let{art:t,phase:n,language:r,mode:i,playing:a}=e;uc(t,[`photo`,`silk`,`iris`,`frame`]),uc(r,[`en`,`zh`]),uc(i,[`free`,`wide`,`vertical`]),lc(n,0,1),H(typeof a==`boolean`);let o={stage:uc(e.state?.stage,[`dusk`,`gallery`,`night`])};for(let[t,n]of Object.entries(cc))o[t]=lc(e.state[t],...n);for(let t of[`whole`,`manual`,`background`])o[t]=uc(e.state[t],[!0,!1]);let s=null;if(t===`photo`){let{width:t,height:n,alpha:r,picture:i,mode:a,focus:c,color:l,fields:u}=e.photo;for(let e of[t,n])H(Number.isInteger(e)&&e>=1&&e<=1024);H(typeof r==`boolean`&&typeof i==`boolean`&&!(r&&i)),H(!r||!o.whole),H(!i||o.whole),H(Array.isArray(c)&&c.length===3),lc(c[0],-.5,.5),lc(c[1],-.5,.5),lc(c[2],1,2.65),uc(a,[`alpha`,`model`,`depth-assisted`,`scene`]);let d=t*n*4;s={width:t,height:n,alpha:r,picture:i,mode:a,focus:c,color:el(l,d),fields:el(u,d)}}return{art:t,state:o,phase:n,language:r,mode:i,playing:a,photo:s}}(JSON.parse(t.slice(n+52,r)))}var il=null,al=il?.photo?null:ua(il?.art??`silk`);R(`ui`).innerHTML=`
   <header class="top">
     <div class="brand"><img src="${aa(`mark.svg`)}" alt="" width="31" height="31"/>CreaseRay</div>
     <div class="modes panel" role="group" data-label="view">
       <button data-mode="free" aria-pressed="true">${L(`fit`)}${B(`studio`)}</button>
       <button data-mode="vertical" aria-pressed="false" ${V(`vertical`)}>${L(`vertical`)}9:16</button>
       <button data-mode="wide" aria-pressed="false" ${V(`wide`)}>${L(`wide`)}16:9</button>
     </div>
     <div class="actions">
       <button id="lang" ${V(`language`)}>${L(`globe`)}${B(`lang`)}</button>
       <div class="export-control">
        <button id="quick" data-tip="hintVideo">${L(`export`)}${B(`export`)}</button>
        <button id="more" aria-haspopup="true" aria-expanded="false" aria-controls="save-menu" data-toggle="save-menu" ${V(`more`)}>${L(`down`)}</button>
       </div>
     </div>
   </header>
   <section id="save-menu" class="panel popup" hidden data-label="select">
      <div class="menu-title">${B(`clip`)}${ec()}</div>
      ${rc(`vertical`,`9:16`)}${rc(`wide`,`16:9`)}${rc(`gif`,`GIF`)}${rc(`still`,`PNG`)}
      <div class="menu-title alt">${B(`physical`)}<span class="eye-label">${B(`designEye`)}</span></div>
      <div id="plate-view">
       <canvas id="plate" width="624" height="290" data-label="designEye" role="img"></canvas>
       <span id="plate-status" role="status"></span>
       <label><input id="plate-phase" type="range" min="0" max="6000" step="1" data-label="plateTime"><output id="plate-clock" for="plate-phase"></output></label>
      </div>
      ${rc(`fold`,`PDF`)}${rc(`letter`,`PDF`)}${rc(`strip`,`PNG`)}${rc(`stripLoop`,B(`seconds6`))}${rc(`rig`,`JSON`)}
      <div class="menu-title alt">${B(`editable`)}</div>
      ${rc(`project`,`HTML`)}
      ${rc(`measure`,`↗`)}
   </section>
   <div class="bottom">
    <button id="refine-mask" class="panel" hidden>${L(`refine`)}${B(`refineMask`)}</button>
    <div id="hint">${L(`orbit`)}${B(`orbit`)}</div>
    <section id="locations" class="panel popup" hidden data-label="stage">
      <div class="menu-title">${B(`stage`)}${ec()}</div>
      ${[`night`,`dusk`,`gallery`].map(e=>`<button data-location="${e}" class="menu-row">
      <img width="68" height="44" src="${aa(`art/`+e+`-stage.webp`)}" alt="">${B(e+`Long`)}${L(`yes`)}</button>`).join(``)}
    </section>
    <section id="tune" class="panel popup" hidden data-label="adjust">
       <div class="tune-title">${B(`adjust`)}<button id="restore">${B(`reset`)}</button>${ec()}</div>
       ${nc(`relief`)}${nc(`breakout`)}${nc(`angle`)}
       <div id="photo-settings" hidden>
         <label>${B(`photoSetting`)}<input type="checkbox" id="backdrop" checked></label>
         <label>${B(`include`)}<input type="checkbox" id="whole"></label>
         <button id="forget">${B(`forget`)}</button>
       </div>
       <details id="composition"><summary>${B(`layout`)}${L(`down`)}</summary>
       ${nc(`scale`)}${nc(`x`)}${nc(`y`)}${nc(`zoom`)}
       </details>
    </section>
    <div id="progress" class="panel floating" role="status" aria-live="polite" hidden>
       <div class="info"><strong id="task"></strong><output id="pct"></output><button id="cancel" class="small" ${V(`cancel`)}>${L(`close`)}</button></div>
       <progress max="100" value="0" id="meter"></progress><small id="detail"></small>
    </div>
    <div id="toast" class="panel floating" role="status" hidden><span id="note"></span><button id="follow" hidden></button>${ec()}</div>
    <div id="dock" class="panel" role="group" data-label="tools">
     <div class="dock-row">
       <button id="open" aria-describedby="disclosure" ${V(`uploadPrompt`)}>${L(`plus`)}${B(`open`)}</button>
       <div class="samples" role="group" data-label="examples">
       ${[`silk`,`frame`,`iris`].map(e=>`<button class="thumbnail ${e}" data-art="${e}" ${V(e)}><img alt="" draggable="false" src="${aa(`art/`+e+`-sm.webp`)}"/></button>`).join(``)}
       <button id="personal" hidden class="thumbnail" data-art="photo" ${V(`photo`)}><canvas aria-hidden="true" width="112" height="88"></canvas></button>
       </div>
       <div class="sep"></div>
       <button id="stage" data-toggle="locations" aria-controls="locations" aria-expanded="false" ${V(`stage`)}>${L(`stage`)}<span id="place"></span>${L(`up`)}</button>
       <button id="settings" data-toggle="tune" aria-expanded="false" aria-controls="tune" ${V(`adjust`)}>${L(`sliders`)}${B(`adjust`)}</button>
     </div>
     <div class="transport">
       <button id="play" class="plain small"></button>
       <time id="clock">0:00</time>
       <input id="seek" type="range" min="0" max="6000" step="1" value="0" data-label="timeline"/>
       <time>0:06</time>
       <button id="reset-view" class="plain small" ${V(`resetView`)}>${L(`reset`)}</button>
     </div>
     <div id="disclosure">${B(`firstPhoto`)}<button id="got-it" class="plain small" ${V(`close`)}>${L(`close`)}</button></div>
    </div>
   </div>
   <input id="file" type="file" hidden accept="image/png,image/jpeg,image/webp,image/avif,image/bmp,.html,.htm,.obj">
   <div id="drag" hidden>${L(`upload`)}<strong>${B(`drop`)}</strong>${B(`dropHint`)}</div>
   <div id="fatal" class="panel" hidden><p id="reason"></p><button id="reload">${B(`reload`)}</button></div>
 `;var _=R(`scene`),ol=R(`viewport`),v=document.documentElement,sl=matchMedia(`(max-width: 610px), (pointer: coarse) and (max-height: 610px)`).matches,G={...ns},K,q=`silk`,J=`free`,Y=0,cl=!0,ll=!1,X=null,ul=!matchMedia(`(prefers-reduced-motion: reduce)`).matches,Z=0,dl=null,Q=``,eu,tu,nu=0,ru=null,iu=(e,t,n)=>Math.max(t,Math.min(n,e)),$=()=>{cl=!0};function au(){z(`[data-word]`).forEach(e=>e.textContent=I(e.dataset.word)),z(`[data-tip]`).forEach(e=>{e.title=I(e.dataset.tip),e.setAttribute(`aria-label`,e.title)}),z(`[data-label]`).forEach(e=>e.setAttribute(`aria-label`,I(e.dataset.label))),ic(ul),oc(G,q,J),v.dataset.subject=q;let e=document.querySelector(`[data-save="project"] small span`);e.dataset.word=q===`photo`?`projectPhoto`:`projectNote`,e.textContent=I(e.dataset.word)}function ou(){if(!K||Q===`export`)return;let e=J===`free`,t=getComputedStyle(ol),n=ol.clientWidth-parseFloat(t.paddingLeft)-parseFloat(t.paddingRight),r=ol.clientHeight-parseFloat(t.paddingTop)-parseFloat(t.paddingBottom),i=J===`wide`?16/9:9/16,a=e?n:Math.min(n,r*i),o=e?r:a/i;_.style.width=a+`px`,_.style.height=o+`px`;let s=Math.min(Math.max(devicePixelRatio,sl?2:1),sl?2.5:2,Math.sqrt(26e5/(a*o))),c=e&&n>r&&r<=620;K.size(a*s,o*s,c?`compact`:J),$()}function su(e){if(requestAnimationFrame(su),!ll||Q===`export`||Q===`tools`||document.hidden){Z=0;return}let t=ul&&R(`save-menu`).hidden;!cl&&(!t||e-Z<31.25)||(t&&Z&&(Y=(Y+Math.min(100,e-Z)/6e3)%1),Z=t?e:0,K.draw(G,Y),ac(Y),cl=!1)}function cu(){Q||(ul=!ul,Z=0,ic(ul),$())}var lu=0,uu=0;function du(){let e=++lu,t=Y,n=()=>e===lu&&!R(`save-menu`).hidden&&!Q,r=R(`plate`);R(`plate-phase`).value=Math.round(t*6e3),R(`plate-phase`).style.setProperty(`--part`,t*100+`%`),R(`plate-clock`).value=(t*6).toFixed(2)+` s`,r.dataset.phase||(R(`plate-status`).textContent=I(`projecting`)),delete r.dataset.phase,cancelAnimationFrame(uu),uu=requestAnimationFrame(async()=>{try{let{previewPlate:e}=await oo(async()=>{let{previewPlate:e}=await import(`./press-BXyBGi8Y.js`);return{previewPlate:e}},__vite__mapDeps([2,1]),import.meta.url);if(!n())return;await e(K,{...G},t,r,n),n()&&(R(`plate-status`).textContent=``)}catch{n()&&(r.getContext(`2d`).clearRect(0,0,r.width,r.height),R(`plate-status`).textContent=I(`previewError`))}})}function ed(){R(`save-menu`).hidden||(lu++,cancelAnimationFrame(uu),Z=0,R(`plate`).getContext(`2d`).clearRect(0,0,R(`plate`).width,R(`plate`).height),delete R(`plate`).dataset.phase,$()),z(`.popup`).forEach(e=>e.hidden=!0),z(`[data-toggle]`).forEach(e=>e.setAttribute(`aria-expanded`,`false`))}function td(){clearTimeout(tu),R(`toast`).hidden=!0,R(`follow`).onclick=null,ru&&=(URL.revokeObjectURL(ru),null)}var nd=!1;function rd(){nd||(R(`hint`).hidden=!1)}function id(){R(`hint`).hidden=!0}function ad(e,t,n){td(),id(),R(`note`).textContent=e,R(`toast`).hidden=!1,R(`follow`).hidden=!t,R(`follow`).textContent=t?I(t):``,R(`follow`).onclick=n||null,tu=setTimeout(td,t?18e3:5500)}function od(e){ll=!1,v.dataset.ready=`0`,R(`reason`).textContent=I(e),R(`fatal`).hidden=!1}function sd(e){Q=e,document.body.dataset.busy=String(!!e);for(let t of[R(`dock`),document.querySelector(`.actions`),document.querySelector(`.modes`)])t.inert=!!e;Q&&(id(),ed(),td()),R(`progress`).hidden=!Q,R(`detail`).textContent=I(e===`import`?`private`:`exporting`)}function cd(e,t){R(`task`).textContent=I(e),R(`meter`).value=t,R(`pct`).value=Math.floor(t)+`%`}function ld(){Object.assign(G,{manual:!1,yaw:0,pitch:0,zoom:1}),oc(G,q,J),$()}function ud(){Object.assign(G,{x:0,y:0,scale:1,whole:!1,background:!0}),ld()}async function dd(e){if(!ll||Q)return;let t=++nu;if(ed(),td(),id(),q!==e)try{if(e===`photo`&&X){q=`photo`,ud(),G.whole=it(X),tf();return}let n=await ua(e);if(t!==nu){da(n);return}K.setSource(n),q=e,ud(),au(),$()}catch{ad(I(`sampleError`))}}function ef(){let e=R(`personal`);e.hidden=!X,R(`dock`).classList.toggle(`has-photo`,!!X);let t=e.querySelector(`canvas`),n=t.getContext(`2d`);if(n.clearRect(0,0,t.width,t.height),!X)return;let{width:r,height:i,color:a}=X,o=new OffscreenCanvas(r,i);o.getContext(`2d`).putImageData(new ImageData(new Uint8ClampedArray(a.buffer),r,i),0,0);let s=Math.max(t.width/r,t.height/i);n.imageSmoothingQuality=`high`,n.drawImage(o,(t.width-r*s)/2,(t.height-i*s)/2,r*s,i*s),o.width=0}function tf(){let e={...X,background:G.background&&!G.whole,picture:G.whole};if(G.whole&&!X.alpha){if(!X.wrap){let{width:e,height:t}=X,n=new Uint8Array(e*t);for(let e=0;e<n.length;e++)n[e]=X.fields[e*4+2];let r=tt(n,e,t,Math.max(2,Math.round(Math.min(e,t)*.034)));X.wrap=X.fields.slice();for(let e=0;e<r.length;e++)X.wrap[4*e]=Math.round(r[e]),X.wrap[4*e+1]=255}e.fields=X.wrap,e.focus=[0,0,1]}K.setSource(function(e){let{width:t,height:n,fields:r}=e;return{name:`photo`,aspect:t/n,layers:[{color:la(rt(e),t,n,!0),data:la(r,t,n,!1)}],photo:e}}(e)),R(`whole`).disabled=X.alpha||X.picture,R(`backdrop`).disabled=X.alpha||G.whole,au(),$()}function nf(e,t){os(),us(e.language),Object.assign(G,e.state),ul=e.playing&&!matchMedia(`(prefers-reduced-motion: reduce)`).matches,Z=0,Y=e.phase,J=e.mode,ol.dataset.mode=J,X=e.photo,q=e.art,ef();for(let e of[`depth`,`matte`,`composition`,`photoSize`,`inferenceMs`])delete v.dataset[e];X?(tf(),v.dataset.composition=X.mode,v.dataset.photoSize=X.width+`x`+X.height):K.setSource(t),au(),ou(),ac(Y),id()}async function rf(e){let t=++nu;sd(`import`),cd(`decode`,5);try{let n=await rl(e),r=n.photo?null:await ua(n.art);if(t!==nu){r&&da(r);return}sd(``),nf(n,r)}catch{if(t!==nu)return;sd(``),ad(I(`projectError`))}}async function af(e=null,t=!1){if(ll&&!Q){++nu,ed(),td(),id(),Q=`tools`;try{let{screenTools:n}=await oo(async()=>{let{screenTools:e}=await import(`./tools-IIp8yCGd.js`);return{screenTools:e}},[],import.meta.url),r=await n({state:G,phase:Y,language:ls,playing:ul,art:q,photo:q===`photo`?X:null,file:e,refine:t});if(r?.page){let e=URL.createObjectURL(r.page);cf(e,`creaseray.html`),ad(I(`complete`)+` · creaseray.html`,`again`,()=>cf(e,`creaseray.html`)),ru=e}r?.mask&&X&&t&&(X=at(X,r.mask),tf())}catch{ad(I(`measureError`))}finally{Q=``,Z=0,$()}}}function of(e,t=!1){if(!e||!ll||Q)return;if(/\.obj$/i.test(e.name))return af(e);if(/\.html?$/i.test(e.name))return rf(e);++nu,sd(`import`),cd(`decode`,0);let n=()=>of(e,!0);function r(e){sd(``),ad(I(e),`retry`,n)}try{ss(e,{progress:cd,error:r,fast:t,done(e,t){try{sd(``),X=e,q=`photo`,ef(),ud(),G.whole=it(e),tf(),R(`disclosure`)&&rd(),v.dataset.matte=t.matte,v.dataset.depth=t.depth,v.dataset.composition=e.mode,v.dataset.photoSize=t.width+`x`+t.height,v.dataset.inferenceMs=t.elapsed,t.matte===`none`?ad(I(`failedCut`),`retry`,n):t.depth===`none`?ad(I(`flat`),`retry`,n):e.picture&&ad(I(`noCut`))}catch{r(`workerError`)}}})}catch{r(`workerError`)}}function sf(){Q===`import`&&(++nu,os(),sd(``)),Q===`export`&&eu?.abort()}function cf(e,t){let n=document.createElement(`a`);n.href=e,n.download=t,n.rel=`noopener`,document.body.append(n),n.click(),n.remove()}async function lf(e){if(!ll||Q)return;if(e===`measure`)return af();let t={...G},n=[_.style.width,_.style.height,ol.dataset.mode];++nu,eu=new AbortController,sd(`export`),cd(`saving`,0);try{let{renderFile:n}=await oo(async()=>{let{renderFile:e}=await import(`./export-BbVDHuyh.js`);return{renderFile:e}},[],import.meta.url),r=await n({kind:e,view:K,state:t,phase:Y,art:q,mode:J,language:ls,playing:ul,photo:q===`photo`?X:null,signal:eu.signal,progress:cd,frame(e,t){let n=e/t,r=Math.min(ol.clientWidth-20,(ol.clientHeight-64)*n);_.style.width=r+`px`,_.style.height=r/n+`px`,ol.dataset.mode=`export`,K.size(e,t,n>1?`wide`:`vertical`)}});if(eu.signal.aborted)return;let i=URL.createObjectURL(r.blob);cf(i,r.name),ad(I(`complete`)+` · `+r.name,`again`,()=>cf(i,r.name)),ru=i}catch(e){eu.signal.aborted||ad(I(e.message===`noEncoder`?`noEncoder`:`exportError`))}finally{eu=null,sd(``),[_.style.width,_.style.height,ol.dataset.mode]=n,Z=0,ou()}}(async function(){au(),function(){R(`got-it`)&&(R(`got-it`).onclick=()=>{R(`disclosure`).hidden=!0,rd()}),R(`lang`).onclick=()=>{us(ls===`en`?`zh`:`en`),ed(),td(),au()},z(`button[data-mode]`).forEach(e=>e.onclick=()=>function(e){J=e,ol.dataset.mode=J,id(),ed(),au(),ou()}(e.dataset.mode)),z(`[data-toggle]`).forEach(e=>e.onclick=()=>{let t=R(e.dataset.toggle),n=t.hidden;ed(),id(),td(),t.hidden=!n,n&&t.id===`save-menu`&&(t.scrollTop=0,Z=0,du()),e.setAttribute(`aria-expanded`,String(n)),n&&e.matches(`:focus-visible`)&&t.querySelector(`button:not([hidden])`)?.focus({preventScroll:!0})}),z(`[data-dismiss]`).forEach(e=>e.onclick=()=>{ed(),td()}),z(`[data-location]`).forEach(e=>e.onclick=()=>function(e){G.stage=e,ed(),au(),$()}(e.dataset.location)),z(`button[data-art]`).forEach(e=>e.onclick=()=>dd(e.dataset.art)),z(`[data-save]`).forEach(e=>e.onclick=()=>lf(e.dataset.save)),z(`[data-var]`).forEach(e=>e.oninput=()=>{let t=e.dataset.var;G[t]=Number(e.value)/(t===`angle`?1:100),oc(G,q,J),$()}),R(`forget`).onclick=async()=>{if(await dd(`silk`),q!==`photo`){os(),X=null,ef();for(let e of[`depth`,`matte`,`composition`,`photoSize`,`inferenceMs`])delete v.dataset[e]}},R(`refine-mask`).onclick=()=>af(null,!0),R(`quick`).onclick=()=>lf(J===`wide`?`wide`:`vertical`),R(`restore`).onclick=()=>{Object.assign(G,{...ns,stage:G.stage}),q===`photo`&&(G.whole=it(X),tf()),au(),$()};for(let[e,t]of[[`backdrop`,`background`],[`whole`,`whole`]])R(e).onchange=()=>{G[t]=R(e).checked,tf()};R(`play`).onclick=cu,R(`seek`).oninput=()=>{ul&&cu(),Y=Number(R(`seek`).value)/6e3,ac(Y),$()},R(`plate-phase`).oninput=()=>{Y=Number(R(`plate-phase`).value)/6e3,ac(Y),$(),du()},R(`reset-view`).onclick=ld,R(`open`).onclick=()=>{ed(),R(`file`).click()},R(`file`).onchange=()=>{of(R(`file`).files[0]),R(`file`).value=``},R(`cancel`).onclick=sf,R(`reload`).onclick=()=>location.reload(),window.addEventListener(`pointerdown`,e=>{e.target.closest(`.popup,[data-toggle]`)||ed()}),window.addEventListener(`dragover`,e=>{e.preventDefault(),!Q&&e.dataTransfer.types.includes(`Files`)&&(e.dataTransfer.dropEffect=`copy`,R(`drag`).hidden=!1)}),window.addEventListener(`dragleave`,e=>{e.relatedTarget||(R(`drag`).hidden=!0)}),window.addEventListener(`drop`,e=>{e.preventDefault(),R(`drag`).hidden=!0,of(e.dataTransfer.files[0])}),window.addEventListener(`paste`,e=>{e.clipboardData.files.length&&of(e.clipboardData.files[0])}),_.addEventListener(`pointerdown`,e=>{ll&&!Q&&e.isPrimary&&e.button===0&&(dl={id:e.pointerId,start:e.clientX,y:e.clientY,yaw:rs(G,Y,_.clientWidth/_.clientHeight),pitch:G.pitch},_.setPointerCapture(e.pointerId),_.classList.add(`dragging`),id())}),_.addEventListener(`pointermove`,e=>{dl&&e.pointerId===dl.id&&(nd=!0,G.manual=!0,G.yaw=iu(dl.yaw+(dl.start-e.clientX)/_.clientWidth*76,-18,18),G.pitch=iu(dl.pitch+(e.clientY-dl.y)*.012,-1.6,1.6),$())});for(let e of[`pointerup`,`pointercancel`,`lostpointercapture`])_.addEventListener(e,e=>{dl?.id===e.pointerId&&(dl=null,_.classList.remove(`dragging`))});_.addEventListener(`dblclick`,ld),window.addEventListener(`keydown`,e=>{if(e.key===`Escape`){let e=document.querySelector(`[data-toggle][aria-expanded=true]`);sf(),ed(),td(),e?.focus({preventScroll:!0})}else Q||e.metaKey||e.ctrlKey||e.altKey||e.target.matches(`input,summary`)||(e.code===`Space`&&!e.target.matches(`button`)&&(e.preventDefault(),cu()),e.code===`KeyR`&&ld(),[`ArrowLeft`,`ArrowRight`].includes(e.key)&&(G.yaw=iu(rs(G,Y,_.clientWidth/_.clientHeight)+(e.key===`ArrowRight`?3:-3),-18,18),G.manual=!0,nd=!0,id(),$()))}),_.addEventListener(`webglcontextlost`,e=>{e.preventDefault(),sf(),od(`context`)}),window.addEventListener(`resize`,ou),window.addEventListener(`pagehide`,()=>{ru&&URL.revokeObjectURL(ru)})}();try{K=is(_,sl),ou(),il?(nf(il,await al),il=null):K.setSource(await al),K.draw(G,Y),performance.mark(`creaseray-first-draw`),ll=!0,cl=!1,v.dataset.ready=`1`,v.dataset.grid=K.info.grid,requestAnimationFrame(su)}catch(e){od(e.message===`webgl2`?`webgl`:`sampleError`)}})();export{os as a,aa as c,ar as d,rr as f,ut as h,ss as i,sr as l,r as m,tl as n,oo as o,n as p,I as r,sa as s,nl as t,cr as u};