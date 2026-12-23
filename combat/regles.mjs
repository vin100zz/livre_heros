// Règles de combat et de survie. Fonctions pures, sans affichage : le jeu, le prototype
// et la simulation utilisent ce même fichier. Tous les réglages d'équilibre sont dans REGLES.

export const REGLES = {
  vieMax: 18,
  forceDepart: 0,
  bonusDouble: 2,        // dégâts en plus si les deux dés placés sont identiques
  relances: 1,           // par combat
  valeurs: { vie: 4, force: 1 }, // ce que vaut un « +vie » ou « +force » de la map
  repos: 12,             // vie minimale garantie à chaque point de sauvegarde
  ennemis: {             // attaques : une au hasard à chaque tour, annoncée avant de placer les dés
    1: { vie: 8, armure: 1, attaques: [4, 6, 8] },
    2: { vie: 11, armure: 1, attaques: [5, 7, 9] },
    3: { vie: 13, armure: 1, attaques: [6, 7, 9] },
  },
};

export const nouveauHeros = () => ({ vie: REGLES.vieMax, force: REGLES.forceDepart, objets: [], marques: [] });

const borne = (x, min, max) => Math.max(min, Math.min(max, x));
const pioche = (liste, alea) => liste[Math.floor(alea() * liste.length)];
export const lancer = (alea = Math.random) => [0, 0, 0].map(() => 1 + Math.floor(alea() * 6));

export function nouveauCombat(niveau, alea = Math.random) {
  const e = REGLES.ennemis[niveau];
  return { niveau, vie: e.vie, armure: e.armure, annonce: pioche(e.attaques, alea), relances: REGLES.relances };
}

// Ce que donnera un placement, affiché au joueur avant qu'il valide.
export function prevoir(force, combat, attaque, defense) {
  const double = attaque === defense;
  return {
    double,
    inflige: Math.max(0, attaque + force - combat.armure) + (double ? REGLES.bonusDouble : 0),
    subit: Math.max(0, combat.annonce - defense),
  };
}

// Le héros frappe le premier : un ennemi vaincu ne riposte pas.
export function jouerTour(heros, combat, attaque, defense, alea = Math.random) {
  const p = prevoir(heros.force, combat, attaque, defense);
  const vieEnnemi = Math.max(0, combat.vie - p.inflige);
  const subit = vieEnnemi ? p.subit : 0;
  const vie = Math.max(0, heros.vie - subit);
  return {
    heros: { ...heros, vie },
    combat: { ...combat, vie: vieEnnemi, annonce: pioche(REGLES.ennemis[combat.niveau].attaques, alea) },
    bilan: { ...p, subit },
    issue: !vieEnnemi ? 'victoire' : !vie ? 'defaite' : null,
  };
}

// Effet d'un nœud bonus ou malus de la map. Un malus ne tue jamais.
export function appliquerEffet(heros, effet = {}) {
  const h = { ...heros };
  if (effet.vie) h.vie = borne(h.vie + effet.vie * REGLES.valeurs.vie, 1, REGLES.vieMax);
  if (effet.force) h.force = Math.max(0, h.force + effet.force * REGLES.valeurs.force);
  if (effet.objet) h.objets = [...new Set([...h.objets, effet.objet])];
  if (effet.marque) h.marques = [...new Set([...h.marques, effet.marque])];
  return h;
}

// Point de sauvegarde : on repart toujours avec de quoi se battre.
export const seReposer = heros => ({ ...heros, vie: Math.max(heros.vie, REGLES.repos) });

export const lienOuvert = (lien, heros) =>
  !lien.si || (lien.si.objet ? heros.objets.includes(lien.si.objet) : !heros.marques.includes(lien.si.sans));
