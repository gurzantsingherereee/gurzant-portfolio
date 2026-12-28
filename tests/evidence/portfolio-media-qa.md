# Portfolio and motion verification · 28 December 2026 · review only

## What changed

- Work: clearing a legacy `type` or `find` share now removes those parameters, so a reload cannot unexpectedly restore the old filter. Zydus's brand-family copy distinguishes published Everyuth case studies from unpublished RiteBite Max Protein work.
- A still or its Play button opens the muted inline clip; native controls become available once there's a source. A late rejection from an older play request no longer stops a newer request. Expired/ended clips release their decoder and return to the poster. A 3D screen also responds to the mobile `playing` event if `loadeddata` is skipped. No repeated empty-range motion or idle artwork notices.
- Merely scrolling to a portfolio case study never starts the videos. An explicit Play, Take selection or turntable drag is required. Switching film or leaving the viewport pauses the old player; scrolling back does not restart it.
- Home, About and Journal keep the existing four music recommendation cards, cover images and shuffle. Their existing track links now open Spotify instead of playing a local recording; no rights to distribute the local recordings are assumed. Original source files were not changed or deleted. None of the four recordings is in the release build.

## Local production-build checks

- 43 distinct Work tiles and 43 real destinations: 16 case-study routes and 27 archive anchors. All local references checked on these routes, Home, Work, About and Journal resolved (227 unique media paths). Six switchable brand filters and a non-project Max Protein brand-family label; seven marks across the shelf. Bestor shows 17 entries, the ChargeXpert archive has 9 sheet images. Existing archive directory contains 60 WebP files including thumbnails; this is not a claim that 60 new projects were uploaded.
- Zydus parent includes separate Everyuth and RiteBite brands. No Max Protein case or invented artwork. NEWATOMS remains an original SHFTX identity with stills: its disliked film isn't present in the built output.
- Decoded **210** local raster media files and every frame of the **12** distinct released campaign/turntable clips: **3,167 decoded frames** total; H.264, yuv420p, video-only, fast-start, matched poster aspect, no decode errors. These are real offline decoder results, not simulated playback or browser FPS.
- Gallery scene logic: 15 original campaign images, 2 local silent motion options, 0 decoders on entry, correct contain-fit; explicit Play/Next/Stop. Mobile artwork test loaded 3 initial campaign images, reached another 3 near Beauty, and emitted no further status changes on 500 repeats of a settled location. This image loader/DOM test uses doubles, not a physical iPhone.
- The two earlier Bestor archive films remain explicitly labeled links to their originals (not local playable uploads). No remote videos, music or unrelated material were fetched. Completeness of a separate LinkedIn archive and public-display permission for additional source files are unverified. New Max Protein art, unstaged external footage and street photography remain pending, not placeholders disguised as client work.
- Browser/iPhone Safari decoder performance and live external video/Spotify availability are **not established** by these tests. The installed Chromium launcher had no browser binary and temporary Playwright browser download was declined by the network (HTTP 403).

## Repeat

Run `npm run build` before the following. No network calls are needed by these tests.

    PORTFOLIO_DIST=dist node --test tests/portfolio-media.test.mjs tests/drone-campaign-media.test.mjs
    node tests/drone-mobile-art-stream-proof.mjs
    node tests/drone-gallery-proof.mjs
    python3 scripts/verify-portfolio-media.py dist

Python check requires Pillow, ffprobe and ffmpeg. No original media is rewritten, and no audio is played.
