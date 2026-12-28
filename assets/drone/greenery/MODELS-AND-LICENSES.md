# Runtime integration
Only the compressed tropical model is bundled in this patch as tropical-greenery.glb. The supplemental Poly Haven grass/plant files and uncompressed model mentioned below are retained as local optional source assets, not bundled.

# Citywide tropical greenery kit — original geometry and verified CC0
## Original authored models
The seven named model roots in greenery-kit.glb and greenery-kit-meshopt.glb were authored for Gurzant Singh's original portfolio game in build-greenery.py. Dense palm leaflets are real layered bent surfaces with 25 fronds per crown. Banyan and neem-type tree models have real forked branches, root flares, aerial roots (banyan), and irregular foliage silhouettes made with masked, original hand-coded botanical leaf clusters. Flower verge, potted foliage and flowering hedge use original geometry and/or procedural botanical cards. No third-party game meshes, no AI-generated image textures, no copied branded models.
Palm bark diffuse, normal and ARM from official photographer/artist source: [Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark), Dimitrios Savva photography / Rico Cilliers processing, CC0 under https://polyhaven.com/en/license. Verified direct original source bytes against official API MD5; resized from 1K JPGs to 512 px JPEG to embed. Leaf PBR textures and raster cluster maps are original procedural art.
All models tested with real Three.js GLTFLoader (CPU, mocked image decoding), standard and meshopt variants. All expected roots, PBR/mask binding and exact AABB checked. Separate root transforms from quantization retained via wrapping Group or local-matrix multiplication.
| Root | Width x height x depth (m) | Triangles |
|---|---:|---:|
| PalmCoconut | 6.982 x 8.432 x 7.401 | 17,134 |
| PalmRoyal | 7.144 x 9.492 x 6.956 | 17,134 |
| BanyanCanopy | 10.730 x 7.719 x 10.851 | 6,368 |
| NeemCanopy | 10.059 x 8.564 x 9.617 | 6,192 |
| BougainvilleaHedge | 5.538 x 1.482 x 2.210 | 2,210 |
| PottedTropical | 1.750 x 1.546 x 1.769 | 750 |
| FlowerVerge | 2.917 x 0.514 x 1.321 | 5,888 |
Total 55,676 triangles. Exact min/max local AABBs in bounds-and-smoke.json. Near ground y=0; foliage canopy AABB should not be treated as a completely solid flight collider. Use trunk radius for pedestrian/car collision and canopy height sphere/multiple soft colliders if necessary; do not block the entire wide sidewalk with canopy AABB.
- greenery-kit.glb 3,034,312 B, standard KHR_mesh_quantization, SHA256 c5236a75ca9184ba15454cf972365182a7789721714df091824a5dfe0a86661c.
- greenery-kit-meshopt.glb 1,815,216 B, requires MeshoptDecoder, SHA256 497f35f7d3304c9c4998bfe8dba1482754cff72ae01ed71f8a9115a77fa40ed9.
The comparison PNG is actual offline Blender render of old thin palm and old faceted tree versus new lush geometry, not a generated concept or browser screenshot. Aim to instance few near palms at full detail, replace distant palms with previous light models, lower grass count on mobile, use distance/zone culling, and keep alpha-tested (not blended) foliage for reliable depth and shadows.
## Additional actual CC0 model props
Sources: https://polyhaven.com/a/grass_bermuda_01, https://polyhaven.com/a/periwinkle_plant, https://polyhaven.com/a/pachira_aquatica_01; Poly Haven's human-authored public-domain assets. Official direct sources checksum verified via API MD5; modified only by selecting variants, ground-centering, grouping/merging, rescaling texture maps to 512px, exporting to GLB. Provenance embedded in GLBs.
- cc0-grass-instancing.glb 241,360 B SHA256 6edd2536809987b4c515d670cc9919ea1944ac45c40d566a201c0af2494c53ed. Three named centered grass meshes, GrassBladeA (17 tris), GrassBladeB (20 tris), GrassSeedling (147 tris). Recommended for scattered instancing.
- cc0-landscape-props.glb 1,621,968 B SHA256 c91139e9492dbbfdedb7fafe56f4491114dad3c0967b728ba4d22007926cb741. Named roots GrassPatch (3722 tris), GrassPatchLush (6012), PeriwinkleSmall (1478), PeriwinkleBloom (4108), PachiraTropical (5091). Actual Three GLTFLoader parse and ground/bounds/PBR checks passed. Use occasional foreground patches/planters only, not entire city.
- The proposed Island Tree 02 source was not downloaded as a full mesh due to 1,072,213 triangles and 40.7MB mesh buffer. Official metadata verified. Original broadleaf masked canopy is better suited to this game's web budget.
No source files or edits published to public repo by asset worker.
