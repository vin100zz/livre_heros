// Usage : node --test combat/
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGLES, STYLES, signal, aguerrir, heureTexte, nouveauHeros, nouveauCombat, lancer, prevoir, jouerTour, appliquerEffet, seReposer, lienOuvert } from './regles.mjs';

const combat = { niveau: 1, style: null, vie: 8, vieMax: 10, armure: 1, annonce: 6, annonces: [6], relances: 1, tour: 1, atouts: [] };
const heros = (plus = {}) => ({ ...nouveauHeros(), ...plus });
const zero = () => 0; // premier tirage de chaque liste : attaque la plus faible

test('dégâts = dé + force − armure, blessure = annonce − dé', () =>
  assert.deepEqual(prevoir(heros({ force: 2 }), combat, 5, 4), { double: false, inflige: 6, fatal: false, subit: 2, subitMax: 2 }));
test('un double ajoute le bonus', () =>
  assert.equal(prevoir(heros(), combat, 3, 3).inflige, 2 + REGLES.bonusDouble));
test('ni dégâts ni blessure ne sont négatifs', () =>
  assert.deepEqual(prevoir(heros(), { ...combat, annonce: 4, annonces: [4] }, 1, 6), { double: false, inflige: 0, fatal: false, subit: 0, subitMax: 0 }));
test("l'ennemi vaincu ne riposte pas", () => {
  const t = jouerTour({ ...nouveauHeros(), vie: 1 }, { ...combat, vie: 3 }, 6, 1);
  assert.equal(t.issue, 'victoire'); assert.equal(t.heros.vie, 1);
});
test('défaite à zéro de vie, jamais en dessous', () => {
  const t = jouerTour({ ...nouveauHeros(), vie: 2 }, combat, 3, 1);
  assert.equal(t.issue, 'defaite'); assert.equal(t.heros.vie, 0);
});
test('un malus ne tue pas, un bonus ne dépasse pas le maximum', () => {
  assert.equal(appliquerEffet({ ...nouveauHeros(), vie: 2 }, { vie: -1 }).vie, 1);
  assert.equal(appliquerEffet(nouveauHeros(), { vie: 1 }).vie, REGLES.vieMax);
});
test('le repos relève la vie sans jamais la baisser', () => {
  assert.equal(seReposer({ ...nouveauHeros(), vie: 3 }).vie, REGLES.repos);
  assert.equal(seReposer(nouveauHeros()).vie, REGLES.vieMax);
});
test('objets et marques ouvrent ou ferment les liens', () => {
  const h = appliquerEffet(appliquerEffet(nouveauHeros(), { objet: 'A1' }), { marque: 'M1' });
  assert.ok(lienOuvert({ si: { objet: 'A1' } }, h)); assert.ok(!lienOuvert({ si: { objet: 'A2' } }, h));
  assert.ok(!lienOuvert({ si: { sans: 'M1' } }, h)); assert.ok(lienOuvert({}, h));
});
test('trois dés de 1 à 6, attaque annoncée connue du niveau', () => {
  for (let i = 0; i < 500; i++) assert.ok(lancer().every(d => d >= 1 && d <= 6));
  assert.ok(REGLES.ennemis[2].attaques.includes(nouveauCombat({ niveau: 2 }, heros()).annonce));
});

// Suite des annonces d'un ennemi sur quatre tours, sans qu'il perde de vie
function deroule(ennemi, h = heros()) {
  let c = nouveauCombat(ennemi, h, zero); const tours = [];
  for (let i = 0; i < 4; i++) { tours.push(c); c = { ...jouerTour(heros(), c, 1, 6, zero).combat }; }
  return tours;
}
test('chaque façon de se battre change les attaques comme annoncé', () => {
  const annonces = (style, h) => deroule({ niveau: 1, style }, h).map(c => c.annonce);
  assert.deepEqual(annonces(null), [4, 4, 4, 4]);
  assert.deepEqual(annonces('radio'), [4, 4, 7, 7]);
  assert.deepEqual(annonces('radio', heros({ objets: ['P1'] })), [4, 4, 4, 4]);
  assert.deepEqual(annonces('garde'), [2, 5, 2, 5]);
  assert.deepEqual(deroule({ niveau: 1, style: 'garde' }).map(c => c.armure), [3, 0, 3, 0]);
  assert.deepEqual(annonces('elan'), [0, 8, 0, 8]);
  assert.deepEqual(annonces('essoufle'), [6, 4, 2, 1]);
  assert.deepEqual(annonces(null, heros({ objets: ['A3'] })), [0, 4, 4, 4]);
});
test('un ennemi qui cherche une excuse abandonne à 3 de vie', () => {
  const c = { ...combat, style: 'fuyard', vie: 7 };
  assert.equal(jouerTour(heros(), c, 5, 1).issue, 'victoire'); assert.equal(jouerTour(heros(), c, 4, 1).issue, null);
});
test('frapper en même temps blesse même après la victoire, sans jamais tuer', () => {
  const t = jouerTour(heros({ vie: 2 }), { ...combat, style: 'vif', vie: 3 }, 6, 1);
  assert.equal(t.issue, 'victoire'); assert.equal(t.heros.vie, 1); assert.equal(t.bilan.subit, 5);
});
test('une feinte montre deux attaques dont la vraie, sauf avec la lampe', () => {
  for (let i = 0; i < 200; i++) {
    const c = nouveauCombat({ niveau: 2, style: 'ruse' }, heros());
    assert.equal(new Set(c.annonces).size, 2); assert.ok(c.annonces.includes(c.annonce)); assert.ok(c.annonces[0] < c.annonces[1]);
  }
  assert.equal(nouveauCombat({ niveau: 2, style: 'ruse' }, heros({ objets: ['C2'] })).annonces.length, 1);
});
test('la rage vient à la moitié de la vie', () => {
  const c = nouveauCombat({ niveau: 1, style: 'rage' }, heros(), zero);
  assert.equal(c.annonce, 4); assert.equal(jouerTour(heros(), c, 6, 2, zero).combat.annonce, 6);
});
test('un ennemi garde ses blessures à la revanche, et on s\'aguerrit contre les agents', () => {
  assert.deepEqual([0, 1, 2, 3, 9].map(n => nouveauCombat({ niveau: 3 }, heros(), zero, n).vie), [18, 14, 9, 5, 5]);
  assert.equal(aguerrir(heros(), 2).force, 1); assert.equal(aguerrir(heros(), 1).force, 0); assert.equal(aguerrir(heros({ force: 3 }), 2).force, 3);
});
test('chaque façon a un signal à chaque tour, et l\'heure se lit bien', () => {
  for (const style of Object.keys(STYLES)) for (const c of deroule({ niveau: 1, style })) assert.ok(signal(c), style);
  assert.deepEqual([0, 145, 200, 500].map(m => heureTexte(m).replace(/\u00a0/g, ' ')), ['21 h 40', '0 h 05', '1 h', '6 h']);
});
