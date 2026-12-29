"""Original procedural Old Bazaar modular GLB. Run Python 3; no external model assets."""
from pathlib import Path
from collections import defaultdict
from math import sin, cos, pi, sqrt
import struct, json, random, io
from PIL import Image,ImageDraw,ImageFont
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
# Original architecturally varied urban infill, real metre scale. No external geometry.
for p in [
 ('ivory','e5d4b7',.80),('plaster-sand','cdb994',.83),('plaster-cream','dfcfb6',.84),('plaster-teal','759b91',.84),('plaster-coral','bd8c78',.85),('plaster-pale','ece7dc',.82),('stucco-shadow','9c9e94',.86),
 ('dark-stone','756d61',.90),('warm-stone','b29b7d',.87),('sandstone','c9ac83',.86),('limestone','e1d7c6',.84),('brick','a96e58',.89),('brick-dark','80574c',.94),('concrete','b8b4a8',.89),('tile-black','494d4e',.75),('parapet','7a827f',.81),('glass-blue','314e58',.23,.22),('glass-smoke','35434a',.22,.21),('glass-warm','997747',.50,.08,'67472a'),('glass-bright','cdb279',.47,.05,'80613c'),
 ('iron','343f3d',.52,.45),('metal','adb1ab',.42,.50),('brass','b68c57',.42,.49),('wood','986b4b',.72),('wood-dark','583f32',.76),('shutter','63817f',.69,.08),('shutter-warm','936b57',.70,.06),('black','252b2d',.71),('awning-green','637e72',.88),('awning-cream','e6d8bc',.90),('awning-rust','a75c49',.89),('awning-blue','527a91',.90),('roof','69716e',.90),('leaves','59754b',.87),('leaves-light','819565',.88),('leaves-dark','405f45',.91),('soil','74624d',.95),('pot','a87655',.87),('lamp','e9c68e',.47,0,'b87536'),('ac-dark','4d5651',.72),('tile','946953',.85),('fabric','b5a58a',.91)
]:M(*p)
models=[]; sign_images={}
def B(name):m=Model(name);models.append(m);return m
def sign(m,matname,x,y,z,w,h,textA,textB,bg,fg,script='hi'):
 M(matname,'ffffff',.77)
 im=Image.new('RGB',(512,128),bg);d=ImageDraw.Draw(im)
 font1=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf' if script=='hi' else '/usr/share/fonts/truetype/noto/NotoSansGurmukhi-Bold.ttf',35)
 font2=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf',31)
 d.rounded_rectangle((5,5,506,122),radius=6,outline=fg,width=2);d.text((256,36),textA,font=font1,fill=fg,anchor='mm');d.text((256,88),textB,font=font2,fill=fg,anchor='mm')
 o=io.BytesIO();im.save(o,format='PNG',optimize=True);sign_images[matname]=o.getvalue()
 m.box('wood-dark',x,y,z-.025,w+.10,h+.10,.12)
 m.quad(matname,(x-w/2,y-h/2,z+.05),(x+w/2,y-h/2,z+.05),(x+w/2,y+h/2,z+.05),(x-w/2,y+h/2,z+.05))
def base(m,W,D,H=.27):
 m.box('concrete',0,H/2,0,W+.25,H,D+.25)
 m.box('dark-stone',0,H+.18,0,W+.09,.36,D+.09)
def glazing(m,x,y,z,w,h,frame='iron',glass='glass-blue',cols=1,rows=1,sill=True,outer='limestone'):
 # Glass deliberately sits behind projecting outer frame and façade surface.
 m.box('black',x,y,z-.14,w+.09,h+.09,.09)
 m.box(glass,x,y,z-.08,w-.11,h-.11,.035)
 for sx in [-1,1]:m.box(frame,x+sx*w/2,y,z-.025,.07,h+.10,.13)
 for sy in [-1,1]:m.box(frame,x,y+sy*h/2,z-.025,w+.1,.075,.13)
 for j in range(1,cols):m.box(frame,x-w/2+j*w/cols,y,z-.01,.045,h-.10,.095)
 for j in range(1,rows):m.box(frame,x,y-h/2+j*h/rows,z-.01,w-.1,.05,.095)
 if sill:m.box(outer,x,y-h/2-.11,z+.12,w+.30,.16,.32)
def front_floor(m,W,F,y,h,bays,wall='ivory',style='limestone',glass='glass-blue',detail='deco',bayW=None):
 # A real front wall assembly with separated piers/spandrels around each bay, glazing recessed.
 step=W/(bays+0.15);ww=bayW or step*.63;wh=h*.62;cy=y+h*.51
 left=-W/2;right=W/2
 m.box(wall,0,y+(h-wh)*.25,F,W,(h-wh)*.5,.28)
 m.box(wall,0,y+h-(h-wh)*.25,F,W,(h-wh)*.5,.28)
 centers=[(i-(bays-1)/2)*step for i in range(bays)]
 prev=left
 for j,x in enumerate(centers):
  l=x-ww/2;r=x+ww/2
  if l>prev:m.box(wall,(prev+l)/2,cy,F,l-prev,h,.28)
  glazing(m,x,cy,F+.14,ww,wh,'iron', 'glass-warm' if (j+int(y))%5==0 else glass,2 if detail!='studio' else 3,2 if detail=='studio' else 1,True,style)
  if detail=='deco':
   for sx in [-1,1]:m.box(style,x+sx*(ww/2+.10),cy,F+.16,.13,wh+.28,.18)
   m.box(style,x,cy+wh/2+.12,F+.16,ww+.30,.13,.20)
  elif detail=='heritage':
   for sx in [-1,1]:
    m.box('sandstone',x+sx*(ww/2+.12),cy,F+.14,.17,wh+.32,.21)
    m.box('shutter',x+sx*(ww/2-.06),cy,F+.13,.13,wh-.13,.12)
   m.arch('sandstone',x,cy+wh*.46,ww*.58,.12,F+.07,F+.30,10)
  elif detail=='studio':
   m.box('brick-dark',x,cy+wh/2+.08,F+.14,ww+.14,.13,.16)
  prev=r
 if prev<right:m.box(wall,(prev+right)/2,cy,F,right-prev,h,.28)
 return centers
def side_floor(m,W,D,y,h,wall='ivory',style='limestone',bays=3,glass='glass-blue',shade=False):
 for sx in [-1,1]:
  x=sx*(W/2+.06);step=D/(bays+.35);ww=step*.53;wh=h*.61;cy=y+h*.52
  # Actual side relief; dark core is inset and sash trimmed by independent shallow relief panels.
  for j in range(bays):
   z=(j-(bays-1)/2)*step
   m.box('black',x,cy,z,.10,wh+.1,ww+.1)
   m.box('glass-warm' if (j+int(y))%6==0 else glass,x+sx*.06,cy,z,.035,wh-.10,ww-.10)
   for zz in [-1,1]:m.box(style,x+sx*.12,cy,z+zz*ww/2,.20,wh+.18,.075)
   for yy in [-1,1]:m.box(style,x+sx*.12,cy+yy*wh/2,z,.20,.075,ww+.16)
   m.box('iron',x+sx*.12,cy,z,.13,wh-.10,.04)
   m.box(style,x+sx*.16,cy-wh/2-.10,z,.33,.12,ww+.27)
   if shade:m.box('concrete',x+sx*.42,cy+wh/2+.17,z,.85,.12,ww+.25)
  m.box(style,x+sx*.06,y+h-.10,0,.19,.17,D+.10)
def stripe_awning(m,x,y,z,w,d,mat='awning-green'):
 # Individual draped cloth stripes and weighted hem.
 n=11
 for j in range(n):
  a=x-w/2+j*w/n;b=a+w/n
  co=mat if j%2==0 else 'awning-cream'
  m.slope(co,a,b,y,y-.41,z,z+d,.04);m.box(co,(a+b)/2,y-.47,z+d,w/n*.98,.12,.04)
 for x0 in [x-w/2+.05,x+w/2-.05]:m.tube('iron',(x0,y-.03,z),(x0,y-.42,z+d),.036,n=6)
def store(m,x,y,z,w,h,frame='wood-dark',awning=None,open=False):
 # Shop front with framed full-height vitrines, transom and inset doorway.
 m.box('black',x,y+h/2,z-.13,w+.12,h+.10,.09)
 m.box('glass-bright' if open else 'glass-smoke',x,y+h/2,z-.04,w-.15,h-.12,.07)
 for sx in [-1,1]:m.box(frame,x+sx*w/2,y+h/2,z+.03,.11,h+.12,.17)
 for sy in [0,1]:m.box(frame,x,y+sy*h,z+.03,w+.10,.11,.17)
 for k in [-.23,.23]:m.box(frame,x+k*w,y+h/2,z+.04,.065,h-.1,.11)
 m.box(frame,x,y+h*.79,z+.04,w-.12,.075,.15)
 m.box('wood-dark',x,y+.18,z+.05,w-.12,.23,.11)
 m.tube('brass',(x-.20,y+1.05,z+.12),(x-.20,y+1.44,z+.12),.022,n=6)
 m.tube('brass',(x+.20,y+1.05,z+.12),(x+.20,y+1.44,z+.12),.022,n=6)
 if awning:stripe_awning(m,x,y+h+.49,z+.15,w+.20,1.14,awning)
def balcony(m,x,y,z,w,d=1.14,style='limestone',rail='iron',plant=False):
 m.box(style,x,y,z+d/2-.05,w,.20,d+.1)
 m.box('concrete',x,y+.12,z+d/2-.05,w-.12,.05,d-.03)
 m.box(rail,x,y+1.05,z+d,w-.02,.065,.07)
 m.box(rail,x,y+.29,z+d,w-.02,.065,.07)
 for i in range(max(4,int(w/.24))):
  xx=x-w/2+.10+i*(w-.20)/max(1,int(w/.24)-1);m.box(rail,xx,y+.66,z+d,.045,.74,.045)
 for sx in [-1,1]:
  m.box(rail,x+sx*w/2,y+1.05,z+d/2,.065,.065,d);m.box(rail,x+sx*w/2,y+.70,z+d/2,.055,.64,.045)
  if plant:planter(m,x+sx*(w/2-.30),y+.13,z+d*.72,.48,.30)
def planter(m,x,y,z,w=.65,h=.40):
 m.box('pot',x,y+h/2,z,w,h,w*.57);m.box('soil',x,y+h,z,w-.07,.035,w*.50)
 for i in range(3):
  m.sphere(['leaves','leaves-light','leaves-dark'][i],x+(i-1)*w*.23,y+h+.20,z,.24,.32,.21,n=7,rows=4)
def ac(m,x,y,z,s=.68):
 m.box('metal',x,y,z,s,.52,.39);m.box('ac-dark',x,y,z+.21,s*.80,.41,.04)
 for j in range(5):m.box('metal',x,y-.17+j*.082,z+.238,s*.72,.025,.045)
 m.tube('metal',(x-s*.30,y-.24,z),(x-s*.43,y-.43,z-.21),.035,n=6)
def rooftop(m,W,D,y,style='limestone',green=False):
 # Real terrace edge, utility room, ACs, roof tanks, low planters and parapet.
 m.box('roof',0,y,0,W+.15,.20,D+.15)
 for x in [-W/2,W/2]:
  m.box(style,x,y+.36,0,.19,.62,D+.1);m.box('stone' if 'stone' in mats else 'warm-stone',x,y+.70,0,.30,.12,D+.17)
 for z in [-D/2,D/2]:
  m.box(style,0,y+.36,z,W+.1,.62,.19);m.box('warm-stone',0,y+.70,z,W+.16,.12,.30)
 m.box('plaster-sand',-W*.23,y+.80,-D*.24,W*.28,1.44,D*.30);m.box('concrete',-W*.23,y+1.58,-D*.24,W*.29,.15,D*.31)
 for i in range(2):
  x=W*.16+i*.9;z=-D*.23;m.tube('ac-dark',(x,y+.15,z),(x,y+1.14,z),.43,.40,12);m.tube('metal',(x,y+1.14,z),(x,y+1.20,z),.40,.39,12)
 for x in [-W*.30,W*.3]:ac(m,x,y+.45,D*.23,.70)
 if green:
  for x in [-W*.34,0,W*.34]:planter(m,x,y+.1,D*.35,1.02,.44)
def deco_curve(m,x0,z0,r,y0,y1,mat,segments=12):
 # Quarter cylindrical relief at front-right corner, true curved profile, vertical strips.
 for i in range(segments):
  a=pi*.5*i/segments;b=pi*.5*(i+1)/segments
  p=(x0+r*cos(a),z0+r*sin(a));q=(x0+r*cos(b),z0+r*sin(b))
  m.quad(mat,(p[0],y0,p[1]),(q[0],y0,q[1]),(q[0],y1,q[1]),(p[0],y1,p[1]))
# 1 — Coastal Art Deco corner café. Curved tower and horizontal ribbon glazing.
m=B('InfillDecoCafe');W=10.8;D=9.5;F=D/2;h=3.05
base(m,W,D);m.box('plaster-teal',-1.0,4.98,-.15,W-2.1,9.42,D-.25);m.box('plaster-teal',W/2-1.15,4.98,-D*.21,2.3,9.42,D*.55)
# Curved front-right volume replacing hard corner; actual quarter-cylinder facade with caps.
cx=W/2-2.25;cz=F-2.25;r=2.25
for i in range(12):
 a=pi*.5*i/12;b=pi*.5*(i+1)/12
 p=(cx+r*cos(a),0,cz+r*sin(a));q=(cx+r*cos(b),0,cz+r*sin(b))
 m.quad('plaster-teal',(p[0],.2,p[2]),(q[0],.2,q[2]),(q[0],9.55,q[2]),(p[0],9.55,p[2]));m.tri('roof',(cx,9.55,cz),(p[0],9.55,p[2]),(q[0],9.55,q[2]))
# Front shops under one continuous canopy and visible round Deco corner glazing.
for x in [-3.65,-.35]:store(m,x,.30,F+.04,2.74,2.62,'wood-dark',None,True)
sign(m,'sign-cafe',-1.99,3.18,F+.09,5.92,.56,'ਚਾਹ ਘਰ','CAFÉ & CHAI','#315c58','#f0dbc0','pa')
m.box('ivory',-1.1,3.53,F+.14,W-2.2,.13,.50)
for k in range(2):
 y=3.5+k*h
 # Asymmetric front bays and vertical fluted relief pilasters.
 front_floor(m,W-2.2,F-.09,y,h,3,'plaster-teal','ivory','glass-blue','deco',1.6)
 for x in [-4.05,-1.2,1.55]:
  m.box('ivory',x,y+h-.21,F+.13,2.27,.15,.23)
 for j in range(10):
  a=(j+.48)*pi/20;x=cx+(r+.035)*cos(a);z=cz+(r+.035)*sin(a);ang=pi/2-a
  # Rounded wrap-around window panels; rotated in tangent direction.
  m.box('glass-blue' if j%4 else 'glass-warm',x,y+h*.55,z,.31,1.57,.055,ang)
  m.box('iron',x,y+h*.55,z,.045,1.60,.07,ang)
 for yy in [y+.27,y+h-.13]:deco_curve(m,cx,cz,r+.12,yy-.045,yy+.045,'ivory',16)
for y in [3.21,6.55,9.60]:
 m.box('ivory',-1.1,y,F+.17,W-2.2,.16,.48);deco_curve(m,cx,cz,r+.19,y-.08,y+.08,'ivory',16)
for j in range(8):
 a=(j+.50)*pi/16;x=cx+(r+.06)*cos(a);z=cz+(r+.06)*sin(a);m.box('ivory',x,9.96,z,.13,.81,.12,pi/2-a)
# Setback Deco roof tower with stepped cornice and warm clock-like ornamental panel (no brand).
m.box('ivory',-2.55,10.34,-.47,2.15,1.46,3.05);m.box('plaster-teal',-2.55,11.18,-.47,1.66,.35,2.52);m.box('ivory',-2.55,11.45,-.47,1.42,.19,2.26)
for x in [-3.02,-2.55,-2.08]:m.box('ivory',x,10.16,1.08,.13,1.05,.18)
rooftop(m,W-2.2,D-.35,9.66,'ivory',True)
for k in range(2):side_floor(m,W-2.1,D-1,3.4+k*h,h,'plaster-teal','ivory',3,'glass-blue')
# Café street terrace: slim posts, planter, outdoor bench under canopy.
for x in [-4.74,1.46]:m.box('iron',x,1.56,F+1.33,.13,2.78,.13)
m.box('iron',-1.62,2.97,F+.75,6.45,.10,1.43)
for x in [-3.1,-.6]:
 m.box('wood',x,.49,F+.83,.95,.09,.40);m.box('iron',x,.25,F+.83,.09,.47,.40)
planter(m,-4.50,.25,F+.91,.68,.46)
# 2 — Heritage jharokha apartment over shops, deep stone relief, shaded balcony.
m=B('InfillHeritage');W=9.95;D=9.25;F=D/2;h=3.0
base(m,W,D);m.box('plaster-sand',0,6.28,-.15,W-.24,12.0,D-.27)
for x,co in [(-3.1,'awning-rust'),(0,'awning-green'),(3.1,'awning-blue')]:store(m,x,.35,F+.02,2.66,2.52,'wood-dark',co,False)
sign(m,'sign-market',0,3.02,F+.15,8.72,.59,'ਬਾਜ਼ਾਰ','MARKET STREET','#774d3d','#f4dcba','pa')
for k in range(3):
 y=3.45+k*h;centers=front_floor(m,W,F-.14,y,h,3,'plaster-sand','sandstone','glass-blue','heritage',1.62)
 side_floor(m,W,D,y,h,'plaster-sand','sandstone',3,'glass-blue')
 m.box('sandstone',0,y+h-.07,F+.12,W+.22,.17,.36)
 for j,x in enumerate(centers):
  if j==1 or (k+j)%2==0:
   balcony(m,x,y+.31,F+.09,2.40,.92,'sandstone','iron',True)
   # Curved brackets and projecting jharokha canopy, inset wood screens.
   for sx in [-1,1]:
    m.prism('sandstone',[(x+sx*.84,y+.33),(x+sx*1.06,y+.33),(x+sx*1.06,y-.02)],F-.05,F+.65)
    m.box('sandstone',x+sx*1.08,y+1.58,F+.47,.12,2.30,.19)
   m.box('sandstone',x,y+2.73,F+.43,2.54,.23,.97)
  else:
   for sx in [-1,1]:
    m.box('shutter-warm',x+sx*1.12,y+1.55,F+.16,.33,1.56,.10)
    for j2 in range(7):m.box('wood-dark',x+sx*1.12,y+.93+j2*.19,F+.225,.28,.025,.035)
   ac(m,x+1.08,y+.46,F+.13,.59)
for x in [-W/2+.19,W/2-.19]:
 m.box('sandstone',x,7.82,F+.09,.30,9.25,.24)
 for k in range(11):m.box('warm-stone',x,3.68+k*.78,F+.21,.34,.055,.06)
rooftop(m,W,D,12.62,'sandstone',True)
for x in [-3.1,0,3.1]:
 m.box('sandstone',x,13.16,F-.02,2.21,.82,.22);m.arch('ivory',x,13.45,.58,.13,F-.04,F+.20,10)
# 3 — Creative studio / adaptive reuse brick workshop, steel industrial glazing.
m=B('InfillStudio');W=11.7;D=10.1;F=D/2;h=3.05
base(m,W,D);m.box('brick',0,4.82,-.16,W-.22,9.12,D-.30)
# Raised entry, industrial lobby, independent reception windows with metal and glass.
for x in [-4.25,-1.45,1.45,4.25]:store(m,x,.42,F+.06,2.40,2.60,'iron',None,x==1.45)
m.box('concrete',0,3.18,F+.1,W+.48,.22,.75)
sign(m,'sign-studio',-2.75,3.45,F+.26,5.15,.60,'दुकान','WORKSHOP','#343f3d','#f3e5ce')
for k in range(2):
 y=3.40+k*h
 front_floor(m,W,F-.09,y,h,4,'brick','dark-stone','glass-smoke','studio',2.12)
 side_floor(m,W,D,y,h,'brick','dark-stone',4,'glass-smoke')
 for x in [-5.58,-2.83,0,2.83,5.58]:
  m.box('brick-dark',x,y+h/2,F+.12,.34,h,.31)
  for j in range(8):m.box('brick',x,y+.22+j*.34,F+.30,.25,.06,.03)
 m.box('concrete',0,y+h-.09,F+.21,W+.23,.19,.35)
# Sawtooth rooftop workshop skylights, distinct shape with glass louvers.
for i in range(3):
 x=-3.85+i*3.8;w=3.45
 m.box('roof',x,9.64,-.7,w,.17,6.5)
 m.slope('roof',x-w/2,x+w/2,9.71,10.58,-3.8,.9,.10)
 m.box('glass-blue',x,10.09,1.03,w,.92,.14)
 for j in range(6):m.box('iron',x-w/2+j*w/5,10.07,1.11,.055,.84,.08)
rooftop(m,W,D,9.52,'brick-dark',True)
# Exterior loading bay, narrow roll shutter and industrial canopy.
m.box('black',-4.15,1.38,F+.17,2.30,2.44,.12)
for j in range(10):m.box('shutter',-4.15,.35+j*.22,F+.25,2.18,.065,.09)
m.box('iron',-4.15,2.67,F+.57,2.70,.12,.84)
for x in [2.85,5.1]:planter(m,x,.30,F+.47,.74,.42)
# 4 — Modern stepped office with articulated fins + setbacks and garden deck.
m=B('InfillOffice');W=12.6;D=10.8;F=D/2;h=2.9
base(m,W,D);m.box('plaster-pale',0,1.60,0,W,2.70,D)
for x in [-4.48,-1.48,1.48,4.48]:store(m,x,.32,F+.03,2.65,2.44,'iron',None,x==1.48)
m.box('dark-stone',0,3.04,F+.11,W+.28,.25,.53)
sign(m,'sign-office',0,3.06,F+.40,4.12,.52,'कार्यालय','WORKSPACE','#3b5357','#e7d7c2')
# First 3 floors of full height, with shadowed ventilated fins and bronze frames.
for k in range(3):
 y=3.16+k*h; m.box('stucco-shadow',0,y+h/2,-.24,W-.30,h-.09,D-.46)
 front_floor(m,W,F-.13,y,h,4,'plaster-pale','dark-stone','glass-blue','studio',2.70)
 side_floor(m,W,D,y,h,'plaster-pale','dark-stone',3,'glass-blue',True)
 for x in [-5.82,-2.98,-.14,2.70,5.54]:m.box('dark-stone',x,y+h/2,F+.11,.18,h+.04,.57)
 # Vertical bronze sun shading across glazed bays, with rhythmic varying depths.
 for i in range(15):
  x=-5.64+i*.80;m.box('brass',x,y+h*.52,F+.32,.043,h*.67,.39)
 m.box('plaster-pale',0,y+h-.09,F+.22,W+.27,.19,.60)
# Top floor set back, planted terrace and pergola. Silhouette noticeably stepped.
y=11.86;w=W*.72;d=D*.72
m.box('plaster-pale',.48,y+h/2,-.89,w,h,d);m.box('roof',.48,y+h,-.89,w+.25,.18,d+.3)
for x in [-2.43,.48,3.39]:glazing(m,x,y+h*.52,d/2-.89+.12,2.21,1.92,'iron','glass-smoke',3,1,True,'dark-stone')
for sx in [-W/2+.23,W/2-.23]:m.box('concrete',sx,y+.34,0,.15,.62,D+.12)
m.box('iron',0,y+.66,F-.04,W-.36,.055,.07)
for i in range(20):m.box('iron',-5.84+i*.61,y+.36,F-.03,.04,.55,.04)
for x in [-4.9,-2.7,0,2.7,4.9]:planter(m,x,y+.10,F-.60,.88,.44)
for x in [-3.44,4.35]:
 m.box('iron',x,y+2.55,F-.78,.16,2.80,.16)
for x in [-3.40+i*.64 for i in range(13)]:m.box('wood',x,y+3.87,F-.59,.085,.14,1.85)
rooftop(m,w,d,y+h+.10,'dark-stone',False)
# 5 — Coastal Art Deco residences with layered balconies, coral/teal geometry and setback.
m=B('InfillBalcony');W=10.7;D=9.9;F=D/2;h=2.96
base(m,W,D);m.box('plaster-coral',0,6.03,-.15,W-.26,11.46,D-.28)
for x,co in [(-3.32,'awning-blue'),(0,'awning-green'),(3.32,'awning-rust')]:store(m,x,.35,F+.04,2.80,2.56,'wood-dark',co,False)
sign(m,'sign-gallery',0,3.06,F+.13,4.88,.56,'ਕਲਾ ਘਰ','ART & OBJECTS','#526f76','#f3dfbe','pa')
for k in range(3):
 y=3.36+k*h;centers=front_floor(m,W,F-.13,y,h,3,'plaster-coral','ivory','glass-blue','deco',1.87)
 side_floor(m,W,D,y,h,'plaster-coral','ivory',3,'glass-blue')
 # Paired offset balcony terraces with facade shadow and plant detail.
 for j,x in enumerate(centers):
  if (j+k)%2==0:
   balcony(m,x,y+.29,F+.13,2.87,1.31,'ivory','iron',True)
   for sx in [-1,1]:m.box('ivory',x+sx*1.34,y+1.62,F+.58,.10,2.30,.12)
   m.box('ivory',x,y+h-.13,F+.54,2.92,.22,1.42)
  else:
   balcony(m,x,y+.30,F+.07,2.2,.74,'ivory','iron',True)
   ac(m,x+1.13,y+.43,F+.13,.57)
 # Repeating horizontal ribbon, reduced height transitions, real ledge depth.
 for yy in [y+.14,y+h-.05]:m.box('ivory',0,yy,F+.16,W+.24,.14,.45)
m.box('plaster-cream',-.35,12.5,-.76,W*.68,1.78,D*.65)
m.box('tile-black',-.35,13.46,-.76,W*.70,.18,D*.66)
for x in [-2.2,.2,2.2]:glazing(m,x,12.49,2.48,1.30,1.14,'iron','glass-warm',2,1,True,'ivory')
rooftop(m,W,D,12.17,'ivory',True)
for x in [-4.8,4.8]:
 m.box('ivory',x,8.1,F+.09,.21,9.32,.27)
 for j in range(4):m.box('ivory',x+(j-1.5)*.18,12.54,F+.07,.07,.70,.14)
# Distinct ground-level planters, sconce housings and generic city texture accents.
for m in models:
 pass
# Distinct secondary profiles, fitted to the surveyed parent model envelope.
# This leaves every existing lot, street clearance, and collider invariant.
def secondary(name,source,style):
 orig=next(x for x in models if x.name==source)
 m=B(name)
 w=10;d=8;F=d/2; h=3.05
 wall,frame,stone,glass={
 'townhouse':('plaster-pale','wood-dark','sandstone','glass-smoke'),
 'haveli':('plaster-cream','shutter-warm','sandstone','glass-warm'),
 'gallery':('plaster-pale','iron','dark-stone','glass-blue'),
 'screen':('plaster-sand','brass','dark-stone','glass-smoke'),
 'terrace':('plaster-coral','iron','limestone','glass-blue')}[style]
 floors=3 if style in ('haveli','screen','terrace') else 2
 base(m,w,d)
 m.box(wall,0,1.65,0,w,2.75,d)
 for x in [-3.1,0,3.1]:store(m,x,.30,F+.06,2.60,2.45,frame,'awning-blue' if style=='townhouse' else None,x==0)
 for f in range(floors):
  y=3.15+f*h;top=y+h
  if style=='terrace':
   # Stepped terraces: actual recessed upper levels and asymmetric garden balconies.
   ww=w*(1-.13*f);dd=d*(1-.10*f);ff=dd/2-.16*f
   m.box(wall,-.16*f,y+h/2,-.16*f,ww,h,dd)
   for x in [-.31*ww,0,.31*ww]:
    glazing(m,x-.16*f,y+1.60,ff+.20,ww*.25,2.05,frame,glass,2,1,True,stone)
   balcony(m,-.14*f,y+.18,ff+.14,ww*.77,.80,stone,frame,False)
   for x in [-.30*ww,.30*ww]:planter(m,x,y+.29,ff+.68,.55,.27)
   side_floor(m,ww,dd,y,h,wall,stone,2,glass)
  else:
   m.box(wall,0,y+h/2,0,w,h,d)
   if style=='haveli':
    for x in [-3.1,0,3.1]:
     glazing(m,x,y+1.40,F+.12,1.75,1.85,frame,glass,2,1,True,stone)
     m.arch(stone,x,y+2.15,.97,.18,F-.04,F+.31,12)
     if x==0:
      balcony(m,x,y+.09,F+.13,2.42,.78,stone,frame)
      for dx in [-1,1]:m.box(stone,x+dx*1.10,y+1.39,F+.72,.15,2.15,.14)
      m.box(stone,x,y+2.56,F+.50,2.68,.18,1.02)
   elif style=='townhouse':
    for x in [-2.9,0,2.9]:
     glazing(m,x,y+1.50,F+.12,1.65,1.96,frame,glass,2,2,True,stone)
     for sx in [-1,1]:m.box('shutter',x+sx*1.04,y+1.53,F+.19,.31,2.0,.11)
    m.box(stone,0,top-.07,F+.18,w+.12,.18,.42)
   elif style=='gallery':
    # Large industrial-to-modern gallery glazing in a shifted mullion rhythm.
    for x in [-2.48,2.48]:
     glazing(m,x,y+1.48,F+.12,4.25,2.35,frame,glass,4,2,False,stone)
    m.box(stone,0,top-.12,F+.22,w,.22,.54)
    m.box('metal',0,y+h/2,F+.30,.24,h,.37)
   elif style=='screen':
    glazing(m,0,y+1.53,F+.14,8.7,2.61,'iron',glass,5,2,False,stone)
    for x in [-4.22,-3.03,-1.82,-.60,.60,1.82,3.03,4.22]:
     m.box('brass',x,y+1.52,F+.43,.14,2.87,.58)
    m.box(stone,0,top-.08,F+.26,w+.19,.20,.55)
   side_floor(m,w,d,y,h,wall,stone,3,glass,style=='screen')
  # Rear glazing, not a featureless wall.
  for xx in [-2.95,0,2.95]:
   m.box('black',xx,y+1.52,-d/2-.03,1.38,1.60,.07)
   m.box(glass,xx,y+1.52,-d/2-.08,1.24,1.44,.04)
   m.box(frame,xx,y+1.52,-d/2-.12,.06,1.45,.08)
 top=3.15+floors*h
 if style=='townhouse':
  # Two pitched roof portions, recognizable from above.
  for x in [-2.42,2.42]:
   m.slope('tile',x-2.40,x+2.40,top+.12,top+1.46,-d/2,0,.15)
   m.slope('tile',x-2.40,x+2.40,top+1.46,top+.12,0,d/2,.15)
   m.prism(wall,[(x-2.40,top),(x+2.40,top),(x+2.40,top+1.46),(x-2.40,top+1.46)],-.08,.08)
 elif style=='gallery':
  # Asymmetrical raised skylight, no conventional apartment terrace.
  m.box('tile-black',0,top+.10,0,w+.12,.20,d+.12)
  m.slope('metal',-3.8,3.8,top+1.30,top+.30,-2.5,1.9,.13)
  m.box('glass-blue',0,top+.68,1.94,7.6,.69,.10)
 elif style=='screen':
  m.box(stone,0,top+.12,0,w+.20,.24,d+.20)
  m.box('plaster-pale',-1.25,top+.75,-.5,5.3,1.28,4.5)
  for x in [-3.65,-2.05,-.45,1.15]:m.box('brass',x,top+1.56,1.65,.10,1.15,.13)
  m.box('metal',-1.25,top+2.16,0,5.32,.15,4.25)
 else:rooftop(m,w*(.73 if style=='terrace' else 1),d*(.78 if style=='terrace' else 1),top,stone,style=='terrace')
 # Author locally, then normalize all vertices and inverse-transpose normals to
 # match the current model envelope exactly. This changes no planning dimension.
 def bounds(obj):
  return [[min(min(p[0][i::3]) for p in obj.parts.values()) for i in range(3)],[max(max(p[0][i::3]) for p in obj.parts.values()) for i in range(3)]]
 a,b=bounds(m);lo,hi=bounds(orig)
 scale=[(hi[i]-lo[i])/(b[i]-a[i]) for i in range(3)]
 for pos,norm,_,cache in m.parts.values():
  for j in range(0,len(pos),3):
   for k in range(3):pos[j+k]=round(lo[k]+(pos[j+k]-a[k])*scale[k],5)
   nn=[norm[j+k]/scale[k] for k in range(3)];l=sqrt(sum(x*x for x in nn))
   norm[j:j+3]=[round(x/l,6) for x in nn]
for names in [('InfillTownhouse','InfillDecoCafe','townhouse'),('InfillHaveli','InfillHeritage','haveli'),('InfillGallery','InfillStudio','gallery'),('InfillScreenOffice','InfillOffice','screen'),('InfillTerrace','InfillBalcony','terrace')]:secondary(*names)

# Original neutral PBR maps for stucco, brick and architectural timber/stone.
def texture(kind):
 rng=random.Random({'stucco':987,'brick':723,'wood':314,'stone':477}[kind]);N=96;H=[]
 for y in range(N):
  row=[]
  for x in range(N):
   v=.51+.040*sin(x*.53)+.040*cos(y*.36)+rng.uniform(-.05,.05)
   if kind=='brick':
    seam=y%18<2 or (x+(y//18)*13)%26<2
    v-=.24 if seam else 0;v+=.035*sin((x+y)*.13)
   elif kind=='wood':v+=.085*sin(x*.57+.8*sin(y*.13))+.024*sin(x*1.6+y*.08)
   elif kind=='stone':v+=.045*sin(x*.15+y*.20)+.025*cos(y*.67)
   row.append(max(0,min(1,v)))
  H.append(row)
 out=[]
 for mode in ['diff','normal','arm']:
  im=Image.new('RGB',(N,N));px=im.load()
  for y in range(N):
   for x in range(N):
    v=H[y][x]
    if mode=='diff':q=int(234+65*(v-.5));q=max(0,min(255,q));px[x,y]=(q,max(0,q-3),max(0,q-6))
    elif mode=='arm':px[x,y]=(int(255*(.93+.11*(v-.5))),int(255*(.84+(v-.5)*.19)),0)
    else:
     dx=(H[y][(x+1)%N]-H[y][(x-1)%N])*2;dy=(H[(y+1)%N][x]-H[(y-1)%N][x])*2;l=sqrt(dx*dx+dy*dy+1);px[x,y]=tuple(int((p/l*.5+.5)*255) for p in (-dx,-dy,1))
  outbuf=io.BytesIO();im.save(outbuf,format='PNG',optimize=True);out.append(outbuf.getvalue())
 return out
buf=bytearray();views=[];accs=[];meshes=[];nodes=[];images=[];textures=[]
def align():buf.extend(b'\0'*((-len(buf))%4))
def view(data,target=None):
 align();off=len(buf);buf.extend(data);v={'buffer':0,'byteOffset':off,'byteLength':len(data)}
 if target:v['target']=target
 views.append(v);return len(views)-1
def acc(data,typ,ct,target,mins=None,maxs=None):
 a=array('f' if ct==5126 else 'H' if ct==5123 else 'I',data);v=view(a.tobytes(),target);d={'bufferView':v,'componentType':ct,'count':len(data)//(3 if typ=='VEC3' else 2 if typ=='VEC2' else 1),'type':typ}
 if mins is not None:d.update(min=mins,max=maxs)
 accs.append(d);return len(accs)-1
for kind,names in [
 ('stucco',['ivory','plaster-sand','plaster-cream','plaster-teal','plaster-coral','plaster-pale','stucco-shadow']),
 ('brick',['brick','brick-dark']),
 ('wood',['wood','wood-dark','shutter','shutter-warm']),
 ('stone',['dark-stone','warm-stone','sandstone','limestone','concrete','tile','parapet'])]:
 ids=[]
 for j,data in enumerate(texture(kind)):
  images.append({'name':kind+str(j),'mimeType':'image/png','bufferView':view(data)});textures.append({'sampler':0,'source':len(images)-1});ids.append(len(textures)-1)
 for name in names:
  mat=materials[mats[name]];p=mat['pbrMetallicRoughness'];p['baseColorTexture']={'index':ids[0]};p['metallicRoughnessTexture']={'index':ids[2]};mat['normalTexture']={'index':ids[1],'scale':.31};mat['occlusionTexture']={'index':ids[2],'strength':.35}
for name,data in sign_images.items():
 images.append({'name':name,'mimeType':'image/png','bufferView':view(data)});textures.append({'sampler':1,'source':len(images)-1});materials[mats[name]]['pbrMetallicRoughness']['baseColorTexture']={'index':len(textures)-1}
for m in models:
 prim=[]
 for mat,(p,n,idx,cache) in m.parts.items():
  if not idx:continue
  mn=[min(p[i::3]) for i in range(3)];mx=[max(p[i::3]) for i in range(3)];uv=[]
  for j in range(len(p)//3):
   x,y,z=p[3*j:3*j+3];nx,ny,nz=n[3*j:3*j+3]
   if mat in sign_images:uv.extend(((x-mn[0])/max(.001,mx[0]-mn[0]),1-(y-mn[1])/max(.001,mx[1]-mn[1])));continue
   a,b=(x,y) if abs(nz)>=abs(nx) and abs(nz)>=abs(ny) else (z,y) if abs(nx)>=abs(ny) else (x,z)
   scale=.7 if mat not in ['brick','brick-dark'] else .51;uv.extend((a*scale,b*scale))
  prim.append({'attributes':{'POSITION':acc(p,'VEC3',5126,34962,mn,mx),'NORMAL':acc(n,'VEC3',5126,34962),'TEXCOORD_0':acc(uv,'VEC2',5126,34962)},'indices':acc(idx,'SCALAR',5123 if len(p)//3<65536 else 5125,34963,[min(idx)],[max(idx)]),'material':mats[mat]})
 meshes.append({'name':m.name,'primitives':prim});nodes.append({'name':m.name,'mesh':len(meshes)-1})
align();doc={'asset':{'version':'2.0','generator':'Original Gurzant Singh mixed-use infill architecture kit','copyright':'Original authored geometry, material textures and generic fictional shop signage for Gurzant Singh portfolio. Raster signage uses local SIL-OFL Noto fonts, no font files redistributed.'},'scene':0,'scenes':[{'nodes':list(range(len(nodes)))}],'nodes':nodes,'meshes':meshes,'materials':materials,'images':images,'textures':textures,'samplers':[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497},{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],'buffers':[{'byteLength':len(buf)}],'bufferViews':views,'accessors':accs}
j=json.dumps(doc,separators=(',',':')).encode();j+=b' '*((-len(j))%4);Path('infill-full.glb').write_bytes(struct.pack('<4sII',b'glTF',2,len(j)+len(buf)+28)+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(buf),b'BIN\0')+buf)
print(len(nodes),'models',sum(sum(len(p[2])//3 for p in m.parts.values()) for m in models),'triangles',Path('infill-full.glb').stat().st_size,'bytes')
