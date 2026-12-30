# DRONE WORLD — cinematic reference benchmark

User-supplied set, 30 December 2026: 39 numbered PNG references. These are concept and quality targets, not screenshots of implemented game features. Preserve the existing single continuous world, real portfolio media, avatar, playable controls and normal website. Use original or verified licensed 3D meshes and PBR materials. No copied game assets, interface or branding.

## Visual target and production priority

| Ref | Location / system | Craft and acceptance target | Review work |
| --- | --- | --- | --- |
| 01 | City | Dense foreground buildings, detailed glass/stone facade rhythm, trees, active storefronts, readable real campaign displays, grounded traffic and people, golden side-light | First downtown pass |
| 02 | Village | Human-scale individual cottages, timber/stone, fields, fences, meandering gravel paths, occupied village, breathing space | First Harvest Village lane |
| 03 | Forest | Layered canopy, trunks, realistic undergrowth, mist, winding trails, animal life | Existing forest refinement later |
| 04 | Desert | Warm striated sandstone, dusty trails, varied relief, drought-adapted vegetation, believable dwellings | First Sandstone Hamlet pass |
| 05 | Beach | Sand, planted promenade, working water edge, natural shoreline, people/boats | First Coral Haven coast pass |
| 06 | Port | Weathered industrial buildings, cranes, cargo, trucks, lit docks, wet ground | Later connected port |
| 07 | Airport | Believable terminal, runway, taxiways, service access, passenger arrival | Later airport redesign |
| 08 | Highway | Actual connected multi-lane road, barriers, signs, surface details, landscape depth | First Apex corridor pass |
| 09 | Mountains | Rugged off-road routes, ridges, forest valley, vista and snow | Later mountain trail polish |
| 10 | Swamp | Dense wetland, roots, still water, wildlife, reachable elevated cabin | Later biome tile |
| 11 | Island | Steep rocks, coastal cave, planted cliffs, visible surf, fictional discovery site | Coast pass toward natural cove; island separate future scope |
| 12 | Underground | Curved concrete, cables and lamps, damp surfaces, safe player circulation | First existing elevated station interior visual pass; below-grade railway pending |
| 13 | Safehouse | Furnished home, save and wardrobe interactions | Later estate interior refinement |
| 14 | Garage | Repair/customization bay, vehicle access, working props | Later garage polish |
| 15 | Shop | Real entrance, stocked shelves and readable signs | Later selected shop interior |
| 16 | Hospital | Entrance, reception, fictional recovery and respawn | Later hospital |
| 17 | Police station | Building, reception, fictional game patrol integration | Later station |
| 18 | Gang hideout | Original fictional scenario and place-based art | Later optional game challenge |
| 19 | Race track | Proper race circuit with barriers, safe spawn and visible checkpoints | Existing race systems; separate track later |
| 20 | Arena | Original competition space and challenge prompts | Later arena |
| 21 | Museum | Ornate stone atrium, columns, skylight, display cases, clearly fictional game obstacle challenge | Later gallery/museum |
| 22 | Bank | Original cinematic metallic vault set, abstract game-only mission | Later fictional location |
| 23 | Casino | Fictional mini-games using nonredeemable game tokens only; no real gambling | Later optional location |
| 24 | Radio tower | Landmark lattice tower on rocky overlook, unobstructed valley panorama | Later traversal/discovery landmark |
| 25 | Weather | Clear, rainy, and foggy contrast; coherent sky, cloud cover, wet surfaces, appropriate light | Existing weather; detail later |
| 26 | Day/night cycle | Same street transforms over time, warm in daylight and realistic night lights, NPC routines | Existing cycle; schedules later |
| 27 | Wanted system | Optional game-only fictional pursuit response | Existing patrol; later polish |
| 28 | Economy | Fictional game credits, earn/spend and meaningful rewards | Existing local economy; later tuning |
| 29 | Skill tree | Original graphic hierarchy with distinct branches and clearly locked/earned upgrades | Later progression UI |
| 30 | Crafting | Detailed workbench and real decorative props; abstract fictional items and utility upgrades | Later workshop |
| 31 | Fast travel | Terrain-aware map with linked locations, optional travel, not replacing continuous movement | Existing map/travel; visual redesign later |
| 32 | Collectibles | Environmental discovery and non-destructive item scan, visual feedback | Later expanded poster/scan system |
| 33 | Dynamic events | World activity triggered intentionally with persistent state | Later events |
| 34 | NPC schedules | Residents with locations, routes and time-aware routines | Existing resident activity; expanded schedules later |
| 35 | Faction reputation | Fictional game-only relationships and progress | Later optional system |
| 36 | Vehicle variety | Actual varied Indian-inspired and fictional vehicles with consistent scale, ride controls | Existing vehicles; model polish ongoing |
| 37 | Customization | Accurate personal likeness/outfits, vehicle color options | Existing wardrobe; later upgrade |
| 38 | Photo mode | Actual game camera, high-quality image export and controls | Existing photo mode; later polish |
| 39 | Save system | Device-local persistent progress, clear resume/reset and migration tests | Existing persistence; later polish |

## Detail rules
- Ground the objects and roads against actual terrain. Survey collider boundaries, stairs, walk lanes, rail envelopes and water depth. Do not place geometry across road lanes, sidewalks, access doors or portfolio artwork.
- Every hero lane/biome needs a distinct material palette, foreground/midground/background composition, true proportions and recognizable landmarks. No plain beige boxes, fake screenshots, or repeated identical buildings.
- PBR materials: base colour, normal, roughness and AO where appropriate. Real geometric silhouettes nearby, cheaper material detail farther away. Use authentic texture scale and sRGB for color data; keep non-color texture maps linear.
- Existing lighting system remains the shared source of time, weather, shadows and sky. Subtle particle details should be local, depth-tested and pooled; Low off, Medium bounded, High richer. Avoid unstable bloom and flashing. Never claim ray-marched volumetrics from approximate effects.
- Keep the existing game state, controls, missions, vehicles, landing panels, media and save format compatible. No new 3D/audio loads before entering Fly Mode.
- QA each playable area using actual entry, native screenshots where available, collision/walking/vehicle routes, mobile controls, Reset / Exit / re-entry. Compare before and after using same viewpoint and settings. Run the existing test suite/build. Device FPS remains unverified until measured on hardware; target 60 laptop/30 phone.
- Final preview only after review and tests. Production stays unchanged until explicit approval.

## Current implementation status
Six bounded environment passes integrated on one review branch; baseline mobility review passed 458 automated checks. New references are not proof that new features already exist. Regional gameplay, richer interiors and full country-wide connections must be delivered in later measured slices, not described as finished.

- Downtown: original PBR retail/office frontages on eight verified existing towers, 324 bays, eight store signs/door surrounds and foliage; +2 draws / 5,340 triangles in the native model comparison. Original media clearance: 22,743 rays pass. Actual CPU game entry, landing, walk, Reset, Exit pass.
- Harvest Village: 3 original cottages, 2 fenced crop fields, 6 paths, 11 trees, 399 vegetation clumps, bounded chimney smoke. 2,782 terrain probes pass; actual W walking 14.7m; native regional model views pass. Creek/bridge and full interiors not implemented.
- Sandstone Hamlet: six physical eroded mesas, four differentiated sandstone dwellings with trim, doors, shutters, awnings, scrub and feathered tread wear. 756 terrain raycasts match rendered floor; 2,044 footprint, 136 corridor, 300 NPC feet checks pass. Native local model views pass.
- Coral Haven: physical cove, 58m ridges, offshore island with clear verified landing, shallow-water color/foam, High/Medium shoreline spray, 1,246 deterministic tree candidates, original hotel and swim crossings preserved. The terrain LOD skirt-normal seam bug is fixed: physical surfaces and water geometry byte-identical, 788 shared rim pairs have identical normals. Actual swim/hotel UI entry/exit pass; native regional model views pass.
- Apex: 2.2km total bilateral galvanised-style guardrails along first 1.1km, 442 grounded posts, 90 reflectors, weathered riprap, 7 instanced draws and physical barrier collision. Existing 522km/h opt-in speed run remains tested.
- Lakefront: existing elevated station's covered concrete gallery, lamps/cables, damp platform finishes; 448 timetable cases pass, real arrival/exit pass. Not a true underground rail line.
- Shared particles: loose-ground footsteps and High-only sand breeze using bounded existing 40-particle pool and same single draw; 3 dedicated regressions pass. Fixed a real Water exploration menu scope regression exposed by coast testing.

Native screenshots are isolated real model/terrain renders, not full gameplay screenshots; software-rendered tests do not measure device FPS. All six passes remain visibly below the supplied photorealistic concept references. The next stage needs richer licensed/artist-built geometry, denser actual scenery, and coherent scene composition, not simply additional low-poly objects. Do not publish to production without explicit user approval.
