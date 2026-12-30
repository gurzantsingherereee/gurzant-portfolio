# AIR original expedition 4×4 and trail motorcycle

These are newly authored, unbranded procedural Three.js meshes in
`assets/drone/offroad-models.js`, made for Gurzant Singh's original portfolio
game. All bodywork, wheels, controls, metallic/rubber/plastic/glass materials,
colour design, chassis, engine/fork details, and interior geometry are original
source code. Neither vehicle is an exact manufacturer likeness, CAD asset,
photogrammetry scan, licensed third-party vehicle, or commercial endorsement.
There are no imported photographs, brand marks, source textures, models, or
recordings. Use and modification for this portfolio are authorized; no new
public redistribution licence is assigned to original portfolio assets.

The expedition 4×4 has a physically open wheel-arch profile, raised chassis,
four real rolling and front steering pivots, measured cockpit and foot pedals,
side windows, thin roof with clearance for existing player turbans, roof rack,
fixed spare, and unique neutral grille. The trail motorcycle has a raised
narrow seat, exposed perimeter frame, engine cooling fins, rear shock/swingarm,
sprocket and chain, real tyre lugs, radiating spoke geometry, and separate
rolling axles. Its fork, handlebar, front wheel, brake and mudguard move
together on a steering-head pivot; mounted existing avatar hands are solved
against the actual rotating grips only when steering angle changes.

The existing character source remains the Microsoft Rocketbox MIT-authorized
rig and existing original wardrobe adaptation, documented in
`humans/LICENSE-ROCKETBOX.md` and the global provenance register. Existing
McLaren and original reference-inspired TVS Ronin assets remain separate,
unchanged rides. No source model from either was copied.

## Measured CPU budget and geometry proof

`node tests/offroad-models-proof.mjs` verified actual authored mesh positions,
normals, UVs, dimensions, wheel pivot positions, rolling and steering motion,
tyre ground contact, quality caps and disposal.

| Original ride | Low triangle count / meshes | High triangle count / meshes | Actual measured envelope (width × height × length) |
| --- | ---: | ---: | --- |
| Expedition 4×4 | 15,412 / 37 | 22,700 / 37 | 2.180 × 2.046 × 4.406 m |
| Trail motorcycle | 9,172 / 25 | 13,700 / 25 | 0.820 × 1.202 × 2.181 m (without rider) |

The CPU proof also loads the checked-in player GLBs and verifies both rides
with all four existing outfits and both turban-colour selections: 16 seating
pairings. Maximum static grip distances were 13.61 mm (4×4) and 14.57 mm
(motorcycle), and actual full left/right fork steering and return stayed within
14.57 mm grip error. Hand/foot/peg errors were below 0.001 mm. The 4×4 seated
avatar fits its actual cabin envelope; the motorcycle avatar remains within
the 2.18 m conservative rider-height envelope. Every owned mesh geometry and
material was released in the proof.

This is CPU source/rig evidence, not a physical-device FPS or native shader
claim. Runtime native preview tests and hardware measurements are separate.
