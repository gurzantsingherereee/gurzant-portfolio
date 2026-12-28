"""Optional local visual QA after npm run build; requires Python Playwright and Chromium.
CHROME_BIN=/path/to/chromium python tests/home-press-browser.py --out /tmp/home-proof
Pass --baseline /path/to/unchanged/dist to capture the corresponding actual before view.
No external resources or instrumentation is shipped to visitors.
"""
from argparse import ArgumentParser
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json, os
from playwright.sync_api import sync_playwright

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

@contextmanager
def serve(path):
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=str(path))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}/'
        finally:
            server.shutdown()
            thread.join()

def ready(page, url):
    page.add_init_script("sessionStorage.setItem('gurzant-intro-v1','1')")
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) or
               r.request.url.startswith(('data:', 'blob:')) else r.abort())
    page.goto(url, wait_until='load')
    page.evaluate("document.fonts.ready")
    # External wordmark is its own SVG document with a 1.6-s entrance.
    # It cannot be awaited through the parent document's Web Animations API.
    page.wait_for_timeout(1650)
    page.locator('[data-focus-slide]:not([hidden]) img').evaluate("(el)=>el.decode()")

def verify(browser, url, size, out, motion, label):
    mobile = size[0] < 781
    context = browser.new_context(viewport={'width': size[0], 'height': size[1]},
                                  device_scale_factor=1, has_touch=mobile, is_mobile=mobile, reduced_motion=motion)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    ready(page, url)
    layout = page.evaluate("""() => {
      const b=s=>document.querySelector(s).getBoundingClientRect().toJSON();
      const copy=b('.focus-copy'), press=b('.focus-press'), image=b('.focus-visual');
      const topAt=s=>{const el=document.querySelector(s),r=el.getBoundingClientRect();
        if(r.top>innerHeight)return null;
        return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+Math.min(r.height/2,innerHeight-r.top-2)))};
      return {copy,press,image,scroll:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth,
        ctaClickable:topAt('.focus-cta'),name:document.querySelector('.focus-message h1').innerText.trim().split(/\\s+/).join(' '),
        ink:getComputedStyle(document.querySelector('.focus-press')).getPropertyValue('--focus-ink').trim(),
        timing:getComputedStyle(document.querySelector('.focus-press-impression')).animationDuration,
        motion:getComputedStyle(document.querySelector('.focus-press-impression')).animationName,
        pointer:getComputedStyle(document.querySelector('.focus-press')).pointerEvents}
    }""")
    assert layout['press']['width'] == layout['copy']['width'] and layout['press']['height'] == layout['copy']['height']
    if mobile:
        assert layout['press']['bottom'] <= layout['image']['top'] + 1, layout
    else:
        assert layout['press']['right'] <= layout['image']['left'] + 1, layout
    assert layout['ctaClickable'] and layout['pointer'] == 'none', layout
    assert layout['scroll'] == layout['viewport'] and layout['name'] == 'What should you notice first?', layout
    assert (layout['motion'] == 'none') == (motion == 'reduce'), layout
    assert layout['ink'] == page.locator('[data-focus-slide="0"]').get_attribute('data-ink')
    # Complete only this finite animation. No infinite background animation/timer to stop.
    page.eval_on_selector('.focus-press-impression', "(el)=>Promise.all(el.getAnimations().map(a=>a.finished))")
    if out:
        page.screenshot(path=out/f'{label}.png', animations='disabled')
    thumbs=page.locator('[data-focus-index]')
    assert thumbs.count() == page.locator('[data-focus-slide]').count() == 7
    for i in range(7):
        thumbs.nth(i).click()
        slide=page.locator('[data-focus-slide]:not([hidden])')
        assert slide.count()==1 and slide.get_attribute('data-focus-slide')==str(i)
        assert thumbs.nth(i).get_attribute('aria-pressed')=='true'
        assert page.locator('.focus-press').evaluate("el=>getComputedStyle(el).getPropertyValue('--focus-ink').trim()")==slide.get_attribute('data-ink')
        assert slide.get_attribute('data-project') in page.locator('.focus-live').inner_text()
        assert slide.locator('img').evaluate("async el=>{await el.decode();return el.naturalWidth>0}")
        if i==1 and out and label=='desktop':
            page.eval_on_selector('.focus-press-impression',"(el)=>Promise.all(el.getAnimations().map(a=>a.finished))")
            page.screenshot(path=out/'desktop-campaign-2.png', animations='disabled')
    thumbs.nth(6).press('ArrowRight')
    assert page.locator('[data-focus-slide]:not([hidden])').get_attribute('data-focus-slide')=='0'
    thumbs.nth(0).press('End')
    assert thumbs.nth(6).get_attribute('aria-pressed')=='true'
    if mobile:
        # Use touch events for deliberate swipe, without disabling normal page scroll.
        page.locator('.focus-visual').evaluate("""el=>{
          const p=(x)=>new Touch({identifier:1,target:el,clientX:x,clientY:200});
          el.dispatchEvent(new TouchEvent('touchstart',{touches:[p(200)]}));
          el.dispatchEvent(new TouchEvent('touchend',{changedTouches:[p(100)]}));
        }""")
        assert page.locator('[data-focus-slide]:not([hidden])').get_attribute('data-focus-slide')=='0'
    assert not errors, errors
    print(json.dumps(dict(label=label,viewport=size,motion=motion,slides_checked=7,layout_ok=True,page_errors=errors)))
    context.close()

def main():
    parser=ArgumentParser()
    parser.add_argument('--dist', type=Path, default=Path('dist'))
    parser.add_argument('--out',type=Path)
    parser.add_argument('--baseline',type=Path)
    args=parser.parse_args()
    if args.out:
        args.out.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'),args=['--disable-dev-shm-usage'])
        if args.baseline and args.out:
            with serve(args.baseline) as baseline_url:
                page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1)
                ready(page,baseline_url);page.screenshot(path=args.out/'desktop-before.png',animations='disabled');page.close()
        with serve(args.dist) as url:
            for size,motion,label in [((1440,900),'no-preference','desktop'),((393,852),'no-preference','phone'),
                                        ((320,667),'reduce','small-phone-reduced'),((1024,768),'reduce','laptop-reduced')]:
                verify(browser,url,size,args.out,motion,label)
        browser.close()

if __name__=='__main__':
    main()
