# AIR country map framing: review only

The previously approved southeast coastline is unchanged. Capital is the original physical city at world (0,0), 824.5016098 m from the actual ocean shore. Its position within the canonical country envelope is 80.88% east and 80% south. The full square viewport has equal x/z scale and visible ocean margin; the actual Capital marker projects to (151,151) on the 200×200 SVG. No city, island, road, railway, airport, portfolio content, terrain, or hosted atlas data is relocated.

The closed circular map is explicitly Nearby navigation, follows the player with its original 440 m span, and does not pretend to be a national view. Each new menu session fits the full country. Manual pan/zoom persists while open; Country resets full fit and You nearby locates the currently active player at the original 1300 m detail span. Both controls share one SVG and world-metre projection. Context headings and aria labels identify the current view; zoom and location controls get a dedicated two-column second row on desktop/mobile. The ordinary portfolio and hosted /atlas/ remain unchanged.

## Verification

Exact source-equivalent prior mobile fixes: 768e8f164c70ce33bf0413db9d45b0b13ad60eb4 (tested tree de9a1708ffab4f8cdf18cf17d890c3588bebbe69). Latest docs-only production parent 7e36da542ae6750a8f94399ef626a1b9863dcff2 (tree 8eb31bdcbe377bba33a0d7081247b1fff8d616a1); isolated local equivalent 300df8a02aa191c4a7d3b21c21c9f2bbb0207a96. Final scoped source tree 37d3656222727e85f09fe0ff3c4a7e26d3daeb9b, local commit a0b13bca4eb3d7dce63bb4e57d088d1191311508.

Both actual full-world public map controller proofs pass: desktop cadence and 390×844 portrait mobile emulation. Actual physical road runs 196, highway runs 22, rail/metro runs 8, stations 29, runways 3, airports 3, actual Capital shoreline 5,233 samples, Coral coast physical marker and five pedestrian paths preserved. Reopen map after nearby view and manual zoom restores identical geographic fit and exact Capital marker (151,151). Same SVG node persisted; actual built paths and locations unchanged. Country zoom, nearby, keyboard pan, range slider, plan toggle, fit and Exit passed. Focused map/HUD/minimap suite 18/18, including remote Coral local-follow to full-country regression and zero redundant SVG attributes for unchanged state. Actual public tests use CPU scene/renderer instrument and authentic game control code: not native WebGL/FPS or physical iPhone testing.

Actual SVG exports from the portrait public fixture were rasterized without modifying map geometry; the two Library evidence images are the full-country reopened map (libfile_81f529c18858819192982e212ad34dd4) and nearby detail (libfile_71318f6fd5d081918f2ebbc6613ae565). These are genuine map image exports, not rendered gameplay screenshots. Native browser CSS layout test unavailable: restored Chromium wrapper has no executable at its target; official Playwright browser fetch returned 403. No claim of native device layout verification. The equal-width controls are an isolated CSS adjustment tested via actual public DOM controls. Hosted atlas data files unchanged.

Full exact suite **612/612 passed**, zero failure/cancel/skip, 139661.177601 ms. Production Vite build passes in 18.84 s (existing large-chunk warning). 17 production hash fingerprints below. All nine hosted atlas artifact bytes match their unchanged public originals.

No production deployment by isolated reviewer.

## Production artifact manifest (SHA256)

```
2fdc607a1a67556d37383deeaa46d696c79330648b2ffbc9390db6fca8432cfe  dist/index.html
2e2f118d770bcfad41c714edc55a344499aa2df56457e55637390c070846294b  dist/work/index.html
e96ee772a2644f9619da8044f6c5e975e67f5a17a485ce083e5dafb08ca6694a  dist/assets/home-DsPmI9V7.js
95aeefcc3cf89554382094b0e45653a58e60277db2a0be3f39abf1b3a22bd941  dist/assets/site-E8qC3wMo.js
27291122cd80c55b70f1144c8de72a24571967909eed38ce20b3d7339c5b88d7  dist/assets/world-CCPyOrmk.js
235d6cca9c1963f896ae6e69328f57ad8bb9671a9f06c64515a8889b883ab744  dist/atlas/atlas-body-efe864f0bc01-00.bin
d1b9be69bb6e218614c53cd4f55f62a3c93b7307478dfa78678ec1a9d1f9f453  dist/atlas/atlas-body-efe864f0bc01-01.bin
8b1e7111c89a87476f12467c9609427e0484a8851a7998a0cb73e97a4b831345  dist/atlas/atlas-body-efe864f0bc01-02.bin
25a5a8c35648ee650b91ef6b19b2bad7a3f266889d67c9aff55fa83fa6dda023  dist/atlas/atlas-body-efe864f0bc01-03.bin
8d0bfb6a98b99e495068a884e6bed58c23e83e8c60e14935db58ac7f998cb6b2  dist/atlas/atlas-body-efe864f0bc01-04.bin
c7a8217f8f2b4080e31c5cb28ea383209204ac15ff8807fb19840752c537cf30  dist/atlas/boot-c7a8217f8f2b.js
21e0880ab754647571e6fbacb10477ff62ca09d341dcc83f075a327de1ee3c77  dist/atlas/index.html
5251d6462a4ff193974dff7bb8a012188a55e763bc5a8cf8d1ce6cd439eed53d  dist/atlas/manifest.json
8d72a95ac9e0749bc4ddcabd29e1f9ddf9c3750cdc5aa80c1822e54a63bd3403  dist/atlas/viewer-8d72a95ac9e0.js
68132c7f0fddb0eb218ba379610105c0c8c48572c19982bc4f43434d0de6e329  dist/assets/world-DHQO2D-F.css
94dcd98d8c4f26a1de70b316203a0268f7d910675270676ce63c71a366de22b6  dist/assets/atlas-capital-region-kstlgPjT.webp
b6231970f046c5ede3f3a4c07e52b5bfc0ee94038801399af837e861b4d5df4f  dist/assets/atlas-relief-0geZ1azh.webp
```
