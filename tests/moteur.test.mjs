// Joue des quêtes entières sur l'appli construite (dist/).      Usage : npm run tester
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../dist/moteur.js';
import { REGLES } from '../dist/regles.js';
import { texteDe, choixDe } from '../dist/textes.js';

const map = JSON.parse(readFileSync(new URL('../dist/map.json', import.meta.url), 'utf8'));
const N = M.indexer(map);
const scenario = JSON.parse(readFileSync(new URL('../dist/textes.json', import.meta.url), 'utf8'));
const hasard = g => () => { g = (g + 0x6D2B79F5) | 0; let t = Math.imul(g ^ (g >>> 15), 1 | g); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function jouer(graine, { oserLaMort = false } = {}) {
  const alea = hasard(graine);
  let e = M.nouvelleQuete(N, map.depart), gardeFou = 0;
  while (!['fin', 'mort'].includes(e.phase)) {
    assert.ok(++gardeFou < 20000, 'quête sans fin');
    assert.ok(e.heros.vie >= 0 && e.heros.vie <= REGLES.vieMax);
    e = JSON.parse(JSON.stringify(e)); // comme si on fermait et rouvrait l'appli à chaque geste
    assert.ok(M.estValide(N, e));
    if (e.phase === 'recit') {
      const c = M.choixPossibles(N, e), ok = c.filter(x => x.ouvert && (oserLaMort || x.risque !== 'mort'));
      assert.ok(ok.length, `bloqué en ${e.noeud}`);
      e = M.choisir(N, e, ok[Math.floor(alea() * ok.length)].vers);
    } else if (e.phase === 'rencontre') e = M.engager(N, e, alea);
    else if (e.phase === 'combat') {
      const [a, b] = [0, 1, 2].sort((x, y) => e.combat.des[y] - e.combat.des[x]);
      e = M.frapper(M.placer(M.placer(e, a), b), alea);
    } else { e = M.reprendre(e); assert.ok(e.heros.vie >= REGLES.repos); assert.ok(N[e.noeud].sauvegarde); }
  }
  return e;
}

test('500 quêtes entières arrivent au bout en 45 à 55 étapes', () => {
  let defaites = 0;
  for (let g = 0; g < 500; g++) {
    const e = jouer(g);
    assert.equal(e.phase, 'fin');
    assert.ok(e.trace.length >= 45 && e.trace.length <= 55, `${e.trace.length} étapes`);
    e.trace.slice(1).forEach((id, i) => assert.ok(N[e.trace[i]].liens.some(l => l.vers === id), 'chemin troué après un retour'));
    defaites += e.stats.defaites;
  }
  assert.ok(defaites > 0, 'aucune défaite : la reprise n\'a pas été testée');
});
test('la mort subite termine la partie', () => {
  const fins = Array.from({ length: 200 }, (_, g) => jouer(g, { oserLaMort: true }));
  const mort = fins.find(e => e.phase === 'mort');
  assert.ok(mort); assert.equal(M.reprendre(mort), mort);
});
test('les actions interdites ne changent rien', () => {
  const e = M.nouvelleQuete(N, map.depart);
  assert.equal(M.choisir(N, e, 'F-2c'), e);
  assert.equal(M.engager(N, e), e); assert.equal(M.frapper(e), e); assert.equal(M.reprendre(e), e);
  const ferme = { ...e, noeud: 'A4-8d', trace: ['A4-8d'] };
  assert.equal(M.choisir(N, ferme, 'A4-9e'), ferme);
});
test('un même dé ne se place pas deux fois et la relance est unique', () => {
  let e = M.engager(N, { ...M.nouvelleQuete(N, map.depart), noeud: 'A1-2b', phase: 'rencontre' });
  e = M.placer(M.placer(e, 1), 1); assert.deepEqual(e.combat.places, [1, null]);
  e = M.relancer(e); assert.equal(e.combat.relances, 0); assert.deepEqual(e.combat.places, [null, null]);
  assert.deepEqual(M.relancer(e).combat.des, e.combat.des);
});
test('une sauvegarde étrangère est refusée', () => {
  const e = M.nouvelleQuete(N, map.depart);
  assert.ok(!M.estValide(N, null)); assert.ok(!M.estValide(N, { ...e, noeud: 'Z9-1a' })); assert.ok(!M.estValide(N, { ...e, version: 0 }));
});
for (const [cas, sc] of [['écrits', scenario], ['provisoires', { ...scenario, noeuds: {} }]]) test(`textes ${cas} : titre, texte et libellé par choix`, () => {
  for (const n of map.noeuds) {
    const t = texteDe(n, sc); assert.ok(t.titre && t.texte, n.id);
    const choix = M.choixPossibles(N, { noeud: n.id, heros: { objets: [], marques: [] } });
    const titres = choix.map((_, i) => choixDe(n, choix, i, sc).titre);
    assert.ok(titres.every(Boolean), n.id); assert.equal(new Set(titres).size, titres.length, `${n.id} : libellés en double`);
  }
});
test('le récit écrit ne donne pas de genre au héros', () => {
  // Accords les plus courants : « tu es tombé », « tu te sens seul », « te voilà arrivée »
  const accord = /\b(?:tu (?:n'|t')?(?:es|étais|seras|restes|te sens) (?:\S+ )?(?:\S+(?:é|ée)|perdue?|venue?|partie?|surprise?|seule?|prête?|forte?|heureu(?:x|se))|te voil\S+ \S+ée?|(?:ne )?t['’](?:a|ont|as|avait|avaient|aurait|ai)(?: pas| jamais)? (?:vue?|\S+ée?|suivie?|reconnue?|surprise?|entendue?))(?=[\s.,;!?])/i;
  const invariable = /(?:parlé|laissé|donné|dit)$/i, fautes = []; // compléments indirects : pas d'accord
  for (const [id, t] of Object.entries(scenario.noeuds)) for (const s of [t.texte, t.victoire ?? '', ...Object.values(t.choix ?? {})]) {
    const m = s.replace(/’/g, "'").match(accord);
    if (m && !invariable.test(m[0])) fautes.push(`${id} : ${m[0]}`);
  }
  assert.deepEqual(fautes, []);
});

test('tous les scripts de l\'appli ont une syntaxe valide', async () => {
  const { execFileSync } = await import('node:child_process');
  const { readdirSync } = await import('node:fs');
  const dossier = new URL('../app/', import.meta.url);
  for (const f of readdirSync(dossier).filter(f => f.endsWith('.js'))) execFileSync(process.execPath, ['--check', f], { cwd: dossier, stdio: 'pipe' });
});
