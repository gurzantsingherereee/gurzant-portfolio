"""Actual same-scene native WebGL before/after scenic train captures; no GPU FPS claim."""
from pathlib import Path
import subprocess,time,socket,urllib.request,json,base64,argparse
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('--chromium',required=True);ap.add_argument('--out',default='/tmp/regional-railcar-views');args=ap.parse_args();root=Path(__file__).resolve().parents[1];out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}/tests/regional-railcar-native.html';server=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(60):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.3)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']);page=browser.new_page(viewport={'width':960,'height':600});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None);page.goto(url);page.wait_for_function('window.eastReady === true',timeout=180000);results=[]
  for mode,view in [('before','exterior'),('before','station'),('after','exterior'),('after','station'),('after','window')]:
   result=page.evaluate(f"window.renderRailcar('{mode}','{view}')");results.append(result);(out/f'railcar-{mode}-{view}.png').write_bytes(base64.b64decode(page.evaluate("document.querySelector('canvas').toDataURL('image/png').split(',')[1]")));print(json.dumps(result),flush=True);assert result['error']==0
  print(json.dumps({'errors':errors}),flush=True);assert not errors;assert results[2]['visual']['carriages']>=2;browser.close()
finally:server.terminate();server.wait()
