# Eastern regional railway — first physical segment and route reconnaissance

## Constructed passenger service
Cedar Country interchange is reached by walking from the existing Cedar Junction platform, beyond its terminal buffer. The new dual-track service follows a surveyed dry arc to the existing Cedar–Sandstone country road's north side. East Country railhead has a physical paved ramp onto that actual asphalt. It is not yet Sandstone or East Reach. Station IDs rail-cedar-country-interchange, rail-east-country-railhead; two scheduled 10m passenger trains; no automatic cross-line ticket or teleport. Grade bounded by measured 4.5%, min horizontal radius 107.7m, max center support 3.885m. First 1,601.737m guideway / 1,573.737m passenger movement, 88s ride plus station dwell. Existing road remaining to Sandstone from this route's road-alignment end is approximately 27.184km.

Static rail geometry/instances are subdivided into 240m culling batches (7 longitudinal rail chunks), not a claim of full-country rail streaming. Terrain and country road continue using their existing actual dynamic chunk streaming. All road samples across the new railway's measured width are rejected; no unbuilt bridge is represented. The terminal ramp crosses pavement only at its measured road-edge tie, never running rails.

## Reconnaissance for future phases (not construction)
Using the real planCountryCorridor and planEastReachConnector profiles:
- Cedar–Sandstone road centerline length 28,633.509m.
- Sandstone–East Reach road centerline length 70,461.618m.
- At +35m parallel offset, sample each third 8m road section (~24m intervals), three transverse points −5.6m,0,+5.6m. Cedar–Sandstone: 1,194 cross-sections/3,582 transverse checks, zero detected wet cross-sections, three inherited pavement sample hits. Maximum ungraded local grade 7.244%; a 4.5% raised envelope predicts maximum center support 2.979m.
- Sandstone–East Reach: 2,937 cross-sections/8,811 transverse checks, zero detected wet cross-sections, three inherited pavement sample hits, local ungraded max grade 2.191%; predicted support 1.226m.
- These are coarse reconnaissance samples, not full railway clearance certification. Future phases need finer width and terrain-mesh survey, terminal approach and bridge/road-crossing design, true dynamic track chunk loading, extended timetable/bounded fleet and complete physical station-to-station validation. The existing road and region boundaries are not moved by this phase.

Reproduce with node tests/east-rail-reconnaissance-proof.mjs. Physical first-segment regression: node tests/east-rail-corridor-proof.mjs. No new third-party assets; reuse the project's original curved blue passenger car, stone guideway and procedural ballast.
