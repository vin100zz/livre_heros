import { REGLES, prevoir, signal, heureTexte } from './regles.js';
import { sceneDe } from './scene.js';

const POINTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const face = v => `<span class="de" aria-hidden="true">${POINTS[v].map(p =>
  `<i style="grid-area:${1 + Math.floor(p / 3)}/${1 + p % 3}"></i>`).join('')}</span>`;

function prevision(heros, c, cible) {
  const [a, d] = c.places;
  if (a === null || d === null) {
    const aide = cible === 0 ? 'Choisis un dé pour attaquer' : 'Choisis un dé pour te défendre';
    const detail = a !== null || d !== null ? `Deux dés identiques ajoutent ${REGLES.bonusDouble} dégâts.`
      : c.bilan ? `Tour ${c.tours} · ${c.bilan.inflige} infligés · ${c.bilan.subit} subis`
      : c.style === 'vif' ? 'Vous frappez en même temps.' : 'Tu frappes en premier.';
    return `<b>${aide}</b><small>${detail}</small>`;
  }
  const p = prevoir(heros, c, c.des[a], c.des[d]);
  const risque = !p.fatal && p.subitMax >= heros.vie;
  const riposte = p.subitMax > p.subit ? `${p.subit} ou ${p.subitMax}` : p.subit;
  const abandon = p.fatal && c.style === 'fuyard' && p.inflige < c.vie;
  const titre = abandon ? 'Il abandonne · Aucune riposte'
    : p.fatal && !p.subitMax ? 'Coup décisif · Aucune riposte'
    : `Tu infliges ${p.inflige} · Tu subis ${riposte}`;
  const detail = risque ? (p.subit >= heros.vie ? 'Ce coup te mettrait à terre.' : 'Tu risques de tomber.')
    : p.fatal && p.subitMax ? 'Victoire, mais il rend le dernier coup.'
    : p.double ? `Double ! +${REGLES.bonusDouble} dégâts inclus.`
    : p.fatal ? `${p.inflige} points de dégâts.` : 'Inverse les dés pour comparer.';
  return `<b class="${p.fatal ? 'or' : risque ? 'alerte' : ''}">${titre}</b><small>${detail}</small>`;
}

export function commandes({ combat: c, heros }, cible, roule) {
  const active = cible ?? c.places.indexOf(null), pret = active < 0;
  const cases = ['Attaque', 'Défense'].map((nom, i) => {
    const v = c.des[c.places[i]];
    return `<button class="case ${active === i ? 'active' : ''}" data-a="case" data-v="${i}"
      aria-label="${nom}, ${v ? 'dé ' + v + ', retirer' : 'choisir un dé'}">${nom}
      <span class="place">${v ? face(v) : '＋'}</span></button>`;
  });
  const des = c.des.map((v, i) => {
    const place = c.places.includes(i);
    return `<button data-a="de" data-v="${i}" aria-pressed="${place}" ${pret && !place ? 'disabled' : ''}
      aria-label="Dé ${i + 1} de valeur ${v}${place ? ', retirer' : ''}">${face(v)}</button>`;
  });
  return `<div class="cases">${cases[0]}
    <button class="inverser" data-a="echanger" ${c.places.every(p => p === null) ? 'disabled' : ''}>
      <span aria-hidden="true">⇄</span><small>Inverser</small></button>${cases[1]}</div>
    <div class="prevision" aria-live="polite" aria-atomic="true">${prevision(heros, c, active)}</div>
    <div class="des ${roule ? 'roule' : ''}" role="group" aria-label="Dés à placer">${des.join('')}</div>
    <div class="actions"><button class="voile" data-a="relancer" ${c.relances ? '' : 'disabled'}>
      ${c.relances ? 'Relancer · ' + c.relances : 'Relance utilisée'}</button>
    <button class="fort" data-a="frapper" ${pret ? '' : 'disabled'}>Frapper</button></div>`;
}

// Le moteur sauvegarde le nouvel état immédiatement. On ne garde l'ancienne valeur
// que le temps de dessiner le coup, y compris si le combat se termine.
function jauge(nom, vie, max, avant, classe) {
  const perte = avant > vie;
  return `<div class="stat"><span>${nom}</span><strong>${vie} / ${max}</strong></div>
    <div aria-hidden="true" class="barre ${classe}${perte ? ' perte' : ''}"
      style="--vie:${100 * vie / max}%;${perte ? `--avant:${100 * avant / max}%` : ''}"><i></i></div>`;
}

export function duel(etat, n, ennemi, avant, roule, fin) {
  const c = etat.combat, gagne = !c, tours = c?.tours ?? etat.note.tours;
  const tour = fin ? `${gagne ? 'Victoire' : 'Défaite'} en ${tours} tour${tours > 1 ? 's' : ''}`
    : [`Tour ${c.tour}`, signal(c)].filter(Boolean).join(' · ');
  const max = c?.vieMax ?? REGLES.ennemis[n.niveau].vie;
  return `<header class="scene" style="--scene:${sceneDe(n)}">
    <div class="haut"><time>${heureTexte(etat.heure)}</time>
    ${fin ? '<nav><button data-a="carte">Carte</button><button data-a="carnet">Carnet</button><button data-a="accueil">Accueil</button></nav>' : '<button data-a="regles">Règles</button>'}</div>
    <div><p class="rubrique">${tour}</p><h2 tabindex="-1">${ennemi}</h2></div></header>
    <main class="plateau">
    ${jauge(n.id === 'B1-4a' ? 'Vie du gardien' : 'Vie adverse', c?.vie ?? 0, max, avant?.combat.vie, 'adversaire')}
    <div class="menace">${fin ? '' : `<span>Attaque annoncée <b class="or">${c.annonces.join(' ou ')}</b></span><span>Armure <b>${c.armure}</b></span>`}</div>
    ${jauge('<i class="icone coeur" aria-hidden="true"></i>Ta vie' + (etat.heros.force ? ` <small>· Force ${etat.heros.force}</small>` : ''), etat.heros.vie, REGLES.vieMax, avant?.heros.vie, 'personnage')}
    ${fin || `<div class="commandes">${commandes(etat, null, roule)}</div>`}
    </main>`;
}
