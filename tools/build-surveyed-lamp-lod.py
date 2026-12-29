"""Derived Poly Haven CC0 street-lamp geometry. Run with Blender background mode.
Keep source GLB untouched; this LOD stores material placeholders, using the
original decoded materials/textures at runtime to avoid duplicate downloads.
"""
import bpy
from pathlib import Path
root=Path.cwd()
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(root/'assets/drone/avenue/street-lamp.glb'))
for obj in bpy.context.scene.objects:
    if obj.type!='MESH':
        continue
    bpy.context.view_layer.objects.active=obj
    modifier=obj.modifiers.new('Far lamp silhouette', 'DECIMATE')
    modifier.decimate_type='COLLAPSE'
    modifier.ratio=.11
    modifier.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier=modifier.name)
# Keep material names as stable runtime keys without duplicating textures.
for material in bpy.data.materials:
    material.use_nodes=False
bpy.ops.export_scene.gltf(filepath=str(root/'assets/drone/avenue/street-lamp-lod.glb'),export_format='GLB',export_materials='EXPORT',export_texcoords=True,export_normals=True,export_apply=True)
