# Optional fictional arcade token-and-tag mode (Phase 4)

No real establishments, clients, offence simulation, weapons, injury, payments,
real-world tactics or surveillance are included. Neutral cartoon timer and tag
challenge, opt-in from the original imaginary **music shop only**; do not attach
it to the AIR retail showroom or any campaign. The token is virtual. Wanted
level is a purely fictional difficulty (1–3). Existing city meshes and assets
are preserved. Three turquoise original AIR Compact proxy models with a fixed
golden arcade marker (no police agency insignia, no rapid flashing) are pooled.

## Host API and lifecycle

- Lazy-create `createArcadeRuntime(model,{canRespawn,canOccupy,canTag})`
  only after entering Fly Mode. Returns null
  if actual scene, lane network, road sampler, signal state or the host's
  checkpoint validation is unavailable. No meshes until opt-in.
- Start only after explicit fictional consent from the original record/music
  room. The room is currently accessible from the landed Night District and
  Creative Quarter facilities. No actual exterior door exists. Exit via the
  existing interior state action, then switch to Walk at the genuine local
  pad using the normal walking safe spawn, and verify state is walk. Set
  safeCheckpoint to that actual position; `start({fictionalConsent:true,
  shop:'music',player:state,safeCheckpoint,difficulty:1|2|3,traffic})`.
  Exact checkpoint must be within .8 m of actual walker. The host may also
  pass other active traffic via traffic; use the same collision contract.
- Host's canRespawn callback requires actual walk floor within tolerance
  and actual clearance from all static and dynamic colliders. A return is
  an explicit user action only after a tag, never automatic: call
  `safeRespawn()` again on click, which repeats current occupancy checks.
  If null, leave the player at their current safe location.
- `update(dt,{player:state,traffic:otherModeTraffic,paused})` freezes in UI
  pause or tab hidden, clamps dt and updates at bounded substeps. Host resets
  mode on mission switch, fast travel, entering rooms, takeoff/reset/exit.
  Automatically resets if user ride mode isn't walk. No persisted wanted state.
- `snapshot()`: phase (inactive/active/complete), wantedLevel (0–3),
  remainingSeconds, outcome (escape/tagged/null), checkpoint, patrols.
  Level 1: 25 seconds and one patrol; level 2: 35 seconds and two;
  level 3: 45 seconds and three. Countdown complete is a token game victory.
- `traffic(player?)` (alias groundObstacles) returns active items
  {id,kind,pose:{x,y,z,yaw,visible,velocity},shape:{w,l,h},type:'compact'}.
  `externalTraffic()` returns flat {x,y,z,yaw,visible,velocity,id,type,
  footprint:{w,l,h}} actual ground-floor poses, for normal traffic avoidance.
  `walkObstacles(player?)` returns AABBs for walker/camera/landing safety.
  Host merges these with actual existing collision inputs.
- `reset()` hides actors, clears timer/outcome/tags; `dispose()` resets and
  removes all pooled meshes, disposes shared body/marker geometry/material.

## Measured safety

Actual city lanes, same-floor real road triangle sampling, wheel plane fit,
conservative car clearance envelopes, local static collider index, current
traffic, parked player ride and nearby visible walkers/pets are checked on
every bounded movement proposal. Existing live signal reservations and phases
are checked prior to entering junction; patrols also never simultaneously
reserve the same virtual turn. Tag needs ordinary same-level visible line of
sight through actual registered scene bounds, not physical contact.

No claim of physical GPU throughput or full-world collision coverage. Real
entry/UI, normal traffic bidirectional yield, lifecycle on Exit/re-entry and
the deployment remain root integration QA responsibilities.
