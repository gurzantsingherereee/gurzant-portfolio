"""Native Web Audio proof; synthetic SFX and existing original radio only.
Minimal Fly lazy loader in desktop/mobile-sized Chromium, not physical-device audio/FPS.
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
with TemporaryDirectory(prefix='air-audio-') as tmp:
    p=Path(tmp);shutil.copy(root/'assets/drone/audio.js',p/'audio.js')
    (p/'index.html').write_text("""<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><button id="fly">Fly</button><button id="gesture">Resume audio</button><script type=module>
const Native=window.AudioContext||window.webkitAudioContext;window.contexts=[];window.outputs=[];
class Tracked extends Native{constructor(...args){super(...args);window.contexts.push(this);this._gains=0;}createGain(){const g=super.createGain();if(this._gains++===0)window.outputs.push(g);return g;}}
window.AudioContext=Tracked;window.mount=async()=>{const {createFlightAudio}=await import('./audio.js');window.audio=createFlightAudio();};
document.querySelector('#fly').addEventListener('click',()=>window.mount());
window.rms=()=>{const c=window.contexts.at(-1),g=window.outputs.at(-1);if(!window.analyser||window.analyser.context!==c){window.analyser=c.createAnalyser();window.analyser.fftSize=1024;g.connect(window.analyser);}const a=new Float32Array(window.analyser.fftSize);window.analyser.getFloatTimeDomainData(a);return Math.sqrt(a.reduce((s,v)=>s+v*v,0)/a.length)};
</script>""")
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp));Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}';reports=[]
    try:
        with sync_playwright() as pw:
            for mobile in [False,True]:
                args=['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=user-gesture-required'];exe=os.environ.get('AIR_CHROMIUM')
                if exe=='/tmp/chromium':args+=['--single-process','--no-zygote']
                browser=pw.chromium.launch(executable_path=exe,headless=True,args=args)
                context=browser.new_context(viewport={'width':390 if mobile else 1280,'height':844 if mobile else 720},is_mobile=mobile,has_touch=mobile)
                page=context.new_page();requests=[];errors=[]
                page.on('request',lambda r:requests.append(r.url));page.on('pageerror',lambda e:errors.append(str(e)))
                page.goto(url,wait_until='networkidle');assert not any('audio.js' in u for u in requests);assert page.evaluate('window.contexts.length')==0
                page.locator('#fly').click();page.wait_for_function("window.audio&&audio.metrics().state==='running'",timeout=10000)
                page.evaluate("audio.motor(10,true,'car');window.rms()");page.wait_for_timeout(450);live=page.evaluate("rms()")
                assert live>0.0008,live
                page.evaluate("audio.mute(true);audio.radio('pulse');audio.ambient({club:1,dogs:1});audio.effect('impact',{speed:8});");page.wait_for_timeout(160)
                muted=page.evaluate('({rms:rms(),metrics:audio.metrics()})');assert muted['rms']<1e-4 and muted['metrics']['activeVoices']==0
                page.evaluate("audio.mute(false);audio.motor(10,true,'bike');audio.ambient({club:1});");page.wait_for_timeout(450);restored=page.evaluate('rms()');assert restored>0.0008,restored
                page.evaluate("audio.mix({music:0,effects:0,ambience:0});audio.radio('pulse');audio.ambient({water:1,traffic:1,train:1,rain:1,club:1,dogs:1});")
                page.wait_for_timeout(160);zero=page.evaluate('rms()');assert zero<1e-4,zero
                page.evaluate("audio.channelVolume('effects',1)");page.wait_for_timeout(450);effect_rms=page.evaluate('rms()');assert effect_rms>0.0008,effect_rms
                page.evaluate("audio.channelVolume('effects',0);audio.channelVolume('ambience',1)");page.wait_for_timeout(450);ambience_rms=page.evaluate('rms()');assert ambience_rms>0.0001,ambience_rms
                page.evaluate("audio.channelVolume('ambience',0);audio.ambient({});audio.channelVolume('music',1)");before_music=page.evaluate('audio.metrics().scheduled')
                # Do not call ambient(), motor() or a render frame. The real
                # native audio-clock timer must advance the existing radio.
                music_rms=[]
                for _ in range(7):
                    page.wait_for_timeout(155);music_rms.append(page.evaluate('rms()'))
                assert max(music_rms)>0.0001,music_rms
                assert page.evaluate('audio.metrics().scheduled')>before_music
                page.evaluate("audio.channelVolume('music',0)");page.wait_for_timeout(160);category_zero=page.evaluate('rms()')
                assert category_zero<1e-4 and not page.evaluate('audio.metrics().musicTimerActive')
                page.evaluate("audio.radio('off');audio.mix({music:1,effects:1,ambience:1})")
                page.evaluate("audio.visible(false)");page.wait_for_function("audio.metrics().state==='suspended'");assert page.evaluate('audio.metrics().activeVoices')==0
                page.evaluate("audio.visible(true)");page.wait_for_function("audio.metrics().state==='running'");page.evaluate("audio.motor(6,true,'boat')");page.wait_for_timeout(450);assert page.evaluate('rms()')>0.0008
                page.evaluate("audio.effect('arrival');audio.close()");page.wait_for_function("contexts[0].state==='closed'");closed=page.evaluate('audio.metrics()');assert closed['persistentSources']==0 and closed['activeVoices']==0
                page.locator('#fly').click();page.wait_for_function("contexts.length===2&&audio.metrics().state==='running'");page.evaluate('audio.close()');page.wait_for_function("contexts[1].state==='closed'");assert not errors,errors
                # Separate fresh, nonactivated page tests native strict-autoplay
                # fallback where Chromium actually enforces it.
                browser.close()
                blocked_browser=pw.chromium.launch(executable_path=exe,headless=True,args=args);blocked_context=blocked_browser.new_context();blocked_page=blocked_context.new_page();blocked_page.goto(url,wait_until='networkidle');blocked_page.evaluate("window.mount()");blocked_page.wait_for_function('!!window.audio');blocked_page.wait_for_timeout(200)
                before=blocked_page.evaluate("audio.motor(8,true,'drone');audio.effect('arrival');audio.metrics()")
                blocked=before['state']!='running'
                if blocked:
                    assert before['activeVoices']==0 and before['master']==0
                    blocked_page.locator('#gesture').click();blocked_page.wait_for_function("audio.metrics().state==='running'",timeout=10000)
                blocked_page.evaluate('audio.close()');blocked_page.wait_for_function("contexts[0].state==='closed'");blocked_browser.close()
                reports.append({'mobilePortrait':mobile,'liveRMS':live,'muteRMS':muted['rms'],'unmuteRMS':restored,'categoryRMS':{'allZero':zero,'effectsOnly':effect_rms,'ambienceOnly':ambience_rms,'musicOnlyPeak':max(music_rms),'musicOff':category_zero},'nativeAutoplayBlocked':blocked,'exitContextsClosed':2,'errors':errors})
    finally:server.shutdown()
    print(json.dumps({'nativeAudio':reports,'physicalDevice':'not measured'}))
