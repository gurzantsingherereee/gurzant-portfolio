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
for args in [
 ('brick','b86e53'),('ochre','ce9c5f'),('sage','85a08b'),('sandstone','e2c392'),('aged-plaster','cbbba0'),('cream','f1dfb8'),('faded-mortar','a58c70'),('brick-dark','8b503f'),
 ('teal-wood','295954'),('red-wood','91483f'),('blue-shutter','557b85'),('dark-wood','593a2b'),('wood','966e43'),('shade','343a35'),('glass','385859',.34,.12),('warm-window','d5a867',.55,0,'8e522d'),
 ('black-iron','34362f',.44,.55),('steel','999e98',.35,.62),('ac-case','aeb0a4',.58,.18),('ac-dark','565e58'),('tank','454a44'),('tile','a97856'),('fabric-cream','e8d7ae'),('fabric-red','b44838'),('fabric-green','366c55'),('fabric-yellow','d7a742'),('fabric-blue','437786'),
 ('tire','2e302b',.92),('scooter-blue','718d94',.48,.12),('scooter-red','b95b46',.45,.12),('seat','272923'),('rickshaw-green','477749',.5,.1),('rickshaw-yellow','e4b944',.6,.1),('lamp-glow','f9d599',.55,0,'c79544'),('chrome','c7c8bf',.27,.65),('light-red','d14336'),
 ('leaves-light','8c9c63'),('leaves','617f50'),('leaves-dark','426143'),('trunk','765139'),('planter','a26951'),('sack','b6a17b'),('grain','d1b178'),('tomato','b64b36'),('orange','dc914a'),('greens','547a43'),('skin','b98b68'),('hair','42372d'),('shirt','718b83'),('pants','564f50'),('shoe','4a3b32'),('turban','b66d43'),('scarf','bca17c')
]:
 M(*args)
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
models=[]
def B(name):
 a=Model(name);models.append(a);return a

def facade(name,num,wall,shutter,awning):
 m=B(name);W=8.6;D=6.5;front=D/2;h=3.15+num*2.65
 # Buildings extend behind the front detail. Place relief surfaces on the facade.
 m.box(wall,0,h/2,0,W,h,D);m.box('brick-dark',0,.27,0,W+.14,.54,D+.09)
 for y in [3.05]+[3.1+i*2.65 for i in range(1,num+1)]:
  m.box('sandstone',0,y,0,W+.27,.18,D+.24);m.box('aged-plaster',0,y+.14,front+.06,W+.49,.075,.18)
 # Vertical exposed masonry pilasters, repair bands, and shadowed street shops.
 for x in [-4.07,4.07]:
  m.box('aged-plaster',x,h/2,front+.04,.4,h,.15)
  for k in range(13):m.box('faded-mortar',x,.4+k*min(.78,h/13),front+.13,.42,.035,.035)
 m.box('shade',0,1.51,front+.04,7.58,2.68,.14)
 # Half-shutter with corrugation and hardware; open counter next door.
 m.box(shutter,-2.02,1.42,front+.13,3.15,2.39,.13)
 for i in range(13):m.box('black-iron',-2.02,.26+i*.187,front+.22,3.08,.035,.04)
 m.box('steel',-2.05,1.19,front+.27,.37,.08,.06);m.box('dark-wood',1.84,.81,front+.31,3.43,1.21,.54)
 m.box('wood',1.84,1.47,front+.57,3.65,.12,.69)
 for y in [1.92,2.30]:
  m.box('wood',1.84,y,front+.13,3.25,.08,.38)
  for j in range(7):m.box(['sack','grain','fabric-red','fabric-green'][j%4],.45+j*.39,y+.18,front+.32,.26,.27,.22)
 for x in [-3.74,-.40,3.74]:m.box('dark-wood',x,1.47,front+.18,.15,2.67,.24)
 # Generic bilingual signage overlays are placed in runtime; signboard frame included.
 m.box('red-wood' if awning=='fabric-red' else 'teal-wood',0,2.89,front+.20,7.4,.54,.14)
 m.box('sandstone',0,3.18,front+.23,7.6,.09,.17)
 # Awnings: fabric stripes, folded lip and individual valances over the real doorway.
 for i in range(14):
  a=-3.75+i*(7.5/14);b=a+7.5/14;co=awning if i%2==0 else 'fabric-cream'
  m.slope(co,a,b,2.66,2.19,front+.24,front+1.83)
  m.box(co,(a+b)/2,2.11,front+1.83,(b-a)*.94,.18,.045)
 for x in [-3.67,3.67]:m.tube('black-iron',(x,2.67,front+.13),(x,2.18,front+1.87),.044,n=6)
 m.tube('black-iron',(-3.82,2.20,front+1.83),(3.82,2.20,front+1.83),.047,n=6)
 # Authentic window reveals, arched lintels, shutters, balconies and utilities.
 for k in range(num):
  fy=3.39+k*2.65
  for j,x in enumerate([-2.45,0,2.45]):
   # lower panel/recess, warm/yellow interior behind wooden mullions
   ww=1.34;cy=fy+1.20;top=fy+1.88
   m.box('shade',x,cy,front+.027,ww+.16,1.63,.09)
   m.prism('shade',[(x+.72*cos(pi*i/12),top+.64*sin(pi*i/12)) for i in range(13)]+[(x-.72,top),(x+.72,top)],front,front+.08)
   m.box('warm-window' if (k+j)%3==0 else 'glass',x,cy,front+.1,ww-.17,1.48,.045)
   m.box(shutter,x,fy+.71,front+.14,ww-.12,.43,.05)
   m.box('dark-wood',x,cy+.18,front+.18,.05,1.53,.045)
   m.box('dark-wood',x,cy+.24,front+.18,ww-.1,.06,.045)
   for a in [-1,1]:
    m.box('sandstone',x+a*.75,cy,front+.13,.12,1.75,.17)
    m.box(shutter,x+a*.91,cy,front+.17,.29,1.55,.08)
    for i in range(7):m.box('dark-wood',x+a*.91,cy-.65+i*.2,front+.22,.23,.035,.03)
   m.arch('sandstone',x,top,.80,.16,front+.03,front+.29,12)
   m.box('cream',x,fy+.33,front+.25,1.76,.17,.33);m.box('sandstone',x,fy+.21,front+.23,1.65,.10,.22)
   if num>=3 and j==1:
    # projecting carved jharokha with small brackets
    m.box('sandstone',x,fy+.40,front+.62,2.26,.18,.92)
    for dx in [-1,1]:
     m.box('cream',x+dx*1.03,fy+1.43,front+1,.12,1.92,.14)
     m.prism('sandstone',[(x+dx*.67,fy+.30),(x+dx*1.05,fy+.30),(x+dx*1.05,fy+.06)],front+.13,front+.76)
    m.box('sandstone',x,fy+2.40,front+.62,2.54,.18,1.00)
   if j!=1 or num==2:
    if (j+k)%2==0:
     m.box('sandstone',x,fy+.21,front+.55,2.20,.19,1.0)
     m.box('black-iron',x,fy+.86,front+1.02,2.21,.075,.07);m.box('black-iron',x,fy+.37,front+1.02,2.21,.065,.065)
     for b in range(9):m.box('black-iron',x-1.01+b*.253,fy+.61,front+1.02,.049,.51,.055)
     for a in [-1,1]:
      m.box('black-iron',x+a*1.05,fy+.62,front+.55,.06,.53,.92)
      m.box('planter',x+a*.62,fy+.36,front+.84,.52,.24,.25)
      m.sphere('leaves',x+a*.62,fy+.57,front+.84,.26,.21,.17,n=6,rows=4)
    else:
     ax=x+.90;m.box('ac-case',ax,fy+.65,front+.16,.63,.51,.33)
     m.box('ac-dark',ax,fy+.66,front+.34,.53,.38,.035)
     for i in range(4):m.box('ac-case',ax,fy+.52+i*.077,front+.365,.47,.028,.045)
     m.tube('ac-case',(ax-.22,fy+.40,front+.33),(ax-.4,fy+.20,front+.14),.034,n=6)
 # Side walls: alternating weathered decoration and window grilles.
 for sx in [-1,1]:
  for k in range(num):
   y=4.4+k*2.65
   m.box('shade',sx*(W/2+.022),y,-1.52,.06,1.46,1.38)
   m.box('glass',sx*(W/2+.067),y,-1.52,.04,1.23,1.14)
   m.box('sandstone',sx*(W/2+.10),y+.76,-1.52,.17,.11,1.55);m.box('sandstone',sx*(W/2+.10),y-.75,-1.52,.17,.11,1.55)
   for z in [-2.05,-1.52,-.99]:m.box('black-iron',sx*(W/2+.105),y,z,.035,1.36,.045)
 # Worn decorative masonry patches deliberately small and embedded, not random clutter.
 for j in range(24):
  x=R.uniform(-4,4);y=R.choice([3.26,h-.46])+R.uniform(-.06,.10)
  m.box('faded-mortar',x,y,front+.13,R.uniform(.08,.39),.026,.015)
 # Drain, roof line, parapets and tank/vent.
 for x in [-3.68,3.72]:
  m.tube('ac-case',(x,.3,front+.25),(x,h-.05,front+.25),.058,n=7)
  for y in [2.2,5.4,8.2]: 
   if y<h:m.box('black-iron',x,y,front+.25,.17,.07,.14)
 m.box('aged-plaster',0,h+.095,0,W+.35,.19,D+.35)
 for x in [-4.14,4.14]:m.box('sandstone',x,h+.41,0,.21,.53,D+.13)
 for z in [-3.25,3.25]:m.box('sandstone',0,h+.41,z,W,.53,.21)
 m.box(wall,-2.12,h+.77,-1.52,2.5,1.35,2.35);m.box('aged-plaster',-2.12,h+1.49,-1.52,2.72,.13,2.55)
 for x in [1.45,2.28]:
  m.tube('tank',(x,h+.2,-1.48),(x,h+1.33,-1.48),.43,.41,12)
  m.tube('steel',(x,h+1.33,-1.48),(x,h+1.39,-1.48),.43,.41,12)
 m.tube('black-iron',(3.32,h+.2,-.1),(3.32,h+2.06,-.1),.04,n=6)
 for y in [h+1.65,h+1.97]:m.tube('black-iron',(2.68,y,-.1),(3.96,y,-.1),.028,n=5)
 return m
facade('House_2',1,'brick','teal-wood','fabric-red') # ground + 1 upper
facade('House_3',2,'ochre','blue-shutter','fabric-green')
facade('House_4',3,'sage','red-wood','fabric-yellow')
# Stalls, carts, parked vehicles, street foliage and lamp.
def canopy(m,x0,x1,z0,z1,y,cols=('fabric-red','fabric-cream')):
 for i in range(8):a=x0+(x1-x0)*i/8;b=x0+(x1-x0)*(i+1)/8;co=cols[i%2];m.slope(co,a,b,y,y-.23,z0,z1,.055);m.box(co,(a+b)/2,y-.30,z1,(b-a)*.92,.16,.05)
m=B('MarketStall')
m.box('dark-wood',0,.66,0,2.8,1.22,1.35);m.box('wood',0,1.32,0,3,.12,1.48)
for x in [-1.32,1.32]:
 for z in [-.60,.61]:m.tube('black-iron',(x,.05,z),(x,2.84,z),.042,n=7)
canopy(m,-1.56,1.56,-.82,.94,2.85)
for i,x in enumerate([-.94,-.31,.31,.94]):
 m.box('wood',x,1.44,.17,.58,.17,.84)
 for j in range(7):
  xx=x+R.uniform(-.19,.19);zz=.17+R.uniform(-.26,.25);yy=1.59+R.uniform(0,.09)
  m.sphere(['orange','tomato','greens','grain'][i],xx,yy,zz,.11,.09,.11,n=6,rows=4)
m.box('steel',-1.0,1.61,-.44,.36,.39,.37);m.tube('chrome',(-1.16,1.81,-.44),(-.88,1.81,-.44),.035,n=6)
m=B('TeaCart')
m.box('red-wood',0,.91,0,1.94,.56,.95);m.box('wood',0,1.22,0,2.05,.11,1.06)
for x in [-.73,.73]:
 m.tube('tire',(x,.43,-.52),(x,.43,-.39),.44,n=14);m.tube('steel',(x,.43,-.55),(x,.43,-.37),.26,n=12)
 m.tube('steel',(x,.43,.40),(x,.43,.53),.44,n=14);m.tube('steel',(x,.43,.38),(x,.43,.55),.26,n=12)
 for z in [-.45,.45]:m.tube('black-iron',(x,.1,z),(x,2.25,z),.035,n=6)
canopy(m,-1.06,1.06,-.61,.70,2.34,('fabric-green','fabric-cream'))
m.tube('steel',(-.62,1.22,.05),(-.62,1.68,.05),.20,.17,12);m.sphere('steel',-.62,1.65,.05,.18,.08,.18)
for i in range(5):m.tube('cream',(.1+i*.14,1.24,.17),(.1+i*.14,1.40,.17),.055,.065,8)
for z in [-.27,.27]:m.tube('wood',(.91,1.05,z),(1.56,.99,z),.045,n=7)
m=B('Crates')
for x,z,y,c in [(-.39,0,.21,'orange'),(.41,0,.21,'greens'),(.34,-.12,.66,'tomato')]:
 m.box('wood',x,y,z,.75,.41,.66)
 for i in range(4):m.box('dark-wood',x,y-.15+i*.10,z+.34,.73,.025,.025)
 for j in range(6):m.sphere(c,x+R.uniform(-.26,.26),y+.25+R.uniform(0,.08),z+R.uniform(-.24,.24),.1,.09,.1,n=6,rows=4)
m=B('Sacks')
for i in range(4):
 x=(i%2)*.59-.3;z=(i//2)*.52-.25;ry=.30+i*.025
 m.sphere('sack',x,ry,z,.32,ry,.24,n=9,rows=6);m.tube('dark-wood',(x,ry*2-.03,z),(x,ry*2+.035,z),.071,.048,n=8)
# Vehicle modules use a real body silhouette, visible tyres/hubs and handlebar/door elements, not rectangular placeholders.
def wheel(m,x,y,z,r=.32,width=.17):
 m.tube('tire',(x-width/2,y,z),(x+width/2,y,z),r,r,n=20)
 m.tube('steel',(x-width*.60,y,z),(x+width*.60,y,z),r*.62,r*.62,n=16)
 m.tube('black-iron',(x-width*.68,y,z),(x+width*.68,y,z),r*.22,r*.22,n=12)
def scooter(name,co):
 m=B(name)
 for z in [-.73,.68]:wheel(m,0,.35,z,.34,.18)
 m.tube('black-iron',(0,.45,-.61),(0,.82,.61),.065,n=8)
 m.sphere(co,0,.65,-.47,.29,.28,.57,n=12,rows=8)
 m.sphere(co,0,.76,.44,.23,.43,.25,n=12,rows=8)
 m.sphere(co,0,.67,.68,.24,.14,.38,n=12,rows=6)
 m.box(co,0,.58,.03,.48,.11,.72)
 m.sphere('seat',0,.98,-.43,.29,.105,.40,n=12,rows=6)
 m.tube('chrome',(0,.73,.57),(0,1.24,.47),.043,n=10)
 m.tube('chrome',(-.31,1.24,.47),(.31,1.24,.47),.035,n=8)
 for sx in [-1,1]:
  m.tube('seat',(sx*.23,1.24,.47),(sx*.43,1.24,.47),.052,n=8)
  m.tube('chrome',(sx*.34,1.24,.48),(sx*.46,1.55,.5),.016,n=6)
  m.sphere('chrome',sx*.46,1.56,.5,.095,.057,.022,n=8,rows=4)
 m.sphere('lamp-glow',0,1.11,.69,.14,.10,.055,n=10,rows=6)
 m.box('light-red',0,.86,-.94,.25,.075,.05)
scooter('ScooterBlue','scooter-blue');scooter('ScooterRed','scooter-red')
m=B('Rickshaw')
for x in [-.72,.72]:wheel(m,x,.37,-.77,.36,.20)
wheel(m,0,.38,.94,.36,.19)
m.box('rickshaw-green',0,.64,-.20,1.55,.50,1.88)
m.box('rickshaw-green',0,.82,.57,1.10,.41,.62)
m.sphere('rickshaw-green',0,.68,.93,.32,.24,.51,n=12,rows=6)
m.box('seat',0,1.04,-.70,1.13,.15,.43);m.box('seat',0,1.2,-.96,1.16,.42,.13)
m.box('seat',0,1.00,.26,.68,.14,.42);m.tube('black-iron',(-.33,1.33,.62),(.33,1.33,.62),.038,n=8)
# Canvas canopy and front/windshield pillars; open sides silhouette.
m.box('rickshaw-yellow',0,2.09,-.27,1.68,.20,2.20)
for sx in [-1,1]:
 m.tube('black-iron',(sx*.72,.88,-1.19),(sx*.72,2.04,-1.19),.045,n=8)
 m.tube('black-iron',(sx*.68,.87,.69),(sx*.69,2.04,.72),.045,n=8)
 m.box('rickshaw-yellow',sx*.76,1.88,-.43,.068,.28,1.5)
 m.box('rickshaw-green',sx*.75,1.09,-.87,.08,.54,.47)
m.box('glass',0,1.65,.75,1.25,.67,.055);m.box('black-iron',0,1.65,.787,.047,.68,.04)
m.sphere('lamp-glow',0,.83,1.20,.18,.14,.06,n=10,rows=6)
for sx in [-1,1]:m.box('light-red',sx*.53,.72,-1.18,.22,.10,.055)
# Warm narrow street lamps, tree with naturally irregular foliage, pedestrian parts.
m=B('StreetLamp')
m.tube('black-iron',(0,0,0),(0,4.4,0),.11,.065,12);m.tube('black-iron',(0,4.4,0),(.27,4.72,0),.065,.045,10);m.tube('black-iron',(.27,4.72,0),(.68,4.72,0),.045,n=10)
m.tube('black-iron',(.68,4.70,0),(.68,4.43,0),.28,.18,10);m.tube('lamp-glow',(.68,4.38,0),(.68,4.48,0),.19,.19,12)
m.tube('steel',(0,0,0),(0,.27,0),.20,.16,12)
m=B('Tree')
m.tube('planter',(0,0,0),(0,.51,0),.81,.94,12);m.tube('shade',(0,.51,0),(0,.54,0),.77,.84,12)
m.tube('trunk',(0,.52,0),(.13,2.8,-.04),.16,.08,10)
for i in range(7):
 a=2*pi*i/7;xx=cos(a)*.97;zz=sin(a)*.97;yy=2.80+R.uniform(-.15,.65)
 m.tube('trunk',(.10,1.87,-.04),(xx,yy,zz),.07,.035,7)
 m.sphere(['leaves','leaves-light','leaves-dark'][i%3],xx,yy+.18,zz,.97,.78,.88,n=8,rows=5)
m.sphere('leaves',0,3.79,0,1.15,1.02,1.09,n=9,rows=6)
m=B('WalkerTorso')
m.sphere('shirt',0,.27,0,.24,.34,.15,n=10,rows=6)
m.tube('skin',(0,.61,0),(0,.72,0),.077,n=8)
m.sphere('skin',0,.81,0,.135,.15,.126,n=10,rows=8)
m.sphere('hair',0,.92,-.025,.14,.085,.135,n=10,rows=6)
m=B('WalkerTorsoTurban')
m.sphere('shirt',0,.27,0,.24,.34,.15,n=10,rows=6)
m.tube('skin',(0,.61,0),(0,.72,0),.077,n=8);m.sphere('skin',0,.81,0,.135,.15,.126,n=10,rows=8)
m.sphere('turban',0,.96,-.01,.16,.115,.151,n=12,rows=6)
m.tube('scarf',(-.22,.52,.065),(.20,.31,.14),.05,.041,n=7)
m=B('WalkerLeg')
m.tube('pants',(0,0,0),(0,-.69,0),.095,.073,10);m.sphere('shoe',0,-.73,.065,.11,.065,.19,n=8,rows=5)
m=B('WalkerArm')
m.tube('shirt',(0,0,0),(0,-.25,0),.072,.060,8);m.tube('skin',(0,-.25,0),(0,-.49,0),.057,.052,8);m.sphere('skin',0,-.52,0,.058,.082,.055,n=8,rows=5)
# Original neutral PBR texture maps, tinted by each material. Procedural pixel height creates matching normal/roughness/AO.
def texture_set(kind):
 rng=random.Random(872 if kind=="plaster" else 122); size=96
 h=[[.5 for x in range(size)] for y in range(size)]
 for y in range(size):
  for x in range(size):
   if kind=="plaster": val=.50+.065*sin(x*.27)+.045*cos(y*.36)+.04*sin((x+y)*.49)+rng.uniform(-.065,.065)
   else: val=.48+.095*sin(x*.6+.8*sin(y*.14))+.032*sin(x*1.5+y*.07)+rng.uniform(-.03,.03)
   h[y][x]=max(0,min(1,val))
 output=[]
 for mode in ["base","normal","rough","ao"]:
  im=Image.new("RGB",(size,size));pixels=im.load()
  for y in range(size):
   for x in range(size):
    v=h[y][x]
    if mode=="base": q=max(0,min(255,int(229+45*(v-.50)))); rgb=(q,max(0,q-2),max(0,q-5))
    elif mode=="rough": q=int(max(.2,min(.95,.82+(v-.5)*.24))*255);rgb=(255,q,0)
    elif mode=="ao": q=int(255*(.93+.11*(v-.5)));rgb=(q,q,q)
    else:
     dx=2.0*(h[y][(x+1)%size]-h[y][(x-1)%size]);dy=2.0*(h[(y+1)%size][x]-h[(y-1)%size][x]);l=sqrt(dx*dx+dy*dy+1);rgb=tuple(int((k/l*.5+.5)*255) for k in (-dx,-dy,1))
    pixels[x,y]=rgb
  out=io.BytesIO();im.save(out,format="PNG",optimize=True);output.append(out.getvalue())
 return output
# Binary glTF writer: original authored positions, normals, UVs and triangle indices, shared named modules.
def export(file,model_list):
 buf=bytearray();views=[];accessors=[];meshes=[];nodes=[];images=[];textures=[];local_mats=json.loads(json.dumps(materials))
 def align():buf.extend(b'\x00'*((-len(buf))%4))
 def accessor(data,typ,ct,target,mins=None,maxs=None):
  align();off=len(buf);a=array('f' if ct==5126 else 'H' if ct==5123 else 'I',data);raw=a.tobytes();buf.extend(raw)
  views.append({'buffer':0,'byteOffset':off,'byteLength':len(raw),'target':target});n={'bufferView':len(views)-1,'componentType':ct,'count':len(data)//(3 if typ=='VEC3' else 2 if typ=='VEC2' else 1),'type':typ}
  if mins is not None:n['min']=mins;n['max']=maxs
  accessors.append(n);return len(accessors)-1
 # All map images embedded; no remote PNG requests. Maps are tiled, same authored tile reused across wall surfaces.
 for kind,names in [
  ('plaster',['brick','ochre','sage','sandstone','aged-plaster','cream','faded-mortar','brick-dark','tile','planter']),
  ('wood',['teal-wood','red-wood','blue-shutter','dark-wood','wood','sack','grain','trunk'])]:
  ids=[]
  for image_bytes in texture_set(kind):
   align();off=len(buf);buf.extend(image_bytes);views.append({'buffer':0,'byteOffset':off,'byteLength':len(image_bytes)})
   images.append({'mimeType':'image/png','bufferView':len(views)-1,'name':kind+'-'+str(len(ids))})
   textures.append({'sampler':0,'source':len(images)-1});ids.append(len(textures)-1)
  for name in names:
   mat=local_mats[mats[name]];pbr=mat['pbrMetallicRoughness'];pbr['baseColorTexture']={'index':ids[0]};mat['normalTexture']={'index':ids[1],'scale':.27};pbr['metallicRoughnessTexture']={'index':ids[2]};mat['occlusionTexture']={'index':ids[3],'strength':.24}
 for m in model_list:
  prim=[]
  for mat,(pos,norm,idx,cache) in m.parts.items():
   if not idx:continue
   n=len(pos)//3;mn=[min(pos[i::3]) for i in range(3)];mx=[max(pos[i::3]) for i in range(3)]
   p=accessor(pos,'VEC3',5126,34962,mn,mx);nn=accessor(norm,'VEC3',5126,34962);ii=accessor(idx,'SCALAR',5123 if n<65536 else 5125,34963,[min(idx)],[max(idx)]);uv=[]
   for j in range(n):
    x,y,z=pos[3*j:3*j+3];nx,ny,nz=norm[3*j:3*j+3];a,b=(x,y) if abs(nz)>=abs(nx) and abs(nz)>=abs(ny) else (z,y) if abs(nx)>=abs(ny) else (x,z);uv.extend([a*.73,b*.73])
   uu=accessor(uv,'VEC2',5126,34962)
   prim.append({'attributes':{'POSITION':p,'NORMAL':nn,'TEXCOORD_0':uu},'indices':ii,'material':mats[mat],'mode':4})
  meshes.append({'name':m.name,'primitives':prim});nodes.append({'name':m.name,'mesh':len(meshes)-1})
 align()
 data={'asset':{'version':'2.0','generator':'Original Gurzant portfolio Old Bazaar procedural kit','copyright':'Original geometry authored specifically for Gurzant Singh portfolio; no third-party model assets'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':local_mats,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors}
 j=json.dumps(data,separators=(',',':'),ensure_ascii=True).encode();j+=b' '*((-len(j))%4)
 total=12+8+len(j)+8+len(buf)
 file.write_bytes(struct.pack('<4sII',b'glTF',2,total)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\x00')+buf)
 print(f'{file.name}: {len(nodes)} models, {sum(len(p[2])//3 for m in model_list for p in m.parts.values()):,} triangles, {file.stat().st_size:,} bytes')
export(ROOT/'architecture.glb',models[:3]);export(ROOT/'street-props.glb',models[3:])
