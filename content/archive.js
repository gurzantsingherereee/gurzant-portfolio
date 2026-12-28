// Public work only. Rendering these links at build time also keeps the gallery usable without JS.
const pdf = file => 'https://ugc.production.linktr.ee/' + file;
const video = id => 'https://www.youtube.com/watch?v=' + id;
const instagram = path => 'https://www.instagram.com/' + path;
const ext = 'target="_blank" rel="noopener noreferrer"';
const arrow = '<span aria-hidden="true">↗</span>';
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

function card([id, name, note, alt, href, pages=1], category) {
  const platform = href.endsWith('.pdf') ? 'PDF' : href.includes('instagram.com') ? 'Instagram' : href.includes('youtube.com') ? 'YouTube' : 'Figma';
  const label = id === 'february' ? 'Original link' : platform === 'PDF' ? 'Open PDF' : platform;
  const poster = pages > 1 ? id + '-2' : id;
  const dest = 'href="' + href + '" ' + ext;
  const visual = alt ? '<a class="print-art" href="/folio/'+poster+'.webp" data-proof="'+id+'" data-pages="'+pages+'" aria-label="Enlarge '+name+' · '+note+'"><img loading="lazy" decoding="async" src="/folio/thumbs/'+poster+'.webp" alt="'+alt+'"><span aria-hidden="true">＋</span></a>'
    : '<a '+dest+' class="print-art print-missing"><strong>28<br>Feburary</strong><small>Preview unavailable</small></a>';
  return '<article class="print-item" data-piece="'+id+'" data-category="'+category+'">'+visual+
    '<div class="print-meta"><div><h3>'+name+'</h3><p>'+note+'</p></div><a class="print-source" '+dest+' aria-label="'+label+' · '+name+'">'+label+' '+arrow+'</a></div></article>';
}

export function archive(bestor=false) {
  const list=bestor ? groups.slice(0,4) : groups;
  const filters=[['all','All'],...list].map(([k,label])=>'<button type="button" data-shelf="'+k+'" aria-pressed="'+(k==='all')+'">'+label+'</button>').join('');
  const sections=list.map(([k,,title,body,rows])=>'<section class="print-group print-'+k+'" data-chapter="'+k+'"><div class="print-lead"><h2>'+title+'</h2><p>'+body+'</p></div><div class="print-grid">'+rows.map(r=>card(r,k)).join('')+'</div></section>').join('\n');
  return '<div class="print-archive" id="archive">'+
    '<div class="print-controls" hidden><div role="group" aria-label="Choose work type">'+filters+'</div><input type="search" aria-label="Search the archive" placeholder="Search the archive"></div>'+
    '<div class="print-status" role="status"></div><button class="print-reset" hidden>Show all work</button>'+sections+
    '<div class="print-end">'+(bestor?'<a href="/projects/archive/">Posters, films and earlier work '+arrow+'</a>':'<a href="/projects/bestor/">Bestor India case study '+arrow+'</a>')+'<a href="https://linktr.ee/Gurzantsinghere" '+ext+'>My Linktree '+arrow+'</a></div>'+
    '<dialog class="proof" aria-labelledby="proof-name"><div class="proof-top"><h2 id="proof-name"></h2><button type="button" data-dismiss aria-label="Close artwork">×</button></div>'+
    '<div class="proof-frame"><img alt=""></div><div class="proof-bar"><button data-prev aria-label="Previous artwork">←</button><span aria-live="polite"></span><button data-next aria-label="Next artwork">→</button><button data-zoom aria-pressed="false">Zoom in</button><a '+ext+'>Original '+arrow+'</a></div></dialog></div>';
}

