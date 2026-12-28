"""Regenerate the original, unbranded AIR traffic GLB using only the Python 3 standard library."""
from pathlib import Path
from collections import defaultdict
from math import sin, cos, pi, sqrt
import struct, json
from array import array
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
 def tri(self,mat,a,b,c,smooth=None):
  a,b,c=tuple(a),tuple(b),tuple(c);u=[b[i]-a[i] for i in range(3)];v=[c[i]-a[i] for i in range(3)]
  n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]
  l=sqrt(sum(x*x for x in n))
  if l<1e-7:return
  flat=tuple(round(v/l*127)/127 for v in n);pos,norm,idx,cache=self.parts[mat]
  for i,p in enumerate((a,b,c)):
   n=smooth[i] if smooth else flat
   p=tuple(round(x*5000)/5000 for x in p);k=p+n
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
def section(m,mat,rows,smooth=False):
 # CCW viewed from +Z. Match vertex count across longitudinal sections.
 if smooth:
  normals=[]
  for i,row in enumerate(rows):
   rr=[];r0=rows[max(0,i-1)];r1=rows[min(len(rows)-1,i+1)]
   for j in range(len(row)):
    a=row[j-1];b=row[(j+1)%len(row)];u=[b[k]-a[k] for k in range(3)];v=[r1[j][k]-r0[j][k] for k in range(3)]
    n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];l=sqrt(sum(q*q for q in n)) or 1;rr.append(tuple(round(q/l*127)/127 for q in n))
   normals.append(rr)
 for i,(a,b) in enumerate(zip(rows,rows[1:])):
  for j in range(len(a)):
   k=(j+1)%len(a)
   if smooth:
    na=normals[i];nb=normals[i+1]
    m.tri(mat,a[j],a[k],b[k],(na[j],na[k],nb[k]));m.tri(mat,a[j],b[k],b[j],(na[j],nb[k],nb[j]))
   else:m.quad(mat,a[j],a[k],b[k],b[j])
 for i in range(1,len(rows[0])-1):
  m.tri(mat,rows[0][0],rows[0][i+1],rows[0][i]);m.tri(mat,rows[-1][0],rows[-1][i],rows[-1][i+1])
def shell_profile(L,W,top,z):
 k=abs(z)/(L/2);bend=min(1,max(0,(k-.72)/.28))
 return W*.5*(1-.19*bend**1.60),top-.145*bend**1.6
def car_shell(m,mat,L,W,base,top,wheelZ,r):
 z0,z1=-L/2,L/2
 zs=sorted(set([z0,z0+.07,z0+.18,z0+.34,z0+.54,z1-.54,z1-.34,z1-.18,z1-.07,z1]+[z for p in wheelZ for z in [p-r-.08,p-r,p-r*.72,p-r*.38,p,p+r*.38,p+r*.72,p+r,p+r+.08]]))
 rows=[]
 for z in zs:
  w,t=shell_profile(L,W,top,z);lower=base+.035
  for wz in wheelZ:
   d=abs(z-wz)
   if d<r+.047:lower=max(lower,r+sqrt(max(0,(r+.047)**2-d*d)))
  lower=min(lower,t-.105)
  # The sill turns inboard, the arch edge folds over each tyre, and the
  # fender rolls into a gently crowned bonnet instead of a flat bevelled box.
  cross=[(-w*.68,base),(w*.68,base),(w*.89,base+.035),(w*.975,lower),(w,lower+.028),
   (w*.996,t-.118),(w*.968,t-.058),(w*.908,t-.012),(w*.76,t+.014),(w*.40,t+.041),(0,t+.052),
   (-w*.40,t+.041),(-w*.76,t+.014),(-w*.908,t-.012),(-w*.968,t-.058),(-w*.996,t-.118),(-w,lower+.028),(-w*.975,lower),(-w*.89,base+.035)]
  rows.append([(x,y,z) for x,y in cross])
 section(m,mat,rows,True)
def roofskin(m,paint,ww,R,F,yr,camber=.097):
 # Stamped curved roof with thin drip edge; no rectangular lid.
 rows=[]
 for u,sw,crest in [(0,.985,.20),(.06,1,.69),(.22,1.005,.95),(.52,1.014,1),(.80,1,.90),(.95,.99,.56),(1,.976,.16)]:
  zz=R+(F-R)*u;w=ww*sw;rise=camber*crest
  xy=[(-w*.98,yr-.006),(w*.98,yr-.006),(w*1.018,yr+.005),(w*.98,yr+rise*.38),(w*.75,yr+rise*.79),(w*.33,yr+rise*.978),(0,yr+rise),(-w*.33,yr+rise*.978),(-w*.75,yr+rise*.79),(-w*.98,yr+rise*.38),(-w*1.018,yr+.005)]
  rows.append([(x,y,zz) for x,y in xy])
 section(m,paint,rows,True)
def cabin(m,paint,L,W,top,height,kind):
 # A hatchback has an upright rear hatch; an MPV's roof runs all the way
 # over the third row. These are distinct silhouettes, not stretched sedans.
 shapes={'Sedan':(-.36,.22,-.26,.075),'CityCab':(-.36,.22,-.26,.075),'Compact':(-.448,.235,-.38,.067),'TallHatch':(-.46,.26,-.423,.122),'SUV':(-.455,.225,-.412,.098),'PeopleCarrier':(-.468,.286,-.44,.145)}
 a,b,c,d=shapes[kind];w=W*.42;z0,z1,roofRear,roofFront=[k*L for k in [a,b,c,d]]
 y0=top-.025;yr=height-.10
 # side windows/roof, front and rear windscreens
 lower=[(-w,y0,z0),(w,y0,z0),(w,y0,z1),(-w,y0,z1)]
 high=[(-w*.84,yr,roofRear),(w*.84,yr,roofRear),(w*.84,yr,roofFront),(-w*.84,yr,roofFront)]
 for i in range(4):
  j=(i+1)%4;m.quad('glass',high[i],high[j],lower[j],lower[i])
 roofskin(m,paint,w*.845,roofRear,roofFront,yr)
 # Front windshield wiper parked against the glass, with the steering side
 # on the right. Mirror caps and car windows carry no third-party textures.
 for side in [-1,1]:
  z=lambda f:z1+(roofFront-z1)*f+.012
  y=lambda f:y0+(yr-y0)*f+.012
  m.tube('trim',(side*w*.62,y(.06),z(.06)),(side*w*.15,y(.105),z(.105)),.011,n=5)
 for s in [-1,1]:
  x=s*w;hx=s*w*.84
  pillars=[(z0,roofRear),((z0+z1)/2,(roofRear+roofFront)/2),(z1,roofFront)]
  if kind in ['SUV','PeopleCarrier']:pillars+=[(z0*.64+z1*.36,roofRear*.64+roofFront*.36)]
  for z,zr in pillars:
   m.tube(paint,(x,y0,z),(hx,yr,zr),.036,.029,5)
  m.tube('chrome',(x,y0,z0),(x,y0,z1),.023,n=5)
  m.tube('seam',(s*W*.489,top-.093,z0*.78),(s*W*.494,top-.08,z1*.80),.009,n=5)
  for z in [z0*.7,z1*.45]:
   m.box('chrome',s*(W/2+.006),top-.12,z,.018,.031,.14)
  m.tube('seam',(s*(W/2+.008),top-.03,(z0+z1)/2),(s*(W/2+.008),.43,(z0+z1)/2),.008,n=4)
  m.tube('trim',(s*w,top+.11,z1*.83),(s*(W/2+.105),top+.13,z1*.87),.034,n=6)
  m.sphere(paint,s*(W/2+.12),top+.14,z1*.88,.13,.075,.10,n=8,rows=4)
def details(m,paint,L,W,top,kind):
 z=L/2;w=W/2
 for sign in [-1,1]:
  # Integral lamps: the lens turns from the front/rear mask around the
  # fender. Every station follows the body section; it cannot hang in air.
  for side in [-1,1]:
   lens='headlamp' if sign>0 else 'tail'
   corners=[(w*.40,sign*(z+.010),top-.270,top-.200),(w*.65,sign*(z+.011),top-.260,top-.175),(w*.795,sign*(z+.009),top-.235,top-.158)]
   for back in [.055,.125,.23]:
    zz=sign*(z-back);ww,tt=shell_profile(L,W,top,zz);corners.append((ww+.012,zz,tt-.210,tt-.118))
   def strip(mat,steps):
    for A,B in zip(steps,steps[1:]):
     pts=[(side*A[0],A[2],A[1]),(side*A[0],A[3],A[1]),(side*B[0],B[3],B[1]),(side*B[0],B[2],B[1])]
     m.quad(mat,*(pts if side*sign<0 else pts[::-1]))
   strip(lens,corners)
   if sign>0:strip('signal',[(x+.001,zz,lo,lo+.027) for x,zz,lo,hi in corners[-3:]])
  # Tapered number plate mount and restrained grille, no real identity.
  m.box('plate',0,top-.355,sign*(z+.018),.29,.093,.018)
  row=[]
  for zz,fw in [(sign*(z-.055),.772),(sign*(z+.011),.73)]:
   row.append([(-w*fw,.268,zz),(w*fw,.268,zz),(w*(fw+.017),.344,zz),(w*fw,.365,zz),(-w*fw,.365,zz),(-w*(fw+.017),.344,zz)])
  section(m,'trim',row if sign>0 else row[::-1])
  if sign>0:
   m.quad('trim',(-w*.38,top-.277,z+.015),(w*.38,top-.277,z+.015),(w*.34,top-.160,z+.015),(-w*.34,top-.160,z+.015))
   for k in range(2):m.box('chrome',0,top-.249+k*.049,z+.020,W*.26,.010,.012)
   for ss in [-1,1]:
    for u in [.07,.25,.43]:
     zz=z-.20-u*L*.68;ww,tt=shell_profile(L,W,top,zz);m.tube('seam',(ss*ww*.65,tt+.034,zz),(ss*ww*.66,tt+.034,zz-min(.15,L*.028)),.005,n=4)
 for side in [-1,1]:
  m.tube('trim',(side*(w*.99),.41,-L*.18),(side*(w*.987),.395,L*.23),.016,n=5)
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
 m=mesh(kind+'_body');top={'Sedan':.90,'CityCab':.90,'Compact':.88,'TallHatch':.97,'SUV':1.15,'PeopleCarrier':1.15}[kind]
 car_shell(m,paint,L,W,.25,top,zs,r);cabin(m,paint,L,W,top,H,kind);details(m,paint,L,W,top,kind)
 # One wheel mesh shared across *all* wheel nodes of the same axle size.
 wheelname='SUV' if kind in ['SUV','PeopleCarrier'] else 'Sedan' if kind in ['Sedan','CityCab'] else 'Compact'
 wl=wheelset.get(wheelname)
 if not wl:wl=wheel(wheelname+'_wheel',r,.25 if wheelname=='SUV' else .2);wheelset[wheelname]=wl
 if kind=='CityCab':
  m.box('signal',0,H+.062,-.14,.35,.12,.20)
  for s in [-1,1]:
   m.box('signal',s*(W/2+.012),.695,0,.015,.038,L*.44)
   m.box('trim',s*(W/2+.017),.65,0,.012,.020,L*.44)
 if kind in ['TallHatch','PeopleCarrier']:
  for s in [-1,1]:
   m.tube('trim',(s*W*.3,H+.036,-L*.375),(s*W*.3,H+.036,L*.045),.034,n=6)
   for pos in [-.34,.022]:m.box('trim',s*W*.3,H+.024,L*pos,.086,.061,.12)
  if kind=='PeopleCarrier':
   for s in [-1,1]:m.box('chrome',s*(W/2+.006),.855,-L*.15,.025,.036,.49)
 roots.append((kind,m,[(wl,(s*(W/2-.08),r,z),f'{kind}_wheel_{i}_{s}') for i,z in enumerate(zs) for s in [-1,1]]))
wheelset={}
vehicle('Compact',3.62,1.65,1.48,.29,[-1.13,1.12],'CompactPaint')
vehicle('Sedan',4.52,1.83,1.44,.32,[-1.45,1.47],'SedanPaint')
vehicle('SUV',4.6,1.94,1.68,.36,[-1.43,1.46],'SUVPaint')
vehicle('TallHatch',3.62,1.65,1.65,.29,[-1.13,1.12],'CompactPaint')
vehicle('CityCab',4.52,1.83,1.44,.32,[-1.45,1.47],'SedanPaint')
vehicle('PeopleCarrier',4.60,1.94,1.85,.36,[-1.43,1.46],'SUVPaint')
# Short, original Indian-road light commercial carrier. Individual pressed
# cargo panels, tailgate hinge/latches, crossed windscreen wipers and mirrors.
m=mesh('GoodsCarrier_body');L,W=4.60,1.94;w,z=W/2,L/2;wz=[-1.43,1.46];r=.36
car_shell(m,'SUVPaint',L,W,.285,.79,wz,r)
# Rounded cab-over front over the steer axle; body faces +Z before mount.
def ring(width,lo,hi,zz):
 return [(-width*.90,lo,zz),(width*.90,lo,zz),(width,lo+.12,zz),(width,hi-.10,zz),(width*.88,hi,zz),(-width*.88,hi,zz),(-width,hi-.10,zz),(-width,lo+.12,zz)]
section(m,'SUVPaint',[ring(w*.94,.64,1.98,.28),ring(w*.96,.64,2.05,.48),ring(w*.94,.64,2.00,1.74),ring(w*.9,.67,1.26,2.16),ring(w*.83,.65,1.14,2.28)])
m.slope('glass',-w*.80,w*.80,1.93,1.333,1.787,2.127,.008)
for ss in [-1,1]:
 q=[(ss*w*.977,1.26,.52),(ss*w*.977,1.87,.52),(ss*w*.96,1.86,1.67),(ss*w*.926,1.36,1.99)]
 if ss<0:q=q[::-1]
 m.quad('glass',*q);m.box('trim',ss*w*.957,1.13,.61,.034,.045,.15)
 m.tube('trim',(ss*w*.93,1.52,1.63),(ss*(w+.09),1.50,1.68),.028,n=5)
 m.box('trim',ss*(w+.091),1.47,1.68,.085,.18,.10)
 m.tube('trim',(ss*w*.42,1.31,2.115),(ss*w*.71,1.47,2.047),.013,n=5)
 m.box('chrome',ss*w*.96,.69,1.06,.09,.10,.64)
 # Open cargo bed, on its own chassis, not a single solid painted cube.
 x=ss*w*.93;m.box('roof',x,1.29,-.995,.066,.77,2.46)
 for k in range(4):m.box('chrome',ss*(w*.965+.005),1.06+k*.135,-.995,.023,.029,2.42)
 for zz in [-2.18,-1.58,-.98,-.38,.18]:m.box('trim',ss*(w*.98),1.26,zz,.034,.78,.047)
 m.box('tail',ss*w*.78,.65,-z,.20,.14,.065);m.box('headlamp',ss*w*.64,.97,z,.34,.11,.054)
 m.box('signal',ss*w*.82,.84,z,.14,.06,.046)
m.box('trim',0,.875,-.995,W*.94,.09,2.49)
for zz in [-2.22,.218]:m.box('roof',0,1.29,zz,W*.91,.77,.075)
for ss in [-1,1]:m.box('trim',ss*w*.75,1.22,-2.274,.044,.49,.030)
m.box('plate',0,.61,-z-.025,.33,.115,.025);m.box('plate',0,.61,z+.025,.33,.115,.025);m.box('trim',0,.82,z,.62,.155,.032)
for k in range(3):m.box('chrome',0,.775+k*.044,z+.023,.54,.013,.015)
m.box('trim',0,.45,z-.015,W*.87,.16,.12)
roots.append(('GoodsCarrier',m,[(wheelset['SUV'],(ss*(W/2-.08),r,zz),f'GoodsCarrier_wheel_{i}_{ss}') for i,zz in enumerate(wz) for ss in [-1,1]]))
m=mesh('Bus_body');L=9.6;W=2.47;H=3.18;w=W/2;z=L/2;wz=[-2.72,3.0];r=.47
# Long rounded section silhouette; lower panel clears wheel arches.
car_shell(m,'BusPaint',L,W,.48,2.17,wz,r)
rows=[]
for zz,fw in [(-z,.87*w),(-z+.16,.96*w),(-z+.39,w),(z-.40,w),(z-.16,w*.96),(z,w*.87)]:
 rows.append(ring(fw,2.09,3.104,zz))
section(m,'BusPaint',rows,True)
roofskin(m,'roof',w*.965,-z+.09,z-.09,3.084,.136)
for s in [-1,1]:
 m.box('busstripe',s*(w+.012),1.23,0,.028,.16,L*.935)
 m.box('trim',s*(w+.008),2.52,-.04,.025,.88,L*.885)
 for i in range(7):
  zz=-3.72+i*1.20
  m.box('trim',s*(w+.012),2.53,zz,.024,.88,1.10)
  m.box('glass',s*(w+.028),2.53,zz,.020,.73,1.04)
  m.box('chrome',s*(w+.041),2.20,zz,.013,.017,1.03)
  m.box('trim',s*(w+.043),2.72,zz,.012,.024,1.02)
  if i%2==0:m.box('trim',s*(w+.045),2.80,zz,.010,.16,.018)
 for zz in [-2.72,3.0]:m.box('seam',s*(w+.035),1.0,zz,.025,.11,1.23)
# Bus doors and driver's mirrors.
m.box('trim',w+.02,1.53,3.53,.065,2.06,.77)
for zz in [3.35,3.70]:m.box('glass',w+.058,1.66,zz,.02,1.55,.30)
for sign in [-1,1]:
 m.box('trim',0,2.53,sign*(z+.008),W*.88,.90,.048)
 m.box('glass',0,2.52,sign*(z+.034),W*.79,.69,.012)
 if sign>0:
  m.box('trim',0,2.96,z+.017,W*.72,.12,.017)
  for side in [-1,1]:
   m.tube('trim',(side*w*.72,2.23,z+.046),(side*w*.10,2.34,z+.05),.014,n=5)
 m.box('trim',0,.60,sign*(z+.016),W*.81,.14,.054)
 m.box('plate',0,.82,sign*(z+.055),.38,.14,.025)
 for x in [-w*.72,w*.72]:m.box('headlamp' if sign==1 else 'tail',x,1.05,sign*(z+.06),.29,.21,.04)
 for s in [-1,1]:
  if sign>0:
   m.tube('trim',(s*w,2.83,sign*(z-.34)),(s*(w+.23),2.71,sign*(z-.13)),.035,n=6)
   m.box('trim',s*(w+.25),2.60,sign*(z-.13),.17,.34,.12)
wl=wheel('Bus_wheel',r,.31);roots.append(('Bus',m,[(wl,(s*(W/2-.12),r,zz),f'Bus_wheel_{i}_{s}') for i,zz in enumerate(wz) for s in [-1,1]]))
# Two original dimension-informed additions. All surface stations are ours,
# not traced from photographs or imported branded CAD. +Z is model front.
M('SportPaint','bd4b28',.30,.32);M('TempoPaint','d6d3b8',.39,.12)
def interp(stations,z):
 for a,b in zip(stations,stations[1:]):
  if z<=b[0]+1e-8:
   t=(z-a[0])/(b[0]-a[0]);return tuple(a[i]*(1-t)+b[i]*t for i in range(1,len(a)))
 return stations[-1][1:]
def sculpted_body(m,paint,stations,axles,r,base):
 # Lower sill and rounded fender arches share the longitudinal body station.
 zs=sorted(set([q[0] for q in stations]+[round(z+off*(r+.045),5) for z in axles for off in [-1,-.92,-.72,-.44,0,.44,.72,.92,1]]))
 rows=[]
 for z in zs:
  w,t=interp(stations,z);lower=base+.022
  for x in axles:
   d=abs(z-x)
   if d<r+.04:lower=max(lower,r+sqrt(max(0,(r+.04)**2-d*d)))
  lower=min(lower,t-.07)
  cross=[(-w*.75,base),(w*.75,base),(w*.9,base+.024),(w*.965,lower),(w,lower+.026),(w*.994,t-.090),(w*.973,t-.04),(w*.90,t),(w*.67,t+.024),(w*.30,t+.04),(0,t+.046),(-w*.30,t+.04),(-w*.67,t+.024),(-w*.90,t),(-w*.973,t-.04),(-w*.994,t-.090),(-w,lower+.026),(-w*.965,lower),(-w*.9,base+.024)]
  rows.append([(x,y,z) for x,y in cross])
 section(m,paint,rows,True)
def optical_loft(m,rows,material,cap='glass'):
 # Smooth neighbouring tangents across the shell, including material borders.
 normals=[]
 for i,row in enumerate(rows):
  rr=[];r0=rows[max(0,i-1)];r1=rows[min(len(rows)-1,i+1)]
  for j in range(len(row)):
   a=row[j-1];b=row[(j+1)%len(row)];u=[b[k]-a[k] for k in range(3)];v=[r1[j][k]-r0[j][k] for k in range(3)]
   n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];l=sqrt(sum(q*q for q in n)) or 1;rr.append(tuple(round(q/l*127)/127 for q in n))
  normals.append(rr)
 for i,(a,b) in enumerate(zip(rows,rows[1:])):
  for j in range(len(a)):
   k=(j+1)%len(a);mat=material(i,j);na,nb=normals[i],normals[i+1]
   m.tri(mat,a[j],a[k],b[k],(na[j],na[k],nb[k]));m.tri(mat,a[j],b[k],b[j],(na[j],nb[k],nb[j]))
 for i in range(1,len(rows[0])-1):
  m.tri(cap,rows[0][0],rows[0][i+1],rows[0][i]);m.tri(cap,rows[-1][0],rows[-1][i],rows[-1][i+1])
# SPORT COUPE: low sweeping bonnet, muscular haunches, two-seat canopy,
# sculpted intake and rear diffuser. Not a manufacturer's exact model.
m=mesh('SportCoupe_body');L,W,H=4.42,1.85,1.22;z=L/2;w=W/2;rr=.335;ax=[-1.31,1.39];paint='SportPaint'
S=[(-2.21,.74,.61),(-2.15,.82,.66),(-2.01,.897,.69),(-1.78,.91,.725),(-1.47,.925,.754),(-1.13,.918,.744),(-.80,.89,.72),(-.41,.845,.68),(.20,.833,.665),(.63,.854,.685),(1.04,.893,.72),(1.39,.925,.735),(1.65,.891,.686),(1.92,.824,.57),(2.10,.753,.51),(2.21,.67,.48)]
sculpted_body(m,paint,S,ax,rr,.135)
# Dome section. Separate wraparound glass and narrow original roof strip.
C=[(-1.32,.64,.737,.74),(-.97,.69,.75,.895),(-.62,.716,.737,1.10),(-.31,.716,.715,1.205),(.15,.706,.705,1.22),(.42,.687,.69,1.17),(.66,.665,.685,1.04),(.86,.637,.686,.84),(.97,.60,.692,.70)]
rows=[]
for zz,ww,lo,hi in C:
 rows.append([(-ww,lo,zz),(ww,lo,zz),(ww*.97,lo+(hi-lo)*.48,zz),(ww*.78,lo+(hi-lo)*.89,zz),(ww*.48,hi-.012,zz),(0,hi,zz),(-ww*.48,hi-.012,zz),(-ww*.78,lo+(hi-lo)*.89,zz),(-ww*.97,lo+(hi-lo)*.48,zz)])
optical_loft(m,rows,lambda i,k:paint if k in [3,4,5,6] and i in [2,3,4,5] else 'glass')
for s in [-1,1]:
 # Pillars naturally follow the cabin surface.
 for ix in [2,6]:
  row=rows[ix]; forpts=[row[1],row[2],row[3],row[4]] if s>0 else [row[0],row[8],row[7],row[6]]
  for a,b in zip(forpts,forpts[1:]):m.tube(paint,a,b,.017,n=5)
 # Side intake: a long cut-back lens follows the shoulder rather than a box.
 panel=[]
 for zz,lo,hi in [(-1.11,.46,.675),(-.95,.34,.687),(-.58,.295,.645),(-.30,.34,.575)]:
  ww,_=interp(S,zz);panel.append(((s*(ww+.008),lo,zz),(s*(ww+.008),hi,zz)))
 for a,b in zip(panel,panel[1:]):m.quad('trim',*( [a[0],a[1],b[1],b[0]] if s>0 else [a[1],a[0],b[0],b[1]]))
 for zz,h in [(-.97,.49),(-.83,.48),(-.69,.465)]:ww,_=interp(S,zz);m.tube('seam',(s*(ww+.014),h-.09,zz),(s*(ww+.014),h+.11,zz),.012,n=4)
 # Door edge, flush handle and anatomically mounted aero mirrors.
 for zz in [-.42,.62]:
  ww,tt=interp(S,zz);m.tube('seam',(s*(ww+.006),.27,zz),(s*(ww+.003),tt-.128,zz),.006,n=4)
 ww,_=interp(S,.49);m.tube('chrome',(s*(ww+.005),.60,.27),(s*(ww+.005),.60,.44),.011,n=5)
 m.tube('trim',(s*.663,.80,.66),(s*.905,.815,.71),.019,n=6);m.sphere(paint,s*.929,.83,.72,.073,.038,.073,n=10,rows=4)
 # Sculptural arrow-shaped front units follow the swept fender.
 lamp=[(.52,2.218,.367,.435),(.661,2.209,.368,.453),(.759,2.10,.412,.51),(.846,1.915,.475,.56),(.879,1.74,.548,.622)]
 for A,B in zip(lamp,lamp[1:]):
  p=[(s*A[0],A[2],A[1]),(s*A[0],A[3],A[1]),(s*B[0],B[3],B[1]),(s*B[0],B[2],B[1])]
  m.quad('headlamp',*(p if s<0 else p[::-1]))
 # Tail ribbon joins the rear haunch and rear bumper. Original lighting shape.
 for a,b in zip([(.20,-2.218,.50),(.51,-2.218,.52),(.73,-2.21,.535)],[(.51,-2.218,.52),(.73,-2.21,.535),(.84,-2.10,.58)]):
  m.quad('tail',(s*a[0],a[2],a[1]),(s*b[0],b[2],b[1]),(s*b[0],b[2]+.049,b[1]),(s*a[0],a[2]+.049,a[1]))
 # Low splitter & twin exhaust outlets.
 m.tube('chrome',(s*.32,.27,-2.09),(s*.32,.27,-2.227),.052,n=12)
 m.tube('trim',(s*.32,.27,-2.227),(s*.32,.27,-2.231),.036,n=12)
 m.box('trim',s*.46,.19,-2.12,.035,.105,.22)
m.prism('trim',[(-.62,.165),(.62,.165),(.565,.345),(-.565,.345)],2.198,2.228)
for x in [-.39,-.24,-.08,.08,.24,.39]:m.box('seam',x,.244,2.234,.018,.142,.012)
m.box('plate',0,.333,-2.232,.27,.08,.016)
# A low integrated rear lip, kept inside the vehicle's true length.
section(m,paint,[[(-.77,.688,-2.12),(.77,.688,-2.12),(.77,.717,-2.12),(-.77,.717,-2.12)],[(-.74,.705,-2.203),(.74,.705,-2.203),(.74,.748,-2.203),(-.74,.748,-2.203)]])
wl=wheel('SportCoupe_wheel',rr,.235);roots.append(('SportCoupe',m,[(wl,(s*.816,rr,zz),f'SportCoupe_wheel_{i}_{s}') for i,zz in enumerate(ax) for s in [-1,1]]))
# TEMPO: local 5.585m × 1.925m class, 3.35m wheelbase from public
# dimensional specifications; our smooth high-roof body and optical design.
m=mesh('Tempo_body');L,W,H=5.585,1.925,2.615;z=L/2;w=W/2;rr=.355;ax=[-1.65,1.70];paint='TempoPaint'
S=[(-z,.86,1.20),(-z+.10,.932,1.28),(-z+.32,w,1.36),(-1.65,w,1.37),(-.8,w,1.365),(.7,w,1.365),(1.7,w,1.30),(2.03,.95,1.23),(2.37,.94,1.07),(2.60,.89,.98),(z,.80,.93)]
sculpted_body(m,paint,S,ax,rr,.23)
def van_ring(ww,lo,hi,zz):
 return [(-ww*.93,lo,zz),(ww*.93,lo,zz),(ww,lo+.09,zz),(ww,hi-.275,zz),(ww*.965,hi-.155,zz),(ww*.89,hi-.055,zz),(ww*.68,hi+.008,zz),(ww*.30,hi+.041,zz),(0,hi+.047,zz),(-ww*.30,hi+.041,zz),(-ww*.68,hi+.008,zz),(-ww*.89,hi-.055,zz),(-ww*.965,hi-.155,zz),(-ww,hi-.275,zz),(-ww,lo+.09,zz)]
V=[(-2.78,.858,1.24,2.48),(-2.66,.927,1.26,2.55),(-2.42,.955,1.29,2.564),(-1.8,.955,1.30,2.568),(-.65,.955,1.30,2.568),(.65,.955,1.30,2.568),(1.27,.948,1.28,2.54),(1.57,.932,1.26,2.475),(1.80,.904,1.22,2.31),(2.05,.879,1.16,1.98),(2.35,.86,1.075,1.39)]
vanRows=[van_ring(ww,lo-.042,hi,zz) for zz,ww,lo,hi in V]
optical_loft(m,vanRows,lambda i,k:'glass' if i>=7 and 5<=k<=10 else paint,paint)
# A front windshield on the actual curved cab, mapped to exact loft surface.
# Individual side panes above pressed panels, plus rear split glass.
def glass_side(s,z0,z1,y0,y1):
 pts=[(z0+.06,y0),(z1-.06,y0),(z1,y0+.06),(z1,y1-.065),(z1-.065,y1),(z0+.065,y1),(z0,y1-.065),(z0,y0+.06)]
 def coord(zz,yy):
  ww,lo,hi=interp(V,zz)
  if yy>hi-.275:
   f=min(1,(yy-(hi-.275))/.12);ww*=1-.035*f
  return (s*(ww+.012),yy,zz)
 q=[coord(zz,yy) for zz,yy in pts]
 if s>0:q=q[::-1]
 for i in range(1,len(q)-1):m.tri('glass',q[0],q[i],q[i+1])
 for a,b in zip(q,q[1:]+q[:1]):m.tube('trim',a,b,.020,n=5)
 for f in [.40,.60]:
  yy=y0+(y1-y0)*f;m.tube('chrome',coord(z0+.055,yy),coord(z1-.055,yy),.008,n=4)
for s in [-1,1]:
 for a,b in [(-2.44,-1.52),(-1.39,-.43),(-.30,.66),(.80,1.55)]:glass_side(s,a,b,1.51,2.19)
 # Tall forward door window follows the swept cab nose, avoids the roof.
 glass_side(s,1.67,2.045,1.43,1.89)
 for a,b in [(-2.5,-1.54),(-1.39,.70),(.84,1.82)]:
  m.tube('seam',(s*.964,1.438,a),(s*.964,1.438,b),.009,n=4)
 # Door seams, recessed handles, running rail and left-side step.
 for zz in [-2.54,-1.45,.74,1.55]:
  ww,_=interp(S,zz);m.tube('seam',(s*(ww+.004),.46,zz),(s*(ww+.004),1.30,zz),.009,n=4)
 m.box('chrome',s*.974,1.34,.66,.025,.034,.19);m.box('chrome',s*.968,1.34,1.40,.025,.034,.17)
 m.box('busstripe',s*.969,1.20,-.29,.020,.12,4.15);m.box('seam',s*.970,.69,-.36,.016,.033,3.86)
 m.tube('trim',(s*.9,1.92,1.98),(s*1.081,1.98,2.05),.027,n=6)
 m.sphere('trim',s*1.087,1.935,2.07,.086,.154,.071,n=10,rows=5)
 m.box('chrome',s*1.087,1.939,2.002,.135,.232,.02)
 # Optical units conform to the curved bumper; no logos or real plates.
 q=[(s*.475,.758,z+.010),(s*.706,.758,z+.010),(s*.706,.882,z+.010),(s*.475,.890,z+.010)]
 m.quad('headlamp',*(q if s>0 else q[::-1]))
 q=[(s*.786,.77,z-.010),(s*.786,.89,z-.010),(s*.875,.940,z-.177),(s*.875,.82,z-.177)]
 m.quad('headlamp',*(q if s>0 else q[::-1]))
 m.box('signal',s*.727,.73,z+.005,.16,.045,.024)
 m.box('tail',s*.773,1.017,-z-.014,.155,.31,.035);m.box('signal',s*.773,.86,-z-.022,.145,.08,.025)
 for zz in [-2.38,2.25]:m.box('trim',s*.79,.41,zz,.09,.06,.14)
# Wipers sit against interpolated direct-glazing triangles. The windshield
# itself is part of the body loft, so no overlay z-fighting or hood pokethrough.
def screenpoint(x,z):
 ww,lo,hi=interp(V,z);row=van_ring(ww,lo-.042,hi,z)
 upper=sorted(row[5:12],key=lambda p:p[0]);y=upper[0][1]
 for a,b in zip(upper,upper[1:]):
  if a[0]-.001<=x<=b[0]+.001:y=a[1]+(b[1]-a[1])*(x-a[0])/max(.001,b[0]-a[0]);break
 return (x,y+.019,z+.009)
for s in [-1,1]:m.tube('trim',screenpoint(s*.62,2.27),screenpoint(s*.16,2.20),.014,n=6)
for s in [-1,1]:m.box('glass',s*.416,1.87,-2.797,.755,.76,.022)
m.box('trim',0,1.81,-2.81,.026,.87,.025);m.box('plate',0,.76,-2.811,.32,.098,.022)
m.box('trim',0,.63,z+.003,1.56,.19,.072);m.box('trim',0,.86,z+.02,.84,.20,.028);m.box('plate',0,.60,z+.044,.30,.09,.018)
for i in range(3):m.box('chrome',0,.801+i*.047,z+.039,.74,.011,.015)
m.box('trim',0,.55,-z-.014,1.52,.125,.06)
m.box('trim',-.984,.365,-.12,.13,.09,1.23)
wl=wheel('Tempo_wheel',rr,.215);roots.append(('Tempo',m,[(wl,(s*.825,rr,zz),f'Tempo_wheel_{i}_{s}') for i,zz in enumerate(ax) for s in [-1,1]]))

# Batch by the three visible optical surfaces, with linear vertex colour for
# trim, indicators, lamps, hubs and rubber. Four independently rotating wheels
# now cost four batches, not 4 × number of original rim/tyre finishes.
mats_orig={name:materials[i]['pbrMetallicRoughness']['baseColorFactor'][:3] for name,i in mats.items()}
mats.clear();materials.clear()
for t in [('FleetPaint','ffffff',.37,.24),('FixedFinish','ffffff',.60,.13),('DeepGlazing','ffffff',.21,.26)]:M(*t)
# Export indexed geometry; normalized RGBA is stored in 4 bytes per vertex.
buf=bytearray();views=[];accessors=[];meshes=[];nodes=[]
def acc(data,typ,ct,target,mins=None,maxs=None):
 buf.extend(b'\0'*((-len(buf))%4));off=len(buf);count=len(data)//({'VEC3':3,'VEC4':4}.get(typ,1));step=None
 if typ=='VEC3' and ct in (5122,5120):
  # Vertex stride in glTF must be four-byte aligned; pad each xyz sample.
  data=[v for i in range(0,len(data),3) for v in [*data[i:i+3],0]];step=8 if ct==5122 else 4
 a=array({5126:'f',5123:'H',5122:'h',5121:'B',5120:'b',5125:'I'}[ct],data);buf.extend(a.tobytes())
 view={'buffer':0,'byteOffset':off,'byteLength':len(a)*a.itemsize,'target':target}
 if step:view['byteStride']=step
 views.append(view);d={'bufferView':len(views)-1,'componentType':ct,'count':count,'type':typ}
 if ct in (5121,5120):d['normalized']=True
 if mins is not None:d.update(min=mins,max=maxs)
 accessors.append(d);return len(accessors)-1
for m in models:
 prim=[]
 streams={}
 for source,(p,n,idx,_) in m.parts.items():
  if not idx:continue
  batch='FleetPaint' if source.endswith('Paint') else 'DeepGlazing' if source=='glass' else 'FixedFinish'
  pp,nn,ii,cc=streams.setdefault(batch,([],[],[],[]));base=len(pp)//3;pp.extend(p);nn.extend(n);ii.extend(base+j for j in idx)
  rgb=[255,255,255] if batch=='FleetPaint' else [round(v*255) for v in mats_orig[source]]
  if source=='glass':
   mn=min(p[1::3]);hi=max(p[1::3]);span=max(.1,hi-mn)
   for yy in p[1::3]:
    f=min(1,max(0,(yy-mn)/span))
    cc.extend([min(255,round(v*(.74+.88*f))) for v in rgb]+[255])
  else:cc.extend((rgb+[255])*(len(p)//3))
 for batch,(p,n,idx,c) in streams.items():
  p=[round(v*5000) for v in p];n=[min(127,max(-127,round(v*127))) for v in n]
  mn=[min(p[i::3]) for i in range(3)];mx=[max(p[i::3]) for i in range(3)]
  attrs={'POSITION':acc(p,'VEC3',5122,34962,mn,mx),'NORMAL':acc(n,'VEC3',5120,34962)}
  if batch!='FleetPaint':attrs['COLOR_0']=acc(c,'VEC4',5121,34962)
  prim.append({'attributes':attrs,'indices':acc(idx,'SCALAR',5123,34963,[min(idx)],[max(idx)]),'material':mats[batch]})
 meshes.append({'name':m.name,'primitives':prim})
sceneRoots=[]
for name,m,wheels in roots:
 r=len(nodes);sceneRoots.append(r);node={'name':name,'children':[r+1]};nodes.append(node)
 # Geometry local coordinates are signed integers in 0.2mm units. Use
 # child scale, leaving all axle translations/rotations in actual metres.
 nodes.append({'name':name+'_panels','mesh':models.index(m),'scale':[.0002]*3})
 for wh,pos,nm in wheels:
  i=len(nodes);node['children'].append(i);nodes.append({'name':nm,'translation':pos,'children':[i+1]})
  nodes.append({'name':'rolling tyre','mesh':models.index(wh),'scale':[.0002]*3})
buf.extend(b'\0'*((-len(buf))%4));doc={'asset':{'version':'2.0','generator':'Original unbranded Gurzant portfolio fleet kit','copyright':'Original procedural geometry authored for Gurzant Singh portfolio; no third-party models or assets.'},'extensionsUsed':['KHR_mesh_quantization'],'extensionsRequired':['KHR_mesh_quantization'],'scene':0,'scenes':[{'nodes':sceneRoots}],'nodes':nodes,'meshes':meshes,'materials':materials,'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accessors}
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4)
(ROOT/'generic-fleet.glb').write_bytes(struct.pack('<4sII',b'glTF',2,len(j)+len(buf)+28)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print('Fleet',len(roots),'models; triangles',sum(sum(len(x[2])//3 for x in m.parts.values()) for m in models),'size',(ROOT/'generic-fleet.glb').stat().st_size)
# Deterministic transport for modern browsers; raw GLB remains available for
# editors, exports and browsers without the gunzip streaming API.
import gzip
(ROOT/'generic-fleet.glb.gz').write_bytes(gzip.compress((ROOT/'generic-fleet.glb').read_bytes(),compresslevel=9,mtime=0))
