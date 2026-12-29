# Regional rural-detail stream — review only

Reuses the existing project-owned Bazaar architecture/street-prop kit (original House_Dhaba, MarketStall, Sacks models, see assets/drone/bazaar/MODELS-AND-LICENSES.md) and procedural original grass clump geometry (grass-detail.js). No new external assets, normal site content, or city replacement. Each visible cluster is a local exterior rural stop, not a new finished town or accessible interior.

Planner uses stable 48m grid IDs, finite drawn terrain heights, signed water checks, real northern highway corridor query and a survey of loaded tree obstacles. Grassland details are permitted only near the physical connector and after the relevant terrain tiles are loaded. Farmland is tree-free in the current terrain stream. Models are placed only on terrain with ≤18cm corner-centre differences; road/water checks reserve full rotated envelope and additional margin. Solid survey boxes appear only after the corresponding GLB instance exists. Crop rows/leaf clumps are non-solid; soil ribbon vertices use exact terrain heights. Both crop and model transforms remain local to render origin.

Low/Medium/High limits are 2/3/5 crop plots, 1/1/2 settlement clusters, 90/180/320 grass clump instances. Shared existing GLB source resources are not disposed by this layer. Owned geometry, instancing buffers, render groups and materials are released. Empty city center creates no regional props. Failed assets create no phantom colliders.

## Verification

- node --test tests/regional-feature-stream.test.mjs: four tests passed, including actual Vite SSR GLB parse, transformed decoded primitive bounds contained in solid AABBs, terrain ribbon height, road/water/tree clearance, origin shift, quality change, leaving region, disposal and failed-load behavior.
- Actual continental terrain and physical highway integration proof: node tests/regional-actual-proof.mjs verifies near Central Agricultural Basin, West Valley Farmlands, River Delta Crop Lands, and the northern connector. Across 7,245 sampled footprint points: zero road/water conflicts; zero queried tree intersections. All four produced two crop plots and one original detailed settlement, with 23–25 draws and 6,268–6,756 triangles in Low. This is CPU/geometry proof, not physical GPU FPS or browser visual test.

Integration must call update after terrain stream; pass terrain nearObstacles and hasTileAt, include regional nearObstacles in physical collision queries, setOrigin with common floating origin, setTier with common graphics, and dispose on Exit. No whole-country physical metro/rail, city, full mansion or regional NPC behavior claimed.
