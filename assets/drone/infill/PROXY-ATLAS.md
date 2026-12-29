# AIR distant architecture atlas

The shared 800×560 WebP is an original derivative of the two existing authored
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
decode, tinted profile shells remain visible; the same original close-range
GLBs continue loading independently. One shared texture/material per scene is
released at exit, including a late-arriving load.

- Compressed file: 83,384 bytes. Decoded RGBA: 1,792,000 bytes; approximate
  GPU mip-chain allocation: 2,389,333 bytes.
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
