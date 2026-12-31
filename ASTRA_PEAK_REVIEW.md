# Astra Snow Peak — isolated feature review (not live)

Original implementation base: canonical production 11bc3364fc9a052e4b0820dbc99f1bba71b045f6 / tree d330fd95af8b6a8cdafe2046bc60c467e68d61f5.
Rebased without conflicts onto live performance 6efacb8e5406ebf9abf940a55da699a0c82dea32 / exact tree 7cb254425aa155acd363711d70b2e2807a05834d. Existing fast wet-clip and frontage AABB paths unchanged.
Rebased onto live Port A 2b2103a1fff273b6f98b9083efac46af2b888849 / tree fc0c448915e7fec8ba2468b7f411c7c84100ffa0. Reapplied only narrowly overlapping initialization/map parameter hunks; Sunset Port detail, port map decks, sites, walks, existing regions and water optimization preserved.

## Finalized pre-implementation runtime survey
Read-only actual public world startup on the exact mobile production tree 8eb31bdcbe377bba33a0d7081247b1fff8d616a1; no gameplay/source edits then. CPU renderer double, no physical hardware FPS claim.
- Center (-11004, -9800), actual baseline ground 110.246108099m; radius 2,730m and exact 14m triangular lattice.
- 4,842 samples on final actual base profile in R+20m with 50m reservation buffer: no wet, road, rail, airport, development or physical-solid conflicts. Actual base heights 95.941–114.819m.
- Peak absolute target 1,450m. Canonical macro bound 945.8m; even conservative impossible stacking of existing finite localized uplifts remains below 1,450m. Coarse canonical country sample max 853.2268m, not a full country raster scan.
- 2,731 trail samples: 9,421.4053m ascent, uphill max 23.1066%, downhill max 1.0489%, transverse max 1.7236% across 3m. Road-to-foot approach 883.459m; total nominal 10.305km.
- Existing line sample at (-11902.565320665082, -6300.0475059382425) world elevation 106.263578573m, section distance 13,899.533m. Outer shoulder is originally 0.5m above terrain; identified discontinuity, hence independently authored 3m wide 4.5m pedestrian ramp. No changes to carriageway grade or rail tracks.
- All four civilian charter candidate terrain-vs-original planning leg arrays and stats exact equality, zero altered samples. Capital→West / reverse min horizontal 2,868.193m, radius margin 138.193m; min clearances 68.349 / 69.149m; durations 280.968 / 297.081s. Capital→East / reverse min margin 3,897.838m; min clearances 68.581 / 70.364m; durations 776.603 / 789.493s. This was pre-implementation terrain-only survey; the full source candidate must still pass strict equality including actual vegetation.

## Approved implementation scope
- Same continuous country profile, no separate world, render-only mountains, teleports, or fake drivable trail.
- Final profile wraps only R+20m height triangles; physical terrain grid, movement, near and horizon meshes use same elevations.
- Snowline at 1,050m; terrain slope mask, original neutral snow PBR tint, one lazy GPU flurry buffer (180/420/820 points) local to visible upper ground. Off outside zone, camera >100m AGL or manual global Snow weather. No extra material textures, terrain draws or country object arrays.
- Path bench and original irregular flanks use same physical heightfield; trail visual via shader. Trail and snow cap suppress regional grass/vegetation; existing regional route meshes, collisions, airport planning untouched.
- 3m × 4.5m pedestrian ramp uses exact shared render/physics triangles, does not register as a roadway.
- Single map contains summit and trailhead markers, physical walking line, 6 contour polygons sampled from same heightfield. Existing country geography, coastline, roads, rails and portfolio untouched.

## Completed focused verification (not full release)
`node --test tests/astra-peak.test.mjs`: 6/6 pass (734ms), unit/physical mesh/CPU-only fixture.
- Exact height 1,450m in low-tier physical terrain mesh and rendered height query.
- Full analytical trail profile grade length values above.
- Synthetic shoulder fixture from exact surveyed 0.5m drop: grade 11.111%, 36 shared triangle faces, 108 interior raycasts, max render/query error 1.67e-8 m.
- Contour altitude points, single walking line, shader chunk composition and deferred localized particle budget.
- Syntax checks pass.

## Required before release
- Run `tests/astra-peak-playable-proof.mjs --desktop` and mobile mode with actual finalized shoulder, public controller bounded lower shoulder walk, upper hike, drone motion, and all four strict charter plan comparisons against the exact original profile/vegetation. No claim full 10km hike completed unless actually simulated.
- Native WebGL fixture `tests/astra-peak-native.html`: low/high summit, slope and wide vista, shader/Page/GL errors and actual visual QA. Native FPS/device hardware not yet verified.
- Re-test full unit suite/build, export one canonical game map / hosted offline atlas from actual runtime with new verified sites/contours, update associated tests and smoke live only after approved.
