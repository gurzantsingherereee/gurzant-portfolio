import subprocess,time,socket,urllib.request,json,base64,argparse
from pathlib import Path
from playwright.sync_api import sync_playwright
ap=argparse.ArgumentParser();ap.add_argument('--chromium',required=True);ap.add_argument('--out',default='/tmp');args=ap.parse_args();root=Path(__file__).resolve().parents[1];out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}/tests/northern-road-native.html'
p=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(50):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.2)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']);page=browser.new_page(viewport={'width':960,'height':600});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.goto(url);page.wait_for_function('window.northResult !== undefined',timeout=90000);print(json.dumps({'after':page.evaluate('window.northResult'),'errors':errs}));(out/'north-road-after.png').write_bytes(base64.b64decode(page.evaluate("document.querySelector('canvas').toDataURL('image/png').split(',')[1]")));before=page.evaluate('window.renderNorth(false)');(out/'north-road-before.png').write_bytes(base64.b64decode(page.evaluate("document.querySelector('canvas').toDataURL('image/png').split(',')[1]")));print(json.dumps({'before':before,'errors':errs}));assert not errs and before['glError']==0;browser.close()
finally:p.terminate();p.wait()
