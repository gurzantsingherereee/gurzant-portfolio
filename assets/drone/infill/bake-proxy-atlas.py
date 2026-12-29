"""Reproducible original AIR far-building atlas from the two existing GLBs.
No downloads; ortho z-buffer bake of model materials and source artwork/signs.
Run Python 3 + numpy, Pillow, scipy. Output a shared WebP and manifest."""
from pathlib import Path
import gzip, json, struct, hashlib, base64
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
from io import BytesIO

HERE=Path(__file__).parent
TILE,PAD,ROWS,COLS=120,6,7,10
SIDE=(TILE-2*PAD)*2
NAMES=['InfillDecoCafe','InfillHeritage','InfillStudio','InfillOffice','InfillBalcony','InfillTownhouse','InfillHaveli','InfillGallery','InfillScreenOffice','InfillTerrace','EastBankResidential','EastBankOffice','EastBankTerraced','EastBankCrown']
# Projection u, v, depth; the texture stores bottom-origin v with top-origin file rows.
FACES=[(2,-1,1,1,0,1),(2,1,1,1,0,-1),(0,1,1,1,2,1),(0,-1,1,1,2,-1),(0,1,2,-1,1,1)]
def glb(path):
    b=path.read_bytes()
    if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
    n=struct.unpack_from('<I',b,12)[0]
    return json.loads(b[20:20+n]),b[28+n:]
def srgb(c):
    return np.where(c<=.0031308,c*12.92,1.055*np.maximum(0,c)**(1/2.4)-.055)
def array(doc,buf,i):
    a=doc['accessors'][i];v=doc['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    dt=np.dtype({5126:'<f4',5125:'<u4',5123:'<u2',5122:'<i2',5121:'u1',5120:'i1'}[a['componentType']])
    data=np.ndarray((a['count'],c),dtype=dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',c*dt.itemsize),dt.itemsize)).copy()
    if a.get('normalized'):return np.maximum(-1,data.astype(np.float32)/np.iinfo(dt).max)
    return data
def material(doc,buf,index,cache):
    if index in cache:return cache[index]
    m=doc['materials'][index];p=m.get('pbrMetallicRoughness',{});rgb=srgb(np.array(p.get('baseColorFactor',[1,1,1,1])[:3]))
    tex=None
    # Reuse the actual base-colour maps for every authored material, not
    # only the signs. Respect each original GLTF sampler wrap mode.
    if 'baseColorTexture' in p:
        source=doc['textures'][p['baseColorTexture']['index']];im=doc['images'][source['source']];bv=doc['bufferViews'][im['bufferView']]
        pixels=np.array(Image.open(BytesIO(buf[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']])).convert('RGB'))/255
        sampler=doc['samplers'][source.get('sampler',0)] if doc.get('samplers') else {}
        tex=(pixels,sampler.get('wrapS',10497),sampler.get('wrapT',10497))
    cache[index]=(rgb,tex)
    return cache[index]
def model(doc,buf,node,cache):
    assert not node.get('rotation') and not node.get('matrix') and not node.get('children'), node
    allparts=[]
    for p in doc['meshes'][node['mesh']]['primitives']:
        verts=array(doc,buf,p['attributes']['POSITION'])*np.array(node.get('scale',[1,1,1]))+np.array(node.get('translation',[0,0,0]))
        ix=array(doc,buf,p['indices']).reshape(-1,3)
        rgb,tex=material(doc,buf,p['material'],cache)
        uv=array(doc,buf,p['attributes']['TEXCOORD_0']) if tex is not None and 'TEXCOORD_0' in p['attributes'] else None
        allparts.append((verts,ix,rgb,tex,uv))
    lo=np.min([v.min(axis=0) for v,*_ in allparts],axis=0);hi=np.max([v.max(axis=0) for v,*_ in allparts],axis=0)
    return allparts,lo,hi
def bake_face(parts,lo,hi,face):
    ux,us,vy,vs,depth,ds=face
    zbuf=np.full((SIDE,SIDE),-np.inf,np.float32);pix=np.zeros((SIDE,SIDE,3),np.float32)
    for verts,ix,rgb,tex,uv in parts:
        proj=np.empty_like(verts); uu=(verts[:,ux]-lo[ux])/(hi[ux]-lo[ux]);vv=(verts[:,vy]-lo[vy])/(hi[vy]-lo[vy])
        proj[:,0]=(uu if us>0 else 1-uu)*SIDE
        proj[:,1]=(1-vv if vs>0 else vv)*SIDE
        proj[:,2]=verts[:,depth]*ds
        triangles=proj[ix];a=triangles[:,0];b=triangles[:,1];c=triangles[:,2]
        den=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1])
        valid=np.flatnonzero(np.abs(den)>.015)
        for k in valid:
            pp=triangles[k];x0=max(0,int(np.floor(pp[:,0].min())));x1=min(SIDE,int(np.ceil(pp[:,0].max())));y0=max(0,int(np.floor(pp[:,1].min())));y1=min(SIDE,int(np.ceil(pp[:,1].max())))
            if x0>=x1 or y0>=y1:continue
            yy,xx=np.ogrid[y0:y1,x0:x1];xx=xx+.5;yy=yy+.5
            u=((pp[1,1]-pp[2,1])*(xx-pp[2,0])+(pp[2,0]-pp[1,0])*(yy-pp[2,1]))/den[k]
            v=((pp[2,1]-pp[0,1])*(xx-pp[2,0])+(pp[0,0]-pp[2,0])*(yy-pp[2,1]))/den[k]
            w=1-u-v;zz=u*pp[0,2]+v*pp[1,2]+w*pp[2,2]
            region=zbuf[y0:y1,x0:x1];mask=(u>=-.00001)&(v>=-.00001)&(w>=-.00001)&(zz>region)
            if not mask.any():continue
            # Small normal-dependent fill captures recesses without double-baking sunlight.
            orig=verts[ix[k]];normal=np.cross(orig[1]-orig[0],orig[2]-orig[0]);nl=np.linalg.norm(normal)
            shade=.83+.17*(abs(normal[depth])/nl if nl>1e-9 else 1)
            color=rgb*shade
            if tex is not None and uv is not None:
                t=uv[ix[k]];pixels,wrap_s,wrap_t=tex
                tu=u*t[0,0]+v*t[1,0]+w*t[2,0];tv=u*t[0,1]+v*t[1,1]+w*t[2,1]
                def wrap(q,mode):
                    if mode==10497:return q%1
                    if mode==33648:return 1-np.abs((q%2)-1)
                    return np.clip(q,0,1)
                tx=np.clip(np.floor(wrap(tu,wrap_s)*pixels.shape[1]).astype(int),0,pixels.shape[1]-1)
                ty=np.clip(np.floor(wrap(tv,wrap_t)*pixels.shape[0]).astype(int),0,pixels.shape[0]-1)
                col=pixels[ty,tx]*color
                pix[y0:y1,x0:x1][mask]=col[mask]
            else:pix[y0:y1,x0:x1][mask]=color
            region[mask]=zz[mask]
    mask=np.isfinite(zbuf);coverage=float(mask.mean());assert coverage>.35
    # Depth-aware darkening of shadowed joins and balcony recesses, not a light pass.
    ao=np.zeros_like(zbuf)
    for dz,dx in [(0,2),(2,0),(0,-2),(-2,0),(0,5),(5,0),(0,-5),(-5,0)]:
        other=np.roll(zbuf,(dz,dx),axis=(0,1))
        ok=mask&np.isfinite(other)
        delta=np.zeros_like(zbuf);delta[ok]=np.maximum(0,other[ok]-zbuf[ok]-.035)
        ao+=np.clip(delta*1.25,0,1)
    pix*=1-.19*np.minimum(1,ao[...,None]/2.6)
    # Extend real surface edge pixels into approximate shell's tiny recesses.
    # Tile padding duplicates its own border and prevents mip bleed.
    nearest=distance_transform_edt(~mask,return_distances=False,return_indices=True)
    pix=pix[nearest[0],nearest[1]]
    image=Image.fromarray(np.clip(np.round(pix*255),0,255).astype('uint8'),'RGB').resize((SIDE//2,SIDE//2),Image.Resampling.LANCZOS)
    return Image.fromarray(np.pad(np.asarray(image),((PAD,PAD),(PAD,PAD),(0,0)),mode='edge')),coverage
atlas=Image.new('RGB',(TILE*COLS,TILE*ROWS),'#aea79a')
found={}
for file in ['infill.glb','east-bank-towers.glb.bin']:
    doc,buf=glb(HERE/file);cache={}
    for node in doc['nodes']:
        name=node.get('name')
        if name not in NAMES:continue
        i=NAMES.index(name);parts,lo,hi=model(doc,buf,node,cache);covers=[]
        for j,face in enumerate(FACES):
            slot=i*5+j;x=(slot%COLS)*TILE;y=(slot//COLS)*TILE
            image,cov=bake_face(parts,lo,hi,face);atlas.paste(image,(x,y));covers.append(round(cov,3))
        found[name]=covers
        print(name,covers,flush=True)
assert len(found)==len(NAMES)
atlas.save(HERE/'proxy-atlas.webp','WEBP',quality=88,method=6)
(HERE/'proxy-atlas.json').write_text(json.dumps({'models':NAMES,'tile':TILE,'pad':PAD,'columns':COLS,'rows':ROWS,'surfaceCoverage':found},indent=2)+'\n')
print('atlas',atlas.size,(HERE/'proxy-atlas.webp').stat().st_size)

# Same tiny embedded fallback is regenerated from the exact updated image.
# Lock tile edges, 20px per face, <=96 colours and no extra runtime request.
decoded=Image.open(HERE/'proxy-atlas.webp').convert('RGB')
fallback=Image.new('RGB',(20*COLS,20*ROWS))
for j in range(ROWS):
    for i in range(COLS):
        fallback.paste(decoded.crop((i*TILE,j*TILE,(i+1)*TILE,(j+1)*TILE)).resize((20,20),Image.Resampling.LANCZOS),(i*20,j*20))
pal=fallback.quantize(colors=96,method=Image.Quantize.MEDIANCUT,dither=Image.Dither.NONE)
meta={'sourceSha256':hashlib.sha256((HERE/'proxy-atlas.webp').read_bytes()).hexdigest(),'sourceDimensions':list(decoded.size),'width':fallback.width,'height':fallback.height,'tile':20,'palette':base64.b64encode(bytes(pal.getpalette()[:288])).decode(),'indices':base64.b64encode(pal.tobytes()).decode()}
(HERE/'proxy-atlas-fallback.json').write_text(json.dumps(meta,separators=(',',':'))+'\n')
