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
  plugins: [{ name: 'social-preview', apply: 'build',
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
