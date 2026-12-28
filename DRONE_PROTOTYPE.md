# Gurzant / Air — coastal city preview
Integrated as an optional, lazy-loaded experience. The normal portfolio remains available.

## Assets / provenance
- Existing portfolio case-study covers and motion files; sixteen linked case studies.
- Gurzant-provided Dynamic Identity Kit: SVG wordmark, reverse wordmark, orange G symbol and favicon.
- All environment geometry, skyline, palm trees, drone, bridges, water and sky created procedurally for this site. No third-party game assets.
- Image-based lighting uses generated floating-point equirectangular HDR textures, converted into reflection maps. Not a photographed HDRI.
- Briefvora uses its existing typographic cover treatment. 28 BLACK uses the existing lifestyle artwork instead of the A+ hero.

## Controls
WASD / arrow keys / mouse to steer. Q/E or wheel to change height. Touch joystick and rise/lower buttons on phones.
Select a district and Fly to district, or click its map pin, for route assistance. Space or tap the prompt to land. Take off or Escape from any open panel; Escape in flight exits. Visiting all five districts unlocks the contact pad.
Select sunset/day/night and clear/rain/fog. Mute and volume control mechanical synthesized flight sound. Photos and videos belong to the existing case studies.

## Performance
Lazy-loaded Three.js and textures, static geometry merged by material, artwork textures resized for WebGL, quality-dependent real shadows with contact shadows retained, reduced-motion and WebGL2 fallback.

The homepage launch drone uses a transparent render of the same procedural body, arms, rotor guards, skids and G decal from the original city model. The image drifts over open page space and can be dragged before the portal transition.
