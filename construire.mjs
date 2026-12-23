// Assemble l'appli dans dist/ (à héberger telle quelle).      Usage : npm run construire
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import './map/generer.mjs';
import './combat/generer.mjs';
import { lireScenario } from './scenario/lire.mjs';

if (process.exitCode) throw new Error('La map ne passe pas la vérification : appli non construite.');
const ici = f => new URL(f, import.meta.url);
rmSync(ici('dist/'), { recursive: true, force: true });
mkdirSync(ici('dist/'));
cpSync(ici('app/'), ici('dist/'), { recursive: true });
cpSync(ici('combat/regles.mjs'), ici('dist/regles.js'));
// La map part sans les sauts de ligne de la version lisible
writeFileSync(ici('dist/map.json'), JSON.stringify(JSON.parse(readFileSync(ici('map/map.json'), 'utf8'))));

const map = JSON.parse(readFileSync(ici('dist/map.json'), 'utf8'));
writeFileSync(ici('dist/textes.json'), JSON.stringify(lireScenario(map)));

// La version du cache change dès qu'un fichier change : le téléphone se met alors à jour.
const fichiers = readdirSync(ici('dist/')).filter(f => f !== 'sw.js').sort();
const empreinte = createHash('sha256');
for (const f of fichiers) empreinte.update(f).update(readFileSync(ici('dist/' + f)));
const version = empreinte.digest('hex').slice(0, 10);
writeFileSync(ici('dist/sw.js'), readFileSync(ici('app/sw.js'), 'utf8')
  .replace('/*VERSION*/', version).replace('/*FICHIERS*/', fichiers.map(f => `'./${f}'`).join(', ')));
console.log(`Appli construite dans dist/ : ${fichiers.length + 1} fichiers, version ${version}`);
