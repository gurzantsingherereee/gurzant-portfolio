"""Native Chromium/SwiftShader A/B of literal production water/sky shaders.
Start standard Vite on loopback, then run with URL and output directory.
No physical phone/FPS claims; before/after share the actual geometry."""
import sys,os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:4239/tests/coastal-fog-native.html'
out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/coastal-fog-native');out.mkdir(parents=True,exist_ok=True)
exe=os.environ.get('CHROMIUM_PATH','/tmp/chromium')
def delta(a,b):return max(abs(x-y) for x,y in zip(a,b))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=exe,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--single-process'],headless=True)
 page=b.new_page(viewport={'width':393,'height':722});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda c:errors.append(c.text) if c.type=='error' else None)
 page.goto(url,wait_until='load',timeout=120000);page.wait_for_function('window.fogReady',timeout=120000)
 report={'metadata':page.evaluate('window.fogMetadata'),'colorCases':[],'nearCases':[],'composerCases':[],'coast':[]}
 def sw(kind,variant,mode,time='sunset',weather='clear',exposure=1.08,clock=1.2):
  r=page.evaluate('a=>window.fogSwatch(...a)',[kind,variant,mode,time,weather,exposure,clock]);assert not r['shaderErrors'] and not r['glError'],r;return r
 if '--coast-only' not in sys.argv:
  cases=[('sunset','clear',1.08),('day','clear',1.08),('night','clear',1.08),('sunset','rain',1.08),('day','fog',1.08),('night','snow',1.08),('sunset','clear',.45),('sunset','clear',2.2)]
  for t,w,e in cases:
   ref=sw('standard','after','direct',t,w,e)
   for k in ['far-water','horizon']:
    before=sw(k,'before','direct',t,w,e);after=sw(k,'after','direct',t,w,e)
    assert delta(after['center'][:3],ref['center'][:3])<=1,(t,w,e,k,after['center'],ref['center'])
    r={'time':t,'weather':w,'exposure':e,'kind':k,'before':before['center'],'after':after['center'],'standard':ref['center'],'expected':after['expected'],'beforeError':delta(before['center'][:3],ref['center'][:3]),'afterError':delta(after['center'][:3],ref['center'][:3])};report['colorCases'].append(r)
    if t=='sunset' and w=='clear' and e==1.08:
     assert r['beforeError']>=15,r
     for variant in ['before','after']:
      sw(k,variant,'direct',t,w,e);page.locator('canvas').screenshot(path=str(out/(k+'-'+variant+'.png')))
  motion=[]
  for t,w in [('sunset','clear'),('day','rain'),('night','snow')]:
   for k in ['near-water','upper-sky']:
    for clock in [0,1.25,4.7]:
     a=sw(k,'before','direct',t,w,1.08,clock);b1=sw(k,'after','direct',t,w,1.08,clock)
     assert a['patch']==b1['patch'],(k,t,w,clock,delta(a['patch'],b1['patch']))
     report['nearCases'].append({'kind':k,'time':t,'weather':w,'clock':clock,'exactPatch':True,'pixel':a['center']})
     if k=='near-water' and t=='sunset':motion.append(a['patch'])
  assert any(x!=motion[0] for x in motion[1:]),'actual near wave motion absent'
  for k in ['near-water','far-water','horizon','upper-sky']:
   for t,w in [('sunset','clear'),('night','snow')]:
    a=sw(k,'before','composer',t,w);b1=sw(k,'after','composer',t,w)
    assert delta(a['patch'],b1['patch'])<=1,(k,t,w,delta(a['patch'],b1['patch']))
    report['composerCases'].append({'kind':k,'time':t,'weather':w,'maxCodeDifference':delta(a['patch'],b1['patch']),'before':a['center'],'after':b1['center']})
  assert not errors,errors
  (out/'swatches.json').write_text(json.dumps(report,indent=2))
 if '--swatches-only' not in sys.argv:
  for mode in ['direct','composer']:
   before=page.evaluate('a=>window.fogCoast(...a)',['before',mode]);page.locator('canvas').screenshot(path=str(out/('coast-'+mode+'-before.png')))
   after=page.evaluate('a=>window.fogCoast(...a)',['after',mode]);page.locator('canvas').screenshot(path=str(out/('coast-'+mode+'-after.png')))
   assert before['geometry']==after['geometry'],(before,after)
   assert not before['shaderErrors'] and not after['shaderErrors'] and not before['glError'] and not after['glError']
   assert before['draws']==after['draws'] and before['triangles']==after['triangles']
   if mode=='direct':assert after['difference']['different']>0,after
   if mode=='composer':assert after['difference']['max']<=1,after
   report['coast'].append({'mode':mode,'before':before,'after':after})
 assert not errors,errors
 report['pageErrors']=errors;(out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report));b.close()
