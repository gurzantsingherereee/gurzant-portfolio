# Drone mode — Food district test

This branch is an approval preview for Gurzant Singh. The current homepage keeps every existing project and URL and adds an optional Fly drone mode entry. The normal site has no Three.js or drone audio request until entry. The test contains exactly one landable district; the other floating structures are architectural scenery, not additional projects.

## Asset inventory

| Element | Asset |
| --- | --- |
| Haldiram’s | `assets/portfolio-exports/dilruba-detail.webp` |
| ACT II | `assets/portfolio-exports/act-lohri.webp` |
| Complan | `assets/showcase/complan.webp` |
| Optional Haldiram’s motion | `assets/motion/bhujia.mp4` and `assets/motion/bhujia.webp` |
| Drone, landing areas, pavilion, buildings, trees | Procedural Three.js meshes; no external models |
| Motor, arrival, takeoff, landing | Synthesized non-musical Web Audio effects |

Future normal site scenes can reuse the existing portrait, Khoob artwork, Dilruba campaign, 28 BLACK artwork, Lloyd front-view artwork, and original packaging assets. Clean transparent product cut-outs and accurate claw/can/pack models should be prepared and approved during that stage. No new project claims are created.

## Run

`npm ci`

`npm run dev`

Enter from the homepage. Use W/A/S/D, arrows or mouse, and Q/E or the wheel for height. Use the touch joystick and Rise/Lower on phones. Fly toward the Food pad, press Space or tap Land, and use Take off to continue. Escape closes the landing panel by taking off; in flight it exits. Reset returns to the launch pad. Mute and volume remain available during landing.

Run `node --test tests/drone-flight.test.js` for the bounded-flight and landing-radius tests. Run `npm run build` before deployment. Keep this branch separate from production until approval.

Low-capability devices and mobile use lower pixel density, simplified background models, and disabled real-time shadows. Reduced-motion and WebGL-unavailable visitors receive a normal-site option. The prototype does not yet contain Beauty, Home & Tech, Drinks & Identity or Studio districts, or the final unlockable pad. Those follow only after review.
