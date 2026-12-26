// Original scenes of Duncan, drawn as plain shapes. paint.mjs turns them into brushwork.
const defs = `<defs>
<radialGradient id="coat" cx=".38" cy=".25" r=".9"><stop offset="0" stop-color="#5b5250"/><stop offset=".35" stop-color="#322a29"/><stop offset="1" stop-color="#130e0e"/></radialGradient>
<radialGradient id="tan" cx=".45" cy=".3" r=".85"><stop offset="0" stop-color="#d9914a"/><stop offset=".6" stop-color="#b4652a"/><stop offset="1" stop-color="#7d3f18"/></radialGradient>
<radialGradient id="iris"><stop offset="0" stop-color="#2a130a"/><stop offset=".5" stop-color="#4a2512"/><stop offset="1" stop-color="#8a4f25"/></radialGradient>
<linearGradient id="sky" x2="0" y2="1"><stop offset="0" stop-color="#8fc0d8"/><stop offset="1" stop-color="#f6ecc8"/></linearGradient>
<linearGradient id="lawn" x2="0" y2="1"><stop offset="0" stop-color="#b9c465"/><stop offset="1" stop-color="#4f7a34"/></linearGradient>
<linearGradient id="night" x2="0" y2="1"><stop offset="0" stop-color="#1d3157"/><stop offset="1" stop-color="#5d7b9c"/></linearGradient>
<filter id="b3"><feGaussianBlur stdDeviation="3"/></filter><filter id="b8"><feGaussianBlur stdDeviation="8"/></filter><filter id="b20"><feGaussianBlur stdDeviation="20"/></filter></defs>`;

const eye = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="14" fill="#0b0707"/><circle cx="${x}" cy="${y}" r="11.5" fill="url(#iris)"/><circle cx="${x}" cy="${y + 1}" r="6.5" fill="#080505"/><circle cx="${x - 4}" cy="${y - 5}" r="3.6" fill="#fffdf4"/>`;

// Centered on 0,0; about 230 wide.
export const head = ({ tilt = 0, leash = false } = {}) => `<g transform="rotate(${tilt})">
<path d="M-62-88C-92-104-122-92-132-58c-9 34-8 74 8 92 14 12 30 0 38-26 8-28 14-62 24-96z" fill="#1c1514"/>
<path d="M62-88C92-104 122-92 132-58c9 34 8 74-8 92-14 12-30 0-38-26-8-28-14-62-24-96z" fill="#120d0d"/>
<path d="M-112-60c-8 26-9 52-1 74" stroke="#5a4f4d" stroke-width="9" fill="none" filter="url(#b3)"/>
<path d="M0-108c-62 0-98 34-100 88-2 40 16 70 42 92 18 15 36 22 58 22s40-7 58-22c26-22 44-52 42-92-2-54-38-88-100-88z" fill="url(#coat)"/>
<ellipse cx="-34" cy="-76" rx="38" ry="14" fill="#8b8385" opacity=".55" filter="url(#b8)" transform="rotate(-14 -34 -76)"/>
<path d="M-94 14c4 30 20 50 44 58l12-46c-20-8-38-14-56-12zM94 14c-4 30-20 50-44 58L38 26c20-8 38-14 56-12z" fill="url(#tan)" filter="url(#b3)"/>
<path d="M0 6c-40 0-62 20-62 48 0 30 28 50 62 50s62-20 62-50C62 26 40 6 0 6z" fill="url(#tan)"/>
<path d="M-22-20C-20 8-26 18-28 30h56C26 18 20 8 22-20z" fill="#231b1a" filter="url(#b3)"/>
<ellipse cx="-30" cy="58" rx="22" ry="15" fill="#eeb06b" opacity=".6" filter="url(#b8)"/>
<ellipse cx="-42" cy="-44" rx="15" ry="10" fill="#c97a36" transform="rotate(-14 -42 -44)"/><ellipse cx="42" cy="-44" rx="15" ry="10" fill="#b4652a" transform="rotate(14 42 -44)"/>
${eye(-43, -14)}${eye(43, -14)}
<path d="M-60-24q16-13 34-1M60-24q-16-13-34-1" stroke="#0b0707" stroke-width="5" fill="none"/>
<path d="M-26 22c8-8 44-8 52 0 5 8-9 27-26 29-17-2-31-21-26-29z" fill="#0c0909"/><ellipse cx="-7" cy="25" rx="12" ry="4" fill="#8f8a92"/>
<path d="M0 50v18M-40 70c12 12 30 12 40-2 10 14 28 14 40 2" stroke="#2a1109" stroke-width="5" fill="none" stroke-linecap="round"/>
${leash ? '<path d="M-58 76C-20 92 20 92 58 76" stroke="#a02d22" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M56 77c34 20 44 80 30 150-8 40-40 60-78 62" stroke="#a02d22" stroke-width="11" fill="none" stroke-linecap="round"/><path d="M-56 77c-34 14-40 62-22 92 14 18 34 4 28-20-4-24-10-48 0-66" stroke="#8c241c" stroke-width="10" fill="none"/>'
    : '<path d="M-13 78h26v14c0 20-26 20-26 0z" fill="#d9777a"/><path d="M0 78v18" stroke="#b4555c" stroke-width="3"/>'}</g>`;

const sitting = (opt = {}) => `<ellipse cx="20" cy="258" rx="215" ry="26" fill="#1d2410" opacity=".55" filter="url(#b8)"/>
<path d="M-92 40C-150 90-168 190-140 246h280c28-56 10-156-48-206z" fill="url(#coat)"/>
<ellipse cx="-122" cy="196" rx="54" ry="62" fill="url(#coat)"/><ellipse cx="122" cy="196" rx="54" ry="62" fill="#1a1313"/>
<ellipse cx="-134" cy="248" rx="50" ry="20" fill="url(#tan)"/><ellipse cx="134" cy="248" rx="50" ry="20" fill="url(#tan)"/>
<path d="M-84 90c-8 60-6 120-2 160h70c2-50 4-110 0-160z" fill="url(#coat)"/><path d="M84 90c8 60 6 120 2 160H16c-2-50-4-110 0-160z" fill="#1b1414"/>
<path d="M-84 186c-1 24 0 46 0 62h66c1-20 2-42 2-60-20-12-48-14-68-2zM84 186c1 24 0 46 0 62H18c-1-20-2-42-2-60 20-12 48-14 68-2z" fill="url(#tan)"/>
<ellipse cx="-54" cy="250" rx="44" ry="20" fill="url(#tan)"/><ellipse cx="54" cy="250" rx="44" ry="20" fill="url(#tan)"/>
<path d="M-66 246v14m20-14v16M42 246v16m22-16v14" stroke="#5a2b10" stroke-width="4"/>
<path d="M-70 100c18 34 40 44 62 34-2-22-6-32-14-40zM70 100c-18 34-40 44-62 34 2-22 6-32 14-40z" fill="url(#tan)"/>
<path d="M-128 120c-14 36-14 70-6 92" stroke="#7c7476" stroke-width="12" opacity=".6" fill="none" filter="url(#b8)"/>
<path d="M-78 82C-40 112 40 112 78 82" stroke="#a02d22" stroke-width="17" fill="none"/><circle cx="0" cy="112" r="13" fill="#e2b544"/>
<g transform="translate(0,-10)">${head(opt)}</g>`;

const curled = `<ellipse cx="0" cy="96" rx="330" ry="36" fill="#1c100c" opacity=".6" filter="url(#b8)"/>
<path d="M-230 70C-220-10-160-62-60-60 0-58 40-70 100-86 200-104 276-40 274 34c0 48-34 70-92 72H-190c-40 0-44-16-40-36z" fill="url(#coat)"/>
<path d="M-120-36C-60-44 20-36 90-62 150-80 200-70 226-40" stroke="#938b93" stroke-width="20" opacity=".55" fill="none" filter="url(#b8)"/>
<path d="M92-40c-40 40-44 96-6 130M-16-40c10 40 6 90-14 130" stroke="#0b0707" stroke-width="10" opacity=".6" fill="none" filter="url(#b3)"/>
<ellipse cx="168" cy="98" rx="74" ry="21" fill="url(#tan)"/>
<path d="M262 40c40 10 40 60-20 66" stroke="#1c1514" stroke-width="24" fill="none" stroke-linecap="round"/>
<g transform="translate(-150,38)"><path d="M-110 40c0-70 50-112 118-108 60 4 98 44 96 92-2 40-40 56-90 58-70 4-124 0-124-42z" fill="url(#coat)"/>
<path d="M-108 36c-30 6-48 22-46 38 2 18 40 20 86 16 30-2 46-18 40-38-8-24-44-26-80-16z" fill="url(#tan)"/>
<path d="M-150 56c-8 10-6 24 8 26 14 0 22-12 18-24-6-8-18-10-26-2z" fill="#0c0909"/><path d="M-130 80c24 8 50 6 70-6" stroke="#3b190b" stroke-width="5" fill="none"/>
<ellipse cx="-50" cy="-22" rx="14" ry="9" fill="#c97a36" transform="rotate(-24 -50 -22)"/><path d="M-62 4q16 14 34 2" stroke="#050303" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M-62-2q16 10 34 0" stroke="#6b5a55" stroke-width="3" fill="none"/>
<path d="M22-58c46 0 74 30 72 78-2 34-22 56-42 48-22-10-40-60-52-94-6-18 4-32 22-32z" fill="#171010"/><path d="M36-46c30 6 44 30 44 62" stroke="#6d6467" stroke-width="9" fill="none" filter="url(#b3)"/></g>
<ellipse cx="-96" cy="104" rx="70" ry="19" fill="url(#tan)"/><path d="M-140 100v12m18-14v15" stroke="#5a2b10" stroke-width="4"/>`;

let seed = 11;
const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const many = (n, f) => Array.from({ length: n }, f).join('');
const pickOf = (a) => a[Math.floor(r() * a.length)];
const flowers = (x0, x1, y0, y1, n, cols) => many(n, () => `<circle cx="${x0 + r() * (x1 - x0)}" cy="${y0 + r() * (y1 - y0)}" r="${7 + r() * 9}" fill="${pickOf(cols)}"/>`);
const leaves = (x0, x1, y0, y1, n, cols) => many(n, () => `<ellipse cx="${x0 + r() * (x1 - x0)}" cy="${y0 + r() * (y1 - y0)}" rx="${18 + r() * 34}" ry="${12 + r() * 20}" fill="${pickOf(cols)}" opacity=".85"/>`);
const G = ['#5d8a3c', '#3f6b30', '#7ca44a', '#2f5528', '#a3b95a'];

const garden = `<rect width="1200" height="640" fill="url(#sky)"/>
<g filter="url(#b8)"><ellipse cx="260" cy="90" rx="150" ry="34" fill="#fff8e6"/><ellipse cx="860" cy="70" rx="190" ry="30" fill="#fff8e6"/></g>
${leaves(-20, 380, 60, 300, 90, G)}${leaves(840, 1220, 90, 310, 80, G)}${leaves(300, 900, 210, 320, 70, ['#8fae62', '#a9bf74', '#789a52'])}
<path d="M0 300h1200v26H0z" fill="#e9e0c6"/>${many(21, () => '').replace(/^/, '')}${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 60 + 6} 400V262l20-24 20 24v138z" fill="${i % 2 ? '#fbf5e2' : '#e8dec2'}"/>`).join('')}
<rect y="372" width="1200" height="268" fill="url(#lawn)"/>
<ellipse cx="600" cy="560" rx="470" ry="70" fill="#d3d472" opacity=".6" filter="url(#b20)"/>
${leaves(-10, 260, 350, 430, 34, G)}${leaves(940, 1210, 350, 430, 34, G)}
${flowers(0, 270, 320, 420, 34, ['#c8423b', '#e58a94', '#f3e3c0', '#d9643a'])}${flowers(930, 1200, 320, 420, 34, ['#e0b23c', '#f5e9c4', '#7d6db0', '#d57f97'])}`;

const hall = `<rect width="1200" height="640" fill="#d9b978"/>
${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 75} 0h34v440h-34z" fill="#cfa862" opacity=".7"/><circle cx="${i * 75 + 54}" cy="${90 + (i % 2) * 70}" r="9" fill="#a3512f" opacity=".7"/><circle cx="${i * 75 + 54}" cy="${250 + (i % 2) * 70}" r="9" fill="#6e7f45" opacity=".8"/>`).join('')}
<rect y="430" width="1200" height="26" fill="#f1e4c4"/><rect y="456" width="1200" height="184" fill="#8f5429"/>
${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${470 + i * 32}h1200" stroke="#6f3d1c" stroke-width="4"/>`).join('')}
<path d="M690 0h330v470H690z" fill="#f1e4c4"/><path d="M716 0h278v462H716z" fill="url(#sky)"/>
<path d="M716 250h278v212H716z" fill="url(#lawn)"/>${(seed = 5, leaves(722, 986, 130, 260, 36, G))}${flowers(730, 980, 270, 320, 18, ['#c8423b', '#f3e3c0', '#e0b23c'])}
<path d="M820 462c10-90 20-140 34-200h20c10 60 30 120 50 200z" fill="#e8d7a8"/>
<path d="M994 0h150v520l-150-56z" fill="#3f6048"/><path d="M1016 40h104v170h-104zM1016 250h104v210l-104-34z" fill="#527a5b"/><circle cx="1010" cy="262" r="12" fill="#e2b544"/>
<path d="M716 462h278l-170 178H330z" fill="#f4d98d" opacity=".55" filter="url(#b8)"/>
<path d="M120 60h210v160H120z" fill="#7a4a22"/><path d="M138 78h174v124H138z" fill="#8fb0a8"/><path d="M138 160q80-50 174 0v42H138z" fill="#6e8a45"/>`;

const nightRoom = `<rect width="1200" height="640" fill="#384a55"/>
${Array.from({ length: 17 }, (_, i) => `<path d="M${i * 75} 0h30v430h-30z" fill="#40545f"/>`).join('')}
<path d="M740 30h320v320H740z" fill="#c9bfa4"/><path d="M762 52h276v276H762z" fill="url(#night)"/><circle cx="960" cy="124" r="36" fill="#fbf1c9"/><circle cx="960" cy="124" r="66" fill="#fbf1c9" opacity=".25" filter="url(#b8)"/>
<path d="M762 270q70-50 140-10t136-20v88H762z" fill="#1f3a3a"/><path d="M892 52h14v276h-14zM762 184h276v12H762z" fill="#c9bfa4"/>
<path d="M690 10c60 20 70 190 40 370h-60c-20-130-10-290 20-370zM1110 10c-60 20-70 190-40 370h60c20-130 10-290-20-370z" fill="#8c3b30"/>
<rect y="424" width="1200" height="216" fill="#573522"/>${Array.from({ length: 6 }, (_, i) => `<path d="M0 ${446 + i * 36}h1200" stroke="#432616" stroke-width="4"/>`).join('')}
<ellipse cx="590" cy="556" rx="500" ry="78" fill="#7d2f2a"/><ellipse cx="590" cy="552" rx="452" ry="62" fill="#b9904f"/><ellipse cx="590" cy="550" rx="424" ry="54" fill="#36524f"/>
<path d="M150 200h70l24 90H126z" fill="#f3cf7c"/><path d="M178 290h14v150h-14z" fill="#6b4523"/><ellipse cx="185" cy="280" rx="240" ry="210" fill="#ffcf73" opacity=".32" filter="url(#b20)"/>`;

const wrap = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${defs}${body}</svg>`;
// focus = where fine detail matters: x, y, radius
export const scenes = {
  calm: { w: 1200, h: 640, focus: [600, 235, 160], svg: wrap(1200, 640, `${garden}<g transform="translate(600,290) scale(1.18)">${sitting()}</g>`) },
  now: { w: 1200, h: 640, focus: [470, 235, 175], svg: wrap(1200, 640, `${hall}<g transform="translate(470,290) scale(1.18)">${sitting({ tilt: 9, leash: true })}</g>`) },
  sleep: { w: 1200, h: 640, focus: [430, 480, 170], svg: wrap(1200, 640, `${nightRoom}<g transform="translate(610,440) scale(1.12)">${curled}</g><rect width="1200" height="640" fill="#1b2b4a" opacity=".12"/>`) },
  portrait: { w: 640, h: 640, focus: [320, 330, 250], svg: wrap(640, 640, `<rect width="640" height="640" fill="#e3bd6a"/><circle cx="230" cy="200" r="300" fill="#f6dfa0" filter="url(#b20)"/><path d="M110 640c10-130 90-190 210-190s200 60 210 190z" fill="url(#coat)"/><path d="M190 508c70 46 190 46 260 0" stroke="#a02d22" stroke-width="34" fill="none"/><circle cx="320" cy="546" r="24" fill="#e2b544"/><g transform="translate(320,318) scale(2)">${head()}</g>`) },
};
