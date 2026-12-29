"""Original stylized color/normal treatment for the existing MIT head atlas.
No user photographs, biometric data or generated photo textures are used."""
import pathlib,struct,json,io
from PIL import Image
import numpy as np
from scipy.ndimage import gaussian_filter
ROOT=pathlib.Path(__file__).resolve().parent.parent
raw=(ROOT/'assets/drone/humans/Delivery_Male_01.glb').read_bytes()
n,_=struct.unpack_from('<II',raw,12);g=json.loads(raw[20:20+n]);data=raw[28+n:]
def image(name):
 i=next(i for i in g['images'] if i['name']==name);v=g['bufferViews'][i['bufferView']];off=v.get('byteOffset',0);return Image.open(io.BytesIO(data[off:off+v['byteLength']])).convert('RGB')
SIZE=768
src=np.array(image('m112_head_color').resize((SIZE,SIZE),Image.Resampling.LANCZOS),dtype=float)/255
yy,xx=np.mgrid[0:SIZE,0:SIZE];x=xx*512/SIZE;y=yy*512/SIZE
def smooth(a,b,z):
 t=np.clip((z-a)/(b-a),0,1);return t*t*(3-2*t)
def ellipse(cx,cy,rx,ry):
 return ((x-cx)/rx)**2+((y-cy)/ry)**2
# The licensed UV atlas already has deliberate eye, nose, lip and brow
# paintings. Preserve those anatomically aligned features, soften mottling
# around forehead and cheeks, and gently warm the overall skin tone.
face=(1-smooth(.77,1.04,ellipse(257,145,92,70)))*smooth(87,101,y)*(1-smooth(181,203,y))
# Do not blend the dark sideburn or cap texture into skin.
face*=smooth(.10,.31,src.mean(axis=2))
eyes=np.maximum(1-smooth(.72,1.45,ellipse(214,144,30,25)),1-smooth(.72,1.45,ellipse(293,144,30,25)))
nose=1-smooth(.8,1.9,ellipse(256,165,20,21))
mouth=1-smooth(.7,1.4,ellipse(255,203,33,19))
skin=face*(1-.89*eyes)*(1-.68*nose)*(1-.96*mouth)
blur=gaussian_filter(src,(7,7,0));micro=src-gaussian_filter(src,(1.6,1.6,0))
# Smooth warm realistic skin, retaining lower-frequency licensed shading.
shade=.035*np.exp(-ellipse(257,112,40,34))+.025*np.exp(-ellipse(216,166,33,26))+.023*np.exp(-ellipse(297,166,33,26))-.027*np.clip(np.abs(x-256)/88,0,1)
base=np.array([.68,.458,.321])[None,None,:]
paint=base*.56+blur*.44+shade[...,None]+micro*.14
out=src*(1-skin[...,None]*.83)+paint*skin[...,None]*.83
# The new wider V opening reveals only a small original forehead strip.
# Extend the same warm licensed skin shading above its former stock-cap edge.
arc=90+29*np.power(np.clip(np.abs(x-256)/91,0,1),1.85)
forehead=(1-smooth(77,90,np.abs(x-256)))*smooth(arc-12,arc-8,y)*(1-smooth(arc+4,arc+11,y))
foreheadShade=np.array([.66,.454,.326])[None,None,:]+(.028*np.exp(-ellipse(255,105,41,31)))[...,None]
out=out*(1-forehead[...,None]*.94)+foreheadShade*forehead[...,None]*.94
# A richer black groom; tone down stock's grey/brown blotches while preserving
# the licensed directional hair pattern underneath the added modelled strands.
beardRange=(1-smooth(.82,1.10,ellipse(255,234,112,73)))*smooth(159,184,y)*(1-smooth(289,311,y))
darkmask=(1-smooth(.225,.42,src.mean(axis=2)))
beard=beardRange*darkmask*(1-.94*mouth)
dark=np.stack([src.mean(axis=2)*.70+.033,src.mean(axis=2)*.67+.029,src.mean(axis=2)*.62+.027],axis=-1)
out=out*(1-beard[...,None]*.73)+dark*beard[...,None]*.73
# Dark brown iris, preserving exact pupil and catchlight geometry of the
# licensed eyeball texture island. Do not touch sclera or lip island.
r=np.sqrt((x-134.2)**2+(y-476.8)**2)
iris=(1-smooth(7.2,10.1,r))*smooth(2.8,4.7,r)
brown=np.stack([.17+src[:,:,0]*.36,.090+src[:,:,1]*.25,.048+src[:,:,2]*.21],axis=-1)
out=out*(1-iris[...,None])+brown*iris[...,None]
out=np.clip(out,0,1)
normal=np.array(image('m112_head_normal').resize((SIZE,SIZE),Image.Resampling.LANCZOS),dtype=float)/255
soft=gaussian_filter(normal,(4,4,0));normal=normal*(1-skin[...,None]*.70)+soft*skin[...,None]*.70
nrm=normal*2-1;nrm/=np.maximum(1e-5,np.linalg.norm(nrm,axis=-1,keepdims=True));normal=nrm*.5+.5
dest=ROOT/'assets/drone/player-wardrobe'
Image.fromarray(np.uint8(out*255)).save(dest/'explorer-face.webp',quality=91,method=6)
Image.fromarray(np.uint8(np.clip(normal*255,0,255))).save(dest/'explorer-face-normal.webp',quality=87,method=6)
