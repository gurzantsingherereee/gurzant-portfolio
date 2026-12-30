"""Bounded actual road/river bridge scene, no whole-app GPU or device FPS claim."""
from pathlib import Path
import subprocess,time,socket,urllib.request,json,base64,argparse
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--before',action='store_true');p.add_argument('--chromium',required=True);p.add_argument('--out',default='/tmp/sylvan-westbank-views');args=p.parse_args();root=Path(__file__).resolve().parents[1];out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
baseline=root/'assets/drone/planning/continental-terrain-grove-baseline.js'
created=not baseline.exists()
if created:baseline.write_bytes(subprocess.check_output(['git','show','e2f3bbe7b6295dc842b687b962e342317ca078b5:assets/drone/planning/continental-terrain.js'],cwd=root))
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}/tests/sylvan-grove-native.html';server=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(60):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.3)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']);page=browser.new_page(viewport={'width':960,'height':600});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);page.goto(url+('?before' if args.before else ''));page.wait_for_function('window.sylvanReady === true',timeout=180000)
  for view in ['grove-drive','grove-aerial','grove-walk']:
   result=page.evaluate(f"window.renderSylvan('{view}')");(out/f'sylvan-{view}.png').write_bytes(base64.b64decode(page.evaluate("document.querySelector('canvas').toDataURL('image/png').split(',')[1]")));print(json.dumps(result),flush=True);assert result['glError']==0 and result['webgl2'] and result['roadChunks']<=9 and result['bridgeChunks']<=10 and result['pylons']==2 and result['stays']==40
  print(json.dumps({'errors':errors}),flush=True);assert not errors;browser.close()
finally:
 server.terminate();server.wait()
 if created:baseline.unlink()
