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
# Original coastal/Punjabi suburban architecture, realistic-scale, no outside assets.
for p in [
 ('stucco-cream','e5d3b4',.86),('stucco-warm','c7b18f',.84),('stucco-white','e8e4dc',.85),('stone','ac9b82',.91),('trim','f1dcca',.8),('mortar','987e66',.90),('tile','ac6450',.87),('tile-dark','845244',.83),('tile-light','c98968',.83),('roof-dark','555759',.84),('roof-silver','979da0',.78),('window-dark','263c40',.33,.14),('window-warm','d1ad73',.45,.03,'7e5128'),('window-blue','3d555e',.24,.15),('wood','7c4d32',.67),('wood-dark','4b372a',.75),('garage','8c8d80',.67,.08),('iron','343b3b',.48,.35),('steel','a1a3a2',.40,.45),('brass','b18857',.36,.50),('soil','75644a',.95),('palm-bark','9f876a',.92),('palm-bark-dark','74604d',.95),('palm-green','557751',.83),('palm-light','74945d',.84),('palm-dark','3f6150',.88),('leaf-vein','8da966',.86),('hedge','56704b',.91),('hedge-light','78905c',.87),('hedge-dark','3f5843',.92),('concrete','b2a991',.92),('gate','555e58',.55,.16),('lamp','e6d5a6',.37,0,'98652c'),('brick','996954',.88),('pot','b18065',.85)
]:M(*p)
models=[]
def B(name):m=Model(name);models.append(m);return m
def frame(m,x,y,z,w,h,style='trim',glass='window-dark',mullions=1):
 # Window with shadow reveal, sill, lintel and depth layering.
 m.box('wood-dark',x,y,z,w+.11,h+.10,.10)
 m.box(glass,x,y,z+.065,w-.10,h-.10,.035)
 t=.072
 for sx in [-1,1]:m.box(style,x+sx*w/2,y,z+.13,t,h+.14,.19)
 for sy in [-1,1]:m.box(style,x,y+sy*h/2,z+.13,w+.1,t,.19)
 for k in range(1,mullions+1):m.box(style,x-w/2+w*k/(mullions+1),y,z+.102,.046,h-.09,.075)
 m.box(style,x,y+.04,z+.102,w-.10,.055,.075)
 m.box('stone',x,y-h/2-.06,z+.16,w+.24,.11,.29)
def door(m,x,z,w=1.12,h=2.45,arch=False):
 if arch:
  m.box('wood-dark',x,h*.42,z,w,h*.84,.15)
  m.prism('wood-dark',[(x+w/2*cos(pi*i/12),h*.8+w/2*sin(pi*i/12)) for i in range(13)],z,z+.15)
  m.arch('stone',x,h*.8,w/2+.20,.15,z-.02,z+.22,12)
  m.box('stone',x-w/2-.13,h*.4,z+.08,.18,h*.8,.24);m.box('stone',x+w/2+.13,h*.4,z+.08,.18,h*.8,.24)
 else:
  m.box('stone',x,h/2,z,w+.25,h+.20,.18);m.box('wood-dark',x,h/2,z+.11,w,h,.10)
 for sx in [-1,1]:m.box('wood',x+sx*w*.22,h*.43,z+.17,w*.39,h*.68,.035)
 m.box('wood',x,h*.22,z+.19,w*.82,.04,.035);m.box('wood',x,h*.59,z+.19,w*.82,.04,.035)
 m.sphere('brass',x+w*.28,h*.44,z+.22,.038,.038,.036,n=7,rows=4)
def garage(m,x,z,w=2.66,h=2.36):
 m.box('wood-dark',x,h/2,z,w+.16,h+.16,.17);m.box('garage',x,h/2,z+.10,w,h,.055)
 for i in range(12):m.box('iron',x,.1+i*(h-.1)/12,z+.138,w-.02,.016,.020)
 for sx in [-1,1]:m.box('trim',x+sx*w/2,h/2,z+.15,.10,h+.11,.17)
 m.box('trim',x,h+.06,z+.15,w+.12,.10,.19)
 m.box('iron',x,.94,z+.16,.28,.05,.05)
def planter(m,x,z,h=.51):
 m.tube('pot',(x,0,z),(x,h,z),.22,.31,12);m.tube('soil',(x,h,z),(x,h+.025,z),.29,.29,12)
 for k in range(8):
  a=2*pi*k/8;m.tube('palm-dark',(x,h,z),(x+cos(a)*.18,h+.35,z+sin(a)*.18),.018,.012,5)
  m.sphere(['hedge','hedge-light'][k%2],x+cos(a)*.23,h+.36,z+sin(a)*.23,.22,.25,.18,n=7,rows=4)
def sconce(m,x,y,z):
 m.box('iron',x,y,z,.13,.24,.08);m.tube('iron',(x,y,z),(x,y,z+.26),.025,n=6)
 m.tube('lamp',(x,y-.12,z+.26),(x,y+.10,z+.26),.08,.08,8)
 m.tube('iron',(x,y+.10,z+.26),(x,y+.20,z+.26),.12,.025,8)
def side_window(m,sx,y,z,w,h,W,glass='window-dark'):
 # House side windows intentionally deep and symmetrical.
 x=sx*(W/2+.03)
 m.box('wood-dark',x,y,z,.09,h+.10,w+.12);m.box(glass,x+sx*.06,y,z,.035,h-.08,w-.08)
 for sz in [-1,1]:m.box('trim',x+sx*.10,y,z+sz*w/2,.20,h+.09,.065)
 for sy in [-1,1]:m.box('trim',x+sx*.1,y+sy*h/2,z,.20,.07,w+.12)
 m.box('trim',x+sx*.12,y,z,.14,h-.08,.05);m.box('stone',x+sx*.16,y-h/2-.06,z,.28,.10,w+.24)
def hip_roof(m,x,z,w,d,eave,ridge,mat='tile',style='trim'):
 # Hip roof slope with long central ridge, rolled tile joints, gutters, deep timber eaves.
 X=w/2;Z=d/2;R=max(.3,Z-X*.72)
 c=[(x-X,eave,z-Z),(x+X,eave,z-Z),(x+X,eave,z+Z),(x-X,eave,z+Z)]
 a=(x,ridge,z-R);b=(x,ridge,z+R)
 m.quad(mat,c[0],c[3],b,a);m.quad(mat,c[2],c[1],a,b);m.tri(mat,c[1],c[0],a);m.tri(mat,c[3],c[2],b)
 # roof fascia and fascia returns
 for i in range(4):
  j=(i+1)%4;p=c[i];q=c[j];m.tube(style,(p[0],p[1]-.055,p[2]),(q[0],q[1]-.055,q[2]),.085,n=6)
 # Ridgeline and hip rolls, individual contour ribs are real geometry.
 for p,q in [(a,b),(a,c[0]),(a,c[1]),(b,c[2]),(b,c[3])]:
  m.tube('tile-dark',(p[0],p[1]+.025,p[2]),(q[0],q[1]+.025,q[2]),.085,.075,8)
 for sx in [-1,1]:
  for k in range(12):
   t=(k+.5)/12
   zz=z-Z+2*Z*t
   rZ=z-R+2*R*t
   m.tube('tile-light',(x+sx*X,eave+.025,zz),(x,ridge+.025,rZ),.026,.019,5)
 # rain gutters and downpipes along sides
 for sx in [-1,1]:m.tube('iron',(x+sx*(X+.02),eave-.10,z-Z),(x+sx*(X+.02),eave-.10,z+Z),.035,n=6)
def gable(m,x,z,w,d,eave,ridge,mat='tile'):
 X=w/2;Z=d/2
 m.quad(mat,(x-X,eave,z-Z),(x-X,eave,z+Z),(x,ridge,z+Z),(x,ridge,z-Z))
 m.quad(mat,(x+X,eave,z+Z),(x+X,eave,z-Z),(x,ridge,z-Z),(x,ridge,z+Z))
 for sz in [-1,1]:
  m.tri('stucco-warm',(x-X,eave,z+sz*Z),(x+X,eave,z+sz*Z),(x,ridge,z+sz*Z))
  for sx in [-1,1]:m.tube('trim',(x+sx*X,eave,z+sz*Z),(x,ridge,z+sz*Z),.064,n=6)
 for sx in [-1,1]:
  m.tube('trim',(x+sx*X,eave,z-Z),(x+sx*X,eave,z+Z),.080,n=7)
  for k in range(14):
   zz=z-Z+(k+.5)*d/14;m.tube('tile-light',(x+sx*X,eave+.025,zz),(x,ridge+.025,zz),.025,.018,6)
 m.tube('tile-dark',(x,ridge+.025,z-Z),(x,ridge+.025,z+Z),.075,n=8)
def base(m,W,D,front):
 m.box('concrete',0,.085,0,W+.18,.17,D+.18);m.box('stone',0,.23,0,W+.04,.29,D+.04)
 for x in [-W*.38,W*.38]:m.box('concrete',x,.085,front+.55,W*.24,.17,1.10)
# A warm Spanish/Mediterranean bungalow, paired hip volumes, recessed entry, garage.
m=B('VillaTerracotta');W=7.45;D=8.6;F=D/2
base(m,W,D,F)
m.box('stucco-cream',0,1.52,0,W,2.72,D)
m.box('stucco-warm',-2.05,1.55,F-.05,3.35,2.8,.40)
m.box('trim',0,2.67,0,W+.10,.12,D+.10)
hip_roof(m,0,0,W+.60,D+.60,2.94,4.69)
hip_roof(m,-2.05,F-.30,3.7,2.25,3.07,4.02,style='wood')
garage(m,-2.10,F+.165,2.70,2.25)
door(m,.15,F+.065,1.1,2.25,True);frame(m,2.25,1.58,F+.045,1.67,1.40,'trim','window-warm',1)
sconce(m,-.65,1.88,F+.20);sconce(m,.97,1.88,F+.20)
for sx in [-1,1]:
 for z in [-2.5,.3,2.6]:side_window(m,sx,1.62,z,1.35,1.25,W)
 m.tube('iron',(sx*(W/2+.12),.34,F-.12),(sx*(W/2+.12),2.84,F-.12),.037,n=6)
for x in [-.74,2.04]:frame(m,x,1.62,-F-.04,1.34,1.23,'trim','window-blue',1)
planter(m,1.0,F+.36);planter(m,3.38,F+.36)
m.box('concrete',.15,.18,F+.48,1.4,.20,.90)
# Modern asymmetrical coastal verandah — set-back facade, clerestory, shade structure.
m=B('VillaModern');W=7.8;D=8.5;F=D/2
base(m,W,D,F)
m.box('stucco-white',0,1.62,-.22,W,2.95,D-.45)
m.box('stone',-2.56,1.67,F-.12,2.50,3.05,.48)
m.box('stucco-warm',1.27,2.97,-1.64,4.38,1.54,4.25)
# Flat roofs, parapet, slate fascia, modern layered geometry.
m.box('roof-dark',0,3.15,-.17,W+.35,.18,D-.05)
m.box('stucco-white',0,3.35,-.17,W+.25,.25,D-.08)
m.box('roof-dark',1.27,3.78,-1.64,4.65,.16,4.48)
m.box('stucco-white',1.27,3.96,-1.64,4.53,.28,4.36)
garage(m,-2.50,F+.14,2.05,2.24)
door(m,-.58,F-.19,1.03,2.28)
frame(m,1.84,1.64,F-.18,2.86,1.90,'iron','window-blue',2)
frame(m,1.46,3.30,.54,2.10,.70,'iron','window-dark',2)
# Verandah roof canopy and timber slats; full-width glazing under a shaded terrace.
m.box('roof-dark',1.12,2.89,F+.53,5.32,.19,1.89)
m.box('wood',1.12,2.77,F+.53,5.31,.080,1.84)
for x in [-1.42,3.54]:
 m.box('stone',x,1.38,F+1.27,.235,2.64,.27)
 m.box('concrete',x,.13,F+1.27,.37,.18,.38)
for x in [1.1+i*.23 for i in range(10)]:m.box('wood',x,2.68,F+1.27,.11,.11,1.55)
for k in range(8):m.box('wood',-1.2+k*.13,1.52,F+.03,.058,1.9,.09)
m.box('concrete',1.11,.10,F+.63,5.3,.18,1.5)
for sx in [-1,1]:
 for z in [-2.55,.12,2.2]:side_window(m,sx,1.65,z,1.28,1.48,W,'window-blue')
sconce(m,-.1,1.95,F-.08);planter(m,3.24,F+.6)
# Coastal rendered 2-storey home with garage gable, exposed balcony and tiled lower awning.
m=B('VillaBalcony');W=7.65;D=8.8;F=D/2
base(m,W,D,F)
m.box('stucco-warm',0,1.75,0,W,3.16,D)
m.box('stucco-cream',.71,3.82,-.65,5.95,1.88,7.45)
m.box('trim',.71,3.00,-.65,6.10,.16,7.65)
gable(m,.71,-.65,6.38,7.90,4.87,6.12)
hip_roof(m,-2.53,F-.38,2.75,2.70,3.22,4.06)
garage(m,-2.55,F+.05,2.2,2.24);door(m,-.28,F+.05,1.06,2.38)
frame(m,1.99,1.63,F+.045,2.20,1.52,'trim','window-warm',2)
frame(m,-1.03,3.99,3.09,1.26,1.26,'trim','window-dark',1)
frame(m,1.61,3.99,3.09,1.58,1.52,'trim','window-blue',1)
# Balcony slab, bracket/trim, rail and French window shading.
m.box('stone',1.10,3.15,F-.36,4.62,.20,1.31)
for x in [-1.10,3.29]:
 m.box('trim',x,3.63,F+.24,.16,.83,.15)
m.box('iron',1.1,3.94,F+.24,4.47,.065,.06);m.box('iron',1.1,3.43,F+.24,4.47,.06,.06)
for i in range(18):m.box('iron',-1.06+i*.254,3.69,F+.24,.046,.5,.04)
for sx in [-1,1]:
 for zz in [-2.61,.1,2.5]:side_window(m,sx,1.67,zz,1.35,1.36,W)
for x in [-.83,2.25]:m.box('wood-dark',x,4.96,3.39,.44,.44,.2)
sconce(m,-.96,1.97,F+.06);sconce(m,.4,1.97,F+.06);planter(m,3.39,F+.35)
# Individual garden perimeter modules, centered length along X.
m=B('GardenWall');m.box('stucco-cream',0,.49,0,4.25,.98,.27);m.box('stone',0,1.02,0,4.37,.11,.39)
for i in range(7):m.box('mortar',-1.9+i*.63,.34,0,.009,.44,.29)
for sx in [-1,1]:
 m.box('stone',sx*2.02,.72,0,.35,1.46,.40);m.box('trim',sx*2.02,1.48,0,.48,.12,.50)
m=B('Fence')
for x in [-2.05,0,2.05]:
 m.box('stone',x,.75,0,.23,1.50,.27);m.box('trim',x,1.52,0,.34,.09,.36)
for y in [.37,1.15]:m.box('gate',0,y,0,4.02,.07,.06)
for i in range(20):
 x=-1.92+i*.202;m.box('gate',x,.78,0,.045,1.26,.045);m.tube('gate',(x,1.41,0),(x,1.51,0),.035, .005,5)
m=B('Hedge')
for i in range(9):
 x=-1.82+i*.45
 for a in [-1,1]:m.sphere(['hedge','hedge-light','hedge-dark'][(i+(a+1)//2)%3],x,.44,a*.21,.37,.46,.42,n=8,rows=5)
 m.sphere('hedge',x,.76,0,.34,.35,.40,n=8,rows=6)
# Palms: tapered curved trunk with segmented ring scars and feathered bent fronds.
def palm(name,h,lean,seed):
 rng=random.Random(seed);m=B(name);n=15
 def at(t):return (lean[0]*t*t,h*t,lean[1]*t*t)
 for i in range(n):
  a=at(i/n);b=at((i+1)/n);r=.175-.075*i/n
  m.tube('palm-bark',a,b,r,r-.004,n=9)
  c=at((i+.93)/n);m.tube('palm-bark-dark',c,b,r+.010,r+.007,n=9)
 crown=at(1);m.sphere('palm-green',*crown,.32,.46,.32,n=9,rows=6)
 for k in range(11):
  a=2*pi*k/11+rng.uniform(-.20,.20);ux=cos(a);uz=sin(a);vx=-uz;vz=ux
  length=rng.uniform(2.05,2.76);rise=rng.uniform(.50,1.03);droop=rng.uniform(.72,1.40)
  def f(t):
   return (crown[0]+ux*length*t,crown[1]+rise*sin(pi*t)-droop*t*t,crown[2]+uz*length*t)
  for j in range(10):
   t=j/10;m.tube('leaf-vein',f(t),f((j+1)/10),.025*(1-t)+.006,.017*(1-t)+.005,5)
  for j in range(1,12):
   t=j/12;p=f(t);l=(sin(pi*t)**.72)*(.58+rng.random()*.12)
   for s in [-1,1]:
    # Each asymmetric pointed leaflet has a narrow cambered spine and curved tip.
    q=(p[0]+s*vx*l*.57+ux*.12,p[1]-.10,p[2]+s*vz*l*.57+uz*.12)
    tip=(p[0]+s*vx*l+ux*.27,p[1]-.24-l*.18,p[2]+s*vz*l+uz*.27)
    hw=.065*(1-.42*t);left=(q[0]-ux*hw,q[1]-.035,q[2]-uz*hw);right=(q[0]+ux*hw,q[1]-.025,q[2]+uz*hw)
    co=['palm-green','palm-light','palm-dark'][(j+k)%3]
    m.tri(co,p,left,q);m.tri(co,p,q,right);m.tri(co,q,left,tip);m.tri(co,q,tip,right)
    m.tri(co,p,q,left);m.tri(co,p,right,q);m.tri(co,q,tip,left);m.tri(co,q,right,tip)
  # Fine spear leaf at end.
  p=f(.82);tip=f(1);m.tri('palm-light',(p[0]+vx*.07,p[1],p[2]+vz*.07),(p[0]-vx*.07,p[1],p[2]-vz*.07),tip)
 for i in range(5):
  a=2*pi*i/5;m.sphere('palm-bark-dark',crown[0]+.22*cos(a),crown[1]-.28,crown[2]+.22*sin(a),.11,.14,.12,n=7,rows=4)
palm('PalmTall',6.15,(.45,.18),172);palm('PalmLean',5.37,(-.63,.31),271)
# Authored tileable PBR maps in low resolution; material groups tinted with fixed colors.
def tex(kind):
 rng=random.Random(887 if kind=='stucco' else 622 if kind=='tile' else 313);N=96
 h=[]
 for y in range(N):
  row=[]
  for x in range(N):
   v=.53+.035*sin(x*.71)+.028*cos(y*.39)+rng.uniform(-.048,.048)
   if kind=='tile':
    seam=(x%24<2 or (y+(x//24)*11)%24<2);v-=.18 if seam else 0;v+=.10*cos((x%24)/24*pi)
   elif kind=='bark':v+=.055*sin(x*.51)+.045*sin(y*.50+.4*sin(x*.2));v-=.08 if y%15<2 else 0
   row.append(max(0,min(1,v)))
  h.append(row)
 out=[]
 for mode in ['diff','normal','arm']:
  im=Image.new('RGB',(N,N));px=im.load()
  for y in range(N):
   for x in range(N):
    v=h[y][x]
    if mode=='diff':q=int(238+60*(v-.5));q=max(0,min(255,q));px[x,y]=(q,max(0,q-3),max(0,q-6))
    elif mode=='arm':px[x,y]=(int(255*(.94+.10*(v-.5))),int(255*(.86+(v-.5)*.16)),0)
    else:
     dx=(h[y][(x+1)%N]-h[y][(x-1)%N])*2;dy=(h[(y+1)%N][x]-h[(y-1)%N][x])*2;l=sqrt(dx*dx+dy*dy+1);px[x,y]=tuple(int((k/l*.5+.5)*255) for k in (-dx,-dy,1))
  o=io.BytesIO();im.save(o,format='PNG',optimize=True);out.append(o.getvalue())
 return out
buf=bytearray();views=[];accessors=[];meshes=[];nodes=[];images=[];textures=[]
def align():buf.extend(b'\0'*((-len(buf))%4))
def view(data,target=None):
 align();off=len(buf);buf.extend(data);v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
 if target:v['target']=target
 views.append(v);return len(views)-1
def acc(data,typ,ct,target,mins=None,maxs=None):
 a=array('f' if ct==5126 else 'H',data);v=view(a.tobytes(),target);d={'bufferView':v,'componentType':ct,'count':len(data)//(3 if typ=='VEC3' else 2 if typ=='VEC2' else 1),'type':typ}
 if mins is not None:d.update(min=mins,max=maxs)
 accessors.append(d);return len(accessors)-1
for kind,names in [('stucco',['stucco-cream','stucco-warm','stucco-white','stone','concrete','mortar']),('tile',['tile','tile-dark','tile-light']),('bark',['palm-bark','palm-bark-dark','wood','wood-dark'])]:
 ids=[]
 for j,data in enumerate(tex(kind)):
  images.append({'name':kind+str(j),'mimeType':'image/png','bufferView':view(data)});textures.append({'sampler':0,'source':len(images)-1});ids.append(len(textures)-1)
 for name in names:
  mat=materials[mats[name]];p=mat['pbrMetallicRoughness'];p['baseColorTexture']={'index':ids[0]};p['metallicRoughnessTexture']={'index':ids[2]};mat['normalTexture']={'index':ids[1],'scale':.35};mat['occlusionTexture']={'index':ids[2],'strength':.33}
for m in models:
 prim=[]
 for mat,(p,n,idx,cache) in m.parts.items():
  if not idx:continue
  mn=[min(p[i::3]) for i in range(3)];mx=[max(p[i::3]) for i in range(3)];uv=[]
  for j in range(len(p)//3):
   x,y,z=p[3*j:3*j+3];nx,ny,nz=n[3*j:3*j+3];a,b=(x,y) if abs(nz)>=abs(nx) and abs(nz)>=abs(ny) else (z,y) if abs(nx)>=abs(ny) else (x,z);scale=1.1 if mat.startswith('tile') else .64;uv.extend((a*scale,b*scale))
  prim.append({'attributes':{'POSITION':acc(p,'VEC3',5126,34962,mn,mx),'NORMAL':acc(n,'VEC3',5126,34962),'TEXCOORD_0':acc(uv,'VEC2',5126,34962)},'indices':acc(idx,'SCALAR',5123,34963,[min(idx)],[max(idx)]),'material':mats[mat]})
 meshes.append({'name':m.name,'primitives':prim});nodes.append({'name':m.name,'mesh':len(meshes)-1})
align();doc={'asset':{'version':'2.0','generator':'Original Gurzant Singh coastal avenue kit','copyright':'Original procedural geometry and PBR textures authored for this portfolio; no third-party assets.'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors}
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);Path('avenue-full.glb').write_bytes(struct.pack('<4sII',b'glTF',2,len(j)+len(buf)+28)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print(len(nodes),'models',sum(sum(len(p[2])//3 for p in m.parts.values()) for m in models),'triangles',Path('avenue-full.glb').stat().st_size,'bytes')
