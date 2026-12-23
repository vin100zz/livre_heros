// Joue des milliers de quêtes sur map/map.json pour mesurer la difficulté.
// Usage : node combat/simuler.mjs [quêtes par voie]
import { readFileSync } from 'node:fs';
import { REGLES, nouveauHeros, nouveauCombat, lancer, prevoir, jouerTour, appliquerEffet, seReposer, lienOuvert } from './regles.mjs';

const map = JSON.parse(readFileSync(new URL('../map/map.json', import.meta.url), 'utf8'));
const N = Object.fromEntries(map.noeuds.map(n => [n.id, n]));
const QUETES = +process.argv[2] || 4000;

// Hasard reproductible, pour comparer deux réglages
let graine = 12345;
const alea = () => { graine = (graine + 0x6D2B79F5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const PLACES = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]];
const TIRAGES = [];
for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) for (let c = b; c <= 6; c++)
  TIRAGES.push({ des: [a, b, c], p: (a === b && b === c ? 1 : a === b || b === c ? 3 : 6) / 216 });

// Bon joueur : placement optimal, calculé exactement (gagner d'abord, garder sa vie ensuite)
const tables = {};
function table(niveau, force) {
  const k = `${niveau}/${force}`; if (tables[k]) return tables[k];
  const e = REGLES.ennemis[niveau], VM = REGLES.vieMax;
  const V = [0, 1].map(() => Array.from({ length: VM + 1 }, () => new Float64Array(e.vie + 1)));
  const val = (h, m, r) => m <= 0 ? VM + h : h <= 0 ? 0 : V[r][h][m];
  const meilleur = (h, m, r, annonce, des) => {
    let best = -1, choix;
    for (const [i, j] of PLACES) {
      const p = prevoir(force, { armure: e.armure, annonce }, des[i], des[j]);
      const m2 = m - p.inflige, v = val(m2 <= 0 ? h : h - p.subit, m2, r);
      if (v > best) { best = v; choix = [des[i], des[j]]; }
    }
    return { v: best, choix };
  };
  const moyenne = (h, m, r, annonce) => TIRAGES.reduce((s, t) => s + t.p * meilleur(h, m, r, annonce, t.des).v, 0);
  for (let r = 0; r <= 1; r++) for (let tour = 0; tour < 25; tour++) {
    let ecart = 0;
    for (let h = 1; h <= VM; h++) for (let m = 1; m <= e.vie; m++) {
      let s = 0;
      for (const a of e.attaques) {
        const relance = r ? moyenne(h, m, 0, a) : -1;
        for (const t of TIRAGES) s += t.p * Math.max(relance, meilleur(h, m, r, a, t.des).v);
      }
      s /= e.attaques.length;
      ecart = Math.max(ecart, Math.abs(s - V[r][h][m])); V[r][h][m] = s;
    }
    if (ecart < 1e-3) break;
  }
  return tables[k] = { meilleur, moyenne };
}

const JOUEURS = {
  'bon joueur': (h, c, des) => {
    const t = table(c.niveau, h.force), r = c.relances;
    const m = t.meilleur(h.vie, c.vie, r, c.annonce, des);
    return r && t.moyenne(h.vie, c.vie, 0, c.annonce) > m.v ? null : m.choix;
  },
  // Joueur pressé : plus gros dé en attaque, le suivant en défense, jamais de relance
  'joueur pressé': (h, c, des) => [...des].sort((a, b) => b - a).slice(0, 2),
};

function combattre(heros, niveau, joueur) {
  let c = nouveauCombat(niveau, alea), h = heros, tours = 0;
  for (;;) {
    let des = lancer(alea), choix = joueur(h, c, des);
    if (!choix) { c = { ...c, relances: c.relances - 1 }; des = lancer(alea); choix = joueur(h, c, des); }
    const t = jouerTour(h, c, ...choix, alea); h = t.heros; c = t.combat; tours++;
    if (t.issue) return { heros: h, tours, gagne: t.issue === 'victoire' };
  }
}

function quete(voie, joueur) {
  let n = N[map.depart], h = nouveauHeros(), sauve = null, defaites = 0, combats = 0;
  const parChapitre = {};
  while (n.type !== 'arrivee') {
    if (n.sauvegarde && sauve?.n !== n) { h = seReposer(h); sauve = { n, h }; }
    if (n.type === 'combat') {
      const r = combattre(h, n.niveau, joueur); combats++; h = r.heros;
      if (!r.gagne) { defaites++; parChapitre[n.chapitre[1]] = (parChapitre[n.chapitre[1]] ?? 0) + 1; ({ n, h } = sauve); }
    } else h = appliquerEffet(h, n.effet);
    const ok = n.liens.filter(l => l.risque !== 'mort' && lienOuvert(l, h));
    n = N[n.id === 'P-3c' ? `${voie}1-1c` : ok[Math.floor(alea() * ok.length)].vers];
  }
  return { defaites, combats, vie: h.vie, force: h.force, parChapitre };
}

const pc = x => `${(100 * x).toFixed(0)} %`.padStart(6), dec = x => x.toFixed(1).padStart(5);
for (const [nom, joueur] of Object.entries(JOUEURS)) {
  console.log(`\n=== ${nom} ===`);
  console.log('Un combat isolé      victoire   vie perdue   tours');
  for (const niveau of [1, 2, 3]) for (const [vie, force] of [[REGLES.vieMax, 0], [REGLES.repos, 0], [REGLES.repos, 2]]) {
    const r = Array.from({ length: 4000 }, () => combattre({ ...nouveauHeros(), vie, force }, niveau, joueur));
    const g = r.filter(x => x.gagne);
    console.log(`niv. ${niveau}, vie ${String(vie).padStart(2)}, force ${force}  ${pc(g.length / r.length)}     ${dec(g.reduce((s, x) => s + vie - x.heros.vie, 0) / g.length)}      ${dec(r.reduce((s, x) => s + x.tours, 0) / r.length)}`);
  }
  console.log('Quête complète   sans défaite   défaites   combats   vie finale   force   défaites par chapitre 1 à 4');
  for (const v of ['A', 'B', 'C']) {
    const q = Array.from({ length: QUETES }, () => quete(v, joueur)), m = f => q.reduce((s, x) => s + f(x), 0) / q.length;
    console.log(`voie ${v}            ${pc(q.filter(x => !x.defaites).length / q.length)}       ${dec(m(x => x.defaites))}      ${dec(m(x => x.combats))}     ${dec(m(x => x.vie))}      ${dec(m(x => x.force))}   ${[1, 2, 3, 4].map(c => m(x => x.parChapitre[c] ?? 0).toFixed(2)).join('  ')}`);
  }
}
