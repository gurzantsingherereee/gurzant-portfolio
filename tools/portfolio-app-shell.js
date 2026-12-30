// Domain-agnostic, installable website metadata. Static iOS home-screen icon
// cannot animate; the installed app uses the existing identity intro on launch.
// No service worker or cache: AIR remains on the current deployed version.
export const APP_HEAD = '<link rel="manifest" href="/manifest.webmanifest">\n<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">\n<meta name="apple-mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-title" content="Gurzant">\n<meta name="apple-mobile-web-app-status-bar-style" content="default">\n';

// The original normal-site loader retained its timing and storage key.
// Installed mode is independently session-gated, bounded to 880ms rather than
// waiting for heavy resources. A suspended iOS app need not replay on resume.
export const IDENTITY_BOOT = "(function(){var d=document.documentElement;try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var app=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(app){try{if(sessionStorage.getItem('gurzant-app-intro-v1'))return;sessionStorage.setItem('gurzant-app-intro-v1','1')}catch(e){}d.classList.add('gs-intro','gs-app-intro');setTimeout(function(){d.classList.add('gs-intro-done');setTimeout(function(){d.classList.remove('gs-intro','gs-intro-done','gs-app-intro')},180)},700);return}if(sessionStorage.getItem('gurzant-intro-v1'))return;sessionStorage.setItem('gurzant-intro-v1','1');d.classList.add('gs-intro');var start=performance.now(),ended=false;function leave(){if(ended)return;ended=true;setTimeout(function(){d.classList.add('gs-intro-done');setTimeout(function(){d.classList.remove('gs-intro','gs-intro-done')},250)},Math.max(0,1050-(performance.now()-start)))}window.addEventListener('load',leave,{once:true});setTimeout(leave,1800)}catch(e){d.classList.remove('gs-intro','gs-intro-done','gs-app-intro')}})();";

export function addPortfolioAppShell(html) {
  return html.replace('</head>',APP_HEAD+'<script>'+IDENTITY_BOOT+'</script></head>');
}
