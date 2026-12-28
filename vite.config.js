import { archive } from './content/archive.js';
import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { copyFileSync } from 'node:fs';
// Reuse the fingerprinted artwork for each new case study's link preview.
const previews = {
  lloyd: 'wine-scale', havells: 'havells-pendant', zydus: 'complan',
  haldirams: 'dilruba-detail', 'nat-habit': 'nat-habit-rosemary'
};
export default defineConfig({
  base: './',
  plugins: [
    { name:'portfolio-archive', transformIndexHtml:{order:'pre', handler(html) {
      return html.replace(/<!-- archive:(bestor|all) -->/g, (_,scope)=>archive(scope==='bestor'));
    }} },
    {name:'identity-first-load', transformIndexHtml(html) {
      const boot = "<script>(function(){var d=document.documentElement;try{if(matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('gurzant-intro-v1'))return;sessionStorage.setItem('gurzant-intro-v1','1');d.classList.add('gs-intro');var start=performance.now(),ended=false;function leave(){if(ended)return;ended=true;setTimeout(function(){d.classList.add('gs-intro-done');setTimeout(function(){d.classList.remove('gs-intro','gs-intro-done')},250)},Math.max(0,1050-(performance.now()-start)))}window.addEventListener('load',leave,{once:true});setTimeout(leave,1800)}catch(e){d.classList.remove('gs-intro','gs-intro-done')}})();</script>";
      const mark = "<div class=\"identity-preloader\" aria-hidden=\"true\"><div class=\"identity-preloader-inner\"><svg class=\"identity-preloader-mark\" viewBox=\"0 0 193 184\" focusable=\"false\"><path class=\"identity-preloader-frame\" fill=\"#151515\" d=\"M 59 12 H 132 L 170 50 H 133 L 121 38 H 70 L 38 70 V 113 L 70 145 H 116 L 90 172 H 59 L 12 125 V 58 Z\"/><path class=\"identity-preloader-fold\" fill=\"#FF5B26\" d=\"M 102 73 H 181 V 130 L 139 172 H 102 L 154 120 V 100 H 102 Z\"/></svg><span>GURZANT SINGH</span></div></div>";
      return html.replace('</head>',boot+'</head>').replace(/<body([^>]*)>/,'<body$1>'+mark);
    }},
{ name: 'social-preview', apply: 'build',
    transformIndexHtml(html,{path,bundle}) {
      const key=previews[path.match(/^\/projects\/([^/]+)\//)?.[1]];
      if (!key) return html;
      const asset=Object.keys(bundle).find(file=>file.startsWith('assets/'+key+'-') && file.endsWith('.webp') && file.length===key.length+21);
      if (!asset) return html;
      return html.replace('/share.webp"', '/'+asset+'"');
    },
    writeBundle({dir}) {
    copyFileSync(resolve(import.meta.dirname, 'assets/portrait.webp'), resolve(dir, 'share.webp'));
  }}],
  build:{outDir:'dist',rollupOptions:{output:{manualChunks(id){if(id.includes('/node_modules/three/'))return 'drone-engine';}},input:{
    archive:resolve(import.meta.dirname,'projects/archive/index.html'),
    'bestor':resolve(import.meta.dirname,'projects/bestor/index.html'),
    'haldirams-motion':resolve(import.meta.dirname,'projects/haldirams-motion/index.html'),
    'havells':resolve(import.meta.dirname,'projects/havells/index.html'),
    'lloyd':resolve(import.meta.dirname,'projects/lloyd/index.html'),
    'zydus':resolve(import.meta.dirname,'projects/zydus/index.html'),
    'everyuth':resolve(import.meta.dirname,'projects/everyuth/index.html'),
    'gan-charger':resolve(import.meta.dirname,'projects/gan-charger/index.html'),
    'studies':resolve(import.meta.dirname,'projects/studies/index.html'),
    home:resolve(import.meta.dirname,'index.html'),
    work:resolve(import.meta.dirname,'work/index.html'),
    blog:resolve(import.meta.dirname,'blog/index.html'),
    about:resolve(import.meta.dirname,'about/index.html'),
    services:resolve(import.meta.dirname,'services/index.html'),
    contact:resolve(import.meta.dirname,'contact/index.html'),
    briefvora:resolve(import.meta.dirname,'projects/briefvora/index.html'),
    haldirams:resolve(import.meta.dirname,'projects/haldirams/index.html'),
    black:resolve(import.meta.dirname,'projects/28-black/index.html'),
    actii:resolve(import.meta.dirname,'projects/act-ii/index.html'),
    newatoms:resolve(import.meta.dirname,'projects/newatoms/index.html'),
    mutantishere:resolve(import.meta.dirname,'projects/mutantishere/index.html'),
    'nat-habit':resolve(import.meta.dirname,'projects/nat-habit/index.html'),
    khoob:resolve(import.meta.dirname,'projects/khoob/index.html')
  }}}
});
