from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from pathlib import Path
import json, os, tempfile, subprocess, sys
# Optional manual QA: requires Playwright installed and a software/WebGL2-capable
# Chromium. Set AIR_CHROMIUM to that executable; this is not a device FPS test.
root=Path(__file__).resolve().parents[1]
base=Path(tempfile.mkdtemp(prefix='air-water-shader-proof-'))
subprocess.run(['node',str(root/'tests/boat-flow-material-proof.mjs'),str(base/'flow.json')],cwd=root,check=True)
(base/'three').symlink_to((root/'node_modules/three').resolve(),target_is_directory=True)
html="""<!doctype html><html><body><canvas id="v"></canvas><script type="importmap">{"imports":{"three":"./three/build/three.module.js"}}</script><script type="module">
import * as T from 'three';
const proof=await fetch('flow.json').then(r=>r.json());
const r=new T.WebGLRenderer({canvas:document.querySelector('#v'),preserveDrawingBuffer:true,antialias:false});
r.setSize(640,360);r.toneMapping=T.ACESFilmicToneMapping;r.outputColorSpace=T.SRGBColorSpace;
const field=new T.DataTexture(Uint8Array.from(proof.field),proof.size,proof.size,T.RGBAFormat);field.needsUpdate=true;field.minFilter=field.magFilter=T.LinearFilter;field.generateMipmaps=false;
const coast=new T.DataTexture(Uint8Array.from(proof.coast),proof.coastSize,1,T.RGBAFormat);coast.needsUpdate=true;coast.minFilter=coast.magFilter=T.LinearFilter;coast.generateMipmaps=false;
const altBytes=new Uint8Array(proof.field.length);for(let i=0;i<altBytes.length;i+=4)altBytes.set([16,245,255,255],i);
const alternate=new T.DataTexture(altBytes,proof.size,proof.size,T.RGBAFormat);alternate.needsUpdate=true;
const mirrorTex=new T.DataTexture(new Uint8Array([220,20,25,255]),1,1,T.RGBAFormat);mirrorTex.needsUpdate=true;
const matrix=new T.Matrix4().set(0,0,0,.5,0,0,0,.5,0,0,0,0,0,0,0,1);
const uniforms={airFlowField:{value:field},airFlowBounds:{value:new T.Vector4(...proof.bounds)},coastLookup:{value:coast},time:{value:0},weather:{value:.15},rain:{value:0},night:{value:0},detail:{value:0},sun:{value:new T.Vector3(.8,.28,.35).normalize()},base:{value:new T.Color('#487c8c')},horizon:{value:new T.Color('#e6bba2')},skyTop:{value:new T.Color('#5c85aa')},haze:{value:new T.Color('#d3c2ae')},hdrSky:{value:null},hdrMix:{value:0},hdrRotation:{value:0},hdrExposure:{value:1},airPlanarReflectionMap:{value:mirrorTex},airPlanarReflectionMatrix:{value:matrix},airPlanarReflectionEnabled:{value:0},airPlanarReflectionLevel:{value:-.04}};
const mat=new T.ShaderMaterial({vertexShader:proof.vertexShader,fragmentShader:proof.fragmentShader,uniforms}),scene=new T.Scene();
const w=new T.Mesh(new T.PlaneGeometry(100,100),mat);w.rotation.x=-Math.PI/2;scene.add(w);scene.background=new T.Color('#e9cab7');
const camera=new T.PerspectiveCamera(62,640/360,.1,250);
function capture(x,z,y,detail,t){w.position.set(x,y,z);camera.position.set(x+9,y+6,z+10);camera.lookAt(x,y,z-7);uniforms.detail.value=detail;uniforms.time.value=t;r.render(scene,camera);return r.domElement.toDataURL();}
window.proofResult=()=>{const sea0=capture(-274,105,-.35,0,0),sea1=capture(-274,105,-.35,0,2);uniforms.airFlowField.value=alternate;const alternateSea=capture(-274,105,-.35,0,2);uniforms.airFlowField.value=field;const river0=capture(225,65,-.04,2,0),river1=capture(225,65,-.04,2,2);uniforms.airPlanarReflectionEnabled.value=1;const mirrorRiver=capture(225,65,-.04,2,2);return {seaChanges:sea0!==sea1,riverChanges:river0!==river1,currentDirectionChanges:alternateSea!==sea1,planarChanges:river1!==mirrorRiver,webgl2:r.capabilities.isWebGL2,error:r.getContext().getError(),programCount:r.info.programs?.length,riverImage:river1};};
window.ready=true;
</script></body></html>"""
(base/'index.html').write_text(html)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(base)));Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('AIR_CHROMIUM'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=b.new_page(viewport={'width':660,'height':380});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 page.goto('http://127.0.0.1:'+str(s.server_port),wait_until='domcontentloaded',timeout=60000);page.wait_for_function('window.ready===true',timeout=60000)
 data=page.evaluate('window.proofResult()');import base64
 (base/'river-actual-shader.png').write_bytes(base64.b64decode(data.pop('riverImage').split(',')[1]))
 print(json.dumps({'realSoftwareWebGL2':data,'errors':errors,'hardwareFPS':'not measured','diagnosticImage':str(base/'river-actual-shader.png')}),flush=True)
 assert data['webgl2'] and data['seaChanges'] and data['riverChanges'] and data['currentDirectionChanges'] and data['planarChanges'] and data['error']==0 and not errors
 b.close()
s.shutdown()
