# AIR original woodland vegetation

Original code-native botanical geometry and textures; no stock photos, external
models, music, third-party assets or new downloads. Pine/fir have tapered,
irregular woody stems and radial tiers of separate needle-bearing sprays;
broadleaf crowns comprise spreading branches and independent foliage fans.
Fern/shrub fronds are bent, alpha-cut geometry rather than solid boxes/spheres.
The bark surface is a weathered, tiled original procedural map. A restrained
live-hemisphere leaf-transmission approximation gives daylight fill through
thin foliage without a second material pass or constant night-time glow.
Near canopy casts ordinary existing sun shadows on Medium/High, creating
dappled shading where the scene's sun shadow volume reaches the ground.

API: `createForestVegetation(scene, placements, {tier})`. Surveyed placements
are `{id, x, y, z, kind, scale?, yaw?}`, where kind is pine / fir / broadleaf /
fern / shrub, scale is a positive uniform factor or three-axis array, and
y is actual surveyed ground. Source default envelopes (height/radius metres)
are pine 13/3.3, fir 15/3.45, broadleaf 11/4.1, fern .85/.73, shrub 1.35/.93.
Geometry vertices fit those radial/vertical bounds. The calling terrain
planner owns terrain samples, roadway, building clearance and collisions.
Call `update(camera,tier,{player,height})`, `setTier(tier)`, `dispose()`.
No city or normal portfolio code changed by this module.

One shared 512×256 mipmapped cutout atlas (524,288 decoded RGBA bytes,
~699,051 mip bytes) and one 64×128 bark texture (32,768 bytes, ~43,691
mip bytes); no external download. Near/mid/far tree geometry budgets:
pine 1,676/324/2 triangles, fir 1,816/348/2, broadleaf 1,284/220/2.
Understory 66–78 triangles/plant. At road level one camera-facing cutout removes crossed-plane edges; three vertical plus four inclined
far crown planes (14 triangles each) blend into a dense aerial forest, and high altitude releases
all woody and understory detail. Stationary updates don't reupload matrices.
Tier caps bound near/mid/far and understory instances, with no Low shadows.

`node tests/forest-vegetation-proof.mjs`: deterministic atlas, genuine alpha
cutouts, exact geometry envelope and surveyed transforms, per-tier
non-overlapping LOD budgets, no stationary matrix uploads, clean disposal.

Standalone actual software WebGL2 visual fixture (1,068 test placements,
not the surveyed game map):
- High trail: 131,740 forest triangles / 17 forest draws; 76,312 shadow-capable
  triangles; High aerial: 10,458 / 3, no shadow/understory detail.
- Low trail: 46,706 / 17, no forest shadows; Low aerial 5,320 / 3.
- All six views compiled and rendered, zero GL, console or page errors.
- Stylized botanical scene, not photorealism. Physical-device FPS unverified.

## Dense crown refinement
Conifers now have 11/12 near branch whorls (pine/fir), wider tilted and
separate drooping needle sprays, reduced exposed wood, stronger independent
needle coverage and denser mid-range foliage with fewer woody rods. The
original far conifer sprite was repainted as graduated mottled foliage lobes,
without internal continuous woody grid lines. At low viewpoints the far mesh
is a single observer-facing alpha-tested silhouette; the extra aerial crown
planes are only selected above 27 metres above ground. Its matrix updates
only on a 4-metre eye bucket or changed selection; near/mid instance matrices
are not reuploaded for far-only turns. Same tree placements and no new draw
batches, atlas memory or downloads. All six updated standalone High and Low
software WebGL2 views passed GL/console/page error checks.
