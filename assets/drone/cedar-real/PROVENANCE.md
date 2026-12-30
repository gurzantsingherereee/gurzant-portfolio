# Cedar photographic street pilot
Original authored three-building replacement geometry in `build-cedar-real.py`, built against the previous measured source-local min/max envelopes and original city lot transforms. No external model or game files. Generic DESIGN GALLERY lettering is authored using local DejaVu Sans (no font binary distributed).

Photographic tiled PBR source reused from retained existing project derivatives:
- [Concrete Wall 008](https://polyhaven.com/a/concrete_wall_008), Charlotte Baglioni / Dario Barresi.
- [Brick Wall 001](https://polyhaven.com/a/brick_wall_001), Dimitrios Savva / Rob Tuytel.
Both published under [Poly Haven CC0](https://polyhaven.com/license). Exact original official-source checksum and derivative workflow: `../downtown/photo-facade/PROVENANCE.md`. The source WebP tiles are embedded as standard PNG in this self-contained original GLB for browser-compatible lossless decoding. Shared albedo, GL tangent normal, roughness/AO; correct sRGB vs linear through glTF. Source maps 512×512; Low albedo only, Medium adds AO/roughness, High also normal. GPU maps released on quality downgrade and scene release. No copied commercial property, brand or campaign asset.

Three existing Cedar mews parcels only: `cedar-mews-0-2-plot-0/1/2`, original exact measured envelope/scale/yaw, physical colliders, access ramps and road surface unchanged. Original kit used everywhere else; old textured proxies at distance and on asset failure. Geometry batches load only on nearby detailed kit selection (explicit all-ready test API may load assets eagerly). Atlas proxy unchanged at far aerial distances. No production publish.
