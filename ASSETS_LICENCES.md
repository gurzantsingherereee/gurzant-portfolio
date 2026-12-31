# AIR asset provenance register — Phase 5 baseline

Inventory from the exact checked-in Phase 4 review `ced6c94` and the lossless
transport change. Existing source permission notes and published licence
notices retained. This register is **not** a blanket new redistribution
permission for Gurzant Singh's portfolio or client campaigns. Existing public
portfolio images used as-is remain controlled by their source projects and
prior approval. No office-drive files, private user photos, outside
recordings or game assets were fetched. Source files below are paths relative
to `assets/drone/`. Sizes are actual bytes of this baseline, not speculative
work-in-progress source variants. For embedded images the named GLB owns the
image payloads, not separately downloaded textures.

## External models and maps, including source-adapted items

| Checked-in file (bytes) | Author/source and licence | Existing adaptation/usage status |
|---|---|---|
| `character-assets/golden-retriever-grab3d-web.glb` (4,637,432) | [Grab3D Golden Retriever](https://grab3d.com/models/animals/golden-retriever/), [provider licence](https://grab3d.com/dl/golden-retriever/LICENSE.txt), CC0; provider discloses AI-assisted base | Weld and decimation preserving 46 joints, animation; 1024px JPEG. Original animal model, not Goldie's photo/scan. Detailed local LICENSE retained. |
| `vehicles/mclaren.glb` (2,859,904) | LC Design ⓥⓘⓟ, [McLaren P1 GTR 2015](https://sketchfab.com/3d-models/mclaren-p1-gtr-2015-187bdc110d16417e8a02e71af4ebd8d8), CC BY 4.0 attribution inherited from user-provided USDZ metadata | UV/pivot/scale/texture adaptation, simplification, cockpit; optional credited game-only vehicle, separately controlled trademark rights, no endorsement. Public attribution and MCLAREN-ATTRIBUTION.md retained. |
| `avenue/road-barrier.glb` (625,888) | Amal Kumar, [Poly Haven Concrete Road Barrier](https://polyhaven.com/a/concrete_road_barrier), CC0 | Geometry simplified, 512px PBR JPEG maps. |
| `avenue/street-lamp.glb` (393,336), `avenue/street-lamp-lod.glb` (42,672) | Josh Dean, [Poly Haven Street Lamp 01](https://polyhaven.com/a/street_lamp_01), CC0 | Near simplified original and 11%/1092-tri distance geometry, original shared maps/UV and measured placement. |
| `avenue/asphalt_diff_512.webp` (36,606), `avenue/asphalt_normal_512.webp` (524,800), `avenue/asphalt_arm_512.webp` (284,336) | Charlotte Baglioni (photography), Dario Barresi (processing), [Poly Haven Asphalt 01](https://polyhaven.com/a/asphalt_01), CC0 | Existing tiled 512px WebP albedo (sRGB), GL normal and AO/rough/metal packed linear maps. |
| `avenue/sunset_512.hdr` (403,932) | Sergej Majboroda, [Poly Haven Sunset in the Chalk Quarry](https://polyhaven.com/a/sunset_in_the_chalk_quarry), CC0 | Owner-provided official source, resized 512×256 RGBE lighting/reflection environment. |
| `avenue/moonlight_512.hdr` (426,539) | Greg Zaal, [Poly Haven Moonlit Golf](https://polyhaven.com/a/moonlit_golf), CC0 | Owner-provided official source, resized 512×256 RGBE lighting/reflection environment. |
| `downtown/sunset.hdr` (294,572), `downtown/sky-clear-1k.hdr` (1,061,624) | Greg Zaal and Jarod Guest, [Poly Haven Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky), CC0 | 512×256 derivative and unmodified 1024×512 source; exact 1K MD5 in Downtown licence file. |
| `greenery/tropical-greenery.glb` (1,815,216) | Original tree geometry/leaf texture art and [Poly Haven Palm Tree Bark](https://polyhaven.com/a/palm_tree_bark), Dimitrios Savva/Rico Cilliers, CC0 | Meshopt geometry compressed; original masked alpha trees and 512px bark PBR derivatives, preserve alpha/normal and color. |
| `street-infrastructure/urban-infrastructure-lite.glb` (1,321,268) | See detailed embedded components below; Poly Haven CC0 and original authored components | Existing exact 13-root Lite GLB, 512/256px maps, simplified geometry/orientation; checksum and source details in local MODELS-AND-LICENSES.md. |
| `humans/Business_Female_01.glb` (307,820), `humans/Delivery_Male_01.glb` (262,624), `humans/Female_Adult_05.glb` (317,868), `humans/Female_Adult_08.glb` (339,072), `humans/Female_Adult_14.glb` (386,644) | Copyright © 2020 Microsoft, [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT; [ch-bas low-poly conversion](https://github.com/ch-bas/rocketbox-threejs/releases/tag/v0.3.0) | Rig/skin preserved, Meshopt and WebP optimized, source checksums in local manifest.json; no real person's exact likeness claim. |
| `humans/Male_Adult_02.glb` (299,508), `humans/Male_Adult_08.glb` (326,748), `humans/Male_Adult_15.glb` (205,860), `humans/rocketbox-anims-female.glb` (453,796), `humans/rocketbox-anims-male.glb` (474,440) | Same Microsoft Rocketbox MIT source/checked-in converter provenance | Male/female original shared animated rigs and optimized model maps; public full MIT text retained. Animation-only GLBs have no images. |
| `humans/Medical_Female_02.glb` (506,848), `humans/Medical_Male_03.glb` (420,368), `humans/Wood_Male_01.glb` (430,432) | Same Microsoft Rocketbox MIT, [official source](https://github.com/microsoft/Microsoft-Rocketbox) / [ch-bas v0.3.0 low release](https://github.com/ch-bas/rocketbox-threejs/releases/tag/v0.3.0) | Untouched licensed low GLBs; verified archive and per-model SHA256 in manifest and NPC QA. Original fictional woodland duty vest, shield, field radio and local finite gait calibration added separately. Wood is an authored forestry worker, not an official ranger uniform. |
| `player-wardrobe/black-jacket.webp` (33,926), `red-jacket.webp` (30,482), `olive-knit.webp` (16,108), `jacket-normal.webp` (34,508), `explorer-leather.webp` (51,410), `explorer-normal.webp` (9,990), `explorer-roughness.webp` (3,684), `explorer-face.webp` (58,542), `explorer-face-normal.webp` (51,410) | Existing original artwork adapted on Microsoft Rocketbox MIT source UV/atlas ([project provenance](https://github.com/microsoft/Microsoft-Rocketbox)); source licence remains applicable | Original wardrobe procedural recolour, albedo/normal/roughness, no reference photos stored or redistributed, no exact likeness claim. |

[Poly Haven CC0 terms](https://polyhaven.com/en/license) apply only to their
listed models/HDRIs/maps. Their source metadata is retained. For the actual
combined street-infrastructure file, its documented components are: Raunox
[Water Manhole Cover](https://polyhaven.com/a/water_manhole_cover), James Ray
Cock [Utility Box 01](https://polyhaven.com/a/utility_box_01), GurJas Studios
[Metal Trash Can](https://polyhaven.com/a/metal_trash_can), Stuart Attenborrow
[Modular Street Seating](https://polyhaven.com/a/modular_street_seating),
Fabi_G [Plastic Crate 02](https://polyhaven.com/a/plastic_crate_02); Dimitrios
Savva [Metal Grate Rusty](https://polyhaven.com/a/metal_grate_rusty) texture on
original drain; Charlotte Baglioni [Concrete Pavement](https://polyhaven.com/a/concrete_pavement)
documented associated source, standalone files not bundled. Original traffic
signals, wayfinding poles, bollards, guardrails, drain, bus shelters, signs
share the same kit; no separate external sign assets. Additional documented
CC0 test vegetation (grass_bermuda_01, periwinkle_plant, pachira_aquatica_01)
are **not bundled**; do not list them as new game assets.

## Original authored models and procedural maps

| Checked-in model or image | Bytes | Origin and modification |
|---|---:|---|
| `avenue/avenue.glb` | 1,111,744 | Original portfolio villas/park/geometry and material maps, original PBR kit. |
| `bazaar/architecture.glb` | 1,902,568 | Original authored architecture and maps, distinct fictional venue modules. |
| `bazaar/street-props.glb` | 810,732 | Original props, procedural PBR maps. |
| `boats/motor-launch-near.glb` | 535,624 | Original unbranded motor-launch model, detailed 11,127 triangles, original PBR colours and geometry. |
| `boats/motor-launch-far.glb` | 62,196 | Original 1,158-tri LOD; no third-party boat assets/model copies. |
| `downtown/downtown.glb.bin` | 1,668,335 | Original authored city buildings; gzip container of 12,142,144 byte GLB, no external geometry/images. |
| `infill/infill.glb` | 3,436,312 | Original 10 named architecture models; standard mesh quantization, original maps; new build-only optional gzip losslessly restores same bytes. |
| `infill/east-bank-towers.glb.bin` | 323,740 | Four original skyline models from original Downtown generator, gzip container of 2,456,148 byte GLB; no outside asset. |
| `infill/proxy-atlas.webp` | 83,384 | 800×560 original facade/roof atlas from these same original models, no additional licence. |
| `vehicles/generic-fleet.glb` | 680,336 | Original authored fictional fleet; all models unbranded, standard quantization. No user-supplied or external geometry/photography. |
| `vehicles/generic-fleet.glb.gz` | 213,661 | Byte-exact gzip fallback pair (same original model). |
| `environment/cumulus.webp` | 48,208 | Original procedural 1024×512 cloud alpha artwork generated by bake-cumulus.py. |

No invented author/public redistribution terms are assigned to original
portfolio assets. Runtime geometry for parks, forest, water, original boat
wake, city mission objects, street props, interiors, original unbranded
roadster, characters/accessories, procedural material stages and sign text
is authored in the repo. Scripts and local per-asset documents remain the
source of exact asset provenance. Fonts used for bitmap signs are local
browser/system fonts; binary fonts are not newly embedded into GLBs.

## Software

Three 0.180.0, its bundled Meshoptimizer 0.22 (Arseny Kapoulkine) and fflate
0.8.2 (Arjun Barrett) are MIT; full corresponding license notices copied
into the existing public licence page. Rapier 0.19.3 retains its published
Apache-2.0 text. Existing Microsoft Rocketbox MIT and McLaren CC BY notices
remain. This change uses only the bundled decoder, no new external runtime
service or decoder CDN.

- [Three source](https://github.com/mrdoob/three.js)
- [meshoptimizer 0.22 licence](https://github.com/zeux/meshoptimizer/blob/v0.22/LICENSE.md)
- [fflate 0.8.2 licence](https://github.com/101arrowz/fflate/blob/v0.8.2/LICENSE)

## Portfolio and audio

Existing project assets and logo loaded from projects.js and the established
portfolio image library are unchanged and remain the previously approved
owner's works under the applicable client/owner rights; no new license is
granted here, and there is no re-attribution to new fictional clients.
Existing AIR radio and SFX are original synthesized/procedural audio from
audio.js; no external downloaded recording or protected music additions
in this phase. Entry still image provenance and encoder gaps are described
in MISSING_ASSETS.md.

## Revised Phase 5 mansion-first additions
- `coastal-villa-finish.js`: original deterministic procedural stone, oak/wood, paver and mosaic color/normal/roughness maps, and authored facade/landscape details; no external source or licence dependency. 12 shared RGBA8 textures, 1,966,080 raw bytes. Original yacht and fleet assets retain their existing licences.
- `coastal-villa-interior.js`: original marble, oak, linen, rug, detailed furniture and decorative geometry, 4 128² original textures (262,144 raw bytes). Seven mounts reference existing exact portfolio campaign image IDs via the original artwork stream, preserving source aspect and color; no new campaign or owner likeness generated.
- `ground-materials.js`, modified road/facade/water material shaders: original procedural terrain color/normal/packed roughness-AO and code; no newly downloaded recording, asset or texture. Existing documented CC0 HDRIs and models remain unchanged. Low releases optional terrain/paver texture handles; High restores them without changing original source bytes.

## Phase 5B surface and architecture polish
- Infill proxy atlas re-baked from the existing original GLBs and their authored base-colour images/UVs. No outside assets or new claims. 1200×840 WebP 134,902 bytes; original embedded fallback remains 200×140. See updated `assets/drone/infill/PROXY-ATLAS.md`.
- Mansion exterior/planting, furnishings, hospitality and workspace finish modules: original procedural geometry/maps and architectural design; existing original user's artwork and existing legal notice assets unchanged. No new imported model/recording. Existing public CC0/MIT/CC BY notices preserved.

## North Quarter capital expansion
- Reuses nine original project GLB building types from the existing AIR infill and East Bank kits. Existing projected facade atlas, model-specific proxy meshes and original embedded PBR artwork remain unchanged; see assets/drone/infill/MODELS-AND-LICENSES.md and assets/drone/infill/EAST-BANK-TOWERS-LICENSE.md.
- Street geometry, curb fascias, drainage bands, foundations and the 22 broadleaf/36 shrub park use the original project road material and procedural botanical geometry. No outside download or new licensing dependency. Existing user artwork is unchanged.

## Faster rides and winter terrain
- Two new original civilian vehicles, original expedition-style 4×4 and lightweight trail motorcycle, authored as measured procedural meshes. Exact source provenance and budgets are in assets/drone/vehicles/OFFROAD-ORIGIN.md; no third-party Jeep, motorcycle CAD, brand logo, scans, or external images. Existing TVS-inspired roadster and McLaren retained.
- Licensed McLaren opaque batching uses unmodified source mesh positions/indices/normals and exact linear source colors/PBR values per rigid body or wheel pivot. No copied or external texture; the small internal lookup preserves original material values. Original CC BY 4.0 attribution remains per vehicles/MCLAREN-ATTRIBUTION.md.
- North Quarter ramps, original street lamps, crossings, grass clumps and winter snow material/particles are authored original geometry/shader/texture data. No new downloaded assets, songs or recordings. Existing portfolio and original user materials untouched.

## Cinematic reference review (30 December 2026)
The 39 user-provided concept images are art-direction references only; they are not embedded or presented as gameplay photographs. New code-generated façade/retail relief and PBR atlases, sandstone maps/house trim/scrub, Harvest cottage geometry/paths/vegetation/smoke, sculpted coastal terrain/shore spray, highway safety furniture and Lakefront gallery roof/fixtures are original procedural assets. Existing licensed HDRIs, character rigs, models, road textures, and previously approved campaign media retain their existing documentation. No new downloaded proprietary game assets or music. The procedural assets remain stylized and are not claims of photoreal reconstruction.

### Northern Connector woodland detail
- `assets/drone/mountain-forest/polyhaven-fern02-near.glb`: Rico Cilliers (modeling) and Rob Tuytel (scanning), [Poly Haven Fern 02](https://polyhaven.com/a/fern_02), [CC0](https://polyhaven.com/license). Official 1K glTF and source maps verified against provider manifest MD5; original two fern variations retained (784 and 1,144 triangles), one reduced via Blender Decimate, 512px texture derivative with official alpha composited. Instanced at near distances only.
- `assets/drone/mountain-forest/forest-floor-*.webp`: Rob Tuytel, [Poly Haven Forest Ground 01](https://polyhaven.com/a/forrest_ground_01), CC0. Official 1K base color, GL normal and packed AO/roughness/metal textures verified against provider MD5, resized and compressed to 512px WebP. Ground-following local mesh; no collision change. New canopy cards and placement algorithm are original, reusing the project's own leaf atlas.

### High-fidelity corridor materials and city furniture
Ground photo atlases: official Poly Haven CC0 Grass Path 3, Rocks Ground 02, Gravel Ground 01 maps; nine original 1K file checksums verified, packed derivatives total 1,250,456 B. See `assets/drone/ground-photo/CREDITS.md` and `source-checksums.json` for exact sources. Downtown outdoor café set and modular street seating original Poly Haven CC0 models by James Ray Cock and Stuart Attenborrow; official source MD5 verified, single optimized 950,008 B GLB with original geometry/UV and 512 maps. See `assets/drone/downtown/street-furniture/SOURCES.md` and `source-lock.json`. Reservoir, roadway, mountain relief geometry and placements are original. Existing licences retained. The pine photo texture experiment was rejected by visual QA and its derivatives are not included.

- `assets/drone/cedar-civic.js`: original fictional Cedar Junction clinic, public park, market stalls and bus shelter; newly authored architectural/civic geometry and canvas signage, existing original villa PBR surface texture generator and forest botanical prototypes. No new third-party models or recordings, no real clinic affiliation. Public lobby and surveyed pedestrian paths are physically accessible; upper roof/exterior is not a clinical facility.

- `assets/drone/harvest-village-detail.js` dense Harvest village pass: original terracotta gable/hip roof cottages, cream/ochre plaster, verandas and planted yard details; existing original botanical canopy and palm prototypes, generated PBR maps and terrain-conforming landscape. Fourteen surveyed exterior homes, no copied architecture or claim of enterable private interiors; existing physical crop/market roads unchanged.
- Reference regions: original crop stalk/awn/row canopy textures and meshes; original rounded passenger train and stone support geometry, original gravel material, existing terrain. Compact cumulus mobile panorama is a derivative of the existing original offline cloud art. Downtown photo facade derivatives use verified official CC0 Poly Haven Concrete Wall 008 and Brick Wall 001 maps; detailed source authors/checksums at assets/drone/downtown/photo-facade/PROVENANCE.md. Existing original Neem GLB reused; no new models or music fetched.

- `assets/drone/harvest-basin.js`: original surveyed crop row/soil textures, original four-wheel utility tractor (generic original mesh, no manufacturer affiliation), physically grounded paths and access. Existing original crop stalk artwork reused; nearby field worker uses already-licensed Rocketbox avatar and animation assets (see human asset provenance above). No new third-party assets or copied architecture; no claim that parked tractor is a driveable vehicle.

- Regional woodland: Poly Haven Pine Bark (CC0), verified original maps and derived 512px WebP maps listed in `assets/drone/woodland/ASSETS.md`; existing licensed Fern 02 and Forest Ground 01 retained. Downtown eye-level displays use existing owner-supplied portfolio imagery. No new third-party image claims or model affiliation.
- `assets/drone/sandstone-street.js`: original fictional Sandstone craft market, stone courtyard domes, terraces, canopy, jharokha-like carved stone lattice, original timber/stone props and locally authored signage. Existing original sandstone PBR material generator and existing licensed Rocketbox residents/animations retained. No new third-party assets, brands, architectural replicas or music. Closed craft frontage interiors are not claimed accessible. The physical road-to-market apron is surveyed against the original road endpoint and ground sampler.

- `assets/drone/sandstone-districts.js`: original surveyed branching paved roads, sidewalk geometry, three fictional connected neighborhood blocks (Artisan Lanes, Sunset Homes, South Market), roof-aware proxy geometry and new placement. Forty detailed original frontages reuse the existing own sandstone architecture and material maps, regional licensed Rocketbox resident rigs/animations and existing original date-palm botanical kit. Closed residential/workshop interiors are not represented as enterable; no new external branded imagery, copied game assets or music.

### Night District step session
- Original deterministic left/right step challenge, original authored skeletal joint choreography and filtered-noise metronome cue. No new music, recordings, or external choreography. The round temporarily pauses existing game audio and restores its selected station afterward.
- Existing Microsoft Rocketbox MIT avatar models and idle poses are reused for the DJ and two dancers; see the existing `assets/drone/humans/` source credits and MIT license. No new downloaded human assets.

### Cedar Courtyard Steps
- Original courtyard paving, inlaid dance markings, timber arch, signs and bunting, generated with existing civic surface geometry and materials. Original paired step pattern; no representation of a traditional dance form or copied choreography.
- Reuses the already credited MIT Microsoft Rocketbox dancer rigs and original timing cue from Night Session. No new music, recording or other third-party assets.

### Harvest Lantern Circle
- Original circular tile pattern, local entry path, timber lantern arch, pennants and sign. Original paired left/right step challenge, not a named traditional dance or copied choreography.
- Reuses already credited Microsoft Rocketbox MIT avatars and the existing original non-musical timing cue. No music downloads or new third-party assets.

### Sylvan bilingual storefront signs
- Twelve original fictional storefront labels/graphic marks (English and Punjabi) on existing measured façade-mounted planes. No client or real shop attribution claimed. Existing mesh dimensions retained; one shared texture and one draw.
- Noto Sans Gurmukhi variable font from Google Fonts official repository, pinned source commit `8b0a1d0f5983c89bc2b93f1b5fb55f9e252744b5`, path `ofl/notosansgurmukhi/NotoSansGurmukhi[wdth,wght].ttf`, SHA256 `1e6f728fa620e566f842d81e220265813faa12771214765d289c98e035adc5f2`. Copyright 2022 The Noto Project Authors, SIL OFL 1.1. Static weight 600 width 100, Gurmukhi-script and shaping-table subset, renamed AIR Gurmukhi Signage. Distributed 25KB local TTF; full licence at `public/licenses/noto-gurmukhi-ofl.txt`. Loaded lazily only for the streamed Sylvan village; English fallback if load fails.
