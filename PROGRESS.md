# AIR — Five-phase original portfolio city (review branch)
Production baseline: a756c007. No normal-site changes. All city assets load after the existing Fly Mode entry. No production publish without Gurzant's explicit final approval.

## Asset provenance / existing project data
Read the existing 16-case catalog in assets/drone/projects.js and linked portfolio routes. Preserve names, artwork, links and roles. City architecture and vehicles are fictional original scenery, not client claims. Any missing personal content or unapproved focal-point answers must be labelled placeholders. Existing imagery only; no fetched music or copied game assets.

## Phase 1 — Launch and flight
- Done: existing 3D drone (detailed original mesh, four rotors, LEDs, shadow), real texture progress, skippable takeoff and five-second cinematic sweep, follow/close/first-person view, mouse/keyboard/touch, shift boost, soft boundary rebound, landing, map toggle, proximity zone name, HUD stamp count, basic photo export, volume/mute/reset/exit, Low/High render quality.
- Test: deterministic flight unit tests; Vite production build. Physical GPU/browser tests pending (cloud browser lacks WebGL2).
- Bugs / constraints: WebGL2 and reduced-motion fallback; photo panel and persisted filters expanded in phase 5.

## Phases 2–5
Pending, built in order; no invented case studies or metrics.

## Phase 2 — Original expanded city
- Done: six named districts plus Hill Viewpoint, separate departure pad, large map (manual diagonal crossing estimated ~2.9 minutes at 14 units/s, not measured on hardware), roads and bridges, original market shops, jharokha-inspired windows, string lights and painted signs, district landmarks, tractor/charpoys/dhaba/tubewell/mustard-field village, stadium/funfair/airport scenic builds. Real project art is shown on boards; Village and Hill are scenic rather than invented clients. Existing landing cards preserved. Nearby detail chunks are created on approach and hidden when distant.
- Test: flight bounds/reachability for enlarged city; build. Rendered visual QA pending supported GPU. Scenic miniature landmark geometry may need aesthetic polish.

## Phase 3 — Life & interiors
- Done: nearby procedural pedestrians, five named fictional NPC roles with guide dialogue (not attributed quotes), vehicles and signals, chasing/scurrying dog meshes and birds, dismissible guide, openable house/studio/gallery/music-shop interior scenes with dedicated camera, real portrait/artwork in house/studio, Metro stations and moving elevated trains, shortened ride window with skip/fast travel.
- Placeholders: street photography originals absent, explicitly labelled frames; house design is illustrative, not a claim about the actual home. No unlicensed album art or songs. Metro tunnels are a stylized window/fade, not explorable underground geometry; doors not individually animated yet. Packaging/process board abstract props; rooftop is labelled scenic room treatment.
- Test: build and unit flight/ride helpers. GPU visuals and handset interactions not yet tested.

## Phase 4 — Nightlife, weather, spatial sound
- Done: golden hour/day/night, rain and lower road roughness for wet highlights, winter fog, slow lanterns/fireworks on scenic night decks, open-air stage, disco interior with floor colour breathing, mirror ball, DJ, dancers and existing muted motion videos, café interior and journal menu link. Original generated motor / filtered water / traffic / train / bark sound and a locally synthesized original club beat with distance-based volume; mute/volume and visibility pause apply. No third-party recordings fetched.
- Placeholders: stage performers/props stylized; fog/rain reflections require actual GPU visual QA; event fireworks are slow stylized geometry, not claims about real events. Sound model is distance-weighted not spatial binaural.
- Test: syntax, existing flight/metro tests and build; physical sound/GPU listening still unverified.

## Phase 5 — Games, rewards, photo lab
- Done: eight visible sequential race rings, timed best persisted; carry real case artwork to its matching district; photo-hunt of ten actual case boards; 15-second beat-tap game with best score; focal-point observation tool with no guessed correct answer; local storage stamps, delivery/race/photo/dance progress, unlocked orange/mint/black drone colours, light trail and hill fireworks route, three scenic secrets; filtered photo preview and PNG download. Mustard repeated geometry instanced, nearby scenery chunks created on approach, distant visibility disabled. Graphics toggle adjusts resolution and shadows; Low auto-selected on phones.
- Placeholders: Gurzant's focal-point answer key pending (observations saved, no correctness score). No invented portfolio statistics. Claw machine is scenery, not a playable claw game; studio folding wall and train doors still simplified. Original gallery photos pending.
- Test: deterministic flight, routes, metro interpolation, games/rewards persistence; build. Browser/device rendering, interaction through every path, 60fps/30fps, audio/listening and photo export on actual GPU remain unverified. No publish to production.
