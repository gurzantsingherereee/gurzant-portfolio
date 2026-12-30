# East Country–Sandstone approach railway review
This is an original fictional world railway, not real civil engineering certification.
It adds one independent physical dual-track passenger service without changing the normal portfolio. The train must be boarded on its platform. A walking transfer is required from the existing East Country railhead: the old and new lines terminate separately, with their actual road-facing ramps and the existing asphalt connecting them. No turnouts or cross-line teleport are claimed.

## Physical surveyed result
- Rail alignment 26,889.442m; station center travel 26,861.442m; schedule 611 game seconds plus station dwell.
- First station East Country onward interchange (2025.026, -105.957), destination Sandstone approach (20035, 19741).
- This is a **Sandstone approach** station, not a platform in the hamlet center. Its real road-access tie is approximately 206m before the road entrance (the rail's terminal is 220m before the road terminus).
- 53,770 transverse real dry/road/solid samples at approximately 2.5m longitudinal spacing. Additional pier clearances. Max longitudinal grade 4.5%, max support 3.146m, min surveyed curvature radius 185.18m. No invented bridges/tunnels.
- One rail geometry chunk about 480m; 56 immutable route chunks. Dynamic route geometry creation and disposal within 1.7km of actual player/train location. Collision and surface index stays independent of rendered chunk. Fixed station geometry retained. New train meshes use existing original game railway design.

## Verified physical fixture
Actual Three.js geometry, actual terrain/road planning, real pedestrian controller:
- 436 actual ray probes along the route; minimum rendered rail elevation above streamed terrain 1.173m; rail ray vs surveyed top discrepancy <0.000010m.
- Up to 8 loaded rail geometry chunks; observed 63 created / 59 removed (the final test revisits earlier areas; no eager allocation).
- Real station transfer 187.48m controller walking (includes both old and new ramps plus road segment). Destination exit and return each 57.67m.
- 62 timetable/door/arrival cases, lane separation minimum 4m, no direct cross-line ticket allowed.
- CPU renderer full actual startDrone UI test was externally killed during startup under concurrent memory load; retry stopped per parent scheduling. **Full UI journey, device FPS and full native screenshots are not verified by this fixture.** A reproducible full UI test is checked in for serial integration testing.
- East Reach continuation and national network beyond this station remain pending. Rail is not equivalent to teleporting to a town.

Files: assets/drone/sandstone-rail.js, assets/drone/mountain-rail.js (bounded streaming opt-in), tests/sandstone-rail-proof.mjs, tests/sandstone-rail-playable-proof.mjs. No production deployment.
