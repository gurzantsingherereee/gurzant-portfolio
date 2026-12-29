# V4.9.6 Lakefront expansion

- Replaced the old 40 × 28 m elliptical basin (879.65 m²) with a measured organic shoreline of 1,419.14 m² (+61.33%). One 144-point polygon drives the actual mesh, signed-depth collision mask and SVG minimap. Existing coastal river, marina, roads, rail and district anchors remain where authored.
- Reclaimed five small non-campaign infill parcels along the shore, explicitly recorded as `lake-expansion-v496` in the existing clearance record. Original site grade ordering remains intact, while their meshes, LOD proxies and colliders are absent. Retained counts: 403 buildings, 202 primary street-front lots; 49 previous clearance removals + 5 new = 54.
- Natural sandy/green shallows, graduated shore bank, shallow bed coloration, scattered original instanced reed clumps and weathered pebbles. Two inexpensive detail draw calls, no external assets. Existing product islands and moving boats preserved.
- The rectangular world terrain grid is unchanged. Only basin-edge cells receive adaptive triangles, with shared boundary vertices and transition fans. Grass queries the same actual local triangles; no full-width fine grid or new textures.
- Existing player-controlled boat is still based at the disconnected West Marina. The lake is not artificially joined to the river; central lake navigation hull tests are pure geometry only.
- Actual physical-device FPS is not measured here; CPU geometry and ray audits are not substitutes for hardware/WebGL visual testing.
