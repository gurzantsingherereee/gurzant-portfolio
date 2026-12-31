# Civil passenger charter — Capital / West Ridge

This is an original, scripted **civilian passenger service** inside the continuous AIR world, not a free-flight aircraft simulator. All three existing actual airports remain unchanged in geographical position and runway length. Two previously absent taxi-turn outer elbow rectangles were added at each airport; they are disjoint physical asphalt extensions and the current exact complete rail reservation and ground survey still approve all three airport parcels. The regional charter aircraft is original procedural geometry and materials (10 draw meshes / 1,952 triangles); no external aircraft, logo, music, or imagery is added.

The menu allows boarding only on foot at the actual yellow boarding square behind the terminal, not from a drone or a landside road. Walk around the terminal to the existing apron. Boarding waits 4 seconds; cancel is available while stationary and preserves the original standing position. The same aircraft travels continuously through taxi, runway roll, airborne climb/cruise/approach, landing roll and taxi to the destination stand. The player returns on foot only after a clear physical apron is verified. There is no skip or midair cancel/disembark. Exiting AIR ends the session. Both scenic exterior sides show the real terrain, using the existing scene streaming and safe camera rules.

Only the short bidirectional Capital Airport / West Ridge Airport service is enabled. East Reach remains a verified physical airport with highway access, but its passenger routes are not yet validated and not offered. Flight times are real game-time durations with taxi, not a teleport or a real-world operating air service.

| Direction | Planned route length | Actual scenic duration (excluding 4s boarding) | Ground gear clearance probes | Air terrain/solid clearance probes |
|---|---:|---:|---:|---:|
| Capital → West Ridge | 12.131 km | 280.968 s (4m 41s) | 9,396 | 2,061 |
| West Ridge → Capital | 12.131 km | 297.081 s (4m 57s) | 12,393 | 1,845 |

Actual complete current scene/controller regression at source base 8ff5487d8578ba202e85e313b946185231ad5ecc / tree 58f8aa07bad515ed8a16e092c8ece3648e1e4dfd:
- Physical Capital terminal-to-apron walk 227.921 m through 48 controls; remote/drone and landside boarding refused; stationary cancel restored exact standing position.
- All five physical travel stages in both directions, exact destination apron exit, no midair cancel, scene aircraft released.
- 4,508 actual travel/camera frames; 3,591 rendered gear rays, max vertical error 8.53 mm; maximum frame step 18.2 m at 140 m/s bounded cruise. Clearance outside either airport ≥68.35 m over the real sampled terrain. Flight path traversed about 12.155 km per direction including vertical motion.
- Reset and Exit passed; 5,414 renderer calls in the actual public regression. Both desktop and 812×375 mobile-emulated viewport public bidirectional tests passed, using actual controller and keyboard input with CPU renderer double: no simulated number presented as measured native or physical laptop/phone FPS. Physical phone touch/GPU visual proof and long East service still pending.
- 13/13 focused unit, state-machine and original-airfield geometry regressions passed. The website and portfolio content remain untouched.
