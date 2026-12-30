# AIR regional metro connection engineering study

**Status: engineering survey only. No new track is rendered or operated. Existing
eight-station dual-track loop remains untouched.**

The existing physical city line has a 1,514.36 m centreline and separate
1,524.92 m / 1,503.80 m directional tracks. Both are closed loops. Trains follow
those immutable loop paths without a switch or block-reservation API. Simply
laying new rails beside them would neither connect the gameplay nor prevent a
collision.

## Exact connection blocker

`surveyMetroTurnout()` follows the existing northern straight at z=-211 m,
using the actual track offsets, existing rail polylines, and exact segment
intersections. The surveyed straight is 51.721 m. A 35 m-radius northern
dual-track branch meets the existing opposite track at x=15.338 m,
z=-212.680 m, only 15.097 m after the proposed switch. The study assumes a
4% maximum design gradient and needs 3.79 m vertical separation (2.51 m
existing carriage + 0.78 m slab + 0.50 m margin); at that intersection the
branch can rise only 0.604 m. It needs at least 94.75 m of transition, exceeding
the whole measured straight, before allowing additional vertical-curve easing.

This proves the proposed conventional grade-separated branch is not feasible on
the existing straight as authored. A level turnout/crossover could be considered
only after replacing the affected physical rail hardware, introducing protected
switch positions and a shared block/interlocking scheduler that holds trains
before an occupied conflict, and retesting all existing passenger routes.

## Candidate regional trunk

The non-rendered candidate curves through the existing mountain terrain and
continues onto reserved land south of North Quarter and East Gardens.
`studyRegionalRail({terrain,roadSample,solidBounds})` samples the actual
terrain profile and upward rendered road triangle layers, includes a conservative
full deck footprint against known building/prop solid bounds, and solves the
lowest permissible 4%-grade height envelope. It surveys dry column/portal
foundation locations outside actual pavement and solids, reports unsupported
spans instead of pretending bridge structure exists, and retains proposed
station positions. Neither destination is advertised as a station until a
physical platform, safe pedestrian approach, boarding and train operation exist.

### Measured final corridor result (not built)

CPU proof assembled the original Three.js city, connected highway, North
Quarter and East Gardens. The solver used 7,207 actual solid bounds and the
physical road triangle sampler. Results:

- Candidate alignment 1,289.061 m, 6,027 cross-section samples; minimum
  horizontal radius 35.0 m, maximum grade 4.0%.
- 143 cross-sections with road surfaces beneath the deck and 84 with known
  solid bounds; no sampled water crossing. Conservative envelope sampled
  minimum road clearance 12.414 m, minimum terrain/solid clearance 0.35 m.
- **Envelope start height 17.576 m**, 11.826 m above the existing 5.75 m
  rails; therefore this proposed corridor cannot join directly. All
  sample-derived clearances are study metrics, not constructed meshes.
- 64 possible pier/portal locations (69 dry feet), 3,381 actual road/water/
  solid footing probes pass. The first 76 m remains an unsupported span;
  an engineered span or a revised approach is needed.
- Candidate station anchors (x/z world metres): North Quarter (112,-1048),
  chainage 986.15 m, rail y=11.875 m; East Gardens (302,-1050), chainage
  1,176.60 m, rail y=10.810 m. Pedestrian connections unbuilt.

All 14 existing metro and new switch-study unit regressions pass. The
standalone corridor study passes by successfully identifying blockers rather
than by asserting an operational route. No actual rendered track, train
operation or GPU FPS test was attempted for this unbuilt corridor.

## Acceptance sequence, before implementation

1. Reallocate enough surveyed right-of-way for a true two-track north junction,
   with grade-separated or positively interlocked crossing. Do not modify the
   old production route while trains still use it.
2. Rebuild affected deck, running rails, ties, switches and pier geometry with
   actual collision bounds. Prove both train envelopes and all original road
   and pedestrian clearance.
3. Reserve/validate the regional corridor against actual streamed terrain
   and vegetation, rural settlement/plot support locations and existing and
   expanded road geometry. Engineer any reported unsupported span, rather than
   placing unsupported track or columns into road lanes.
4. Build real regional stations, same-world walking approaches, physical
   boarding surfaces and train schedule/interlock; retain original eight
   destinations and restore-safe Exit/Reset.
5. Test the complete line end-to-end on real rendered geometry including
   reversed directions, actual train-body envelopes, road traffic under
   supports, boarding, no opposing train occupation of the turnout,
   low/medium/high streaming, and real hardware performance.

Tests: `node --test tests/regional-metro-study.test.mjs` (exact crossing and
source preservation); `node tests/regional-metro-corridor-proof.mjs` (real
scene corridor/footprint study). Existing metro regression suite passes.
