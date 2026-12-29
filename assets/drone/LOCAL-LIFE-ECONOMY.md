# Phase 4 optional local game life — V5.4 integration
Scope: optional session wallet and walking stamina, three digital collection
cards based on existing garage source finishes, and a bounded fictional
session-event feed. No actual repaint, new 3D assets, external transactions,
or portfolio gating. Ordinary stamp-based drone rewards and wardrobe are
unchanged, free and independent of the optional collection. Token shop,
food, additional vehicle custom finishes and sleep animation remain deferred.

## Mount on the existing world
In `world.js`, import the new modules:
```js
import {createLocalLifeEconomy,localLifeExtension} from './local-life-economy.js';
import {buildLocalLifePanel} from './local-life-ui.js';
```
Add save extension `lifeeconomy:localLifeExtension` next to the existing
foundation and cameramotion validators. Use the existing mission foundation
with `allowWallet:true`; its initial and re-entered wallet is still OFF.
Instantiate:
```js
const houseRestAvailable=()=>phase==='interior'&&interiorId==='house'&&!!interior;
const life=createLocalLifeEconomy({state:progress.lifeeconomy,missionManager,canRest:houseRestAvailable});
```
The closure won't read phase/interior until called by the actual game. Update
`persist` to set `progress.lifeeconomy=life.saveState()` alongside
`progress.foundation=missionManager.snapshot()` before saving. Keep save
manager's existing status; do not claim save success if `save()` fails.

Create `gameLifeDialog()` using the actual world dialog and current house check:
```js
function gameLifeDialog(){
 showDialog('AIR / Optional game life',buildLocalLifePanel(document,{
   life,save:persist,canRest:houseRestAvailable,close:closeDialog
 }));
}
```
No additional global listener is required: the panel creates local DOM listeners
and restores keyboard focus after actions. The optional panel can be opened
from a house interior HUD button or the existing phone. In the actual phone
construction, supply:
```js
const local=life.snapshot();
buildPhoneShell(document,{...existingPhoneOptions,
 onGameLife:()=>go(gameLifeDialog),lifeEnabled:local.enabled,
 balance:local.wallet.balance,ledger:local.ledger
 });
```
The phone retains the same 10 apps and adds links only inside Wallet/Settings.

Optional walking sprint only: inside existing fixed-step walk update,
`requestedSprint=(keys.has('shift')||sprintPointers.size>0)`;
`sprinting=requestedSprint&&life.canSprint()`; use `sprinting` for the actual
existing physical walk controller. After movement, call
`life.tick(dt,{mode:'walk',active:true,moving:Math.hypot(state.x-old.x,state.z-old.z)>.005,sprinting})`.
This only consumes active simulation time, never consumes stamina while
standing, in a vehicle, inactive/hidden or if the optional feature is disabled.
No death, no barrier to ordinary walking; exhaustion requires brief recovery.
Rest replenishes stamina only when the host confirms the real house interior
is mounted; no fake remote sleep or claims about a real residence.
Call `life.resetSession()` on ordinary Reset flight/Exit; it disables optional
wallet, clears feed and stamina, cancels a pending challenge ticket, retains
collected cards/receipts. Explicit confirmed full progress reset clears the
extension automatically by its default; keep existing foundation serial
preservation. Do not treat ordinary Reset flight as destructive.

## Token receipts and challenge proofs
Foundation awards only proven original ring race/delivery/poster/career/
case review while explicitly enabled. No previous achievements converted.
The new Phase 4 challenges have separate bounded persistent receipt IDs:
12 tokens per actual street-race finish, 10 once per completed wildlife
journal, 5 per completed fictional arcade timer. The wallet balance is verified
foundation earnings + new receipts - source finish card collection costs.
No pruning of spent/receipt history: caps prevent unbounded growth. A cap may
stop awarding future tokens; ordinary challenges remain available.

Start each eligible new challenge only after controller really starts:
```js
const started=life.beginChallenge('street-race',()=>raceController.snapshot());
// or 'fictional-arcade', ()=>arcadeController.snapshot()
ticket=started.ok?started.ticket:null;
```
An active session-only identity ticket binds the starting controller snapshot
and checks race countdown/laps or arcade active level/timer. Finish only after
actual controller returns the terminal snapshot:
```js
const result=life.completeChallenge(ticket);
if(result.ok) { persist(); /* actual local game reward notice */ }
```
The bound reader must return official live state (not a constructed success
record). For race, finish requires positive player finish time, required laps,
finish-order identity and null failure. Arcade requires official escape,
completed phase and zero level/timer. A timeout, tag, cancel, reset, stale or
forged identity cannot award. Call `life.cancelChallenge(ticket)` on all
cancellation/failure paths and switching away before the required completion.
If optional wallet was disabled at start no ticket issues; no retroactive
reward or catch-up.

Wildlife: begin an eligible bound receipt while actual journal is active and
incomplete, including a resumed partially completed journal:
```js
const started=life.beginChallenge('wildlife-photo',()=>wildlifeJournal(progress));
ticket=started.ok?started.ticket:null;
// After actual third, successful, distinct recordSighting:
const result=life.completeChallenge(ticket,{result:actualSightingResult});
if(result.ok)persist();
```
Requires actual successful final action, three unique deer IDs, complete active
journal, initial IDs preserved; one reward only across reloads. Do not create
an artificial result. Keep journal and token receipt in the same persist.

For session-only feed use
`life.recordEvent('mission-start'|'mission-complete'|'mission-failed',{id:kind,runId:verifiedRunId})`
after the actual mission state changes. Allowed IDs: race, delivery, poster,
career, case-review, street-race, wildlife-photo, fictional-arcade. For new
challenges, use host's true monotonic session attempt number or the receipt
ticket's ID when available. Other fixed labels: photo, arcade-tag, arcade-finish.
No arbitrary text or fabricated claims. Feed is bounded to 12 and not saved.
Game-life toggles and stamina/rest remain session-only. Collection ownership
and receipts remain device-local; no real account, real cash or external data.

## Tests
`node --test tests/local-life-economy.test.mjs tests/phone-ui.test.mjs tests/mission-foundation.test.mjs tests/save-manager.test.mjs`
31 tests pass (new module/DOM, original mission foundation/save/phone). Verified
actual original delivery/ring reward through their production functions; checked
new receipt proof contract using controller-snapshot fixtures. Full new challenge
controller + world UI lifecycle is the integration owner's responsibility.
No actual browser GPU/FPS claim; no production deployment or normal site edits.
