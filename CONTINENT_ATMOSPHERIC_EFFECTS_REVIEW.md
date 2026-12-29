# Optional High atmospheric light accents

Original source-only module, no external texture or license changes. It does not add a second scene, full-screen pass, shadow map, raymarch, render target, or city modification.

- **Solar shaft approximation:** a single transparent, additive, depth-tested billboard follows the actual world sun vector and render camera (including floating-origin rebasing). A local, feathered radial streak mask occupies only the angular region around the sun, not a full-screen effect. Nearby opaque buildings/terrain naturally mask the billboard. The pre-existing sky disc, HDR and halo remain unchanged. Sun off-screen/behind camera, Low/Medium, disabled, night or rain do not render it. Weather and continuous day/night blends fade smoothly. This is a sky-side atmospheric streak approximation, **not** a true scattering volume or volumetric shadow ray reconstruction. It will not create shafts through individual tree/building gaps with physical density.
- **Thin foliage transmission approximation:** opt in only selected leaf materials (not bark, skin, buildings, or entire scene). The existing directional shadowed incident color is reused inside Three.js' stock directional lighting loop with a bounded backlighting contribution. No additional shadow sample, texture, geometry, or draw. Preserves existing material callback/cache key and restores them on unbind/dispose. High-only uniform gates contribution; day/night and weather reduce it. This is **not** true subsurface scattering or thickness diffusion.
- Max added geometry: 1 draw, 2 triangles; no added render target. Existing foliage shader cost includes a small conditional only, High branch active.

## Integration

Create in existing outdoor scene with the original live sky uniforms:
createAtmosphericEffects(scene,{tier,sun:skyUniform.sun,night:skyUniform.night,weather:skyUniform.weather,warm:skyUniform.warm}).
Call update(camera,elapsed) after camera and sky update; setTier(tier) on graphics changes; setEnabled(false) if optional effects are disabled. Call bindFoliage only for the explicit regional foliage material; multiple materials can be tracked as needed. Dispose on Exit before freeing bound material if possible. No calls are required from normal portfolio pages.

## Verification

Four CPU tests pass: High-only/mood gates, two-triangle depth-tested camera-relative mask, original shader callback chaining and post-shadow insertion, material cleanup.

Real native Chromium 131 SwiftShader WebGL2 shader fixture:
- High solar streak effect changed 2,109 of 102,400 pixels, max RGB-total delta 20; central opaque blocker interior 0 changed; Low vs disabled 0 changed.
- Backlit leaf test changed all 3,600 checked pixels; fully shadowed centre exactly baseline; no directional lights exactly baseline.
- Zero GL errors and no browser console/page errors.

Reproduce with node --test tests/atmospheric-effects.test.mjs and python tests/atmospheric-native-proof.py --chromium /path/to/chromium. These are actual shader compilation/image readback tests in a controlled native software fixture, not a full scene physical phone/laptop FPS or device visual validation. Full city integration and visual taste QA remain parent responsibilities.
