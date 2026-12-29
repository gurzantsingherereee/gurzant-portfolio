"""Actual scene WebGL proof; run a Vite dev server, then this fixture runner.
No full-world performance/physical-device claim. Postprocessing is disabled to
isolate materials; the actual game entry/High composer is separately tested."""
import base64, hashlib, json, os, pathlib, sys
from playwright.sync_api import sync_playwright
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4197'
out=pathlib.Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/phase5-material-browser');out.mkdir(parents=True,exist_ok=True)
binary=os.environ.get('AIR_CHROMIUM','/tmp/phase5-chromium')
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=binary,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
    page=browser.new_page(viewport={'width':720,'height':480},device_scale_factor=1)
    errors=[];warnings=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' else warnings.append(msg.text) if msg.type=='warning' else None)
    page.goto(base+'/tests/phase5-material-browser.html',wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function('window.airMaterialReady||window.airMaterialError',timeout=120000)
    assert not page.evaluate('window.airMaterialError'),page.evaluate('window.airMaterialError')
    result=[]
    for name,tier,time,weather in [('low-sunset','low','sunset','clear'),('high-sunset','high','sunset','clear'),('high-rain-night','high','night','rain'),('low-restored','low','sunset','clear'),('high-reupload','high','day','fog')]:
        r=page.evaluate('args=>window.airMaterialQA.capture(...args)',[tier,time,weather]);result.append(r);print(name,json.dumps(r),flush=True)
        assert r['glError']==0 and r['nonBlackFraction']>.6,r
        expect=[True, tier!='low',tier!='low',tier!='low']
        assert r['groundBound']==expect and r['paverBound']==expect,r
        if name=='low-restored':assert r['oldOptionalUploaded']==[False]*4,r
        # Capture the actual rendered canvas, not the platform compositor (which
        # can substitute a static logo on software-only/headless hosts).
        png=page.evaluate('window.airMaterialQA.framebufferPNG()')
        assert png.startswith('data:image/png;base64,'),name
        raw=base64.b64decode(png.split(',',1)[1]);assert len(raw)>5000,name
        (out/(name+'.png')).write_bytes(raw);r['framebufferSHA256']=hashlib.sha256(raw).hexdigest()
    assert len({r['framebufferSHA256'] for r in result})==len(result),'different renders must produce different canvas frames'
    assert not errors,errors
    report={'captures':result,'consoleErrors':errors,'warnings':warnings,'driver':'portable Chromium software SwiftShader; actual scene minus postprocess; not device FPS'}
    (out/'report.json').write_text(json.dumps(report,indent=2))
    page.evaluate('window.airMaterialQA.release()');browser.close()
