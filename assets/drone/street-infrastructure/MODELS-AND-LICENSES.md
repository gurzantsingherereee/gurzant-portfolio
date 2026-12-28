# Urban infrastructure kit — Gurzant portfolio review

No production changes. Offline render is actual imported GLB geometry, not browser screenshot or concept artwork.

## Sources and rights

CC0 original human-authored model sources downloaded from the official Poly Haven API. Their permissive licence allows modification and redistribution including in a public GLB. See [Poly Haven CC0 terms](https://polyhaven.com/en/license). Source attributions retained here and in the GLB metadata. Exact downloaded original files, byte counts and verified official API MD5 digests are in `source-checksums.json`.

| Named root | Original source | Author |
|---|---|---|
| WaterManhole | https://polyhaven.com/a/water_manhole_cover | Raunox |
| UtilityCabinet | https://polyhaven.com/a/utility_box_01 | James Ray Cock |
| MetalWasteBin | https://polyhaven.com/a/metal_trash_can | GurJas Studios |
| StreetBench | https://polyhaven.com/a/modular_street_seating | Stuart Attenborrow |
| MarketCrate | https://polyhaven.com/a/plastic_crate_02 | Fabi_G |

Selected and assembled compatible original components; simplified geometry, normalized orientations, preserved albedo/normal/occlusion/roughness/metallic materials. High uses 512px, Low 256px texture derivatives. No additional brand likeness or game content was acquired. `cc0-model-audit.json` stores the source-model triangle audit.

Original geometry for this portfolio: TrafficSignal, TrafficSignalArm, WayfindingPole, ReflectiveBollard, Guardrail4m, StormDrain, BusShelter, SlowSign. Source generator: `build-infrastructure.py`; generic fictional bilingual sign artwork, original PBR surface map patterns, no copied brands or interfaces. Signal optics include three distinct lens materials with emissive channels. Rasterized letters use installed open fonts; no font binary embedded. Original grate geometry overlays CC0 metal material https://polyhaven.com/a/metal_grate_rusty. Separate CC0 photoscan concrete pavers https://polyhaven.com/a/concrete_pavement, provided in `materials/` as 512px diffuse, OpenGL normal, and ARM JPEG derivatives. ARM = AO in R, roughness G, metallic B; albedo sRGB; normal/ARM linear. These materials retain actual source author and original source metadata in official API manifest JSON. No new vehicles downloaded: previously verified alternatives already exist in the city kit, and the generic web candidates did not warrant duplicate geometry.

## Placement and exact parser evidence

All roots +Y up, +Z front, intended meter units. Most center-footprint/ground origin; TrafficSignalArm pole at origin, arm extends +X and is a sidewalk-side arm, not a lane-spanning highway signal. Bus shelter opens +Z. Place on sidewalks and maintain clear access. Manhole top at Y=0, body below ground; place +.001 offset above asphalt. StormDrain root at roadY-.078+.001. Traffic signal lens materials named lens-red/lens-amber/lens-green; clone materials before state animations across different signals. 

| Root | Width × height × depth m | Triangles |
|---|---:|---:|
| WaterManhole | 0.691 × 0.068 × 0.691 | 3213 |
| UtilityCabinet | 0.52 × 1.119 × 0.432 | 2202 |
| MetalWasteBin | 0.67 × 0.972 × 0.554 | 3405 |
| StreetBench | 1.862 × 0.867 × 0.67 | 5434 |
| MarketCrate | 0.506 × 0.254 × 0.406 | 3796 |
| TrafficSignal | 0.49 × 3.995 × 0.77 | 1316 |
| TrafficSignalArm | 1.855 × 4.277 × 0.77 | 1424 |
| WayfindingPole | 1.03 × 2.845 × 0.38 | 286 |
| ReflectiveBollard | 0.26 × 0.94 × 0.26 | 240 |
| Guardrail4m | 4.035 × 1.045 × 0.377 | 240 |
| StormDrain | 0.785 × 0.078 × 0.426 | 264 |
| BusShelter | 4.14 × 2.71 × 1.85 | 666 |
| SlowSign | 0.73 × 2.545 × 0.38 | 274 |

## Delivery
`urban-infrastructure-kit.glb` 2,774,224 bytes SHA256 583099a9e902a4039cc5bc2570805bd98eabf50f803c23a65391a8bab63ee889.
`urban-infrastructure-kit-meshopt.glb` 2,521,444 bytes SHA256 745c12a2138c3a5bf147e5524f06b434a4e4c3300d42745c539f39711dab90cb.
`urban-infrastructure-lite.glb` 1,321,268 bytes SHA256 509707bbf7191a671bdf46458364f7414ba5601496e226803a8ee090b0b62867.
`urban-infrastructure-lite-meshopt.glb` 1,068,332 bytes SHA256 45803650feefeffe4b77f0d30f03088992dc8db740f72bb46ca56fb933420327.

All four passed actual Three.js GLTFLoader parse (CPU with bitmap decoding stub; actual buffer/geometry/material access, animation lens names, dimensions, all 13 model roots, presence of complete PBR texture references). Meshopt versions require setMeshoptDecoder(MeshoptDecoder). Each version totals 22,760 triangles at one instance of every root. Use standard lite for broadest browser support, lazy load once and clone/instance by need. Browser runtime GPU and FPS remain unverified. Full actual test output: `bounds-and-smoke.json`, script `smoke.mjs`. 

Browser build contains only the combined Lite GLB and this attribution/checksum documentation. The source generator, raw source downloads, full-resolution working variants and separate paver textures were retained as asset-preparation files outside the published runtime; do not interpret their filenames above as links bundled into this repository.
