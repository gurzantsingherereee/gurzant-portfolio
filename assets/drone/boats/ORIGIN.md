# AIR Motor Launch — original next-phase asset

Original unbranded mesh created for Gurzant Singh's portfolio. All geometry and material colors are authored directly in the included Blender Python source build-motor-launch.py. No external meshes, textures, logos, recordings, game characters, or photos are embedded. No third-party asset license is required for this original commissioned asset. This note is not a public redistribution license for Gurzant's portfolio.

The design is a generic small freshwater/coastal recreation craft with curved fiberglass V hull, open seats, wraparound windscreen, teak-style nonslip planking, stainless mooring/hand rails, helm, and outboard. General visual reference: [Motorboat at Kankaria Lake, Ahmedabad](https://commons.wikimedia.org/wiki/File:Motorboat_at_Kankaria_lake.JPG) (CC BY-SA 3.0; photo not used in output) and [Mandovi River ferry](https://commons.wikimedia.org/wiki/File:Ferry_at_Mandovi_River,_Old_Goa.jpg) (CC0; reference only). Not a replica of these boats or a manufacturer design.

- Blender convention: +Y bow, +Z up, origin at waterline. GLB convention: -Z bow, +Y up, origin at waterline.
- Asset navigation envelope: 4.20 × 1.65m, draft .32m, seated craft air-height reservation 1.45m, additional .14m safety margin in the virtual game.
- Near file: 535,624 bytes, 11,127 triangles, 18 actual Three mesh primitives. Exact world dimensions 4.174m × 1.626m, keel −.313m, top .988m.
- Far file: 62,196 bytes, 1,158 triangles, 9 mesh primitives. Exact world dimensions 4.141m × 1.620m, keel −.310m, top .930m. Both LODs use the same conservative navigation hull.
- Locators: Waterline, DriverSeat, PassengerSeat, BoardingPort, BoardingStarboard, WakeOrigin, MotorPropellerPivot, SteeringWheelPivot. Near propeller and steering wheel groups are separate; no character is baked into the asset. Verify seated character head/hand/feet contacts at integration.
- No heavy texture maps; PBR roughness/metallic materials, geometry-authored trim and planks. Static pieces consolidated by material. Near and far GLB files are not yet imported by the current website or Drone Mode.
- Reproduce in Blender 4.x: blender -b -t 4 --python assets/drone/boats/build-motor-launch.py. Optional source-model renders: set AIR_BOAT_PROOF=/tmp/boat to write 3/4 and interior images. Tests: node --test tests/boat-model.test.mjs.

## Candidate external sources (not embedded)

- [Grab3D Motorboat](https://grab3d.com/models/vehicles/motorboat/) has a [CC0 procedural-origin license](https://grab3d.com/dl/motorboat/LICENSE.txt), published 15,248 triangles and 1 MB GLB, 7.53m overall length; useful source for a later larger model, not the measured compact craft.
- [Grab3D Speedboat](https://grab3d.com/models/vehicles/speedboat/), CC0, published 19,648 triangles, 1.2 MB. 8.84m overall, intended for open sea only pending measured berth and route proof.
- [Grab3D Rowboat with Oars](https://grab3d.com/models/vehicles/rowboat-oars/), CC0; light variant 12,765 triangles / 808KB with separate oar pivots. Actual outer width including oars is 2.63m, despite narrower hull; do not assume 1.3m collision width.
- [Innerscene Motorboat](https://www.innerscene.com/tools/library/3d-parts/motorboat-with-outboard-engine-ad5a12bb) and related original CC0 watercraft: advertised publisher model only. Legitimate direct advertised endpoint returned a notice-only GLB, not the advertised vessel; that file was not used and no further download workaround was attempted. Manual source acquisition and verification would be required.
