"""Real browser shader proof; software renderer does not establish hardware FPS."""
import argparse, json, os, socket, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

ap=argparse.ArgumentParser()
ap.add_argument("--chromium", required=True)
args=ap.parse_args()
root=Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(("127.0.0.1",0))
    port=sock.getsockname()[1]
url=f"http://127.0.0.1:{port}/tests/atmospheric-native-fixture.html"
server=subprocess.Popen([str(root/"node_modules/.bin/vite"),"--host","127.0.0.1","--port",str(port),"--strictPort"],cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(60):
        try:
            urllib.request.urlopen(url,timeout=.5).close()
            break
        except Exception:
            if server.poll() is not None:
                raise RuntimeError("Vite exited")
            time.sleep(.25)
    with sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=args.chromium,headless=True,args=["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-gpu-sandbox"])
        p=b.new_page(viewport={"width":400,"height":400})
        log=[]
        p.on("pageerror",lambda e:log.append(str(e)))
        p.on("console",lambda m:log.append(m.text) if m.type=="error" else None)
        p.goto(url)
        p.wait_for_function("window.result !== undefined",timeout=60000)
        r=p.evaluate("window.result")
        b.close()
    print(json.dumps({"result":r,"errors":log},indent=2))
    assert r["isWebGL2"] and r["glError"]==0 and not log
    assert 0<r["whole"]["count"]<50000 and r["whole"]["max"]>0
    assert r["interior"]["count"]==0 and r["low"]["count"]==0
    assert r["transmission"]["count"]==3600
    assert r["shadowError"]["count"]==0 and r["noLights"]["count"]==0
finally:
    server.terminate()
    server.wait(timeout=10)
