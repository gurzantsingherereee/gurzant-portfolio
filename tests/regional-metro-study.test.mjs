import test from 'node:test';
import assert from 'node:assert/strict';
import {METRO_LOOP,METRO_TRACKS,METRO_STATIONS,METRO_SURFACE,TRACK_OFFSET} from '../assets/drone/metro-network.js';
import {surveyMetroTurnout} from '../assets/drone/regional-metro-study.js';
test('North metro spur is NOT serviceable with original closed-loop traffic: measured opposite track crossing requires reconstruction',()=>{
 const before=METRO_LOOP.length,study=surveyMetroTurnout(),{branch,conflicts,run}=study;
 assert.equal(METRO_STATIONS.length,8);assert.equal(METRO_TRACKS.length,2);
 assert.equal(study.connectedForService,false);assert.equal(METRO_LOOP.length,before);
 for(const t of METRO_TRACKS)assert.deepEqual(t.path.points[0],t.path.points.at(-1));
 // Exact existing track coordinate at both prospective branches.
 assert.equal(branch.anchor.y,METRO_SURFACE);
 assert(Math.abs(branch.lanes[0][0].z-(-211-TRACK_OFFSET))<1e-8);
 assert(Math.abs(branch.lanes[1][0].z-(-211+TRACK_OFFSET))<1e-8);
 assert.equal(conflicts.length,1);const c=conflicts[0];
 assert.equal(c.branchLane,1);assert.equal(c.existingLane,0);
 assert(Math.abs(c.z+212.68)<1e-8);
 assert(c.along>14&&c.along<17);
 assert(run.length>50&&run.length<53);
 assert(study.minRampLength>90&&study.minRampLength>run.length);
 assert(c.maximumRise<.7&&c.clearanceDeficit>3);
 console.log(JSON.stringify({existingLoop:before,existingTracks:study.existingTrackLengths,existingStations:METRO_STATIONS.length,usableStraight:run.length,oppositeTrackCrossing:c,minimumRamp:study.minRampLength,connectedForService:study.connectedForService}));
});
