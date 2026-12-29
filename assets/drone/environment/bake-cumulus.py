"""Original AIR cumulus panorama: offline volume-integration, not a photo.
Fixed procedural shapes/seeds; ray marcher only runs at authoring time.
Generated asset alpha is optical opacity; RGB is linear illumination.
"""
from pathlib import Path
import numpy as np
from scipy.ndimage import map_coordinates
from PIL import Image
rng=np.random.default_rng(32911)
W,H=1024,512
u=(np.arange(W)+.5)/W;v=(np.arange(H)+.5)/H
# Texture image top row is upper hemisphere (+Y); Three flips this at upload.
phi=(u-.5)*2*np.pi;theta=(.5-v)*np.pi
p,t=np.meshgrid(phi,theta)
dirs=np.stack([np.cos(t)*np.cos(p),np.sin(t),np.cos(t)*np.sin(p)],axis=-1).reshape(-1,3).astype(np.float32)
alpha=np.zeros(H*W,np.float32);light=np.zeros_like(alpha)
sun=np.array([-.46,.82,-.33]);sun/=np.linalg.norm(sun)
grid=rng.random((64,64,64)).astype(np.float32)
def noise(v,scale):
 return map_coordinates(grid,(v*scale+18).T,order=1,mode='grid-wrap',prefilter=False)
def den(points,lobes,detail=True):
 # A softly turbulent cloud density domain: union of ellipsoidal vapor lobes,
 # thresholded by tileable turbulent noise rather than visible sphere boundaries.
 d=np.full(len(points),-2,np.float32)
 for c,s in lobes:
  q=(points-c)/s
  d=np.maximum(d,1-np.sqrt(np.sum(q*q,axis=-1)))
 n=.58*noise(points,1.8)+.28*noise(points,4.1)+.14*noise(points,9.2) if detail else noise(points,1.8)
 return np.clip((d+(n-.5)*.40)*2.65,0,1).astype(np.float32)
# Distributed towers, each with a broad condensation base and progressively
# lofted billowing shapes. Long clear gaps deliberately preserve blue sky.
clusters=[(-2.94,28,9.4,.38,.55,1.48),(-2.10,35,6.1,.68,.34,1.35),
 (-1.46,19,9.7,.38,1.18,1.00),(-.42,36,10,.47,.46,1.35),
 (.32,23,10.8,.44,.92,1.42),(1.38,35,6.2,.83,.65,1.3),
 (2.20,19.7,10.3,.40,1.03,1.05),(2.91,41,8,.31,.42,1.30)]
for az,distance,scale,base,towerFactor,widthFactor in sorted(clusters,key=lambda a:-a[1]):
 f=np.array([np.cos(az),0,np.sin(az)],np.float32);right=np.array([-np.sin(az),0,np.cos(az)],np.float32)
 origin=f*distance+np.array([0,scale*base,0]);lobes=[]
 def l(x,y,z,sx,sy,sz):
  # axis-aligned ellipsoid in world space; orientation randomized by formation positions.
  lobes.append((origin+right*x*widthFactor+np.array([0,y,0])+f*z,np.array([sx,sy,sz],np.float32)))
 # Wide foundation, branching side domes, large central ascent.
 l(0,0,0,scale*.62*widthFactor,scale*.24,scale*.55)
 for k in range(14):
  x=rng.uniform(-.70,.70)*scale;y=rng.uniform(-.10,.26)*scale;z=rng.uniform(-.25,.25)*scale
  s=rng.uniform(.22,.39)*scale;l(x,y,z,s,s*rng.uniform(.67,1.05),s*.85)
 # Tower height differs per cloud bank and rolls to multiple rounded crowns.
 tower=towerFactor*scale
 for k in range(13):
  y=rng.uniform(.10,.92)*tower;x=rng.normal(0,.23)*scale;z=rng.normal(0,.12)*scale
  s=rng.uniform(.19,.34)*scale;l(x,y,z,s,s*rng.uniform(.8,1.18),s*.87)
 for k in range(4):
  y=tower*rng.uniform(.80,1.12);x=rng.normal(0,.13)*scale;z=rng.normal(0,.09)*scale
  s=rng.uniform(.19,.28)*scale;l(x,y,z,s,s*.93,s*.84)
 center=origin+np.array([0,tower*.40,0]);radius=max(np.linalg.norm(c-center)+max(s)*1.3 for c,s in lobes)
 dots=dirs@center;disc=radius**2-np.dot(center,center)+dots*dots
 idx=np.flatnonzero((disc>0)&(dots>0)&(dirs[:,1]>.025))
 ray=dirs[idx];root=np.sqrt(disc[idx]);near=np.maximum(0,dots[idx]-root);far=dots[idx]+root
 trans=np.ones(len(idx),np.float32);illum=np.zeros(len(idx),np.float32)
 nsteps=42;ds=(far-near)/nsteps
 for k in range(nsteps):
  distance=near+(k+.50)*ds
  points=ray*distance[:,None]
  # Skip empty/opaque rays early; all exterior pixels remain transparent.
  active=(trans>.007)
  if not active.any():break
  ai=np.flatnonzero(active);pts=points[ai];density=den(pts,lobes)
  hot=density>.006
  if not hot.any():continue
  ai=ai[hot];pts=pts[hot];density=density[hot]
  # Two light-space optical depth taps, plus altitude fill. This offline
  # approximation gives the bright silver lobes and denser shadow underside.
  toward=den(pts+sun*.55,lobes,False)*.55+den(pts+sun*1.45,lobes,False)*1.1+den(pts+sun*2.9,lobes,False)*1.45
  lit=np.exp(-toward*2.0)
  height=np.clip((pts[:,1]-origin[1]+scale*.25)/(tower+scale*.6),0,1)
  brightness=np.clip(.12+.70*lit+.14*height,0,1)
  absorp=1-np.exp(-density*ds[ai]*2.1);contribution=trans[ai]*absorp
  illum[ai]+=contribution*brightness;trans[ai]*=(1-absorp)
 a=1-trans
 # Far-to-near clusters compose premultiplied cloud coverage.
 light[idx]=illum+light[idx]*(1-a);alpha[idx]=a+alpha[idx]*(1-a)
 print('cloud',az,len(idx),round(float(a.max()),2),flush=True)
brightness=np.divide(light,alpha,out=np.ones_like(alpha),where=alpha>.0001)
rgb=np.clip(np.round(brightness*255),0,255).astype(np.uint8)
data=np.stack((rgb,rgb,rgb,np.round(alpha*255).clip(0,255).astype(np.uint8)),axis=-1).reshape(H,W,4)
Image.fromarray(data,'RGBA').save(Path(__file__).with_name('cumulus.webp'),lossless=True,method=6)
