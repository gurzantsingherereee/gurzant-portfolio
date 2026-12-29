"""Actual browser room fixture, not main city/game or physical device FPS."""
import base64,json,os,sys,pathlib,hashlib
from playwright.sync_api import sync_playwright
base=sys.argv[1];out=pathlib.Path(sys.argv[2]);out.mkdir(parents=True,exist_ok=True)
binary=os.environ['AIR_CHROMIUM']
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=binary,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
    page=browser.new_page(viewport={'width':960,'height':600},device_scale_factor=1)
    errs=[];warnings=[];failed=[]
    page.on('pageerror',lambda e:errs.append(str(e)))
    page.on('console',lambda m:errs.append(m.text) if m.type=='error' else warnings.append(m.text) if m.type=='warning' else None)
    page.on('requestfailed',lambda req:failed.append(req.url))
    page.goto(base+'/tests/phase5b-hospitality-browser.html',wait_until='domcontentloaded',timeout=90000)
    page.wait_for_function('window.hospitalityReady||window.hospitalityError',timeout=120000)
    assert not page.evaluate('window.hospitalityError'),page.evaluate('window.hospitalityError')
    reports=[]
    for name in ['cafe','disco','music','cafe']:
        data=page.evaluate('type=>window.hospitalityQA.capture(type)',name)
        frame=data.pop('frame');raw=base64.b64decode(frame.split(',',1)[1]);assert len(raw)>5000
        data['sha256']=hashlib.sha256(raw).hexdigest()
        (out/(name+'.png')).write_bytes(raw)
        assert data['loaded']['glError']==data['after']['glError']==0,data
        assert data['nonBlackFraction']>.85
        reports.append(data);print(json.dumps(data),flush=True)
    assert reports[0]['loaded']['geometries']==reports[3]['loaded']['geometries']
    # The shared original campaign cache grows when the nightclub is first visited;
    # compare only the textures released by each room's unmount, not that cache.
    owned = lambda r: r['loaded']['textures'] - r['after']['textures']
    assert owned(reports[0])==owned(reports[3])==9
    assert all(r['after']['geometries']==0 and r['after']['textures']<=4 for r in reports)
    assert not errs and not failed,(errs,failed)
    page.evaluate('window.hospitalityQA.release()')
    (out/'report.json').write_text(json.dumps({'reports':reports,'browserErrors':errs,'failedRequests':failed,'warnings':warnings,'fixture':'Actual buildInterior and enterWalk/walkView; Chromium SwiftShader, no physical hardware metrics'},indent=2))
    browser.close()
