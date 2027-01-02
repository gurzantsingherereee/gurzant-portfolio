# Dedicated Cedar directional station access — actual stock controller review

**Inactive isolated review only.** No public player route, station service or map registration.

The earlier fifth tower/road seam review is retained. The first full East road-side route uncovered a real collision: the low fifth tower's landing handrail obstructed the lateral ground strip. The corrected opening shortens only both low ground landing rails by 1.05 m, keeping the remaining guards and the upper shaft portals intact. No rail or roadway is moved.

The controller adapter uses the real stock advanceWalk and pedestrianClear, native triangles for all paired bridge/platform/ramp/road-strip floors, actual visible native gate/guard collision hulls, thin individual segment hulls for BufferGeometry platform/ramp guard ribbons, and existing rail/architecture obstacle queries. Static boxes are cached; dynamic gate and cabin boxes follow visibility and native transforms. Layer selection avoids snapping through a raised structure. An actual closed lower shaft check verifies that the player cannot enter while the lift is elsewhere.

Exact SSR `tests/cedar-full-station-access-controller-proof.mjs` exit 0: from the actual Cedar-Sandstone highway, walk across the native road seam and verge, enter fifth tower cabin, ascend, traverse the branch and parent concourse, ride down to each directional train platform independently, come back via the same lifts, and return to the same actual highway. 3,547 stock walk steps, 548 actual lift ride frames, 227.302164 m walked, 1 closed gate test, 2,166 cached physical static obstacle segments and 30 dynamic meshes. Both directional platform floors sampled at actual player feet. No air fall or collision. End (2044.890258, -37.390827) y 62.131178. Existing original local services retained. All prior native floor/clearance regressions pass in the same fixture.

Next verify full west ramp and roadway seam, both directional platform walks, reverse and closed gate cases, then implement proper current-master runtime registration and integrated player controls. Do not activate the unverified national timetable or claim 4 trains per game day.
