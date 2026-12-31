# AIR Sunset Cargo Harbour · Phase A verified local district

## Scope, geography and limits

The new cargo harbour is a bounded original civil port increment near the requested northeast/east shoreline mark. Surveyed shore origin (24584.572824,-1494882.201209) metres, approximately 13.46 km from the user's marked small dot at continental scale. The original physical Capital remains (0,0), at the southeast coastal edge of the one canonical country. No landmass relocation, old district/road/rail modifications, or new national transit link. The nearest existing physical road was approximately 1,119.8 km away, railway 1,485.6 km away; local build does not imply a connected national logistics network. A full logistics city, residential/civic expansion, through rail/highway and active cargo gameplay remain later increments.

Actual surveyed local geometry: 900×202 m supported quay, two 184×18 m supported mooring fingers with 10 m wide physical walk connectors, 12 m deep channel, original 136 m and 156 m civil freighters of 24 m beam and 6.5 m draft, four cargo gantries and four warehouses, stacked containers and 2,730 m connected local service roads. Three reused moving meshes implement one 32-second visible ship-to-fenced-quay-to-ship cargo hoist loop only when the district is loaded and the player is nearby. This is a visual cycle, not an interactive cargo economy. Full country map distinguishes a major existing local harbour from planned Sunset Surf; five actual local-road paths, two walked gangway paths and five supported deck polygons are visible on the same persistent map at appropriate scale. No new port Places teleport.

## Physical proofs

On the original perf parent 6efacb8e5406ebf9abf940a55da699a0c82dea32 (tree 7cb254425aa155acd363711d70b2e2807a05834d), original source review e9ce414b41a5f18fdf3fde33fac02ded39bd9ff0 (tree 430b6741f0d35c4a49ae9f261b41e71afe2dff41) passed 25/25 focused port/map/HUD/water clipping tests. One thousand exact outside-terrain/water baseline probes remained identical. Native actual Three terrain/water/quay rays: 694 probes, 236 dry and 458 wet; 554 local graded/dredged samples; every original wet/dry kind retained. Max physical-terrain ray error 0.0000008415 m; water ray bias 0.004000014 m (existing renderer bias); minimum sampled channel depth 12 m. Port plan 6,850 road samples, max grade 3.7%, minimum road-triangle centroid clearance 0.06948 m; actual road mesh rays match controller sample. Both berth paths physically supported. Native Low mounted district 19 draws and 38,940 triangles; distant unload and hoist freeze verified, no native hardware FPS claim.

## Actual public full-world controller

Actual public desktop game scenario (CPU instrumented renderer, authentic game controls, no state/position injection): existing optional Sunset Surf terrain-survey stop (19762.5,127.4,-1504204.4) reached using existing Places/Skip. Climbed to 1478.1 m and manually flew 10,209.31 m in actual game to within 27.32 m of the local road approach. The existing global descent limitation persisted in the bounded Q attempt; at overhead (24318.2,1376.7,-1495067.9) ordinary public F switched directly to walk at identical x/z, foot height 3.5 m, actual visible mesh ray 3.5 m. This is a legitimate mode switch, explicitly NOT a smooth drone descent or landing. Independent descent correction remains a separate pending task.

Actual port loaded, both cargo hulls visible in scene registry and moving hoist pose changed; walked to service road, drove from (24332,3.7,-1495044.8) to (24348.4,3.7,-1495000.4), approximately 47.3 m, then switched back to pedestrian mode. Walked from dry road to actual quay at (24379.4,3.6,-1495030.1), traversed approximately 238 m to supported Berth A at (24603.1,3.6,-1495113), rendered deck ray 3.55999994 m, displayed foot height consistent with rounding/offset. Actual public map full-country, nearby, reopen and Exit passed. No new port teleport or national route. First longer Q descent attempt remained y969.8; documented rather than concealed. Source changes for the public retry were test-only; genuine F control and physical grounding were already present in the game.

Actual public desktop and 390×844 portrait mobile-emulated map controller proofs pass: 201 physical roads (196 retained plus five surveyed local), 22 unchanged highways, eight rail/metro runs, 29 stations, three runways, 5,233 retained Capital shoreline samples and exact previous Coral pedestrian paths. One persistent SVG, Capital marker (151,151), port major marker (152.48239,60.24310) in country view; public cursor-anchored wheel and drag zoom to 7,241.97 m keeps port visible, actual deck layer active, Capital naturally outside the crop. Both tests passed reopen/fit/Exit with genuine world scene and CPU renderer instrument. HappyDOM WheelEvent omitted cursor coordinates, fixed only test emulation to supply genuine browser-equivalent coordinates. No native physical-device CSS or GPU FPS claim.

Actual national map image Library libfile_90d8d3d9b8cc8191b79f03421d03a5e6. Local 7.24 km same-map image libfile_6e4a1ac950908191975bc1413e8e8403. Actual player at Berth A, 1.3 km nearby map image libfile_5eb5caedd33c81918ce0ed1b77710b23. These are rasterized actual runtime SVGs, not native 3D screenshots. Orange dashed guide is active navigation toward existing survey stop, not a built highway or rail.

## Accepted interactive atlas

Hosted/offline body generated from actual accepted runtime SVG and registry only; exact 116 searchable locations, 201 roads, all 196 previous roads unchanged byte-for-byte in SVG path order, unchanged 22 highways, seven regional rail runs plus one metro, 29 stations, three actual runways. Five actual supported deck polygons and two local gangway walk paths. New built port marker national-visible and searchable; separate Sunset Surf remains planned. Port detail explicitly says national connections not built. Search, select, zoom, fit, and local deck visibility passed actual viewer DOM tests. Five deterministic gzip chunks ≤320,000 bytes; body SHA256 b6d4aa33506c3b34185db534f80441f309de9ff602fdc5ce764073b334aeb8b0; offline HTML SHA256 2937a05d2c29fbc45fe6ddf312bb3c92486296de61109f2444d9a20ff85a13c7. Offline interactive atlas Library libfile_66575d80a4048191827ac638f11feed7. Existing ordinary portfolio source unchanged.

## Exact release candidate

Source tree a5ae30da38433ec0578fc26273709f41388de0c1, local b8168a21322fd38386ca2f362ecf488b9efc73ed, includes verified physical port, corrected public proof fixtures and accepted hosted atlas. Full-suite and build fingerprint results pending below. Neither master nor production changed by the isolated reviewer.

Full exact suite **620/620 passed**, zero failure/cancel/skip in 113270.239562 ms. Vite production build passes in 15.74 s (existing large chunk warning). All nine generated hosted atlas assets are byte-identical between source public/atlas and dist/atlas.

## Production artifact hash manifest (SHA256)

```
eb10f0d85717bef953bb5af3bfe717a94027b3b6df50b2456a9ee3b320ba7275  dist/index.html
2e2f118d770bcfad41c714edc55a344499aa2df56457e55637390c070846294b  dist/work/index.html
b79025ac256a8c90a445f8eb37ded328d7156543b7829b1cdc8ad1b20be77a03  dist/assets/home-MLeUqra5.js
95aeefcc3cf89554382094b0e45653a58e60277db2a0be3f39abf1b3a22bd941  dist/assets/site-E8qC3wMo.js
0b77a2c908198012f8ac8c1c619ed835f1d3ddcd96108fc5f3bbb2008117acde  dist/assets/world-BP3qnLia.js
26c3a9916f76424c7c782f1c08e2103b659d25864ed26039e591a70352241fa9  dist/atlas/atlas-body-b6d4aa33506c-00.bin
0b66f2c655d51671b4483caeae785a85740d6ae986c1343de9659cf02a18edb9  dist/atlas/atlas-body-b6d4aa33506c-01.bin
0008ff59be6f35c7367441d9c307307a20c66626e49d7e7ef554a330a7d99b9c  dist/atlas/atlas-body-b6d4aa33506c-02.bin
325eb5081c067d40b1bd318c0cbe3a8c1764635b109be89a1df478f0d011c957  dist/atlas/atlas-body-b6d4aa33506c-03.bin
3b48ee518e144bae38382f38365ac12ad2f3cc80ca5a38589d4532104794f084  dist/atlas/atlas-body-b6d4aa33506c-04.bin
ac8f4d15880bdeccfab33acba2f5147b9e808bc2d7bfbe162fd0fe4b6b17a26e  dist/atlas/boot-ac8f4d15880b.js
8f63f877105871e861271425a8272e1b7abb4c6d4604b7491954ef9368bb5798  dist/atlas/index.html
93e95120a087d9265da9ee0d295333392d6825f7f7718d90b01b16dbc26c1163  dist/atlas/manifest.json
2ca1d8175ab0458e3c58a9ac8ae9c5244e4b1b03f4270e78740eec8ba9cc2436  dist/atlas/viewer-2ca1d8175ab0.js
68132c7f0fddb0eb218ba379610105c0c8c48572c19982bc4f43434d0de6e329  dist/assets/world-DHQO2D-F.css
94dcd98d8c4f26a1de70b316203a0268f7d910675270676ce63c71a366de22b6  dist/assets/atlas-capital-region-kstlgPjT.webp
b6231970f046c5ede3f3a4c07e52b5bfc0ee94038801399af837e861b4d5df4f  dist/assets/atlas-relief-0geZ1azh.webp
```
