"""Compare two independent full-lamp decodes against production leased decoding.
Run with Python Playwright, Vite dependencies and optional CHROMIUM_EXECUTABLE.
GPU counts and pixel equality are from the real checked-in CC0 GLB; decoding
elapsed time is the bounded browser fixture, not a whole-game/device FPS claim.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, os, socket, subprocess, time, urllib.request

root = Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
url = f"http://127.0.0.1:{port}/tests/street-lamp-native-proof.html"
server = subprocess.Popen(
    [str(root / "node_modules/.bin/vite"), "--host", "127.0.0.1",
     "--port", str(port), "--strictPort"], cwd=root,
    stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
try:
    for _ in range(80):
        try:
            urllib.request.urlopen(url, timeout=.5).close()
            break
        except OSError:
            time.sleep(.25)
    with sync_playwright() as pw:
        opts = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage",
            "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"]}
        if os.environ.get("CHROMIUM_EXECUTABLE"):
            opts["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
        browser = pw.chromium.launch(**opts)
        errors = []
        page = browser.new_page(viewport={"width": 400, "height": 320})
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("window.ready||window.error", timeout=120000)
        assert not page.evaluate("window.error"), page.evaluate("window.error")
        proof = page.evaluate("window.proof")
        asset_size = (root / "assets/drone/avenue/street-lamp.glb").stat().st_size
        for separate, shared, pixels in [
            ("baseline", "optimized", "pixels"),
            ("warmSeparate", "warmShared", "warmPixels")]:
            a, b = proof[separate], proof[shared]
            assert a["counts"] == {"requests": 2, "decodedImages": 6, "bytes": asset_size*2}, a
            assert b["counts"] == {"requests": 1, "decodedImages": 3, "bytes": asset_size}, b
            assert a["memory"] == {kind: b["memory"][kind]*2 for kind in ["geometries", "textures"]}
            assert a["draws"] == b["draws"] and a["triangles"] == b["triangles"]
            assert a["remaining"]["max"] == b["remaining"]["max"] == proof[pixels]["max"] == 0
            assert a["released"] == b["released"] == {"geometries":0, "textures":0}
        assert proof["baseline"]["triangles"] > 0
        assert not errors, errors
        print(json.dumps({"proof":proof, "errors":errors}, indent=2), flush=True)
        browser.close()
finally:
    server.terminate()
    server.wait()
