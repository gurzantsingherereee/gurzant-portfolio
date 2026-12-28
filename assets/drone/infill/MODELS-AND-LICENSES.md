# Original mixed-use urban infill
All five original real-scale models were authored as geometry in build-infill.py specifically for Gurzant Singh's portfolio, with authored procedural plaster, brick, timber and stone PBR base/normal/ARM textures. No third-party or game meshes, downloaded architectural assets, copied brand identity or real-client claims. Generic fictional signs use locally available Noto Sans Devanagari, Noto Sans Gurmukhi (SIL OFL) and DejaVu Sans Condensed Bold glyph rasterization; no font binaries redistributed. No AI image-generated texture or model imported.

## Named model contract
GLTFLoader parse actual standard and meshopt GLBs, exact root names with footprint around local origin, +Z frontage, +Y up, ground at y=0.
- InfillDecoCafe — rounded Deco corner, horizontal bands, curved wrap glazing, café entrance and Punjabi generic sign, stepped roof tower. W×H×D incl canopy 11.115×11.545×11.090 m, 4,740 tris.
- InfillHeritage — three upper floors with front recessed bays, sandstone jharokhas, projecting balconies, shutters, AC units, striped shop awnings and roof parapet. 10.720×14.275×10.731 m, 12,088 tris.
- InfillStudio — brick adaptive reuse building, metal storefront/industrial glazing, sawtooth workshop skylights, shaded loading and fictional creative studio sign. 12.470×11.175×11.240 m, 6,348 tris.
- InfillOffice — stepped modern office, shaded window bays, bronze vertical fins, upper terrace pergola and planters. 14.410×16.515×11.444 m, 7,416 tris.
- InfillBalcony — terraced coastal residence with asymmetric balconies, foliage, aligned storefronts, flat roof setback and generic gallery sign. 11.471×13.825×11.525 m, 11,368 tris.
Exact conservative AABBs per root and binding counts in bounds-and-smoke.json. Front eaves/balconies can protrude beyond the core footprint; preserve model min/max local bounds for collisions, not guessed dimensions. Retain original quantized root transforms; use an external placement wrapper, or bake full local matrices when instancing. Generic fictional signage is architecture decoration only and not a claim that Gurzant designed those businesses.
## Formats and tests
- infill-kit.glb 1,881,156B, standard quantized, SHA256 423877cc47a9f7bdeae83dc109c024a047c013d108a41f87ea3c2822af5ff7dd.
- infill-kit-meshopt.glb 935,012B, requires MeshoptDecoder, SHA256 9fed4b27730240e5a5d14922be4a3124e0aa1c43f25031c316445ca1921dd792.
- Both parsed with actual Three.js GLTFLoader CPU, mocked decoded pixels; all model roots, dimensions, sign texture binding and original PBR map counts passed. Total 41,960 triangles across all 5 modules. No browser GPU frame rate measured. Offline renders of actual GLB assets not AI concept or browser screenshot.
- Original authored generator (Python Pillow) and optimization script included. For citywide use, instance model primitives per material where practical, avoid repeating high detail close-up modules excessively on mobile, and use distance culling or simpler distant building silhouettes.
