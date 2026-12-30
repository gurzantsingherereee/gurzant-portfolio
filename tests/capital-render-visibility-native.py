"""Native WebGL paired comparison of the same real city and camera views.
Install Python playwright and pass CHROMIUM_EXECUTABLE if using a non-default
browser. Optional --screenshots DIRECTORY stores the optimized view PNGs.
Run from any directory; Vite runs on a temporary local port.
"""
import argparse, base64, json, os, socket, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--screenshots", type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
url = f"http://127.0.0.1:{port}/tests/capital-render-visibility-native.html"
server = subprocess.Popen(
    [str(root / "node_modules/.bin/vite"), "--host", "127.0.0.1",
     "--port", str(port), "--strictPort"], cwd=root,
    stdout=subprocess.DEVNULL, stderr=subprocess.STDOUT)
try:
    for _ in range(80):
        try:
            urllib.request.urlopen(url, timeout=.5)
            break
        except OSError:
            time.sleep(.25)
    with sync_playwright() as pw:
        options = dict(headless=True, args=["--no-sandbox", "--disable-dev-shm-usage",
            "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        if os.getenv("CHROMIUM_EXECUTABLE"):
            options["executable_path"] = os.environ["CHROMIUM_EXECUTABLE"]
        browser = pw.chromium.launch(**options)
        page = browser.new_page(viewport={"width": 640, "height": 520})
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.goto(url, wait_until="domcontentloaded")
        page.wait_for_function("window.ready||window.error", timeout=240000)
        assert not page.evaluate("window.error"), page.evaluate("window.error")
        for i, (x,z,yaw) in enumerate([(0,5,0),(0,5,3.14159),(0,5,1.5708),(15,15,.6)]):
            row = page.evaluate(f"window.qa.run({x},{z},{yaw})")
            image = base64.b64decode(row.pop("frame").split(",")[1])
            if args.screenshots:
                args.screenshots.mkdir(parents=True, exist_ok=True)
                (args.screenshots / f"view{i}.png").write_bytes(image)
            print(json.dumps(row), flush=True)
            assert row["baseline"] > row["optimized"], row
            assert row["pixels"]["max"] == 0 and row["pixels"]["rereadDifference"] == 0, row
        print("errors",errors)
        assert not errors, errors
        browser.close()
finally:
    server.terminate()
    server.wait()
