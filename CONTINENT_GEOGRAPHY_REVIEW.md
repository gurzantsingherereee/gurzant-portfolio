# Continental geography foundation — review only

This is a data layer for the one-map expansion, not a finished world. Existing AIR capital and all playable portfolio mechanics remain untouched. The module imports no DOM, renderer, or game state.

## Source and coordinate frame

- Adapted the original project's continental atlas 7d355ed461ac7a9bcfffdef432055a0ccb3a5cec (tools/air-atlas/geography.js); no external assets or licensing changes.
- The source atlas is a fictional 2,000 × 1,125 km map. To preserve its precise proportions without relocating the existing city, the capital reference point [966,455] becomes local [0,0], east = +X, south = +Z, meters.
- Finite local bounds: X = −1,332,307.6923 to +667,692.3077 m; Z = −576,923.0769 to +548,076.9231 m.
- 24 named reference sites. Three illustrative beach pins are moved to dry shoreline arrival anchors, keeping their exact source atlas coordinates for map labels. Existing capital stays exactly (0,0).
- 44.5 million is fictional net census. Regional populations are overlapping statistical catchments, not independent counts or simulated NPC populations.

## API

- CONTINENT_BOUNDS, continentBoundsContains(x,z), CONTINENT_CENSUS.
- CONTINENT_DESTINATIONS, continentDestination(id): regional ID/name, dry arrival x/z, unadjusted atlas coords, role, overlap population, regionType, approximate metro radius and explicit status. Only capital is existing gameplay.
- continentGeography(x,z): deterministic nearest region, biome, land/water, colour palette, signed coast and nearest water distances, centerline river distance, signed river and lake shore distances.
- continentWater(x,z): ocean/river/lake/null; signed nearest boundary distance (wet negative, dry positive), width, water ID/name, geometric distance fields.
- CONTINENT_COAST, six CONTINENT_RIVERS, three CONTINENT_LAKES. River widths taper according to plausible physical sizes, not the exaggerated width of marks in the continental cartographic plate. The added lakes are proposed region geography.
- CONTINENT_ROADS, CONTINENT_RAIL, CONTINENT_BRIDGE_SITES: 35 connected loop-forming trunk/regional road corridors, the atlas's dual-track mainline and 3 rail branches, and 24 calculated route/river bridge intersection sites. These are **planned corridor data** only. They are not meshes, a drivable road network, bridge clearance, a working metro/train simulation, or navmesh.
- Color values represent macro-terrain categories only, with compact urban terrain near region centers rather than pretending city assets exist across the entire country. Exact requested biome-area shares are unverified.

## Verification

node --test tests/continent-zoning.test.mjs: 6/6 tests pass. Coverage: exact world size (floating-point tolerance), origin/census, 24 dry anchors, signed shoreline and river/lake classification, connected road loops with no degree-one destinations, exact route endpoints, all 39 routes sampled at 1 km intervals for ocean/lake conflicts, planned bridge positions, shared rail junctions and deterministic map queries.

Not tested here: actual city scene integration, route geometry/physics, mobile device FPS, national biome percentage survey, bridge construction, underwater gameplay, finished regional models or live deployment.
