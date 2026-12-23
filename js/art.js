// وێنە کێشراوەکان بۆ ئەو خواردنانەی هێشتا وێنەیان نییە، و بۆ لاپەڕە بەتاڵەکان.
const C = { olive: '#7d8752', deep: '#4d552c', leaf: '#97a266', cream: '#fff9ec', shade: '#efe2c8', rose: '#c9786d', blush: '#eec7bf', honey: '#e2b563', crust: '#cf9a55', brown: '#93613d' };

const plate = `<ellipse cx="80" cy="96" rx="58" ry="8" fill="${C.deep}" opacity=".12"/><ellipse cx="80" cy="84" rx="60" ry="15" fill="${C.cream}"/><ellipse cx="80" cy="82" rx="46" ry="10" fill="${C.shade}"/>`;
const swirl = (x, y, r) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${C.crust}"/><circle cx="${x - r * 0.08}" cy="${y - r * 0.1}" r="${r * 0.88}" fill="${C.honey}"/>` +
  `<path d="M${x} ${y}c${r * 0.3}-${r * 0.35} ${r * 0.62} ${r * 0.18} ${r * 0.2} ${r * 0.42}s-${r * 0.88}-${r * 0.1}-${r * 0.6}-${r * 0.6} ${r * 1.1}-${r * 0.42} ${r * 1.1} ${r * 0.24}" fill="none" stroke="${C.brown}" stroke-width="${r * 0.17}" stroke-linecap="round"/>`;
const steam = `<path d="M62 30c-6-7 6-10 0-18M80 27c-6-7 6-10 0-18M98 30c-6-7 6-10 0-18" fill="none" stroke="${C.cream}" stroke-width="4" stroke-linecap="round"/>`;

const DRAW = {
  daily: `<ellipse cx="80" cy="104" rx="52" ry="7" fill="${C.deep}" opacity=".12"/>${steam}
    <path d="M34 54h92v28a20 20 0 0 1-20 20H54a20 20 0 0 1-20-20z" fill="${C.olive}"/><path d="M104 54h22v28a20 20 0 0 1-20 20h-10c6-10 8-28 8-48z" fill="${C.deep}" opacity=".35"/>
    <path d="M22 60h14v9H28a6 6 0 0 1-6-6zM138 60h-14v9h8a6 6 0 0 0 6-6z" fill="${C.deep}"/>
    <path d="M36 50c4-9 22-14 44-14s40 5 44 14z" fill="${C.leaf}"/><rect x="30" y="49" width="100" height="7" rx="3.5" fill="${C.deep}"/><circle cx="80" cy="33" r="5.5" fill="${C.rose}"/>`,
  sweet: `${plate}${swirl(54, 68, 17)}${swirl(106, 68, 17)}${swirl(80, 74, 18)}${swirl(68, 44, 16)}${swirl(95, 45, 16)}`,
  dough: `<ellipse cx="74" cy="100" rx="56" ry="7" fill="${C.deep}" opacity=".12"/><circle cx="72" cy="62" r="40" fill="${C.crust}"/><circle cx="71" cy="60" r="36" fill="${C.honey}"/>
    <g fill="none" stroke="${C.crust}" stroke-width="3.4" stroke-linecap="round"><path d="M50 42l42 38M42 56l38 34M64 32l40 36"/><path d="M92 40L50 80M100 54L64 90M78 30L40 66"/></g>
    <g transform="rotate(-38 118 62)"><rect x="78" y="54" width="80" height="16" rx="8" fill="${C.cream}"/><rect x="78" y="62" width="80" height="8" rx="4" fill="${C.shade}"/><rect x="66" y="58" width="14" height="8" rx="4" fill="${C.rose}"/><rect x="156" y="58" width="14" height="8" rx="4" fill="${C.rose}"/></g>`,
  guest: `${plate}<path d="M32 82c4-28 24-44 48-44s44 16 48 44c-20 9-76 9-96 0z" fill="${C.cream}"/><path d="M96 41c18 6 29 21 32 41-12 5-28 7-44 7 14-10 18-28 12-48z" fill="${C.shade}"/>
    <g fill="${C.honey}"><ellipse cx="60" cy="60" rx="6" ry="3.4" transform="rotate(-30 60 60)"/><ellipse cx="88" cy="52" rx="6" ry="3.4" transform="rotate(24 88 52)"/><ellipse cx="102" cy="70" rx="6" ry="3.4" transform="rotate(-20 102 70)"/><ellipse cx="74" cy="76" rx="6" ry="3.4" transform="rotate(12 74 76)"/></g>
    <g fill="${C.brown}"><circle cx="74" cy="54" r="3.6"/><circle cx="92" cy="64" r="3.6"/><circle cx="54" cy="74" r="3.6"/><circle cx="112" cy="78" r="3.6"/></g>
    <g fill="${C.olive}"><circle cx="68" cy="68" r="3.4"/><circle cx="84" cy="66" r="3.4"/><circle cx="100" cy="56" r="3.4"/><circle cx="46" cy="80" r="3.4"/><circle cx="90" cy="80" r="3.4"/></g>
    <path d="M80 38c-8-6-8-16-2-22 6 4 8 14 2 22zM82 38c0-9 6-15 15-15 0 8-6 15-15 15z" fill="${C.leaf}"/>`,
  salad: `<ellipse cx="80" cy="104" rx="46" ry="7" fill="${C.deep}" opacity=".12"/>
    <path d="M40 58c-8-16 2-30 16-30 4-12 22-14 28-3 12-8 26 0 26 12 12 0 16 12 10 21z" fill="${C.leaf}"/><path d="M58 56c-2-12 2-20 8-26M92 56c4-10 4-18 2-26" stroke="${C.olive}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="62" cy="50" r="12" fill="${C.rose}"/><circle cx="62" cy="50" r="7.5" fill="${C.blush}"/><circle cx="98" cy="50" r="12" fill="${C.olive}"/><circle cx="98" cy="50" r="9" fill="${C.cream}"/><g fill="${C.leaf}"><circle cx="95" cy="47" r="1.7"/><circle cx="101" cy="48" r="1.7"/><circle cx="98" cy="54" r="1.7"/></g><circle cx="80" cy="46" r="9" fill="${C.rose}"/>
    <path d="M28 56h104c0 28-20 46-52 46S28 84 28 56z" fill="${C.cream}"/><path d="M132 56c0 28-20 46-52 46-6 0-10-.6-15-1.700 30-4 45-20 48-44.300z" fill="${C.shade}"/><path d="M36 70c4 0 4 5 8 5s4-5 8-5 4 5 8 5 4-5 8-5 4 5 8 5 4-5 8-5 4 5 8 5 4-5 8-5 4 5 8 5 4-5 8-5 4 5 8 5" fill="none" stroke="${C.rose}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`,
  other: `<ellipse cx="80" cy="104" rx="48" ry="6" fill="${C.deep}" opacity=".12"/><circle cx="80" cy="60" r="42" fill="${C.cream}"/><circle cx="80" cy="60" r="29" fill="${C.shade}"/><path d="M80 78c-14-9-19-16-19-23a10 10 0 0 1 19-4 10 10 0 0 1 19 4c0 7-5 14-19 23z" fill="${C.rose}"/>
    <path d="M20 26v18a8 8 0 0 0 5 7v43a3.500 3.500 0 0 0 7 0V51a8 8 0 0 0 5-7V26M28.500 26v18" fill="none" stroke="${C.olive}" stroke-width="4" stroke-linecap="round"/><path d="M134 26c8 2 11 12 11 22 0 7-4 11-8 12v34a3.500 3.500 0 0 1-7 0V29a3 3 0 0 1 4-3z" fill="${C.olive}"/>`,
  basket: `<ellipse cx="80" cy="106" rx="50" ry="6" fill="${C.deep}" opacity=".12"/><path d="M52 50c0-40 56-40 56 0" fill="none" stroke="${C.brown}" stroke-width="6" stroke-linecap="round"/><circle cx="60" cy="48" r="13" fill="${C.rose}"/><path d="M82 52c-10-14-2-30 4-34 8 8 10 24 0 34z" fill="${C.leaf}"/><circle cx="102" cy="49" r="12" fill="${C.honey}"/><path d="M30 52h100l-9 42a10 10 0 0 1-10 8H49a10 10 0 0 1-10-8z" fill="${C.crust}"/><path d="M34 66h92M37 80h86M58 54l4 46M80 54v46M102 54l-4 46" stroke="${C.brown}" stroke-width="3" opacity=".45"/>`,
  jar: `<ellipse cx="80" cy="106" rx="50" ry="6" fill="${C.deep}" opacity=".12"/><g><rect x="32" y="42" width="40" height="60" rx="9" fill="${C.cream}"/><path d="M32 66h40v27a9 9 0 0 1-9 9H41a9 9 0 0 1-9-9z" fill="${C.honey}"/><rect x="35" y="32" width="34" height="12" rx="4" fill="${C.olive}"/></g><g><rect x="84" y="30" width="44" height="72" rx="10" fill="${C.cream}"/><path d="M84 84h44v8a10 10 0 0 1-10 10H94a10 10 0 0 1-10-10z" fill="${C.rose}"/><rect x="88" y="19" width="36" height="13" rx="4" fill="${C.olive}"/></g>`,
  party: `<ellipse cx="80" cy="104" rx="52" ry="7" fill="${C.deep}" opacity=".12"/><path d="M14 22c40 22 92 22 132 0" fill="none" stroke="${C.olive}" stroke-width="3"/><path d="M30 29l16 6-11 14zM62 37h17l-8 16zM96 36l17-4-4 17z" fill="${C.rose}"/><path d="M46 35l16 2-9 15zM79 38l17-2-7 16zM113 32l16-6-3 17z" fill="${C.honey}"/><path d="M48 66h64v32a5 5 0 0 1-5 5H53a5 5 0 0 1-5-5z" fill="${C.cream}"/><path d="M48 66h64v9c-5 7-11 7-16 0-5 7-11 7-16 0-5 7-11 7-16 0-5 7-11 7-16 0z" fill="${C.blush}"/><rect x="77" y="56" width="6" height="12" rx="2" fill="${C.olive}"/>`,
  letter: `<ellipse cx="80" cy="104" rx="46" ry="6" fill="${C.deep}" opacity=".12"/><rect x="40" y="16" width="76" height="86" rx="8" fill="${C.cream}"/><path d="M40 24a8 8 0 0 1 8-8h8v86h-8a8 8 0 0 1-8-8z" fill="${C.rose}"/><path d="M68 40h36M68 54h36M68 68h22" stroke="${C.shade}" stroke-width="5" stroke-linecap="round"/><path d="M96 88l28-30 9 8-28 30-12 4z" fill="${C.honey}"/>`,
  bell: `<ellipse cx="80" cy="106" rx="40" ry="6" fill="${C.deep}" opacity=".12"/><path d="M80 18c22 0 32 16 32 36 0 18 6 24 10 30H38c4-6 10-12 10-30 0-20 10-36 32-36z" fill="${C.honey}"/><path d="M96 23c11 6 16 18 16 31 0 18 6 24 10 30H92c8-16 10-42 4-61z" fill="${C.crust}"/><rect x="34" y="82" width="92" height="9" rx="4.500" fill="${C.brown}"/><circle cx="80" cy="97" r="7" fill="${C.rose}"/><circle cx="80" cy="15" r="5" fill="${C.brown}"/>`,
};

/** وێنەیەکی کێشراو؛ name یەکێکە لە پۆلەکانی خواردن یان basket, jar, party, letter, bell. */
export function art(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 160 120');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'art');
  svg.innerHTML = DRAW[name] ?? DRAW.other;
  return svg;
}
