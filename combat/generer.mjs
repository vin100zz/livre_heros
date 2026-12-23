// gabarit.html + regles.mjs -> combat.html (fichier autonome)      Usage : node combat/generer.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const lire = f => readFileSync(new URL(f, import.meta.url), 'utf8');
writeFileSync(new URL('combat.html', import.meta.url), lire('gabarit.html').replace('/*REGLES*/', () => lire('regles.mjs').replace(/^export /gm, '')));
console.log('Écrit : combat/combat.html');
