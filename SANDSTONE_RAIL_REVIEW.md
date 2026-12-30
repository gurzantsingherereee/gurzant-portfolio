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

## Final-world junction correction (supersedes earlier approach endpoint)
The earlier standalone fixture did not include the actual Sandstone–East Reach highway. In full game initialization that highway crosses the proposed east-offset track at approximately z19635.49, so the original planner correctly rejected the unsafe proposal and selected a milepost. The correction retains the actual road, derives the terminal from its existing junction, stops 100m south of the road tie, and uses evenly subdivided interior alignment samples to avoid a short residual segment. No physical clearance, grade, or curvature threshold was lowered.

The corrected **Sandstone South approach rail station** is at x20022.718,z19513.859, platform y73.565, with actual roadway access x19999.527,z19553.484,y72.001. Final-profile initialization accepted the first survey in 1,179ms: 26,661.239m dual track, 26,633.239m station-to-station (approximately 606 seconds plus dwell), 435.106m of existing road remains to the original Hamlet road endpoint (approximately 421m from the station access tie). The route is intentionally a South approach, not town-center rail. No road crossing or grade compromise was permitted.

The previous standalone proof results above are explicitly historical for the earlier alignment. Updated exact-profile physical fixture includes both roads, and full UI proof reads the actual selected station/ramp geometry. Complete current journey and device FPS remain pending until those runs complete. No production deployment.

### Corrected full-game UI result
In the recovered exact integrated tree, the final survey accepted on the first attempt in 970ms. It checked 53,340 width probes, measured maximum grade 4.5%, maximum support 3.146m and minimum curve radius 193.187m. Actual public Places led to the roadway mouth. Using keyboard controls, the avatar walked 54.21m up the actual station ramp; the only valid destination in its real menu was Sandstone South approach. Actual boarding and physical scheduled train traversal completed through 4,715 simulation frames; snapshots every 500 frames show both trains moving in opposite directions over the country landscape. Peak simultaneously allocated rail chunks: eight. The train automatically disembarked at x20022.7,y73.6,z19513.9, correctly in walking mode. The controller walked 58.64m down the physical destination ramp to the existing highway. Remote boarding was denied; Reset and Exit passed. Test process exited 0. This is the actual world/game logic using a CPU renderer double, not a hardware GPU frame-rate test.

### Corrected both-highway physical fixture result
The updated fixture, including the actual Sandstone–East Reach highway and Sandstone districts, passed with exit code 0. It sampled 432 real streamed rail/terrain mesh rays, found no overlap with either highway, minimum rail-to-terrain clearance 1.17337m, maximum surveyed rail-top discrepancy 0.00000839m. Eight rail chunks and nine terrain chunks maximum in this test; 63 rail chunks created over the traversal (including revisits), 59 disposed. The actual pedestrian controller completed 187.48m of transfer walking from the existing railhead, and 62.40m each way between the destination platform and road. Opposing train clearance 4m, 62 timetable/door/arrival cases. These measurements and the corrected full-game UI result above supersede the earlier tentative approach geometry. Actual physical laptop/mobile FPS and native final-world screenshots remain unverified.
