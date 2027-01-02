# Cedar directional passenger platforms — native footbridge review (2027-01-03)

**Inactive review; not in the public game.** No changes to the production map, timetable, train registry, existing portfolio, or player controller.

The exact previous capped reconnaissance is repeated: 160 eligible lift sites; 11,872 tower/landing checks and 33,240 full-width span checks. Selected anchor-to-anchor lengths remain 44.7137 m west and 89.4856 m east. Native clear spans between the door faces are 41.8014 m and 86.5024 m. Both spans have continuous original steel truss geometry, visible handrails, and a walking deck. Each has two enclosed 3 m tower footprints, a short lower landing, and a vertically moving cabin with endpoint-only, interlocked landing and cabin gates. The four previously verified physical platforms retain their support geometry and all guards except the precise 1.74 m access openings. A prior surveyed west ramp waypoint fixture is retained and every native ramp clearance/floor check is rerun; the complete original survey fixture is retained separately.

## Exact native proof

Run with Vite SSR from the review checkout:
```sh
node --input-type=module -e 'import {createServer} from "vite";const s=await createServer({server:{middlewareMode:true,hmr:false},appType:"custom"});try{await s.ssrLoadModule("/tests/cedar-dedicated-footbridge-native-proof.mjs")}finally{await s.close()}'
```

Exit 0. 1,650 bridge deck rays, 284 moving cabin floor rays, 20 native platform guard/opening rays, 132 threshold and platform seam checks. Maximum height error 0.000003492 m. Seven track underside rays: minimum 4.620 m actual gap. 61 road underside rays: minimum 8.545 m. Existing 120.875 m west ramp and four station platform checks remain passed. No public walking or actual collision controller integration was attempted; gates are visual state in the standalone prototype, not player collision integration. East ground-side station access remains unsolved. This is not a real-world engineering design and does not claim structural engineering validity.

Next: survey a third, ground-side terminal access near the existing East Country rail approach; then integrate actual collision/door interaction, accessible cabin travel and both end-to-end station walks with the real controller. Keep through service inactive until verified and the frequency decision is resolved.
