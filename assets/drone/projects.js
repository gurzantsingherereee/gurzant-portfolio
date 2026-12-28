// The card catalog mirrors the real portfolio case studies. Studio is derived from
// unassigned case studies rather than a hand-labelled list of fictitious clients.
import dilruba from '../portfolio-exports/dilruba-detail.webp';
import act from '../portfolio-exports/act-lohri.webp';
import complan from '../showcase/complan.webp';
import bhujia from '../motion/bhujia.mp4';
import poster from '../motion/bhujia.webp';
import khoob from '../khoob-campaign-02.webp';
import nat from '../portfolio-exports/nat-habit-rosemary.webp';
import everyuth from '../motion/everyuth2.webp';
import lloyd from '../showcase/wine-pack.webp';
import havells from '../portfolio-exports/havells-pendant.webp';
import bestor from '../motion/six-hub.webp';
import bestorVideo from '../motion/six-hub.mp4';
import wavex from '../motion/wavex-campaign.webp';
import black from '../motion/black-lifestyle.webp';
import newatoms from '../newatoms-system.webp';
import atomsVideo from '../newatoms-motion.mp4';
import gan from '../motion/charger-gan.webp';
import studies from '../motion/aplus-beauty-wide.webp';
const p=(id,name,role,image,extra={})=>({id,name,role,image,url:'/projects/'+id+'/',...extra});
export const projects=[
 p('haldirams','Haldiram’s','Campaigns, PDP design',dilruba,{video:bhujia,poster,motionUrl:'/projects/haldirams-motion/'}),
 p('act-ii','ACT II','A+ content, PDP design',act),
 p('zydus','Complan · Zydus Wellness','Campaigns, retail banners',complan),
 p('khoob','Khoob','Art direction, social campaign',khoob),
 p('nat-habit','Nat Habit','Product imagery, PDP design',nat),
 p('everyuth','Everyuth','Skincare campaigns, retail banners',everyuth),
 p('lloyd','Lloyd','Refrigerators, interactive PDP gallery',lloyd),
 p('havells','Havells','Lighting, electronics & product pages',havells),
 p('bestor','Bestor India','Packaging, 3D & AI films',bestor,{video:bestorVideo,poster:bestor}),
 p('mutantishere','WAVEX','Brand identity, packaging, web',wavex),
 p('28-black','28 BLACK','Art direction, A+ content',black),
 p('newatoms','NEWATOMS','Naming, identity, motion',newatoms,{video:atomsVideo,poster:newatoms}),
 p('haldirams-motion','Haldiram’s in motion','Product GIFs, AI video & editing',poster,{video:bhujia,poster}),
 p('gan-charger','25W GaN charger','Marketplace graphics, PDP design',gan),
 p('studies','Studio studies','Art direction, product experiments',studies),
 p('posters','Posters & visualizers','Unofficial music artwork','/folio/thumbs/glitch-gabru.webp',{url:'/projects/archive/?type=posters#archive'}),
 p('aagni','Aagni','Music videos','/folio/thumbs/get-ready.webp',{url:'/projects/archive/?type=music#archive'}),
 p('briefvora','Briefvora','Product strategy, workflow design',null)
];
const groups={food:['haldirams','act-ii','zydus'],beauty:['khoob','nat-habit','everyuth'],tech:['lloyd','havells','bestor','mutantishere'],drinks:['28-black','newatoms']};
const assigned=new Set(Object.values(groups).flat());
export const districtProjects=Object.fromEntries(Object.entries(groups).map(([key,ids])=>[key,ids.map(id=>projects.find(p=>p.id===id))]));
districtProjects.studio=projects.filter(p=>!assigned.has(p.id));
export const foodProjects=districtProjects.food;
