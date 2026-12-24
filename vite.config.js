import { defineConfig } from 'vite';
import { resolve } from 'node:path';
export default defineConfig({
  base: './',
  build:{outDir:'dist',rollupOptions:{input:{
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
    havells:resolve(import.meta.dirname,'projects/havells/index.html'),
    everyuth:resolve(import.meta.dirname,'projects/everyuth/index.html'),
    newatoms:resolve(import.meta.dirname,'projects/newatoms/index.html'),
    mutantishere:resolve(import.meta.dirname,'projects/mutantishere/index.html'),
    urbanest:resolve(import.meta.dirname,'projects/urbanest/index.html'),
    'nat-habit':resolve(import.meta.dirname,'projects/nat-habit/index.html'),
    'lloyd':resolve(import.meta.dirname,'projects/lloyd/index.html'),
    'zydus':resolve(import.meta.dirname,'projects/zydus/index.html'),
    khoob:resolve(import.meta.dirname,'projects/khoob/index.html')
  }}}
});
