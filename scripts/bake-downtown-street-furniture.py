# Original Poly Haven CC0 source assets, using verified 1K glTF downloads.
import bpy, pathlib, json, math, sys
from mathutils import Vector
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
if len(args)!=2: raise SystemExit('Usage: blender -b --python scripts/bake-downtown-street-furniture.py -- SOURCE_DIR OUTPUT_DIR')
src=pathlib.Path(args[0]);out=pathlib.Path(args[1]);out.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
defs=[('CafeSet','outdoor_table_chair_set_01',None),('StreetBench','modular_street_seating',{'crossbar','legs_double','legs_single','suspended_support_01','back_support_r','back_support_l','arm_rest_01','arm_rest_02','seat','seat_back'})]
report={}
for label,name,keep in defs:
 old=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=str(src/name/(name+'.gltf')))
 objs=[o for o in bpy.data.objects if o not in old and o.type=='MESH']
 for o in list(objs):
  if keep is not None and o.name not in keep:
   objs.remove(o);bpy.data.objects.remove(o,do_unlink=True)
 original=sum(len(o.data.polygons) for o in objs)
 # Keep the source furniture profile and slats (low face counts); decimate
 # only high-density authored cast/curved support geometry.
 for o in objs:
  bpy.ops.object.select_all(action='DESELECT');o.select_set(True);bpy.context.view_layer.objects.active=o
  if len(o.data.polygons)>500:
   mod=o.modifiers.new('Web simplification, source silhouette',type='DECIMATE');mod.ratio=.46 if label=='CafeSet' else .33;mod.use_collapse_triangulate=True
   bpy.ops.object.modifier_apply(modifier=mod.name)
  bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 corners=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box]
 mins=[min(v[i] for v in corners) for i in range(3)];maxs=[max(v[i] for v in corners) for i in range(3)]
 center=Vector(((mins[0]+maxs[0])*.5,(mins[1]+maxs[1])*.5,mins[2]))
 for o in objs:o.location-=center
 bymat={}
 for o in objs:bymat.setdefault(o.data.materials[0].name,[]).append(o)
 root=bpy.data.objects.new(label,None);S.collection.objects.link(root);root['sourceAsset']=name;root['license']='CC0'
 merged=[]
 for i,(mat,parts) in enumerate(bymat.items()):
  bpy.ops.object.select_all(action='DESELECT')
  for o in parts:o.select_set(True)
  bpy.context.view_layer.objects.active=parts[0]
  if len(parts)>1:bpy.ops.object.join()
  o=bpy.context.object;o.name=label+'_material_'+str(i);o.parent=root;merged.append(o)
 tris=0
 for o in merged:o.data.calc_loop_triangles();tris+=len(o.data.loop_triangles)
 report[label]={'source':name,'sourceTriangles':original,'triangles':tris,'width':maxs[0]-mins[0],'depth':maxs[1]-mins[1],'height':maxs[2]-mins[2],'materials':len(merged)}
for image in bpy.data.images:
 if image.size[0]>512 or image.size[1]>512:
  scale=512/max(image.size);image.scale(round(image.size[0]*scale),round(image.size[1]*scale));image.pack()
bpy.ops.export_scene.gltf(filepath=str(out/'downtown-furniture.glb'),export_format='GLB',export_yup=True,export_extras=True,export_image_format='JPEG',export_jpeg_quality=82,export_unused_images=False,export_unused_textures=False)
(out/'source-bake.json').write_text(json.dumps(report,indent=2))
print(report)
