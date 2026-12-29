# Phase 2 unified contextual input and simulation-step adapters
Independent review branch from 53fcc05. No world.js, scene.js, city layout, project records, traffic routing or published page modifications.

## Resolver audit and source of truth
The existing nearContext function in pedestrian.js already owns measured thresholds, priorities, registration rules and deterministic stable insertion order. Keep it. The new interaction-resolver.js wraps that exact function, selects the owning mode, normalizes one button prompt, and returns one typed action. It does not duplicate distances, perform a landing probe, open a room, write progress or move anything itself.

Existing ownership preserved:
- Modal/native controls/loading/transitions suppress outdoor context; indoor mode exclusively owns the current venue prompt. Indoor E with no venue is quiet.
- Drone E is a held height-up control (including repeated keydown), not an interact action. Space requests exact landing or existing takeoff, not E. Landing preview is visual/cheap and never sufficient to approve actual landing.
- Car/bike/cycle E requests the existing safe step-out/park owner, desktop has no contextual button, mobile does. Space does not exit the vehicle.
- Boat E/Space requests the existing exitBoat owner; while away from a berth, there is no visible Dock button, but the existing failure message/physical validation still belongs to exitBoat.
- On foot: own parked ride first, then real boardable dock, then existing nearContext. Rank 0 registered door/metro/district (distance, then stable insertion order); rank 1 named resident; rank 2 vehicle/scenery inspect; rank 3 Goldie only after the existing deliberate screen/occlusion gate. A moving vehicle is inspect-only.
- A click/tap re-reads live state rather than trusting a cached object. Optional expectedKey compares stable target identity against currently resolved prompt; a stale prompt suppresses action and refreshes label instead of unexpectedly opening a replacement target.
- One action handler executes at most once; a failed physical action never falls through to another candidate. Repeated ground/room E is consumed but does nothing. Native video/link/input/select/textarea/contenteditable gets its own key, and focused button Space stays native except the established land button.

## Root integration (no code changes made here)
Mount with one readSnapshot closure of current phase/mode/HUD state. Values can be lazy callbacks, so owner checks happen before expensive model queries.

```js
const contextual = createInteractionResolver(() => ({
  phase, rideMode, state, mobile,
  worldActive: controlsActive(), roomActive: roomControlsActive(),
  hidden: document.hidden,
  modalOpen: !ui.dialog.hidden || !motionHud.hidden,
  menuOpen: overlay.classList.contains('flight-menu-open'),
  freeLanding,
  landingPreview: () => landingPreview, // read cached preview only
  ownRide: () => canEnterParked() ? state.parkedRide : null,
  boatDocked: () => marine?.dockForBoat(state),
  boatBoardable: () => marine?.dockForWalker(state),
  roomVenue: () => interior?.venueContext?.(),
  npc: () => model?.cityLife.nearest(state),
  vehicles: () => model?.cityLife.vehicles || [],
  shops: () => [...bazaarContexts, ...(model?.cityDetails?.interactionPoints || []),
    ...(model?.interactionPoints || [])],
  stations: stationContexts, pads: available,
  companion: getDeliberatelyVisibleGoldie, // extract existing camera + LOS gate unchanged
}), handlers);
```

Handler mappings retain exact current implementations:
- input.height-up: same held-key path (cancel automatic, clear mouse, keys.add('e')); keyup still deletes.
- ride.enter-owned: setRide(action.mode,true); ride.exit: setRide('walk'); ride.switch: setRide(action.mode). No bypass of park/spawn checks.
- boat.board / boat.exit: boardBoat() / exitBoat().
- npc.talk: talkTo(value); pet.meet: meetGoldie(); metro.open: metroDialog().
- district.open: existing landedPad/selected/walkingReturn assignment, clearInput, openPanel.
- room.enter: closeDialog, enterInterior(action.room,true,value).
- room.venue: existing interior.greetVenue, seeVenue/persist/showVenueEvent sequence using resolver's freshly selected value.id (not another lookup).
- vehicle.inspect / scenery.inspect: retain existing dialog content, not automatic entering/board.
- walk.no-context: current walk-closer toast.
- landing.try-exact: land(); landing.takeoff: takeoff(); exact landingStillClear and takeoff return semantics unchanged.

On HUD updates use contextual.display().prompt; assign its label/kind/key, not separate candidate selection. On indoor prompt only show room owner, outdoors only world owner. For key-e, key-space, key-f pass repeat and nativeBlocked from nativeInputOwns, call contextual.activate exactly once, preventDefault if the decision consumes it, and return to avoid the original duplicated branches. Keep keyup clear and existing Esc/Tab/H logic. Touch data-interact and data-room-interact can pass expectedKey from last displayed prompt. Hidden/blocked/stale tap does not execute. On stale, refresh the prompt. Floating landing button remains separate visual owner via contextual.landing() and land-tap; panel takeoff uses the existing direct takeoff handler. Retain existing exact landing probe cadence and denial cooldown.

## Fixed timestep and dynamic resolution
Current world.js render RAF is already paced (FramePacer, 60 desktop / 30 mobile). rawDt from actual accepted callback is fed to QualityGovernor and RenderBudget, with dt capped at 0.13. Pedestrian/ground vehicle have internal spatial substeps and Rapier sweeps; drone moves once per dt. This is bounded but not a fixed physics timestep. The staged fixed-game-step.js exposes FixedGameClock with 1/60s fixed step (0.01667, below .05), max accepted frame 0.13s, max 8 steps, no whole-step backlog across stalled frames, and fractional accumulator. StepImpulse holds one-shot swipe until a real step consumes it exactly once. Tests demonstrate equal final flight, walk and ground-controller state across 30/60/90/144 draw cadence.

Safe hookup:
1. Keep original rawDt, FramePacer, QualityGovernor, RenderBudget, viewport/DPR/renderer/composer logic exactly separate. Advance physics only for active play after draw acceptance; retain clamped presentation dt for camera smoothing, rotor spin, cinematics/UI, visual particles/audio and elapsed times. Do not sample FPS from fixed dt or execute a draw for each step.
2. In flying/live input block run movement updates inside clock.advance(rawDt,controlsActive(),callback). Recompute old position, dynamic nearby solids/grade queries, actuation and Rapier sweep/resolve for each bounded step. Held input reused each step. For swipe yaw, consume existing accumulated value ONLY on first substep, leave untouched if zero steps; don't blindly multiply boat steering or reapply yaw per step. Call existing safety/impact/rule owners normally; their cooldown time uses monotone step clock.
3. Keep body action input cancellation deliberate and once per frame, timed state based on existing elapsed. Keep scene/model.update, NPC/traffic updates, HUD, audio, game/race rendering and effects outside substep loop to avoid several full scene traversals/audio or multiple reward records per render. Traffic read-only pose snapshot stays original unless authoritative traffic simulation is separately upgraded. Camera can interpolate presentation snapshots but must never overwrite authoritative physics state. Actual race/delivery sweep check should process movement witnesses or retain previous behavior until separately tested.
4. Interior movement can run same fixed step with roomControlsActive, keeping existing interior.walkView collision; render and venue refresh once per frame. Metro/autofly/takeoff/landing remain authored time transitions with their current safety checks, not manual driving physics. If transitions are later fixed-stepped, check phase and stop remaining steps on completion.
5. On reset/entry/exit/teleport/mode or phase switch/visibility/menu or modal pause, clock.reset aligned to current elapsed and clear pending swipe. No background-time catch-up or lost queued input. Track existing time for race clocks and UI; fixed simulation time monotonically advances only during active steps, not scheduling a reward several times.
6. DRS already caps actual framebuffer pixels (mobile Low 250k, Medium 400k, High 620k; desktop cap by tier and weak device), then uses scale .60–1 in auto. Manual graphics remain manual. Keep this. Current activeFrame only tests outdoor controlsActive, so interior FPS is not sampled; if user explicitly wants indoor DRS, extend sample activeFrame to movementActive() / roomControlsActive() while excluding hidden/dialog/menu/loading, no other change. resize only on actual changed scale; do not couple DRS to collisions, camera viewpoint or world speed.

## Verification
19/19 unit tests passed: new interaction resolver, fixed game clock, and existing graphic governor. Proven actual measured-source station/bazaar/district context parity, six mode ownership paths, modal/native and repeated E, optional stale tap guard, one dispatch, no preview-as-landing, fixed-step caps at 30/60/90/120/144/165Hz, impulse not repeated, pause/no-backlog, and deterministic existing flight/walk/car controllers on same flat floor. No full runtime integration or device FPS claim: root must run actual free-walk/direct-doors, grounded vehicle routes, mobile controls, room venue, Goldie, free-landing, delivery/race, Exit/re-entry and browser QA after mounting.
