// Textes du scénario (dossier scenario/), avec un texte provisoire pour chaque nœud pas encore écrit.
// scenario = { univers, noeuds }, préparé par construire.mjs.

const PROVISOIRES = {
  depart: [['Le départ', 'L\'histoire commence ici. Le texte d\'introduction prendra place sur cette page.']],
  etape: [
    ['En chemin', 'Tu avances sans lampe. La suite de l\'enquête prendra place sur cette page.'],
    ['Un bruit', 'Tu t\'arrêtes, tu écoutes. Rien. Un nouvel indice prendra place sur cette page.'],
    ['Plus haut', 'La vallée s\'éloigne derrière toi. La suite du récit prendra place sur cette page.'],
  ],
  carrefour: [
    ['Une bifurcation', 'Plusieurs passages devant toi. Prends le temps d\'observer.'],
    ['Il faut choisir', 'Chaque passage laisse deviner ce qui t\'attend. À toi de voir.'],
  ],
  sauvegarde: [['Un abri', 'Un endroit sec, une porte qui ferme. Si tu tombes, c\'est ici que tu te réveilleras.']],
  combat: [
    ['Une veste grise', 'Un homme te barre le passage. Il t\'attendait.'],
    ['Pleine lumière', 'Une lampe s\'allume en plein sur ton visage. Il est trop tard pour reculer.'],
  ],
  vie: [['Un répit', 'Tu trouves de quoi te soigner et te réchauffer.']],
  force: [['Une prise sûre', 'Tu gagnes en assurance. Tes coups porteront davantage.']],
  objet: [['Une trouvaille', 'Tu ramasses quelque chose d\'utile. Cela ouvrira peut-être un passage plus loin.']],
  malus: [['Un mauvais passage', 'Tu passes, mais tu y laisses des forces.']],
  marque: [['Un échange', 'Tu acceptes le marché. Tu y perds quelque chose, et cela comptera plus tard.']],
  mort: [['Le mauvais choix', 'Tout te disait de ne pas y aller. On ne retrouvera que ta lampe.']],
  arrivee: [['L\'aube', 'La nuit est finie. L\'épilogue prendra place ici.']],
};

const INDICES = {
  combat: n => ['', 'Un bruit de pas, peu assuré', 'Quelqu\'un guette, bien armé', 'Une présence redoutable'][n.niveau],
  bonus: n => n.effet.objet ? 'Un détail attire ton regard' : n.effet.force ? 'De quoi mieux te défendre' : 'Un endroit où souffler',
  malus: n => n.effet.marque ? 'Quelqu\'un propose un échange' : 'Le passage sera éprouvant',
  mort: () => 'Danger mortel : tout te dit de renoncer',
  etape: () => 'Le passage semble calme',
};

const somme = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const genre = n => n.sauvegarde ? 'sauvegarde'
  : n.effet?.objet ? 'objet' : n.effet?.marque ? 'marque' : n.type === 'bonus' ? (n.effet.force ? 'force' : 'vie')
  : n.type === 'etape' && n.liens.length > 1 ? 'carrefour' : n.type;

export function texteDe(n, scenario) {
  const liste = PROVISOIRES[genre(n)], [titre, texte] = liste[somme(n.id) % liste.length], ecrit = scenario.noeuds[n.id];
  return {
    titre: ecrit?.titre ?? titre, texte: ecrit?.texte ?? texte, provisoire: !ecrit,
    victoire: ecrit?.victoire ?? 'Ton adversaire est à terre. Tu reprends ton souffle avant de repartir.',
    ennemi: ecrit?.ennemi ?? scenario.univers.ennemis[n.niveau],
  };
}

export const lieuDe = (n, u) => n.voie ? `${u.voies[n.voie].nom}, chapitre ${n.chapitre[1]}` : n.chapitre === 'P' ? 'Prologue' : 'Final';
export const sansArticle = nom => nom.replace(/^(?:l['’]|(?:la|le|les) )/, '');
export const majuscule = s => s[0].toUpperCase() + s.slice(1);

// Libellé d'un choix : { titre, indice }
export function choixDe(n, choix, i, { univers: u, noeuds }) {
  const c = choix[i], ecrit = noeuds[n.id]?.choix?.[c.vers];
  const verrou = c.ouvert ? '' : c.si.objet ? `Fermé : il te faut ${u.objets[c.si.objet]}` : `Fermé : ${u.marques[c.si.sans].refus}`;
  let titre, indice = INDICES[c.cible.type]?.(c.cible) ?? '';
  if (c.passerelle || (n.chapitre === 'P' && c.cible.voie)) { titre = `Rejoindre ${u.voies[c.cible.voie].vers}`; indice = 'Un chemin vers une autre route'; }
  else if (choix.length === 1) { titre = 'Continuer'; indice = ''; }
  else if (c.cible.sauvegarde) { titre = 'Suivre la route'; indice = 'Un abri n\'est plus très loin'; }
  else titre = (choix.length === 2 ? ['Prendre à gauche', 'Prendre à droite'] : ['Prendre à gauche', 'Aller tout droit', 'Prendre à droite'])[i];
  return { titre: ecrit ?? titre, indice: verrou || (ecrit ? '' : indice), danger: c.risque === 'mort' };
}
