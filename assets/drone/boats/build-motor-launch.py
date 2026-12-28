"""Original AIR virtual 4.2m launch. Blender 4.x: blender -b -t 4 --python build-motor-launch.py
Authored geometry, no imported mesh/photo, no brand assets. +Y bow / +Z up in Blender;
glTF export is -Z bow / +Y up, origin at design waterline. Length includes outboard.
"""
import bpy, math, os, sys
from mathutils import Vector
OUT=os.path.dirname(os.path.abspath(__file__))
PROOF=os.environ.get("AIR_BOAT_PROOF","")
pi=math.pi

def rgb(h):
    h=h.strip("#");a=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(v/12.92 if v<.04045 else ((v+.055)/1.055)**2.4 for v in a)

def mat(n,h,rough=.45,metal=0):
    m=bpy.data.materials.new(n);m.diffuse_color=(*rgb(h),1);m.use_nodes=True
    p=m.node_tree.nodes.get("Principled BSDF");p.inputs["Base Color"].default_value=(*rgb(h),1)
    p.inputs["Roughness"].default_value=rough;p.inputs["Metallic"].default_value=metal
    return m

def reset():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
    for m in list(bpy.data.materials):
        if not m.users:bpy.data.materials.remove(m)
    return {
    'gel':mat('Warm ivory fiberglass','#F8F4E8',.29),
    'bottom':mat('Deep bottle-green antifouling','#164946',.55),
    'belt':mat('Botanical teal sheer accent','#247E78',.35),
    'rubber':mat('Black marine rubber','#222A2A',.76),
    'teak':mat('Amber nonslip timber','#B07B47',.65),
    'grain':mat('Muted toasted teak','#936440',.68),
    'cushion':mat('Warm tan marine upholstery','#C8A477',.62),
    'piping':mat('Cream upholstery piping','#E8DABC',.57),
    'chrome':mat('Brushed stainless fixtures','#AABABE',.29,.75),
    'black':mat('Graphite outboard and helm','#29363A',.39),
    'glass':mat('Petrol tinted windshield','#507877',.18,.12),
    'navR':mat('Port red lens','#BC3027',.27),
    'navG':mat('Starboard green lens','#3A895D',.27),
    'gauge':mat('Instrument face','#E9E9D8',.27),
    }

def mesh(name,verts,faces,mats,ids=None,smooth=False):
    g=bpy.data.meshes.new(name);g.from_pydata(verts,[],faces);g.update()
    o=bpy.data.objects.new(name,g);bpy.context.collection.objects.link(o)
    for m in mats:g.materials.append(m)
    if ids:
        for p,i in zip(g.polygons,ids):p.material_index=i
    if smooth:
        for p in g.polygons:p.use_smooth=True
    # Recalculate outward normals from authored faces without speculative
    # model repair. For single-sided decks the explicit winding is kept.
    return o

def apply_bevel(o,r=.025,seg=2):
    if r<=0:return o
    b=o.modifiers.new('Filleted manufactured edges','BEVEL');b.width=r;b.segments=seg
    b.limit_method='ANGLE'
    n=o.modifiers.new('Area weighted normals','WEIGHTED_NORMAL');n.keep_sharp=True
    return o

def cube(n,loc,dim,m,b=.025,seg=2):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.name=n;o.dimensions=dim
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(m)
    return apply_bevel(o,b,seg)

def ellipsoid(n,c,d,m,segments=20,rings=10):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,radius=1,location=c)
    o=bpy.context.object;o.name=n;o.scale=tuple(v/2 for v in d);o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=True
    return o

def cyl(n,a,b,r,m,segments=12,r2=None):
    a,b=Vector(a),Vector(b);v=b-a
    if v.length<.0001:return
    bpy.ops.mesh.primitive_cone_add(vertices=segments,radius1=r,radius2=r if r2 is None else r2,depth=v.length,location=(a+b)*.5)
    o=bpy.context.object;o.name=n;o.rotation_mode='QUATERNION';o.rotation_quaternion=v.to_track_quat('Z','Y');o.data.materials.append(m)
    for p in o.data.polygons:p.use_smooth=len(p.vertices)==4
    return o

def pipe(n,path,r,m,segments=8):
    # Parallel transported polygonal tube on the authored path.
    vs=[];fs=[]
    for j,p in enumerate(path):
        p=Vector(p);t=Vector(path[min(len(path)-1,j+1)])-Vector(path[max(0,j-1)])
        if t.length<1e-6:t=Vector((0,1,0))
        t.normalize();axis=Vector((0,0,1))
        if abs(t.dot(axis))>.93:axis=Vector((0,1,0))
        u=t.cross(axis).normalized();v=t.cross(u).normalized()
        for k in range(segments):
            a=2*pi*k/segments;vs.append(p+r*(math.cos(a)*u+math.sin(a)*v))
    for j in range(len(path)-1):
        for k in range(segments):
            a=j*segments+k;b=j*segments+(k+1)%segments;fs.append((a,b,b+segments,a+segments))
    fs.extend([tuple(range(segments-1,-1,-1)),tuple((len(path)-1)*segments+k for k in range(segments))])
    return mesh(n,vs,fs,[m],smooth=True)

def anchor(n,p,parent=None):
    o=bpy.data.objects.new(n,None);bpy.context.collection.objects.link(o);o.empty_display_size=.075;o.location=p
    if parent:o.parent=parent
    return o

# Stations: longitudinal y, sheer half-beam, keel elevation, gunwale elevation.
ST=[(-1.76,.63,-.26,.44),(-1.48,.735,-.30,.465),(-1.06,.796,-.31,.49),(-.60,.802,-.31,.516),(0,.793,-.295,.535),(.55,.740,-.25,.56),(1.0,.625,-.19,.59),(1.4,.455,-.08,.625),(1.74,.260,.09,.66),(1.95,.100,.27,.70),(2.085,.006,.46,.72)]
def interp(y,k):
    j=next((j for j in range(len(ST)-1) if ST[j][0]<=y<=ST[j+1][0]),len(ST)-2)
    a,b=ST[j],ST[j+1];p,q=ST[max(0,j-1)],ST[min(len(ST)-1,j+2)]
    u=max(0,min(1,(y-a[0])/(b[0]-a[0])));u2=u*u;u3=u2*u
    m0=(b[k]-p[k])/(b[0]-p[0])*(b[0]-a[0]);m1=(q[k]-a[k])/(q[0]-a[0])*(b[0]-a[0])
    x=(2*u3-3*u2+1)*a[k]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[k]+(u3-u2)*m1
    return max(min(a[k],b[k]),min(max(a[k],b[k]),x))

def station(y):return [interp(y,i) for i in [1,2,3]]
def crosswidth(f):
    # A deep rounded V at the keel, widening through the chine, an actual
    # flared upper side and a narrow inside lip. Not a scaled solid cube.
    cps=[(0,0),(.10,.34),(.21,.57),(.39,.755),(.64,.925),(.85,.984),(1,1)]
    for ((a,x),(b,z)) in zip(cps,cps[1:]):
        if f<=b:return x+(z-x)*(f-a)/(b-a)
    return 1.0

def longitudinal(n):return [ST[0][0]+(ST[-1][0]-ST[0][0])*i/n for i in range(n+1)]

def hull(M,far=False):
    ys=longitudinal(13 if far else 42);vs=[];fs=[];mids=[];rsize=0
    # Both sides of a V hull, keel -> gunwale. Explicit inner and outer shell.
    for y in ys:
        w,k,s=station(y)
        # The painted boot stripe follows the actual waterline, not the
        # arbitrary facet rows of the loft. At the rising prow it tapers to
        # a few millimetres at the keel instead of jumping between facets.
        water=max(k+.002,min(s-.01,0));stripe=max(water+.002,min(s-.006,.055))
        zvals=[k,k+(water-k)*.48,water,stripe,stripe+(s-stripe)*.55,s] if far else [k,k+(water-k)*.24,k+(water-k)*.63,water,stripe,stripe+(s-stripe)*.32,stripe+(s-stripe)*.72,s]
        # Distinct bottom/stripe boundary, stable row count with raised bow.
        for sign,items in [(-1,list(reversed(zvals[1:]))),(1,zvals)]:
            for z in items:vs.append((sign*w*crosswidth((z-k)/(s-k)),y,z))
        rsize=len(zvals)*2-1
    for j in range(len(ys)-1):
        for i in range(rsize-1):
            a=j*rsize+i;b=a+rsize;face=(a,b,b+1,a+1);fs.append(face)
            center=rsize//2;step=min(abs(i-center),abs(i+1-center));paint=2 if far else 3
            mids.append(0 if step<paint else 1 if step==paint else 2)
    fs.append(tuple(range(rsize-1,-1,-1)));mids.append(2)
    fs.append(tuple((len(ys)-1)*rsize+i for i in range(rsize)));mids.append(2)
    obj=mesh('Lofted fiberglass hull | outer shell',vs,fs,[M['bottom'],M['belt'],M['gel']],mids,True)
    # Correct winding of closed transverse outer skin.
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');obj.select_set(False)
    # Interior follows the actual gunwale rather than covering the entire
    # cockpit. Form three layers: lip, flared side, lower cabin sole.
    v=[];f=[]
    for y in ys:
        w,k,s=station(y)
        for sign,fraction,z in [(-1,1,s-.018),(-1,.88,.22),(-1,.64,.12),(1,.64,.12),(1,.88,.22),(1,1,s-.018)]:
            # Foredeck is high enough to conceal the rising bow shell.
            v.append((sign*max(.004,w*fraction-.045),y,z if y<1.0 else max(z,k+.055)))
    for j in range(len(ys)-1):
        for k in range(5):
            a=6*j+k;f.append((a,a+1,a+7,a+6))
    mesh('Cockpit | inner fiberglass liner',v,f,[M['gel']],smooth=True)
    # Raised finished rim & durable rub rail follow the same measured loft.
    t=ys+list(reversed(ys));rings=[(-station(y)[0]+.012,y,station(y)[2]+.002) for y in ys]+[(station(y)[0]-.012,y,station(y)[2]+.002) for y in reversed(ys)]
    rings.append(rings[0])
    pipe('Continuous dark gunwale rub rail',rings,.020 if far else .023,M['rubber'],4 if far else 8)
    # Bow deck, small open stern service platform. Sloped and tapering rather
    # than generic rectangular panels.
    bowYs=[.90,.99,1.16,1.37,1.58,1.79,1.95,2.058] if not far else [.90,1.42,1.83,2.058]
    for name,rows,finish in [('Nonslip molded foredeck',bowYs,M['gel']),('Motor well cover',[-1.75,-1.52],M['gel'])]:
        verts=[];faces=[]
        for y in rows:
            w,k,s=station(y);verts.extend([(-max(0,w-.05),y,s-.026),(0,y,s-.006),(max(0,w-.05),y,s-.026)])
        for j in range(len(rows)-1):
            for i in range(2):a=j*3+i;faces.append((a,a+1,a+4,a+3))
        mesh(name,verts,faces,[finish],smooth=True)

def near_details(M):
    # Timber-look decking is inset within liner, not an untextured raised box.
    for i in range(9):
        x=(i-4)*.12;width=.114
        cube('Inset teak sole plank %02d'%i,(x,-.36,.131),(width,2.06,.025),M['teak'] if i%3 else M['grain'],.006,1)
    # Rounded individual helm/co-pilot chairs aligned with the reused seated
    # avatar. Seats are realistic in width and are above the cockpit sole.
    for x,tag in [(-.36,'Passenger'),(.36,'Helm')]:
        cyl(tag+' seat pedestal',(x,-.18,.145),(x,-.18,.32),.055,M['chrome'],14)
        cube(tag+' seat shell',(x,-.18,.365),(.43,.42,.105),M['gel'],.037,3)
        cube(tag+' cushion',(x,-.14,.431),(.405,.38,.102),M['cushion'],.045,3)
        b=cube(tag+' shaped back shell',(x,-.355,.64),(.435,.085,.43),M['gel'],.045,3);b.rotation_euler[0]=-.12
        b=cube(tag+' padded back',(x,-.305,.652),(.395,.082,.377),M['cushion'],.038,3);b.rotation_euler[0]=-.12
        pipe(tag+' seat piping',[ (x-.188,-.25,.465),(x-.19,.035,.465),(x+.19,.035,.465),(x+.188,-.25,.465)],.006,M['piping'],6)
    # Rear horseshoe bench.
    cube('Rear bench base',(0,-1.16,.32),(1.19,.42,.36),M['gel'],.045,3)
    cube('Rear bench cushion',(0,-1.14,.52),(1.14,.389,.108),M['cushion'],.040,3)
    cube('Rear bolster back',(0,-1.375,.665),(1.17,.12,.30),M['cushion'],.038,3)
    for x in [-.54,.54]:cube('Bench side bolster',(x,-1.12,.595),(.115,.37,.16),M['cushion'],.037,3)
    # Sculpted dash with two instruments, tiller and throttle. Pilot reaches
    # from the separate chair; no vehicle-brand or product logo.
    cube('Molded starboard helm console',(.34,.44,.392),(.42,.48,.51),M['gel'],.060,4)
    dash=cube('Graphite angled dashboard',(.34,.245,.665),(.385,.095,.19),M['black'],.035,3);dash.rotation_euler[0]=-.27
    for x in [.235,.36]:
        cyl('Round instrument housing',(x,.194,.71),(x,.178,.71),.045,M['black'],22)
        cyl('Instrument dial',(x,.177,.71),(x,.174,.71),.035,M['gauge'],22)
        pipe('Dial pointer',[(x,.171,.71),(x+.015,.171,.733)],.0025,M['black'],5)
    # Steering ring in X/Z plane, with distinct wheel anchor & spokes.
    wheel=(.34,.166,.624)
    ring=[(wheel[0]+.121*math.cos(2*pi*i/32),wheel[1]-.036*math.sin(2*pi*i/32),wheel[2]+.121*math.sin(2*pi*i/32)) for i in range(33)]
    pipe('Steering wheel - separate',ring,.014,M['black'],8)
    cyl('Steering hub',(.34,.18,.624),(.34,.142,.624),.036,M['chrome'],16)
    for a in [pi*.5,pi*7/6,pi*11/6]:cyl('Steering spoke',wheel,(wheel[0]+.106*math.cos(a),wheel[1]-.022*math.sin(a),wheel[2]+.106*math.sin(a)),.009,M['chrome'],8)
    cube('Throttle control housing',(.565,.286,.56),(.073,.16,.14),M['black'],.018,2)
    cyl('Throttle lever',(.565,.28,.625),(.565,.19,.718),.012,M['chrome'],8)
    ellipsoid('Throttle grip',(.565,.188,.719),(.075,.045,.036),M['black'],12,6)
    # Windshield is physically modeled with distinct panes. Opaque tinted
    # PBR approximation avoids transparent sorting and mobile overdraw.
    vs=[(-.55,.71,.66),(-.50,.56,.94),(-.26,.45,.97),(0,.42,.976),(.26,.45,.97),(.50,.56,.94),(.55,.71,.66),
        (-.55,.74,.61),(-.50,.70,.655),(-.26,.63,.665),(0,.60,.67),(.26,.63,.665),(.50,.70,.655),(.55,.74,.61)]
    # A curved wraparound screen is two gently sloping halves.
    fs=[(i,i+1,i+8,i+7) for i in range(6)];o=mesh('Wrapped petrol-tinted windshield',vs,fs,[M['glass']],smooth=True)
    solid=o.modifiers.new('Glazing thickness','SOLIDIFY');solid.thickness=.012
    pipe('Windshield stainless upper edge',vs[:7],.012,M['chrome'],7)
    for i in [0,2,4,6]:pipe('Windshield frame',[vs[i],vs[i+7]],.009,M['chrome'],7)
    # Bow rail, welded tapered stanchions and actual cleats.
    path=[(-.56,.97,.67),(-.46,1.34,.77),(-.29,1.64,.81),(-.12,1.91,.83),(0,1.99,.835),(.12,1.91,.83),(.29,1.64,.81),(.46,1.34,.77),(.56,.97,.67)]
    pipe('Bowed stainless bow rail',path,.013,M['chrome'],9)
    for x,y,z in [path[i] for i in [0,2,4,6,8]]:
        cyl('Bow rail stanchion',(x,y,station(y)[2]-.02),(x,y,z),.011,M['chrome'],8)
    for x,y in [(0,1.74),(-.58,-1.47),(.58,-1.47)]:
        zz=station(y)[2]-.012
        cyl('Mooring cleat foot A',(x-.038,y,zz),(x-.038,y,zz+.046),.012,M['chrome'])
        cyl('Mooring cleat foot B',(x+.038,y,zz),(x+.038,y,zz+.046),.012,M['chrome'])
        cyl('Mooring cleat',(x-.074,y,zz+.046),(x+.074,y,zz+.046),.012,M['chrome'])
    # Stainless grip rails beside the cockpit, low navigation light lenses.
    for s in [-1,1]:
        pipe('Cockpit grab rail '+str(s),[(s*.68,-.62,.54),(s*.68,-.55,.66),(s*.68,-.25,.66),(s*.68,-.18,.54)],.016,M['chrome'],8)
        cube('Navigation lens '+str(s),(s*.535,1.02,.607),(.075,.13,.055),M['navR' if s<0 else 'navG'],.016,2)
        for y in [-1.32,-.77,.10]:cube('Side nonslip step inset',(s*.695,y,.51),(.09,.24,.018),M['rubber'],.006,1)
    # Trimmed bow hatch and a coiled mooring line.
    cube('Foredeck anchor locker',(0,1.26,.614),(.42,.48,.034),M['gel'],.037,3)
    cube('Locker recessed pull',(0,1.22,.636),(.10,.04,.013),M['black'],.007,1)
    coil=[(.20+(.045+.0015*i)*math.cos(i*.36),1.03+(.045+.0015*i)*math.sin(i*.36),.611+.001*i) for i in range(46)]
    pipe('Coiled tan mooring painter',coil,.008,M['grain'],6)

def motor(M,far=False):
    # Black unbranded outboard, mounted on the real transom.
    cube('Outboard transom bracket',(0,-1.765,.29),(.30,.13,.34),M['black'],.024,2)
    if far:
        cube('Outboard cowling',(0,-1.91,.65),(.35,.27,.32),M['black'],.04,1)
        cube('Outboard lower casing',(0,-1.92,.13),(.16,.12,.68),M['black'],.018,1)
    else:
        cube('Outboard cowling | rounded', (0,-1.915,.645),(.35,.32,.355),M['black'],.068,4)
        cube('Outboard accent trim',(0,-1.917,.590),(.356,.321,.03),M['chrome'],.014,2)
        cyl('Steering pivot',(0,-1.86,.45),(0,-1.86,.59),.067,M['chrome'],14)
        cube('Tapered lower motor leg',(0,-1.91,.145),(.145,.12,.69),M['black'],.035,3)
        cube('Anti ventilation plate',(0,-1.94,-.075),(.31,.26,.021),M['black'],.012,2)
        # Propeller hub along shaft, trim and skeg stay within declared draft.
        cyl('Propeller hub',(0,-1.92,-.192),(0,-2.075,-.192),.041,M['chrome'],15)
        for i in range(3):
            a=2*pi*i/3;v=[]
            for r,da,yy in [(.025,-.20,-2.028),(.115,-.25,-2.046),(.117,.30,-2.066),(.035,.65,-2.044)]:
                v.append((r*math.cos(a+da),yy,-.192+r*math.sin(a+da)))
            o=mesh('Propeller blade %d'%i,v,[(0,1,2,3)],[M['chrome']],smooth=True);b=o.modifiers.new('Blade thickness','SOLIDIFY');b.thickness=.008
        mesh('Skeg',[(0,-1.96,-.19),(0,-1.86,-.313),(0,-2.02,-.29)],[(0,1,2)],[M['black']])

def far_details(M):
    for x in [-.36,.36]:
        cube('Seat base',(x,-.17,.40),(.40,.39,.24),M['cushion'],.025,1)
        cube('Seat back',(x,-.335,.65),(.40,.085,.39),M['cushion'],.025,1)
    cube('Rear bench',(0,-1.15,.45),(1.18,.43,.39),M['cushion'],.025,1)
    cube('Helm console',(.34,.44,.39),(.42,.48,.51),M['gel'],.04,1)
    mesh('Tinted windscreen LOD',[(-.5,.71,.63),(-.45,.50,.93),(.45,.50,.93),(.5,.71,.63)],[(0,1,2,3)],[M['glass']])
    cube('Cockpit sole',(0,-.35,.14),(1.05,2.05,.04),M['teak'],.01,1)

def preserve_parent(o,parent):
    w=o.matrix_world.copy();o.parent=parent;o.matrix_world=w

def join_meshes(objects,name,apply_axes=False):
    if not objects:return
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.join()
    o=bpy.context.object;o.name=name
    # Static material batches have a waterline-centered identity root. Bake
    # their axes after joining to retain tight exact object bounds.
    if apply_axes:bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    return o

def batch_static(root):
    scene=bpy.context.scene;bpy.context.view_layer.update()
    wheel=scene.objects.get('SteeringWheelPivot');prop=scene.objects.get('MotorPropellerPivot')
    for pivot,prefixes in [(wheel,('Steering wheel -','Steering hub','Steering spoke')),(prop,('Propeller hub','Propeller blade'))]:
        group=[o for o in scene.objects if o.type=='MESH' and o.name.startswith(prefixes)]
        if group:
            for o in group:preserve_parent(o,pivot)
            join_meshes(group,pivot.name+' mesh')
    ordinary=[o for o in scene.objects if o.type=='MESH' and o.parent==root and len(o.data.materials)==1]
    groups={}
    for o in ordinary:groups.setdefault(o.data.materials[0].name,[]).append(o)
    for k,v in groups.items():join_meshes(v,'Static | '+k,True)

def build(far=False):
    M=reset();hull(M,far)
    if far:far_details(M)
    else:near_details(M)
    motor(M,far)
    root=anchor('AIR_MotorLaunch_LOD1' if far else 'AIR_MotorLaunch_LOD0',(0,0,0))
    for o in list(bpy.context.scene.objects):
        if o!=root:o.parent=root
    # Stable named locators for seated avatar, interaction and visual wake.
    anchor('Waterline',(0,0,0),root)
    anchor('DriverSeat',(.36,-.14,.482),root)
    anchor('PassengerSeat',(-.36,-.14,.482),root)
    anchor('BoardingPort',(-.72,-.51,.485),root)
    anchor('BoardingStarboard',(.72,-.51,.485),root)
    anchor('WakeOrigin',(0,-2.085,0),root)
    anchor('MotorPropellerPivot',(0,-2.036,-.192),root)
    anchor('SteeringWheelPivot',(.34,.166,.624),root)
    batch_static(root)
    return root,M

def save_glb(path):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_apply=True,export_materials='EXPORT',export_extras=True,export_yup=True)
    print('GLB saved',path,os.path.getsize(path),flush=True)

def area(n,loc,target,power,size,color):
    bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.name=n;o.data.energy=power;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()

def render(M):
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=64
    scene.cycles.use_denoising=False;scene.render.resolution_x=1000;scene.render.resolution_y=700;scene.render.resolution_percentage=100
    scene.world.color=(.21,.21,.21);scene.view_settings.view_transform='AgX'
    scene.render.image_settings.file_format='PNG';scene.render.film_transparent=False
    plane=mat('Studio sweep','#C9D0CF',.82);cube('Studio stage',(0,0,-.36),(200,200,.06),plane,0)
    area('Key',(3,-2,6),(0,0,.25),950,5.2,(1,.93,.82));area('Fill',(-4,-1,3),(0,0,.3),670,4.3,(.80,.91,1));area('Edge',(1,5,4),(0,0,.32),1200,3.5,(1,1,1))
    bpy.ops.object.camera_add();cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=5.5
    for name,eye in [('3q',(4.2,5.6,3.8)),('interior',(-3.9,-4.7,4.8))]:
        cam.location=eye;cam.rotation_euler=(Vector((0,0,.24))-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=PROOF+'-'+name+'.png';bpy.ops.render.render(write_still=True)

build(True);save_glb(os.path.join(OUT,'motor-launch-far.glb'))
root,M=build(False);save_glb(os.path.join(OUT,'motor-launch-near.glb'))
if PROOF:render(M)
