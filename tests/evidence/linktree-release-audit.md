# Linktree archive release audit · 29 December 2026 IST

Official source supplied by Gurzant in his prior portfolio chat:
https://linktr.ee/Gurzantsinghere

The current public Linktree HTML's own metadata was read, extracting only titles and destination URLs (not downloading video/music, private records, or other people's assets). 27 actual portfolio links matched the previously restored source archive exactly, allowing for canonical YouTube and Instagram URL forms. The complete one-to-one inventory is adjacent in `linktree-source-inventory.json`.

| Public source group | Count | Work placement |
| --- | ---: | --- |
| AI product artwork | 4 | AI product visuals |
| AI product videos | 2 | AI product films, original links |
| 3D renders | 4 | 3D renders, including one Instagram original |
| Official packaging | 6 | Packaging (including the 9-sheet ChargeXpert project) |
| Unofficial posters/visualizers | 6 | Unofficial poster studies |
| Aagni music videos | 4 | Music-video references; original links, no recording hosted |
| Earlier Figma portfolio | 1 | Earlier digital portfolio |
| **Total** | **27** | **27 unique archive cards** |

The canonical production Work HTML was fetched before this patch: 16 project cards, **0** archive anchors. The private review source contained all 27 archived entries, bringing the count to 43. This prepared patch restores those verified 27 entries to the exact production baseline `062a6fc97e24436b4a4869d0d75ac8404a6385c3` (tree `ee6c92b0a7bc8a9c9acd5c4b9c994be34a7d9c0a`) but **has not been deployed**.

The archive and normal Work page now group actual projects by deliverable using existing cards and type styles; no new invented project. Seven verified brand marks and the hierarchy of Zydus/Everyuth/RiteBite are kept. Max Protein artwork is still pending. The 28 Feburary film has no verified thumbnail; its original public link is retained, labelled preview unavailable. Other archived source material is the earlier recovered portfolio artwork.

LinkedIn is separate evidence: Gurzant's own publicly indexed profile https://in.linkedin.com/in/gurzantsinghere records the Bestor 95W car-charger packaging project in July 2024. The Linktree file is a 3D charger study and isn't represented as a packaging file. The separate packaging originals and full LinkedIn post/visual archive remain unrecovered; one factual source note was placed in the Bestor case, no fictional project card.

Production-only scope: normal portfolio templates, work filters, archive and their exact existing image assets, brand marks, one new Vite page input, prior approved site-only media/card corrections. Existing hero and game navigation/systems are preserved. The only drone file delta is removal of the previously rejected NEWATOMS film import and its optional metadata from `assets/drone/projects.js`; no gameplay code altered. Existing source clips/audio are not deleted. Normal soundtrack cards continue to link to official Spotify without bundling recordings.

The production build passed; 7 archive and portfolio controls tests passed. Checks include 43 unique real destinations, 227 distinct local media paths, 12 visible video/poster pairs, all 43 genuine SVG arrow actions and no Unicode action glyph fallbacks in normal portfolio pages, grouped filtering/search, 27/27 original Linktree destination matches, no bundled MP3 or NEWATOMS film. External link contents, current external video availability and iPhone rendering/decoder playback were not verified by DOM/CPU checks.
