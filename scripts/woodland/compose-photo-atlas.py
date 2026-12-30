from PIL import Image,ImageDraw,ImageEnhance,ImageFilter
import numpy as np, scipy.ndimage as nd, random,math,os
root=os.environ.get('WOODLAND_PHOTO_DIR','woodland-photographs');baked=os.environ.get('WOODLAND_BAKE_DIR','woodland-baked');out=os.environ.get('WOODLAND_ATLAS_OUT','assets/drone/woodland');N=256;PAD=6

def extract(id,key,box):
 rgb=Image.open(f'{root}/{id}-{key}_diff.jpg').convert('RGB');alpha=Image.open(f'{root}/{id}-{key}_alpha.jpg').convert('L');a=np.array(alpha);label,n=nd.label(a>128);x0,y0,x1,y1=box
 labels=label[y0:y1,x0:x1];ids,counts=np.unique(labels[labels>0],return_counts=True);chosen=ids[counts.argmax()];mask=nd.binary_dilation(label==chosen,iterations=2);a=np.where(mask,a,0).astype('uint8');im=rgb.convert('RGBA');im.putalpha(Image.fromarray(a));bbox=im.getchannel('A').getbbox();return im.crop(bbox)

def tonal(im,k=1):
 if k==1:return im.copy()
 rgb=ImageEnhance.Brightness(im.convert('RGB')).enhance(k);rgb.putalpha(im.getchannel('A'));return rgb

def stamp(dst,im,cx,cy,w,h,angle=0,k=1):
 q=tonal(im,k).resize((max(1,int(w)),max(1,int(h))),Image.Resampling.LANCZOS).rotate(angle,resample=Image.Resampling.BICUBIC,expand=True);dst.alpha_composite(q,(int(cx-q.width/2),int(cy-q.height/2)))

def twig_source():
 pine=extract('pine_tree_01','twig',(36,45,225,452)).rotate(-90,expand=True)
 pine2=extract('pine_tree_01','twig',(667,350,958,530));fir=extract('fir_tree_01','twig',(313,410,660,794)).rotate(-90,expand=True)
 fir2=extract('fir_tree_01','twig',(650,463,975,850)).rotate(-90,expand=True)
 return pine,pine2,fir,fir2

def twig_tile():
 a=Image.new('RGBA',(N,N));d=ImageDraw.Draw(a);d.line((9,129,242,124),fill=(91,78,59,255),width=4);r=random.Random(45);sprigs=twig_source()
 # Photo sprigs naturally originate at a narrow woody base and taper. The
 # compound branch preserves little leaf gaps and clean photos at card edges.
 for i in range(7):
  x=17+i*28;length=65+(1-i/7)*69;height=25+(1-i/7)*22
  for side in [-1,1]:
   angle=side*(40-r.random()*15);cx=x+length*.32;cy=128-side*length*.26
   stamp(a,sprigs[(i+(0 if side<0 else 2))%4],cx,cy,length,height,angle,.92+r.random()*.19)
 stamp(a,sprigs[0],192,125,104,47,-2,1.08)
 return a

def leaf_tile():
 a=Image.new('RGBA',(N,N));d=ImageDraw.Draw(a);d.line((9,145,241,103),fill=(106,85,53,255),width=4);r=random.Random(47)
 photos=[extract('tree_small_02','leaves',b) for b in [(0,0,392,306),(0,309,241,575),(53,716,259,874),(240,766,453,894),(0,866,233,1024)]]
 for i in range(7):
  x=22+i*28;y=145-i*5.5
  for side in [-1,1]:
   ang=r.uniform(-28,28);cx=x+18;cy=y+side*(34+r.random()*11);d.line((x,y,cx,cy),fill=(92,91,53,255),width=2);stamp(a,photos[(i+(side>0))%len(photos)],cx,cy,69-2*i,59-2*i,ang,.90+r.random()*.23)
 stamp(a,photos[0],200,106,73,63,-8,1.08)
 return a

def fern_tile():
 src=Image.open(root+'/fern-color.png').convert('RGBA');a=src.getchannel('A');lab,n=nd.label(np.array(a)>115);sl=[]
 for i,v in enumerate(nd.find_objects(lab)):
  if v is None:continue
  h,w=v[0].stop-v[0].start,v[1].stop-v[1].start;area=(lab[v]==i+1).sum();
  if h>180 and h>w*2:sl.append((area,i,v))
 _,i,v=max(sl);mask=nd.binary_dilation(lab==i+1,iterations=2);im=src.copy();im.putalpha(Image.fromarray(np.where(mask,np.array(a),0).astype('uint8')));im=im.crop(im.getchannel('A').getbbox()).rotate(-90,expand=True);dst=Image.new('RGBA',(N,N));stamp(dst,im,128,128,242,124,0,1.07);return dst

def sprite(path,k=1):
 im=Image.open(path).convert('RGBA');a=np.array(im.getchannel('A'));mask=a>5;yy,xx=np.where(mask);box=(max(0,xx.min()-1),max(0,yy.min()-1),min(im.width,xx.max()+2),min(im.height,yy.max()+2));im=tonal(im.crop(box),k).resize((N-2*PAD,N-2*PAD),Image.Resampling.LANCZOS);dst=Image.new('RGBA',(N,N));dst.alpha_composite(im,(PAD,PAD));return dst

def color_grade(im,index):
 arr=np.array(im).astype(np.float32)
 gamma,channels=(.78,(.88,1.10,.87)) if index==0 else (.82,(.97,1.06,.94)) if index in (1,2) else (.58,(.86,1.10,.89)) if index in (3,4,6) else (.68,(.95,1.08,.95))
 arr[:,:,:3]=np.clip((arr[:,:,:3]/255)**gamma*255*np.array(channels),0,255)
 return Image.fromarray(arr.astype(np.uint8),'RGBA')

def fix_edges(im):
 # Transparent RGB dilation prevents dark seams in alpha-tested mip levels.
 arr=np.array(im);valid=arr[:,:,3]>5
 if valid.any():
  distance,idx=nd.distance_transform_edt(~valid,return_indices=True);arr[:,:,:3]=np.where(valid[:,:,None],arr[:,:,:3],arr[idx[0],idx[1],:3])
 # Explicit transparent per-tile border prevents cross-atlas contamination.
 arr[:PAD,:,3]=0;arr[-PAD:,:,3]=0;arr[:,:PAD,3]=0;arr[:,-PAD:,3]=0
 return Image.fromarray(arr,'RGBA')

if __name__=='__main__':
 # Source bakes always retain transparent silhouettes. Mature conifers are
 # original layered tree geometry from licensed photo sapling branches.
 tiles=[twig_tile(),leaf_tile(),fern_tile(),sprite(baked+'/mature-pine-side.png',1.22),sprite(baked+'/mature-fir-side.png',1.24),sprite(baked+'/tree_small_02-side.png',1.28),sprite(baked+'/mature-fir-top.png',1.25),sprite(baked+'/tree_small_02-top.png',1.28)]
 atlas=Image.new('RGBA',(N*4,N*2));
 for i,t in enumerate(tiles):atlas.paste(fix_edges(color_grade(t,i)),(i%4*N,i//4*N))
 atlas.save(out+'/woodland-photo-foliage-high.webp',quality=90,method=4,exact=True);atlas.resize((512,256),Image.Resampling.LANCZOS).save(out+'/woodland-photo-foliage-low.webp',quality=91,method=4,exact=True);atlas.save(os.path.join(baked,'woodland-photo-atlas.png'))
