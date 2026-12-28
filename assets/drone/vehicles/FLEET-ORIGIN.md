# AIR street fleet · asset and performance ledger

**Eight original meshes, generated for Gurzant Singh’s fictional portfolio city.** The city hatch, tall hatch, sedan, city taxi, compact utility, people carrier, goods carrier, and midibus are unbranded interpretations. No downloaded geometry, car photography, textures, real plates, manufacturer logos, official CAD or third-party vehicle licence is part of this kit. Fixed trim, lenses, taxi markings, steel panels and other finishes are vertex colours; glass and paint have separate roughness. The existing optional licensed McLaren remains a separate asset; see [its attribution](MCLAREN-ATTRIBUTION.md). The independent, original player roadster remains Ronin-inspired, not an officially licensed model.

Regenerate the detailed binary and its deterministic gzip stream with `python3 assets/drone/vehicles/build-fleet.py` (standard library). The raw GLB is editable. The close pack uses standard KHR_mesh_quantization (0.2 mm positions, signed-normalized normals), curved body sections/roof normals, inset wraparound lamps, and windshield detailing. The small, one-batch silhouettes are source geometry in [fleet-visuals.js](../fleet-visuals.js); they stay active if the near pack cannot load. Traffic keeps the existing validated road classes, Indian left-hand lanes and existing parking bays. No changes to normal-site content.

- Each detailed model has 3 body batches and 4 separately rotating, single-batch wheels. Before this change the original four generic vehicles used 21–22 batches each; their wheels were animated using the same assumed radius for every type. New distant silhouettes use one mesh and 308–524 triangles, share geometry by model and paint, and match the close wheels' ground plane.
- The camera can see all eight variants in the existing six-slot traffic sequence over 18 slots. At most 4 moving vehicles are detailed on Low, 7 on Medium, and 10 on High. Detail uses 3-D distance, a wider exit band and a five-times-per-second selection cadence. Parked cars load nearby as well. The gzip data transfer for all eight original detailed models is about 145 KiB before HTTP headers. The optional player car is separate.
- Contact uses the measured visible envelope instead of applying a 4.65 m sedan collider to a 3.93 m sedan. Opposite and crossing traffic uses relative velocity; a 5 m/s car touching a 4 m/s car going the same way does not take the damage of a 5 m/s impact with a stationary car. Hit panels and scuffs are per vehicle and survive far/near transitions without deforming another vehicle’s shared geometry or its wheels.
- `node tests/urban-fleet-proof.mjs` covers all eight original GLBs, conservative centimetre-rounded envelopes, tyre ground, draw/triangle budgets, signed relative impact, sharing, damage/repair, actual city-life Low/High and airborne LOD. `node tests/manual-traffic-entry.mjs` goes through the actual DOM entry, optionally forcing a two-car crash on a same-grade Palm Avenue route; read its log to distinguish a verified crash from a skipped fixture. These are CPU/runtime tests; they do **not** certify physical-phone or laptop GPU FPS.

## Next-phase original SportCoupe + Tempo (two additions; not the frozen review)

The existing eight models, supplied-and-attributed McLaren P1 GTR, and original
Ronin-inspired player motorcycle remain intact. Both new meshes are fully
original procedural geometry. No downloaded body geometry, traced product
graphics, proprietary CAD, real plates, OEM logos, or manufacturer photos are
included. The two references below are **dimensional references only**, not
licensed model assets or assertions of endorsement.

| Original vehicle | Dimensional reference | Mounted envelope including mirrors / bumpers | Route envelope |
|---|---|---|---|
| SportCoupe (fictional mid-engine two-door) | [Porsche's published 718 GT4 dimensions](https://newsroom.porsche.com/dam/jcr%3A2ce145ce-3b81-4e71-be41-2b617187ba6d/S19_2630.pdf): 4.456 m length, 1.994 m with mirrors, 1.269 m height, a factual size-class reference only. AIR's individual shape, wheelbase, optics, intake, roof, panels and diffuser are original. | 4.48 × 2.004 × 1.22 m; wheelbase 2.70 m | Existing sedan, 4.65 × 2.05 × 1.65 m |
| Tempo (fictional Indian passenger/minibus) | [Force Traveller 3350WB published dimensions](https://www.forcemotors.com/vehicles/traveller-3350wb/): 5.585 m body length, 1.925 m body width, 2.615 m height, 3.35 m wheelbase. AIR's body contour, windows, roof, optical units, trim, livery and mirrors are original. | 5.682 × 2.338 × 2.615 m; wheelbase 3.35 m | Existing bus, 7.50 × 2.40 × 2.85 m |

The originals are 1:1 compared with the chosen size class; rounded conservative
bounds include lights, trim and mirrors. Measured tyre contact radii 0.3284 m
(SportCoupe) and 0.348 m (Tempo) use individual actual GLB pivots rather than
the parent traffic class's assumed wheel dimensions. They fit the existing
surveyed directional paths and bus laybys without changing lane classes, roads
or turn reservations. They enter the existing slot rotation rather than
increasing the traffic population. Far silhouettes stay a single draw (342
and 434 triangles); medium silhouettes stay a single draw (562 and 690
triangles); detailed GLBs use at most 3 body batches + 4 rolling wheel batches.
The total ten-vehicle compressed asset is about 208 KiB, on demand, vs 145 KiB.
The existing near vehicle cap remains 4/7/10. New models' visual polish was
inspected with the actual local GLB in a studio render, distinct from a
gameplay screen.

The [Tata Starbus 4/12 official dimensions](https://tatatrucks.tatamotors.com/autoexpo-trucks/pdf/STARBUS_EV.pdf)
describe a 12 m × 2.6 m class. This exceeds the existing bus envelope. No
full-size city bus has been injected or presented as tested; that requires
individual route clearance, sweep/turn and bay compatibility checks first.
A rights-cleared realistic branded bus/tempo mesh is still unavailable.
