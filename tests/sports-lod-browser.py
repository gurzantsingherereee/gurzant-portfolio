# Real WebGL/SwiftShader comparison; isolated asset fixture, not whole-game FPS.
# GPU includes the second passes of three DoubleSide transparent meshes (704 tris).
import os,json,base64
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
    for width,height in [(900,650),(390,844)]:
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.goto('http://127.0.0.1:4193/tests/sports-lod-browser.html',wait_until='domcontentloaded',timeout=60000)
        page.wait_for_function('window.lodProof!==undefined',timeout=120000);result=page.evaluate('window.lodProof');print(json.dumps({'viewport':[width,height],**result,'errors':errors}),flush=True)
        assert not errors and not result.get('error') and result['glError']==0
        for v in result['maps']:
            assert v['silhouette']>.99 and v['strongChanged']<.035 and v['meanAbsoluteRGB']<3 and v['mediumTriangles'] in (62340,62612) and v['mediumTriangles']-v['lowTriangles']==17969 and v['mediumCalls'] in (27,28) and v['mediumCalls']==v['lowCalls'],v
        for quality in ['medium','low']:
            for view in [0,1]:
                page.evaluate('([quality,view])=>window.drawLOD(quality,view)',[quality,view]);data=page.evaluate('document.querySelector("canvas").toDataURL("image/png").split(",")[1]');open(f'/tmp/sports-lod-{width}-{quality}-{view}.png','wb').write(base64.b64decode(data))
        page.close()
    browser.close()
