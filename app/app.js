import * as M from './moteur.js';
import { REGLES, STYLES, ATOUTS, atoutsDe, heureTexte } from './regles.js';
import { texteDe, choixDe, lieuDe, sansArticle, majuscule } from './textes.js';
import { duel, commandes } from './duel.js';
import { sceneDe } from './scene.js';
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

let map, N, scenario, univers, etat = null, ecran = 'accueil', confirmer = false, avis = '', horsLigne = false;
let carnet = { connus: [], quetes: [], indices: [], fins: [] };
const toutesLesFins = () => scenario.enquete.variantes.filter(v => v.fin);

const icone = nom => `<span class="icone ${nom}" aria-hidden="true"></span>`;
const routes = { A: 'crete', B: 'foret', C: 'etangs' };
const objets = { P1: 'radio', P2: 'corde', A1: 'badge', A2: 'plan', A3: 'veste', B1: 'cle', B2: 'vanne', B3: 'passe', C1: 'gaffe', C2: 'lampe', C3: 'carnet' };
const paragraphes = t => t.split(/\n+/).map(p => `<p class="prose">${mis(p)}</p>`).join('');
const rubrique = n => lieuDe(n, univers).replace(', chapitre', ' · Chapitre') + (n.voie ? '' : ' · Étape ' + etat.trace.length);
const titreDe = n => {
  const titre = varianteDe(etat, scenario.enquete)?.titre ?? texteDe(n, scenario).titre;
  return majuscule(completer(titre.replace(/^\{heure\}, /, ''), etat, scenario.enquete));
};
const typographie = '<button class="typo" data-a="lecture" aria-label="Réglages de lecture" aria-haspopup="dialog">Aa</button>';

function accueil() {
  const enCours = etat && !['fin', 'mort'].includes(etat.phase);
  const n = enCours && N[etat.noeud];
  const reprise = enCours && (etat.phase === 'combat' ? texteDe(n, scenario).ennemi : etat.phase === 'defaite' ? 'Tu tombes'
    : etat.note?.type === 'victoire' ? 'La voie est libre' : titreDe(n));
  const bilan = [
    carnet.quetes.length && pluriel(carnet.quetes.length, 'enquête'),
    carnet.connus.length && pluriel(carnet.connus.length, 'lieu').replace('lieus', 'lieux') + ' sur ' + map.noeuds.length,
    carnet.fins.length && pluriel(carnet.fins.length, 'fin') + ' sur ' + toutesLesFins().length,
  ].filter(Boolean).join(' · ');
  return `<header class="titre"><p class="rubrique">Vallée de Vaucreuse</p>
    <h1 tabindex="-1">${echap(univers.titre).replace(/14$/, '<em>14</em>')}</h1>
    <p>${echap(univers.accroche).replace('. ', '.<br>')}</p></header>
    <main class="menu">${avis ? `<p role="status">${avis}</p>` : ''}
    ${confirmer ? `<p>Ton enquête en cours, à l’étape ${etat.trace.length}, sera effacée.</p>
      <button class="fort" data-a="nouvelle">Effacer et recommencer</button>
      <button class="voile" data-a="annuler">Garder mon enquête</button>`
    : `${enCours ? `<div><p class="rubrique">${rubrique(n)}${n.voie ? ' · Étape ' + etat.trace.length : ''}</p>
      <h2>${echap(reprise)}</h2></div>` : ''}
      <button class="fort suite" data-a="${enCours ? 'continuer' : 'nouvelle'}">${enCours ? 'Reprendre' : 'Commencer'} l’enquête<span aria-hidden="true">→</span></button>
      <div class="liens">${etat || carnet.indices.length ? `<button data-a="carnet">${icone('carnet')}Carnet d’enquête</button>` : ''}
      ${enCours ? '<button data-a="demander">Nouvelle enquête</button>' : ''}</div>
      ${bilan ? `<small>${bilan}</small>` : ''}`}
    <small id="reseau">${horsLigne ? 'Prêt à jouer hors ligne' : ''}</small></main>`;
}

const duree = m => m < 60 ? pluriel(m, 'minute') : `${Math.floor(m / 60)}\u00a0h${m % 60 ? `\u00a0${String(m % 60).padStart(2, '0')}` : ''}`;
function hud(n) {
  const reste = REGLES.temps.aube - etat.heure;
  const presse = etat.phase !== 'fin' && M.avance(N, etat) < 10;
  const urgence = reste <= 0 ? 'Il fait jour' : presse ? `L’aube dans ${duree(reste)}, presse-toi` : '';
  const nouveaux = nouveauxIndices(etat, scenario.enquete).length > 0;
  return `<header class="scene" style="--scene:${sceneDe(n)}"><div class="hud">
    <span aria-label="${etat.heros.vie} points de vie sur ${REGLES.vieMax}">${icone('coeur')}${etat.heros.vie}/${REGLES.vieMax}</span>
    <time class="${urgence ? 'or' : ''}">${heureTexte(etat.heure)}</time>
    <nav aria-label="Outils"><button data-a="carte">Carte</button>
    <button data-a="carnet">Carnet${nouveaux ? '<i class="point" aria-label="Nouveaux indices"></i>' : ''}</button>
    <button data-a="accueil" aria-label="Accueil">${icone('maison')}</button></nav>
    </div>${urgence ? `<small class="urgence">${urgence}</small>` : ''}</header>`;
}

function note() {
  const n = etat.note; if (!n) return '';
  const signe = v => (v > 0 ? '+' : '−') + Math.abs(v);
  const [classe, t] = {
    sauvegarde: ['', 'Abri atteint · Partie sauvegardée' + (n.vie > 0 ? `, tu récupères ${n.vie} de vie` : '')],
    retour: ['', `Tu reviens à toi avec ${etat.heros.vie} de vie. Tu connais le chemin, tu iras plus vite`],
    sommeil: ['bon', `${signe(n.vie)} de vie, ${REGLES.temps.repos} minutes de moins`],
    victoire: ['bon', `Victoire en ${pluriel(n.tours, 'tour')}${n.force ? ', tu t’aguerris : +1 en force' : ''}`],
    bonus: ['bon', n.objet ? `Tu emportes ${univers.objets[n.objet]}` : n.force ? `${signe(n.force)} en force` : n.vie ? `${signe(n.vie)} de vie` : 'Ta vie est déjà au maximum'],
    malus: ['mauvais', n.marque ? `Désormais : ${univers.marques[n.marque].nom}` : n.vie ? `${signe(n.vie)} de vie` : 'Tu tiens à peine debout'],
  }[n.type];
  return `<p class="note ${classe}" role="status">${n.type === 'sauvegarde' ? icone('maison') : n.objet ? icone(objets[n.objet]) : ''}${echap(t)}</p>`;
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

function chemins(n) {
  const choix = M.choixPossibles(N, etat);
  const boutons = choix.map((c, i) => {
    const l = choixDe(n, choix, i, scenario);
    const premiere = n.chapitre === 'P' && c.cible.voie;
    const titre = premiere ? univers.voies[c.cible.voie].nom : n.id === 'B1-4a' ? 'Entrer dans la réserve' : l.titre;
    const action = `data-a="aller" data-v="${c.vers}" ${c.ouvert ? '' : 'disabled'}`;
    if (choix.length === 1 && c.ouvert) return `<button class="fort suite" ${action}>${echap(titre)}<span aria-hidden="true">→</span></button>`;
    const image = premiere || c.passerelle ? routes[c.cible.voie] : n.type === 'depart' && objets[c.cible.effet?.objet];
    return `<button class="option${l.danger ? ' danger' : ''}" ${action}>
      ${image ? icone(image) : ''}<span><b>${echap(titre)}</b>${l.indice ? `<small>${echap(l.indice)}</small>` : ''}</span>
      ${c.ouvert ? '<i aria-hidden="true">›</i>' : ''}</button>`;
  }).join('');
  return `<div class="routes">${boutons}</div>`;
}

function recit() {
  const n = N[etat.noeud], t = texteDe(n, scenario);
  const variante = varianteDe(etat, scenario.enquete);
  let prose = completer(variante?.texte ?? t.texte, etat, scenario.enquete), bas, apres = trouvailles(), repos = '';
  if (etat.phase === 'rencontre') {
    apres = facon(n);
    bas = `<button class="fort" data-a="engager">Combattre<small>${echap(t.ennemi)}, niveau ${n.niveau}</small></button>`;
  } else if (etat.phase === 'mort') {
    bas = '<button class="fort" data-a="nouvelle">Nouvelle enquête</button><button class="voile" data-a="accueil">Accueil</button>';
  } else if (etat.phase === 'fin') {
    const voies = [...new Set(etat.trace.map(id => N[id].voie).filter(Boolean))].map(v => univers.voies[v].vers).join(', puis ');
    prose += `\n${etat.trace.length} étapes par ${voies}, ${pluriel(etat.stats.combats, 'combat')} et ${pluriel(etat.stats.defaites, 'défaite')}. Il était ${heureTexte(etat.heure)}.`;
    if (variante?.fin) apres = `<div class="note fin"><p>Fin : ${echap(variante.fin)}</p><p>${echap(variante.raison)}</p><p>${pluriel(carnet.fins.length, 'fin')} découverte${carnet.fins.length > 1 ? 's' : ''} sur ${toutesLesFins().length}</p></div>`;
    bas = '<button class="fort" data-a="nouvelle">Tenter une autre voie</button><button class="voile" data-a="accueil">Accueil</button>';
  } else {
    if (M.peutDormir(N, etat)) repos = `<button class="note indice dormir" data-a="dormir"><span>Te reposer ici : +${Math.min(REGLES.temps.vieRepos, REGLES.vieMax - etat.heros.vie)} de vie</span><b>${REGLES.temps.repos} minutes</b></button>`;
    bas = chemins(n);
  }
  return `${hud(n)}<main class="texte"><p class="rubrique">${rubrique(n)}</p>
    <div class="heading"><h2 tabindex="-1">${echap(titreDe(n))}</h2>${typographie}</div>
    ${note()}${repos}${paragraphes(prose)}${apres}${t.provisoire ? `<small>Texte provisoire · ${n.id}</small>` : ''}</main>
    <nav class="choix" aria-label="Tes choix">${bas}</nav>`;
}

function issue(n, t) {
  if (etat.phase === 'combat') return '';
  const victoire = etat.note?.type === 'victoire';
  const suite = victoire ? chemins(n) : '<button class="fort" data-a="reprendre">Reprendre au dernier abri</button>';
  const texte = victoire ? t.victoire : `${univers.defaite}\nTu repars avec ${etat.sauve.heros.vie} de vie, sans tes dernières trouvailles. Tu perds ${REGLES.temps.defaite} minutes, mais ton adversaire garde ses blessures.`;
  return `<section class="issue"><div class="heading"><h3 tabindex="-1">${victoire ? 'La voie est libre' : 'Tu tombes'}</h3>${typographie}</div>
    ${victoire && etat.note.force ? '<p class="note bon">Tu t’aguerris · +1 en force</p>' : ''}
    ${paragraphes(texte)}${victoire ? trouvailles() : ''}<nav class="choix" aria-label="Tes choix">${suite}</nav></section>`;
}

function regles() {
  const n = N[etat.noeud];
  return `<h2>Comment jouer</h2><p>Choisis deux dés sur trois. ${n.style === 'vif' ? 'Vous frappez en même temps.' : 'Tu frappes en premier.'}</p>
    <p><b>Attaque</b> — Ajoute ta force (${etat.heros.force}) à ton dé, puis retire l’armure adverse. Deux dés identiques ajoutent ${REGLES.bonusDouble} dégâts après l’armure.</p>
    <p><b>Défense</b> — Ton dé réduit sa riposte. ${n.style === 'vif' ? 'Il rend même le dernier coup.' : 'Si tu le mets à terre, il ne riposte pas.'}</p>
    ${facon(n)}
    <p>Chaque tour dure ${REGLES.temps.tour} minutes. Tu peux relancer les trois dés une fois par combat.</p>
    <button class="fort" data-a="fermer">Revenir au combat</button>`;
}

function carte() {
  const n = N[etat.noeud];
  return `<p class="rubrique filet">Carte de randonnée</p><h2>Vallée de Vaucreuse</h2>
    <img class="plan" src="carto.jpg" width="710" height="532" alt="Trois voies relient le carrefour, en bas, au sanatorium, en haut.">
    <p class="trace">${rubrique(n)} · ${echap(titreDe(n))}</p>
    <button class="voile" data-a="parcours">Voir le chemin parcouru · Étape ${etat.trace.length}</button>
    <p class="rubrique filet">Les trois voies</p>
    ${Object.entries(routes).map(([v, image], i) => `<div class="legende">${icone(image)}<b>${univers.voies[v].nom}</b>
      <small>${n.voie === v ? 'Ta position' : ['À gauche', 'Au centre', 'À droite'][i]}</small></div>`).join('')}`;
}

function etatDuHeros() {
  if (!etat) return '';
  const h = etat.heros, reste = REGLES.temps.aube - etat.heure;
  const sac = h.objets.map(o => `<div class="legende">${icone(objets[o])}<b>${echap(majuscule(sansArticle(univers.objets[o])))}${o === 'P1' ? ' de Claire' : ''}</b></div>`).join('');
  const trace = etat.trace.map(id => texteDe(N[id], scenario).titre.replace(/^\{heure\}, /, '')).map(majuscule);
  return `<div class="memo">${icone('carnet')}<p>${mis(scenario.noeuds[map.depart].texte.split(/\n+/)[1])}</p></div>
    <p class="rubrique filet">Dans ton sac</p>${sac || '<p class="vide">Rien pour l’instant.</p>'}
    <p class="rubrique filet">Ton état</p>
    <div class="legende">${icone('coeur')}<b>Vie</b><small>${h.vie} sur ${REGLES.vieMax} · Force ${h.force}</small></div>
    <div class="legende">${icone('heure')}<b>Avant l’aube</b><small>${reste > 0 ? duree(reste) : 'Il fait jour'}</small></div>
    ${h.marques.map(m => `<p class="note mauvais">${majuscule(univers.marques[m].nom)}</p>`).join('')}
    <details><summary>Chemin parcouru · Étape ${trace.length}</summary><p class="trace">${echap(trace.join(' · '))}</p></details>`;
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
  return `<p class="rubrique filet">Vaucreuse</p><h2>Carnet d’enquête</h2>
    ${etatDuHeros()}<p class="rubrique filet">${total} indice${total > 1 ? 's' : ''} sur ${indices.length}</p>${sections}`;
}

const preferences = lire('quete.lecture');
let taille = Number.isInteger(preferences?.taille) ? Math.min(23, Math.max(17, preferences.taille)) : 19;
let sans = preferences?.sans === true;
function reglerLecture() {
  jeu.style.setProperty('--taille', taille + 'px');
  jeu.style.setProperty('--lecture', sans ? 'var(--ui)' : 'var(--roman)');
  const lecture = jeu.querySelector('.lecture');
  if (!lecture) return;
  lecture.querySelector('output').textContent = taille + ' px';
  lecture.querySelector('[data-v="-1"]').disabled = taille <= 17;
  lecture.querySelector('[data-v="1"]').disabled = taille >= 23;
  lecture.querySelector('[data-v="roman"]').setAttribute('aria-pressed', !sans);
  lecture.querySelector('[data-v="sans"]').setAttribute('aria-pressed', sans);
}

function lecture() {
  return `<div class="controle">Texte<button data-a="taille" data-v="-1" aria-label="Réduire le texte">A−</button>
    <output aria-live="polite"></output><button data-a="taille" data-v="1" aria-label="Agrandir le texte">A+</button></div>
    <div class="controle"><button data-a="police" data-v="roman">Roman</button>
    <button data-a="police" data-v="sans">Sans empattement</button></div>
    <button class="or" data-a="fermer">Fermer</button>`;
}

const panneaux = { carte, carnet: carnetOuvert, regles, lecture };
function ouvrir(nom) {
  const d = document.createElement('dialog');
  d.className = nom;
  d.setAttribute('aria-label', { carte: 'Carte', carnet: 'Carnet d’enquête', regles: 'Règles du combat', lecture: 'Réglages de lecture' }[nom]);
  const retour = ecran === 'accueil' ? 'Retour à l’accueil' : 'Revenir au récit';
  d.innerHTML = panneaux[nom]() + (['carte', 'carnet'].includes(nom) ?
    `<button class="retour" data-a="fermer">← &nbsp; ${retour}</button>` : '');
  jeu.append(d);
  if (nom === 'lecture') reglerLecture();
  d.addEventListener('cancel', e => { e.preventDefault(); fermer(); });
  d.addEventListener('click', e => {
    if (e.target === d) {
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) fermer();
    }
  });
  d.showModal();
  d.scrollTop = 0;
  try { history.pushState({ panneau: nom }, ''); } catch { /* cadre restreint */ }
}

function fermer() {
  const d = jeu.querySelector('dialog');
  if (!d) return;
  d.close();
  d.remove();
  if (history.state?.panneau) history.back();
}

function parcours() {
  const d = jeu.querySelector('dialog');
  const graphe = dessinerCarte(map, N, univers, etat, new Set(carnet.connus), Math.min(innerWidth, 560));
  d.innerHTML = `<button class="voile" data-a="plan">← Carte de la vallée</button>${graphe}
    <button class="retour" data-a="fermer">← &nbsp; Revenir au récit</button>`;
  d.querySelector('#ici')?.scrollIntoView({ block: 'center' });
}

let cible = null;
function afficher({ roule = false, avant = null } = {}) {
  cible = null;
  const combat = etat && (['combat', 'defaite'].includes(etat.phase) || etat.note?.type === 'victoire');
  jeu.className = ecran === 'accueil' ? 'accueil' : combat ? 'duel' : 'recit';
  if (ecran === 'accueil') jeu.innerHTML = accueil();
  else if (combat) {
    const n = N[etat.noeud], t = texteDe(n, scenario);
    jeu.innerHTML = duel(etat, n, echap(t.ennemi), avant, roule, issue(n, t));
  } else jeu.innerHTML = recit();
  window.scrollTo(0, 0);
  (jeu.querySelector('.issue h3') ?? jeu.querySelector('h1,h2'))?.focus({ preventScroll: true });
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
const ACTIONS = {
  continuer() { ecran = 'jeu'; },
  demander() { confirmer = true; },
  annuler() { confirmer = false; },
  nouvelle() { confirmer = false; avis = ''; ecran = 'jeu'; avancer(M.nouvelleQuete(N, map.depart)); },
  accueil() { ecran = 'accueil'; confirmer = false; },
  aller(v) { avancer(M.choisir(N, etat, v)); },
  engager() { avancer(M.engager(N, etat)); return { roule: true }; },
  reprendre() { avancer(M.reprendre(etat)); },
  dormir() { avancer(M.dormir(N, etat)); },
  frapper() {
    const avant = etat;
    avancer(M.frapper(etat));
    if (etat.heros.vie < avant.heros.vie) navigator.vibrate?.(60);
    return { roule: true, avant };
  },
};

// Ne renouveler que les commandes quand on manipule les dés. Les jauges
// peuvent ainsi terminer leur animation même si on joue très vite.
function choisirDe(action, i, clavier) {
  const places = etat.combat.places, destination = cible;
  cible = null;
  if (action === 'case') {
    if (places[i] === null) cible = i;
    else avancer(M.retirer(etat, i));
  } else if (action === 'de') {
    avancer(places.includes(i) ? M.retirer(etat, places.indexOf(i)) : M.placer(etat, i, destination));
  } else if (action === 'echanger') avancer(M.echanger(etat));
  else avancer(M.relancer(etat));
  const zone = jeu.querySelector('.commandes');
  zone.innerHTML = commandes(etat, cible, action === 'relancer');
  if (clavier) {
    const suite = !etat.combat.places.includes(null) ? '[data-a=frapper]' : '[data-a=de][aria-pressed=false]';
    zone.querySelector(suite)?.focus({ preventScroll: true });
  }
}

jeu.addEventListener('click', e => {
  const b = e.target.closest('button[data-a]');
  if (!b || b.disabled) return;
  const { a, v } = b.dataset;
  if (Object.hasOwn(panneaux, a)) return ouvrir(a);
  if (a === 'fermer') return fermer();
  if (a === 'parcours') return parcours();
  if (a === 'plan') {
    const d = jeu.querySelector('dialog');
    d.innerHTML = carte() + '<button class="retour" data-a="fermer">← &nbsp; Revenir au récit</button>';
    d.scrollTop = 0;
    return;
  }
  if (a === 'taille' || a === 'police') {
    if (a === 'taille') taille += Number(v);
    else sans = v === 'sans';
    reglerLecture();
    ecrire('quete.lecture', { taille, sans });
    return;
  }
  if (b.closest('.commandes') && a !== 'frapper') return choisirDe(a, +v, e.detail === 0);
  afficher(ACTIONS[a](v));
});

addEventListener('popstate', () => {
  const d = jeu.querySelector('dialog');
  if (d) { d.close(); d.remove(); }
});
addEventListener('resize', () => { if (jeu.querySelector('dialog #ici')) parcours(); });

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
  reglerLecture();
  afficher();
} catch {
  jeu.innerHTML = '<p class="attente">Le jeu n\'a pas pu se charger. Vérifie ta connexion, puis rouvre la page.</p>';
}

try {
  if ('serviceWorker' in navigator) {
    await navigator.serviceWorker.register('sw.js');
    await navigator.serviceWorker.ready;
    horsLigne = true;
    const reseau = jeu.querySelector('#reseau');
    if (reseau) reseau.textContent = 'Prêt à jouer hors ligne';
  }
} catch { /* aperçu sans service worker : le jeu marche, mais seulement en ligne */ }
