"""Original architectural models for Gurzant Singh. Blender 4.x; no imported game assets.
Exports the exact block used in flight, then renders three offline views."""
import bpy, math, random, os, json
from mathutils import Vector
from pathlib import Path
R=random.Random(319); p=Path(__file__).parent
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
M={}; batches={}
def mat(n,c,metal=0,rough=.65,emit=0):
 m=bpy.data.materials.new(n);m.diffuse_color=(*c,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Metallic'].default_value=metal;b.inputs['Roughness'].default_value=rough
 if emit:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=emit
 M[n]=m;return n
stone=mat('warm limestone',(.52,.45,.35)); ivory=mat('pale concrete',(.77,.72,.59)); charcoal=mat('anthracite',(.055,.068,.075)); bronze=mat('brushed bronze',(.40,.25,.13),.6,.36); steel=mat('steel mullions',(.29,.34,.35),.68,.36)
glass=[mat('glass '+str(i),c,.65,.21) for i,c in enumerate([(.09,.20,.25),(.11,.27,.32),(.20,.31,.31),(.22,.28,.33)])]
warm=mat('occupied warm window',(.92,.54,.22),.15,.33,1.4); rim=mat('signature amber light',(.96,.56,.20),.28,.29,2.5); cyan=mat('teal crown',(.16,.72,.75),.25,.23,1.6)
road=mat('weathered asphalt',(.10,.105,.11),.02,.83); curb=mat('curb',(.51,.49,.44)); lane=mat('lane paint',(.83,.80,.62)); grass=mat('park lawn',(.12,.22,.10)); soil=mat('planter earth',(.17,.10,.05))
water=mat('river water',(.035,.16,.20),.45,.19); boat=mat('boat white',(.76,.79,.76),.15,.28); bark=mat('palm trunk',(.25,.18,.11)); foliage=[mat('palm leaves '+str(i),c) for i,c in enumerate([(.07,.24,.09),(.13,.32,.11),(.24,.43,.13)])]
cars=[mat('paint '+str(i),c,.50,.26) for i,c in enumerate([(.65,.09,.065),(.13,.30,.54),(.73,.75,.70),(.14,.13,.13),(.70,.43,.09)])]
head=mat('headlights',(.94,.85,.62),0,.3,2); tail=mat('rear lights',(.85,.045,.02),0,.4,1.2)
# Triangular/chamfered geometry combined by material. A single mesh per material, no object explosion.
def poly(n,vs,fs):
 v,f=batches.setdefault(n,([],[]));off=len(v);v.extend(vs);f.extend(tuple(off+i for i in face) for face in fs)
def prism(n,xy,z0,z1):
 k=len(xy);poly(n,[(x,y,z) for z in [z0,z1] for x,y in xy],[tuple(range(k-1,-1,-1)),tuple(range(k,2*k))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)])
def rect(n,x,y,z,w,d,h,ang=0,ch=0):
 a=w/2;b=d/2
 pts=[(-a+ch,-b),(a-ch,-b),(a,-b+ch),(a,b-ch),(a-ch,b),(-a+ch,b),(-a,b-ch),(-a,-b+ch)] if ch else [(-a,-b),(a,-b),(a,b),(-a,b)]
 co=math.cos(ang);si=math.sin(ang);prism(n,[(x+u*co-v*si,y+u*si+v*co) for u,v in pts],z,z+h)
def cyl(n,x,y,z,r,h,k=10,r2=None):
 r2=r if r2 is None else r2;pts=[(x+r*math.cos(i*2*math.pi/k),y+r*math.sin(i*2*math.pi/k),z) for i in range(k)]+[(x+r2*math.cos(i*2*math.pi/k),y+r2*math.sin(i*2*math.pi/k),z+h) for i in range(k)]
 poly(n,pts,[tuple(range(k-1,-1,-1)),tuple(range(k,2*k))]+[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)])
def strip(n,pts,w,z,h=.04):
 verts=[]
 for i,(x,y) in enumerate(pts):
  a=pts[max(0,i-1)]; b=pts[min(len(pts)-1,i+1)]; dx=b[0]-a[0];dy=b[1]-a[1];l=max(.001,math.hypot(dx,dy));nx=dy/l*w/2;ny=-dx/l*w/2
  verts.extend([(x+nx,y+ny,z+h),(x-nx,y-ny,z+h),(x+nx,y+ny,z),(x-nx,y-ny,z)])
 faces=[]
 for k in range(0,len(verts)-4,4):faces.extend([(k,k+4,k+5,k+1),(k,k+2,k+6,k+4),(k+1,k+5,k+7,k+3),(k+2,k+3,k+7,k+6)])
 poly(n,verts,faces)
def palm(x,y,h=4):
 cyl(bark,x,y,.15,.14,h,9,.09)
 for j in range(8):
  a=j*math.tau/8+R.uniform(-.15,.15);vs=[]
  for i in range(9):
   t=i/8;r=2*t;w=.35*math.sin(math.pi*t);z=h+.15+.65*math.sin(math.pi*t)-.68*t*t
   for s in [-1,1]:vs.append((x+r*math.cos(a)+s*w*math.sin(a),y+r*math.sin(a)-s*w*math.cos(a),z))
  poly(foliage[j%3],vs,[(i,i+1,i+3,i+2) for i in range(0,16,2)])
def tower(x,y,w,d,h,typ,signature=False):
 # Stepped, chamfered tower, setback podium, recessed glazing with individually lit panes.
 base=3.0 if h>12 else 1.8; floors=round((h-base)/1.75);step=(h-base)/max(floors,1); trim=[ivory,bronze,steel,stone][typ%4]; face=glass[typ%4]
 rect(stone,x,y,.07,w+1.8,d+1.8,.4,ch=.65);rect(charcoal,x,y,.47,w+1.15,d+1.15,base-.47,ch=.5)
 for si in [-1,1]:
  for q in range(max(2,int(w/1.3))):
   px=x-w*.45+(q+.5)*w*.9/max(2,int(w/1.3));rect(glass[(typ+1)%4],px,y+si*(d+.15)/2,.6,1.01,.13,base-.85)
 rect(trim,x,y,base-.22,w+1.4,d+1.4,.32,ch=.55)
 # two sections with architectural setbacks
 for f in range(floors):
  z=base+f*step;scale=1 if f<floors*.72 else .82;ww=w*scale;dd=d*scale
  rect(face,x,y,z,ww,dd,step,ch=.55)
  rect(trim,x,y,z,ww+.16,dd+.16,.13,ch=.55)
  for si in [-1,1]:
   N=max(2,int((ww-1)/1.16))
   for i in range(N):
    xx=x-ww*.5+.6+(i+.5)*(ww-1.2)/N
    rect(warm if R.random()<.20 else face,xx,y+si*(dd/2+.025),z+.19,(ww-1.2)/N-.12,.1,step-.31)
    rect(trim,xx-(ww-1.2)/(2*N),y+si*(dd/2+.11),z,.09,.15,step)
   N=max(2,int((dd-1)/1.23))
   for i in range(N):
    yy=y-dd*.5+.6+(i+.5)*(dd-1.2)/N
    rect(warm if R.random()<.17 else face,x+si*(ww/2+.025),yy,z+.19,.1,(dd-1.2)/N-.12,step-.31)
    rect(trim,x+si*(ww/2+.12),yy-(dd-1.2)/(2*N),z,.16,.09,step)
  if typ==1 and f%3==1:
   rect(ivory,x,y+dd/2+.32,z,ww*.8,.75,.13);rect(steel,x,y+dd/2+.68,z+.45,ww*.8,.055,.08)
  if typ==2:
   for si in [-1,1]:rect(bronze,x+si*(ww*.34),y+dd/2+.21,z,.14,.35,step)
 rect(trim,x,y,h,w*.85,d*.85,.4,ch=.55);rect(grass,x,y,h+.41,w*.68,d*.64,.08)
 for a in [-1,1]:rect(charcoal,x+a*w*.22,y,h+.5,w*.19,d*.24,.7,ch=.12)
 for i in range(3):rect(soil,x-w*.24+i*w*.24,y+d*.26,h+.5,1,.65,.22);cyl(foliage[i%3],x-w*.24+i*w*.24,y+d*.26,h+.72,.45,.48,8,.19)
 if signature:
  for a in [-1,1]:
   rect(rim,x+a*w*.39,y+d*.43,base,.13,.14,h-base);rect(cyan,x+a*w*.39,y-d*.43,base,.13,.14,h-base)
  for k in range(2):rect(rim,x,y,h+.48+k*.6,w*.78-k*.55,d*.78-k*.55,.14,ch=.6)
  cyl(steel,x,y,h+.8,.16,4,8,.05);cyl(rim,x,y,h+4.7,.1,.36,10);cyl(steel,x,y,h+.9,w*.35,.7,16,w*.24);cyl(cyan,x,y,h+1.55,w*.24,.18,16,w*.24)
 else:
  if h>25:cyl(steel,x,y,h+.5,.10,2.4,8,.04)
 # roof landing markings for visual only, existing ground pad remains active
 if typ==3:
  rect(charcoal,x,y-d*.12,h+.53,w*.48,d*.40,.06,ch=.45)
  for a in [-1,1]:rect(lane,x+a*.65,y-d*.12,h+.60,.16,1.9,.025)
  rect(lane,x,y-d*.12,h+.60,1.38,.16,.025)
coll=[]
def T(x,y,w,d,h,t,s=False):
 tower(x,y,w,d,h,t,s);coll.append([x,-y,w+1.8,d+1.8,h+(5 if s else 1)])
# Ground and river: block centered on real Downtown landing pad, open promenade to east.
rect(curb,-12,0,.08,64,84,.12);rect(grass,-41,0,.20,4,83,.06)
rect(water,34,0,.19,29,88,.04)
# riverbanks/promenade
for x in [18.9,49.2]:rect(stone,x,0,.10,1.1,88,.58)
rect(grass,52.6,0,.1,6,86,.22)
for x in [15.5,52.5]:
 for y in range(-39,42,6):palm(x,y,3.7+R.random()*1.2)
# urban streets; wide central axis and perpendicular junction
rect(road,-13,0,.22,64,10,.035);rect(road,-4,0,.225,10,84,.035)
for y in range(-39,40,5):
 if abs(y)>6:rect(lane,-4,y,.27,.13,2.4,.015)
for x in range(-41,19,5):
 if abs(x+4)>6:rect(lane,x,0,.27,2.4,.14,.015)
for x in [-9.4,1.4]:
 for y in [-6.4,6.4]:
  for i in range(6):rect(lane,x,y+(i-3)*.43,.275,3.0,.23,.018)
# tower plots, keeping a clear 10m radius landing area
for args in [(-33,-30,10,11,25,0),(-18,-30,10,12,36,1),(-33,-15,10,10,19,2),(-18,-14,9,10,27,3), (8,-29,10,10,45,1,True),(8,-15,9,9,30,2),(-34,15,11,10,17,1),(-21,17,10,10,31,0),(-34,32,10,10,23,2),(-18,32,9,10,34,3),(8,18,9,10,25,0),(8,33,11,9,37,2)]:T(*args)
# low mixed-use blocks beyond the main boulevard; detailed facades, not box stand-ins
for x in [-47, -57]:
 for y in [-34,-21,-8,8,21,34]:
  T(x,y,7,8,R.choice([6.8,8.5,10.2]),R.randrange(4))
# park and loaded waterfront bridge curved elevated roadway crossing river.
pts=[(-42,-43),(-27,-40),(-8,-39),(12,-42),(28,-40),(42,-33),(55,-21),(61,-6),(60,13),(55,32)]
# smooth Catmull-Rom
def cat(p):
 out=[]
 for i in range(len(p)-1):
  a=p[max(i-1,0)];b=p[i];c=p[i+1];d=p[min(i+2,len(p)-1)]
  for j in range(10):
   t=j/10;out.append(tuple(.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t**3) for k in range(2)))
 return out+[p[-1]]
P=cat(pts)
strip(stone,P,11.8,2.1,.52);strip(road,P,10.5,2.63,.07)
for s in [-1,1]:
 pts2=[]
 for i,(x,y) in enumerate(P):
  a=P[max(0,i-1)];b=P[min(len(P)-1,i+1)];dx=b[0]-a[0];dy=b[1]-a[1];l=math.hypot(dx,dy)
  pts2.append((x+s*dy/l*5.35,y-s*dx/l*5.35))
 strip(steel,pts2,.16,3.09,.31)
 for i in range(0,len(pts2),7):x,y=pts2[i];cyl(steel,x,y,2.71,.06,.68,7); 
for i in range(0,len(P)-2,5):strip(lane,P[i:i+3],.10,2.72,.02)
for i in range(8,len(P),14):x,y=P[i];rect(stone,x,y,.06,1.05,3.0,2.08,ch=.18)
# streetlights, cars, boats, trees, people
for x in [-10,2,13,-39]:
 for y in range(-35,36,10):
  cyl(steel,x,y,.25,.065,3.2,8);rect(steel,x+.28,y,3.36,.62,.12,.09);rect(head,x+.51,y,3.30,.28,.14,.055)
def car(x,y,ang,z=.27,i=0):
 rect(cars[i%5],x,y,z,1.7,3.6,.48,ang,.35)
 rect(glass[2],x,y,z+.48,1.35,1.72,.5,ang,.27)
 for si in [-1,1]:
  for sy in [-1,1]:
   xx=x+math.cos(ang)*si*.82-math.sin(ang)*sy*1.07;yy=y+math.sin(ang)*si*.82+math.cos(ang)*sy*1.07
   rect(charcoal,xx,yy,z-.03,.24,.62,.40,ang,.07)
 for sy,ma in [(-1,tail),(1,head)]:
  for si in [-1,1]:
   xx=x+math.cos(ang)*si*.48-math.sin(ang)*sy*1.77;yy=y+math.sin(ang)*si*.48+math.cos(ang)*sy*1.77
   rect(ma,xx,yy,z+.22,.35,.12,.15,ang,.025)
for i,y in enumerate(range(-34,38,8)):
 if abs(y)>6:car(-6.1 if i%2 else -1.8,y,0 if i%2 else math.pi,i=i)
for i,x in enumerate(range(-37,15,9)):
 if abs(x+4)>7:car(x,2.7 if i%2 else -2.7,math.pi/2 if i%2 else -math.pi/2,i=i+2)
for i in range(6,len(P),10):
 x,y=P[i];a=P[i-1];b=P[min(i+1,len(P)-1)];ang=-math.atan2(b[0]-a[0],b[1]-a[1]);car(x+math.cos(ang)*2.1,y+math.sin(ang)*2.1,ang,2.75,i)
for y in [-25,-3,22]:
 x=30+R.random()*9;rect(boat,x,y,.26,2,5.4,.45,ch=.8);rect(charcoal,x,y,.71,1.3,2.7,.48,ch=.3);rect(boat,x,y,1.19,1.5,2.75,.13,ch=.2)
 for k in range(3):rect(ivory,x,y-3-k*.72,.25,1.0+k*.55,.045,.015)
for i in range(30):
 x=R.choice([-10.5,2,14.2,-38.9]);y=R.uniform(-38,38)
 if abs(y)<6:continue
 cyl(cars[i%5],x,y,.25,.21,.86,8,.16);cyl(stone,x,y,1.11,.13,.25,10,.11)
# distant shoreline skyline; outside the playable sample, low detail but recognizable silhouettes.
for i in range(15):
 x=-73+i*10;y=61+R.uniform(-3,7);w=R.uniform(5,9);d=R.uniform(6,9);h=R.uniform(7,21)
 tower(x,y,w,d,h,i%4)
# campaign display surfaces are in exact, unmodified source aspect. Position on waterfront-facing fronts.
# Offline preview billboards use the same source artwork; runtime overlays same textures on GLB frame.
billboards=[(8,-29,14.2,7,10,'lloyd','../../showcase/wine-pack.webp'),(-18,-30,16,7,11,'havells','../../portfolio-exports/havells-pendant.webp'),(8,33,14,6.8,9,'bestor','../../motion/six-hub.webp'),(-21,17,12,6,8,'mutantishere','../../motion/wavex-campaign.webp')]
# Front is +Y in Blender, -Z in Three. Need facing +Y screenshot from north.
bills=[]
for x,y,z,w,h,id,img in billboards:
 # match tower depth; sign mounted against facade
 dep=10 if x==8 else 12 if y==-30 else 10
 yy=y+dep/2+.43
 rect(charcoal,x,yy,z-h/2,w+.28,.34,h+.28,ch=.12);bills.append([id,x,-yy,z,w,h])
for n,(vs,fs) in batches.items():
 me=bpy.data.meshes.new(n);me.from_pydata(vs,[],fs);me.update();ob=bpy.data.objects.new(n,me);S.collection.objects.link(ob);ob.data.materials.append(M[n])

# Add continuous landscaped banks extending behind the block and further waterfront.
# Nearby geometry only: the existing world surrounds it in flight.
# export before offline-only campaigns, so existing runtime texture stream remains authoritative.
bpy.ops.export_scene.gltf(filepath=str(p/'downtown.glb'),export_format='GLB',export_yup=True)
(p/'layout.json').write_text(json.dumps({'colliders':coll,'billboards':bills},indent=2))
# add campaign planes, preserving original aspect using image dimensions.
for (id,x,z,y,w,h),src in zip(bills,[b[-1] for b in billboards]):
 path=(p/src).resolve()
 if not path.exists():continue
 im=bpy.data.images.load(str(path),check_existing=True);asp=im.size[0]/im.size[1];ww=min(w,h*asp);hh=ww/asp;yy=-z+.19
 v=[(x-ww/2,yy,y-hh/2),(x+ww/2,yy,y-hh/2),(x+ww/2,yy,y+hh/2),(x-ww/2,yy,y+hh/2)]
 me=bpy.data.meshes.new(id);me.from_pydata(v,[],[(0,1,2,3)]);me.uv_layers.new();uv=[(0,0),(1,0),(1,1),(0,1)]
 for l in me.loops:me.uv_layers.active.data[l.index].uv=uv[l.vertex_index]
 ob=bpy.data.objects.new(id,me);S.collection.objects.link(ob);m=bpy.data.materials.new(id);m.use_nodes=True;nt=m.node_tree;b=nt.nodes.get('Principled BSDF');t=nt.nodes.new('ShaderNodeTexImage');t.image=im;nt.links.new(t.outputs['Color'],b.inputs['Base Color']);nt.links.new(t.outputs['Color'],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.65;ob.data.materials.append(m)
# landing pad in offline render (runtime original existing pad overlays here).
bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=4.4,depth=.12,location=(0,0,.37));bpy.context.object.data.materials.append(M[charcoal])
for x,y,w,d in [(0,0,1.2,.23),(-.58,0,.22,1.7),(.58,0,.22,1.7)]:
 bpy.ops.mesh.primitive_cube_add(size=1,location=(x,y,.45));bpy.context.object.scale=(w,d,.04);bpy.context.object.data.materials.append(M[lane])
# add realistic-ish ground texture to asphalt in render (GLB uses identical base + runtime generated maps planned)
# Context proxy only for the three offline design views (runtime uses existing city land).
def offline_ground(name,loc,scale,material):
 bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(M[material])
offline_ground('existing-land-context',(-80,0,-.28),(198,240,.45),grass)
offline_ground('continuous-east-bank-context',(98,0,-.28),(96,240,.45),grass)
offline_ground('river-extension-context',(34,0,-.14),(30,240,.18),water)
# Render-only terrain backdrop illustrates connected land, not a new playable zone.
hillmat=mat('distant hazy hills',(.21,.30,.30))
for j in range(10):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=16,ring_count=8,location=(-120+j*28,-123,-6));o=bpy.context.object;o.scale=(42,41,18+R.uniform(0,9));o.data.materials.append(M[hillmat])
# subtle asphalt grain, and roughness detail; no external texture.
b=M[road].node_tree.nodes.get('Principled BSDF');nt=M[road].node_tree;n=nt.nodes.new('ShaderNodeTexNoise');n.inputs['Scale'].default_value=110;n.inputs['Detail'].default_value=2;bum=nt.nodes.new('ShaderNodeBump');bum.inputs['Strength'].default_value=.18;bum.inputs['Distance'].default_value=.035;nt.links.new(n.outputs['Fac'],bum.inputs['Height']);nt.links.new(bum.outputs['Normal'],b.inputs['Normal'])
world=bpy.data.worlds.new('Qwantani sunset CC0');world.use_nodes=True;S.world=world;nt=world.node_tree;bg=nt.nodes.get('Background');env=nt.nodes.new('ShaderNodeTexEnvironment');env.image=bpy.data.images.load(str(p/'sunset.hdr'));nt.links.new(env.outputs['Color'],bg.inputs['Color']);bg.inputs['Strength'].default_value=.8;coord=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping');mp.inputs['Rotation'].default_value[2]=math.radians(140);nt.links.new(coord.outputs['Normal'],mp.inputs['Vector']);nt.links.new(mp.outputs['Vector'],env.inputs['Vector'])
bpy.ops.object.light_add(type='SUN',location=(-40,-30,45));sun=bpy.context.object;sun.rotation_euler=(Vector((0,0,0))-sun.location).to_track_quat('-Z','Y').to_euler();sun.data.energy=3.0;sun.data.color=(1,.73,.45);sun.data.angle=.09
bpy.ops.object.camera_add();cam=bpy.context.object;S.camera=cam
S.render.engine='CYCLES';S.cycles.samples=36;S.cycles.use_denoising=False;S.render.resolution_x=1280;S.render.resolution_y=800;S.render.resolution_percentage=100;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.image_settings.file_format='PNG'
for name,loc,targ,lens in [('high',(88,84,94),(-8,0,15),30),('mid',(40,32,27),(-7,-8,17),29),('street',(-4,36,3.8),(-5,-23,10),26)]:
 cam.location=loc;cam.rotation_euler=(Vector(targ)-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=lens;S.render.filepath='/tmp/downtown-'+name+'.png';bpy.ops.render.render(write_still=True)
