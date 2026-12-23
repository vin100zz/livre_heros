// Carnet d'enquête : tout se déduit du chemin parcouru, rien à stocker dans la partie.
import { REGLES, heureTexte } from './regles.js';

const AVANT_VICTOIRE = ['rencontre', 'combat', 'defaite'];
const acquis = etat => AVANT_VICTOIRE.includes(etat.phase) ? etat.trace.slice(0, -1) : etat.trace;
const presents = (chemin, { indices }) => { const s = new Set(chemin); return indices.filter(i => i.noeuds.some(id => s.has(id))); };

export const indicesDe = (etat, enquete) => presents(acquis(etat), enquete);

// Ce que la page en cours vient d'apprendre
export function nouveauxIndices(etat, enquete) {
  const chemin = acquis(etat);
  if (chemin.length < etat.trace.length) return [];
  const avant = new Set(presents(chemin.slice(0, -1), enquete));
  return presents(chemin, enquete).filter(i => !avant.has(i));
}

function remplie(si, etat, trouves) {
  return (!si.passe || si.passe.some(id => etat.trace.includes(id)))
    && (!si.marque || etat.heros.marques.includes(si.marque))
    && (!si.indices || trouves.some(i => si.indices.includes(i.id)))
    && (si.apresAube === undefined || si.apresAube === etat.heure >= REGLES.temps.aube)
    && (si.pieces === undefined || si.pieces === trouves.some(i => i.nom));
}
export function varianteDe(etat, enquete) {
  const trouves = indicesDe(etat, enquete);
  return enquete.variantes.find(v => v.noeud === etat.noeud && remplie(v.si, etat, trouves)) ?? null;
}

// Remplit {pieces}, {echo} et {heure} avec ce que cette partie a vraiment donné
export function completer(texte, etat, enquete) {
  const noms = indicesDe(etat, enquete).filter(i => i.nom).map(i => i.nom);
  const liste = noms.length > 1 ? `${noms.slice(0, -1).join(', ')} et ${noms.at(-1)}` : noms[0] ?? '';
  const echo = enquete.echos.find(e => e.passe.some(id => etat.trace.includes(id)))?.texte ?? '';
  return texte.replaceAll('{heure}', heureTexte(etat.heure)).replaceAll('{jour}', etat.heure >= REGLES.temps.aube ? 'Il fait jour. ' : '').replace('{pieces}', liste).replace('{echo}', echo);
}
