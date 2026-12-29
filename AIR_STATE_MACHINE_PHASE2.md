# AIR Phase 2 core: state machine and typed scoped events

Base: `53fcc05`. This isolated implementation contains core modules and tests, **not world integration**, physical simulation changes, or deployment.

## Wiring

```js
import {createAirEventBus, AIR_EVENT} from './air-event-bus.js';
import {createPlayerStateMachine, PLAYER_ACTION as PA} from './player-state-machine.js';

const bus=createAirEventBus({onError:(error,event)=>console.error('AIR event',event.type,error)});
const player=createPlayerStateMachine({bus});
// Existing phase/rideMode variables are temporary compatibility views. Once
// all lifecycle writes are migrated, read player.phase/player.rideMode directly.
// Keep physical state (position, velocity, wheel support, etc.) separate.
function applyPlayer(action,payload={}) {
  const next=player.dispatch(action,payload);
  if(!next.ok) { /* notify via toast when user-triggered */ return false; }
  phase=next.current.phase; rideMode=next.current.rideMode;
  return true;
}
```

Use `player.can(action,payload)` as a pure preflight: no state or event publication. First check allowed phase/mode, then run the existing physical/scene validation. Only dispatch with `{verified:true}` after the relevant approved existing safe-ground/landing/interior/boat/route/model readiness check. Do not treat the boolean itself as physics. Prepare callback resources and put the legacy phase/mode values in sync before rendering the next frame. Subscribers receive committed immutable previous/current snapshots, not mutable transforms. They should schedule follow-up actions after event delivery, never synchronously reenter state dispatch.

A transition result has `ok`, `changed`, `current` and (on success) `previous`; rejection has `code`, `message`, `current` unchanged. `current.mode` is the active player mode (interior/metro override legacy rideMode); `current.phase` and `current.rideMode` retain established world values. `canMove` means lifecycle permits movement, not that the menu/dialog is closed: keep existing input ownership checks. 

Capture `current.revision` after asynchronous transition start or route replacement, then pass `expectedRevision` to the completion event. Old callbacks from replaced routes fail with `stale-transition` even while phase is still autofly. Never use old callbacks to move pose before validating revision.

### Actual world.js migration map
| Existing function/event | Action + payload | Result |
|---|---|---|
| model and Rapier initialized, initial takeoff animation queued | START_TAKEOFF {verified:true} | loading → takingoff/drone |
| transition completion after takeoff | FINISH_TAKEOFF {verified:true,intro:!swept,expectedRevision} | sweeping or flying; existing cinematic remains |
| endSweep / skip | FINISH_SWEEP | flying/drone |
| setRide safe spawn/park/unpark validated | SWITCH_RIDE {rideMode,verified:true} | flying/new ride |
| land target from actual raycast | START_LANDING {verified:true} | flying/drone → landing |
| landingStillClear fails | ABORT_LANDING | takingoff/drone |
| successful free/pad landing | FINISH_LANDING {verified:true,expectedRevision} | landed/drone |
| district panel opened from walk context | WALK_PANEL {verified:true} | landed/walk; preserve physical walking position |
| takeoff / back to street | TAKEOFF | takingoff/drone or flying/walk |
| deliberate panel dismissal before routing | DISMISS_PANEL | flying/same ride |
| setRoute / guideMarina / guideVilla / guideForest / Avenue | START_TRAVEL {verified:true} | autofly/drone; retarget also publishes a revision |
| finishTravel / Skip | FINISH_TRAVEL {verified:true,expectedRevision} | flying/drone |
| Escape cancels marina travel | CANCEL_TRAVEL | flying/drone |
| startRide / Board metro | BOARD_METRO {verified:true} | metro/drone |
| arrive / Skip train | FINISH_METRO {verified:true,expectedRevision} | flying/drone |
| enterInterior measured door/landed panel | ENTER_INTERIOR {fromWalk,verified:true} | interior; stores exact street vs panel return |
| exitInterior restored external scene | EXIT_INTERIOR {verified:true} | saved flying/walk or landed/panel |
| actual boat boarding slot succeeds | BOARD_BOAT {verified:true} | flying/boat |
| actual dock disembark succeeds | LEAVE_BOAT {verified:true} | flying/walk |
| launchRace after validated start, exterior only | START_RACE {verified:true} | flying/drone; cancel any old travel and clear obsolete phase resources before commit |
| Reset clears runtime game/route/interior/metro and physically prepares launch | RESET {verified:true} | flying/drone; saved points not deleted |
| error(message) | ERROR | error terminal until Exit |
| exit() | EXIT | exited; dispose event scopes and bus after transition |

Do not skip central guards: the previously reproduced fast-travel→race stale skip is rejected, boat cannot start air travel/metro/race, active metro cannot start another route, unsafe spawn/entry rejected. Race from interior must first dispatch EXIT_INTERIOR, as existing logic does. Repeated callbacks (including stale route revision) never mutate state.

Arrested mode/phase is explicitly reserved but `ARREST` / `RESPAWN` always reject feature-disabled in Phase 2; no toggle enables it. New optional cartoon gameplay requires the later approved Phase 4.

## Event bus
One instance per game entry, no global singleton. Built-in typed names `AIR_EVENT.PLAYER_TRANSITION`, `PLAYER_REJECTED`, `INTERACTION_REQUEST`, `INTERACTION_RESULT`, `MISSION_CHANGED`, `ECONOMY_CHANGED`, `WANTED_CHANGED`. See the exported validator registry; additional managers can register their own namespaced typed events with `define(name,validate)` before subscription. Validators must return exactly true. Unknown/invalid events throw before queueing. FIFO synchronous queued dispatch preserves order when one listener emits another event; listener errors report via onError without breaking unrelated listeners. A 1000-event cascade limit reports an explicit error rather than hanging a frame. Event envelopes/payload records are frozen; nested domain data is the producer's immutable snapshot responsibility.

```js
const missionScope=bus.scope('mission-screen');
missionScope.on(AIR_EVENT.PLAYER_TRANSITION, ({current})=>refreshHud(current));
missionScope.dispose(); // when screen/mission exits; other scopes stay active
bus.dispose();         // on global game exit; every listener is detached
```

## Regression evidence
`node --test tests/air-event-bus.test.mjs tests/player-state-machine.test.mjs`: 15 tests passed. Coverage: event validation, FIFO nested order, listener error isolation, scoped/once disposal, unregister during delivery, bounded event cascade; immutable preflight/snapshot, startup with/without cinematic, all ride modes, physical guard rejection, district panels/door return, landing/rebound/takeoff, boat dock and denied water transitions, metro/route replacement/old skip, explicit refused arrested mode, reset/error/exit/reentry, reentrant listener guard and stale revision rejection.

After root wiring, rerun actual entry tests for all existing controls, door/boat/metro/landing and game hub transitions; test real phase reads and state-machine revisions in the user-facing DOM path, not merely this pure state module. Keyboard/touch and physical scene tests are still required. No FPS or actual world integration claim from these tests.
