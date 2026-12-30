// Les planches de décors et de portraits ont deux colonnes et quatre lignes.
// Les trois premiers abris ont leur propre triptyque.
const DECORS = {
  vallee: ['barriere', 'phares', 'mine', 'galerie', 'piste', 'maison', 'roseaux', 'barrage'],
  lieux: ['col', 'pompes', 'archives', 'poele', 'camion', 'peniche', 'sanatorium', 'couloir'],
  visages: ['guetteur', 'mineur', 'bucheron', 'agent', 'pecheur', 'technicien', 'directeur', 'ferrand'],
  sentiers: ['crete', 'foret', 'etangs'],
};

const SCENES = {};
for (const [planche, noms] of Object.entries(DECORS)) {
  const colonnes = planche === 'sentiers' ? 1 : 2;
  const lignes = noms.length / colonnes;
  noms.forEach((nom, i) => {
    const x = (i % colonnes) * 100, y = Math.floor(i / colonnes) * 100 / (lignes - 1);
    SCENES[nom] = `url(${planche}.jpg) ${x}% ${y}% / ${colonnes * 100}% ${lignes * 100}%`;
  });
}
for (const nom of ['brume', 'scierie', 'reserve']) SCENES[nom] = `url(${nom}.jpg) center / cover`;

const PAR_PAGE = {
  'P-1c': 'barriere', 'P-2b': 'phares', 'P-2d': 'phares', 'P-3c': 'brume',
  'A1-1c': 'crete', 'B1-1c': 'foret', 'C1-1c': 'etangs',
  'B1-4a': 'scierie', 'B1-5a': 'reserve', 'F-1c': 'couloir', 'F-2c': 'sanatorium',
  'A4-9b': 'directeur', 'A4-9d': 'directeur', 'B4-10b': 'directeur',
  'C4-9a': 'ferrand', 'C4-9d': 'ferrand',
};

// Les lieux récurrents sont regroupés par chapitre. Les autres pages reprennent son ambiance.
const CHAPITRES = {
  A1: { col: '', mine: '5b 6c 7a 7c 8b 10b 11c', galerie: '6d 11e' },
  A2: { galerie: '', mine: '1c 11c', pompes: '2e 3d 6a 7b 8b 9c', archives: '5b 6c 7d', poele: '10b' },
  A3: { galerie: '', pompes: '1c 3b 5c 8b', archives: '8d', col: '4a 10d 11c' },
  A4: { col: '', crete: '1c 4a 7b', poele: '5a', camion: '6b 8d 9e', sanatorium: '10c 10d 11c' },
  B1: { piste: '', maison: '3b 3d 5b 10b 12c', pompes: '4b 4d', camion: '7e 8b 8e 11c' },
  B2: { piste: '', maison: '1c 4b 4d 6c 7b 9d', archives: '5e 7d', poele: '8d', phares: '11c' },
  B3: { maison: '', poele: '2b 3b 8c', piste: '2d 5e 6b 7b 9c 10b 11c', camion: '3d 7d', pompes: '8a 10a' },
  B4: { piste: '', maison: '1c 6c', camion: '4d 5e 6e', sanatorium: '8d 9a 10d 11c 12c' },
  C1: { roseaux: '', etangs: '3d 5c 5e 7b 10b', archives: '7d 8d', peniche: '11b 12c' },
  C2: { roseaux: '', peniche: '1c 2c 4b 5a 9c', barrage: '4d 7d 8a 9a 11c 12c', pompes: '6d 10d', archives: '9e', piste: '10a' },
  C3: { pompes: '', barrage: '2d 3d 4d 6e 12c', galerie: '7d 8c 8e', archives: '5b 9c 11d' },
  C4: { barrage: '', etangs: '1c 10a', pompes: '4d 6c 8b', archives: '9e', sanatorium: '10d 11b 12c' },
};
for (const [chapitre, decors] of Object.entries(CHAPITRES)) {
  for (const [nom, pages] of Object.entries(decors)) {
    if (pages) for (const page of pages.split(' ')) PAR_PAGE[chapitre + '-' + page] = nom;
  }
}

function portrait(n) {
  if (n.voie === 'A') return /^A[23]|^A1-6/.test(n.id) ? 'mineur' : 'guetteur';
  if (n.voie === 'B') return /^(B1-(5|7)|B2-2|B3-(3|5)|B4-3)/.test(n.id) ? 'agent' : 'bucheron';
  return /^C[34]|^C2-8/.test(n.id) ? 'technicien' : 'pecheur';
}

export function sceneDe(n) {
  const nom = PAR_PAGE[n.id] ?? (n.type === 'combat' ? portrait(n) : Object.keys(CHAPITRES[n.chapitre] ?? {})[0]);
  return SCENES[nom] ?? SCENES.brume;
}
