# 2027-01-01 — Coastal fog output-space parity (verified review)

## Scope
- Exact tested candidate `ad37daf199bbe59dd0e31debb805861337d1caec`, tree `760178a157385ab2b650934a9ff5715803b6300a`, based on latest verified Sunset Harbour Town `d97f3fa2dcf98f3221261e9a67a43f0a1c3cd28e`.
- Runtime changes are restricted to final haze blending in `assets/drone/water-surface.js` and the existing procedural horizon band in `assets/drone/scene.js`. Three standard fog applies in the current output space after tone mapping and color conversion. The custom terminal haze now follows that order; earlier direct-sRGB haze was tone-mapped again. Preserve water transition smoothstep 105 to 800 minus storm × 370 m and horizon smoothstep −0.025 to 0.075, floating origin, geometry, weather, sunlight, clouds, sky, reflections, waves, foam, material parameters and near-water behavior. Linear composer/reflection behavior is unchanged. No changes to website source, terrain, atlas, transport or vehicle controls.

## Native render and actual gameplay evidence
- Chromium WebGL2 / ANGLE SwiftShader software rendering at 393 × 722: all 16 actual far-water/horizon swatches match Three standard fog exactly (max code error 0). Existing direct-sRGB measured error up to 22 RGB codes; sunset example before [207,184,178] → verified target [198,163,156]. All 18 nearby-water/upper-sky patches byte-identical; all eight linear composer cases max code difference 0. This fixes the color mismatch, not horizon geometry ownership or every graphical artifact.
- Same-camera actual coastal terrain, 101 identical mesh records (203,679 scene triangles, 133,413 vertices and identical geometry ID sum 5,961), same direct 18 draws / 8,506 rendered triangles. Direct A/B changed 182,968 pixels, maximum 42 channel values and mean 18.7345 across RGB comparison. Actual composer A/B changed 0 pixels. Shader, GL and page errors 0. These are software raster measurements, not physical iPhone FPS.
- Existing planar reflection fixture PASS: actual local and remote 256 × 192, identical 1,864 reflected red pixels, excluded green 0, 23,143 changed water pixels and two passes, GL errors 0.
- Actual mobile-emulated controller boat PASS: walked existing marina, boarded, touch throttle across old boundary x=−367.656, return dock x=−254.032, reverse, wake, map, Reset, rejection of mid-sea disembarkation and valid-dock exit. Not physical-device FPS. Boat log SHA256 c7ae51391fb478d6475eb382fe0da5a05dc8c08eb14e1931eb7165dbabadfa65.
- Recovered prior exact candidate actual mobile-emulated swim controller log with exit0: physical marina entry; westward turn; crossed old bound x=−273.0918; dived to y=−3.72856, resurfaced to y=−0.22; Reset and valid marina pier exit to walking y=0.105. No injected state or FPS claim. Swim log SHA256 1ed0daf908c6fb3c0211b446d32a7cc75f42751c61b6cf97c2d669925da214d6.
- Evidence-only branch `air/coastal-fog-b1-final-evidence-20270101` head `4f4d29cfe2f0c13efe6bae2d1e8d67663b5f3fde`, tree `d3cab06e9f494c31f648a87bf5331fd85c71a566` preserves before/after PNGs, native JSON, raw controllers, all regression logs and build manifest. Evidence is deliberately not part of the release runtime tree.

## Full regression and exact build
- Every file under the exact 171-file tracked tests inventory matching `tests/*.test.js` and `tests/*.test.mjs`, sorted and split in 13 deterministic groups (12 × 14 plus 3), Node test concurrency 2. Inventory SHA256 `9ab2765acd707e37dbf6d8773d61235b20b6acbf2c265caae5b0ed07a79d87b6`. **654/654 pass**; no failures, skipped, cancelled or todo. Aggregate duration 326.036424362 s. Unit summary SHA256 `2067958a050bc4dd8ebddf89c2e4571eba4c71b9ba43ce07c1d2073a65d67add`.
- Exact Vite build exit0, 20.51 s. Existing large-bundle warning only. Build log SHA256 `5993ac627248d0a7938f289b213c5219e12e00d895612b85cc43daa483b0cd2f`. `world-hGcs_pzg.js` 3,852,678 B and `boat-runtime-ZMPjEJha.js` 17,116 B. `public/atlas` and `dist/atlas` byte-identical; unchanged Work HTML/assets. Source tree preserved; generated local dist/index.html difference is not included in the review. Reviewer did not deploy.

### Expected served build SHA256
```text
f44d4264049672a20f2f9fd75bdb193c176ee88e91bcfff9552e8f4c1226a46c  /index.html
2e2f118d770bcfad41c714edc55a344499aa2df56457e55637390c070846294b  /work/index.html
a1ea72517798cddd231d1f4b8d188f55ede47d6487e66af7cb3c0177908a764f  /assets/home-ge63p9sj.js
95aeefcc3cf89554382094b0e45653a58e60277db2a0be3f39abf1b3a22bd941  /assets/site-E8qC3wMo.js
42886368b041f3e4b75dff4689373fb4c30fb7641a2caca6f1ae86aacbb7fb4e  /assets/world-hGcs_pzg.js
652413ca06dd8b036d9e5cb4fb805f2095b435126d0b22ac602f943ee0595cc2  /assets/boat-runtime-ZMPjEJha.js
3faf610b1cf474a663b28b0d60d33a48b7a6ae8ac0edb19d197f386e27e00633  /atlas/atlas-body-d37ddd63fb4d-00.bin
2056433d3b61bc582e5e07b8276f9a6850ebc175d9220b9af7c9aa7a96cf8290  /atlas/atlas-body-d37ddd63fb4d-01.bin
22566eb6d5a8689e553fa6ab0b348f5f48312dbb4c3658fd5b178d3dee644e9a  /atlas/atlas-body-d37ddd63fb4d-02.bin
71a991ad76eff4bf482e08004e04f421ef0ea15f4c6bec2045c14354b8befe6e  /atlas/atlas-body-d37ddd63fb4d-03.bin
b5a11ef02bcd9bfaec6841cbeef9b56511f1c20b6f5a32c371300df4d3c423b2  /atlas/atlas-body-d37ddd63fb4d-04.bin
3eefcec8f6fe9c0ad81cfc87d46a4178e031296b308c0b43d98e28588595ae40  /atlas/boot-3eefcec8f6fe.js
4edcb628536886e2f6271f17a8ac1c425542385f5b41ca1ba281fd3f82c980ed  /atlas/index.html
d05e265072c7ca43ffa61f3b27e405eedebfba118b26bd210089132767ae4a3a  /atlas/manifest.json
2f59551ca51bbf72829226c0d626f57b07b08c6a045c45ca8db999cc306afeaf  /atlas/viewer-2f59551ca51b.js
68132c7f0fddb0eb218ba379610105c0c8c48572c19982bc4f43434d0de6e329  /assets/world-DHQO2D-F.css
228d3d6a40a5e8cc24afbf105c0e3ac4ec7749878118706f1b0d135555c92821  /assets/drone-engine-CXSrNrJL.js
8728bc1ca07c31db743e73d29dd4e95b64583c635a870d79e20d39c5f890cb8d  /assets/work-Bu-rkOSn.js
94dcd98d8c4f26a1de70b316203a0268f7d910675270676ce63c71a366de22b6  /assets/atlas-capital-region-kstlgPjT.webp
b6231970f046c5ede3f3a4c07e52b5bfc0ee94038801399af837e861b4d5df4f  /assets/atlas-relief-0geZ1azh.webp
```
