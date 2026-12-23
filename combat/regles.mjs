// Règles de combat, de survie et de temps. Fonctions pures, sans affichage : le jeu, le banc d'essai
// et la simulation utilisent ce même fichier. Tous les réglages d'équilibre sont dans REGLES.

export const REGLES = {
  vieMax: 18,
  forceDepart: 0,
  bonusDouble: 2,        // dégâts en plus si les deux dés placés sont identiques
  relances: 1,           // par combat
  valeurs: { vie: 4, force: 1 }, // ce que vaut un « +vie » ou « +force » de la map
  repos: 12,             // vie minimale garantie à chaque point de sauvegarde
  blessure: 0.25,        // part de sa vie qu'un ennemi garde perdue à chaque revanche (trois au plus)
  aguerri: { niveau: 2, max: 3 }, // vaincre un ennemi de ce niveau donne 1 de force, jusqu'à ce maximum
  ennemis: {             // attaques : une au hasard à chaque tour, annoncée avant de placer les dés
    1: { vie: 10, armure: 1, attaques: [4, 6, 8] },
    2: { vie: 14, armure: 1, attaques: [5, 7, 9] },
    3: { vie: 18, armure: 1, attaques: [6, 7, 9] },
  },
  temps: {               // en minutes, depuis 21 h 40
    depart: 21 * 60 + 40, aube: 500,
    pas: 8, connu: 1,    // une page nouvelle, une page déjà parcourue avant une défaite
    tour: 2, defaite: 10,
    repos: 20, vieRepos: 6,
  },
};

// Façons de se battre. La map en attribue une à chaque ennemi : « combat1:radio » dans plan.txt.
export const STYLES = {
  radio: { nom: 'Appelle du renfort', regle: 'À partir du troisième tour, ses attaques gagnent 3.', contre: 'P1' },
  garde: { nom: 'Se protège', regle: 'Un tour sur deux, il se met en garde : armure 3, mais il frappe moins fort. Ensuite, il se découvre.' },
  elan: { nom: 'Prend son élan', regle: 'Un tour sur deux, il n\'attaque pas. Au suivant, il frappe très fort.' },
  essoufle: { nom: 'S\'essouffle', regle: 'Il frappe fort au début, puis de moins en moins.' },
  fuyard: { nom: 'Cherche une excuse', regle: 'Il abandonne dès qu\'il lui reste 3 de vie ou moins.' },
  vif: { nom: 'Frappe en même temps', regle: 'Il te rend ton coup, même au moment où il tombe.' },
  ruse: { nom: 'Feinte', regle: 'Il annonce deux attaques. Une seule est la vraie.', contre: 'C2' },
  rage: { nom: 'N\'a plus rien à perdre', regle: 'À la moitié de sa vie, ses attaques gagnent 2.' },
};

// Objets utiles en combat
export const ATOUTS = {
  P1: { texte: 'Ton talkie-walkie brouille sa radio : personne ne viendra.', si: e => e.style === 'radio' },
  C2: { texte: 'Ta lampe étanche l\'éclaire en plein : tu vois venir le vrai coup.', si: e => e.style === 'ruse' },
  A3: { texte: 'Ta veste grise le fait hésiter : il n\'attaque pas au premier tour.', si: e => e.niveau < 3 },
  C1: { texte: 'Ta gaffe ajoute 1 à chacun de tes coups.', si: () => true },
};

export const nouveauHeros = () => ({ vie: REGLES.vieMax, force: REGLES.forceDepart, objets: [], marques: [] });

const borne = (x, min, max) => Math.max(min, Math.min(max, x));
const pioche = (liste, alea) => liste[Math.floor(alea() * liste.length)];
export const lancer = (alea = Math.random) => [0, 0, 0].map(() => 1 + Math.floor(alea() * 6));
export const atoutsDe = (heros, ennemi) => Object.keys(ATOUTS).filter(o => heros.objets.includes(o) && ATOUTS[o].si(ennemi));

// revanches : nombre de fois où cet ennemi a déjà battu le héros depuis le dernier abri
export function nouveauCombat({ niveau, style = null }, heros, alea = Math.random, revanches = 0) {
  const vieMax = REGLES.ennemis[niveau].vie, vie = Math.ceil(vieMax * (1 - REGLES.blessure * Math.min(3, revanches)));
  return annoncer({ niveau, style, vie, vieMax, relances: REGLES.relances, tour: 1, atouts: atoutsDe(heros, { niveau, style }) }, alea);
}

const enGarde = c => c.style === 'garde' && c.tour % 2 === 1;
const renfort = c => c.style === 'radio' && !c.atouts.includes('P1');

// annonce : la vraie attaque du tour. annonces : ce que le joueur en voit.
function annoncer(c, alea) {
  const e = REGLES.ennemis[c.niveau], n = c.tour;
  let armure = e.armure, plus = 0;
  if (c.style === 'garde') { armure = enGarde(c) ? 3 : 0; plus = enGarde(c) ? -2 : 1; }
  if (c.style === 'elan') plus = 4;
  if (c.style === 'essoufle') plus = Math.max(-4, 4 - 2 * n);
  if (renfort(c) && n >= 3) plus = 3;
  if (c.style === 'rage' && c.vie <= c.vieMax / 2) plus = 2;
  const repit = (c.style === 'elan' && n % 2 === 1) || (n === 1 && c.atouts.includes('A3'));
  const annonce = repit ? 0 : Math.max(1, pioche(e.attaques, alea) + plus);
  let annonces = [annonce];
  if (c.style === 'ruse' && !repit && !c.atouts.includes('C2')) {
    annonces = [annonce, pioche(e.attaques.map(a => a + plus).filter(a => a !== annonce), alea)].sort((a, b) => a - b);
  }
  return { ...c, armure, annonce, annonces };
}

// Ce qui change à ce tour, en quelques mots
export function signal(c) {
  if (c.atouts.includes('A3') && c.tour === 1) return 'Il hésite';
  switch (c.style) {
    case 'radio': return !renfort(c) ? 'Radio brouillée' : c.tour >= 3 ? 'Le renfort est là' : c.tour === 2 ? 'Renfort au prochain tour' : 'Renfort dans 2 tours';
    case 'garde': return enGarde(c) ? 'En garde' : 'À découvert';
    case 'elan': return c.tour % 2 ? 'Il recule pour prendre son élan' : 'Il frappe de toutes ses forces';
    case 'essoufle': return c.tour === 1 ? 'En pleine forme' : c.tour < 4 ? 'Il s\'essouffle' : 'À bout de souffle';
    case 'fuyard': return 'Il abandonne à 3 de vie';
    case 'vif': return 'Il rend chaque coup';
    case 'ruse': return c.atouts.includes('C2') ? 'Tu vois clair dans son jeu' : 'Une des deux est fausse';
    case 'rage': return c.vie <= c.vieMax / 2 ? 'Il ne se retient plus' : 'Il se retient encore';
    default: return '';
  }
}

// Ce que donnera un placement, affiché au joueur avant qu'il valide.
export function prevoir(heros, combat, attaque, defense) {
  const double = attaque === defense, force = heros.force + (combat.atouts.includes('C1') ? 1 : 0);
  const inflige = Math.max(0, attaque + force - combat.armure) + (double ? REGLES.bonusDouble : 0);
  const fatal = combat.vie - inflige <= (combat.style === 'fuyard' ? 3 : 0);
  const subits = combat.annonces.map(a => fatal && combat.style !== 'vif' ? 0 : Math.max(0, a - defense));
  return { double, inflige, fatal, subit: subits[0], subitMax: subits.at(-1) };
}

// Le héros frappe le premier : un ennemi vaincu ne riposte pas, sauf s'il frappe en même temps.
export function jouerTour(heros, combat, attaque, defense, alea = Math.random) {
  const { double, inflige, fatal } = prevoir(heros, combat, attaque, defense);
  const subit = fatal && combat.style !== 'vif' ? 0 : Math.max(0, combat.annonce - defense);
  const vie = Math.max(fatal ? 1 : 0, heros.vie - subit); // le dernier coup d'un ennemi battu ne tue pas
  const suite = { ...combat, vie: fatal ? 0 : combat.vie - inflige, tour: combat.tour + 1 };
  return {
    heros: { ...heros, vie }, combat: fatal ? suite : annoncer(suite, alea),
    bilan: { double, inflige, subit }, issue: fatal ? 'victoire' : !vie ? 'defaite' : null,
  };
}

// On s'aguerrit en battant plus fort que soi.
export const aguerrir = (heros, niveau) =>
  niveau === REGLES.aguerri.niveau && heros.force < REGLES.aguerri.max ? { ...heros, force: heros.force + 1 } : heros;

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

// « 2 h 05 », à partir des minutes écoulées
export function heureTexte(minutes) {
  const t = (REGLES.temps.depart + minutes) % 1440, m = t % 60;
  return `${Math.floor(t / 60)}\u00a0h${m ? `\u00a0${String(m).padStart(2, '0')}` : ''}`;
}
