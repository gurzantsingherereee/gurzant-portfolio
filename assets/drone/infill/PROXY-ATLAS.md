# AIR distant architecture atlas

The shared 1200×840 WebP is an original derivative of the two existing authored
AIR infill GLBs (`infill.glb` and `east-bank-towers.glb.bin`); no external
images, models, logos, campaigns or downloads were introduced. Source rights
carry through from MODELS-AND-LICENSES.md and EAST-BANK-TOWERS-LICENSE.md.
`bake-proxy-atlas.py` reproducibly depth-rasterizes the four facade orientations
and roof view of each of the 14 source model types, with source material
colors, original miniature fictional shop signs, restrained local depth
occlusion and guarded tile edges. No realtime secondary render pass.

The proxy meshes now use the projected surfaces over model-specific stepped,
gabled, setback and chamfered shells, within the source model envelope. All
existing GLB transforms, building/district locations, collision data and
detail-selection budgets are unchanged. The map is loaded asynchronously
only after Drone Mode initializes. While loading, or if the atlas cannot
decode, a tiny synchronous texture from the exact same original atlas remains
visible; the original close-range GLBs continue independently. No tint-only
proxy flash. One shared texture/material per scene is released at Exit,
including a late-arriving full atlas load. The fallback is disposed as soon
as the original full-resolution image is ready.

The embedded `proxy-atlas-fallback.json` is a derivative of the updated
original WebP (SHA-256 in its manifest; verified in the proof). It has the same
14×5 tile layout and UVs; each 120px tile is resized individually to 20px with
Pillow Lanczos, then the 200×140 result is quantized to 96 colors using
MEDIANCUT without dithering. The manifest stores palette RGB and pixel indices
as base64; the runtime expands them to 112,000 RGBA bytes with bottom-up row
order matching Three's default WebP upload. Approximate GPU mip-chain memory:
149,333 bytes. No extra texture request, artwork, model, geometry, licence or
draw pass. The fallback inherits the original asset provenance and permission
documented above; it is not a separate third-party asset. Original source
model backs with no windows are not artificially changed.

- Compressed file: 134,902 bytes. Decoded RGBA: 4,032,000 bytes; approximate
  GPU mip-chain allocation: 5,376,000 bytes. The same one texture/material and model-specific shells remain; 2.25× more texels, about 51.5 KB additional transfer. No new triangles or draws.
- Actual 403 retained buildings; maximum 13 model batches unchanged.
- Existing fixed aerial proof, High (347 proxies): 16,688→13,464 proxy
  triangles; Low (335 proxies): 16,112→13,008. Both retain 12 draw batches.
- 14 original model profiles each have 24–48 triangles; no increase in
  active draw batches. No per-model texture load, raymarch or extra shadow.
- `node tests/infill-proxy-atlas-proof.mjs` proves each face's own tile UVs,
  measured envelope, triangle budget, and texture ownership/failure/exit
  lifecycle. `node tests/drone-infill-buckets-smoke.mjs` proves exact
  403-building visibility partition, transforms, culling and budgets.
- Physical hardware FPS not measured.
