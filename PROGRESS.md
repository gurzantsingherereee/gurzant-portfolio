# AIR — Five-phase original portfolio city (review branch)
Production baseline: a756c007. No normal-site changes. All city assets load after the existing Fly Mode entry. No production publish without Gurzant's explicit final approval.

## Asset provenance / existing project data
Read the existing 16-case catalog in assets/drone/projects.js and linked portfolio routes. Preserve names, artwork, links and roles. City architecture and vehicles are fictional original scenery, not client claims. Any missing personal content or unapproved focal-point answers must be labelled placeholders. Existing imagery only; no fetched music or copied game assets.

## Phase 1 — Launch and flight
- Done: existing 3D drone (detailed original mesh, four rotors, LEDs, shadow), real texture progress, skippable takeoff and five-second cinematic sweep, follow/close/first-person view, mouse/keyboard/touch, shift boost, soft boundary rebound, landing, map toggle, proximity zone name, HUD stamp count, basic photo export, volume/mute/reset/exit, Low/High render quality.
- Test: deterministic flight unit tests; Vite production build. Physical GPU/browser tests pending (cloud browser lacks WebGL2).
- Bugs / constraints: WebGL2 and reduced-motion fallback; photo panel and persisted filters expanded in phase 5.

## Build sequence
Phases 1–6 are committed separately. No invented case studies or metrics.

## Phase 2 — Original expanded city
- Done: six named districts plus Hill Viewpoint, separate departure pad, large map (manual diagonal crossing estimated ~2.9 minutes at 14 units/s, not measured on hardware), roads and bridges, original market shops, jharokha-inspired windows, string lights and painted signs, district landmarks, tractor/charpoys/dhaba/tubewell/mustard-field village, stadium/funfair/airport scenic builds. Real project art is shown on boards; Village and Hill are scenic rather than invented clients. Existing landing cards preserved. Nearby detail chunks are created on approach and hidden when distant.
- Test: flight bounds/reachability for enlarged city; build. Rendered visual QA pending supported GPU. Scenic miniature landmark geometry may need aesthetic polish.

## Phase 3 — Life & interiors
- Done: nearby procedural pedestrians, five named fictional NPC roles with guide dialogue (not attributed quotes), vehicles and signals, chasing/scurrying dog meshes and birds, dismissible guide, openable house/studio/gallery/music-shop interior scenes with dedicated camera, real portrait/artwork in house/studio, Metro stations and moving elevated trains, shortened ride window with skip/fast travel.
- Placeholders: street photography originals absent, explicitly labelled frames; house design is illustrative, not a claim about the actual home. No unlicensed album art or songs. Metro tunnels are a stylized window/fade, not explorable underground geometry; Phase 6 adds simplified station door slides. Packaging/process board abstract props; rooftop is labelled scenic room treatment.
- Test: build and unit flight/ride helpers. GPU visuals and handset interactions not yet tested.

## Phase 4 — Nightlife, weather, spatial sound
- Done: golden hour/day/night, rain and lower road roughness for wet highlights, winter fog, slow lanterns/fireworks on scenic night decks, open-air stage, disco interior with floor colour breathing, mirror ball, DJ, dancers and existing muted motion videos, café interior and journal menu link. Original generated motor / filtered water / traffic / train / bark sound and a locally synthesized original club beat with distance-based volume; mute/volume and visibility pause apply. No third-party recordings fetched.
- Placeholders: stage performers/props stylized; fog/rain reflections require actual GPU visual QA; event fireworks are slow stylized geometry, not claims about real events. Sound model is distance-weighted not spatial binaural.
- Test: syntax, existing flight/metro tests and build; physical sound/GPU listening still unverified.

## Phase 5 — Games, rewards, photo lab
- Done: eight visible sequential race rings, timed best persisted; carry real case artwork to its matching district; photo-hunt of ten actual case boards; 15-second beat-tap game with best score; focal-point observation tool with no guessed correct answer; local storage stamps, delivery/race/photo/dance progress, unlocked orange/mint/black drone colours, light trail and hill fireworks route, three scenic secrets; filtered photo preview and PNG download. Mustard repeated geometry instanced, nearby scenery chunks created on approach, distant visibility disabled. Graphics toggle adjusts resolution and shadows; Low auto-selected on phones.
- Placeholders: Gurzant's focal-point answer key pending (observations saved, no correctness score). No invented portfolio statistics. Claw machine is scenery, not a playable claw game; studio folding wall and train doors are simplified. Original gallery photos pending.
- Test: deterministic flight, routes, metro interpolation, games/rewards persistence; build. Browser/device rendering, interaction through every path, 60fps/30fps, audio/listening and photo export on actual GPU remain unverified. No publish to production.

## Phase 6 — Cinematic original open-world extension (requested after phase 5)
- Done: original in-game phone with maps, labelled fictional brief scenarios derived from real project roles, messages, mission route and real final artwork/case links; project-exploration stars (unique reviewed actual projects, five-star cap); photo gallery (last ten small thumbnails stored on device); switchable original procedural radio stations; skippable first approach zone title/camera sweep; car/cycle/walk mode restricted to district land/highways; original stylized baraat, village kite festival, concert and rooftop fireworks unlocked by creative stars; ticker using the real case catalog. High-quality subtle bloom, existing sky movement, fog and water; Low disables bloom and lowers resolution/shadows.
- Pending refinement: missions use generic explicitly fictional brief scenarios rather than actual client briefs (none supplied); car/cycle/walk is an original simplified simulation, not a full driving/character engine; train doors use basic station slides; claw machine remains scenic; no physics-engine obstacle collisions, wet roads use lower roughness and existing light sources rather than full screen-space reflections; no motion-blur pass (camera inertia and sweep are implemented). Gallery placeholders and focal-point answer keys still require owner originals/answers. No copied game IP or music.
- Test: original unit test suite and build; real hardware GPU/60fps laptop/30fps mobile targets not verified. Production remains unchanged; final review branch only.

## Final verification
- 12 deterministic Node tests passed: physics, all district routes, camera states, boost, metro, stamp persistence, race, delivery, photography bookkeeping, dance, missions/stars, ride terrain and cinematics.
- Three.js CPU geometry smoke test assembled all eight locations (seven districts plus launch), every six interior scene types, all weather mode state changes, game geometry and vehicle avatars without exceptions. This is not a rendered GPU test.
- Static nearby district meshes batched by material (moving objects and image surfaces retained); repeated crop rows use InstancedMesh. Real case artwork used in original billboard and bus panels.
- Normal site files remain unchanged from approved master. Branch-only source history and review deployment; no production ref change.

## Review fix — faster takeoff and consistent original drone
- User reported the initial real-artwork Promise.all was taking too long. Removed network artwork/brand-logo waits from initial launch; all portfolio image slots are created immediately with clearly labelled placeholders, original G logo is drawn from the approved exact vector paths, and nearby artwork starts in the background after takeoff with bounded concurrency and a 9-second failure timeout. Existing materials update in place without changing packaging.
- Departure pad alone is built initially; nearby base districts and scenic actors stream in on approach, one group at a time. Optional high HDR and bloom are deferred until after the sweep. Skip sweep is available during preparation.
- Removed redundant CSS propeller/LED overlays from the actual identical drone render; the real 3D model's own rotors spin during takeoff and flight. Homepage, portal and loader use the same original drone render/model.
- Test: all 12 flight/game/mission tests and CPU scene assembly pass. New simulated artwork stream verifies no pre-takeoff requests, bounded concurrency, successful/failed loads and texture identity. Browser fallback previously verified. Actual user's GPU/network loading time still needs a retry on the updated preview.

## Review fix 2 — root cause of stuck preparation
- User sent another screenshot stuck at the initial label (before any WebGL creation). Diagnosed an uninitialized game/mission progress state in the real launch function: missing declarations caused a ReferenceError before the renderer try/catch. Restored all required state and persistence, including race/delivery, game/ride scenes, graphics, mission and zone state.
- Wrapped early setup, renderer initialization and per-frame errors with cleanup/fail-safe. Return to portfolio restores prior focus/inert/overflow state. Skip sweep and loading watchdog retained. No indefinite overlay on asynchronous initialization failure.
- QA: no-undefined-variable lint across drone JS passed. Added `npm run test:drone` with deterministic logic tests, scene assembly, and actual DOM launch-flow integration test through the production startDrone() function with CPU Three scene + renderer double. All seven landing/metro/panel/takeoff flows, every available interior action, HUD, mute, camera, map, radio, phone, fictional messages, games menu, rewards, photo lab, ride selector, Exit, repeat entry and injected renderer/early setup failures exercised. Real WebGL/frame-rate still user-device pending. This is stronger than the previous CPU-only assembly test.

## Quality review step 1 — heading controls and camera
Heading-relative virtual flight with unbounded yaw, W/S forward/back, A/D rotation, no mouse steering requirement, right-side phone swipe yaw, left touch joystick movement, hold-drag free look with eased recenter and continuous edge-look, closer low follow camera, smaller original drone, conservative building/ground collision and camera segment clipping. Tests: full turns both directions, relative out-and-back, camera heading and obstacle constraint, prior integration tests. No new zones/features.

## Quality review step 2 — compact continuous city
Seven existing districts form a connected ring around the existing launch/central square, no additional zone. Adjacent district centers ~9.3 simulated seconds at normal speed, city bounds ~30 seconds across. Ground is continuous beneath streets, square blocks, connected junctions, sidewalk kerbs, instanced infill architecture, garden trees and stalls, perimeter skyline. Sea plane is hidden under land, local Lakefront water surface retained inside the city. Automatic district transit: 3.8 s, elevated safe path, skip. Layout/collision and runtime tests pass subject to visual/GPU QA.

## Quality review step 3 — original modular realistic street assets
Old Bazaar is rebuilt using the commissioned original detailed architecture and street-prop GLB kit, with 36 façade placements, 62 prop placements, painted Hindi/Punjabi signs, kerbs, textured asphalt/footpaths, PBR maps, wires, puddles and animated pedestrians. Exact real case artwork fits within mounted hoardings at native aspect. The same reusable instanced frontage kit is applied to existing district shops/infill; original branded landmarks and case panels remain. Distant block silhouettes are a low-detail fallback only. Local conservative building colliders are shared with the drone and follow camera. Asset provenance and generation: assets/drone/bazaar/MODELS-AND-LICENSES.md. CPU test parsed actual binary GLBs, textures and instancing; browser rendering remains hardware-dependent.

## Stage 1 coastal Downtown appearance review (latest brief; hold after this)
- In separate review branch; normal site and case panel content unchanged.
- Author original modular chamfered, stepped glass tower GLB with mullions, lit windows, rooftop gardens, signature light crown; add waterfront and curved raised highway, detailed static cars, pedestrians, boats, palms, lamps. Existing district routes/landing retained.
- Loading compressed model asynchronously; real CC0 HDRI environment, current analytic river shader, aspect-fit portfolio billboards. Minimal HUD, directional minimap, existing controls retained.
- CPU Blender renders are design views of authored geometry; context scenery used in offline renders. GPU/mobile frame rate not tested. True PBR texture maps, dynamic traffic, night/day rebuild, further districts and fully playable rooftop landings are pending approval. No production publish.
- Verification: 17 flight unit tests passed; Three CPU smoke decoded compressed Downtown model and validated meshes/colliders; DOM runtime double passed launch, flight, all seven landing panels, metro, reset/exit/re-entry, simulated initialization failure. Vite production build passed. Existing test-double GLTF signal warning from infill noted. Real GPU and hardware fps are unverified.

## Traffic + career story review
- Converted uploaded McLaren P1 GTR 2015 USDZ to optimized 2.86 MB GLB. Embedded source metadata identifies LC Design and CC BY 4.0; attribution, modification note, original source and no endorsement are visible in Menu → Credits and recorded in vehicles/MCLAREN-ATTRIBUTION.md.
- Added original lightweight unbranded compact/sedan/SUV/bus fleet, original motorcycle choice, wheel pivots, lazy vehicle loading, updated chase/orbit cameras and speed-related FOV.
- Shared actual road/flyover/track path coordinates; eliminated incorrectly offset moving cars and trains and baked road vehicles; train carriages use aligned elevated track, sleepers, pillars and platform geometry. Finite acceleration/braking and footprint reservation at crossings; player road placement and obstacle constraints. Kinematic simulation, not a full rigid body physics engine.
- Actual HDRI sky/environment on clear sunset (High/Medium), procedural sky fallback, physically based world-space asphalt, concrete and glass grain/roughness shader; wet asphalt in rain. Full ray tracing/reflections or AAA-quality visual fidelity not claimed.
- Added optional original career story: fictional home → Bestor India → SHFTX → Love In Store → creative studio. 3 original 3D office-room interpretations, 5 real timeline chapters, guided travel, inspect archive, save/replay. No real office floor plans or private home details.
- 23 tests passed including deterministic traffic footprints, lane/rail placement, story order and persistence, GLTF CPU parse, renderer-double entry/exit, all 5 career chapters, existing gameplay. Actual GPU/frame rate and phone visual QA are not yet verified.

## AIR – The City of Attention / Palm Avenue benchmark
- User approved new organic, original city art direction; concept images are aspirational, not runtime screenshots. First real playable road-level slice connects Downtown and Creative Quarter.
- Walking controls, 3 camera perspectives, safe dry ground spawn, road/sidewalk/flyover surfaces, collision bounds, traffic yielding; context prompts (E/tap) and true-position road/rail minimap.
- Actual 39 m Palm Avenue shared asphalt, eight original detailed houses in three styles, palms, hedge/fences, driveways, pocket park, bus shelter, parked vehicles, walkable grounds and contextual inspect points. Added direct Palm Avenue access through Menu. Rail shifted clear of lots; vehicles follow real lane geometry.
- User supplied two licensed CC0 Poly Haven HDRIs, optimized to 512px for sunset and night environment lighting. Verified CC0 asphalt diffuse, normal and ARM maps and optimized lamp/concrete barrier GLBs. Original source URLs and modifications recorded in credits. The supplied bus blend and map exports were not integrated: origin/rights unverified, missing textures; map had only road lines, not usable road surfaces. Existing licensed McLaren retained. CGTrader royalty-free raw models excluded from public repo; CC0 alternatives preferred.
- Actual offline asset render delivered; not a live browser screenshot. Other districts still use earlier assets; original city concept fidelity requires staged upgrades. No production deployment.
- Integrated verification: 30 automated unit tests passed, actual GLTF/PBR CPU decode, eight gate interaction points, direct Palm Avenue travel and walking flow, prior five story chapters, exit/re-entry and Vite build. GPU/FPS and physical device QA still pending.

## Atmosphere and adaptive graphics pass
- Approved Palm Avenue release deployed to production. Next original city-wide pass begins with higher-resolution pure-sky HDRI, directionally aligned sunlight, existing user-provided environment maps retained, shadow coverage adapting to altitude, and High-only optional ambient occlusion.
- Graphics Auto uses actual active frame timing to lower quality only after sustained poor frame rate; manual Low/Medium/High remains available. Measured FPS shows in menu and never reports speculative hardware performance. Optional effects fall back safely on unsupported devices.
- 32 unit tests, actual 1K RGBE sky decode and sun-direction check, original GLBs, map/walk, career story, renderer-double flow and Vite build pass. Real GPU rendering remains unverified on cloud hardware; High AO is optional and auto quality falls back in poor performance.

## Citywide architecture kit and infill
- Five original modular detailed GLB building styles: rounded Art Deco cafe, sandstone heritage/jharokha shop building, brick creative studio, stepped glass office and coastal balcony apartments. Real geometry, original layered PBR material maps and fictional signage; no third-party game content or client project claims.
- Mix styles by district and orient facades toward actual nearby roads; bounding box fit prevents overshooting lots. Detailed infill across walkable city bounds, irregular development parcels, shared instancing; distant generic silhouettes remain outside the play area as a performance LOD. Existing landmark interiors and Palm Avenue houses preserved.
- Actual offline model lineup delivered; city street render is an offline composition, not a live gameplay screenshot.

## Organic city network / integrated beta
- 12 of 14 original road links now gently curve (matched path surfaces, sidewalks, kerbs, crosswalks, street lights, traffic lanes, player road snapping, walkable surfaces and live minimap). Exact Palm Avenue and Food–Downtown connectors retained; lakefront follows actual lake clearance. Shared arc-length paths keep actual vehicle positions and dashed lines aligned.
- Explicit paved junction approaches and crosswalk clearance; autonomous traffic remains on reserved lanes. Rail remains on separate straight offset corridors with pillars kept outside roadway and sidewalk. Generic frontage placement avoids actual roads and rails. No new districts or project content changed.
- Existing authored Palm Avenue, Old Bazaar, career rooms, downtown landmarks and case studies preserved; five new original architectural facade models replace generic infill within the playable city boundary.
- Integrated 37 automated tests passed; CPU actual GLB, real road/rail geometry and map/interaction checks, renderer-double launch and all existing 7 district landing/metro/story/Palm Avenue paths, Vite build passed. Actual WebGL device visuals and FPS not verified.

## Connected city street network
- Corrected the two original Downtown approaches which terminated inside collision volumes. Added linked Bazaar perimeter streets, north/south cross streets, real bazaar main-street connections, Downtown west and north frontage, active boulevard junctions, exact Palm Avenue tie, a graded road bridge across the actual Downtown river, and two graded ramps joining both ends of the existing flyover. No new zones or changes to normal portfolio content.
- Every road, connector and authored highway centerline belongs to one connected geometric component; every endpoint joins another same-height street. Shared real paths drive the pavement, walking and map coordinates; level-aware road snapping includes the bridge and ramps. Original local building collision bounds and Palm Avenue lot positions are preserved.
- Local connector centerlines sampled against original Downtown/Bazaar building colliders and Palm villa footprints; no intersections found. Existing narrower authored streets retain their previously built facade clearances. Existing decorative skyline was set beyond the playable northern boundary, and the scenic boat moved clear of the new bridge. No added third-party assets.
- 40 automated units including real route graph and graded surfaces, CPU scene and renderer-double DOM flow passed. Physical device/GPU visuals and FPS remain unverified. Waterfront extension deferred in favour of the user's connectivity correction.

### Connected transport and city lighting
- Implemented continuous twin-track elevated metro, all eight district stations, actual curved rail geometry, station access stairs, train dwell and synchronized route/mapping. New street and river crossing network connects existing flyover ramps and all district entrances.
- Actual lights now illuminate nearby surfaces, windows change at night, and rain changes avenue road material.
- Automated route joins, train geometry, walking surfaces, controls and CPU scene/runtime verification complete. GPU rendering and physical mobile/laptop FPS remain untested.
- User-supplied Buick archive being audited separately; no raw marketplace model or unverified license has been added to the public site.
- Station stairs now face away from paved vehicle lanes. Each station has an actual pedestrian path from sidewalk to access, signed platforms, and infill reserves around those paths. CPU checks cover path/landmark collider avoidance and greater-than-3.1 m separation of the two track centrelines throughout the loop.
- Platform centers now sit on straight portions of the same closed loop; all three carriages fit within the platform length and do not swing into the platform edge. Existing zone content is untouched.
- Supplied Buick Riviera RAR (385,556,135 bytes) contains the .blend and backup; opened successfully, 160 scene objects and 40 packed textures. Likely source: ANKA3DCITY, https://www.cgtrader.com/free-3d-models/exterior/cityscape/car-buick-riviera-b74c709a-a877-4859-a04e-3e835936f1b3, royalty-free/no AI. Browser-served raw model remains excluded due to redistribution limits: https://help.cgtrader.com/hc/en-us/articles/360015124437-Royalty-Free-License.

## Downtown divided transport interchange
- Retired the old low (2.45m) decorative flyover in runtime and replaced it using shared centreline geometry: original 14.2m-wide divided carriageway, 4 × 3.15m travel lanes, raised median, shoulders, lane markings, guardrails and supports. Deck top 6.50m and underside 5.92m offer 5.86m clearance over the actual Palm Avenue roadway.
- Longer West/East approaches (72m/77m) connect actual ground roads, with grades below 11.6% and matching level-aware walking and driving surfaces. Both directions use left-hand traffic; the outside lane merges into the inside lane at the approach, and local buses follow the real through-lane paths. New elevated geometry clears actual Downtown tower envelopes, original Palm villa roofs and continuous metro centreline. Original river bridge, normal site, project content, landing paths and metro retained.
- No bus boarding or dedicated off-road stopping bays added; these remain pending. The new flyover is an original runtime geometric replacement, not a third-party model. Real GPU/phone performance and visual QA remain unverified.
- Merged transport/metro verification: 51/51 unit tests, actual CPU scene assembly, complete renderer-double browser workflow, and Vite production build passed. Exported the current actual runtime structure footprints and transport routes for the updated map. GPU device performance is not claimed.
