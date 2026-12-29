"""Native WebAudio check for original vehicle signal sounds only.
No physical speaker or device measurement; no game/portfolio changes.
"""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright
import json, os, shutil
root=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
with TemporaryDirectory(prefix='air-horn-') as tmp:
    p=Path(tmp);shutil.copy(root/'assets/drone/audio.js',p/'audio.js')
    (p/'index.html').write_text("""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><button id="fly">Fly</button><script type=module>
const Native=window.AudioContext||window.webkitAudioContext;window.contexts=[];window.outputs=[];
class Tracked extends Native{constructor(...args){super(...args);window.contexts.push(this);this._gains=0;}createGain(){const g=super.createGain();if(this._gains++===0)window.outputs.push(g);return g;}}
window.AudioContext=Tracked;
document.querySelector('#fly').addEventListener('click',async()=>{const {createFlightAudio}=await import('./audio.js');window.audio=createFlightAudio();});
window.rms=()=>{const c=window.contexts.at(-1),g=window.outputs.at(-1);if(!window.analyser||window.analyser.context!==c){window.analyser=c.createAnalyser();window.analyser.fftSize=1024;g.connect(window.analyser);}const a=new Float32Array(window.analyser.fftSize);window.analyser.getFloatTimeDomainData(a);return Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)};
window.measureHorn=async mode=>{const before=audio.metrics().scheduled,fired=audio.horn(mode),repeated=audio.horn(mode);let peak=0;
 for(let i=0;i<12;i++){await new Promise(r=>setTimeout(r,20));peak=Math.max(peak,rms());}
 return{fired,repeated,peak,voices:audio.metrics().scheduled-before};};
</script>""")
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp));Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}';reports=[]
    try:
        with sync_playwright() as pw:
            for mobile in [False,True]:
                args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required'];exe=os.environ.get('AIR_CHROMIUM')
                if exe=='/tmp/chromium':args+=['--single-process','--no-zygote']
                browser=pw.chromium.launch(executable_path=exe,headless=True,args=args)
                page=browser.new_page(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 720},is_mobile=mobile,has_touch=mobile)
                errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(url,wait_until='networkidle');assert page.evaluate('contexts.length')==0
                page.locator('#fly').click();page.wait_for_function("window.audio&&audio.metrics().state==='running'",timeout=10000)
                page.evaluate("audio.radio('off');audio.ambient({});audio.motor(0,false,'car');audio.mix({music:0,effects:1,ambience:0});rms()")
                page.wait_for_timeout(120);assert page.evaluate('rms()')<1e-4
                modes={}
                for mode in ['car','bike','cycle','boat']:
                    if modes:page.wait_for_timeout(750)
                    result=page.evaluate('mode=>measureHorn(mode)',mode);assert result['fired'] and not result['repeated'] and result['voices']==2,result
                    assert result['peak']>.0003,result;modes[mode]=result
                page.wait_for_timeout(750)
                assert not page.evaluate("audio.horn('walk')") and not page.evaluate("audio.horn('drone')")
                page.evaluate("audio.channelVolume('effects',0)")
                blocked=page.evaluate("measureHorn('car')");assert not blocked['fired'] and blocked['voices']==0 and blocked['peak']<1e-4,blocked
                page.evaluate("audio.channelVolume('effects',1);audio.mute(true)")
                muted=page.evaluate("measureHorn('car')");assert not muted['fired'] and muted['peak']<1e-4,muted
                page.evaluate('audio.mute(false);audio.visible(false)');page.wait_for_function("audio.metrics().state==='suspended'");assert not page.evaluate("audio.horn('car')")
                page.evaluate('audio.visible(true)');page.wait_for_function("audio.metrics().state==='running'")
                restored=page.evaluate("measureHorn('car')");assert restored['fired'] and restored['peak']>.0003
                page.evaluate('audio.close()');page.wait_for_function("contexts[0].state==='closed'");assert not page.evaluate("audio.horn('car')")
                assert page.evaluate('audio.metrics().activeVoices')==0
                page.locator('#fly').click();page.wait_for_function("contexts.length===2&&audio.metrics().state==='running'")
                assert page.evaluate("measureHorn('bike')")['fired'];page.evaluate('audio.close()');page.wait_for_function("contexts[1].state==='closed'")
                assert not errors,errors
                reports.append({'mobilePortrait':mobile,'hornSignals':modes,'effectsZero':blocked['peak'],'masterMute':muted['peak'],'restoredPeak':restored['peak'],'contextsClosed':2,'errors':errors})
                browser.close()
    finally:server.shutdown()
    print(json.dumps({'nativeHorn':reports,'physicalDevice':'not measured'}))
