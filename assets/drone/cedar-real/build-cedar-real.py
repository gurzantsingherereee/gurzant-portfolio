"""Original three building street pilot. Metre-correct facade assemblies,
photo PBR from retained Poly Haven CC0 source derivatives; no external mesh."""
from pathlib import Path
from math import *
from array import array
from collections import defaultdict
import io, json, struct, random, gzip
from PIL import Image,ImageDraw,ImageFont
ROOT=Path(__file__).parent
# Reuse only the existing original geometry authoring utilities, not old building assemblies.
source=(ROOT.parent/'infill/build-infill.py').read_text()
exec(source[source.index('def color(h):'):source.index('# Original architecturally varied')])
models=[]; materials=[]; mats={}
def B(name): m=Model(name);models.append(m);return m
def M0(name,h,r=.85,metal=0,emit=None):
 return M('cedar-real-'+name,h,r,metal,emit)
for a in [('brick','ffffff',.9),('stone','d7c3ab',.86),('stucco','e1d6c3',.88),('roof','786f64',.9),('iron','353c3a',.63,.65),('bronze','716658',.48,.6),('wood','67483d',.72),('white','e2ded3',.8),('reveal','5b5752',.9),('pane','30414a',.15,.06),('pane-sky','4d6871',.18,.04),('pane-lit','98805d',.23,.04,'4a321a'),('curtain','b6ae9f',.87),('roller','8f9490',.66,.45),('leaf','51643f',.9),('leaf-light','6c7e49',.87),('soil','514839',1),('tile','6d4636',.87),('light','f4dca9',.5,0,'b69961'),('gallery-sign','ffffff',.85),('awning','6f8076',.91),('linen','e6d6b8',.9)]:M0(*a)
def box(m,k,x,y,z,w,h,d,r=0): m.box('cedar-real-'+k,x,y,z,w,h,d,r)
def tube(m,k,a,b,r,n=8): m.tube('cedar-real-'+k,a,b,r,n=n)
def slope(m,k,x0,x1,y0,y1,z0,z1,t=.09):m.slope('cedar-real-'+k,x0,x1,y0,y1,z0,z1,t)
def stone(m,x,y,z,w,h,d): box(m,'stone',x,y,z,w,h,d)
def window(m,x,y,z,w,h,i=0,style='stone',frame='iron',rot=0):
 # Recessed glass, sills with drip groove, inner reveal and sash.
 def at(a,b,c):return (x+a*cos(rot)+c*sin(rot),y+b,z-a*sin(rot)+c*cos(rot))
 def q(k,a,b,c,W,H,D):box(m,k,*at(a,b,c),W,H,D,rot)
 q('reveal',0,0,-.12,w+.06,h+.06,.15)
 q('pane-lit' if i%7==0 else 'pane-sky' if i%4==0 else 'pane',0,0,-.031,w-.15,h-.15,.027)
 for a in [-1,1]:q(frame,a*(w/2-.045),0,.012,.073,h,.105);q(frame,0,a*(h/2-.04),.012,w,.07,.105)
 q(frame,0,0,.02,.046,h-.12,.09)
 if i%3!=1:q(frame,0,h*.21,.025,w-.08,.046,.075)
 if i%5==0:q('curtain',-w*.26,0,-.011,w*.39,h-.13,.019)
 for a in [-1,1]:q(style,a*(w/2+.065),0,.05,.13,h+.22,.23)
 q(style,0,h/2+.1,.055,w+.27,.14,.23)
 q(style,0,-h/2-.09,.095,w+.31,.12,.34)
 q('reveal',0,-h/2-.17,.06,w+.26,.045,.20)
def fullwall(m,W,D,F,R,y,h,bays,kind='brick',glass='iron',side=True,large=False):
 step=W/bays;ww=step*(.76 if large else .57);wh=h*(.72 if large else .60)
 # Physical piers and spandrels; windows are cutouts in wall rather than stickers.
 for z,rot in [(F,0),(R,pi)]:
  box(m,kind,0,y+(h-wh)*.25,z,W,(h-wh)*.5,.28)
  box(m,kind,0,y+h-(h-wh)*.25,z,W,(h-wh)*.5,.28)
  prev=-W/2
  for i in range(bays):
   x=-W/2+step*(i+.5);l=x-ww/2;r=x+ww/2
   if l>prev:box(m,kind,(l+prev)/2,y+h/2,z,l-prev,h,.28)
   window(m,x,y+h/2,z+.14*cos(rot),ww,wh,i+int(y),'stone',glass,rot)
   prev=r
  if prev<W/2:box(m,kind,(prev+W/2)/2,y+h/2,z,W/2-prev,h,.28)
 if side:
  for side in [-1,1]:
   x=side*W/2;rot=side*pi/2;step=D/3;ww=step*.5;cy=y+h/2
   box(m,kind,x,y+(h-wh)*.25,(F+R)/2,.28,(h-wh)*.5,D)
   box(m,kind,x,y+h-(h-wh)*.25,(F+R)/2,.28,(h-wh)*.5,D)
   prev=R
   for i in range(3):
    z=R+(i+.5)*step;l=z-ww/2;r=z+ww/2
    box(m,kind,x,cy,(prev+l)/2,.28,h,l-prev)
    window(m,x+side*.14,cy,z,ww,wh,i+int(y)+1,'stone',glass,rot);prev=r
   box(m,kind,x,cy,(prev+F)/2,.28,h,F-prev)
def ledge(m,W,D,F,R,y,kind='stone'):
 for z in [F,R]:box(m,kind,0,y,z,W+.2,.12,.38);box(m,'reveal',0,y-.09,z,W+.14,.045,.25)
 for x in [-W/2,W/2]:box(m,kind,x,y,(F+R)/2,.38,.12,D+.22)
def planter(m,x,y,z,w=.70):
 box(m,'stone',x,y+.14,z,w,.28,.46);box(m,'soil',x,y+.29,z,w-.06,.025,.40)
 for j in range(3):m.sphere('cedar-real-leaf' if j%2 else 'cedar-real-leaf-light',x+(j-1)*w*.25,y+.46,z,.19,.22,.18,n=7,rows=4)
def balcony(m,x,y,z,w,d=.7):
 stone(m,x,y,z+d*.48,w,.18,d+.1)
 box(m,'roof',x,y+.11,z+d*.48,w-.12,.06,d-.04)
 box(m,'iron',x,y+1.03,z+d,w,.055,.065)
 box(m,'iron',x,y+.29,z+d,w,.047,.06)
 for j in range(int(w/.23)+1):
  a=x-w/2+j*w/int(w/.23);box(m,'iron',a,y+.68,z+d,.033,.72,.035)
 for side in [-1,1]:
  box(m,'iron',x+side*w/2,y+.66,z+d/2,.06,.68,.055);box(m,'iron',x+side*w/2,y+1.03,z+d/2,.055,.055,d)
  planter(m,x+side*(w*.5-.33),y+.16,z+d*.7,.54)
def ac(m,x,y,z):
 box(m,'white',x,y,z,.62,.42,.35);box(m,'reveal',x,y,z+.187,.51,.34,.035)
 for i in range(5):box(m,'roller',x,y-.145+i*.072,z+.21,.49,.02,.033)
 tube(m,'roller',(x-.22,y-.19,z),(x-.32,y-.42,z-.18),.025,6)
def roof(m,W,D,F,R,y,top):
 box(m,'roof',0,y,(F+R)/2,W+.1,.16,D+.1)
 for z in [F,R]:stone(m,0,y+.36,z,W+.12,.58,.18);stone(m,0,y+.69,z,W+.17,.11,.29)
 for x in [-W/2,W/2]:stone(m,x,y+.36,(F+R)/2,.18,.58,D+.12);stone(m,x,y+.69,(F+R)/2,.28,.11,D+.18)
 box(m,'stucco',-W*.25,(top+y)/2,R+1.3,W*.31,top-y,2.2);box(m,'roof',-W*.25,top-.06,R+1.3,W*.34,.12,2.4)
 for x in [.3,W*.24]:box(m,'roller',x,y+.33,R+1.15,.57,.5,.65);ac(m,x,y+.34,R+1.46)
 for x in [-W*.29,0,W*.29]:planter(m,x,y+.09,F-.7,.8)
def ground(m,W,D,F,R,kind='brick',style='residence'):
 h=3.25
 # Brick/piers, entrance depth, separate display windows and doors.
 box(m,kind,0,2.99,F,W,.52,.36)
 box(m,kind,0,.16,F,W,.32,.35)
 centers=[-W/3,0,W/3];step=W/3
 for x in [-W/2,-W/6,W/6,W/2]: box(m,kind,x,1.67,F,.40,2.85,.5);stone(m,x,1.65,F+.24,.15,2.58,.12)
 for j,x in enumerate(centers):
  w=step-.50
  box(m,'reveal',x,1.53,F-.34,w,2.64,.24)
  # Real deep display glazing/entry door with handle and frame.
  window(m,x,1.53,F-.06,w,2.56,j+(1 if style=='gallery' else 2),'stone','bronze')
  if j==1:
   box(m,'wood' if style=='residence' else 'iron',x,1.18,F+.08,.10,2.26,.10)
   for a in [-1,1]:tube(m,'bronze',(x+a*.18,1.03,F+.21),(x+a*.18,1.40,F+.21),.026,8)
  else:
   box(m,'stone',x,.24,F+.06,w,.24,.30)
   box(m,'roller',x,2.68,F+.01,w,.20,.22)
  # warm downlight with shallow can; no extra dynamic light cost.
  box(m,'bronze',x,2.93,F+.31,.24,.12,.35);box(m,'light',x,2.86,F+.31,.16,.035,.21)
 box(m,kind,0,1.62,R,W,3.24,.28)
 for x in [-W*.27,W*.27]:window(m,x,1.80,R-.25,1.50,1.8,4,'stone','iron',pi)
 for a in [-1,1]:
  box(m,kind,a*W/2,1.62,(R+F)/2,.28,3.24,D)
  for z in [R+D*.27,R+D*.66]:window(m,a*(W/2+.25),1.76,z,1.55,1.80,5,'stone','iron',a*pi/2)
 return h
# Exact prior source local envelopes. Each replacement's widest footprint is
# a masonry foundation skirt, which anchors physical collision/door approach.
records=[
 ('InfillTownhouse',[-5.525,0,-4.875],[5.590,11.545,6.215],'brick','townhouse'),
 ('InfillGallery',[-6.235,0,-5.2],[6.235,11.175,6.04],'stucco','gallery'),
 ('InfillBalcony',[-5.735,0,-5.1],[5.736,13.825,6.425],'brick','apartment')]
for name,lo,hi,kind,style in records:
 m=B(name);width=hi[0]-lo[0];depth=hi[2]-lo[2];W=width-.75;F=hi[2]-1.04;R=lo[2]+.41;D=F-R;top=hi[1]
 box(m,'stone',(lo[0]+hi[0])/2,.095,(lo[2]+hi[2])/2,width,.19,depth)
 y=ground(m,W,D,F,R,'brick' if style=='gallery' else kind,'gallery' if style=='gallery' else 'residence')
 if style=='townhouse':
  # Brick walk-up with pitched slate roof, classical cornices and deep bays.
  for i in range(2):
   fullwall(m,W,D,F,R,y,3.08,3,'brick');ledge(m,W,D,F,R,y+.05)
   for x in [-W/3,W/3]:
    balcony(m,x,y+.17,F+.16,2.25,.68)
   for x in [-.85,.85]:ac(m,x,y+.58,R-.05)
   y+=3.08
  ledge(m,W,D,F,R,y+.12)
  # Gabled roof, full ridge and individual roof standing seams.
  mid=(F+R)/2;roofY=y+.15
  slope(m,'tile',-W/2-.1,W/2+.1,roofY,top,R-.12,mid,.12)
  slope(m,'tile',-W/2-.1,W/2+.1,top,roofY,mid,F+.12,.12)
  for j in range(12):
   x=-W/2+j*W/11
   tube(m,'bronze',(x,roofY+.015,R-.1),(x,top-.035,mid),.024,6);tube(m,'bronze',(x,top-.035,mid),(x,roofY+.015,F+.1),.024,6)
  # Gable end cap triangles (explicit true pitched roof volume).
  for side in [-1,1]:
   a=(side*W/2,roofY,R);b=(side*W/2,roofY,F);c=(side*W/2,top-.085,mid);m.tri('cedar-real-brick',*( (a,c,b) if side>0 else (a,b,c)))
 elif style=='gallery':
  # Industrial brick/stone retail gallery, giant shopfront bays recessed behind a deep structural canopy.
  for i in range(2):
   fullwall(m,W,D,F,R,y,3.1,3,'stucco','bronze',large=True);ledge(m,W,D,F,R,y+.11)
   for x in [-W*.33,0,W*.33]:box(m,'iron',x,y+1.55,F+.30,.12,2.88,.20)
   y+=3.1
  # Deep slate retail facade fascia and one original generic wayfinding sign.
  # The letter art is a local texture, not a third-party brand or client.
  box(m,'iron',0,3.02,F+.32,W-.65,.52,.13)
  m.quad('cedar-real-gallery-sign',(-2.75,2.81,F+.40),(2.75,2.81,F+.40),(2.75,3.23,F+.40),(-2.75,3.23,F+.40))
  # Fabric canopy, alternating muted natural cotton over the doorway; stays
  # entirely within existing front envelope, high enough to enter beneath.
  for j in range(9):
   a=-2.7+j*.6;b=a+.6
   slope(m,'awning' if j%2==0 else 'linen',a,b,2.84,2.60,F+.32,F+.97,.04)
   box(m,'awning' if j%2==0 else 'linen',(a+b)/2,2.55,F+.96,.60,.10,.04)
  for x in [-2.67,2.67]:tube(m,'iron',(x,2.83,F+.34),(x,2.60,F+.97),.032,6)
  for x in [-W*.40,W*.40]:planter(m,x,.19,F+.54,.64)
  stone(m,0,3.33,F+.43,W+.1,.17,.98)
  for j in range(10):box(m,'bronze',-W/2+.2+j*(W-.4)/9,2.97,F+.50,.08,.125,.75)
  roof(m,W,D,F,R,y+.16,top)
 elif style=='apartment':
  # Layered apartment with broad balconies, setbacks and shaded upper terrace.
  for i in range(3):
   cw=W if i<2 else W*.83;cf=F if i<2 else F-.39
   fullwall(m,cw,cf-R,cf,R,y,3.0,3,'brick' if i!=2 else 'stucco')
   ledge(m,cw,cf-R,cf,R,y+.08)
   for x in [-cw*.28,cw*.28]:balcony(m,x,y+.17,cf+.16,cw*.36,.68)
   for x in [-.83,.83]:ac(m,x,y+.63,R-.04)
   y+=3.0
  roof(m,W*.83,F-.39-R,F-.39,R,y+.1,top)
 # Thin original rainwater downpipes visible along facade edge and side.
 for a in [-1,1]:
  x=a*(W/2-.13);tube(m,'roller',(x,.2,F+.19),(x,9.15,F+.19),.045,8)
  tube(m,'roller',(x,.2,F+.19),(x,.15,F+.33),.045,8)
 # Exact source bound height/footprint. Clamp any very small decorative
 # protrusion instead of expanding the surveyed collision or door threshold.
 for pos,nrm,idx,cache in m.parts.values():
  for j in range(0,len(pos),3):
   for k in range(3):pos[j+k]=round(max(lo[k],min(hi[k],pos[j+k])),5)
# GLB writer, one primitive per physical material; PNG authentic photography
# source derivatives, encoded at high quality. Use true metre UVs.
buf=bytearray();views=[];accs=[];nodes=[];meshes=[];images=[];textures=[]
def align():buf.extend(b'\0'*((-len(buf))%4))
def view(data,target=None):
 align();off=len(buf);buf.extend(data);v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
 if target:v['target']=target
 views.append(v);return len(views)-1
def acc(data,typ,ct,target,mins=None,maxs=None):
 a=array('f' if ct==5126 else 'H' if ct==5123 else 'I',data);v=view(a.tobytes(),target);d={'bufferView':v,'componentType':ct,'count':len(data)//(3 if typ=='VEC3' else 2 if typ=='VEC2' else 1),'type':typ}
 if mins is not None:d.update(min=mins,max=maxs)
 accs.append(d);return len(accs)-1
photo=ROOT.parent/'downtown/photo-facade'
for tile,names in [('brick',['brick']),('stone',['stone','stucco','roof'])]:
 ids=[]
 for tex in ['albedo','normal','arm']:
  im=Image.open(photo/(tile+'-'+tex+'.webp')).convert('RGB');bb=io.BytesIO();im.save(bb,format='PNG',optimize=True)
  images.append({'name':tile+'-'+tex,'mimeType':'image/png','bufferView':view(bb.getvalue())});textures.append({'sampler':0,'source':len(images)-1});ids.append(len(textures)-1)
 for name in names:
  mat=materials[mats['cedar-real-'+name]];p=mat['pbrMetallicRoughness'];p['baseColorTexture']={'index':ids[0]};p['metallicRoughnessTexture']={'index':ids[2]};p['metallicFactor']=0;p['roughnessFactor']=1;mat['normalTexture']={'index':ids[1],'scale':.63 if tile=='brick' else .35};mat['occlusionTexture']={'index':ids[2],'strength':.55}
# Original generic gallery sign, rendered via local font. No outside branding.
sign=Image.new('RGB',(512,64),'#344146');draw=ImageDraw.Draw(sign);font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed.ttf',34)
draw.text((256,32),'DESIGN  GALLERY',font=font,anchor='mm',fill='#e7d8bc')
out=io.BytesIO();sign.save(out,format='PNG',optimize=True);images.append({'name':'original generic gallery sign','mimeType':'image/png','bufferView':view(out.getvalue())});textures.append({'sampler':0,'source':len(images)-1});materials[mats['cedar-real-gallery-sign']]['pbrMetallicRoughness']['baseColorTexture']={'index':len(textures)-1}
stats={}
for m in models:
 prim=[];tri=0
 for mat,(p,n,idx,cache) in m.parts.items():
  if not idx:continue
  mn=[min(p[i::3]) for i in range(3)];mx=[max(p[i::3]) for i in range(3)];uv=[]
  for j in range(len(p)//3):
   x,y,z=p[3*j:3*j+3];nx,ny,nz=n[3*j:3*j+3]
   a,b=(x,y) if abs(nz)>=abs(nx) and abs(nz)>=abs(ny) else (z,y) if abs(nx)>=abs(ny) else (x,z)
   if mat.endswith('gallery-sign'):
    uv.extend(((x-mn[0])/max(.001,mx[0]-mn[0]),1-(y-mn[1])/max(.001,mx[1]-mn[1])));continue
   # Source concrete ~2.71m; brick tile ~2m. Flip V for photographed image convention.
   f=.50 if mat.endswith('brick') else .37;uv.extend((a*f,-b*f))
  prim.append({'attributes':{'POSITION':acc(p,'VEC3',5126,34962,mn,mx),'NORMAL':acc(n,'VEC3',5126,34962),'TEXCOORD_0':acc(uv,'VEC2',5126,34962)},'indices':acc(idx,'SCALAR',5123 if len(p)//3<65536 else 5125,34963,[min(idx)],[max(idx)]),'material':mats[mat]});tri+=len(idx)//3
 meshes.append({'name':m.name,'primitives':prim});nodes.append({'name':m.name,'mesh':len(meshes)-1});stats[m.name]=tri
align();doc={'asset':{'version':'2.0','generator':'Original Cedar real street architecture pilot','copyright':'Original geometry for Gurzant Singh portfolio, Poly Haven CC0 brick and concrete photos, see provenance'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accs}
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);data=struct.pack('<4sII',b'glTF',2,len(j)+len(buf)+28)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf
out=ROOT/'cedar-real.glb.bin';out.write_bytes(gzip.compress(data,compresslevel=9,mtime=0));(ROOT/'triangles.json').write_text(json.dumps(stats,indent=2)+'\n');print(stats,'raw',len(data),'compressed',out.stat().st_size)
