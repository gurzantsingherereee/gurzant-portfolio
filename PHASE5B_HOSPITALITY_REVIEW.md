# Phase 5B • Hospitality room refinement and measured geometry reduction
Original fictional café, listening/record shop and nightclub are now a coherent hospitality set, with distinct architecture rather than placeholder furniture. The café uses warm plaster, walnut joinery, sage textiles, a honed pale counter, an arched sign niche and a clear central aisle. The nightclub uses restrained static emissive accents, cloth acoustic panels, a neon stage and two articulated dancers plus original DJ. The listening shop uses warm walnut, cream, teal display and fictional abstract sleeves. No external material, album art/logo, recording, real business or new licensed asset has been introduced. The existing actual campaign and motion source resolution, radio controls, menu links, optional arcade and phone UI remain unchanged.

Physical modeled room envelope, door position, camera movement and distance, genuine portfolio screens and original user-facing content preserved. Simplified furniture contours remove busy mesh detailing without compromising walkable area; the existing material-batch lifecycle is used. One hemispherical and one spot source per upgraded room, no additional shader/postpass/shadows. Only two dancers animate, capped at 10 updates/s rather than each render. Existing room characters now clone shared source rig geometry before disposing, so exit cannot invalidate outdoor resident geometry.

Measured exact CPU scene (same Phase 5A baseline and fixtures; not a physical phone/laptop FPS claim):
| Room | Before tris/draw meshes/lights | After | Original artwork/motion | reachable cells |
|---|---:|---:|---:|---:|
| Café | 29154 / 39 / 3 | 13552 / 30 / 2 | 2 / 0 | 2455/2456 |
| Nightclub | 18830 / 31 / 3 | 12918 / 30 / 2 | 2 / 2 | 2958/2958 |
| Listening shop | 13168 / 27 / 3 | 8162 / 26 / 2 | 0 / 0 | 2924/2924 |

Tests: original all-nine non-house room mesh/floor/real source-media ray and motion counts PASS. Targeted two-repeat actual room build/update/dispose proof verifies every mounted geometry/material/owned map release, no decoder creation during entry, zero shared outside rig/art releases, two dance rigs 10 updates each in 1s and original DJ static. Four optional original venue room guide, context and art regressions PASS. Native renderer and actual game entry are tested separately; these geometry/control measurements do not certify real hardware FPS.

The final visual correction brightens the nightclub floor and circulation without adding light sources, and softens the café ceiling. A dedicated real WebGL renderer fixture in tests (actual buildInterior, enterWalk and walkView) captures each room with actual streamed original artwork and a full room unmount. On software-rendered Chromium at 960×600, each frame contained 28/30/26 draws and 13,548/12,918/8,162 triangles respectively, with zero GL errors; all uploaded room geometries were released. Native room fixture is not a complete game UI session or a real device performance test.
