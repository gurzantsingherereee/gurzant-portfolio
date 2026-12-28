/* Local CPU test transport only: let actual GLTFLoader read the checked-in original GLBs.
   No browser or network bypass; no GPU rendering is claimed. */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const NativeRequest=globalThis.Request,nativeFetch=globalThis.fetch;
export function installGLTFTestTransport(){
 globalThis.Request=class extends NativeRequest{constructor(input,init){super(typeof input==='string'&&input.startsWith('/')?'https://air.test'+input:input,init)}};
 globalThis.fetch=async(input,init)=>{const raw=typeof input==='string'?input:input.url||String(input),u=new URL(raw,'https://air.test');
 // Vite SSR resolves this particular new-URL import as file://; deployed Vite
 // emits a hashed HTTP asset. Serve only the exact checked-in Golden Retriever
 // GLB, not arbitrary local file URLs, so the CPU room test uses the real rig.
 const dog=path.resolve(process.cwd(),'assets/drone/character-assets/golden-retriever-grab3d-web.glb');
 if(u.protocol==='file:'&&fileURLToPath(u)===dog){const bytes=await fs.readFile(dog);return new Response(bytes,{status:200,headers:{'Content-Type':'model/gltf-binary','Content-Length':String(bytes.length)}})}
 if(u.hostname==='air.test'&&u.pathname.startsWith('/assets/')){const file=path.resolve(process.cwd(),'.'+decodeURIComponent(u.pathname));const bytes=await fs.readFile(file);return new Response(bytes,{status:200,headers:{'Content-Type':file.endsWith('.glb')?'model/gltf-binary':'application/octet-stream','Content-Length':String(bytes.length)}})}return nativeFetch(input,init)};
 globalThis.createImageBitmap=async()=>({width:256,height:256,close(){}});
 if(typeof globalThis.ProgressEvent==='undefined')globalThis.ProgressEvent=class {constructor(type,opts={}){this.type=type;Object.assign(this,opts)}};
 if(typeof globalThis.self==='undefined')globalThis.self=globalThis;
}
