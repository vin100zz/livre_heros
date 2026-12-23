// Usage : node --test combat/
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGLES, nouveauHeros, nouveauCombat, lancer, prevoir, jouerTour, appliquerEffet, seReposer, lienOuvert } from './regles.mjs';

const combat = { niveau: 1, vie: 8, armure: 1, annonce: 6, relances: 1 };

test('dégâts = dé + force − armure, blessure = annonce − dé', () =>
  assert.deepEqual(prevoir(2, combat, 5, 4), { double: false, inflige: 6, subit: 2 }));
test('un double ajoute le bonus', () =>
  assert.equal(prevoir(0, combat, 3, 3).inflige, 2 + REGLES.bonusDouble));
test('ni dégâts ni blessure ne sont négatifs', () =>
  assert.deepEqual(prevoir(0, { ...combat, annonce: 4 }, 1, 6), { double: false, inflige: 0, subit: 0 }));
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
  assert.ok(REGLES.ennemis[2].attaques.includes(nouveauCombat(2).annonce));
});
