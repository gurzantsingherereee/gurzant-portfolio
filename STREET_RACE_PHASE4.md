# AIR Phase 4 · Ring Circuit review module
Isolated implementation on exact approved V5.4 source a8d6d109dafb8205c67ea70e3fb9e22b48a13299. No production publish. World entry/HUD/mission integration belongs to the main review branch; the modules do not change city placement, roads, portfolio content, generic traffic routing or the normal player controller.

## Course and controls
- Original 12-link ring expressway; both legal same-direction lanes plus every cached connector. Measured 1,792.244 m / 1,812.04 m; zero seam gaps. 19 ordered direction/grade-aware two-lane checkpoint gates. Default 2 laps, selectable 1–4; actual road surface and existing Rapier shape casts, not position animation. Computer racers have different target pace, curve braking, traffic headway, stop-line prediction and a last-legal-pose safety guard. Player retains existing direct controls and traffic-signal courtesy warning.
- Explicit host opt-in only from a validated car-mode entry. Atomic four-car grid validation uses the actual ground support, static obstacles, other vehicles. Countdown 3 s (no motion), position, elapsed time, laps, result/damage, restart and cancel. Failed grid does not move any car. Player damage survives restart and entry; fictional event scoring resets. Player finish is verified by direction/width/grade and all ordered gates; timeout is not a successful finish.
- Three original Fleet SportCoupe vehicle models, each 5,292 triangles, painted distinct original colors using existing fleet implementation. Lazy near LOD, fallback original vehicle proxy, existing body-damage renderer and optical lights. Only the three opponents plus one virtual checkpoint indicator; player's existing car remains owned by the host. No new protected content, music, assets or models.
- Ordinary traffic must keep running and see the race's stable external footprints in its existing obstacle checks. No removal or road mutation. Ambient cars are physical obstacles in every race cast. Do not run the normal manual controller for the same frame as the race controller. Explicit cancel removes only race actors and retains the actual current supported car pose; don't teleport to an unverified previous position.

## Integration API
```js
import {buildStreetRaceCourse, createStreetRace} from './street-race.js';
import {createStreetRacePresentation,streetRaceHud} from './street-race-presenter.js';
const course = buildStreetRaceCourse(model.organicLaneNetwork);
const race = createStreetRace(course, {
  laps: 2, surfaceAt: groundRideSurface,
  nearbyStatic: (s, r) => nearbyRideBoxes(s, r),
  trafficAt: s => model.cityLife.trafficNear(s),
  physics, weather: () => currentWeather,
  nearestRoad: p => closestRoad({...p, levelAware:true}),
  onImpact: event => { /* use existing vehicle damage + impact feedback */ },
  signalAllows: (candidate, previous) => model.organicTraffic.manualSignalAllows(candidate, previous),
});
// Explicit confirm; validation is atomic and does not touch pre-existing poses.
if (!race.restart({playerDamage:state.rideDamage})) {/* display race.snapshot().failure */}
const visual = createStreetRacePresentation(model.scene,{course,quality:'low',onError:console.warn});
// Every active simulation substep; do not tick while UI paused.
race.step(dt,existingVehicleControlInput);
Object.assign(state,race.player);
state.externalTraffic=race.externalTraffic();
// Model's existing ordinary traffic should receive externalTraffic in obstacles,
// and other player collision queries may consume race.traffic()/walkObstacles().
const snap=race.snapshot();
visual.update(snap,elapsed,{quality:'low',time:'sunset',weather:'clear'});
const hud=streetRaceHud(snap,course);
// On cancel / Reset / Exit:
race.cancel();visual.dispose();state.externalTraffic=[];
```
Traffic methods return stable arrays of reused objects while active, empty on cancellation. `snapshot` contains all four read-only controller pose views. On successful finish, phase is finished, failure null, player ranking finishTime finite and lap === laps, and finishOrder includes street-race-player. The host owns unique attempt ID and deduplicated reward. `streetRaceTestInput` is test-only standard control emitter, never an auto-driving player.

## Verified on isolated module
- Full actual two-lap circuit on exported lane cache/road meshes and Rapier: all four finishes, no offroad or unintended contact; 360,006 shape casts. Intentional same-lane physical contact damages both cars. Wrong direction/width/grade, occupied grid, fixed countdown, restart and cancel checked.
- Live stable traffic arrays, AABB/footprint elevation, restart damage retention, clearing on cancel. Independent signal stripe across actual lane: 233 blocked lookahead probes, all AI hold at red, green permits legal progress. Host uses existing actual signal controller.
- Assembled city Low and High: 7,828 physical support checks per tier; all four one-lap times 156.2 / 169.95 / 189.1 / 192.7 s; zero offroad or unintended impacts; 184,740 / 184,450 real Rapier casts (no malformed geometry).
- Actual assembled Low and High visual layer proofs: all 3 original loaded GLBs at 5,292 triangles each, exact wheel-plane pose binding, a single actual ordered gate, finished gate hidden, cancellation and scene resource disposal; no load errors.
- Actual ordinary traffic coexistence 60 simulated seconds: 9,523 ordinary vehicle pose samples, 871 nearby body-clearance checks, zero interpenetration within contracted actual envelope. Two physical impact events and resulting participant damage (not a collision-free driving claim), race progressed to checkpoint 7. 63,612 Rapier casts, no invalid obstacles. This test uses the real lane network, original road meshes and real traffic controller with external footprints, not a frozen or removed fleet.
- CPU scene, lane and WASM tests are **not** physical device FPS or a claim that every traffic layout was exhaustively tested. Native full browser UI test belongs to integration QA. No publication.
