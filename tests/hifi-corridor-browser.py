"""Actual portfolio Fly entry, native WebGL software browser walkthrough. This is not physical-device FPS.
Example: python tests/hifi-corridor-browser.py dist /tmp/hifi-proof --chromium /path/to/chromium
"""
from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright
import argparse, os, time, json
p=argparse.ArgumentParser();p.add_argument('dist');p.add_argument('out');p.add_argument('--place',default='north-connector');p.add_argument('--desktop',action='store_true');p.add_argument('--chromium',required=True);a=p.parse_args();Path(a.out).mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=a.dist));Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/?debug=1#fly-mode';errors=[];console=[];report={}
try:
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=a.chromium,headless=True,env={**os.environ,'LD_LIBRARY_PATH':str(Path(a.chromium).parent)+':'+os.environ.get('LD_LIBRARY_PATH','')},args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox'])
        c=b.new_context(viewport={'width':960,'height':600} if a.desktop else {'width':390,'height':844},is_mobile=not a.desktop,has_touch=not a.desktop,device_scale_factor=1)
        pg=c.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('console',lambda m: console.append(m.text[:500]) if m.type in ('error','warning') else None);pg.set_default_timeout(45000)
        pg.goto(url,wait_until='domcontentloaded');entry=pg.locator('[data-drone-entry]');entry.wait_for();entry.click(force=True);print('entry clicked',flush=True)
        pg.locator('.drone-interface').wait_for(state='attached',timeout=90000)
        begin=time.monotonic();ready=False
        for it in range(100):
            try:
                for s in ('[data-skip-launch]','[data-skip-sweep]','[data-start-explore]','[data-skip-zone]'):
                    k=pg.locator(s).first
                    if k.is_visible() and k.is_enabled():k.click(force=True,timeout=2000)
                state=pg.locator('.drone-interface').get_attribute('data-player-phase',timeout=5000)
                if it%5==0:print('waiting',it,state,pg.locator('[data-loading]').text_content(timeout=2000),flush=True)
                if state=='flying' and not pg.locator('[data-start-explore]').first.is_visible():ready=True;break
            except Exception as e:print('entry tick',str(e)[:160],flush=True)
            if time.monotonic()-begin>180:break
            pg.wait_for_timeout(1000)
        if not ready: raise RuntimeError('Actual game never reached flying in 180s software launch')
        print('flying',flush=True)
        pg.locator('[data-menu]').first.click(force=True)
        pg.locator('[data-quality]').select_option('low');pg.locator('[data-places]').click(force=True)
        pg.locator('[data-place="'+a.place+'"]').click(force=True)
        skip=pg.locator('[data-travel-skip]')
        if skip.is_visible():skip.click(force=True)
        pg.wait_for_function("document.querySelector('.drone-interface')?.dataset.playerPhase==='flying'",timeout=60000)
        
        if a.place=='north-connector':
            pg.wait_for_function(r"()=>{const m=document.querySelector('[data-air-debug]')?.textContent.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return m&&Number(m[3])<-1150}",timeout=90000)
        if a.place=='cedar-junction':
            pg.wait_for_function(r"()=>{const m=document.querySelector('[data-air-debug]')?.textContent.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return m&&Number(m[1])>610&&Number(m[1])<930&&Number(m[3])<-1060&&Number(m[3])>-1260}",timeout=90000)
        pg.wait_for_timeout(3000);report['arrival']=pg.locator('[data-air-debug]').text_content();print('arrival',report['arrival'],flush=True)
        pg.screenshot(path=str(Path(a.out)/'arrival.png'),timeout=45000)
        pg.locator('[data-menu]').click(force=True);pg.locator('[data-ride]').click(force=True);pg.locator('[data-ride-id=walk]').click(force=True);pg.wait_for_timeout(3000)
        pg.wait_for_function("document.querySelector('.drone-interface')?.dataset.playerMode==='walk'",timeout=30000);pg.wait_for_timeout(2000);report['walk']=pg.locator('[data-air-debug]').text_content();pg.screenshot(path=str(Path(a.out)/'walk.png'),timeout=45000)
        pg.locator('[data-menu]').click(force=True);pg.locator('[data-reset]').click(force=True);pg.wait_for_timeout(1000);pg.locator('.flight-quick [data-exit]').click(force=True);report['exit']=not pg.locator('.drone-interface').count();b.close()
except BaseException as e:report['blocker']=str(e)[:600]
finally:server.shutdown();report['errors']=errors;report['console']=console[-15:];print(json.dumps(report,indent=2),flush=True);Path(a.out,'report.json').write_text(json.dumps(report,indent=2))
if 'blocker' in report or errors or not report.get('exit'):
    raise SystemExit(1)
