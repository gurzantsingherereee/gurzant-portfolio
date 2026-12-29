from playwright.sync_api import sync_playwright
import json, os
with sync_playwright() as x:
 b=x.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
 for w,h in [(900,650),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},device_scale_factor=1)
  errors=[]; p.on('pageerror',lambda e:errors.append(str(e))); p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  p.goto('http://127.0.0.1:4192/tests/vehicle-lighting-browser.html',wait_until='domcontentloaded',timeout=60000)
  p.wait_for_function('window.lampResult !== undefined',timeout=120000)
  result=p.evaluate('window.lampResult'); print(json.dumps({'viewport':[w,h],**result,'errors':errors}),flush=True)
  p.screenshot(path=f'/tmp/air-lamps-{w}.png')
  assert not errors and not result.get('error') and result['glError']==0 and result['allFleet'] and result['sports'] and result['bike'] and result['diff']>0 and result['beforeCalls']==result['afterCalls']
  p.close()
 b.close()
