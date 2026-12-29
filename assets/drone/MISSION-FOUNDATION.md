# AIR Phase 2 mission/economy/wanted foundations

Pure local state, no application wiring, new gameplay, new police or race behavior, external transactions or published change. Existing games.js, gameScore(), project links, portfolio artwork and legacy records remain unchanged. This module provides a contract for the current Phase-2 world adapter and separately prepared versioned-save module.

## Save extension

The nested JSON field is **foundation**, version 1. Exported
defaultMissionFoundation() returns the absent-field default. The exported
validateMissionFoundation(value, {projectIds, posterIds}) returns a detached,
strictly validated JSON snapshot or null. Do not overwrite malformed/future
save data with defaults. When the outer versioned save handles an absent field,
initialize it via defaultMissionFoundation(); for present fields use the
validator, passing the actual project IDs and real makePosters catalog.

The snapshot contains active attempt, last result, a recent completion window
of 40, monotonic nextRun, at most 128 reward ledger records, wallet/wanted modes.
Validation bounds identifiers and fields, rejects inconsistent reward records
and versions, and caps normalized serialized state at 60,000 characters.
No storage access occurs in this module. No authentication or server security
is claimed for editable device-local saves.

Construction validates state, converts an unfinished persisted attempt to
failed/interrupted, and always disables future optional wallet and wanted
modes. The host should then save the normalized snapshot if its outer save
authority permits. Existing achievements, all legacy scores and valid
foundation ledger/history remain intact. A storage failure must be shown
as session-only by the host. Never silently discard a damaged primary save.

## Lifecycle (existing game adapter only)

Instantiate after the real catalogs are available:

    const manager = createMissionFoundation({
      state: loadedFoundation,
      projectIds: projects.map(p => p.id),
      posterIds: makePosters(districtProjects).map(p => p.id),
      // Later fictional modes remain inert until their phase approval:
      allowWallet: false,
      allowWanted: false
    });

Start the existing game first and bind its actual runtime object:

    const race = startRace(performance.now());
    const started = manager.start('race', {race, progress});
    // Keep started.runId, store manager.snapshot() via host save.

After the existing raceStep has completed the exact object and legacy best
time was recorded, call manager.complete(runId, {race, progress}).
For delivery use manager.start('delivery', {delivery, progress}) with the
existing delivery object containing the real item/district, followed by
manager.complete(runId, {delivery, progress}) after existing deliveryStep
has advanced the legacy delivery count exactly once. For poster hunt use
manager.start('poster', {progress}) on explicit Start exploring; completion
requires every actual poster ID in progress.posters. Already collected or
photographed artworks are not rewarded twice. No helper synthesizes a
successful race, delivery, poster photo, or other game result.

Legacy career story can optionally call manager.start('career',{progress})
after beginCareer() and manager.complete(runId,{progress}) only when
the full ordered five chapter completion is verified. Actual portfolio
case reviews can optionally call manager.start('case-review',{target:
actualProjectId,progress}) before reviewMission marks that work; unknown
or already reviewed cases reject. Reviewing normal portfolio content
directly must remain unrestricted and must not require a mission.

Only one active attempt at a time. A new challenge first cancels the
old manager attempt with fail(runId,'cancelled'), then creates the new
actual game state and starts it. Keep the runId with the runtime attempt;
stale IDs cannot award anything. For a valid repeatable restart call
restart(runId,{fresh actual game object,progress}); do not pass the
completed or same prior race/delivery object. Pause/resume retain the same
attempt; completion while paused is blocked. Legacy activities otherwise
have no newly invented fail conditions. On existing cancel/Exit/ordinary
flight Reset call fail or resetSession('exit'/'reset') as appropriate,
leaving real prior accomplishments and foundation ledger/history untouched.

Double completion of a retained completed run returns duplicate:true and
walletAward:0. Old pruned IDs are stale and cannot earn again. A confirmed
full AIR progress Reset calls resetProgress(FOUNDATION_RESET_PHRASE);
the host owns confirmation and other save/reset behavior. The manager
retains the increasing run serial through reset so stale callbacks cannot
match a future attempt. No ordinary in-game reset calls full reset.

## Economy and optional wanted state

economy(progress) reports legacyAIRPoints and legacyBreakdown directly from
the existing gameScore, separate from fictionalWallet (unit: play tokens;
realMoney:false). The separate wallet starts at zero, OFF. No old AIR points,
legacy missions, real money or portfolio metrics are imported into it. No
purchase, spend, vehicle ownership or online service API exists in Phase 2.

For future separately approved fictional gameplay only, an authorized host
may construct with allowWallet:true and call enableWallet(true,
{fictionalConsent:true}) after deliberate player opt-in. Each actual proven
fresh completion receives the fixed fictional mission reward once. At the
128-record cap, missions still complete but report walletStatus:ledger-full
and no further reward; no old balance is erased. The historical ledger
remains readable when mode is OFF. Future expanded economy must migrate
this schema if it needs larger archival carry-forward/spending.

Wanted is zero/OFF by default and ordinary exploration cannot alter it.
Only an authorized future host (allowWanted:true) plus explicit player
fictionalConsent:true can enable it. setWantedLevel(0–3,
{source:'fictional-arcade'}) is an abstract state change, not a police/crime
simulation. Phase 2 must keep both constructor permissions false. On
Exit/reset/reload, wanted and wallet opt-ins are cleared. No normal
portfolio work, case study or access is conditioned on these modes.

## Evidence

- 17/17 targeted mission, existing game objective, and career-story tests
  passed. Real helpers used for eight-ring race, delivery, unique posters,
  five ordered career chapters; synthetic invalid/stale proof rejection,
  pause/restart/fail, safe reset/reload, strict malformed/future validation,
  150 real delivery increments, 40-entry rolling completion/128-entry
  ledger cap and no legacy AIR point duplication.
- Vite actual catalog proof: 16 public projects, 10 actual poster targets,
  five existing delivery districts, 16 actual case reviews, 23 completed
  attempts, legacy 600 AIR points, disabled fictional wallet zero.
- Existing game source unchanged. Full integrated browser/device, HUD and
  versioned save wiring await parent integration and testing.
