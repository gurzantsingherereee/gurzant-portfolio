# Optional actual Chromium layout/hit-test proof. No GPU/device FPS claims.
from playwright.sync_api import sync_playwright
from pathlib import Path
import re,json,os
root=Path(__file__).resolve().parents[1]
js=(root/'assets/drone/world.js').read_text()
html=js.split('const HTML = `',1)[1].split('`;\n',1)[0]
html=re.sub(r'\$\{[^}]+\}','',html)
css=(root/'assets/drone/world.css').read_text()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('AIR_CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(320,667),(393,722),(430,820),(812,375)]:
  page=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,device_scale_factor=1)
  page.set_content('<meta name="viewport" content="width=device-width,initial-scale=1"><style>'+css+'</style><div class="drone-interface flight-menu-open" style="--flight-vp-width:'+str(w)+'px;--flight-vp-height:'+str(h)+'px">'+html+'</div>')
  page.evaluate("""()=>{const q=s=>document.querySelector(s);q('.flight-hud').hidden=false;q('.flight-loading').hidden=true;q('[data-district]').innerHTML='<option>Old Bazaar</option>';q('.flight-joystick').hidden=true;q('.flight-height').hidden=true;}""")
  result=page.locator('[data-route]').evaluate("""el=>{const r=el.getBoundingClientRect(),tool=document.querySelector('.flight-tools').getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return {route:[r.x,r.y,r.width,r.height],tools:[tool.x,tool.y,tool.width,tool.height],hit:hit?.getAttribute('data-route')===null?hit?.className:'route',ok:hit===el||el.contains(hit),disjoint:r.right<=tool.left+1||tool.right<=r.left+1}}""")
  print(w,h,json.dumps(result),flush=True);assert result['ok'] and result['disjoint']
  page.close()
 b.close()
