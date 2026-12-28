"""Original procedural Old Bazaar modular GLB. Run Python 3; no external model assets."""
from pathlib import Path
from collections import defaultdict
from math import sin, cos, pi, sqrt
import struct, json, random, io
from PIL import Image,ImageDraw
from array import array
R=random.Random(621)
ROOT=Path(__file__).parent
materials=[]; mats={}
def color(h):
 h=h.strip('#'); rgb=[int(h[i:i+2],16)/255 for i in (0,2,4)]
 return [v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in rgb]
def M(name,h,rough=.8,metal=0,emit=None):
 d={"name":name,"pbrMetallicRoughness":{"baseColorFactor":color(h)+[1],"metallicFactor":metal,"roughnessFactor":rough}}
 if emit:d['emissiveFactor']=color(emit)
 mats[name]=len(materials);materials.append(d);return name
class Model:
 def __init__(self,name):self.name=name;self.parts=defaultdict(lambda:[[],[],[],{}])
 def tri(self,mat,a,b,c):
  a,b,c=tuple(a),tuple(b),tuple(c);u=[b[i]-a[i] for i in range(3)];v=[c[i]-a[i] for i in range(3)]
  n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  l=sqrt(sum(x*x for x in n))
  if l<1e-7:return
  n=tuple(round(x/l,6) for x in n);pos,norm,idx,cache=self.parts[mat]
  for p in (a,b,c):
   p=tuple(round(x,5) for x in p);k=p+n
   if k not in cache:cache[k]=len(pos)//3;pos.extend(p);norm.extend(n)
   idx.append(cache[k])
 def quad(self,mat,a,b,c,d):
  self.tri(mat,a,b,c);self.tri(mat,a,c,d)
 def box(self,mat,x,y,z,w,h,d,rot=0):
  c=cos(rot);s=sin(rot)
  V=[(x+c*a+s*k,y+b,z-s*a+c*k) for a,b,k in [(-w/2,-h/2,-d/2),(w/2,-h/2,-d/2),(w/2,h/2,-d/2),(-w/2,h/2,-d/2),(-w/2,-h/2,d/2),(w/2,-h/2,d/2),(w/2,h/2,d/2),(-w/2,h/2,d/2)]]
  for q in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(3,7,6,2),(0,4,7,3),(1,2,6,5)]:self.quad(mat,*[V[i] for i in q])
 def prism(self,mat,poly,z0,z1):
  # CCW polygon in XY; front is +Z.
  front=[(x,y,z1) for x,y in poly];rear=[(x,y,z0) for x,y in poly]
  for i in range(1,len(poly)-1):self.tri(mat,front[0],front[i],front[i+1]);self.tri(mat,rear[0],rear[i+1],rear[i])
  for i in range(len(poly)):j=(i+1)%len(poly);self.quad(mat,rear[i],rear[j],front[j],front[i])
 def tube(self,mat,a,b,r1,r2=None,n=10):
  if r2 is None:r2=r1
  d=[b[i]-a[i] for i in range(3)];l=sqrt(sum(t*t for t in d))
  if l<1e-5:return
  d=[t/l for t in d];ref=[0,1,0] if abs(d[1])<.8 else [1,0,0]
  u=[d[1]*ref[2]-d[2]*ref[1],d[2]*ref[0]-d[0]*ref[2],d[0]*ref[1]-d[1]*ref[0]]
  ul=sqrt(sum(t*t for t in u));u=[t/ul for t in u]
  v=[d[1]*u[2]-d[2]*u[1],d[2]*u[0]-d[0]*u[2],d[0]*u[1]-d[1]*u[0]]
  def ring(p,r):return [tuple(p[i]+r*(u[i]*cos(k*2*pi/n)+v[i]*sin(k*2*pi/n)) for i in range(3)) for k in range(n)]
  A=ring(a,r1);B=ring(b,r2)
  for i in range(n):
   j=(i+1)%n;self.quad(mat,A[i],A[j],B[j],B[i]);self.tri(mat,a,A[j],A[i]);self.tri(mat,b,B[i],B[j])
 def sphere(self,mat,x,y,z,rx,ry=None,rz=None,n=10,rows=6):
  ry=rx if ry is None else ry;rz=rx if rz is None else rz
  v=[]
  for j in range(rows+1):
   t=pi*j/rows;v.append([(x+rx*sin(t)*cos(2*pi*i/n),y+ry*cos(t),z+rz*sin(t)*sin(2*pi*i/n)) for i in range(n)])
  for j in range(rows):
   for i in range(n):k=(i+1)%n;self.quad(mat,v[j][i],v[j][k],v[j+1][k],v[j+1][i])
 def arch(self,mat,x,y,r,thick,z0,z1,n=10):
  for i in range(n):
   a=pi*i/n;b=pi*(i+1)/n
   poly=[(x+(r-thick)*cos(a),y+(r-thick)*sin(a)),(x+r*cos(a),y+r*sin(a)),(x+r*cos(b),y+r*sin(b)),(x+(r-thick)*cos(b),y+(r-thick)*sin(b))]
   self.prism(mat,poly,z0,z1)
 def slope(self,mat,x0,x1,y0,y1,z0,z1,th=.055):
  a=(x0,y0,z0);b=(x1,y0,z0);c=(x1,y1,z1);d=(x0,y1,z1)
  self.quad(mat,d,c,b,a);a2=(x0,y0-th,z0);b2=(x1,y0-th,z0);c2=(x1,y1-th,z1);d2=(x0,y1-th,z1)
  self.quad(mat,a2,b2,c2,d2);self.quad(mat,a,b,b2,a2);self.quad(mat,d2,c2,c,d);self.quad(mat,a2,d2,d,a);self.quad(mat,b,c,c2,b2)
# Original unbranded traffic models. All geometry is authored here.
for p in [('SedanPaint','647a90',.35,.25),('CompactPaint','c36338',.36,.2),('SUVPaint','576d62',.38,.18),('BusPaint','d7b47b',.44,.15),('roof','e1d7c5',.45,.12),('trim','22272b',.58,.1),('rubber','1e2124',.9,0),('chrome','aeb7bb',.28,.7),('glass','2b444f',.20,.17),('headlamp','e4edeb',.25,.2,'c1d4df'),('tail','ac2226',.33,.05,'71201e'),('plate','e8e2d5',.65,0),('signal','edab42',.38,0,'b47622'),('busstripe','54716e',.43,.1),('seam','293337',.78,0)]: M(*p)
models=[]; roots=[]; node_info=[]
def mesh(name):
 m=Model(name);models.append(m);return m
def section(m,mat,rows):
 # CCW viewed from +Z. Match vertex count across longitudinal sections.
 for a,b in zip(rows,rows[1:]):
  for j in range(len(a)):
   k=(j+1)%len(a);m.quad(mat,a[j],a[k],b[k],b[j])
 for i in range(1,len(rows[0])-1):
  m.tri(mat,rows[0][0],rows[0][i+1],rows[0][i]);m.tri(mat,rows[-1][0],rows[-1][i],rows[-1][i+1])
def car_shell(m,mat,L,W,base,top,wheelZ,r):
 z0,z1=-L/2,L/2; w=W/2
 zs=sorted(set([z0,z0+.12,z0+.42,z1-.42,z1-.12,z1]+[z for p in wheelZ for z in [p-r-.08,p-r,p-r*.7,p,p+r*.7,p+r,p+r+.08]]))
 rows=[]
 for z in zs:
  k=abs(z)/(L/2);wid=w*(.84 if k>.985 else .96 if k>.9 else 1)
  topY=top-(.18 if k>.985 else .07 if k>.90 else 0)
  lower=base
  for wz in wheelZ:
   d=abs(z-wz)
   if d<r+.05:lower=max(lower,r+sqrt(max(0,(r+.05)**2-d*d)))
  rows.append([(-wid*.72,base,z),(wid*.72,base,z),(wid,lower,z),(wid,topY-.10,z),(wid*.87,topY,z),(-wid*.87,topY,z),(-wid,topY-.10,z),(-wid,lower,z)])
 section(m,mat,rows)
def cabin(m,paint,L,W,top,height,kind):
 w=W*.42; z0=(-.45 if kind=='SUV' else -.36)*L; z1=.22*L
 roofRear=(-.42 if kind=='SUV' else -.27)*L; roofFront=.075*L
 y0=top-.025;yr=height-.10
 # side windows/roof, front and rear windscreens
 lower=[(-w,y0,z0),(w,y0,z0),(w,y0,z1),(-w,y0,z1)]
 high=[(-w*.84,yr,roofRear),(w*.84,yr,roofRear),(w*.84,yr,roofFront),(-w*.84,yr,roofFront)]
 for i in range(4):
  j=(i+1)%4;m.quad('glass',lower[i],lower[j],high[j],high[i])
 m.quad(paint,*high);m.box(paint,0,yr+.045,(roofRear+roofFront)/2,w*1.75,.11,roofFront-roofRear)
 for s in [-1,1]:
  x=s*w;hx=s*w*.84
  for z,zr in [(z0,roofRear),((z0+z1)/2,(roofRear+roofFront)/2),(z1,roofFront)]:
   m.tube(paint,(x,y0,z),(hx,yr,zr),.036,.029,5)
  m.tube('chrome',(x,y0,z0),(x,y0,z1),.023,n=5)
  m.box('trim',s*(W*.485),top-.12,(z0+z1)/2,.035,.035,abs(z1-z0)*.87)
  for z in [z0*.7,z1*.45]:
   m.box('chrome',s*(W/2+.006),top-.12,z,.018,.031,.14)
  m.tube('seam',(s*(W/2+.008),top-.03,(z0+z1)/2),(s*(W/2+.008),.43,(z0+z1)/2),.008,n=4)
  m.tube('trim',(s*w,top+.11,z1*.83),(s*(W/2+.105),top+.13,z1*.87),.034,n=6)
  m.sphere(paint,s*(W/2+.12),top+.14,z1*.88,.13,.075,.10,n=8,rows=4)
def details(m,paint,L,W,top,kind):
 z=L/2;w=W/2
 for sign in [-1,1]:
  for x in [-w*.61,w*.61]:
   m.box('headlamp' if sign>0 else 'tail',x,top-.15,sign*(z+.006),w*.55,.10,.024)
   m.box('signal',x*1.01,top-.22,sign*(z+.008),.11,.036,.025)
  m.box('trim',0,.28,sign*(z-.015),W*.88,.16,.12)
  m.box('plate',0,.50,sign*(z+.055),.31,.12,.018)
  if sign>0:
   m.box('trim',0,top-.28,z+.014,W*.40,.14,.032)
   for i in range(4):m.box('chrome',0,top-.32+i*.032,z+.034,W*.37,.009,.016)
 for s in [-1,1]:m.box('trim',s*(w+.012),.42,0,.035,.095,L*.40)
 if kind=='SUV':
  for s in [-1,1]:m.tube('trim',(s*w*.63,1.72,-L*.32),(s*w*.63,1.72,L*.055),.043,n=6)
def wheel(name,r,width):
 m=mesh(name)
 # axle along X; center local 0. Cylindrical tread and sculpted shoulders.
 m.tube('rubber',(-width*.45,0,0),(width*.45,0,0),r*.98,r*.98,16)
 for s in [-1,1]:
  m.tube('rubber',(s*width*.45,0,0),(s*width*.51,0,0),r*.98,r*.83,16)
  m.tube('chrome',(s*width*.51,0,0),(s*width*.52,0,0),r*.62,r*.62,16)
  m.tube('trim',(s*width*.521,0,0),(s*width*.526,0,0),r*.52,r*.52,16)
  for i in range(5):
   a=i*2*pi/5;m.tube('chrome',(s*width*.535,0,0),(s*width*.535,r*.49*cos(a),r*.49*sin(a)),r*.055,n=5)
  m.tube('chrome',(s*width*.526,0,0),(s*width*.55,0,0),r*.16,r*.14,10)
 return m
def vehicle(kind,L,W,H,r,zs,paint):
 m=mesh(kind+'_body');top={'Sedan':.90,'Compact':.88,'SUV':1.15}[kind]
 car_shell(m,paint,L,W,.25,top,zs,r);cabin(m,paint,L,W,top,H,kind);details(m,paint,L,W,top,kind)
 wl=wheel(kind+'_wheel',r,.20 if kind!='SUV' else .25)
 roots.append((kind,m,[(wl,(s*(W/2-.08),r,z),f'{kind}_wheel_{i}_{s}') for i,z in enumerate(zs) for s in [-1,1]]))
vehicle('Compact',3.62,1.65,1.48,.29,[-1.13,1.12],'CompactPaint')
vehicle('Sedan',4.52,1.83,1.44,.32,[-1.45,1.47],'SedanPaint')
vehicle('SUV',4.6,1.94,1.68,.36,[-1.43,1.46],'SUVPaint')
m=mesh('Bus_body');L=9.6;W=2.47;H=3.18;w=W/2;z=L/2;wz=[-2.72,3.0];r=.47
# Long rounded section silhouette; lower panel clears wheel arches.
car_shell(m,'BusPaint',L,W,.48,2.17,wz,r)
m.box('BusPaint',0,2.63,0,W*.99,1.03,L*.985)
m.box('roof',0,3.15,0,W*.94,.14,L*.96)
for s in [-1,1]:
 m.box('busstripe',s*(w+.012),1.21,0,.035,.30,L*.97)
 for i in range(7):
  zz=-3.72+i*1.20
  m.box('trim',s*(w+.012),2.53,zz,.024,.88,1.10)
  m.box('glass',s*(w+.028),2.53,zz,.022,.73,.95)
  m.box('chrome',s*(w+.041),2.19,zz,.013,.025,1.02)
  if i<6:m.box('BusPaint',s*(w+.02),2.52,zz+.57,.04,.91,.06)
 for zz in [-2.72,3.0]:m.box('seam',s*(w+.035),1.0,zz,.025,.11,1.23)
# Bus doors and driver's mirrors.
m.box('trim',w+.02,1.53,3.53,.065,2.06,.77)
for zz in [3.35,3.70]:m.box('glass',w+.058,1.66,zz,.02,1.55,.30)
for sign in [-1,1]:
 m.box('trim',0,2.53,sign*(z+.008),W*.88,.90,.048)
 m.box('glass',0,2.53,sign*(z+.04),W*.80,.76,.026)
 m.box('trim',0,.60,sign*(z+.05),W*.93,.20,.10)
 m.box('plate',0,.82,sign*(z+.055),.38,.14,.025)
 for x in [-w*.72,w*.72]:m.box('headlamp' if sign==1 else 'tail',x,1.05,sign*(z+.06),.29,.21,.04)
 for s in [-1,1]:
  m.tube('trim',(s*w,2.83,sign*(z-.34)),(s*(w+.23),2.71,sign*(z-.13)),.035,n=6)
  m.box('trim',s*(w+.25),2.60,sign*(z-.13),.17,.34,.12)
wl=wheel('Bus_wheel',r,.31);roots.append(('Bus',m,[(wl,(s*(W/2-.12),r,zz),f'Bus_wheel_{i}_{s}') for i,zz in enumerate(wz) for s in [-1,1]]))
# Export only used material primitives, nodes and geometries.
buf=bytearray();views=[];accessors=[];meshes=[];nodes=[]
def acc(data,typ,ct,target,mins=None,maxs=None):
 buf.extend(b'\0'*((-len(buf))%4));off=len(buf);a=array('f' if ct==5126 else 'H' if ct==5123 else 'I',data);buf.extend(a.tobytes());views.append({'buffer':0,'byteOffset':off,'byteLength':len(a)*a.itemsize,'target':target});d={'bufferView':len(views)-1,'componentType':ct,'count':len(data)//(3 if typ=='VEC3' else 1),'type':typ}
 if mins is not None:d.update(min=mins,max=maxs)
 accessors.append(d);return len(accessors)-1
for m in models:
 prim=[]
 for mat,(p,n,idx,cache) in m.parts.items():
  if not idx:continue
  mn=[min(p[i::3]) for i in range(3)];mx=[max(p[i::3]) for i in range(3)]
  prim.append({'attributes':{'POSITION':acc(p,'VEC3',5126,34962,mn,mx),'NORMAL':acc(n,'VEC3',5126,34962)},'indices':acc(idx,'SCALAR',5123,34963,[min(idx)],[max(idx)]),'material':mats[mat]})
 meshes.append({'name':m.name,'primitives':prim})
for name,m,wheels in roots:
 r=len(nodes);node={'name':name,'mesh':models.index(m),'children':[]};nodes.append(node)
 for wh,pos,nm in wheels:node['children'].append(len(nodes));nodes.append({'name':nm,'mesh':models.index(wh),'translation':pos})
buf.extend(b'\0'*((-len(buf))%4));doc={'asset':{'version':'2.0','generator':'Original unbranded Gurzant portfolio fleet kit','copyright':'Original procedural geometry authored for Gurzant Singh portfolio; no third-party models or assets.'},'scene':0,'scenes':[{'nodes':[i for i,x in enumerate(nodes) if 'children' in x]}],'nodes':nodes,'meshes':meshes,'materials':materials,'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors}
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
Path('generic-fleet.glb').write_bytes(struct.pack('<4sII',b'glTF',2,len(j)+len(buf)+28)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print('Fleet',len(roots),'models; triangles',sum(sum(len(x[2])//3 for x in m.parts.values()) for m in models),'size',Path('generic-fleet.glb').stat().st_size)
