import bpy, math, os, sys, mathutils
from mathutils import Vector
base=os.environ.get('WOODLAND_SOURCE_DIR','woodland-source-trees');out=os.environ.get('WOODLAND_BAKE_DIR','woodland-baked');os.makedirs(out,exist_ok=True)

def bake(asset,variant=None):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.ops.import_scene.gltf(filepath=f'{base}/{asset}/{asset}.gltf')
 objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];print('objects',[(o.name,len(o.data.polygons),[round(x,2) for x in o.dimensions]) for o in objs],flush=True)
 if variant:
  for o in objs:
   if not o.name.startswith(variant):bpy.data.objects.remove(o,do_unlink=True)
  objs=[o for o in bpy.context.scene.objects if o.type=='MESH']
 for mat in bpy.data.materials:
  if 'twig' in mat.name or 'leaves' in mat.name:
   alpha=os.path.join(os.environ.get('WOODLAND_PHOTO_DIR','woodland-photographs'),('pine_sapling_small-twig_alpha.jpg' if asset.startswith('pine') else 'tree_small_02-leaves_alpha.jpg'))
   if os.path.exists(alpha):
    nt=mat.node_tree;shader=next((n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'),None);im=nt.nodes.new('ShaderNodeTexImage');im.image=bpy.data.images.load(alpha);im.image.colorspace_settings.name='Non-Color';nt.links.new(im.outputs['Color'],shader.inputs['Alpha']);shader.inputs['Roughness'].default_value=.95
    # Cycles honors Principled alpha; source JPG diffuse lacks embedded alpha.
 bpy.context.view_layer.update()
 coords=[o.matrix_world@Vector(co) for o in objs for co in o.bound_box];lo=Vector([min(v[i] for v in coords) for i in range(3)]);hi=Vector([max(v[i] for v in coords) for i in range(3)]);center=(lo+hi)/2;height=hi.z-lo.z;diam=max(hi.x-lo.x,hi.y-lo.y);print('bounds',list(lo),list(hi),flush=True)
 sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=16;sc.cycles.use_denoising=False;sc.render.resolution_x=384;sc.render.resolution_y=384;sc.render.resolution_percentage=100;sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.film_transparent=True;sc.view_settings.view_transform='Standard';sc.view_settings.look='None';sc.view_settings.exposure=0
 sc.world=bpy.data.worlds.new('Neutral woodland diffuse');sc.world.use_nodes=True;sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.73,.83,1,1);sc.world.node_tree.nodes['Background'].inputs[1].default_value=.35
 bpy.ops.object.light_add(type='SUN',rotation=(.55,-.4,-.6));sun=bpy.context.object;sun.data.energy=2.0;sun.data.angle=.16;sun.data.color=(1,.94,.84)
 bpy.ops.object.camera_add();cam=bpy.context.object;sc.camera=cam;cam.data.type='ORTHO';cam.data.clip_end=5000
 prefix=asset+('-'+variant[-1] if variant else '')
 for view,delta in [('side',Vector((1,-2,.07))),('top',Vector((.08,-.04,2)))]:
  cam.location=center+delta.normalized()*max(height,diam)*4;cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.ortho_scale=max(height,diam)*1.09 if view=='side' else diam*1.13
  sc.render.filepath=f'{out}/{prefix}-{view}.png';bpy.ops.render.render(write_still=True);print('BAKED',prefix,view,sc.render.filepath,flush=True)

bake('pine_sapling_small','pine_sapling_small_a');bake('pine_sapling_small','pine_sapling_small_b')
if os.path.exists(f'{base}/tree_small_02/tree_small_02.bin'):bake('tree_small_02')
