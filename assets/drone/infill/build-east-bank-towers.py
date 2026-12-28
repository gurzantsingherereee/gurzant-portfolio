"""Derived original geometry from portfolio owner's existing downtown tower authoring source.
No external game assets or copied towers; material/window/roof geometry inherits existing licence."""
from pathlib import Path
import json
SRC=Path.cwd()/'assets/drone/downtown/build-downtown.py'
# Reuse all source architecture/math/material routines, without original city placements/render/export.
exec(SRC.read_text().split('coll=[]')[0],globals())
types=[('EastBankResidential',9.4,9.4,22,1),('EastBankOffice',10.8,9.6,31,2),('EastBankTerraced',12,10,25,0),('EastBankCrown',10.6,10.8,38,3)]
bounds={}
for name,w,d,h,typ in types:
 batches.clear();tower(0,0,w,d,h,typ,False)
 vertices=[];faces=[];material_indices=[];materials=[]
 for matname,(vs,fs) in batches.items():
  if not fs:continue
  offset=len(vertices);vertices.extend(vs);faces.extend(tuple(i+offset for i in face) for face in fs);material_indices.extend([len(materials)]*len(fs));materials.append(M[matname])
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
 obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
 for m in materials:mesh.materials.append(m)
 for polygon,i in zip(mesh.polygons,material_indices):polygon.material_index=i
 # glTF +Y up, +Z = Blender -Y. Use true measured source local footprint.
 gltf=[(x,z,-y) for x,y,z in vertices];bounds[name]={'min':[min(v[i] for v in gltf) for i in range(3)],'max':[max(v[i] for v in gltf) for i in range(3)],'triangles':sum(len(f)-2 for f in faces)}
bpy.ops.export_scene.gltf(filepath=str(Path.cwd()/'east-bank-towers.glb'),export_format='GLB',export_yup=True)
Path('east-bank-tower-bounds.json').write_text(json.dumps(bounds,indent=2))
