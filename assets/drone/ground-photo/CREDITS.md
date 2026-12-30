# Regional photographic terrain detail
Original photographic CC0 sources, from Poly Haven public API; the website confirms all textures are original creator-donated assets and CC0: https://polyhaven.com/license.
- [Grass Path 3](https://polyhaven.com/a/grass_path_3)
- [Rocks Ground 02](https://polyhaven.com/a/rocks_ground_02)
- [Gravel Ground 01](https://polyhaven.com/a/gravel_ground_01)

Nine original 1K JPEGs (Diffuse, OpenGL tangent-space normal, packed ARM), each exact original MD5 and byte count verified against the official [files API](https://api.polyhaven.com/files/grass_path_3); see source-checksums.json for all URLs/digests. Offline derivatives created by build-atlas.py: 384px source interiors with 64px wrap padding, assembled into three 1024² WebP maps. Albedo luminance variation centred to the original PBR kit so existing biome colours remain authoritative; normal vectors renormalized after resizing; ARM uses R=AO, G=roughness, B=0 (dielectric terrain). Original images not bundled separately. All three derivatives CC0. No displacement, heightfield edits or geometry added. Low atlas uses albedo only, medium/high activate packed normal and ARM with slope/vegetation blend, mip-filtered distance fade. If loading fails existing original procedural terrain remains in use.
