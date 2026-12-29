# Revised original personal roadster

Source is `assets/drone/ronin-inspired-bike.js`. This is an original
procedural game model based on the owner's prior visual direction and
TVS Motor's public dimensional/reference material, not an official
CAD file, manufacturer's stock render, or downloaded 3D asset.
No logo, registration, owner's photo, trademark graphic, or copied
texture is embedded. All new geometry and material parameters are
authored for AIR (same project license as the original personal bike).

References:
* [TVS Ronin feature and specification page](https://www.tvsmotor.com/tvs-ronin/features):
  2.040 m length, .805 m width, 1.170 m height, 1.357 m wheelbase, .795 m
  saddle, 110/70-17 and 130/70-17 tyres, 300 mm/240 mm discs, 41 mm USD
  forks and 9-spoke wheels.
* [TVS official Ronin Top-variant brochure](https://www.tvsmotor.com/api/ib/DownloadPDF/Ronin-Top-Variant?ItemId=3b82213b-2349-4028-a974-bb334ca400cc):
  Nimbus Grey/red and ivory colour reference, for study only.
* [TVS design overview](https://www.tvsmotor.com/media/blog/tvs-ronin-225-in-a-league-of-its-own):
  gold forks, offset meter, compact rear LED and T-shaped front lamp.
  No reference imagery is reproduced or bundled.

The model retains the original player seat/grip/peg coordinates, rolling
axle transforms, wheelbase and tyre widths/radii. It substitutes a compact
headlamp/curved visor, sculpted painted tank, ribbed saddle (oversized
side/seat-obstructing bag removed), more realistic silhouette and location of
mechanical parts, metal rim pinstripes, right-side front brake, connected
mudguard mounts, low sculpted muffler with heat shield and trimmed rear
carrier. Higher graphics get coating on the paint materials; Low uses
ordinary shared material batches and reduced tessellation.

Before: length 1.981 m, width .890 m, height 1.294 m including mirrors;
24,270 Low / 40,050 High triangles; 36 material batches. After: length
2.031–2.032 m, width .808 m, height 1.170 m; 22,484 Low / 37,776 High
triangles; 35 batches. No external art payload or texture network request
added. Steam, exhaust sound, or additional gameplay are not introduced.
Tests require grounded tyres, nominal dimensions, lower mesh budget than
before, a clear rider volume and unchanged analytic grip/peg contacts.

Verification used the actual Three.js model and CPU/instrumented game
entry. Offline Blender views use identical model geometry/material
parameters in neutral studio lighting, not live browser screenshots.
Hardware FPS, phone Safari playback and actual GPU render timing have not
been measured by this patch.
