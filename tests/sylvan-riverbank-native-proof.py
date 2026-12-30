"""Bounded actual road/river bridge scene, no whole-app GPU or device FPS claim."""
from pathlib import Path
import subprocess,time,socket,urllib.request,json,base64,argparse
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chromium',required=True);p.add_argument('--out',default='/tmp/sylvan-westbank-views');args=p.parse_args();root=Path(__file__).resolve().parents[1];out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}/tests/sylvan-riverbank-native.html';server=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(60):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.3)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']);page=browser.new_page(viewport={'width':960,'height':600});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);page.goto(url,timeout=180000,wait_until='domcontentloaded');page.wait_for_function('window.sylvanReady === true',timeout=180000)
  results=[]
  for view in ['street','inner','shop','overview']:
   result=page.evaluate(f"window.renderSylvan('{view}')");results.append(result);(out/f'sylvan-{view}.png').write_bytes(base64.b64decode(page.evaluate("document.querySelector('canvas').toDataURL('image/png').split(',')[1]")));print(json.dumps(result),flush=True);assert result['glError']==0 and result['webgl2'] and result['homes']==21 and result['photoBuildings']>0;assert result['signFont'];assert result['residents']>0;assert result['traffic']>0
  assert any(r['realTraffic']>0 for r in results),'actual nearby original fleet model must load'
  print(json.dumps({'errors':errors}),flush=True);assert not errors;browser.close()
finally:server.terminate();server.wait()
