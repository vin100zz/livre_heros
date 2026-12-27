<a href="https://vin100zz.github.io/livre_heros/"><img src="docs/affiche.jpg" alt="Chambre 14" width="100%"></a>

# Chambre 14

Un livre dont vous êtes le héros, à jouer sur téléphone, même hors ligne.

> Ta sœur a disparu. Tu as jusqu'à l'aube.

Pour l'installer sur Android : ouvrir [le jeu](https://vin100zz.github.io/livre_heros/) dans Chrome, puis menu ⋮ et « Ajouter à l'écran d'accueil ».

**Attention, spoilers :** le dossier `scenario/` contient toute l'histoire, fin comprise.

## Le jeu
- 295 pages, trois voies (la crête, la forêt, les étangs), environ 50 étapes par partie.
- Six fins, selon ce que tu as trouvé et fait, et un carnet d'enquête qui note les indices.
- Une horloge : chaque pas, chaque combat et chaque repos rapproche l'aube.
- Des combats aux dés où chaque adversaire se bat à sa façon, des objets qui ouvrent des passages, une sauvegarde à chaque abri.
- Aucune dépendance : HTML, CSS et JavaScript.

## Développer
Il faut Node.js, sans rien installer d'autre.

| Commande | Effet |
|---|---|
| `npm run jouer` | construit l'appli et la sert sur http://localhost:8080 |
| `npm run tester` | construit l'appli et lance les tests |
| `npm run construire` | construit l'appli dans `dist/` |

| Dossier | Contenu |
|---|---|
| `map/` | le plan des pages et des liens (`plan.txt`), avec son vérificateur |
| `scenario/` | les textes, un fichier par chapitre, et la bible (`univers.md`) |
| `combat/` | les règles de combat et de temps, avec un simulateur (`node combat/simuler.mjs`) |
| `app/` | l'interface, le moteur et les dessins |

À chaque envoi sur `main`, GitHub lance les tests puis met le jeu en ligne.
