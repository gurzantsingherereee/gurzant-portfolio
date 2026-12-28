import assert from 'node:assert/strict';
import test from 'node:test';
import {CAREER_CHAPTERS,careerRooms,careerState,nextCareerChapter,beginCareer,completeCareerChapter} from '../assets/drone/career-story.js';
import {readProgress,saveProgress} from '../assets/drone/games.js';
test('career route has five ordered, distinct public facts and valid zones',()=>{
 assert.deepEqual(CAREER_CHAPTERS.map(c=>c.id),['home','bestor','shftx','loveinstore','studio']);
 assert.deepEqual(careerRooms('tech'),['office-bestor']);
 assert.deepEqual(careerRooms('drinks'),['office-shftx']);
 assert.deepEqual(careerRooms('food'),['office-loveinstore']);
 assert.deepEqual(careerRooms('studio'),[]);
 assert.equal(CAREER_CHAPTERS.every(c=>c.link.startsWith('/')&&typeof c.fact==='string'),true);
});
test('story requires visiting each room in sequence, persists and can replay',()=>{
 const p={};assert.equal(nextCareerChapter(p).id,'home');assert.equal(completeCareerChapter(p,'house').ok,false);
 assert.equal(beginCareer(p).id,'home');assert.equal(completeCareerChapter(p,'office-bestor').ok,false);
 for(const c of CAREER_CHAPTERS){const done=completeCareerChapter(p,c.room);assert(done.ok)}
 assert.equal(careerState(p).completed.length,5);assert.equal(careerState(p).active,false);
 let saved='';const storage={getItem:()=>saved,setItem:(_,value)=>saved=value};assert(saveProgress(storage,p));const restored=readProgress(storage);assert.deepEqual(careerState(restored),careerState(p));
 assert.equal(beginCareer(restored,{restart:true}).id,'home');assert.deepEqual(careerState(restored).completed,[]);
});
test('malformed or skipped save cannot unlock later chapters',()=>{
 const p={career:{active:true,completed:['shftx','home','loveinstore']}};assert.deepEqual(careerState(p).completed,['home']);assert.equal(nextCareerChapter(p).id,'bestor');
 assert.equal(completeCareerChapter(p,'studio').ok,false);
});
