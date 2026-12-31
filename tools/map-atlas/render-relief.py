"""Build a lightweight original satellite-style terrain layer from live geography.
No downloaded satellite tiles, invented topography or extra physical world detail.
Colour grain and fields are cartographic shading, not new world assets.
"""
import sys,numpy as np
from PIL import Image,ImageFilter
from scipy.ndimage import gaussian_filter
regional="--regional" in sys.argv
W,H=(1024,768) if regional else (1024,1054)
a=np.fromfile(sys.argv[1],dtype=np.float32).reshape(H,W,4)
elev,dist,bio,level=a.transpose(2,0,1);bio=np.clip(bio.astype(int),0,9)
rng=np.random.default_rng(45301)
def noise(w,h):
 return np.asarray(Image.fromarray(np.uint8(rng.random((h,w))*255)).resize((W,H),Image.Resampling.BICUBIC),np.float32)/255-.5
def blurred(x,r):
 return np.asarray(Image.fromarray(np.uint8(np.clip(x,0,255))).filter(ImageFilter.GaussianBlur(r)),np.float32)
# Palette in the same authored biome order. Dark organic vegetation, straw fields,
# gray-green rocky ranges, amber desert; "urban" planned catchments are only tint.
palette=np.array([[19,47,64],[43,100,122],[46,98,117],[161,148,110],[108,115,101],[179,153,100],[45,73,48],[128,137,80],[130,124,110],[81,111,70]],np.float32)
land=palette[bio]
# Preserve source biome boundaries while removing the pixelated square look.
land=np.stack([gaussian_filter(land[:,:,c],7.0) for c in range(3)],axis=2)
# Actual elevation drives hillshade. Exaggerate vertical scale only for
# cartographic readability; no height is changed and no fake mountain footprint.
height=gaussian_filter(elev,1.7)
gy,gx=np.gradient(height)
# NW illumination. Elevation relief and actual slopes make valleys/ridges legible.
slope=.011*(2656.25/234.375 if regional else 1)
nx,ny=-gx*slope,-gy*slope
norm=np.sqrt(nx*nx+ny*ny+1)
dot=(nx*(-.55)+ny*(-.55)+.63)/norm
shade=np.clip((dot-.63)*.50+.99,.70,1.22)
n1=noise(92,52);n2=noise(280,158);n3=noise(600,338)
# Subtle grain, finest forest canopy flecks, patterned agricultural parcels.
y,x=np.indices((H,W));cellx=(x+(y//29)*5)//8;celly=(y+(x//43)*3)//9
fields=((cellx.astype(np.int64)*73856093 ^ celly.astype(np.int64)*19349663) & 1023)/1023-.5
grain=(n1*.19+n2*.07+n3*.035)
forest=bio==6;farm=bio==7;mountain=bio==4
grain+=forest*(n3*.11+n2*.07)+farm*(fields*.13+n2*.035)
# Patchy rocky lighting above the actual authored heights, not imaginary snowy peaks.
elevLift=np.clip((elev-160)/700,0,1)
land+=gaussian_filter(mountain.astype(float),6)[:,:,None]*elevLift[:,:,None]*np.array([29,26,19])
land*=((shade+grain)[:,:,None])
# Physical signed distance creates coastal shallows, leaving all geometry intact.
water=bio<3
near=np.exp(-np.maximum(0,-dist)/13000)
ocean=np.array([19,47,64],float)+near[:,:,None]*np.array([8,24,25])+(n1*.5+n2*.15)[:,:,None]*np.array([6,9,12])
fresh=np.array([42,100,117])+n2[:,:,None]*np.array([4,8,9])
land=np.where(water[:,:,None],np.where((bio==0)[:,:,None],ocean,fresh),land)
out=np.uint8(np.clip(land,0,255));im=Image.fromarray(out,'RGB')
if regional:
 feather=np.clip(np.minimum.reduce([x,y,W-1-x,H-1-y])/55,0,1);alpha=np.uint8(feather*255);im.putalpha(Image.fromarray(alpha))
im.save(sys.argv[2],format='WEBP',quality=90,method=6)
print(sys.argv[2],W,H)
