# AIR Phase 5 asset/decoder and graphics budget audit

Baseline: exact Phase 4 review commit ced6c94eef40b5fd711ca6186d9beeac12d723be.
Sizes are measured from existing checked-in binary files using
`python tools/audit-air-assets.py`. This is a reproducible source asset audit,
not a real GPU profiler. File sizes are decimal bytes. Existing CPU/graphics
tests and quality tiers remain unchanged by transport changes.

## Actual GLB formats and decompression

- 27 GLB representations: 24 raw GLBs, two original gzip `.glb.bin`
  assets, one generic-fleet gzip duplicate. Total stored bytes 25,815,344;
  total expanded GLB bytes 38,888,236 includes raw+gzip duplicate fleet;
  these are not session fetch totals.
- Only the tropical greenery kit and eight Rocketbox models require
  `EXT_meshopt_compression` (bundled Three MeshoptDecoder 0.22); these
  models already use Meshopt and hold existing procedural/model fallback
  when optional hydration cannot decode. The eight Rocketbox models also
  require EXT_texture_webp. The other quantized GLBs use KHR_mesh_quantization,
  not Draco. Original downtown and east bank gzip is **transport
  compression**, not a new geometry codec.
- **Zero required KHR_draco_mesh_compression, KHR_texture_basisu,
  KTX2 files, or GPU block-compressed texture formats** in existing checked-in
  model/texture sources. Bundled Three contains Draco JS/WASM decoder files,
  Draco JS encoder, Basis JS/WASM transcoders and KTX2Loader, but no checked-in
  KTX2/Basis encoder/tool or standalone Draco CLI/verified pipeline.
  They are not newly wired, shipped or requested. Do not claim support or
  texture VRAM savings from these unused decoder files. Meshopt is actual
  tested geometry decoding; PNG/JPEG/WebP are transfer/storage only.
- The original Downtown/east-bank runtime unconditionally used native
  DecompressionStream on a body; on absent native support or HTTP-decoded
  GLB it could reject. Both now use bounded local byte inspection, native
  decompression if usable and bundled MIT fflate fallback verifying size/CRC,
  raw GLB header. Generic fleet tries its existing gzip and only retries
  original raw identical GLB for missing/corrupt response; no double download
  on success. No new CDN decoder, added runtime service or altered geometry.
- New optional production-only compressed original infill emitted
  deterministically at build, 3,436,312 B raw → 812,454 B gzip (2,623,858
  B / 76.36% stored asset payload saving). gunzip exact source equality
  verified. Raw fallback remains an identical original GLB (added deployment
  file overhead 812,454 B); only one model asset request on successful
  compressed path. Dev/custom Vite builds safely use raw URL. This does not
  prove actual Cloudflare transfer saving when HTTP brotli/gzip already
  compresses raw payloads; compare host response headers and actual network
  transfer in a future deployment test.

## Binary model inventory

`RGBA8 mip estimate` assumes a single four-byte-per-pixel GPU allocation
of each embedded source image plus ideal full mip chain (4/3 factor).
Actual GPU textures may share, duplicate, downsample, use other formats,
not generate mipmaps, or be absent on Low. GLB geometry buffer/decoded
vertex allocations aren't included in image costs.

| Asset (relative to assets/drone) | Stored B | Expanded GLB B | Images / formats | Required extensions | RGBA8 mip estimate B |
|---|---:|---:|---|---|---:|
| `avenue/avenue.glb` | 1,111,744 | 1,111,744 | 9 png | mesh_quantization | 442,368 |
| `avenue/road-barrier.glb` | 625,888 | 625,888 | 3 jpeg | mesh_quantization | 4,194,304 |
| `avenue/street-lamp-lod.glb` | 42,672 | 42,672 | none | none | 0 |
| `avenue/street-lamp.glb` | 393,336 | 393,336 | 3 jpeg | mesh_quantization | 4,194,304 |
| `bazaar/architecture.glb` | 1,902,568 | 1,902,568 | 8 png | none | 393,216 |
| `bazaar/street-props.glb` | 810,732 | 810,732 | 8 png | none | 393,216 |
| `boats/motor-launch-far.glb` | 62,196 | 62,196 | none | none | 0 |
| `boats/motor-launch-near.glb` | 535,624 | 535,624 | none | none | 0 |
| `character-assets/golden-retriever-grab3d-web.glb` | 4,637,432 | 4,637,432 | 3 jpeg | none | 16,777,216 |
| `downtown/downtown.glb.bin` | 1,668,335 | 12,142,144 | none | none | 0 |
| `greenery/tropical-greenery.glb` | 1,815,216 | 1,815,216 | 5 png, 3 jpeg | meshopt_compression, mesh_quantization | 4,958,891 |
| `humans/Business_Female_01.glb` | 307,820 | 307,820 | 7 webp | meshopt_compression, texture_webp, mesh_quantization | 9,786,709 |
| `humans/Delivery_Male_01.glb` | 262,624 | 262,624 | 6 webp | meshopt_compression, texture_webp, mesh_quantization | 8,388,608 |
| `humans/Female_Adult_05.glb` | 317,868 | 317,868 | 7 webp | meshopt_compression, texture_webp, mesh_quantization | 9,786,709 |
| `humans/Female_Adult_08.glb` | 339,072 | 339,072 | 7 webp | meshopt_compression, texture_webp, mesh_quantization | 9,786,709 |
| `humans/Female_Adult_14.glb` | 386,644 | 386,644 | 7 webp | meshopt_compression, texture_webp, mesh_quantization | 9,786,709 |
| `humans/Male_Adult_02.glb` | 299,508 | 299,508 | 7 webp | meshopt_compression, texture_webp, mesh_quantization | 9,786,709 |
| `humans/Male_Adult_08.glb` | 326,748 | 326,748 | 7 webp | meshopt_compression, texture_webp, mesh_quantization | 9,786,709 |
| `humans/Male_Adult_15.glb` | 205,860 | 205,860 | 6 webp | meshopt_compression, texture_webp, mesh_quantization | 8,388,608 |
| `humans/rocketbox-anims-female.glb` | 453,796 | 453,796 | none | none | 0 |
| `humans/rocketbox-anims-male.glb` | 474,440 | 474,440 | none | none | 0 |
| `infill/east-bank-towers.glb.bin` | 323,740 | 2,456,148 | none | none | 0 |
| `infill/infill.glb` | 3,436,312 | 3,436,312 | 17 png | mesh_quantization | 2,337,451 |
| `street-infrastructure/urban-infrastructure-lite.glb` | 1,321,268 | 1,321,268 | 24 jpeg, 6 png | mesh_quantization | 9,764,864 |
| `vehicles/generic-fleet.glb` | 680,336 | 680,336 | none | mesh_quantization | 0 |
| `vehicles/generic-fleet.glb.gz` | 213,661 | 680,336 | none | mesh_quantization | 0 |
| `vehicles/mclaren.glb` | 2,859,904 | 2,859,904 | 4 jpeg | mesh_quantization | 48,933,547 |

Total hypothetical embedded image storage ≈ 167.9 MB with one allocation
per image entry across all source GLBs, excluding player attire, portfolio
artwork, runtime material maps, HDRI/PMREM, render targets and GPU geometry.
This sum is **not a resident VRAM figure**. In particular the optional
McLaren source four JPEG images yield an estimated 48.9 MB mipmapped RGBA8;
the Goldie source's three JPEG images ≈16.8 MB. The current source is already
licensed, so do not automatically downsample/re-encode its artistry without
separate visual proof. Existing near-human source budgets and lazy loaders
avoid retaining every character at once.

## Standalone model-adjacent textures

| Asset | Resolution | Stored B | RGBA8 mipped estimate (for WebP only) B |
|---|---|---:|---:|
| `avenue/asphalt_arm_512.webp` | 512×512 | 284,336 | 1,398,101 |
| `avenue/asphalt_diff_512.webp` | 512×512 | 36,606 | 1,398,101 |
| `avenue/asphalt_normal_512.webp` | 512×512 | 524,800 | 1,398,101 |
| `avenue/moonlight_512.hdr` | 512×256 | 426,539 | 0 |
| `avenue/sunset_512.hdr` | 512×256 | 403,932 | 0 |
| `downtown/sky-clear-1k.hdr` | 1024×512 | 1,061,624 | 0 |
| `downtown/sunset.hdr` | 512×256 | 294,572 | 0 |
| `entry-drone.webp` | 610×299 | 62,236 | 972,747 |
| `environment/cumulus.webp` | 1024×512 | 48,208 | 2,796,203 |
| `infill/proxy-atlas.webp` | 800×560 | 83,384 | 2,389,333 |
| `player-wardrobe/black-jacket.webp` | 512×512 | 33,926 | 1,398,101 |
| `player-wardrobe/explorer-face-normal.webp` | 768×768 | 51,410 | 3,145,728 |
| `player-wardrobe/explorer-face.webp` | 768×768 | 58,542 | 3,145,728 |
| `player-wardrobe/explorer-leather.webp` | 768×768 | 51,410 | 3,145,728 |
| `player-wardrobe/explorer-normal.webp` | 768×768 | 9,990 | 3,145,728 |
| `player-wardrobe/explorer-roughness.webp` | 256×256 | 3,684 | 349,525 |
| `player-wardrobe/jacket-normal.webp` | 512×512 | 34,508 | 1,398,101 |
| `player-wardrobe/olive-knit.webp` | 512×512 | 16,108 | 1,398,101 |
| `player-wardrobe/red-jacket.webp` | 512×512 | 30,482 | 1,398,101 |


19 named standalone sources: 15 WebPs (1,329,630 B stored; estimated
28.9 MB RGBA8 mip allocation if all loaded) plus 4 RGBE HDRIs (2,186,667 B
stored). HDRIs decode to half/float texture formats, not ordinary
RGBA8; no HDR/PMREM VRAM claim from file bytes. Login/UI preloader image
is ordinary 2D WebP and may never be a GPU game texture.

## Existing tier policies and concrete budgets

| Existing gate | Low | Medium | High |
|---|---:|---:|---:|
| Detailed ordinary building selection cap | 34 | 65 | 112 |
| Near detail radius (m) | 78 | 112 | 148 |
| Resident count target (nearby selection cap) | 10 | 18 | 28 |
| Shadows (single sun) | disabled | 1024 @8 Hz | 2048 @15 Hz |
| Near full fleet moving models | 4 | 7 | 10 |
| Pooled ground headlights | 6 | 9 | 12 |
| Active rain vertices | 480 | 840 | 1700 |
| Non-shadow local lamp pools | 2 | 3 | 5 |

References: `streaming-policy.js`, `VISUAL-QUALITY.md`, fleet and green
kit existing local source records. 60m city chunks, silhouette budgeted
by altitude/distance/frustum; ordinary full detail goes to zero at 56 m
above surface. Optional character source hydration serializes decode,
caches at most one warm extra source. Existing scene-owned proxy atlas
uses original full/fallback textures, both disposed during Exit.
Render maps, draw calls, live textures, CPU/GPU memory and physical device
frame rate need actual integrated scene profiling at the user's device.
This worker made **no new numerical frame-rate claim**; transit compression
alone cannot fix shader draw and geometry bottlenecks.

## Verification and limitations

- Exact 4 transport tests include actual gzip native, no native/JS fallback,
  throwing native, HTTP-autodecompressed response, header/CRC/length
  corruption, exact raw fallback after failed compressed response, abort.
- Real CPU Three source-loader proof: native absent, actual Downtown 66
  mesh primitives, both Infill kits loaded, exactly one gz+one raw fleet
  request under deliberately corrupt transport. Existing scene 12 quality /
  weather / time combinations and disposal passed with native disabled.
  Images in CPU GLTF test are decoding stubs; source bytes and geometry are
  actual. No GPU / physical laptop / iPhone FPS claim.
- Production build succeeded, generated optional infill gzip and original
  raw fallback; hash/decompressed equality compared, original files untouched.
- KTX2 encoders unavailable in current environment; don't download unverified
  source or convert owner/brand art merely to claim optimization. For future
  texture work, verify license, alpha/linear color normal and ARM maps,
  actual GLTFLoader/KTX2Loader target detection, standalone raw fallback and
  visual comparatives on real hardware. Existing Meshopt sources remain.
