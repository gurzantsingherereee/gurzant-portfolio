# AIR owner-approved playable designer

The approved Gurzant avatar is an original game interpretation, not a face scan.
The four authored WebP maps use the existing licensed Rocketbox clothing
atlases as a base, with original digital textile, rib knit, recolour, and
normal detailing. All accessories (diagonally folded pagg, triangular
undercloth, rectangular spectacle frames, steel kara, jacket high-neck
and silver chain) are original runtime geometry. No reference photos,
screenshots, or photo-derived UV textures are part of these assets.

Base meshes, original skin textures, walking/idle animations and shoe
contact curves come from the already bundled Microsoft Rocketbox adult
character collection, MIT (Copyright (c) 2020 Microsoft).
- Source: https://github.com/microsoft/Microsoft-Rocketbox
- Converted low-poly source: https://github.com/ch-bas/rocketbox-threejs/releases/tag/v0.3.0
- Existing bundled licence: ../humans/LICENSE-ROCKETBOX.md
- Existing provenance and source SHA256: ../humans/manifest.json

Only the male owner-approved model and its original six outfit/pagg combinations are
integrated here. Original source meshes are cached per AIR session; the
selected customizable model is one reusable skin. No avatar payload is
requested on the standard portfolio or while flying in AIR.

## Explorer (new default when no wardrobe choice is stored)

The Explorer model is an original interpretation of the owner's latest outfit
reference, not a portrait reconstruction. The three existing outfits remain
selectable and all existing saved outfit/pagg choices are retained. The new
default is tan leather, charcoal hoodie, cargo trousers and black Sikh pagg.

The articulated MIT Rocketbox body is rebuilt in its real bind-space from
the existing compatible bones, refined with weighted midpoint subdivision,
sculpted sleeve folds and a fuller bearded jaw. A compact cloth crown preserves
the same diagonal peaked wrap and triangular undercloth, with the owner's
thin-framed spectacles and kara. The hood, jacket opening, chest flaps,
zipper, seams, pull cords, harness and canvas pack, cargo pockets, cuffs and
hiking boot laces are separate original three-dimensional surfaces batched
into one weight-transferred skinned mesh, not painted onto boxes. Procedural
base color, normal and roughness WebPs are authored from the existing licensed
body mesh UVs using `node scripts/bake-explorer-wardrobe.mjs` and Python
Pillow/NumPy/SciPy. No external skin or photo of the owner is downloaded, saved,
or embedded in these public assets. Source and MIT license above still apply.

The actual Explorer render submits 28,613 triangles in seven meshes; three
new WebPs use about 68 KB compressed. The optional assets remain unloaded on
normal portfolio browsing and during flight; the single player skin is reused
for walking and both rides. The natural gait and contact IK are unchanged.
`npm run test:wardrobe` passes real GLB decoding, both graphics tiers, walking
floor contacts, bike/cycle hands and pegs, all eight outfit/pagg pairs, deferred
loading, cancellation, Exit and the real mobile-emulated world/menu persistence
path. Hardware rendering and physical-device frame rate are not established.

## Explorer character realism refinement (V4.9)

The Explorer head now retains its anatomical eye/face bones but uses a weighted
subdivided face surface, manually refined cheek and full bearded jaw silhouette,
fine flush original directional groom geometry, and a warmer stylized color
and normal treatment with dark-brown irises. The compact black pagg retains the
diagonal crossover with a broader natural forehead opening. Its rounded thin
spectacle frame follows the facial curvature. The seated real hand curl and
walking pose restoration are preserved unchanged. Additional shoulder/leather
drape, continuous hood lining, throat jersey edge, jacket hem, trouser drape,
and boot toe/sole details are authored on the same skinned body.

Reproduce the two face materials with `python scripts/bake-explorer-face.py`
(Pillow/NumPy/SciPy), from only the existing MIT Rocketbox licensed head atlas.
The face remains a stylized game interpretation rather than an exact portrait
scan, and no user photograph is stored in the repository. Existing outfits and
saved choices remain intact; no change to the motorcycle geometry. The extra
textures are lazy-loaded only for Explorer as before. Real-device FPS remains
unverified by the CPU proof. 
