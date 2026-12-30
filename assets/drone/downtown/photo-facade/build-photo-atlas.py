"""Rebuild the 3 runtime architectural atlas images from checked-in CC0 derivatives.
Requires Node/Three dependencies, Pillow and numpy. Run from repository root.
No source network access needed. Source JPEG provenance is in PROVENANCE.md.
"""
import subprocess,tempfile
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parent
with tempfile.TemporaryDirectory() as temp:
    source="""import {generateBoulevardAtlas} from './assets/drone/downtown-boulevard.js';import{writeFileSync}from'node:fs';const a=generateBoulevardAtlas();for(const k of ['color','normal','packed'])writeFileSync(process.argv[1]+'/'+k+'.rgba',a[k]);"""
    subprocess.run(['node','--input-type=module','-e',source,temp],check=True)
    W,H,T,G=1024,512,128,8
    read=lambda name:np.fromfile(Path(temp)/(name+'.rgba'),np.uint8).reshape(H,W,4).copy()
    base,pack,norm=map(read,['color','packed','normal'])
photos={k:[np.asarray(Image.open(root/(k+'-'+name+'.webp')).convert('RGB'),dtype=np.float32) for name in ['albedo','arm','normal']] for k in ['stone','brick']}
for j in range(4):
    for i in range(8):
        row,col=slice(j*T,(j+1)*T),slice(i*T,(i+1)*T)
        a,p,n=base[row,col,:3],pack[row,col,:3],norm[row,col,:3]
        yy,xx=np.mgrid[0:T,0:T];u=np.clip((xx-G)/(T-2*G-1),0,1);v=np.clip((yy-G)/(T-2*G-1),0,1)
        edge=[.18,.052,.18,.12][j];lintel=.07 if i>=5 else [.13,.095,.15,.11][j]
        solid=((u<edge-.018)|(u>1-edge+.018)|(v<lintel-.02)|(v>1-lintel+.02)) & (p[:,:,1]>150)
        typ='brick' if j==2 else 'stone';color,arm,normal=photos[typ]
        px=((u*.76+i*.13)*511).astype(int)%512;py=((v*1.07+j*.13)*511).astype(int)%512
        c,q,nn=color[py,px],arm[py,px],normal[py,px]
        a[solid]=np.clip(c[solid]*.83+a[solid]*.17 if typ=='brick' else a[solid]*c[solid]/217,0,255).astype(np.uint8)
        p[solid,:2]=np.clip(p[solid,:2]*.42+q[solid,:2]*.58,0,255).astype(np.uint8)
        n[solid]=np.clip(n[solid]*.63+nn[solid]*.37,0,255).astype(np.uint8)
        glass=(u>edge+.026)&(u<1-edge-.026)&(v>lintel+.023)&(v<1-lintel-.023)&(p[:,:,1]<135)
        p[glass,1]=np.clip(p[glass,1]*.72,48,115).astype(np.uint8)
for name,a in [('albedo',base),('arm',pack),('normal',norm)]:
    f=root/('boulevard-'+name+'.webp');Image.fromarray(a).convert('RGB').save(f,quality=94 if name!='normal' else 92,method=6);print(f,f.stat().st_size)
