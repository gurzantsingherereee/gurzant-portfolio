# AIR V4.9.4 — retained city clearance survey

## Scope
- Base 71fe8cb7d726ff7319facf83f34783478be92005. No road/metro graph, brand assets, licensed model geometry, venue, or entry coordinates replaced.
- Live Three.js Low scene baseline found one substantial collision between an infill building and an independently mounted venue: `v3-village-eastern-edge:43.60:-1:1` intruded into Punjabi Dhaba by 4.984m × 5.933m horizontally with a 7.86m vertical overlap (conservative collision envelopes). The redundant apartment is removed rather than moving the venue.
- Removed 48 additional secondary lots with tight surrounding structures. Prioritized higher-row residential/inferred infill crowded by at least two neighboring buildings within a 2.0m footprint gap (row 1 needed at least three). Distributed removals to prevent contiguous blank blocks using an 11.5m centre spacing criterion; protected the found 15 campaign host IDs, the Night District campaign street frontage exception, and a 25m radius surrounding the existing Punjab home.
- 49 removals total (10.72% of previous 457), all non-front-row. 408 detailed surveyed parcels retained; all 203 main frontage/high-rises and all 13 architecture models remain. 150 of the 170 V4.9.3 architectural alternatives remain identifiable.
- Existing plots' original grading sequence remains for the cleared ground, but their render geometry, fallback proxy, building collision envelope and pedestrian footprint are removed. The full removal inventory, original lot grade order, and reason remain auditable in `organic-architecture-data.json`. Original road/metro/landing and art geometry preserved; no publisher changes.
- Baseline survey verified zero other source lot-to-lot intersections, intersections with fixed reservations, road, rail, pedestrian corridors or water using conservative bounds. Actual post-removal Low scene check finds zero substantial infill/venue collisions, identical 15 artwork host IDs, unchanged Gurzant's House door + position, and no large authored structure overlaps.
- Actual instancing audit: 408 source lots; 72 streaming chunks; 243 primitive batches; estimated unculled triangles 2,685,312. Average High submitted 280,251 and Low 101,528. These are actual CPU geometry counts, not phone FPS or GPU frame rates.

## Regression constraints
- Both retained and removed inventories add to the original 457; all 49 IDs unique; all removed are secondary lots; no removed collider, reference GLB instance or proxy may remain.
- The entire landscape/route/rail geometry, all media, and original assets/licenses remain unchanged. Clearances are measured from solid scene geometry and conservative collision envelopes.
- Physical phone FPS still needs testing. No new infrastructure feature.
