# Original satellite-inspired map shading

This is offline cartographic work, not satellite photography. No third-party tiles, copied game maps or external models. The renderer samples the exact existing continental profile using the same canonical Capital-bay geography as the playable world. Two deterministic textures are visual aids, not new meshes or claims of finished distant cities. Shading exaggerates vertical relief only for readability; biome blends and grain are stylistic. All authoritative coast, water, road, rail, and station geometry remains in the existing persistent SVG. The exact local Capital terrain and geographic features continue to override the coarse textures.

Regenerate (Python needs NumPy, Pillow and SciPy):
```
node tools/map-atlas/sample-relief.mjs /tmp/air-atlas.f32
python tools/map-atlas/render-relief.py /tmp/air-atlas.f32 assets/drone/atlas-relief.webp
node tools/map-atlas/sample-relief.mjs /tmp/air-atlas-region.f32 --regional
python tools/map-atlas/render-relief.py /tmp/air-atlas-region.f32 assets/drone/atlas-capital-region.webp --regional
```
National image: 1536×864, 1,327,104 actual macro coordinates, full 2,000×1,125 km bounds. Regional image: 1024×768, 786,432 actual source coordinates within x −120..120 km and z −130..50 km, with feathered edge. Retained physical Capital, exact water and transport data retain priority. Static images cost ~9 MiB of decoded RGBA combined if both decoded; no frame-by-frame canvas draws, new GPU scene textures or additional live terrain sampling. The regional texture appears only at closer zoom; no extra physical terrain loads.

At local zoom only, the map also shades actual retained Capital ground from the very same 5,233 signed-water/height samples already used for physical shoreline. These cached tint paths add no physical terrain queries; vector water overrides their dry ground fill. At broad zoom, the local LOD hides to avoid a visibly squared sampling envelope, while the nationally authored physical bay remains visible.
