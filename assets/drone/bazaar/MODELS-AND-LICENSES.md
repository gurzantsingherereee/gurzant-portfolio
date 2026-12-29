# Old Bazaar — model and material provenance

All three buildings and thirteen street-prop modules in this asset kit are **original procedural geometry authored for Gurzant Singh's portfolio**. No externally sourced 3D model, GTA content, game asset, proprietary music, or downloaded texture is included. No third-party licence obligation applies to the authored geometry.

| File | Model names | Provenance / rights |
|---|---|---|
| architecture.glb | House_2, House_3, House_4 | Original parametric architecture. 2-, 3-, 4-storey north Indian lane-inspired buildings (not copies of real identified buildings), relieved masonry, wooden shutters, awning stripes, arches, jharokhas, balcony ironwork, windows, drain pipes, AC units, parapets and rooftop tanks. Use and modification authorised for this portfolio. |
| street-props.glb | MarketStall, TeaCart, Crates, Sacks, ScooterBlue, ScooterRed, Rickshaw, StreetLamp, Tree, WalkerTorso, WalkerTorsoTurban, WalkerLeg, WalkerArm | Original generic, unbranded props, vehicle silhouettes, foliage and modular pedestrian components. These are not exact manufacturer models or likenesses. Use and modification authorised for this portfolio. |
| GLB embedded texture maps | Neutral plaster & timber sets: colour, normal, metallic/roughness and ambient occlusion (AO) | Original procedural material textures, authored by build-kit.py, tiled on generated UVs. No copied image. All PBR material factors and mesh geometry are included in the GLBs. |
| old-bazaar.js | Road colour/normal/roughness/AO, stone curb and pavement texture, rain-sheen puddles, generic merchant signs and cabling | Original deterministic procedural browser assets; text consists of generic market words in Hindi/Punjabi and Roman transliteration, no third-party merchant/client claims. Canvas text uses browser-installed Noto/Nirmala UI/sans-serif; no font files redistributed. |
| Portfolio hoardings | Haldiram's, ACT II, Zydus/Complan case-study imagery | Existing Gurzant-owned/authorised portfolio artwork already used on the website, loaded via existing projects.js (not copied from external sites). Art is proportionally fitted to the framed billboard. No new client/brand claim is added. |
| Blender renders (offline QA) | Actual imported GLB placement preview | Original authored geometry, matching local layout, generic text and existing case-study artwork. Renders are offline Blender previews, not browser/GPU/production screenshots. |

## Reproducibility

Run `python assets/drone/bazaar/build-kit.py` (Python 3 + Pillow) to regenerate the GLB kit, including original maps. Layout and colliders are in `layout.js`. The runtime's reusable `createBazaarFrontage(parent, placements, lite)` function places instanced copies of the documented modules in another district (without changing zones or project semantics).

Runtime `createOldBazaar(scene, textures, lite, district)` returns `{root,ready,colliders,update,dispose}`. Placement is district-local and the root applies district.x/z exactly once. `update(state,t,weather,time)` animates pedestrian limbs and weather/day-night materials. The central 12.4 m road is unobstructed by building colliders below the gateway. All collision AABBs are in local metres; caller should add district x/z. The arch overhead and supports have additional conservative AABBs. GLB failure is non-blocking and returns null from `ready`; the street surface and real artwork remain available.

## Distinct named venue exteriors
Five additional original designs, sharing the existing 9.09×7.86×8.556m conservative House_2 envelope, original door threshold and sign mount: House_Studio (wide industrial glazing and asymmetric sawtooth roof), House_Disco (metal fins and inset entry), House_Cafe (wood shutters and rooftop pergola), House_Dhaba (sandstone arch relief and awnings), House_Rooftop (glazed balcony and planted terrace). Their authored geometry is lower triangle count than House_2. Original procedural kit, no third-party rights required. Architecture GLB 1,902,568 bytes; street-props GLB byte-identical. Six real venue door/room approach tests pass.
