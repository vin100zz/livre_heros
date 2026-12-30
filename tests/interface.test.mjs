import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../dist/moteur.js';
import { commandes, duel } from '../dist/duel.js';
import { sceneDe } from '../dist/scene.js';
import { texteDe } from '../dist/textes.js';

const lire = nom => readFileSync(new URL('../dist/' + nom, import.meta.url), 'utf8');
const map = JSON.parse(lire('map.json')), N = M.indexer(map);
const scenario = JSON.parse(lire('textes.json'));

function engager(n) {
  const etat = { ...M.nouvelleQuete(N, map.depart), noeud: n.id, phase: 'rencontre' };
  return M.engager(N, etat, () => .9);
}

test('les illustrations des pages, des combats et de l’interface sont disponibles hors ligne', () => {
  const cache = lire('sw.js');
  const pages = map.noeuds.map(sceneDe).join('\n');
  const images = [...(pages + lire('style.css')).matchAll(/url\(([\w.-]+)\)/g)].map(m => m[1]);
  for (const nom of new Set([...images, 'carto.jpg'])) assert.ok(cache.includes("'./" + nom + "'"), nom);
  assert.match(sceneDe(N['B1-4a']), /scierie\.jpg/);
  assert.match(sceneDe(N['B1-5a']), /reserve\.jpg/);
});

test('la défense peut être placée en premier, sans écraser un autre dé', () => {
  const e = M.placer(engager(N['B1-4a']), 1, 1);
  assert.deepEqual(e.combat.places, [null, 1]);
  assert.deepEqual(M.placer(e, 0, 1).combat.places, [null, 1]);
  assert.deepEqual(M.placer(e, 2).combat.places, [2, 1]);
  assert.deepEqual(M.placer(e, 3).combat.places, [null, 1]);
});

test('chaque adversaire se joue avec trois dés et une prévision, y compris les feintes', () => {
  for (const n of map.noeuds.filter(n => n.type === 'combat')) {
    const e = engager(n);
    const html = duel(e, n, texteDe(n, scenario).ennemi, null, true, '');
    assert.equal(html.match(/data-a="de"/g).length, 3);
    assert.ok(html.includes(e.combat.annonces.join(' ou ')));
    assert.doesNotMatch(html, /undefined|NaN|--avant/);
    const pret = commandes(M.placer(M.placer(e, 0), 1));
    assert.match(pret, /Double !/);
    assert.doesNotMatch(pret, /data-a="frapper"\s+disabled/);
  }
});

test('seules les jauges en baisse sont animées, jusqu’à zéro et sans rejouer le coup à la reprise', () => {
  const n = N['B1-4a'];
  const rendu = (e, avant) => duel(e, n, 'Gardien', avant, false, e.phase === 'combat' ? '' : 'Fin');
  const frapper = e => M.frapper(M.placer(M.placer(e, 0), 1), () => .9);
  const a = engager(n), b = frapper(a), c = frapper(b);
  assert.match(rendu(b, a), /adversaire perte"\s+style="--vie:50%;--avant:100%/);
  assert.doesNotMatch(rendu(b, a), /personnage perte/);
  assert.equal(c.note.type, 'victoire');
  assert.match(rendu(c, b), /adversaire perte"\s+style="--vie:0%;--avant:50%/);
  assert.doesNotMatch(rendu(c, null), /--avant/);
  const faible = { ...a, heros: { ...a.heros, vie: 1 }, combat: { ...a.combat, des: [5, 1, 2] } };
  const perdu = frapper(faible);
  assert.equal(perdu.phase, 'defaite');
  assert.match(rendu(perdu, faible), /personnage perte"\s+style="--vie:0%;--avant:/);
  assert.match(rendu(perdu, faible), /adversaire perte/);
});
