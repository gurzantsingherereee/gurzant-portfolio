# 2027-01-01 — Normal high-speed free-roam controls (verified release)

## Scope
Exact tested source `3a5a1717d662f1c6e321afc005d0069c5edb321c`, tree `d6d2ed04cdd2e014863e00f8f32f75b33627fa4b`, on verified coastal-fog master `0729b17fdb144c435e883bbe8bde313f1732699d`. Five runtime modules change: manual controls, camera profiles, Apex expressway, country corridor and world coordination. Normal website source, atlas, terrain/road geometry, physical surface ownership, other missions and AI/race speed policy remain unchanged.

- Normal throttle, without Boost: suitable Apex clear stretches car 300 km/h, bike 200, Jeep 180, dirtbike 150, cycle 30.6. Two verified Cedar–Sandstone straight lanes car 230 km/h. Existing local city and unsafe curves/wet conditions retain appropriate limits. Actual m/s and HUD conversion agree.
- Speed-sensitive steering, braking and camera response; optional bounded neutral steering assistance on eligible dry straight only, no position snapping or overriding intentional steering. All wheel and center surface checks and existing collision sweeps remain enforced. Existing Boost is distinct, and explicit Boost path also respects the actual intersection braking envelope.
- Found a real surface-ownership transition at the at-grade West Harvest Approach overlap: actual upper road is up to 7.96 cm higher than Apex. Surveyed physical overlap 142 samples d1492–1554; shorten forward acceleration envelope in both directions at intersection, smooth braking, retain original surface owner and reaccelerate after intersection. No blanket guard waiver.

## Tests
- Actual terrain controller/mesh proof: both directions Apex 300 (car 1860.7m each), 200 bike, 180 Jeep, 150 dirtbike, 30.6 cycle; Cedar–Sandstone 230 each lane (1511.25m each), 168 rendered road checks max 6.2mm body-to-road error; zero collisions/departures. Actual West junction mesh proof 41/42 owner-switch frames, 37 mesh checks each, crosses 68.4km/h, resumes300. Test log SHA256 07404cdbefcd9bcef2301db4aa92546354c3b0b23b339b82d9788ca8412bf7f4.
- Actual integrated public desktop W/S (normal throttle, no Shift) HUD300, positive 54 simulated .13s brake frames, 269m measured stop; former junction 47–72km/h, no guard stop/impact, regains200, Reset/Exit pass. Log SHA256 98caa4c9e3ff402d6d260e668538fb4c2a3350989e0f778971fc2d0da0933ab4.
- Actual integrated mobile-emulated joystick HUD300, 54 down-brake frames, 257.9m measured stop, same junction 47–72km/h, no guard stop/impact, regains203, Reset/Exit pass. Log SHA256 09dfd96c2c1b4f9dda06200a6363a464a4923e0583f8daee44e418c8ff31a91a. Actual game controller fixtures use a CPU renderer double, not a physical iPhone/laptop GPU FPS claim.
- Exact 172-file test inventory SHA256 f189463ce51bb03a7153655bf6b52419f8868c0afb3650ea52560a1561d84008: 650 unique pass in 13 read-only groups; seven environment-only EROFS placeholders (Vite/temp output, including file-level failure). Root reran four files in writable environment, 15/15 pass, four duplicates, 11 newly passing => **661/661 unique tests passed**, zero remaining failures/skips. Rerun SHA256 c6dda4c5b7e46565f8540cbcfde1606e7595957524467af32ccd6261c07001ab.
- Exact production Vite build exit0 14.47s, SHA256 56c725ca1243ab0f556e96c127920c0775aed5bedae84db7cf8fb3ae81c8c84f. Existing bundle-size warning only. Atlas public/dist byte identical. Generated dist/index.html is not committed.

## Expected served build SHA256
```text
2a21512d4080afdaab98eaee78c48175cc88ab5ce4a5f29c93080add55bd697d  /index.html
2e2f118d770bcfad41c714edc55a344499aa2df56457e55637390c070846294b  /work/index.html
6a46406ef859c4665f82ee3c14e7c4e735daeb98503c5fdd8b7b5f9d434cb2be  /assets/home-BZv73OyO.js
95aeefcc3cf89554382094b0e45653a58e60277db2a0be3f39abf1b3a22bd941  /assets/site-E8qC3wMo.js
c5b6554e8d8eecff60bf9994a6b6befaafc8783840ce3207de77effaaf66396c  /assets/world-7vGL7P7Y.js
b37323d843494e77e37607d2a6c2a596a6bae6276852923d0001ea9965c697f3  /assets/boat-runtime-BJWGG9el.js
3faf610b1cf474a663b28b0d60d33a48b7a6ae8ac0edb19d197f386e27e00633  /atlas/atlas-body-d37ddd63fb4d-00.bin
2056433d3b61bc582e5e07b8276f9a6850ebc175d9220b9af7c9aa7a96cf8290  /atlas/atlas-body-d37ddd63fb4d-01.bin
22566eb6d5a8689e553fa6ab0b348f5f48312dbb4c3658fd5b178d3dee644e9a  /atlas/atlas-body-d37ddd63fb4d-02.bin
71a991ad76eff4bf482e08004e04f421ef0ea15f4c6bec2045c14354b8befe6e  /atlas/atlas-body-d37ddd63fb4d-03.bin
b5a11ef02bcd9bfaec6841cbeef9b56511f1c20b6f5a32c371300df4d3c423b2  /atlas/atlas-body-d37ddd63fb4d-04.bin
3eefcec8f6fe9c0ad81cfc87d46a4178e031296b308c0b43d98e28588595ae40  /atlas/boot-3eefcec8f6fe.js
4edcb628536886e2f6271f17a8ac1c425542385f5b41ca1ba281fd3f82c980ed  /atlas/index.html
d05e265072c7ca43ffa61f3b27e405eedebfba118b26bd210089132767ae4a3a  /atlas/manifest.json
2f59551ca51bbf72829226c0d626f57b07b08c6a045c45ca8db999cc306afeaf  /atlas/viewer-2f59551ca51b.js
68132c7f0fddb0eb218ba379610105c0c8c48572c19982bc4f43434d0de6e329  /assets/world-DHQO2D-F.css
228d3d6a40a5e8cc24afbf105c0e3ac4ec7749878118706f1b0d135555c92821  /assets/drone-engine-CXSrNrJL.js
8728bc1ca07c31db743e73d29dd4e95b64583c635a870d79e20d39c5f890cb8d  /assets/work-Bu-rkOSn.js
94dcd98d8c4f26a1de70b316203a0268f7d910675270676ce63c71a366de22b6  /assets/atlas-capital-region-kstlgPjT.webp
b6231970f046c5ede3f3a4c07e52b5bfc0ee94038801399af837e861b4d5df4f  /assets/atlas-relief-0geZ1azh.webp
```
