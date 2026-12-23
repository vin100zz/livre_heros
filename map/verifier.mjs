// Contrôle map.json.      Usage : node map/verifier.mjs
// Le parcours est exploré avec les vrais objets et marques en poche, pas seulement sur le dessin.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const MIN = 45, MAX = 55;

export function verifier(map) {
  const N = new Map(map.noeuds.map(n => [n.id, n]));
  const erreurs = [];
  const regle = (nom, fautes) => {
    console.log(`${fautes.length ? 'ÉCHEC' : 'ok   '}  ${nom}`);
    fautes.forEach(f => { console.log(`         - ${f}`); erreurs.push(f); });
  };

  // 1. Structure
  const entrants = new Map(map.noeuds.map(n => [n.id, []]));
  const casses = [];
  for (const n of map.noeuds) for (const l of n.liens) N.has(l.vers) ? entrants.get(l.vers).push(n) : casses.push(`${n.id} -> ${l.vers}`);
  regle('tous les liens mènent à un nœud existant', casses);
  if (casses.length) return false;

  const departs = map.noeuds.filter(n => !entrants.get(n.id).length).map(n => n.id);
  regle('un seul départ', departs.length === 1 && departs[0] === map.depart ? [] : departs);
  const arrivees = map.noeuds.filter(n => n.type === 'arrivee');
  regle('une seule arrivée', arrivees.length === 1 ? [] : arrivees.map(n => n.id));
  regle('aucune impasse involontaire', map.noeuds.filter(n => !n.liens.length && !['mort', 'arrivee'].includes(n.type)).map(n => n.id));

  const etat = new Map(), cycles = [];
  const visite = id => {
    etat.set(id, 1);
    for (const l of N.get(id).liens) {
      if (etat.get(l.vers) === 1) cycles.push(`${id} -> ${l.vers}`);
      else if (!etat.has(l.vers)) visite(l.vers);
    }
    etat.set(id, 2);
  };
  visite(map.depart);
  regle('aucun cycle', cycles);
  if (cycles.length) return false;

  // 2. Règles de jeu
  regle('au moins une sortie sans condition ni mort à chaque nœud',
    map.noeuds.filter(n => n.liens.length && !n.liens.some(l => !l.si && l.risque !== 'mort')).map(n => n.id));
  regle('une mort subite par voie, toujours annoncée', [
    ...['A', 'B', 'C'].filter(v => map.noeuds.filter(n => n.voie === v && n.type === 'mort').length !== 1).map(v => `voie ${v}`),
    ...map.noeuds.flatMap(n => n.liens.filter(l => N.get(l.vers).type === 'mort' && l.risque !== 'mort').map(l => `${n.id} -> ${l.vers}`)),
  ]);
  const passerelles = map.noeuds.flatMap(n => n.liens.filter(l => l.passerelle).map(l => ({ de: n, l })));
  regle('chaque passerelle arrive au début du chapitre suivant', passerelles
    .filter(({ de, l }) => { const c = N.get(l.vers); return !c.sauvegarde || +c.chapitre[1] !== +de.chapitre[1] + 1; })
    .map(({ de, l }) => `${de.id} -> ${l.vers}`));

  // 3. Exploration exacte : état = nœud + poche
  const cle = (id, poche) => `${id}|${[...poche].sort().join(',')}`;
  const memo = new Map(), vus = new Set(), liensVus = new Set(), bloques = new Set();
  const explore = (id, poche) => {
    const k = cle(id, poche);
    if (memo.has(k)) return memo.get(k);
    vus.add(id);
    const n = N.get(id), p = new Set(poche);
    if (n.effet?.objet) p.add(n.effet.objet);
    if (n.effet?.marque) p.add(n.effet.marque);
    const c = n.type === 'combat' ? 1 : 0;
    let r = { min: Infinity, max: -Infinity, cMin: Infinity, cMax: -Infinity, chemins: 0n };
    if (n.type === 'arrivee') r = { min: 1, max: 1, cMin: 0, cMax: 0, chemins: 1n };
    else if (n.type !== 'mort') {
      const ouverts = n.liens.filter(l => !l.si || (l.si.objet ? p.has(l.si.objet) : !p.has(l.si.sans)));
      if (!ouverts.length) bloques.add(k);
      for (const l of ouverts) {
        liensVus.add(`${id}>${l.vers}`);
        const s = explore(l.vers, p);
        r.min = Math.min(r.min, 1 + s.min); r.max = Math.max(r.max, 1 + s.max);
        r.cMin = Math.min(r.cMin, c + s.cMin); r.cMax = Math.max(r.cMax, c + s.cMax);
        r.chemins += s.chemins;
      }
    }
    memo.set(k, r);
    return r;
  };
  const total = explore(map.depart, new Set());
  regle('jamais bloqué, quels que soient les objets en poche', [...bloques]);
  regle('chaque nœud est accessible en jeu', map.noeuds.filter(n => !vus.has(n.id)).map(n => n.id));
  regle('chaque lien est empruntable en jeu', map.noeuds.flatMap(n => n.liens.filter(l => !liensVus.has(`${n.id}>${l.vers}`)).map(l => `${n.id} -> ${l.vers}`)));
  regle(`toute quête complète fait ${MIN} à ${MAX} étapes`, total.min >= MIN && total.max <= MAX ? [] : [`${total.min} à ${total.max}`]);

  // 4. Lisibilité du dessin
  const croise = [], bords = map.noeuds.flatMap(n => n.liens.filter(l => !l.passerelle && N.get(l.vers).chapitre === n.chapitre).map(l => [n, N.get(l.vers)]));
  const x = ([a, b], r) => a.pos.col + (b.pos.col - a.pos.col) * (r - a.pos.rang) / (b.pos.rang - a.pos.rang);
  bords.forEach((e, i) => bords.slice(i + 1).forEach(f => {
    if (e[0].chapitre !== f[0].chapitre) return;
    const h = Math.max(e[0].pos.rang, f[0].pos.rang), b = Math.min(e[1].pos.rang, f[1].pos.rang);
    if (h < b && (x(e, h) - x(f, h)) * (x(e, b) - x(f, b)) < -1e-9) croise.push(`${e[0].id}>${e[1].id} et ${f[0].id}>${f[1].id}`);
  }));
  regle('aucun croisement de liens dans un chapitre', croise);

  // Bilan
  console.log(`\n${map.noeuds.length} nœuds, ${map.noeuds.reduce((s, n) => s + n.liens.length, 0)} liens, ${passerelles.length} passerelles (${passerelles.map(({ de, l }) => `${de.id} -> ${l.vers}`).join(', ')})`);
  console.log(`Quête complète : ${total.min} à ${total.max} étapes, ${total.cMin} à ${total.cMax} combats, ${total.chemins.toLocaleString('fr-FR')} parcours différents`);
  for (const v of ['A', 'B', 'C']) {
    const nv = map.noeuds.filter(n => n.voie === v), t = ty => nv.filter(n => n.type === ty).length;
    // Entrée par P-3c avec l'un ou l'autre objet du prologue
    const s = ['P1', 'P2'].map(o => explore(`${v}1-1c`, new Set([o])));
    console.log(`Voie ${v} : ${nv.length} nœuds (${t('combat')} combats, ${t('bonus')} bonus, ${t('malus')} malus, ${t('mort')} mort) ; en y entrant : ${3 + Math.min(...s.map(r => r.min))} à ${3 + Math.max(...s.map(r => r.max))} étapes, ${Math.min(...s.map(r => r.cMin))} à ${Math.max(...s.map(r => r.cMax))} combats`);
  }
  return !erreurs.length;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  process.exitCode = verifier(JSON.parse(readFileSync(new URL('map.json', import.meta.url), 'utf8'))) ? 0 : 1;
