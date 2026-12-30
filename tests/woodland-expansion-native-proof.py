"""Native software-WebGL screenshots of actual regional settlement meshes."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, subprocess, os, time, socket, urllib.request, json, base64
p=argparse.ArgumentParser();p.add_argument('--chromium',required=True);p.add_argument('--out',required=True);args=p.parse_args()
root=Path(__file__).resolve().parents[1];out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
url=f'http://127.0.0.1:{port}/tests/woodland-hamlets-native.html'
server=subprocess.Popen([str(root/'node_modules/.bin/vite'),'--host','127.0.0.1','--port',str(port),'--strictPort'],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 for i in range(60):
  try:urllib.request.urlopen(url,timeout=.5);break
  except:time.sleep(.2)
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=args.chromium,env=dict(os.environ,LD_LIBRARY_PATH=os.path.dirname(args.chromium)),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
  page=b.new_page(viewport={'width':960,'height':600});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  page.goto(url,timeout=120000);page.wait_for_function('window.hamletReady===true',timeout=120000)
  for view,tier in [('whole','low'),('rangerAerial','medium'),('willowAerial','medium'),('willowShore','low'),('pineInland','low'),('cafe','low')]:
   result=page.evaluate('(s)=>sampleHamlet(...s)',[view,tier]);(out/(view+'.png')).write_bytes(base64.b64decode(page.evaluate("document.getElementById('woodland-proof-canvas').toDataURL('image/png').split(',')[1]")));print(json.dumps({'view':view,'tier':tier,**result}),flush=True);assert result['glError']==0 and result['settlement']['houses']>=30 and result['settlement']['interiors']==2
  print(json.dumps({'errors':errors}),flush=True);assert not errors;b.close()
finally:server.terminate();server.wait()
