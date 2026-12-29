"""Actual production-bundled adapter in desktop and phone-sized Chromium.
This is a separate minimal loader proof, not the game's full UI or a FPS test.
Set AIR_CHROMIUM to an installed WebGL-capable browser executable if needed.
"""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright
import gzip, json, os, shutil, subprocess

root=Path(__file__).resolve().parents[1]
with TemporaryDirectory(prefix='air-rapier-lazy-') as tmp:
    base=Path(tmp)
    shutil.copy(root/'assets/drone/rapier-collision.js',base/'rapier-collision.js')
    (base/'node_modules').symlink_to((root/'node_modules').resolve(),target_is_directory=True)
    (base/'index.html').write_text('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><button id="fly">Fly</button><script type="module" src="/main.js"></script>')
    (base/'main.js').write_text("""
document.querySelector('#fly').addEventListener('click',async()=>{
 try{
  const {createRapierCollisionAdapter}=await import('./rapier-collision.js'),p=await createRapierCollisionAdapter();
  const hit=p.sweep({from:{x:-4,y:1,z:0},to:{x:4,y:1,z:0},shape:{kind:'sphere',radius:.5},boxes:[{id:'wall',minX:-.1,maxX:.1,minY:0,maxY:3,minZ:-2,maxZ:2}]});
  window.result={engine:p.engine,version:p.version,toi:hit?.toi,normal:hit?.normal,stats:p.stats};p.dispose();
 }catch(e){window.result={error:String(e)}}
});
""")
    subprocess.run([str(root/'node_modules/.bin/vite'),'build','--manifest'],cwd=base,check=True)
    dist=base/'dist'
    manifest=json.loads((dist/'.vite/manifest.json').read_text())
    entry=manifest['index.html']
    assert entry.get('dynamicImports') and not entry.get('imports')
    adapter_key=entry['dynamicImports'][0];adapter=manifest[adapter_key]
    assert adapter.get('dynamicImports') and all(manifest[k]['file']==entry['file'] for k in adapter.get('imports',[]))
    wasm_key=adapter['dynamicImports'][0];wasm_file=manifest[wasm_key]['file']
    html=(dist/'index.html').read_text()
    assert adapter['file'] not in html and wasm_file not in html
    wasm_bytes=(dist/wasm_file).read_bytes()
    class Quiet(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(dist)))
    Thread(target=server.serve_forever,daemon=True).start()
    reports=[]
    try:
        with sync_playwright() as p:
            args=['--no-sandbox','--disable-dev-shm-usage']
            if os.environ.get('AIR_CHROMIUM')=='/tmp/chromium':
                args.extend(['--single-process','--no-zygote'])
            for mobile in [False,True]:
                browser=p.chromium.launch(executable_path=os.environ.get('AIR_CHROMIUM'),headless=True,args=args)
                context=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 720},is_mobile=mobile,has_touch=mobile)
                page=context.new_page();requests=[];errors=[];warnings=[]
                page.on('request',lambda r:requests.append(r.url))
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('console',lambda m:errors.append(m.text) if m.type=='error' else warnings.append(m.text) if m.type=='warning' else None)
                page.goto('http://127.0.0.1:'+str(server.server_port),wait_until='networkidle')
                assert not any(adapter['file'] in u or wasm_file in u for u in requests),'physics must not load before Fly'
                before=len(requests)
                page.locator('#fly').click()
                page.wait_for_function('window.result!==undefined',timeout=60000)
                result=page.evaluate('window.result')
                assert result['engine']=='rapier3d' and result['version']=='0.19.3' and abs(result['toi']-.425)<.005 and result['normal']['x']<-.99
                assert any(adapter['file'] in u for u in requests[before:]) and any(wasm_file in u for u in requests[before:])
                assert not errors
                reports.append({'mobilePortrait':mobile,'beforeFlyRequests':before,'physicsAssetRequestsAfterFly':len(requests)-before,'result':result,'errors':errors,'upstreamWarnings':warnings})
                browser.close()
    finally:server.shutdown()
    print(json.dumps({'browser':reports,'bundledWasmAsset':wasm_file,'rawBytes':len(wasm_bytes),'gzipBytes':len(gzip.compress(wasm_bytes)),'physicalFPS':'not measured'}))
