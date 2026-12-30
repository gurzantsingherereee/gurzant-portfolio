"""Real browser renders the actual shop sign atlas with the local OFL font."""
import argparse,json,subprocess,socket,urllib.request,time,os
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chromium',required=True);p.add_argument('--out',default='/tmp/sylvan-signs-native.png');args=p.parse_args()
root=Path(__file__).resolve().parents[1]
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
server=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
url=f'http://127.0.0.1:{port}/tests/sylvan-sign-native.html'
try:
 for _ in range(60):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.3)
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=args.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
  page=browser.new_page(viewport={'width':1592,'height':380},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda x:errors.append(str(x)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(url);page.wait_for_function('window.sylvanSignProof !== undefined',timeout=60000)
  r=page.evaluate('window.sylvanSignProof');assert r['ok'] and r['loaded'] and r['labels']==12 and r['draws']==1 and not errors,(r,errors)
  page.screenshot(path=args.out)
  print(json.dumps({'proof':r,'errors':errors}),flush=True);browser.close()
finally:server.terminate();server.wait()
