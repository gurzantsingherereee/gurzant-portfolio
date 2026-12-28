# Original coastal avenue architecture kit
Authored geometry and original procedural stucco/roof/bark PBR maps created for Gurzant Singh's portfolio, not derived from any downloaded game or third-party copyrighted file. Full generator is build-avenue.py, optimized using glTF Transform and meshoptimizer.
- avenue-kit.glb: 1,111,744 bytes, standard quantized GLB.
- avenue-kit-meshopt.glb: 636,528 bytes, requires Three MeshoptDecoder. Same geometry and materials.
- Eight named model roots: VillaTerracotta, VillaModern, VillaBalcony, GardenWall, Fence, Hedge, PalmTall, PalmLean.
- +Z facing facades, Y up, centered x/z. Foundations reach -0.10m intentionally; palms ground level. House dims W×H×D in meters: Terracotta 8.22×4.88×10.085, Modern 8.46×4.20×10.69, Balcony 8.31×6.32×10.164.
- Standard and meshopt GLTFLoader CPU parse PASS, 24,032 triangles total, matching bounds and PBR maps. Mock decoded image pixels; real offline Blender GLB render confirms textures and appearance. Browser GPU/FPS not verified.
- Retain quantized node transforms when cloning; wrap in placement group instead of overwriting GLB root transforms. Instancing should multiply full node transform.
- Avenue sample is an offline render of the actual models, not a deployed runtime or a photorealistic target concept. Model style is detailed low-poly; road, sidewalk, lighting and composition in sample are illustrative.
