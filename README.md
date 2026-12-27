# CAJAC-Jardin

Quoi faire au jardin, arbre par arbre, selon la météo. Application web
installable sur téléphone, bâtie comme CAJAC-Voucher v1 : React, Vite,
stockage local, publication par GitHub Pages.

Elle remplace l'artifact Claude « Jardin Sannois ».

## Ce qu'elle fait

- **Aujourd'hui** : tâches possibles selon la saison et la prévision,
  alerte de gel, maladies à surveiller. Une tâche se coche arbre par arbre
  ou en bloc, et ne revient qu'à la saison suivante (sauf arrosage, filets
  de gel et autres tâches répétées).
- **Calendrier** : travaux, multiplication et maladies mois par mois, avec
  ajout de tâches personnelles.
- **Arbres** : plan schématique, liste par espèce, fiche de chaque arbre.
- **Journal** : observations, photos, récoltes en kg.
- **Réglages** : sauvegarde, plantes présentes, microclimat.

## À savoir

- **Les données restent sur l'appareil** (IndexedDB). Deux téléphones ont
  deux jardins indépendants. Le passage de l'un à l'autre se fait par
  sauvegarde et restauration.
- `src/donnees/inventaire.js` contient l'inventaire de départ. Il devient
  lisible par tous si le dépôt est rendu public ou si l'app est publiée.
- La météo vient directement d'[Open-Meteo](https://open-meteo.com/), sans
  clé ni compte, pour un usage non commercial.
- Les conseils viennent de l'ancienne app. La plupart sont marqués
  « connaissance générale » : à recouper avec des livres de référence.

## Développement

```bash
npm install
npm run dev
npm test         # moteur de conseils
npm run lint
npm run build
npm run e2e      # parcours complet ; demande Playwright et un build à jour
```

Le moteur (`src/moteur/`) est fait de fonctions pures. Les règles sont dans
`src/donnees/regles.js` et `src/donnees/parasites.js` : ajouter un conseil
revient à ajouter une ligne.

## Mise en ligne

1. Rendre le dépôt public (Pages l'exige sur un compte GitHub gratuit).
2. Settings > Pages > Source > « GitHub Actions ».
3. Fusionner sur `main`, ou relancer le workflow « Vérifier et publier ».
