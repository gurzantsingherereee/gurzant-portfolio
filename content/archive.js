// Public work only. Rendering these links at build time also keeps the gallery usable without JS.
const pdf = file => 'https://ugc.production.linktr.ee/' + file;
const video = id => 'https://www.youtube.com/watch?v=' + id;
const instagram = path => 'https://www.instagram.com/' + path;
const ext = 'target="_blank" rel="noopener noreferrer"';

export const groups = [
  ['visuals','Product visuals','AI-assisted product visuals','A docking station in a pool of light, a mouse the size of a building. I used light and scale to give each product a different presence.',[
    ['dock-17','17-in-1 docking station','Connectivity and charging','Bestor docking station on a plinth, with callouts around the ports',pdf('84b4ea0f-9bf6-4d1f-aeb0-e47c6d9404b0_ggg.pdf')],
    ['hub-6','6-in-1 USB-C hub','Product features','A silver USB-C hub against streaks of blue light',pdf('ffce3634-c7a8-4161-b72e-0cfeb4af27a9_6-in-1-HUB.pdf')],
    ['headset','Gaming headphones','Lighting study','Over-ear gaming headphones lit in purple and cyan',pdf('8470faca-d85f-4fd3-b4e6-271a79c2f678_dsfdf.pdf')],
    ['gigamouse','GigaMouse','Campaign concept','A giant mouse rising above a city under construction',pdf('5380516e-f38f-40c0-8720-7c53b5e1cd0c_fghdf.pdf')]
  ]],
  ['packaging','Packaging','Packaging artwork','These flat layouts show where the product, specifications and instructions sit once the box folds up.',[
    ['headset-box','Gaming headphones','Box artwork','Unfolded white, red and black headphone box',pdf('36ab679f-eded-465b-8dce-893ada34cd1b_Headphone-MAX-O1dx.pdf')],
    ['ergonomic-box','Ergonomic mouse','Box artwork','Black mouse carton with the grip and side buttons illustrated',pdf('0d0005d6-e366-4d99-bc5b-5738c94d41b6_Ergonomic-mouse.pdf')],
    ['hub-box','6-in-1 USB hub','Hanging carton','USB hub packaging with product views on both faces',pdf('9abdf9e8-e387-4563-9200-ec62185c4345_-6-in-1-USB-HUB-.pdf')],
    ['stand-box','Laptop stand','Box artwork','Black laptop stand carton and folding panels',pdf('1e1343e4-78d4-4ad7-b3b8-36a1aa44d287_LAPTOP-STAND-.pdf')],
    ['chargexpert','Bestor ChargeXpert','Cable range · 9 sheets','Cable packaging, artwork and cutting guides',pdf('45896af3-f723-425c-bd1e-0d460fd630c6_cables-ctc.pdf'),9],
    ['mouse-box','Basic mouse','Hanging carton','White mouse pack with a black hanging tab and side flaps',pdf('e02ddef1-bffb-41b5-a56c-cffda48493cc_MOUSE-12.pdf')]
  ]],
  ['renders','3D renders','3D product renders','Four studies in surface, scale and reflection, from a plain white background to a sunlit desk.',[
    ['in-environment','USB hub in context','Environment study','USB hub on a desk in sunlight coming through blinds',instagram('p/C7eZtOWh4dX')],
    ['car-charger','Car charger','Environment study','An upright charger on a misty green landscape',pdf('9a37d398-6767-4637-ad62-bd8a36bd3ab1_CAR-CHARGER.pdf')],
    ['hub-7','7-in-1 USB hub','Studio render','Silver hub and curved cable isolated against white',pdf('037e8fd3-4fe1-4d75-af85-6b848b5c42b1_7-in-1-hub.pdf')],
    ['cable','USB cable','Material study','Metallic cable connectors reflected in a dark surface',pdf('9b4454ed-786e-44a2-b6ab-659b89ad6554_CABLE.pdf')]
  ]],
  ['films','AI video','Product films','Two AI-assisted product videos from my Mr Mutant 2.O channel.',[
    ['headset-film','Bestor gaming headphones','AI video','Headphones against a cyan-lit surface',video('M9KfQErEW1A')],
    ['hub-film','6-in-1 USB hub','AI video','Silver USB hub and its connections on a blue backdrop',video('jIMi0nEidn4')]
  ]],
  ['posters','Posters','Posters & visualizers','Unofficial artwork inspired by music. These are personal studies in lettering, imagery and motion.',[
    ['glitch-gabru','Glitch Gabru','Unofficial poster','Handwritten red lettering over a black and white portrait beside a record',instagram('p/Cx29ChShzd2/')],
    ['no-one','No One','SuperManikk · Unofficial','A disc in a transparent sleeve with lime accents',instagram('p/CwCRwtBhPsD/?igshid=MzRlODBiNWFlZA==')],
    ['chehre','Chehre','Gravity · Unofficial','An illustrated portrait in a white jersey with blue brush lettering',instagram('reel/CnLZXt8DsRs/?igshid=MzRlODBiNWFlZA==')],
    ['suneya-main','Suneya Main','Wazir Patar · Unofficial','Two figures facing each other on a black and white hillside',instagram('p/Cv6OmZlSajl/?igshid=MzRlODBiNWFlZA==')],
    ['admirin-you','Admirin’ You','Karan Aujla · Unofficial','A portrait seen through a blue digital visor',instagram('p/Cvt14xbBX1A/?igshid=MzRlODBiNWFlZA==')],
    ['gender','Gender','MC Stan · Unofficial','Red typographic strips overlap in a circle',instagram('reel/CnbPrIvj0bE/?igshid=MzRlODBiNWFlZA==')]
  ]],
  ['music','Music videos','Aagni music videos','Earlier music video work with Aagni. Each title links to its original YouTube release.',[
    ['jeene-do','Jeene Do','Aagni','Blue Jeene Do title artwork',video('ojcNS_2RbLE')],
    ['get-ready','Get Ready to Fight','Aagni','Red lettering over a black and white performance still',video('RNrNlsbfp7A')],
    ['dil-ki-yeh','Dil Ki Yeh Baatein','Aagni','Black and white car scene with a red title',video('tfDZlN0JVZM')],
    ['february','28 Feburary','Aagni · Access may be limited','',video('lODXRoGtFGA')]
  ]],
  ['web','Web','My earlier Figma portfolio','An earlier version of my portfolio, kept here as a record of the design.',[
    ['portfolio','Design portfolio','Figma Sites','Illustration of a turbaned designer at his desk','https://gurzantsingheree.figma.site/']
  ]]
];

const categories={
  packaging:'packaging tech bestor',
  visuals:'visuals tech bestor',
  renders:'3d tech bestor',
  films:'ai tech motion bestor',
  posters:'posters social',
  music:'music motion',
  web:'product'
};
const labels={
  packaging:'Packaging', visuals:'AI product visuals', renders:'3D render', films:'AI product film',
  posters:'Unofficial artwork', music:'Music video', web:'Web design'
};
const pieces=groups.flatMap(([key,,,,rows])=>rows.map(([id,title,note,alt,url,pages=1])=>{
  const reel=url.includes('instagram.com/reel/');
  const player=id==='february'?'':reel?'instagram':url.includes('youtube.com')?'youtube':'';
  const tags=categories[key]+(reel?' motion':'')+(id==='gigamouse'?' campaign':'');
  const poster=pages>1?id+'-2':id;
  const credit=key==='posters'?note.replace('Unofficial poster','Personal work'):key==='music'?'Aagni':key==='web'?'Figma Sites':'Bestor India';
  const caption=key==='posters'?credit+(reel?' visualizer':id==='glitch-gabru'?' · Unofficial poster':' poster'):credit+' · '+labels[key];
  return {id,title:id==='february'?'28 February':title,caption,alt,url,pages,poster,key,tags,player,note};
}));
const pointer='<svg class="arrow up-right" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
const play='<span class="watch-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3.8v16.4a1 1 0 0 0 1.5.86l13-8.2a1 1 0 0 0 0-1.72l-13-8.2A1 1 0 0 0 6 3.8"/></svg></span>';
function tile(p,filmstrip=false){
  const {id,poster,title,caption,note,key,tags,url,player,pages,alt}=p;
  const words=[note,key==='posters'?'music artwork':'',id==='chehre'?'cherhe':'',id==='chargexpert'?'charge expert':'',id==='february'?'28 feburary':'',id==='portfolio'?'website figma':''].join(' ');
  const extra=filmstrip?'screen-card':'project-tile';
  const img='<img src="/folio/thumbs/'+poster+'.webp" loading="lazy" decoding="async" alt="'+alt+'" draggable="false">';
  const controls=player?play:pages>1?'<span class="film-tag">'+pages+' sheets</span>':'';
  const cover=alt?img+controls:'<div class="release-title">28 February<small>Original YouTube link only</small></div>';
  const href='href="'+url+'" '+ext;
  const trigger=alt?' data-preview="'+id+'" data-pages="'+pages+'" data-player="'+player+'" aria-haspopup="dialog"':'';
  const style=alt?' style="--cover:url(/folio/thumbs/'+poster+'.webp)"':'';
  return '<a class="'+extra+' piece" data-piece="'+id+'" data-cats="'+tags+'" data-keywords="'+words+'" '+href+trigger+'>'+
    '<div class="project-stage proof-'+key+'"'+style+'>'+cover+'</div>'+
    '<div class="project-info"><div><h3>'+title+'</h3><p>'+caption+'</p></div><span>'+pointer+'</span></div></a>';
}
const byId=new Map(pieces.map(p=>[p.id,p]));
const viewer='<dialog class="proof" aria-labelledby="proof-name"><div class="proof-top"><div><h2 id="proof-name"></h2><p data-credit></p></div><button type="button" data-dismiss aria-label="Close preview">×</button></div>'+
  '<div class="proof-frame"><img alt=""><div class="proof-player" hidden></div></div><div class="proof-bar"><button data-prev aria-label="Previous artwork">←</button><span aria-live="polite"></span><button data-next aria-label="Next artwork">→</button><button data-zoom aria-pressed="false">Zoom in</button><a '+ext+'></a></div></dialog>';
function bestor(){
  return '<nav class="piece-links" id="archive" aria-label="Bestor work">'+
    groups.slice(0,4).map(([key,name])=>'<a href="#bestor-'+key+'">'+name+' ↓</a>').join('')+'</nav>'+
    groups.slice(0,4).map(([key,,name])=>'<section class="collection" id="bestor-'+key+'"><h2>'+name+'</h2><div class="project-grid">'+pieces.filter(p=>p.key===key).map(p=>tile(p)).join('')+'</div></section>').join('');
}
function films(){
  return '<section class="more-films" aria-labelledby="more-films-title"><div class="section-title"><h3 id="more-films-title">Product films, music videos &amp; reels</h3><div class="strip-controls"><button data-slide="-1" aria-label="Previous videos">←</button><button data-slide="1" aria-label="More videos">→</button></div></div>'+
    '<div class="film-strip">'+pieces.filter(p=>p.player).sort((a,b)=>Number(a.player==='instagram')-Number(b.player==='instagram')).map(p=>tile(p,true)).join('')+'</div></section>';
}
export function portfolio(html){
  const selected=new Set();
  const result=html.replace(/<!-- pieces:([a-z0-9,\-]+) -->/g,(_,names)=>{
    if(names==='viewer')return viewer;
    if(names==='bestor')return bestor();
    if(names==='films')return films();
    const rows=names==='remaining'?pieces.filter(p=>!selected.has(p.id)):names.split(',').map(id=>byId.get(id));
    return rows.map(p=>{if(!p||selected.has(p.id))throw Error('Missing or repeated work in '+names);selected.add(p.id);return tile(p)}).join('\n');
  });
  const size=result.match(/class="project-tile\b/g)?.length;
  return result.replace('<!-- work-count -->',size+' pieces');
}
