# Revised Phase 5 — original material quality (review only)
The archival filename and `phase6-ground-pbr-proof.mjs` retain their original
prototype numbers; this revision integrates the approved material scope into
exact V5.4/Phase 4 review `ced6c94eef40b5fd711ca6186d9beeac12d723be`.
No geometry, roads, colliders, building/room layouts, campaign pixels,
project metadata, normal portfolio pages, or game controls changed.

## Original material improvements
- Soil/turf: original deterministic 256 px periodic albedo, tangent-space
  normal and packed AO(R)/roughness(G). Existing biome vertex colours and the
  original 40 m mesh UVs remain; use an 8 m material repeat.
- Pavers: matched AO/roughness from the existing original bevel/aggregate tile.
  Medium/High pack both in one texture. Low binds just the albedo (previously
  also allocated the existing normal map); no extra AO lookup.
- Existing original wall PBR colour/material identity remains. High enables
  modest broad vertical weathering without another texture lookup.
- High water near crests/troughs gains small transmission contrast using its
  existing wave equation; distance and Low gate it. No live reflection camera.
- Existing ACES/sRGB, real-sky HDRI sun alignment, bounded analytic fallback,
  High-only optional AO/bloom and soft PCF shadows remain; this patch does not
  introduce a new framebuffer, postprocessing allocation or geometry.

All generated texture pixels are original project code-derived materials.
Existing [Asphalt 01](https://polyhaven.com/a/asphalt_01), [Sunset in the
Chalk Quarry](https://polyhaven.com/a/sunset_in_the_chalk_quarry) and [Moonlit
Golf](https://polyhaven.com/a/moonlit_golf) remain existing Poly Haven CC0
derivatives in `avenue/CREDITS.md`. No new downloaded models or images.

## Memory and workload
Previous terrain: one 512×512 RGBA albedo (~1,398,101 GPU mip-chain bytes).
New Low terrain map: one 256×256 RGBA texture (~349,525 estimated GPU mip
bytes). High has three (~1,048,576 total). All three CPU pixel arrays are
786,432 bytes; packed texture is linear, albedo is sRGB. Paver likewise uses
one map Low, three Medium/High (all 256² RGBA). Each material explicitly
unbinds optional maps on actual downgrade, releases optional GPU texture
objects and restores the existing CPU pixels when upgraded. No per-frame
texture creation, no geometry changes, no added draws, no recompile/reupload
on a Medium↔High tier switch with the same material map binding.
Full-city draw/triangle counts change with other existing tier LOD/shadow
systems and are not solely material cost or hardware FPS.

## Compression audit
Exact `assets/drone/` GLB headers: 24 models (23,609,608 bytes), 9 with
`EXT_meshopt_compression` (4,261,360 whole-file bytes), 0 Draco/Basis
extensions, embedded image MIME references PNG 53, JPEG 40, WebP 54.
Meshopt runtimes already wired for greenery, personal avatar and Rocketbox
human assets. Existing Basis Universal JS/WASM in Three are runtime
transcoders, not encoders. This environment has Blender but no `toktx`,
`ktx`, `basisu`, gltf-transform or Compressonator CLI; no KTX2 encoding
or GPU compression was fabricated. Existing WebP/GLB and validated fallback
paths remain. Future explicit encoder-enabled phase should verify ETC1S sRGB
colour, UASTC linear normal/ARM, mip chains, supported WebGL extensions and
physical hardware memory before replacing original assets.

## Evidence
- `node tests/phase6-ground-pbr-proof.mjs`: deterministic colour/normal/ARM,
  material ownership and bindings, unchanged geometry, 36,130 visibly
  nonflat normal texels, actual release/reupload events.
- `node --test tests/drone-road-materials.test.js tests/drone-surface-v495.test.js tests/drone-visual-v4.test.js`: 14 passed.
- `node tests/drone-native-surface-proof.mjs`: llvmpipe GLES 3.2 compiled and
  linked all 11 variants, real shader output, moving tier rain; not browser FPS.
- `node tests/drone-visual-v4-integrated.mjs`: actual assembled CPU city with
  three quality tiers, all three day/weather presets, real Palm lamps, existing
  balloon, visual fallback and disposal, passed.
- Older `drone-scene-smoke.mjs` fails its obsolete pre-organic transport
  assertion (expects legacy width/clearance properties of the old flyover
  object). Exact baseline scene already uses `createOrganicRoads`; material
  changes do not edit transport. No threshold or test changed.
- `tests/phase5-material-browser.html` and .py: actual assembled Palm Avenue
  scene via portable Chromium/SwiftShader, no additional composer, fixed
  camera, same existing source models. Native WebGL Low/High clear sunset,
  High rainy night, downgrade and High reupload in day/fog all rendered
  GL error 0, 95.1–99.85% nonblack framebuffer pixels. Low captured only
  albedo GPU handles for each map, High uploaded all four optional maps
  (terrain and paver normal+ARM); downgrade released all four actual GPU
  handles and later upgrade restored them. Browser console errors 0.
  Real framebuffer capture (not the headless compositor's static logo);
  fixture captures the exact canvas PNG. Full-city build and user-entry
  High composer, camera gameplay, physical laptop/mobile FPS and hardware
  GPU memory must be checked separately after integration.
