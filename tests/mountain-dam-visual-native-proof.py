# Run against Vite dev server from the candidate repository. Render original
# dam from the exact baseline fixture and new native geometry with same camera.
import os, pathlib
from playwright.sync_api import sync_playwright
dest=pathlib.Path(os.environ.get("DAM_VISUAL_OUT","/tmp"));dest.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 for tier in ['low','high']:
  for after in ([1] if os.environ.get("AFTER_ONLY")=="1" else [0,1]):
   b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH","/tmp/chromium"),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--single-process'],headless=True)
   page=b.new_page(viewport={'width':860,'height':560}); errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
   page.goto(f'http://127.0.0.1:4242/tests/mountain-dam-visual-native.html?tier={tier}&after={after}',wait_until='domcontentloaded',timeout=90000)
   page.wait_for_function('window.ready || window.error',timeout=120000)
   if page.evaluate('window.error || null'):raise RuntimeError(page.evaluate('window.error'))
   for shot in ['overview','crest','gate','gorge']:
    result=page.evaluate('s=>window.shot(s)',shot);page.screenshot(path=str(dest/f'dam-detail-{tier}-{after}-{shot}.png'));print(tier,after,shot,result,'errors=',errors,flush=True);assert result['error']==0 and not errors
   b.close()
