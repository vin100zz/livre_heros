// plan.txt -> map.json -> map.html      Usage : node map/generer.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { verifier } from './verifier.mjs';
import { STYLES } from '../combat/regles.mjs';

const ici = f => new URL(f, import.meta.url);

export function lirePlan(texte) {
  const noeuds = {}, chapitres = [];
  let chap = null;
  texte.split(/\r?\n/).forEach((brut, i) => {
    const erreur = m => { throw new Error(`plan.txt ligne ${i + 1} : ${m}`); };
    const ligne = brut.trim();
    if (!ligne || ligne.startsWith('#')) return;
    const titre = ligne.match(/^==\s+([A-Z])(\d?)/);
    if (titre) {
      const [, zone, n] = titre;
      chap = { id: zone + n, voie: 'ABC'.includes(zone) ? zone : null, numero: n ? +n : null, rangs: 0 };
      chapitres.push(chap);
      return;
    }
    if (!chap) erreur('noeud hors chapitre');
    for (const morceau of ligne.split('|')) {
      const [gauche, droite = ''] = morceau.split(/ > /);
      const [pos, code] = gauche.trim().split(/\s+/);
      const p = pos.match(/^(\d+)([a-e])$/) ?? erreur(`position illisible « ${pos} »`);
      const id = `${chap.id}-${pos}`;
      if (noeuds[id]) erreur(`noeud ${id} en double`);
      chap.rangs = Math.max(chap.rangs, +p[1]);
      noeuds[id] = {
        id, voie: chap.voie, chapitre: chap.id, ...lireType(code, erreur),
        pos: { rang: +p[1], col: 'abcde'.indexOf(p[2]) },
        liens: droite.trim().split(/\s+/).filter(Boolean).map(l => lireLien(l, chap, erreur)),
      };
    }
  });

  // Rang global : les trois voies avancent au même rythme.
  const hauteur = n => Math.max(...chapitres.filter(c => c.numero === n).map(c => c.rangs));
  const base = { P: 0 };
  let y = chapitres.find(c => c.id === 'P').rangs;
  for (let n = 1; n <= 4; n++) { for (const v of 'ABC') base[v + n] = y; y += hauteur(n); }
  base.F = y;

  for (const n of Object.values(noeuds)) {
    n.pos.rang += base[n.chapitre];
    if (n.id === 'P-1c') n.type = 'depart';
    for (const l of n.liens) {
      if (l.vers === 'fin') { n.type = 'arrivee'; n.liens = []; break; }
      const cible = noeuds[l.vers];
      if (!cible) throw new Error(`${n.id} pointe vers ${l.vers}, qui n'existe pas`);
      if (cible.chapitre !== n.chapitre && cible.voie && n.voie && cible.voie !== n.voie) l.passerelle = true;
      if (cible.type === 'malus') l.risque ??= 'malus'; // le texte devra laisser deviner le prix
    }
    if (n.voie && n.id.endsWith('-1c')) n.sauvegarde = true;
  }
  return {
    version: 1,
    depart: 'P-1c',
    chapitres: chapitres.map(c => ({ ...c, debut: base[c.id] + 1 })),
    noeuds: Object.values(noeuds),
  };
}

function lireType(code, erreur) {
  if (!code) return { type: 'etape' };
  if (code === 'mort') return { type: 'mort' };
  let m;
  if ((m = code.match(/^combat([123])(?::(\w+))?$/))) {
    if (m[2] && !STYLES[m[2]]) erreur(`façon de se battre inconnue « ${m[2]} »`);
    return { type: 'combat', niveau: +m[1], ...(m[2] && { style: m[2] }) };
  }
  if ((m = code.match(/^([+-])(vie|force)$/))) return { type: m[1] === '+' ? 'bonus' : 'malus', effet: { [m[2]]: m[1] === '+' ? 1 : -1 } };
  if ((m = code.match(/^\+objet:(\w+)$/))) return { type: 'bonus', effet: { objet: m[1] } };
  if ((m = code.match(/^-marque:(\w+)$/))) return { type: 'malus', effet: { marque: m[1] } };
  erreur(`type inconnu « ${code} »`);
}

function lireLien(txt, chap, erreur) {
  if (txt === 'fin') return { vers: 'fin' };
  if (txt.startsWith('>>')) {
    if (chap.id === 'P') return { vers: `${txt[2]}1-1c` };
    if (chap.numero === 4) return { vers: 'F-1c' };
    return { vers: `${txt[2] ?? chap.voie}${chap.numero + 1}-1c` };
  }
  const m = txt.match(/^(\d+[a-e])(!)?(?:\?(!)?(\w+))?$/) ?? erreur(`lien illisible « ${txt} »`);
  const lien = { vers: `${chap.id}-${m[1]}` };
  if (m[2]) lien.risque = 'mort';
  if (m[4]) lien.si = m[3] ? { sans: m[4] } : { objet: m[4] };
  return lien;
}

const map = lirePlan(readFileSync(ici('plan.txt'), 'utf8'));
const ok = verifier(map);
writeFileSync(ici('map.json'), JSON.stringify(map, null, 1) + '\n');
const gabarit = readFileSync(ici('gabarit.html'), 'utf8');
writeFileSync(ici('map.html'), gabarit.replace('/*MAP*/null', () => JSON.stringify(map)));
console.log('\nÉcrits : map/map.json, map/map.html');
process.exitCode = ok ? 0 : 1;
