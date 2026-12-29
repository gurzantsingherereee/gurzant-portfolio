# Phase 3 owned-ride recovery and garage preview

Independent foundations on approved base 2cd82a3. These modules do not create
new gameplay, new vehicles, modifications, real-money purchases, wallet
transactions, or portfolio/city edits. Boat recovery remains governed by
the actual existing dock rules. Ordinary Reset flight and confirmed
saved-progress Reset remain separate.

## Recovery contract

Call planRideRecovery(state, {surfaceAt, nearbyBoxes, trafficAt, physics,
nearestRoad, reason}) synchronously on the active owned car/bike/cycle,
while stationary. Supply the existing groundRideSurface, nearbyRideBoxes,
cityLife.trafficNear, closestRoad with level-aware option, and actual
Rapier 3D adapter. Reason is stuck or flip. On success the result contains
a pose, verified path, distance and reason (local-release/upright).
Apply the pose to the existing state, never replace the state object with
fresh defaults. The returned pose stops velocity, fits the real surface,
preserves exact yaw/ride mode and copies existing damage unchanged. Keep
mission, progress, parked ride and all unrelated existing fields. Restore
camera through the normal protected local transition. Apply only in the
same active ride/phase and synchronously before the scene changes.

Local release can move at most 4m, sampling in increments of 0.16m or less.
Each candidate has actual safeGroundSpawn wheel contact, full footprint
surface probes, level-consistent support, occupied body clearance and
Rapier casts between consecutive poses. The measured tilted deck rejection
matches the proven manual controller at both endpoints, permitting the
actual sloped supporting deck without ignoring overhead roads/guardrails
or unrelated obstacles. In-place righting of a visibly overturned pose
requires a conservative expanded rotational body envelope as well as an
upright valid floor and body. Current grounded controller visual tilt is
not a new full rigidbody flip simulation.

A vehicle already unsupported, inside a solid or water, moving, enclosed
with no safe local route, or missing the measured collision adapter yields
an explicit refusal, with no changes to state. Offer the existing ordinary
flight Reset as a separate deliberate action if no local solution exists.
Do not search across the city, use an elevated deck of the wrong level,
or waive collision to force a recovery.

## Parking and garage

parkOwnedRide adds optional groundSurface, staticBoxes, traffic, canExit
checks. It preserves the parked pose and damage and refuses excessive
tilt or movement. reenterParkedRide(player, parked,{surfaceAt,staticBoxes,
traffic,canApproach}) checks the actual adjacent parked body/approach and
exact spawn only; no remote entry or repair. The existing world line-of-sight
query is the authority for canApproach, and optionally canExit.

garageCatalog() supplies the three existing road ride descriptions and
original source palette swatches. createGaragePreview(scene,mode,
{finish:'original'}) optionally makes an isolated Three group from the
existing loaded player-car, player-bike or player-cycle root, excluding
unrelated occupants. The geometry and materials are locally cloned,
textures are read-only assets owned by the existing source, and the preview
has explicit disposal. No model loads are started by opening the garage.
Dispose it before the live scene/source is disposed. Temporary car proxy
is labeled as existing temporary original fallback, not a purchase or
alternate unlocked vehicle. Only original finishes accepted; source
swatches are descriptive, not manufacturer customization options.
No repainting, repair, ownership persistence, pricing, purchase or
future unlocks added in this Phase 3 task.

## Evidence

- Eight targeted Rapier/parking unit tests pass: local release all three
  ride modes, moving/water/wrong-deck and adapter refusal, actual walls and
  traffic, conservative in-place righting sides/overhead, parked re-entry
  exact damage and blocked approach.
- Actual city proof: approved 292 source roads, 19,015 generated roadway
  triangles; surveyed building/transport boxes and real Rapier adapter.
  24 successful road/bridge/ramp cases (8 routes × 3 rides), each 1.15m
  verified release, all 24 conservative in-place rightings; real coastal
  water denied. Ramp heights up to 5.12m, 456 collision queries, 141 shape
  casts, zero invalid obstacles. No source placement or threshold altered.
- Actual loaded garage geometry proof: licensed source car 61,908 triangles,
  original roadster 22,484, bicycle 184, original temporary car proxy 308.
  Clone ownership and disposal verified. No source material/geometry changes.
- No device/browser FPS, visual garage UI or interactive recovery wiring
  claimed. These require host adapter tests before phase review.
