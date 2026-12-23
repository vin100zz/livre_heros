// Scènes nocturnes : un paysage par voie, un motif par type de lieu, éclairés à la lampe.
const DEFS = '<defs><radialGradient id="halo"><stop offset="0" stop-color="#ffe9b8" stop-opacity=".85"/><stop offset=".45" stop-color="#f3cf8a" stop-opacity=".3"/><stop offset="1" stop-color="#f3cf8a" stop-opacity="0"/></radialGradient>'
  + '<linearGradient id="rayon"><stop offset="0" stop-color="#ffedc2" stop-opacity=".8"/><stop offset="1" stop-color="#ffedc2" stop-opacity="0"/></linearGradient><linearGradient id="aube" x1="0" y1=".32" x2="0" y2=".64"><stop offset="0" stop-color="#6d849c"/><stop offset=".6" stop-color="#c9aa9c"/><stop offset="1" stop-color="#eeb486"/></linearGradient></defs>';
const flaque = '<ellipse cx="224" cy="240" rx="150" ry="62" fill="url(#halo)"/>';
const ombre = (rx = 40) => `<ellipse cx="224" cy="263" rx="${rx}" ry="5" fill="#0006"/>`;

// Le héros : capuche, de dos aux trois quarts, faisceau vers la droite
const HEROS = '<path d="M206 229 372 176V292Z" fill="url(#rayon)" opacity=".75"/><ellipse cx="186" cy="265" rx="22" ry="4" fill="#0007"/>'
  + '<path d="M178 234 172 264H181L187 242 194 264H203L197 232Z" fill="#0b1119"/><path d="M174 240C172 214 176 200 187 200 199 200 202 214 201 240Z" fill="#26384a"/><path d="M192 201C200 205 202 216 201 240H194C196 224 196 210 192 201Z" fill="#6d7f8c"/>'
  + '<path d="M176 204C174 186 180 178 188 178 197 178 201 187 198 203Z" fill="#1c2b3a"/><path d="M190 178C198 180 201 188 198 203L194 204C196 194 195 186 190 178Z" fill="#6d7f8c"/>'
  + '<path d="M184 212 200 229 208 227" stroke="#1c2b3a" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M204 224 213 223V232L205 231Z" fill="#c9d2d8"/>';

const cle = '<g transform="rotate(-24 224 236)"><circle cx="196" cy="236" r="15" fill="none" stroke="#c7a867" stroke-width="7"/><path d="M211 236H272M258 236V250M268 236V247" stroke="#c7a867" stroke-width="7"/></g>';
const carte = '<g transform="rotate(-10 224 236)"><rect x="188" y="214" width="72" height="46" rx="5" fill="#e4e8ea"/><path d="M188 219A5 5 0 0 1 193 214H255A5 5 0 0 1 260 219V226H188Z" fill="#3f6d8e"/><rect x="195" y="233" width="17" height="20" fill="#8a979f"/><path d="M219 236H252M219 244H245" stroke="#8a979f" stroke-width="3"/></g>';
const papiers = '<path d="M180 222 240 208 256 252 196 266Z" fill="#b9bfbd"/><path d="M190 214H252V262H190Z" fill="#eceae0"/><path d="M199 225H243M199 233H243M199 241H228" stroke="#7d8683" stroke-width="2.500"/><path d="M199 253 211 246 222 251 240 243" stroke="#a8352c" stroke-width="2.500" fill="none"/>';
const OBJETS = {
  P1: '<path d="M208 210V176" stroke="#11171d" stroke-width="6" stroke-linecap="round"/><rect x="200" y="204" width="44" height="60" rx="6" fill="#2b343c"/><path d="M234 204H238A6 6 0 0 1 244 210V258A6 6 0 0 1 238 264H234Z" fill="#161c22"/><rect x="207" y="211" width="22" height="13" fill="#9fc48b"/><path d="M208 234H228M208 241H228M208 248H228" stroke="#0d1216" stroke-width="3"/><circle cx="236" cy="199" r="4" fill="#d8453a"/>',
  P2: '<g fill="none" stroke="#b98a4c" stroke-width="7"><ellipse cx="224" cy="240" rx="42" ry="20"/><ellipse cx="224" cy="234" rx="38" ry="17"/><ellipse cx="224" cy="228" rx="33" ry="14"/><path d="M262 246Q286 262 300 252"/></g>',
  A1: carte, B3: carte, B1: cle, B2: cle, A2: papiers, C3: papiers,
  A3: '<path d="M196 200 214 194H234L252 200 268 244 254 249 246 226V264H202V226L194 249 180 244Z" fill="#6b7680"/><path d="M234 194 252 200 268 244 254 249 246 226V264H230Z" fill="#49535c"/><path d="M214 194 224 208 234 194M224 208V264" stroke="#272e35" stroke-width="3" fill="none"/>',
  C1: '<path d="M132 262 308 206" stroke="#8a6a44" stroke-width="8" stroke-linecap="round"/><path d="M302 208 328 199M314 204C328 210 326 224 314 224" stroke="#9aa6ae" stroke-width="6" fill="none" stroke-linecap="round"/>',
  C2: '<path d="M246 238 400 190V286Z" fill="url(#rayon)"/><rect x="176" y="229" width="52" height="19" rx="5" fill="#c79a2b"/><path d="M226 226 246 220V257L226 251Z" fill="#2b343c"/>',
};
const barbele = '<path d="M-500 214Q60 234 224 212T950 222M-500 250Q60 230 224 248T950 238" fill="none" stroke="#8c979f" stroke-width="3"/><path d="M112 190V268M336 186V268" stroke="#2b2520" stroke-width="10"/><path d="M150 214l12 14m0-14l-12 14M206 206l12 14m0-14l-12 14M268 202l12 14m0-14l-12 14M170 236l12 14m0-14l-12 14M232 240l12 14m0-14l-12 14M292 238l12 14m0-14l-12 14" stroke="#b9c3ca" stroke-width="3"/>';
const eboulis = '<path d="M140 268 156 236 188 232 200 268ZM206 268 216 214 252 206 276 236 270 268ZM282 268 292 246 316 244 328 268Z" fill="#6b6570"/><path d="M188 232 200 268H178ZM252 206 276 236 270 268H246ZM316 244 328 268H308Z" fill="#3c3843"/><path d="M176 196 188 188 194 200 184 206ZM238 172 250 170 252 182 242 184ZM210 146 218 144 220 152 212 154Z" fill="#6b6570"/>';
const camion = '<rect x="214" y="172" width="134" height="80" fill="#2a343d"/><path d="M160 252V214L176 186H210V252Z" fill="#46535e"/><path d="M168 212 180 192H200V212Z" fill="#c9a35b"/><circle cx="186" cy="204" r="7" fill="#1a2128"/><path d="M178 212C178 206 194 206 194 212Z" fill="#1a2128"/><circle cx="184" cy="254" r="13" fill="#0c1116"/><circle cx="290" cy="254" r="13" fill="#0c1116"/><circle cx="322" cy="254" r="13" fill="#0c1116"/><path d="M160 236 40 206V286Z" fill="#ffedc2" opacity=".22"/><circle cx="161" cy="236" r="6" fill="#fff3d0"/>';
const telephone = '<g transform="rotate(12 224 230)"><rect x="200" y="186" width="46" height="80" rx="7" fill="#161c22"/><rect x="204" y="193" width="38" height="64" fill="#a9c8dc"/><circle cx="223" cy="217" r="9" fill="#4a6b82"/><path d="M208 243C208 228 238 228 238 243Z" fill="#4a6b82"/></g>';

// Le sanatorium : façade à fenêtres noires, une seule allumée
function sanatorium(aube = false, veille = true) {
  let f = '';
  for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) {
    const allumee = veille && r === 1 && c === 6;
    if (c === 4 && r === 2) continue;
    f += `<rect x="${111 + c * 26}" y="${158 + r * 32}" width="14" height="19" fill="${allumee ? '#ffd98a' : aube ? '#5c5560' : '#141d28'}"/>`;
  }
  const m = aube ? ['#d9c5b8', '#a58f8d', '#6f5f68'] : ['#5b6b7a', '#45535f', '#26323d'];
  return `<path d="M100 146H348V264H100Z" fill="${m[0]}"/><path d="M190 128H258V264H190Z" fill="${m[0]}"/><path d="M300 146H348V264H300Z" fill="${m[1]}" opacity=".6"/><path d="M94 140H190V124H258V140H354V148H94Z" fill="${m[2]}"/><path d="M214 224H234V264H214Z" fill="${aube ? '#4b4048' : '#0d141c'}"/>${f}${veille ? '<circle cx="274" cy="199" r="34" fill="url(#halo)"/>' : ''}`;
}

const MOTIFS = {
  route: HEROS,
  carrefour: flaque + ombre(20) + '<path d="M219 168H229V264H219Z" fill="#5d5046"/><path d="M225 168H229V264H225Z" fill="#332b25"/><path d="M212 178H284L296 189 284 200H212Z" fill="#d9d5c5"/><path d="M212 178H222V200H212Z" fill="#b8892f"/><path d="M236 208H166L154 219 166 230H236Z" fill="#b5b1a2"/><path d="M226 208H236V230H226Z" fill="#b8892f"/><path d="M230 189H276M174 219H218" stroke="#4b4a44" stroke-width="3"/>',
  sauvegarde: '<ellipse cx="238" cy="222" rx="130" ry="60" fill="url(#halo)"/><path d="M158 206H292V264H158Z" fill="#2c2a2a"/><path d="M256 206H292V264H256Z" fill="#1a1a1c"/><path d="M144 210 176 166H278L306 210Z" fill="#15181d"/><path d="M256 172V146H270V172Z" fill="#15181d"/><path d="M263 142C250 126 278 116 262 96" stroke="#aeb9c0" stroke-width="7" fill="none" stroke-linecap="round" opacity=".28"/><rect x="214" y="220" width="30" height="24" fill="#ffd98a"/><path d="M229 220V244M214 232H244" stroke="#2c2a2a" stroke-width="3"/><path d="M174 220H198V264H174Z" fill="#141416"/>',
  vie: flaque + ombre(60) + '<rect x="190" y="216" width="70" height="46" rx="6" fill="#a8352c"/><path d="M246 216H254A6 6 0 0 1 260 222V256A6 6 0 0 1 254 262H246Z" fill="#7a221b"/><path d="M212 216V208H238V216" stroke="#7a221b" stroke-width="5" fill="none"/><path d="M225 226V252M212 239H238" stroke="#f0ece2" stroke-width="8"/><rect x="274" y="204" width="20" height="58" rx="4" fill="#5d6f7c"/><path d="M286 204H290A4 4 0 0 1 294 208V258A4 4 0 0 1 290 262H286Z" fill="#3b4a55"/><rect x="273" y="194" width="22" height="14" rx="3" fill="#1b232a"/>',
  force: flaque + '<path d="M140 258 292 208C306 203 312 212 306 220" stroke="#46525c" stroke-width="10" fill="none" stroke-linecap="round"/><path d="M140 255 292 205" stroke="#a4b1ba" stroke-width="2.500"/><path d="M128 266 146 250" stroke="#46525c" stroke-width="13"/>',
  piolet: flaque + '<path d="M150 262 288 198" stroke="#8a6a44" stroke-width="8" stroke-linecap="round"/><path d="M262 172C286 178 300 196 304 226 292 208 280 200 268 196L252 190Z" fill="#a4b1ba"/><path d="M286 184C298 196 303 210 304 226 294 210 286 204 278 200Z" fill="#5a6770"/>',
  mort: '<ellipse cx="224" cy="266" rx="70" ry="8" fill="#0007"/><g transform="rotate(8 200 252)"><path d="M232 252 420 222V282Z" fill="#ffedc2" opacity=".18"/><rect x="168" y="244" width="46" height="16" rx="4" fill="#39444d"/><path d="M212 241 232 236V268L212 263Z" fill="#222a31"/></g><path d="M240 250l10-6M243 258l14 1M238 266l10 7" stroke="#cfd8dd" stroke-width="2.500"/>',
  arrivee: sanatorium(),
};
const futs = (() => {
  let f = '';
  for (const [x, y] of [[104, 176], [160, 176], [232, 176], [288, 176], [76, 218], [132, 218], [260, 218], [316, 218]]) f += `<rect x="${x}" y="${y}" width="50" height="46" rx="4" fill="#2f6690"/><path d="M${x + 36} ${y}H${x + 46}A4 4 0 0 1 ${x + 50} ${y + 4}V${y + 42}A4 4 0 0 1 ${x + 46} ${y + 46}H${x + 36}Z" fill="#1d4465"/><path d="M${x} ${y + 14}H${x + 50}M${x} ${y + 32}H${x + 50}" stroke="#1d4465" stroke-width="3"/><path d="M${x + 20} ${y + 15} ${x + 28} ${y + 23} ${x + 20} ${y + 31} ${x + 12} ${y + 23}Z" fill="#e08a2c"/>`;
  return f + '<ellipse cx="224" cy="270" rx="120" ry="7" fill="#7fb3a2" opacity=".45"/>';
})();
const grille = '<path d="M96-60V290M132-60V290M168-60V290M204-60V290M240-60V290M276-60V290M312-60V290M348-60V290" stroke="#8b97a0" stroke-width="8"/><path d="M80 60H368M80 178H368" stroke="#66727b" stroke-width="10"/>';
const lanterne = '<circle cx="224" cy="226" r="110" fill="url(#halo)"/><ellipse cx="224" cy="268" rx="40" ry="5" fill="#0007"/><path d="M204 198C204 170 244 170 244 198" stroke="#2a333a" stroke-width="4" fill="none"/><path d="M202 198H246L250 208H198Z" fill="#39444d"/><path d="M204 208H244V252H204Z" fill="#ffdf9e"/><path d="M224 218C234 230 232 246 224 246 216 246 214 230 224 218Z" fill="#fff8e2"/><path d="M204 208V252M244 208V252" stroke="#39444d" stroke-width="4"/><path d="M196 252H252V266H196Z" fill="#39444d"/>';
const peniche = '<path d="M78 236H372L350 272H104Z" fill="#1a222a"/><path d="M78 236H372L368 243H82Z" fill="#8a4a36"/><path d="M228 200H336V236H228Z" fill="#33404b"/><path d="M220 194H344V202H220Z" fill="#1a222a"/><circle cx="256" cy="218" r="9" fill="#ffd98a"/><circle cx="256" cy="218" r="40" fill="url(#halo)"/><circle cx="288" cy="218" r="9" fill="#141b22"/><path d="M130 236V176" stroke="#1a222a" stroke-width="5"/>';
const gradins = '<path d="M112 120H336V300H112Z" fill="#53636c"/><path d="M112 120H336V136H112ZM112 164H336V180H112ZM112 208H336V224H112ZM112 252H336V268H112Z" fill="#7b8c95"/><path d="M142 120V300M170 120V300M204 120V300M232 120V300M268 120V300M300 120V300" stroke="#dbe8ec" stroke-width="9" opacity=".6"/><path d="M92 104H122V300H92ZM326 104H356V300H326Z" fill="#36434b"/>';
const somme = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function sapins(graine, base, hauteur, pas, couleur) {
  let d = '', g = graine || 1;
  for (let x = -500; x < 950; x += pas) {
    g = (g * 1103515245 + 12345) >>> 0;
    const h = hauteur * (.65 + (g >>> 16) % 100 / 200), w = h * .2, X = x + (g >>> 8) % 12, y = base + 30;
    d += `M${X} ${(y - h).toFixed()}l${(w * .5).toFixed(1)} ${(h * .3).toFixed(1)}h${(-w * .2).toFixed(1)}l${(w * .5).toFixed(1)} ${(h * .3).toFixed(1)}h${(-w * .2).toFixed(1)}l${(w * .5).toFixed(1)} ${(h * .4).toFixed(1)}h${(-w * 2.2).toFixed(1)}l${(w * .5).toFixed(1)} ${(-h * .4).toFixed(1)}h${(-w * .2).toFixed(1)}l${(w * .5).toFixed(1)} ${(-h * .3).toFixed(1)}h${(-w * .2).toFixed(1)}Z`;
  }
  return `<path d="${d}" fill="${couleur}"/>`;
}

// Lieux fermés : galerie étayée ou couloir de béton. Le parc du sanatorium reprend le décor neutre.
const DEHORS = ['A3-10d', 'A3-11c', 'C3-12c'], BETON = ['C2-12c', 'B3-10a', 'C4-5b', 'C4-6a', 'C4-6c', 'C4-6e', 'C4-7d'], CAVE = ['B2-8d', 'B2-9d'];
const lieuClos = id => DEHORS.includes(id) ? '' : /^A[23]/.test(id) || CAVE.includes(id) ? 'galerie' : /^C3/.test(id) || BETON.includes(id) ? 'beton' : '';
const PARC = ['A4-10d', 'A4-11c', 'B4-12c', 'C4-10d', 'C4-11b', 'C4-12c'];

function interieur(genre) {
  const mine = genre === 'galerie', [mur, fond, noir, sol] = mine ? ['#352d2c', '#1d1819', '#0b090a', '#171213'] : ['#2f3d45', '#1a2429', '#0a0f12', '#131b1f'];
  let cadres = '';
  for (const [x, y, e] of [[-40, -60, 26], [70, 20, 17], [142, 74, 10], [184, 106, 6]]) {
    const l = 448 - x, c = mine ? ['#6b4d36', '#432f22'] : ['#55666f', '#36444b'];
    cadres += `<path d="M${x} ${y}H${l}V${y + e}H${x}Z" fill="${c[0]}"/><path d="M${x + e * .4} ${y + e}H${x + e * 1.4}V${262 + (184 - x) * .32}H${x + e * .4}ZM${l - e * 1.4} ${y + e}H${l - e * .4}V${262 + (184 - x) * .32}H${l - e * 1.4}Z" fill="${c[1]}"/>`;
  }
  return `<path d="M-500-300H950V700H-500Z" fill="${mur}"/><path d="M-40-60H488L264 106V250H184V106Z" fill="${fond}"/><path d="M190 112H258V250H190Z" fill="${noir}"/><path d="M-500 700V330L184 250H264L950 330V700Z" fill="${sol}"/>`
    + (mine ? '<path d="M206 250 120 330M242 250 328 330" stroke="#7d8790" stroke-width="4"/><path d="M196 262H252M180 278H268M158 298H290" stroke="#4a3527" stroke-width="6"/>' : '<path d="M-500 40 190 126M-500 74 190 134" stroke="#50616a" stroke-width="9"/><path d="M224 250V330" stroke="#5c7f8a" stroke-width="26" opacity=".35"/>')
    + cadres + '<circle cx="224" cy="70" r="120" fill="url(#halo)" opacity=".45"/><path d="M224-60V62" stroke="#0a0d10" stroke-width="3"/><circle cx="224" cy="68" r="6" fill="#ffe9b8"/>';
}

function decor(id) {
  const clos = lieuClos(id);
  if (clos) return interieur(clos);
  if (PARC.includes(id)) id = 'N' + id;
  const h = somme(id), v = (n, a) => (h >>> n) % a, x = 60 + v(3, 320), y = 44 + v(7, 34), voie = id[0];
  const lune = `<circle cx="${x}" cy="${y}" r="44" fill="#fff" opacity=".07"/><circle cx="${x}" cy="${y}" r="13" fill="#e9eef0" opacity=".9"/>`;
  const loin = `<path d="M-500 ${190 - v(2, 20)} -300 130 -120 ${184 - v(4, 30)} 40 ${132 - v(6, 40)} 150 ${174 - v(1, 20)} 270 ${112 - v(8, 40)} 400 ${180 - v(9, 30)} 560 124 750 190 950 150V420H-500Z" fill="var(--mont)" opacity=".55"/>`;
  const sol = '<path d="M-500 258Q224 236 950 258V700H-500Z" fill="var(--sol)"/>';
  if (voie === 'A') return lune + loin + `<path d="M-500 236-380 196-300 222-190 176-90 232-20 ${190 - v(5, 30)} 46 214 98 ${178 - v(3, 30)} 150 226 236 234 300 ${206 - v(6, 24)} 348 ${166 - v(2, 30)} 392 204 470 178 560 228 680 184 800 232 950 200V420H-500Z" fill="var(--mont)"/>` + sol;
  if (voie === 'B') return lune + sapins(h, 222, 130, 26, 'var(--loin)') + sapins(h >>> 3, 236, 190, 58 + v(4, 14), 'var(--mont)') + sol;
  if (voie === 'C') return lune + loin + sapins(h, 196, 56, 22, 'var(--mont)')
    + '<path d="M-500 218H950V700H-500Z" fill="var(--eau)"/>' + `<path d="M${x - 22} 228h44M${x - 14} 236h34M${x - 26} 245h30" stroke="#e9eef0" stroke-width="2.500" opacity=".5"/>`
    + `<g fill="#dfe9ec"><ellipse cx="${v(2, 300)}" cy="206" rx="330" ry="17" opacity=".16"/><ellipse cx="${200 + v(5, 300)}" cy="222" rx="280" ry="12" opacity=".2"/><ellipse cx="${v(8, 400) - 200}" cy="186" rx="300" ry="14" opacity=".1"/></g>`
    + '<path d="M-500 264Q224 242 950 264V700H-500Z" fill="var(--sol)"/><path d="M34 280Q36 220 28 190M48 280Q48 230 56 204M62 280Q60 236 68 214M398 280Q398 226 406 196M412 280Q414 232 424 212M384 280Q384 240 378 222" stroke="var(--sol)" stroke-width="4" fill="none"/>';
  return lune + loin + sapins(h, 224, 84, 24, 'var(--mont)') + sol;
}
const cadre = (dessin, plus = '', vue = '0 0 448 300') => `<svg viewBox="${vue}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${DEFS}${dessin}${plus}</svg>`;

// Scènes sur mesure
const barrage = '<path d="M-500 264H950V320H-500Z" fill="#1b232c"/><path d="M-10 288H40M90 288H140M190 288H240M290 288H340M390 288H440" stroke="#aab4ba" stroke-width="3" opacity=".5"/>'
  + '<path d="M262 222V268M388 222V268" stroke="#3a444d" stroke-width="7"/><rect x="246" y="214" width="160" height="20" fill="#e6e3da"/><path d="M256 214H280L268 234H246V231ZM304 214H328L316 234H292ZM352 214H376L364 234H340ZM400 214H406V224L400 234H388Z" fill="#a8352c"/><circle cx="262" cy="208" r="6" fill="#ffb347"/><circle cx="262" cy="208" r="26" fill="url(#halo)"/>'
  + '<path d="M176 246 330 222V290Z" fill="url(#rayon)"/><path d="M36 262V244L58 238 76 218H128L150 238 174 243V262Z" fill="#33414e"/><path d="M80 236 90 223H104V236ZM110 236V223H125L139 236Z" fill="#7d919e"/><circle cx="68" cy="263" r="11" fill="#0b1015"/><circle cx="146" cy="263" r="11" fill="#0b1015"/><circle cx="173" cy="248" r="5" fill="#fff3d0"/><rect x="36" y="246" width="5" height="8" fill="#d8453a"/>';
const porte = '<path d="M-500-200H950V700H-500Z" fill="#141c25"/><path d="M-500 250H950V700H-500Z" fill="#0c1219"/><path d="M150 258 108 320H340L298 258Z" fill="#ffd98a" opacity=".45"/><rect x="142" y="42" width="164" height="212" fill="#0b1118"/><rect x="152" y="52" width="144" height="200" fill="#33424f"/><path d="M168 70H280V138H168ZM168 156H280V236H168Z" fill="none" stroke="#24303b" stroke-width="5"/><rect x="152" y="250" width="144" height="6" fill="#ffe3a3"/><text x="224" y="118" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="44" fill="#d8c9a0">14</text><circle cx="282" cy="150" r="6" fill="#c7a867"/>';

const PRECIS = {
  'A2-1c': lanterne, 'A3-1c': lanterne, 'C3-1c': lanterne, 'C2-1c': peniche, 'A2-7b': futs, 'A2-9c': futs, 'A2-10d': grille, 'A2-11c': grille,
  'B2-11c': camion, 'B3-7d': camion, 'B4-5e': camion, 'C2-5c': flaque + ombre(52) + OBJETS.C1, 'C4-3d': gradins, 'C4-9b': gradins,
  'B3-11c': MOTIFS.arrivee, ...Object.fromEntries(PARC.map(id => [id, sanatorium(false, false)])),
};

export function sceneDe(n) {
  if (n.type === 'depart') return cadre(decor(n.id), barrage);
  if (n.id === 'F-1c') return cadre('', porte);
  if (n.type === 'arrivee') return cadre('<path d="M-500-200H950V420H-500Z" fill="url(#aube)"/><circle cx="66" cy="196" r="24" fill="#fff0cf"/><circle cx="66" cy="196" r="110" fill="url(#halo)"/><path d="M-500 210-300 160-120 214 40 178 150 216 300 160 420 206 560 164 750 212 950 180V420H-500Z" fill="#8f7078"/>', sapins(77, 226, 60, 24, '#4c4450') + sanatorium(true) + '<path d="M-500 262Q224 250 950 262V700H-500Z" fill="#2f2c36"/>');
  if (PRECIS[n.id]) return cadre(decor(n.id), PRECIS[n.id]);
  const code = n.effet?.objet;
  const motif = n.sauvegarde ? MOTIFS.sauvegarde : code ? flaque + ombre(52) + OBJETS[code]
    : n.effet?.marque ? (n.effet.marque === 'M1' ? camion : flaque + telephone)
    : n.effet?.force ? (n.voie === 'A' ? MOTIFS.piolet : MOTIFS.force)
    : n.type === 'bonus' ? MOTIFS.vie : n.type === 'malus' ? (n.voie === 'A' ? eboulis : barbele)
    : n.type === 'mort' ? MOTIFS.mort : n.liens.length > 1 && !lieuClos(n.id) ? MOTIFS.carrefour : MOTIFS.route;
  return cadre(decor(n.id), motif);
}

// Un homme en veste grise, cadré à la taille. 1 : bonnet et lampe ; 2 : casquette et matraque ; 3 : long manteau, à contre-jour des phares.
export function sceneCombat(id, niveau, proche = false) {
  const chef = niveau === 3, agent = niveau === 2, L = [0, 58, 68, 66][niveau];
  const [clair, sombre, trait] = chef ? ['#2b313a', '#171b21', '#0d1014'] : ['#626d77', '#3d4650', '#23292f'];
  const g = 224 - L, d = 224 + L;
  const homme = (chef ? '<circle cx="112" cy="214" r="86" fill="url(#halo)"/><circle cx="336" cy="214" r="86" fill="url(#halo)"/><circle cx="112" cy="214" r="13" fill="#fff6dc"/><circle cx="336" cy="214" r="13" fill="#fff6dc"/>' : '')
    + (agent ? `<path d="M${g - 6} 262 ${g - 34} 330" stroke="#0d1115" stroke-width="10" stroke-linecap="round"/>` : '')
    // bras, buste
    + `<path d="M${g + 12} 152C${g - 10} 160 ${g - 14} 200 ${g - 14} 268L${g + 10} 270 ${g + 24} 190Z" fill="${clair}"/><path d="M${d - 12} 152C${d + 10} 160 ${d + 14} 200 ${d + 14} 268L${d - 10} 270 ${d - 24} 190Z" fill="${sombre}"/>`
    + `<path d="M204 134 ${g + 10} 152C${g + 4} 200 ${g + 12} 250 ${g + 6} 340H${d - 6}C${d - 12} 250 ${d - 4} 200 ${d - 10} 152L244 134Z" fill="${clair}"/><path d="M230 136 244 134 ${d - 10} 152C${d - 4} 200 ${d - 12} 250 ${d - 6} 340H232Z" fill="${sombre}"/>`
    // cou, tête : le visage reste dans l'ombre
    + '<path d="M210 112H238V142L224 152 210 142Z" fill="#5a463c"/><path d="M200 88C199 58 249 58 248 88 248 112 236 128 224 128 212 128 200 112 200 88Z" fill="#a08170"/><path d="M228 66C244 68 248 78 248 88 248 112 236 128 224 128 234 112 236 88 228 66Z" fill="#66503f"/>'
    + '<path d="M204 86Q213 80 221 86L220 93Q212 95 205 92ZM228 86Q236 80 245 86L244 92Q236 95 229 93Z" fill="#2a1f1a"/><path d="M225 90 221 104H228" stroke="#5a4335" stroke-width="2.500" fill="none"/><path d="M214 114H234" stroke="#40302a" stroke-width="3" stroke-linecap="round"/>'
    // col, fermeture
    + `<path d="M204 134 ${chef ? '196 118 214 146 224 164 234 146 252 118' : '200 126 224 152 248 126'} 244 134 ${chef ? '262 156 224 196 186 156' : '254 148 224 166 194 148'}Z" fill="${trait}"/><path d="M224 160V340" stroke="${trait}" stroke-width="3"/>`
    + (chef ? '<path d="M199 88C196 50 252 48 249 88 246 74 238 70 224 70 210 70 202 74 199 88Z" fill="#8b9096"/><path d="M247 92Q256 104 246 134" stroke="#0d1014" stroke-width="2.500" fill="none"/>'
      : agent ? '<path d="M199 78C198 48 250 48 249 78Z" fill="#1c2329"/><path d="M196 78Q224 68 252 78L254 86Q224 76 194 86Z" fill="#0e1317"/>'
      : '<path d="M199 80C196 46 252 46 249 80Z" fill="#27313a"/><path d="M197 72H251V83H197Z" fill="#35414c"/>')
    + (chef ? '' : `<path d="M${g + 14} 206H${d - 14}V213H${g + 14}Z" fill="#c6d0d4" opacity=".75"/><rect x="242" y="176" width="16" height="24" rx="2" fill="#11161b"/><path d="M255 177V160" stroke="#11161b" stroke-width="3"/>`)
    // mains
    + `<circle cx="${g - 2}" cy="272" r="11" fill="${chef ? '#0d1014' : '#8a6e5f'}"/><circle cx="${d + 2}" cy="272" r="11" fill="${chef ? '#0d1014' : '#66503f'}"/>`
    + (niveau === 1 ? `<circle cx="${d + 4}" cy="262" r="62" fill="url(#halo)"/><circle cx="${d + 4}" cy="262" r="10" fill="#fff6dc"/>` : '');
  return cadre(decor(id), homme, proche ? '64 30 320 270' : undefined);
}

export const sceneAccueil = () => `<svg viewBox="0 0 448 620" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${DEFS}`
  + '<circle cx="356" cy="196" r="60" fill="#fff" opacity=".06"/><circle cx="356" cy="196" r="17" fill="#e9eef0" opacity=".9"/>'
  + '<path d="M-600 330-340 210-170 310-30 240 70 306 190 236 262 268 330 240 470 330 640 230 820 310 1050 240V900H-600Z" fill="var(--mont)" opacity=".5"/>'
  + '<path d="M-600 420Q-60 360 90 336T360 336 1050 420V900H-600Z" fill="var(--mont)"/>'
  + '<g transform="translate(85 196) scale(.62 .54)">' + sanatorium() + '</g>'
  + '<g transform="translate(0 176)">' + sapins(9, 226, 90, 25, '#16232f') + '<path d="M-600 254H1050V700H-600Z" fill="#16232f"/></g><g transform="translate(0 262)">' + sapins(5, 236, 150, 46, '#0f1a24') + '</g>'
  + '<path d="M-600 500Q224 470 1050 500V900H-600Z" fill="var(--sol)"/><path d="M130 900C170 640 236 560 214 486L230 486C262 560 262 640 318 900Z" fill="#26333f"/>'
  + '<g transform="translate(-65 178) scale(1.5)">' + HEROS + '</g></svg>';
