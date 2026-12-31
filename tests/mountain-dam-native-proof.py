from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 for tier in ['low','high']:
  b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/tmp/chromium"),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--single-process'],headless=True)
  page=b.new_page(viewport={'width':720,'height':480}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(f'http://127.0.0.1:4238/tests/mountain-dam-native.html?tier={tier}',wait_until='domcontentloaded',timeout=90000)
  page.wait_for_function('window.ready || window.error',timeout=120000)
  if page.evaluate('window.error || null'):raise RuntimeError(page.evaluate('window.error'))
  for shot in ['overview','crest','gate','gorge']:
   result=page.evaluate('s=>window.shot(s)',shot);page.screenshot(path=f'/tmp/dam-{tier}-{shot}.png');print(tier,shot,result,'errors=',errors,flush=True);assert result['error']==0 and not errors
  b.close()
