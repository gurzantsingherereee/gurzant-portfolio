from pathlib import Path
import argparse,base64,json,socket,subprocess,time,urllib.request
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--chromium',required=True);p.add_argument('--out',required=True);a=p.parse_args()
root=Path(__file__).resolve().parents[1];out=Path(a.out).resolve();out.mkdir(parents=True,exist_ok=True)
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}/tests/north-ridge-train-look-native.html'
server=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(60):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.3)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chromium,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox']);page=browser.new_page(viewport={'width':1100,'height':700});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(url);page.wait_for_function('window.trainLookReady===true||window.trainLookError',timeout=180000);assert not page.evaluate('window.trainLookError')
  results={}
  for mode in ('before','after'):
   for v in ('exterior','side','platform'):
    r=page.evaluate(f"window.sampleTrain('{mode}','{v}')");results[(mode,v)]=r;print(json.dumps(r),flush=True);assert r['gl']==0
    (out/f'north-ridge-{mode}-{v}.png').write_bytes(base64.b64decode(page.evaluate("document.querySelector('canvas').toDataURL('image/png').split(',')[1]")))
  for v in ('exterior','side','platform'):
   before,after=results['before',v],results['after',v];assert before['eye']==after['eye'] and before['target']==after['target'];assert after['visual']['northRidge']['carriages']==2
  print(json.dumps({'errors':errors}),flush=True);assert not errors;browser.close()
finally:server.terminate();server.wait()
