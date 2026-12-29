# Palm Avenue asset manifest

This first road-level section uses the original Downtown-to-Creative Quarter connector. Original VillaTerracotta, VillaModern, VillaBalcony, PalmTall, PalmLean, Hedge, Fence and GardenWall geometry and PBR surface maps were authored for Gurzant's portfolio preview; no copied city/game assets or real private residential addresses. The kit is locally optimized, authored footprint-center roots retain their transforms. Original parked city fleet is reused. Houses, park, bus shelter and signage are fictional.

- [Asphalt 01](https://polyhaven.com/a/asphalt_01) — Poly Haven, CC0, 512 px optimized WebP diffuse, GL normal and ARM (AO R, roughness G, metalness B), tiled at four metres on actual shared road segment.
- [Street Lamp 01](https://polyhaven.com/a/street_lamp_01) — Poly Haven CC0, self-contained optimized GLB with 512px PBR maps, repeated with instancing.
- [Concrete Road Barrier](https://polyhaven.com/a/concrete_road_barrier) — Poly Haven CC0, self-contained optimized GLB with 512px PBR maps.
- [Sunset in the Chalk Quarry](https://polyhaven.com/a/sunset_in_the_chalk_quarry) — Poly Haven CC0, user-provided source, linear RGBE 512px resized local copy. Environment lighting/reflections only; not a background photograph.
- [Moonlit Golf](https://polyhaven.com/a/moonlit_golf) — Poly Haven CC0, user-provided source, linear RGBE 512px resized local copy. Environment lighting/reflections only; not a background photograph.
- [Poly Haven CC0 license](https://polyhaven.com/en/license).

No unverified Google satellite map or unlicensed uploaded bus asset was used. Bus-stop boarding and villa interiors are not part of this first slice. Existing district/story rooms and portfolio content remain unchanged.

### Surveyed lamp distance geometry (V4.9.4)
`street-lamp-lod.glb` is a CC0 derivative of the existing Poly Haven Street Lamp 01 asset above. The original 9,945-triangle source is unchanged; the 1,092-triangle far silhouette was generated offline with Blender's 11% mesh decimation and exported with source UVs and material names, without images/textures. Runtime shares the original named PBR materials and surveyed placements. Regenerate from project root with `blender -b --python tools/build-surveyed-lamp-lod.py`.
