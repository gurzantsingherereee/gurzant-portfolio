# Civil passenger charter — Capital / West Ridge / East Reach

This is an original, scripted **civilian passenger service** inside the continuous AIR world, not a free-flight aircraft simulator. All three existing actual airports remain unchanged in geographical position and runway length. Two previously absent taxi-turn outer elbow rectangles were added at each airport; they are disjoint physical asphalt extensions and the current exact complete rail reservation and ground survey still approve all three airport parcels. The regional charter aircraft is original procedural geometry and materials (10 draw meshes / 1,952 triangles); no external aircraft, logo, music, or imagery is added.

The menu allows boarding only on foot at the actual yellow boarding square behind the terminal, not from a drone or a landside road. Walk around the terminal to the existing apron. Boarding waits 4 seconds; cancel is available while stationary and preserves the original standing position. The same aircraft travels continuously through taxi, runway roll, airborne climb/cruise/approach, landing roll and taxi to the destination stand. The player returns on foot only after a clear physical apron is verified. There is no skip or midair cancel/disembark. Exiting AIR ends the session. Both scenic exterior sides show the real terrain, using the existing scene streaming and safe camera rules.

The shared verified service registry now connects Capital Airport ↔ West Ridge Airport and Capital Airport ↔ East Reach Airport. Capital is the transfer hub; no direct West Ridge ↔ East Reach passenger service is claimed. All three actual highway-connected airports retain their surveyed coordinates and runways. Flight times are real game-time durations with taxi, not a teleport or a real-world operating air service.

| Direction | Planned route length | Actual scenic duration (excluding 4s boarding) | Ground gear clearance probes | Air terrain/solid clearance probes |
|---|---:|---:|---:|---:|
| Capital → West Ridge | 12.131 km | 280.968 s (4m 41s) | 9,396 | 2,061 |
| West Ridge → Capital | 12.131 km | 297.081 s (4m 57s) | 12,393 | 1,845 |

Actual complete current scene/controller regression at source base 8ff5487d8578ba202e85e313b946185231ad5ecc / tree 58f8aa07bad515ed8a16e092c8ece3648e1e4dfd:
- Physical Capital terminal-to-apron walk 227.921 m through 48 controls; remote/drone and landside boarding refused; stationary cancel restored exact standing position.
- All five physical travel stages in both directions, exact destination apron exit, no midair cancel, scene aircraft released.
- 4,508 actual travel/camera frames; 3,591 rendered gear rays, max vertical error 8.53 mm; maximum frame step 18.2 m at 140 m/s bounded cruise. Clearance outside either airport ≥68.35 m over the real sampled terrain. Flight path traversed about 12.155 km per direction including vertical motion.
- Reset and Exit passed; 5,414 renderer calls in the actual public regression. Both desktop and 812×375 mobile-emulated viewport public bidirectional tests passed, using actual controller and keyboard input with CPU renderer double: no simulated number presented as measured native or physical laptop/phone FPS. Physical phone touch/GPU visual proof remains pending; the subsequent East Reach section records the independently completed long-route tests.
- 13/13 focused unit, state-machine and original-airfield geometry regressions passed. The website and portfolio content remain untouched.

## East Reach service — second milestone

No new runway, terminal, aircraft asset, terrain geometry, route solver or flight physics was added. The original approved airplane and continuous charter controller were used on the exact live-source base 5591121b368c9d8e57003d9f638ef5f00a56f10e / tree 483f059ee8b210e1d3c85315be3b1db9bf981cef. Both directed long-haul services were independently surveyed on the final actual rail-reserved airport geometry and completed using the public controller, at normal game time without passenger skipping.

| Direction | Planned route length | Actual game duration (excludes 4 s boarding) | Ground gear survey | Air terrain/solid survey |
|---|---:|---:|---:|---:|
| Capital → East Reach | 80.002 km | 776.603 s (12m 57s) | 10,395 probes | 16,545 probes |
| East Reach → Capital | 80.002 km | 789.493 s (13m 9s) | 12,807 probes | 16,374 probes |

- Capital outbound desktop-emulated proof: 227.921 m real terminal walk, 48 waypoints; 6,004 travel/camera frames, 1,809 actual rendered gear rays (7.17 mm max height discrepancy), 146 actual terrain/camera rays, 80.030 km integrated 3D movement. Min sampled plane-to-rendered-terrain 39.12 m including close airport phases, min camera-to-terrain 52.07 m. Surveyed clearance outside airport 68.58 m. 6,899 total CPU renderer calls.
- East return mobile-emulated landscape proof (keyboard events, not physical touchscreen): 147.164 m physical terminal approach via 31 waypoints; 6,103 travel/camera frames, 1,962 rendered gear rays (7.19 mm max error), 146 actual terrain/camera rays, 80.030 km measured continuous 3D movement. Min actual sampled plane-to-terrain 12.46 m including runway approach, min camera 25.51 m; survey clearance outside airport 70.36 m. 6,719 total CPU renderer calls.
- Both actual journeys included all five phases, stationary cancel before taxi, no in-flight cancel or skip, correct safe physical destination apron disembark, Reset and Exit. Maximum simulated frame step 18.2 m, 49 active physical terrain tiles and four horizon strips; sampled CPU process heaps ≤1280 MiB outbound and ≤1180 MiB return. These CPU tests are not native WebGL/mobile/laptop FPS or touchscreen performance measurements. Outbound desktop and return mobile are separate tested directions, not a claim of a full two-direction × two-device matrix.
- Current live short service remains unchanged; no direct West↔East route or unsupported atlas flight line. Atlas descriptions come from the same verified route registry and actual physical airport markers.

**How to travel:** Menu → Explore places → Capital Airport or East Reach Airport (optional ordinary drone arrival to the **landside** entrance). Menu → Ride → Walk. Walk around the terminal to the existing yellow boarding square on the actual apron; the tested Capital approach was about 228 m and East about 147 m. Menu → Air charter, select the actual destination airport (Capital→East about 13 minutes; East→Capital about 14 minutes in the rounded menu), then Board passenger charter. Cancel is available only during the four-second stationary boarding wait; the scenic side-view button works during the actual trip. Walk off at the real destination apron once the safe arrival is checked. To travel West↔East, transfer via Capital on these distinct physical services, not a direct flight.

## Direct West Ridge ↔ East Reach — Jan 2 review
The earlier transfer-only limitation above is superseded by this independently tested direct pair. All three airport pairs are now candidates for direct passenger travel, with the same physical terminals, shared route registry and five-stage continuous journey. No runway, terrain, aircraft model, speed, player controls or portfolio change.

| Direction | Planned route | Actual travelled | Game-time travel | Actual gear rays | Terrain/camera rays |
|---|---:|---:|---:|---:|---:|
| West Ridge → East Reach (desktop-emulated) | 87.421 km | 87.452 km | 787.784 s | 1,413 | 162 |
| East Reach → West Ridge (mobile-emulated) | 87.421 km | 87.452 km | 784.561 s | 1,377 | 162 |

Both routes passed terminal approach (~147 m), stationary cancel, full taxi, takeoff, scenic flight, landing, terminal taxi, exact safe apron exit, Reset and Exit. Minimum outside-airport surveyed air clearance 68.58 m / 68.35 m; actual sampled terrain gaps 9.14 m / 23.34 m including runway approach; camera minimum 22.04 m / 36.43 m. Maximum gear deviation 8.54 mm, frame displacement 18.2 m, active physical tiles 49. Astra peak horizon subdivision has a pre-existing bounded 20-strip implementation: observed nine and ten horizon strips, not a physical tile count. These are actual scene/controller tests with a CPU renderer double, not physical-device FPS or touchscreen tests. Atlas only changes the two airport descriptions; every physical path and marker remains unchanged.
