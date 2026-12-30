import bpy,math,os,random
from mathutils import Vector,Matrix
base=os.path.join(os.environ.get('WOODLAND_SOURCE_DIR','woodland-source-trees'),'pine_sapling_small');out=os.environ.get('WOODLAND_BAKE_DIR','woodland-baked');os.makedirs(out,exist_ok=True)
for kind in ['pine','fir']:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=base+'/pine_sapling_small.gltf');srcs=[o for o in bpy.context.scene.objects if o.type=='MESH'];geos=[]
 for o in srcs:
  co=[o.matrix_world@Vector(v) for v in o.bound_box];lo=Vector([min(p[i] for p in co) for i in range(3)]);hi=Vector([max(p[i] for p in co) for i in range(3)]);basePoint=Vector(((lo.x+hi.x)/2,(lo.y+hi.y)/2,lo.z));geos.append((o.data,o.matrix_world.copy(),basePoint,hi.z-lo.z))
 for mat in bpy.data.materials:
  if 'twig' in mat.name:
   nt=mat.node_tree;shader=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED');im=nt.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(os.path.join(os.environ.get('WOODLAND_PHOTO_DIR','woodland-photographs'),'pine_sapling_small-twig_alpha.jpg'));im.image.colorspace_settings.name='Non-Color';nt.links.new(im.outputs['Color'],shader.inputs['Alpha']);shader.inputs['Roughness'].default_value=.95
 bark=next(m for m in bpy.data.materials if 'bark' in m.name)
 for o in srcs:bpy.data.objects.remove(o,do_unlink=True)
 H=13 if kind=='pine' else 15;R=3.3 if kind=='pine' else 3.45;r=random.Random(781 if kind=='pine' else 291)
 bpy.ops.mesh.primitive_cone_add(vertices=16,radius1=.25,radius2=.015,depth=H,location=(0,0,H*.5));bpy.context.object.data.materials.append(bark)
 # Original mature canopy morphology from linked CC0 sapling meshes, used only
 # offline to bake impostors. This is not a runtime multi-million-tri tree.
 tiers=18 if kind=='fir' else 16;arms=9
 for j in range(tiers):
  t=j/(tiers-1);z=H*((.13 if kind=='fir' else .24)+t*(.80 if kind=='fir' else .69));radius=R*(1-t)**.70*(.93+.12*r.random())
  if kind=='pine':radius*=min(1,.83+t*1.25)
  radius=max(.35,radius)
  for k in range(arms if j<tiers-2 else 5):
   a=k*2*math.pi/arms+j*2.399+(r.random()-.5)*.32;length=radius*(.88+.16*r.random());geo,M,root,oldH=geos[(j+k)%len(geos)];direction=Vector((math.cos(a),math.sin(a),(-.15 if kind=='fir' else .18)+(r.random()-.5)*.12)).normalized();rot=direction.to_track_quat('Z','Y').to_matrix().to_4x4();scale=length/oldH;S=Matrix.Diagonal((scale*1.20,scale*1.20,scale,1));location=Vector((0,0,z+(r.random()-.5)*.24));obj=bpy.data.objects.new(f'{kind}-photo-branch-{j}-{k}',geo);bpy.context.collection.objects.link(obj);obj.matrix_world=Matrix.Translation(location)@rot@S@Matrix.Translation(-root)@M
 # Authentic vertical leading branch at crown tip.
 geo,M,root,hh=geos[0];obj=bpy.data.objects.new('leader',geo);bpy.context.collection.objects.link(obj);s=.9/hh;obj.matrix_world=Matrix.Translation(Vector((0,0,H-.9)))@Matrix.Diagonal((s*.60,s*.60,s,1))@Matrix.Translation(-root)@M
 sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.resolution_x=512;sc.render.resolution_y=512;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.film_transparent=True;sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=.35
 sc.world=bpy.data.worlds.new('Neutral woodland');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.81,.9,1,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.48
 bpy.ops.object.light_add(type='SUN',rotation=(.50,-.64,-.8));sun=bpy.context.object;sun.data.energy=2.3;sun.data.angle=.22;sun.data.color=(1,.96,.89)
 bpy.ops.object.camera_add();cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';center=Vector((0,0,H*.5));cam.data.clip_end=1000
 for view,delta in [('side',Vector((1,-2,.04))),('top',Vector((.035,-.025,2)))]:
  cam.location=center+delta.normalized()*H*5;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=H*1.08 if view=='side' else R*2.45;sc.render.filepath=f'{out}/mature-{kind}-{view}.png';bpy.ops.render.render(write_still=True);print('BAKED',kind,view,flush=True)
