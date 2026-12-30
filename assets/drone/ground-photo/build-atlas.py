"""Reproducible CC0 photo atlas. Supply directory with checksum-verified 1K JPGs."""
import pathlib,sys,json,hashlib
import numpy as np
from PIL import Image
src=pathlib.Path(sys.argv[1]); dst=pathlib.Path(__file__).parent
ids=['grass_path_3','rocks_ground_02','gravel_ground_01','gravel_ground_01']
rows=json.loads((dst/'source-checksums.json').read_text())
for row in rows:
    p=src/(row['asset']+'_'+row['kind']+'.jpg')
    assert hashlib.md5(p.read_bytes()).hexdigest()==row['md5']
for kind,name in [('Diffuse','albedo'),('nor_gl','normal'),('arm','arm')]:
    atlas=np.zeros((1024,1024,3),np.uint8)
    for n,id in enumerate(ids):
        im=Image.open(src/(id+'_'+kind+'.jpg')).convert('RGB').resize((384,384),Image.Resampling.LANCZOS)
        a=np.asarray(im).astype(np.float32)
        if kind=='Diffuse':
            # Luminance detail is retained and centred at the old procedural
            # terrain albedo; authoritative biome vertex colour supplies hue.
            l=a@np.array([.2126,.7152,.0722]); l=np.clip(183+(l-np.median(l))*.92,85,250)
            a=l[...,None]+.10*(a-(a@np.array([.2126,.7152,.0722]))[...,None])
        elif kind=='nor_gl':
            normal=a/127.5-1; normal/=np.maximum(.00001,np.linalg.norm(normal,axis=2,keepdims=True));a=(normal+1)*127.5
        else:a[:,:,2]=0
        a=np.clip(a,0,255).astype(np.uint8); a=np.pad(a,((64,64),(64,64),(0,0)),mode='wrap')
        # WebGL UV y=0 is image bottom; TextureLoader flips image.
        x=n%2*512; y=(1-n//2)*512;atlas[y:y+512,x:x+512]=a
    Image.fromarray(atlas).save(dst/(name+'.webp'),format='WEBP',quality=88 if kind=='Diffuse' else 94,method=6)
