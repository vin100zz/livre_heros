import * as M from './moteur.js';
import { REGLES, STYLES, ATOUTS, prevoir, signal, atoutsDe, heureTexte } from './regles.js';
import { texteDe, choixDe, lieuDe, sansArticle, majuscule } from './textes.js';
import { sceneDe, sceneCombat, sceneAccueil } from './scene.js';
import { dessinerCarte } from './carte.js';
import { indicesDe, nouveauxIndices, varianteDe, completer } from './enquete.js';

const jeu = document.getElementById('jeu');
const echap = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// Texte du scénario : *italique* et **gras**
const mis = s => echap(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// Stockage local, qui peut être refusé (navigation privée) : le jeu marche quand même.
const lire = cle => { try { return JSON.parse(localStorage.getItem(cle)); } catch { return null; } };
const ecrire = (cle, v) => { try { v === null ? localStorage.removeItem(cle) : localStorage.setItem(cle, JSON.stringify(v)); } catch { /* sans sauvegarde */ } };

let map, N, scenario, univers, etat = null, ecran = 'accueil', confirmer = false, panneau = null, avis = '', horsLigne = false;
let carnet = { connus: [], quetes: [], indices: [], fins: [] };
const toutesLesFins = () => scenario.enquete.variantes.filter(v => v.fin);

// --- Écrans
function accueil() {
  const enCours = etat && !['fin', 'mort'].includes(etat.phase);
  const record = carnet.quetes.length ? `${pluriel(carnet.quetes.length, 'enquête')} bouclée${carnet.quetes.length > 1 ? 's' : ''}. ` : '';
  const decouverte = carnet.connus.length ? `${pluriel(carnet.connus.length, 'lieu').replace('lieus', 'lieux')} découvert${carnet.connus.length > 1 ? 's' : ''} sur ${map.noeuds.length}.` : univers.accroche;
  const fins = carnet.fins.length ? ` ${pluriel(carnet.fins.length, 'fin')} sur ${toutesLesFins().length}.` : '';
  return `<div class="scene vN">${sceneAccueil()}<h1 tabindex="-1">${univers.titre}</h1></div><div class="menu">`
    + (avis ? `<p role="status">${avis}</p>` : '')
    + (confirmer ? `<p>Ton enquête en cours, à l'étape ${etat.trace.length}, sera effacée.</p><button class="fort" data-a="nouvelle">Effacer et recommencer</button><button class="voile" data-a="annuler">Garder mon enquête</button>`
      : enCours ? `<button class="fort" data-a="continuer">Continuer, étape ${etat.trace.length}</button><button class="voile" data-a="demander">Nouvelle enquête</button>`
      : '<button class="fort" data-a="nouvelle">Commencer l’enquête</button>')
    + (!confirmer && carnet.indices.length ? '<button class="voile" data-a="carnet">Carnet d’enquête</button>' : '')
    + `<p>${record}${decouverte}${fins}${horsLigne ? ' Prêt à jouer hors ligne.' : ''}</p></div>`;
}

// --- L'horloge
const duree = m => m < 60 ? pluriel(m, 'minute') : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`;
function horloge() {
  const reste = REGLES.temps.aube - etat.heure, presse = reste > 0 && etat.phase !== 'fin' && M.avance(N, etat) < 10;
  return `<span class="horloge${reste <= 0 || presse ? ' tard' : ''}"><b>${heureTexte(etat.heure)}</b>, ${reste <= 0 ? 'il fait jour' : `l’aube dans ${duree(reste)}${presse ? ', presse-toi' : ''}`}</span>`;
}

const vie = v => `<div class="barre"><i style="width:${100 * v / REGLES.vieMax}%"></i></div>`;
function hud() {
  const h = etat.heros;
  const poche = [...h.objets.map(o => sansArticle(univers.objets[o])), ...h.marques.map(m => univers.marques[m].nom)].join(', ');
  return `<header class="hud"><div><div class="chiffres"><span>Vie ${h.vie} sur ${REGLES.vieMax}</span><span>Force ${h.force}</span></div>${vie(h.vie)}</div>`
    + '<button class="icone" data-a="carte" aria-label="Voir la map"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/></svg></button>'
    + `<button class="icone" data-a="carnet" aria-label="Ouvrir le carnet d’enquête"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M6 3h13v18H6zM3.500 8H8M3.500 12H8M3.500 16H8M11.500 8H16M11.500 12H16"/></svg>${etat.phase !== 'rencontre' && nouveauxIndices(etat, scenario.enquete).length ? '<i class="point"></i>' : ''}</button>`
    + '<button class="icone" data-a="accueil" aria-label="Retour à l\'accueil"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/></svg></button>'
    + `<p class="poche">${horloge()}${poche ? `<br>${majuscule(poche)}` : ''}</p></header>`;
}

function note() {
  const n = etat.note; if (!n) return '';
  const signe = v => (v > 0 ? '+' : '−') + Math.abs(v);
  const [classe, t] = {
    sauvegarde: ['', 'Abri atteint, partie sauvegardée' + (n.vie > 0 ? `, tu récupères ${n.vie} de vie` : '')],
    retour: ['', `Tu reviens à toi avec ${etat.heros.vie} de vie. Tu connais le chemin, tu iras plus vite`],
    sommeil: ['bon', `${signe(n.vie)} de vie, ${REGLES.temps.repos} minutes de moins`],
    victoire: ['bon', `Victoire en ${pluriel(n.tours, 'tour')}${n.force ? ', tu t’aguerris : +1 en force' : ''}`],
    bonus: ['bon', n.objet ? `Tu emportes ${univers.objets[n.objet]}` : n.force ? `${signe(n.force)} en force` : n.vie ? `${signe(n.vie)} de vie` : 'Ta vie est déjà au maximum'],
    malus: ['mauvais', n.marque ? `Désormais : ${univers.marques[n.marque].nom}` : n.vie ? `${signe(n.vie)} de vie` : 'Tu tiens à peine debout'],
  }[n.type];
  return `<p class="note ${classe}" role="status">${t}</p>`;
}

function trouvailles() {
  const nouveaux = nouveauxIndices(etat, scenario.enquete); if (!nouveaux.length) return '';
  const pieces = nouveaux.filter(i => i.nom), simples = nouveaux.length - pieces.length;
  const t = [...pieces.map(i => `Pièce à conviction : ${i.nom}`), ...(simples ? [simples > 1 ? `${simples} nouveaux indices` : 'Nouvel indice'] : [])].join('. ');
  return `<button class="note indice${pieces.length ? ' piece' : ''}" data-a="carnet"><span>${echap(t)}</span><b>Carnet</b></button>`;
}

// Comment se bat l'ennemi, et ce que tes objets y changent
function facon(n) {
  const s = STYLES[n.style], atouts = atoutsDe(etat.heros, n), revanche = etat.battu[n.id];
  if (!s && !atouts.length && !revanche) return '';
  return '<div class="note facon">' + (s ? `<p><b>${echap(s.nom)}.</b> ${echap(s.regle)}</p>` : '') + (revanche ? '<p>Il porte encore les marques de votre dernier combat.</p>' : '')
    + atouts.map(o => `<p class="atout">${echap(ATOUTS[o].texte)}</p>`).join('') + '</div>';
}

function recit() {
  const n = N[etat.noeud], t = texteDe(n, scenario), vaincu = etat.note?.type === 'victoire';
  const lieu = `${lieuDe(n, univers)}, étape ${etat.trace.length}`;
  const variante = varianteDe(etat, scenario.enquete);
  let titre = completer(variante?.titre ?? t.titre, etat, scenario.enquete), prose = completer(variante?.texte ?? t.texte, etat, scenario.enquete), bas, apres = trouvailles(), repos = '';
  if (vaincu) { titre = 'La voie est libre'; prose = t.victoire; }
  if (etat.phase === 'rencontre') {
    apres = facon(n);
    bas = `<button class="fort" data-a="engager">Combattre<br><small>${echap(t.ennemi)}, niveau ${n.niveau}</small></button>`;
  } else if (etat.phase === 'mort') {
    bas = '<button class="fort" data-a="nouvelle">Nouvelle enquête</button><button class="voile" data-a="accueil">Accueil</button>';
  } else if (etat.phase === 'fin') {
    const voies = [...new Set(etat.trace.map(id => N[id].voie).filter(Boolean))].map(v => univers.voies[v].vers).join(', puis ');
    prose += `\n${etat.trace.length} étapes par ${voies}, ${pluriel(etat.stats.combats, 'combat')} et ${pluriel(etat.stats.defaites, 'défaite')}. Il était ${heureTexte(etat.heure)}.`;
    if (variante?.fin) apres = `<div class="note fin"><p>Fin : ${echap(variante.fin)}</p><p>${echap(variante.raison)}</p><p>${pluriel(carnet.fins.length, 'fin')} découverte${carnet.fins.length > 1 ? 's' : ''} sur ${toutesLesFins().length}</p></div>`;
    bas = '<button class="fort" data-a="nouvelle">Tenter une autre voie</button><button class="voile" data-a="accueil">Accueil</button>';
  } else {
    if (M.peutDormir(N, etat)) repos = `<button class="note indice dormir" data-a="dormir"><span>Te reposer ici : +${Math.min(REGLES.temps.vieRepos, REGLES.vieMax - etat.heros.vie)} de vie</span><b>${REGLES.temps.repos} minutes</b></button>`;
    const choix = M.choixPossibles(N, etat);
    bas = choix.map((c, i) => {
      const l = choixDe(n, choix, i, scenario);
      return choix.length === 1 ? `<button class="fort" data-a="aller" data-v="${c.vers}">${echap(l.titre)}</button>`
        : `<button class="option${l.danger ? ' danger' : ''}" data-a="aller" data-v="${c.vers}" ${c.ouvert ? '' : 'disabled'}><b>${echap(l.titre)}</b>${l.indice ? `<span>${echap(l.indice)}</span>` : ''}</button>`;
    }).join('');
  }
  const paragraphes = prose.split(/\n+/).map(p => `<p class="prose">${mis(p)}</p>`).join('');
  return `${hud()}<div class="scene v${n.voie ?? 'N'}">${etat.phase === 'rencontre' ? sceneCombat(n.id, n.niveau) : sceneDe(n)}</div>`
    + `<main class="texte"><div class="entre"><p class="lieu">${lieu}</p><h2 tabindex="-1">${echap(titre)}</h2>${note()}${repos}${paragraphes}${apres}<p class="lieu">${t.provisoire ? 'Texte provisoire, page' : 'Page'} ${n.id}</p></div></main>`
    + `<nav class="choix" aria-label="Tes choix"><div>${bas}</div></nav>`;
}

const POINTS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const face = v => `<svg viewBox="0 0 60 60" aria-hidden="true">${POINTS[v].map(p => `<circle cx="${15 + p % 3 * 15}" cy="${15 + Math.floor(p / 3) * 15}" r="5.4" fill="#17251f"/>`).join('')}</svg>`;

function duel(roule) {
  const c = etat.combat, h = etat.heros, perdu = etat.phase === 'defaite';
  const pret = !c.places.includes(null);
  let prev;
  if (pret) {
    const p = prevoir(h, c, c.des[c.places[0]], c.des[c.places[1]]);
    prev = `<b>Tu infliges ${p.inflige}${p.double ? ' (double !)' : ''}, ${[p.fatal ? (c.style === 'fuyard' && p.inflige < c.vie ? 'il abandonne' : 'coup fatal') : '', !p.fatal || p.subitMax ? `tu subis ${p.subit}${p.subitMax > p.subit ? ` ou ${p.subitMax}` : ''}` : ''].filter(Boolean).join(', ')}</b>`;
  } else if (c.places[0] === null && c.places[1] === null && c.bilan) prev = `<span>Tour ${c.tours} : ${c.bilan.inflige} infligés, ${c.bilan.subit} subis.<br>Place un dé en attaque, un en défense</span>`;
  else prev = c.places[0] === null ? "Touche un dé pour l'attaque" : 'Puis un dé pour la défense';
  const cases = ['Attaque', 'Défense'].map((nom, i) => {
    const v = c.places[i] === null ? 0 : c.des[c.places[i]];
    return `<button class="case${v ? ' plein' : ''}" data-a="retirer" data-v="${i}" aria-label="${nom} : ${v ? v + ', toucher pour retirer' : 'vide'}">${v ? face(v) : ''}${nom}</button>`;
  });
  return `<div class="scene combat">${sceneCombat(etat.noeud, c.niveau, true)}<div class="ennemi"><div>${echap(texteDe(N[etat.noeud], scenario).ennemi)}<div class="barre"><i style="width:${100 * c.vie / c.vieMax}%"></i></div>Vie ${c.vie} sur ${c.vieMax}, armure ${c.armure}${!perdu && signal(c) ? `<p class="signal">${echap(signal(c))}</p>` : ''}</div>`
    + `<div class="annonce">${perdu ? '' : `Attaque annoncée<b${c.annonces.length > 1 ? ' class="deux"' : ''}>${c.annonces.join(' ou ')}</b>`}</div></div></div><main class="plateau">`
    + `<div class="heros"><div>Ta vie : ${h.vie} sur ${REGLES.vieMax}${vie(h.vie)}</div><span>Force ${h.force}</span></div>`
    + (perdu ? `<h2 tabindex="-1" style="font-size:34px;margin:28px 0 8px;text-align:center">Tu tombes</h2><p style="text-align:center;margin:0 0 20px">${univers.defaite} Tu repars avec au moins ${REGLES.repos} de vie, sans tes dernières trouvailles. Tu as perdu ${REGLES.temps.defaite} minutes, mais ton adversaire garde ses blessures.</p><button class="fort" style="width:100%" data-a="reprendre">Reprendre au dernier abri</button>`
      : `<div class="cases">${cases[0]}<button data-a="echanger" aria-label="Échanger attaque et défense" ${c.places.every(p => p === null) ? 'style="visibility:hidden"' : ''}><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h15l-4-4M20 16H5l4 4"/></svg></button>${cases[1]}</div>`
      + `<p class="prevision" aria-live="polite">${prev}</p><div class="des">${c.des.map((v, i) => `<button class="de${roule ? ' roule' : ''}" data-a="placer" data-v="${i}" aria-label="Dé ${v}" ${c.places.includes(i) ? 'disabled' : ''}>${face(v)}</button>`).join('')}</div>`
      + `<div class="actions"><button class="voile" data-a="relancer" ${c.relances ? '' : 'disabled'}>${c.relances ? 'Relancer les dés' : 'Relance utilisée'}</button><button class="fort" data-a="frapper" ${pret ? '' : 'disabled'}>Frapper</button></div>`)
    + '</main>';
}

function carte() {
  return `<div class="carte" role="dialog" aria-modal="true" aria-label="Map"><header><div><h2 tabindex="-1">Ton chemin</h2><p>Étape ${etat.trace.length} sur une cinquantaine</p></div><button class="voile" data-a="fermer">Fermer</button></header><main>${dessinerCarte(map, N, univers, etat, new Set(carnet.connus), Math.min(innerWidth, 560))}</main></div>`;
}

// Le carnet garde les indices des parties précédentes, à part : seuls ceux de cette nuit comptent pour la fin.
function carnetOuvert() {
  const { questions, indices } = scenario.enquete, ici = new Set(etat ? indicesDe(etat, scenario.enquete).map(i => i.id) : []);
  const neufs = new Set(etat ? nouveauxIndices(etat, scenario.enquete).map(i => i.id) : []), avant = new Set(carnet.indices);
  const ligne = i => `<li class="${ici.has(i.id) ? '' : 'ancien'}">${i.nom ? `<b>${echap(majuscule(i.nom))}.</b> ` : ''}${echap(i.texte)}${neufs.has(i.id) ? ' <em>Nouveau</em>' : ''}</li>`;
  const sections = questions.map(q => {
    const tous = indices.filter(i => i.question === q.id), cette = tous.filter(i => ici.has(i.id)), autres = tous.filter(i => !ici.has(i.id) && avant.has(i.id));
    return `<section><h3>${echap(q.titre)}</h3><p class="compte">${cette.length + autres.length} sur ${tous.length}</p>`
      + (cette.length ? `<ul>${cette.map(ligne).join('')}</ul>` : autres.length ? '' : '<p class="vide">Rien pour l’instant.</p>')
      + (autres.length ? `<details><summary>Appris lors d’une autre nuit : ${autres.length}</summary><ul>${autres.map(ligne).join('')}</ul></details>` : '') + '</section>';
  }).join('');
  const total = indices.filter(i => ici.has(i.id) || avant.has(i.id)).length;
  return `<div class="carte carnet" role="dialog" aria-modal="true" aria-label="Carnet d’enquête"><header><div><h2 tabindex="-1">Carnet d’enquête</h2><p>${total} indice${total > 1 ? 's' : ''} sur ${indices.length}</p></div><button class="voile" data-a="fermer">Fermer</button></header><main><div>${sections}</div></main></div>`;
}

let dernierEcran = '';
function afficher({ roule = false } = {}) {
  const combat = etat && ['combat', 'defaite'].includes(etat.phase);
  const cle = ecran === 'accueil' ? 'accueil' + confirmer : combat ? 'duel' + etat.phase + etat.noeud : 'recit' + etat.noeud + etat.phase + etat.note?.type;
  jeu.className = ecran === 'accueil' ? 'accueil' : combat ? 'duel' : 'recit';
  jeu.innerHTML = (ecran === 'accueil' ? accueil() : combat ? duel(roule) : recit()) + (panneau === 'carte' ? carte() : panneau === 'carnet' ? carnetOuvert() : '');
  if (panneau) { document.getElementById('ici')?.scrollIntoView({ block: 'center' }); jeu.querySelector('.carte h2').focus({ preventScroll: true }); }
  else if (cle !== dernierEcran) jeu.querySelector('h1,h2')?.focus({ preventScroll: true });
  dernierEcran = cle;
}

// --- Actions
function avancer(suivant) {
  if (suivant === etat) return;
  const avant = etat; etat = suivant;
  ecrire('quete.partie', etat);
  for (const i of indicesDe(etat, scenario.enquete)) if (!carnet.indices.includes(i.id)) carnet.indices.push(i.id);
  const fin = etat.phase === 'fin' && varianteDe(etat, scenario.enquete)?.fin;
  if (fin && !carnet.fins.includes(fin)) carnet.fins.push(fin);
  if (!carnet.connus.includes(etat.noeud)) carnet.connus.push(etat.noeud);
  if (etat.phase === 'fin' && avant?.phase !== 'fin') carnet.quetes.push({ etapes: etat.trace.length, ...etat.stats, voies: [...new Set(etat.trace.map(id => N[id].voie).filter(Boolean))].join('') });
  ecrire('quete.carnet', carnet);
}
const anime = (sel, classe) => { const el = jeu.querySelector(sel); if (el) { el.classList.remove(classe); el.getBoundingClientRect(); el.classList.add(classe); } };
const fermerPanneau = () => { const quel = panneau; panneau = null; afficher(); jeu.querySelector(`[data-a=${quel}]`)?.focus({ preventScroll: true }); };
const ouvrir = quel => { panneau = quel; try { history.pushState({ panneau: 1 }, ''); } catch { /* cadre restreint */ } };

const ACTIONS = {
  continuer() { ecran = 'jeu'; },
  demander() { confirmer = true; },
  annuler() { confirmer = false; },
  nouvelle() { confirmer = false; avis = ''; ecran = 'jeu'; avancer(M.nouvelleQuete(N, map.depart)); },
  accueil() { ecran = 'accueil'; confirmer = false; },
  aller(v) { avancer(M.choisir(N, etat, v)); },
  engager() { avancer(M.engager(N, etat)); return { roule: true }; },
  placer(v) { avancer(M.placer(etat, +v)); },
  retirer(v) { avancer(M.retirer(etat, +v)); },
  echanger() { avancer(M.echanger(etat)); },
  relancer() { avancer(M.relancer(etat)); return { roule: true }; },
  reprendre() { avancer(M.reprendre(etat)); },
  dormir() { avancer(M.dormir(N, etat)); },
  carte() { ouvrir('carte'); },
  carnet() { ouvrir('carnet'); },
};

jeu.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a;
  if (a === 'fermer') { let retour = false; try { retour = !!history.state?.panneau; } catch { /* idem */ } return retour ? history.back() : fermerPanneau(); }
  if (a === 'frapper') {
    const vieAvant = etat.heros.vie, mechant = etat.combat.vie;
    avancer(M.frapper(etat)); afficher({ roule: true });
    if (etat.heros.vie < vieAvant) { anime('.heros', 'choc'); navigator.vibrate?.(60); }
    if (etat.combat && etat.combat.vie < mechant) anime('.scene>svg', 'choc');
    return;
  }
  afficher(ACTIONS[a](b.dataset.v) ?? {});
});
// Le bouton retour d'Android ferme la map ou le carnet au lieu de quitter le jeu
addEventListener('popstate', () => { if (panneau) fermerPanneau(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && panneau) jeu.querySelector('[data-a=fermer]').click(); });
let largeur = innerWidth;
addEventListener('resize', () => { if (panneau && innerWidth !== largeur) afficher(); largeur = innerWidth; });

// --- Démarrage
try {
  [map, scenario] = await Promise.all(['map.json', 'textes.json'].map(f => fetch(f).then(r => { if (!r.ok) throw new Error(f); return r.json(); })));
  N = M.indexer(map); univers = scenario.univers;
  const c = lire('quete.carnet');
  if (Array.isArray(c?.connus) && Array.isArray(c?.quetes)) {
    const vus = new Set(c.connus), liste = (v, defaut) => Array.isArray(v) ? v : defaut;
    // Avant le carnet d'enquête, seules les pages vues étaient notées : on en déduit les indices.
    carnet = { connus: c.connus.filter(id => N[id]), quetes: c.quetes, fins: liste(c.fins, []),
      indices: liste(c.indices, scenario.enquete.indices.filter(i => i.noeuds.some(id => vus.has(id))).map(i => i.id)) };
  }
  const p = M.migrer(N, lire('quete.partie'));
  if (p && M.estValide(N, p)) etat = p;
  else if (p) { avis = 'L’histoire a changé depuis ta dernière partie : il faut recommencer l’enquête.'; ecrire('quete.partie', null); }
  afficher();
} catch {
  jeu.innerHTML = '<p class="attente">Le jeu n\'a pas pu se charger. Vérifie ta connexion, puis rouvre la page.</p>';
}

try {
  if ('serviceWorker' in navigator) {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    horsLigne = true;
    if (ecran === 'accueil' && map) afficher();
  }
} catch { /* aperçu sans service worker : le jeu marche, mais seulement en ligne */ }
