# Standalone canonical atlas

This offline/static viewer uses the same approved southeast country bounds, the game's `createMapViewport` (inlined from source), original terrain relief assets, the actual merged public map SVG, exact physical road/highway/rail/metro/runway geometry, and authored location data. It never starts the 3D game or changes normal site navigation.

## Regenerate from a verified runtime map export
```
node tools/map-viewer/export-viewer.mjs /path/to/map-desktop /tmp/DRONE_WORLD_Interactive_Atlas.html --require-airports
node tools/map-viewer/test-viewer.mjs /tmp/DRONE_WORLD_Interactive_Atlas.html /path/to/map-desktop/country.svg
node tools/map-viewer/pack-hosted.mjs /tmp/DRONE_WORLD_Interactive_Atlas.html public/atlas
node tools/map-viewer/test-hosted.mjs /tmp/DRONE_WORLD_Interactive_Atlas.html public/atlas
```

The `--require-airports` option refuses to generate a final viewer unless the actual runtime exports all three accepted airport IDs and runways. Current exact proof: 196 roads (22 highways/arterials), seven regional rail runs plus one metro, 29 stations, three runway centres, 110 searchable locations, zero missing exported physical markers. Planned geography and future corridors are independently labelled; authored waterways/biomes are not claims of completed built districts. Runways mark physical airfields; the shared charter registry exposes only the actually tested Capital ↔ West Ridge and Capital ↔ East Reach civilian passenger services, with Capital as transfer hub. No direct West Ridge ↔ East Reach service or drawn flight path is claimed.

The self-contained offline HTML includes no external requests. The optional same-origin hosted `/atlas/` route contains exactly the same viewer script/body; deterministic gzip chunks are at most 320,000 bytes each. Its external module loader checks byte counts and SHA-256 before reconstructing the trusted static document, then imports the identical viewer module. This respects the existing site CSP without modifying headers or navigation. The hosted route requires a modern browser supporting DecompressionStream and runs independently of the normal site.

The test uses HappyDOM for exact geometry and controls, not a physical-device GPU/FPS claim. It checks the actual viewport camera, wheel, pinch, keyboard, pan, category/search and location selection, three accepted airports, planned layers, one persistent map and exact path data. Hosted test checks byte identity to inspected offline version and exercises the actual static bootstrap, with a mock same-origin file fetch; no production deployment.
