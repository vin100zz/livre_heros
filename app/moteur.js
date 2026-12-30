// Moteur de quête : état simple (sérialisable en JSON) et fonctions pures, sans affichage.
import { REGLES, nouveauHeros, nouveauCombat, lancer, jouerTour, aguerrir, appliquerEffet, seReposer, lienOuvert } from './regles.js';

export const VERSION = 2;
const T = REGLES.temps;
export const indexer = map => Object.fromEntries(map.noeuds.map(n => [n.id, n]));

// phase : recit | rencontre | combat | defaite | mort | fin
// note  : ce qui vient d'arriver au héros, pour l'affichage
// heure : minutes écoulées depuis 21 h 40. deja : pages parcourues avant une défaite, plus rapides à refaire
// battu : { nœud : défaites contre cet ennemi } depuis le dernier abri
export function nouvelleQuete(N, depart) {
  return entrer(N, {
    version: VERSION, heure: 0, deja: [], battu: {}, noeud: null, phase: 'recit', heros: nouveauHeros(), trace: [],
    sauve: null, combat: null, note: null, stats: { combats: 0, defaites: 0 },
  }, depart);
}

function entrer(N, etat, id) {
  const n = N[id], avant = etat.heros;
  const cout = !etat.noeud || n.type === 'arrivee' ? 0 : etat.deja.includes(id) ? T.connu : T.pas;
  const e = { ...etat, heure: etat.heure + cout, noeud: id, trace: [...etat.trace, id], phase: 'recit', combat: null, note: null };
  if (n.sauvegarde) {
    e.heros = seReposer(avant);
    e.note = { type: 'sauvegarde', vie: e.heros.vie - avant.vie };
    e.deja = []; e.battu = {};
    e.sauve = { noeud: id, heros: e.heros, etapes: e.trace.length };
  } else if (n.type === 'combat') e.phase = 'rencontre';
  else if (n.type === 'mort') e.phase = 'mort';
  else if (n.type === 'arrivee') e.phase = 'fin';
  else if (n.effet) {
    e.heros = appliquerEffet(avant, n.effet);
    e.note = { type: n.type, ...n.effet, vie: e.heros.vie - avant.vie, force: e.heros.force - avant.force };
  }
  return e;
}

export const choixPossibles = (N, etat) => N[etat.noeud].liens
  .map(l => ({ ...l, cible: N[l.vers], ouvert: lienOuvert(l, etat.heros) }))
  .sort((a, b) => 'PABCF'.indexOf(a.cible.chapitre[0]) - 'PABCF'.indexOf(b.cible.chapitre[0]) || a.cible.pos.col - b.cible.pos.col);

export function choisir(N, etat, vers) {
  const c = etat.phase === 'recit' && choixPossibles(N, etat).find(l => l.vers === vers);
  return c && c.ouvert ? entrer(N, etat, vers) : etat;
}

// Dans un abri, on peut échanger du temps contre de la vie. Ce repos reste acquis en cas de défaite.
export const peutDormir = (N, etat) => etat.phase === 'recit' && !!N[etat.noeud].sauvegarde && etat.heros.vie < REGLES.vieMax;
export function dormir(N, etat) {
  if (!peutDormir(N, etat)) return etat;
  const heros = { ...etat.heros, vie: Math.min(REGLES.vieMax, etat.heros.vie + T.vieRepos) };
  return { ...etat, heros, heure: etat.heure + T.repos, sauve: { ...etat.sauve, heros }, note: { type: 'sommeil', vie: heros.vie - etat.heros.vie } };
}

// --- Le temps qui reste
const longueurs = new WeakMap();
function pagesRestantes(N, id) {
  if (!longueurs.has(N)) longueurs.set(N, {});
  const memo = longueurs.get(N), n = N[id];
  return memo[id] ??= n.type === 'mort' ? -Infinity : Math.max(0, ...n.liens.map(l => pagesRestantes(N, l.vers) + (N[l.vers].type === 'arrivee' ? 0 : 1)));
}
// Avance sur l'aube, en minutes, en marchant sans se battre jusqu'au bout. Négative : il faudra courir.
export const avance = (N, etat) => T.aube - etat.heure - T.pas * Math.max(0, pagesRestantes(N, etat.noeud));

// --- Combat
const enCombat = (etat, f) => etat.phase === 'combat' ? { ...etat, combat: { ...etat.combat, ...f(etat.combat) } } : etat;
const VIDE = [null, null];

export function engager(N, etat, alea) {
  if (etat.phase !== 'rencontre') return etat;
  return {
    ...etat, phase: 'combat', stats: { ...etat.stats, combats: etat.stats.combats + 1 },
    combat: { ...nouveauCombat(N[etat.noeud], etat.heros, alea, etat.battu[etat.noeud]), des: lancer(alea), places: VIDE, tours: 0, bilan: null },
  };
}
export const placer = (etat, de, cible) => enCombat(etat, c => {
  const libre = cible ?? c.places.indexOf(null);
  return c.places[libre] !== null || !Number.isInteger(de) || !c.des[de] || c.places.includes(de) ? {} : { places: c.places.map((p, i) => i === libre ? de : p) };
});
export const retirer = (etat, place) => enCombat(etat, c => ({ places: c.places.map((p, i) => i === place ? null : p) }));
export const echanger = etat => enCombat(etat, c => ({ places: [c.places[1], c.places[0]] }));
export const relancer = (etat, alea) => enCombat(etat, c => c.relances ? { relances: c.relances - 1, des: lancer(alea), places: VIDE } : {});

export function frapper(etat, alea) {
  const c = etat.combat;
  if (etat.phase !== 'combat' || c.places.includes(null)) return etat;
  const t = jouerTour(etat.heros, c, c.des[c.places[0]], c.des[c.places[1]], alea);
  const tours = c.tours + 1;
  const combat = { ...t.combat, des: lancer(alea), places: VIDE, tours, bilan: t.bilan };
  const heure = etat.heure + T.tour;
  if (t.issue === 'victoire') {
    const heros = aguerrir(t.heros, c.niveau);
    return { ...etat, heure, heros, combat: null, phase: 'recit', note: { type: 'victoire', tours, force: heros.force - t.heros.force } };
  }
  if (t.issue === 'defaite') return { ...etat, heure, heros: t.heros, combat, phase: 'defaite', stats: { ...etat.stats, defaites: etat.stats.defaites + 1 } };
  return { ...etat, heure, heros: t.heros, combat };
}

export function reprendre(etat) {
  if (etat.phase !== 'defaite') return etat;
  const s = etat.sauve;
  const deja = [...new Set([...etat.deja, ...etat.trace.slice(s.etapes)])];
  return { ...etat, heure: etat.heure + T.defaite, deja, battu: { ...etat.battu, [etat.noeud]: (etat.battu[etat.noeud] ?? 0) + 1 }, noeud: s.noeud, heros: s.heros, trace: etat.trace.slice(0, s.etapes), phase: 'recit', combat: null, note: { type: 'retour' } };
}

// Une sauvegarde faite avec une ancienne map ou un ancien moteur ne doit pas planter le jeu.
export const estValide = (N, etat) => etat?.version === VERSION && Array.isArray(etat.trace) && !!N[etat.noeud]
  && etat.trace.every(id => N[id]) && (!etat.sauve || !!N[etat.sauve.noeud]);

// Partie commencée avant l'horloge et les façons de se battre : on lui donne une heure plausible, et son combat reprend au début.
export function migrer(N, etat) {
  if (etat?.version !== 1 || !estValide(N, { ...etat, version: VERSION })) return etat;
  const e = { ...etat, version: VERSION, deja: [], battu: {}, heure: T.pas * (etat.trace.length - 1) };
  if (e.phase === 'combat') return { ...e, phase: 'rencontre', combat: null, stats: { ...e.stats, combats: e.stats.combats - 1 } };
  return e.phase === 'defaite' ? reprendre(e) : e;
}
