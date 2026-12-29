"""Original procedural leather / fleece / cargo atlas, painted on the bundled
MIT Rocketbox delivery body UV layout. Input is its bind-pose triangle data
exported by bake-explorer-wardrobe.mjs, not a photo of the portfolio owner."""
import json, struct, pathlib, io
from PIL import Image, ImageFilter
import numpy as np
from scipy.ndimage import distance_transform_edt, gaussian_filter
ROOT=pathlib.Path(__file__).resolve().parent.parent
SIZE=768
model=ROOT/'assets/drone/humans/Delivery_Male_01.glb'
raw=model.read_bytes(); n,_=struct.unpack_from('<II',raw,12); gltf=json.loads(raw[20:20+n]);binary=raw[28+n:]
def img(name):
 i=next(i for i in gltf['images'] if i['name']==name);v=gltf['bufferViews'][i['bufferView']];off=v.get('byteOffset',0);return Image.open(io.BytesIO(binary[off:off+v['byteLength']])).convert('RGB')
import sys
body=json.loads(pathlib.Path(sys.argv[1]).read_text())
p=np.array(body['positions']).reshape(-1,3); uv=np.array(body['uv']).reshape(-1,2)*SIZE-.5;ix=np.array(body['index']).reshape(-1,3)
pos=np.zeros((SIZE,SIZE,3));filled=np.zeros((SIZE,SIZE),bool)
for tr in ix:
 a,b,c=uv[tr]; mn=np.maximum(0,np.floor(np.min([a,b,c],axis=0)).astype(int)); mx=np.minimum(SIZE-1,np.ceil(np.max([a,b,c],axis=0)).astype(int))
 xx,yy=np.meshgrid(np.arange(mn[0],mx[0]+1),np.arange(mn[1],mx[1]+1)); d=b-a;e=c-a;den=d[0]*e[1]-d[1]*e[0]
 if abs(den)<1e-8:continue
 l=((xx-a[0])*e[1]-(yy-a[1])*e[0])/den;m=(d[0]*(yy-a[1])-d[1]*(xx-a[0]))/den;mask=(l>=-.002)&(m>=-.002)&(l+m<=1.002)
 patch=(1-l-m)[...,None]*p[tr[0]]+l[...,None]*p[tr[1]]+m[...,None]*p[tr[2]];pos[yy[mask],xx[mask]]=patch[mask];filled[yy[mask],xx[mask]]=True
# 5px gutter padding prevents bright UV seam bleed in mipmaps.
dist,near=distance_transform_edt(~filled,return_indices=True);pos=pos[near[0],near[1]]
x,y,z=pos.transpose(2,0,1);ax=np.abs(x);rng=np.random.default_rng(56251)
src=np.array(img('m112_body_color').resize((SIZE,SIZE),Image.Resampling.LANCZOS),dtype=float)/255
gray=np.dot(src,[.2126,.7152,.0722]);broad=gaussian_filter(gray,9);wide=gaussian_filter(gray,32);shape=np.clip((broad-wide)*.52,-.08,.08)
# Cloth-specific folds follow the original real human geometry, not image blocks.
wrinkle=np.sin((y+.030*np.sin(ax*22)+.018*np.cos(z*20))*102)*.017
crease=np.sin((ax+.018*np.sin(y*31))*150)*.005
grain=gaussian_filter(rng.normal(0,1,(SIZE,SIZE)),.66)*.029
large=gaussian_filter(rng.normal(0,1,(SIZE,SIZE)),6)*.20
sleeve=(ax>.23)&(y>.92)
armT=((ax-.416)*.172+(y-1.230)*(-.184)+(z+.019)*.100)/(.172**2+.184**2+.100**2)
hands=(ax>.577)&(armT>1.16)
bare=(ax>.31)&(y>.91)&(y<1.235)&(armT>.535)&~hands
skin=hands|bare
collar=(y>1.485)&(ax<.105)
boots=(y<.128)&~skin
pants=(y<.984)&~sleeve&~skin&~boots
opening=.071+.023*np.sin(np.clip((y-1.03)/.45,0,1)*np.pi*.8)
hoodie=(z>.055)&(ax<opening)&(y>=.983)&~sleeve
hoodie|=collar
leather=~(skin|boots|pants|hoodie)
out=np.zeros_like(src);height=np.zeros((SIZE,SIZE));rough=np.ones((SIZE,SIZE))
def paint(mask,c,h,rr):
 shade=shape+grain+large+wrinkle+crease
 out[mask]=np.clip(np.array(c)[None,:]+shade[mask,None],0,1)
 height[mask]=h[mask];rough[mask]=rr
# Grain, folds, a lightly worn high-quality tan jacket; fleece center in dark graphite.
leatherHeight=.45+wrinkle*2+crease+grain*1.0+large*.1
paint(leather,[.49,.332,.224],leatherHeight,.57)
edge=np.exp(-((ax-opening-.007)/.009)**2)*(z>.055)*(~sleeve)*(y>1.01)
out[leather]-=.055*edge[leather,None]
stitch=np.exp(-((ax-opening-.015)/.0028)**2)*(z>.055)*(~sleeve)*(y>1.01)*(np.sin(y*2050)>.10)
out[leather]+=stitch[leather,None]*np.array([.17,.125,.085]);height[leather]+=stitch[leather]*.016
# subtle shoulder / elbow abrasions, independent of geometry detailing
wear=np.exp(-((y-1.395)/.075)**2)*(ax>.10)*(ax<.39)+np.exp(-((ax-.405)/.051)**2)*(sleeve)
out[leather]+=wear[leather,None]*np.array([.075,.05,.029])
fleece=.52+np.sin((x*1080+y*380))*.004+grain*.35+wrinkle*2
paint(hoodie,[.133,.137,.143],fleece,.94)
height[hoodie]+=np.sin(x[hoodie]*580)*.004
# Warm graphite cargo, distinct twill, folded knees and cuffs.
cargo=.48+wrinkle*1.65+crease*.65+grain*.38+np.sin((x+y)*800)*.003
paint(pants,[.20,.184,.164],cargo,.84)
outer=np.exp(-((ax-.162)/.011)**2)
out[pants]-=.036*outer[pants,None];height[pants]+=outer[pants]*.016
cuff=(pants)&(y<.235);out[cuff]*=.79;height[cuff]+=.014*np.sin(y[cuff]*380)
# Dark hiker leather, retains embedded silhouette; custom laces are geometry.
paint(boots,[.215,.169,.131],.43+grain+wrinkle*.75,.56)
toeWear=np.exp(-((z-.143)/.045)**2)*boots
out[boots]+=toeWear[boots,None]*np.array([.035,.026,.018])
sole=boots&(y<.025);out[sole]=[.085,.079,.073];rough[sole]=.91
handColor=np.median(src[hands & (src[:,:,0]>.35)],axis=0)
out[bare]=np.clip(handColor[None,:]+(shape[bare]+.4*grain[bare])[:,None],0,1);out[hands]=np.clip(src[hands]*[1.02,.99,.96],0,1);height[skin]=.5;rough[skin]=.80
out=np.clip(out,0,1)
# Smooth one-step change across original UV boundaries then tangent-space normals.
dhx=np.gradient(height,axis=1);dhy=np.gradient(height,axis=0);nm=np.stack([-dhx*3.7,dhy*3.7,np.ones_like(dhx)],axis=-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True);nm=nm*.5+.5
# Keep original hand normal map for skin zones.
orig=np.array(img('m112_body_normal').resize((SIZE,SIZE),Image.Resampling.LANCZOS),dtype=float)/255
nm[hands]=orig[hands]
# Retain actual broad folds from the licensed sleeve normals while the new
# original grain/stitched leather remains distinct.
nm[leather]=nm[leather]*.48+orig[leather]*.52
# Paint even the padded UV gutters with nearby colors; distant unused atlas is dark.
out[dist>6]=.10;nm[dist>6]=[.5,.5,1];rough[dist>6]=.85
dest=ROOT/'assets/drone/player-wardrobe'
Image.fromarray(np.uint8(np.clip(out*255,0,255))).save(dest/'explorer-leather.webp',quality=88,method=6)
Image.fromarray(np.uint8(np.clip(nm*255,0,255))).save(dest/'explorer-normal.webp',quality=78,method=6)
rr=np.stack([rough,rough,np.zeros_like(rough)],axis=-1)
Image.fromarray(np.uint8(rr*255)).resize((256,256),Image.Resampling.LANCZOS).save(dest/'explorer-roughness.webp',quality=86,method=6)
