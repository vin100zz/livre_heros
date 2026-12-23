// Joue des milliers de quêtes sur l'appli construite, pour mesurer la difficulté, l'heure d'arrivée et les fins.
// Usage : npm run construire, puis node combat/simuler.mjs [quêtes par voie]
import { readFileSync } from 'node:fs';
import { REGLES, STYLES, nouveauHeros, nouveauCombat, lancer, prevoir, jouerTour, heureTexte } from '../dist/regles.js';
import * as M from '../dist/moteur.js';
import { varianteDe } from '../dist/enquete.js';

const lire = f => JSON.parse(readFileSync(new URL('../dist/' + f, import.meta.url), 'utf8'));
const map = lire('map.json'), { enquete } = lire('textes.json'), N = M.indexer(map);
const QUETES = +process.argv[2] || 1500;

// Hasard reproductible, pour comparer deux réglages
let graine = 12345;
const alea = () => { graine = (graine + 0x6D2B79F5) | 0; let t = Math.imul(graine ^ (graine >>> 15), 1 | graine); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

const PLACES = [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]];
const TIRAGES = [];
for (let a = 1; a <= 6; a++) for (let b = a; b <= 6; b++) for (let c = b; c <= 6; c++)
  TIRAGES.push({ des: [a, b, c], p: (a === b && b === c ? 1 : a === b || b === c ? 3 : 6) / 216 });

// Le meilleur échange du tour : finir le combat, sinon infliger plus qu'on ne subit
function meilleur(h, c, des) {
  let v = -Infinity, choix;
  for (const pl of PLACES) {
    const p = prevoir(h, c, des[pl[0]], des[pl[1]]), subit = (p.subit + p.subitMax) / 2;
    const s = p.fatal ? 100 - subit : Math.min(p.inflige, c.vie) - 1.1 * subit - (p.subitMax >= h.vie ? 50 : 0);
    if (s > v) { v = s; choix = pl; }
  }
  return { v, choix };
}
const JOUEURS = {
  attentif: { dort: 14, placer(h, c, des) {
    const m = meilleur(h, c, des);
    return c.relances && m.v < 50 && TIRAGES.reduce((s, t) => s + t.p * meilleur(h, c, t.des).v, 0) > m.v + 1 ? null : m.choix;
  } },
  // Joueur pressé : plus gros dé en attaque, le suivant en défense, ni relance ni repos
  'pressé': { dort: 0, placer: (h, c, des) => [0, 1, 2].sort((a, b) => des[b] - des[a]).slice(0, 2) },
};

function combattre(heros, ennemi, joueur) {
  let c = nouveauCombat(ennemi, heros, alea), h = heros, tours = 0;
  for (;;) {
    let des = lancer(alea), choix = joueur.placer(h, c, des);
    if (!choix) { c = { ...c, relances: 0 }; des = lancer(alea); choix = joueur.placer(h, c, des); }
    const t = jouerTour(h, c, des[choix[0]], des[choix[1]], alea); h = t.heros; c = t.combat; tours++;
    if (t.issue) return { vie: h.vie, tours, gagne: t.issue === 'victoire' };
  }
}

function quete(voie, joueur) {
  let e = M.nouvelleQuete(N, map.depart), repos = 0; const parChapitre = [0, 0, 0, 0, 0];
  while (e.phase !== 'fin') {
    if (e.phase === 'recit') {
      if (e.heros.vie <= joueur.dort && M.peutDormir(N, e) && M.avance(N, e) > 25) { e = M.dormir(N, e); repos++; continue; }
      let c = M.choixPossibles(N, e).filter(x => x.ouvert && x.risque !== 'mort');
      if (e.noeud === 'P-3c') c = c.filter(x => x.cible.voie === voie);
      e = M.choisir(N, e, c[Math.floor(alea() * c.length)].vers);
    } else if (e.phase === 'rencontre') e = M.engager(N, e, alea);
    else if (e.phase === 'combat') {
      const choix = joueur.placer(e.heros, e.combat, e.combat.des);
      e = choix ? M.frapper(M.placer(M.placer(e, choix[0]), choix[1]), alea) : M.relancer(e, alea);
    } else { parChapitre[N[e.noeud].chapitre[1]]++; e = M.reprendre(e); }
  }
  return { ...e.stats, vie: e.heros.vie, force: e.heros.force, heure: e.heure, repos, parChapitre, fin: varianteDe(e, enquete).fin };
}

const pc = x => `${(100 * x).toFixed(0)} %`.padStart(5), dec = x => x.toFixed(1).padStart(4);
for (const [nom, joueur] of Object.entries(JOUEURS)) {
  console.log(`\n=== Joueur ${nom} ===\nUn combat isolé, 12 de vie et 1 de force : victoires, vie perdue, tours`);
  for (const niveau of [1, 2, 3]) console.log(`niveau ${niveau}  ` + [null, ...Object.keys(STYLES)].map(style => {
    const r = Array.from({ length: 1000 }, () => combattre({ ...nouveauHeros(), vie: 12, force: 1 }, { niveau, style }, joueur)), g = r.filter(x => x.gagne);
    return `${style ?? 'simple'} ${(g.length / 10).toFixed(0)}% ${(g.reduce((s, x) => s + 12 - x.vie, 0) / g.length).toFixed(1)} ${(r.reduce((s, x) => s + x.tours, 0) / 1000).toFixed(1)}`;
  }).join(' | '));
  for (const v of 'ABC') {
    const q = Array.from({ length: QUETES }, () => quete(v, joueur)), m = f => q.reduce((s, x) => s + f(x), 0) / q.length;
    const h = q.map(x => x.heure).sort((a, b) => a - b), fins = {};
    q.forEach(x => fins[x.fin] = (fins[x.fin] ?? 0) + 1 / q.length);
    console.log(`voie ${v} : sans défaite ${pc(m(x => !x.defaites))}, défaites ${dec(m(x => x.defaites))} (${[1, 2, 3, 4].map(c => m(x => x.parChapitre[c]).toFixed(2)).join(' ')}), combats ${dec(m(x => x.combats))}, vie finale ${dec(m(x => x.vie))}, force ${dec(m(x => x.force))}, repos ${dec(m(x => x.repos))}`
      + `\n   arrivée ${[.1, .5, .9].map(p => heureTexte(h[Math.floor(p * h.length)])).join(', ')}, après l'aube ${pc(m(x => x.heure >= REGLES.temps.aube))} ; ${Object.entries(fins).sort((a, b) => b[1] - a[1]).map(([f, x]) => `${f} ${(100 * x).toFixed(0)}%`).join(', ')}`);
  }
}
