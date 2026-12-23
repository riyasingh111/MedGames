/* Medindia Brain Games: shared artwork (Nuri, game thumbnails, matchsticks). Pure SVG strings, no image files needed. */
(function(){
'use strict';
const MBG = window.MBG = window.MBG || {};
const A = MBG.art = {};

/* Brand palette used inside artwork (game-world colors, theme independent) */
const C = A.C = {
  red:'#FF4D5E', orange:'#FF8A1F', yellow:'#FFC93C', green:'#2BC46B', teal:'#14C2B3', blue:'#3D8BFF',
  indigo:'#5B5BF0', purple:'#9B5CF6', pink:'#FF5CA8', brown:'#A0673A', white:'#FFFFFF', ink:'#1B2547', cream:'#FFF6E5'
};
A.ballColors = ['#FF4D5E','#3D8BFF','#2BC46B','#FFC93C','#9B5CF6','#FF8A1F','#14C2B3','#FF5CA8','#8B5A2B','#6B7A99','#B8E04A','#1F3D99'];
A.ballShapes = ['●','■','▲','★','◆','✚','♥','✿','◐','▼','✦','◼'];

let uid = 0;
const id = p => p + (++uid);

/* Glossy ball as SVG group */
A.ball = (cx, cy, r, color, gid) => {
  const g = gid || id('b');
  return `<defs><radialGradient id="${g}" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity="1"/></radialGradient></defs>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${g})"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="${Math.max(1,r*.08)}"/>`;
};

/* ---------- Nuri the neuron ---------- */
A.nuri = (opts = {}) => {
  const mood = opts.mood || 'happy';
  const g = id('nu');
  return `<svg class="nuri-svg" viewBox="0 0 140 140" data-mood="${mood}" aria-hidden="true">${opts.static ? `<style>.m,.nu-zzz{display:none}.m-${mood}{display:inline}</style>` : ''}
  <defs>
    <radialGradient id="${g}b" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#FF9DC0"/><stop offset=".55" stop-color="#FF5C93"/><stop offset="1" stop-color="#E23A78"/></radialGradient>
    <linearGradient id="${g}d" x1="0" x2="1"><stop offset="0" stop-color="#FF7BA8"/><stop offset="1" stop-color="#FF4F88"/></linearGradient>
  </defs>
  <g class="nu-dend" stroke="url(#${g}d)" stroke-width="8" stroke-linecap="round" fill="none">
    <path d="M48 46 C34 32 30 20 20 14"/><path d="M92 46 C106 30 112 22 124 18"/><path d="M38 76 C24 78 14 86 8 98"/>
    <path d="M102 78 C116 82 124 92 130 104"/><path d="M70 34 C68 22 72 12 78 4"/>
  </g>
  <g class="nu-arm"><path d="M100 80 C112 72 118 62 122 52" stroke="url(#${g}d)" stroke-width="8" stroke-linecap="round" fill="none"/><circle cx="123" cy="49" r="7" fill="#FF5C93"/></g>
  <path d="M78 110 C84 122 96 128 112 132" stroke="url(#${g}d)" stroke-width="7" stroke-linecap="round" fill="none"/>
  <g fill="#FF5C93"><circle cx="20" cy="14" r="7"/><circle cx="124" cy="18" r="7"/><circle cx="8" cy="98" r="7"/><circle cx="130" cy="104" r="7"/><circle cx="78" cy="4" r="6"/><circle cx="114" cy="133" r="5"/></g>
  <circle cx="70" cy="74" r="38" fill="url(#${g}b)"/>
  <ellipse cx="55" cy="54" rx="13" ry="7" fill="#fff" opacity=".45" transform="rotate(-20 55 54)"/>
  <circle cx="48" cy="84" r="6.5" fill="#FFB3CB"/><circle cx="92" cy="84" r="6.5" fill="#FFB3CB"/>
  <g class="nu-eyes">
    <ellipse cx="57" cy="70" rx="8.5" ry="10" fill="#fff"/><ellipse cx="83" cy="70" rx="8.5" ry="10" fill="#fff"/>
    <circle class="nu-pupil" cx="58.5" cy="72" r="5" fill="#2A1030"/><circle class="nu-pupil" cx="84.5" cy="72" r="5" fill="#2A1030"/>
    <circle cx="60.5" cy="69.5" r="1.8" fill="#fff"/><circle cx="86.5" cy="69.5" r="1.8" fill="#fff"/>
  </g>
  <g class="nu-mouths" stroke="#2A1030" stroke-width="3.5" stroke-linecap="round" fill="none">
    <path class="m m-happy" d="M58 88 Q70 101 82 88"/>
    <ellipse class="m m-wow" cx="70" cy="93" rx="6" ry="7.5" fill="#2A1030" stroke="none"/>
    <path class="m m-think" d="M61 93 L80 90"/>
    <path class="m m-oops" d="M60 96 Q70 86 80 96"/>
    <g class="m m-talk"><ellipse class="talk-a" cx="70" cy="92" rx="8" ry="6" fill="#7A1E3E" stroke="#2A1030"/><path d="M64 95 Q70 98 76 95" stroke="#FF8FB3" stroke-width="3"/></g>
    <path class="m m-sleep" d="M58 92 Q70 96 82 92"/>
  </g>
  <g class="nu-zzz" fill="#5B5BF0" font-family="'Saira Condensed', sans-serif" font-weight="700"><text x="104" y="40" font-size="14">z</text><text x="114" y="28" font-size="18">Z</text></g>
</svg>`;
};

/* ---------- Matchstick helpers (seven-segment) ---------- */
/* Segment geometry for a digit cell of width w, height 2w, origin x,y. Returns [x1,y1,x2,y2] */
A.SEG = {0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
A.segLine = (s, x, y, w) => {
  const p = w * 0.08, h = w;
  switch (s) {
    case 'a': return [x+p, y, x+w-p, y];
    case 'b': return [x+w, y+p, x+w, y+h-p];
    case 'c': return [x+w, y+h+p, x+w, y+2*h-p];
    case 'd': return [x+p, y+2*h, x+w-p, y+2*h];
    case 'e': return [x, y+h+p, x, y+2*h-p];
    case 'f': return [x, y+p, x, y+h-p];
    case 'g': return [x+p, y+h, x+w-p, y+h];
  }
};
A.stick = (x1, y1, x2, y2, t, cls = '', attrs = '') => {
  t = t || 6;
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
  return `<g class="stick ${cls}" transform="translate(${x1} ${y1}) rotate(${ang})" ${attrs}>
    <rect x="0" y="${-t/2}" width="${len}" height="${t}" rx="${t/2}" fill="#E8B36A" stroke="#B47A35" stroke-width="1.2"/>
    <ellipse cx="${len - t*0.6}" cy="0" rx="${t*0.95}" ry="${t*0.75}" fill="#E5322D" stroke="#A31F1B" stroke-width="1"/>
  </g>`;
};
A.stickDigit = (d, x, y, w, t) => A.SEG[d].split('').map(s => { const L = A.segLine(s, x, y, w); return A.stick(L[0], L[1], L[2], L[3], t); }).join('');

/* ---------- Cover art: rendered 3D scenes (tools/brain-games/covers) ---------- */
A.cover = (gid, wide) => (document.body.dataset.root || '/') + 'games/brain-games/images/covers/' + gid + (wide ? '-wide' : '') + '.webp?v=5';
A.thumb = gid => `<img class="thumb-svg" src="${A.cover(gid)}" width="800" height="600" alt="" loading="lazy" decoding="async">`;
})();
