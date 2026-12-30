# Sandstone–East Reach physical railway review
The new independent two-track passenger service extends the continuous game world from Sandstone East interchange to East Reach approach. It does not alter the normal website or the existing Sandstone South/West Ridge trains. Riders must use real platforms; the two Sandstone services have a surveyed walking transfer along the actual existing highway junction, not a cross-line ticket or teleport.

## Survey
- 69,979.520m physical dual-track alignment; station-to-station 69,951.520m. Scheduled ride 1,346s (~22m26s) plus dwell, existing automatic physical train doors, same scenic camera. First survey accepted in 2,467ms on the fixture.
- 140,005 dry/road/solid transverse probes at ~2.5m intervals. Grade <=4.5%; max support1.593m; min curve radius540.700m. Existing roadway/physical crossing untouched.
- Sandstone East interchange: (20179.881,73.814,19576.101), roadway access (20162.964,72.213,19613.316).
- East Reach approach: (75686.031,116.548,-22970.063), roadway access (75724.125,115.491,-22950.520). The rail terminal is 300m before existing service gateway, not a claim that the train reaches the village center.
- 146 immutable route chunks, no eagerly allocated track geometry. Route generated/disposed around actual player/train location; fixed end stations and physical collision index remain.

## Physical verification
The fixture includes original road system, both continental highways, Sandstone district and East Reach village plan. Process exit0:
- 564 actual streamed rail and terrain geometry ray probes, no overlap with the physical highway, service roads or village. Minimum rail-to-terrain clearance1.17747m, max discrepancy between actual rail top and survey0.00003829m.
- maximum8 active rail chunks, 9 terrain chunks; 5,869,504 bytes (~5.6 MiB) active mesh attributes and instance matrices, 160 active rail mesh submissions, 154 chunks created and 149 disposed over traversal including revisits.
- Actual pedestrian controller traversed Sandstone South station→real highway junction→Sandstone East platform378.129m each direction; East Reach platform↔physical road58.587m each direction; physical road→East Reach service gateway289.422m. No direct cross-line boarding or drone/roadside boarding.
- 68 timetable/door/arrival cases; minimum opposing train envelope gap4m.
- Full actual integrated startDrone coastal-game UI journey, hardware FPS, final native screenshots and further East Reach connections remain pending until independently verified. No production deployment.
