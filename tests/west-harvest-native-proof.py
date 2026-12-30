"""Render actual Cedar–Sandstone road, terrain and existing place assets in Chromium.
SwiftShader does not establish physical-device performance."""
import subprocess,time,socket,urllib.request,json,base64,argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('--chromium',required=True);ap.add_argument('--out',default='/tmp');args=ap.parse_args();root=Path(__file__).resolve().parents[1];out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}/tests/west-harvest-native.html'
p=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(60):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.2)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']);page=browser.new_page(viewport={'width':960,'height':600});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);page.goto(url);page.wait_for_function('window.eastVillageReady === true',timeout=150000);results=[]
  for view in ['gateway','saddle','mid-route','market','overview','residential']:
   result=page.evaluate(f"window.renderVillage('{view}')");results.append(result);(out/f'west-harvest-{view}.png').write_bytes(base64.b64decode(page.evaluate("document.querySelector('canvas').toDataURL('image/png').split(',')[1]")));print(json.dumps(result),flush=True);assert result['webgl2'] and result['glError']==0;assert result['activeRoadChunks']<=9;assert (result['homes']>=25 and result['sourceModels']>=6) if view in ['market','overview','residential'] else True
  print(json.dumps({'errors':errors}),flush=True);assert not errors;assert results[3]['residents']>=1;assert results[3]['visibleTreeColliders']>=7;assert results[3]['visibleTrees']==results[3]['visibleTreeColliders'];browser.close()
finally:p.terminate();p.wait()
