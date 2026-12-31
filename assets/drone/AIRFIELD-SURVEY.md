# Physical country airfields — first milestone

Three civilian airfields, planned on existing surveyed highways in the same world coordinate system. Not a separate game map. No aircraft service, boarding or commercial air transport simulation is claimed. No third-party assets or licensed external imagery were added: all architecture, runway/road/marking geometry, sign textures and asphalt textures are original procedural code. Airport exterior terminals, hangars, apron, parking and control towers are rendered; interior terminals are not modeled.

The final complete rail reservation rejects the first West and East candidates. All accepted sites are dry and have original highway entrances, and all runway strips are physically represented in metres.

| Site | World centre (x, z) m | Runway | Actual surveyed access road | Maximum access grade | Maximum parcel cut |
|---|---|---|---:|---:|---:|
| Capital Airport | −5,022.059, −5,250.021 | 2,000 × 45 m | 574.025 m | 2.53% | 1.407 m |
| West Ridge Airport | −13,927.047, −7,544.557 | 1,000 × 30 m | 607.025 m | 2.97% | 1.116 m |
| East Reach Airport | 70,432.549, −18,099.870 | 1,200 × 32 m | 607.025 m | 6.75% | 2.715 m |

The site planner uses the exact complete railway reserve, existing physical road profile, solid envelopes and water query. The runway alignment and connecting road are surveyed across the whole parcel and cut margin. Final terrain support is tested using the renderer's 14 m triangulation. An unacceptable candidate is not shown in Places or the built map. The underlying real rail and highway geography are not changed; the new local grade field only modifies reserved airport parcels and entrance shoulders. Terminals are physical collision solids, with subdivided conservative boxes to avoid blocking circulation; only original runway/road/apron pavement and the actual separate sidewalk are classified as travel surfaces.

Against exact integration source a05b13e1a5c9ca7f03f510be6c1d583c449b64d6, the desktop-emulated actual public controller completed 2,276 CPU-renderer frames: 1,662 runway/access ray probes, all 12 runway corner vertices, 6,322 actual terrain support probes (minimum clearance 0.393 m), three public Places arrivals, all three terminal-to-highway car drives (1,722.26 m tracked) and Reset after each/Exit. One nearby airport was streamed at a time. The subsequent material-classification correction is isolated and verified by the geometry/solid test, including no physically driveable terminal roof and camera/solid hit. Physical device FPS and native GPU appearance are not measured by these CPU tests. Runway values reflect intentionally scaled game facilities, not a claim of operating real airports.
