# Downtown licensed street furniture

Two original artist-created Poly Haven assets were obtained as official 1K glTF downloads, using the exact file API metadata and validating every downloaded source MD5. This is not a web-page render/image, recreation, or unverified model.

- **Outdoor Table Chair Set 01**, James Ray Cock: https://polyhaven.com/a/outdoor_table_chair_set_01 — source asset shape and all three components retained (folding wooden table and two chairs). Source mesh 9,828 triangles; web-decimated 4,519 triangles.
- **Modular Street Seating**, Stuart Attenborrow: https://polyhaven.com/a/modular_street_seating — selected coherent original straight bench (seat, back, legs, suspension, crossbar, armrests), not loose kit connectors. Selected original 12,500 triangles; optimized 5,038 triangles.
- Source license: **CC0 1.0 Universal**, explicitly declared on both asset pages and https://polyhaven.com/license ; https://creativecommons.org/publicdomain/zero/1.0/ . No new use of the protected example renders.
- Offline deterministic source lock: `source-lock.json` holds original official download URL, byte count and MD5 for every fetched source file. The source files and unused modular pieces are not bundled into the browser game.
- Offline processing: Blender 4.3.2 import, source geometry decimation only for dense meshes with triangulation maintained, original UVs and materials preserved, floor normalization/metre scale, merged meshes by source material, 512px JPEG compressed texture maps, glTF binary export. Exact recipe at `scripts/bake-downtown-street-furniture.py`. `source-bake.json` records baked counts and measured extents.
- The actual runtime lazily loads the local optimized GLB only near the existing Downtown. Real model instances are surveyed against the existing roads, lane corridors, walkway clearances, buildings, lamps, gallery reserves and actual decoded authored pavement. No changes to normal portfolio, imagery, routes or controls.
