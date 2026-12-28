# AIR V4 rendering direction and budgets

This is an original portfolio world, not a literal recreation of Gurugram. Visual target: clear light-grey carriageways beneath modern concrete elevated rail, warm pavement pools, blue-grey office glass at dusk, readable night street silhouettes, neutral station concrete and limited screen clutter. The three owner-provided nighttime Gurugram photographs were used only as visual references, not as textures or copied signs. Official references: [DLF Cyber City infrastructure and architecture](https://www.dlf.in/offices/gurugram/dlfcybercity), [Oracles public realm and skywalks](https://www.oracleslandscape.in/portfolio/dlf-cybercity/). Technical references: [Three.js renderer](https://threejs.org/docs/pages/WebGLRenderer), [shadow cost and fake contact shadows](https://threejs.org/manual/pages/shadows.html), [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) and [PMREM](https://threejs.org/docs/pages/PMREMGenerator.html). No outside image, song, model or texture added.

| Budget | Low | Medium | High |
| --- | --- | --- | --- |
| Per-light real sun shadow | off | 1024 @ 8Hz max | 2048 @ 15Hz max |
| Reflection | no render targets; readable fallback | small analytic environment once per preset (128px) | 256px analytic + existing licensed HDR photo if supported |
| Nearest non-shadow lamp pool | 2 | 3 | 5 |
| Active rain vertices | 480 | 840 | 1700 |
| Visual selection cadence | 8Hz | 12Hz | 20Hz |
| Soft same-grade vehicle heads | 6 | 9 | 12 |
| Same-grade contact shadows | 16 | 18 | 20 |

All tiers use one camera and existing PBR maps; no per-frame reflection camera and no point-light shadow maps. Weather/day/night use a coherent sky, fog, water and direct-light palette. Steel/glass without reflection targets retain readable diffuse lighting (only reversible high-metalness cap; original albedo maps/artwork untouched). Night/rain ambient has a minimum of .83. Near glass reflections on High are environment-based, not screen-space mirrors. Shadow and weather detail refresh is bounded, sky/water use reduced math on Low, and passing into a new cell or sharply turning forces immediate visual LOD refresh. GPU failures during optional PMREM acquire/decode retain analytic scene and fallback. When leaving high quality, cached HDR/PMREM targets are released. Headlight pools are original procedural soft-additive texture, a single bounded instance draw, rejected when samples do not find the same physical road grade. No unbudgeted headlight spot lights. Streetlight positions are supplied by the geometry/clearance system.

## Validation

- `node --test tests/drone-visual-v4.test.js tests/drone-city-lighting.test.js tests/drone-road-materials.test.js`: 11 passing.
- `node tests/drone-visual-v4-integrated.mjs`: actual assembled Three CPU scene, original GLB assets, all 12 tested combinations of quality/day/night/weather, contact meshes, near-light budget, fallback and dispose passed. CPU assembly 6.794s in this environment. Settled sample mean update 0.52–2.13ms (first real region stream sample 22.4ms); not GPU frame time or mobile/iPhone FPS.
- `node tests/drone-runtime-smoke.mjs`: actual lifecycle/game/career/panel methods with CPU renderer double, expected simulated renderer/start error recovery passed.
- `npm run build`: final build passed in 4.90s (existing large-chunk warning). No build or website deployment generated changes committed.
- Attempted actual headless Chromium entrypoint, but host's Chromium launcher points to missing binary (/usr/lib/chromium/chromium). Browser screenshot and physical iPhone GPU/FPS validation remain unverified. Camera occlusion escaping near-body geometry is separate from lighting, handled in viewport/camera work.
