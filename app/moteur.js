// Moteur de quête : état simple (sérialisable en JSON) et fonctions pures, sans affichage.
import { nouveauHeros, nouveauCombat, lancer, jouerTour, appliquerEffet, seReposer, lienOuvert } from './regles.js';

export const VERSION = 1;
export const indexer = map => Object.fromEntries(map.noeuds.map(n => [n.id, n]));

// phase : recit | rencontre | combat | defaite | mort | fin
// note  : ce qui vient d'arriver au héros, pour l'affichage
export function nouvelleQuete(N, depart) {
  return entrer(N, {
    version: VERSION, noeud: null, phase: 'recit', heros: nouveauHeros(), trace: [],
    sauve: null, combat: null, note: null, stats: { combats: 0, defaites: 0 },
  }, depart);
}

function entrer(N, etat, id) {
  const n = N[id], avant = etat.heros;
  const e = { ...etat, noeud: id, trace: [...etat.trace, id], phase: 'recit', combat: null, note: null };
  if (n.sauvegarde) {
    e.heros = seReposer(avant);
    e.note = { type: 'sauvegarde', vie: e.heros.vie - avant.vie };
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

// --- Combat
const enCombat = (etat, f) => etat.phase === 'combat' ? { ...etat, combat: { ...etat.combat, ...f(etat.combat) } } : etat;
const VIDE = [null, null];

export function engager(N, etat, alea) {
  if (etat.phase !== 'rencontre') return etat;
  return {
    ...etat, phase: 'combat', stats: { ...etat.stats, combats: etat.stats.combats + 1 },
    combat: { ...nouveauCombat(N[etat.noeud].niveau, alea), des: lancer(alea), places: VIDE, tours: 0, bilan: null },
  };
}
export const placer = (etat, de) => enCombat(etat, c => {
  const libre = c.places.indexOf(null);
  return libre < 0 || c.places.includes(de) ? {} : { places: c.places.map((p, i) => i === libre ? de : p) };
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
  if (t.issue === 'victoire') return { ...etat, heros: t.heros, combat: null, phase: 'recit', note: { type: 'victoire', tours } };
  if (t.issue === 'defaite') return { ...etat, heros: t.heros, combat, phase: 'defaite', stats: { ...etat.stats, defaites: etat.stats.defaites + 1 } };
  return { ...etat, heros: t.heros, combat };
}

export function reprendre(etat) {
  if (etat.phase !== 'defaite') return etat;
  const s = etat.sauve;
  return { ...etat, noeud: s.noeud, heros: s.heros, trace: etat.trace.slice(0, s.etapes), phase: 'recit', combat: null, note: { type: 'retour' } };
}

// Une sauvegarde faite avec une ancienne map ou un ancien moteur ne doit pas planter le jeu.
export const estValide = (N, etat) => etat?.version === VERSION && Array.isArray(etat.trace) && !!N[etat.noeud]
  && etat.trace.every(id => N[id]) && (!etat.sauve || !!N[etat.sauve.noeud]);
