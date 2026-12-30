# National transport and regional detail milestone

This continues the same portfolio game. It is not a replacement world or a claim of a completed 2,000 km country. All prior portfolio projects, city controls and gameplay stay in the same application. A wider geographical atlas already exists, but a drawn map line is not considered a playable road or railway.

## Surveyed physical road
The Cedar Junction–Sandstone Hamlet arterial is 28,633.51 m long with 3,582 sampled sections and 60 independent 480 m stream chunks. It is a two-lane rural arterial, not a 4-lane national expressway. The route has 17,910 dry checks, maximum 7.621% road grade, maximum 0.723 m centreline adjustment, and no unnecessary bridge across dry land. Mesh/raycast checks across every chunk: 540, minimum observed clearance 0.494 m, maximum sampler/mesh mismatch 3.86 µm. At most eight chunks or 3,368 road triangles loaded concurrently. The existing manual car controller covered 28,640.52 m in each direction, zero collision responses, in 1,195 simulated seconds per direction. Actual public game entry was exercised from the existing Cedar destination: manually flew to the road, entered a car, drove across the gateway, reset and exited (CPU renderer double). No added teleport. Map displays actual road locally and in the wider overview. Sandstone end and nearby structures require final combined visual/clearance proof before release.

## Rail transfer
A new physically surveyed grade-separated interchange connects the previously isolated mountain pilot to the North Quarter/Cedar regional service through walkable stations. Final surveyed station alignments and 226 m guideway, 202 m service, roughly 23 s scheduling. Actual 224 rail rays, 42 walkway rays (maximum discrepancy 7 µm), 416 upward road/bridge rays (minimum underside clearance 5.455 m), 422 scheduled rides, eight door aperture rays; minimum opposite-train separation 3.55 m. Actual controllers walked the Mountain approach 163.37 m and the North Quarter approach 78.17 m in both directions. A car crossed below with no impact. The existing line schedules remain independent; no transfer ticket teleports a player. Full in-game station-to-station regression still running.

## Harvest fields
Six additional surveyed dry farm parcels, 16,667 m², 4,422 footprint probes. Real access from the eastern sidewalk and a 29.24 m controller walk. Original terracotta village, roads, two earlier crop fields, 14 cottages and 17 local paths retained. Original stationary tractor has a physical collider; the nearby worker uses an existing licensed animated human rig. The tractor is not yet drivable. Near crop density refined without raising the instance cap. Native fixture renders of the crop/tractor passed; actual game entry/car/walk proof passed separately.

## Woodland and Downtown
Deepwood tree samples 78 → 122 (+56%) and Great Woodland Lake 67 → 104 (+55%). Original optimized tree geometry retained, with licensed CC0 Poly Haven Pine Bark maps (230 KiB), existing licensed fern and actual forest-floor texture. Near detail is streamed, not full-country foliage. All tested local physical floor/road/water checks, wildlife, walk, Jeep and drone behaviour passed. Actual game UI Deepwood entry/walk/flight/Reset/Exit passed on CPU renderer. Four native WebGL fixtures had no page or GL errors.

Downtown six measured cross-street façades gain 187 architectural bays and four additional real, eye-level campaign displays. Original project identities and poster-hunt collectibles remain unchanged. Two batched architectural draws, four display draws, 2,750 triangles, zero extra textures. 6,084 new eye-level display rays and 22,743 existing display rays pass; actual podium and street furniture clearance unchanged. Six native captures passed. The city remains stylized, not photorealistic.

## Remaining work
- Physical regional roads beyond Sandstone and full national rail network; Harvest is still far from Capital, not physically linked by this road.
- Wider populated regions, higher-fidelity terrain and buildings, functional tractors, richer interiors, original gameplay polish.
- Actual hardware laptop/iPhone FPS is unverified. Software rendering and CPU test doubles do not establish the 60/30 FPS target.
- Final integrated tests, build, production release and exact served bundle verification to be recorded once complete.
