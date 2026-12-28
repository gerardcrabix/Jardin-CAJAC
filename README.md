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
- **Jardinier** : passages prévus puis confirmés, heures, paiement, total par mois, export Excel
  (depuis l'accueil ou le journal).
- **Réglages** : synchronisation, sauvegarde, plantes présentes, microclimat.

## À savoir

- **Les données sont sur l'appareil** (IndexedDB) et l'app marche hors ligne.
  Une fois connecté dans Réglages, elles sont copiées dans Supabase et
  partagées entre appareils (`src/donnees/nuage.js`, voir `supabase/`). Si
  deux appareils modifient la même chose, le dernier envoi l'emporte.
- `src/donnees/inventaire.js` contient l'inventaire de départ. Il devient
  lisible par tous si le dépôt est rendu public ou si l'app est publiée.
- La météo vient directement d'[Open-Meteo](https://open-meteo.com/), sans
  clé ni compte, pour un usage non commercial.
- `src/donnees/conseils.json` contient la méthode, les désaccords entre
  auteurs et les sources (titre, page, résumé) des conseils du plan.
- `src/donnees/fiches.json` est la bibliothèque de l'onglet Conseils (1 063
  conseils, 153 documents). Elle est produite par
  `node outils/importer-conseils.mjs conseils-sources.json`, qui retire les
  liens privés. Les seuils météo sont, sauf mention, des choix de l'app.

## Développement

```bash
npm install
npm run dev
npm test         # moteur de conseils
npm run lint
npm run build
npm run e2e      # parcours complet ; demande Playwright et un build à jour ; lancé aussi par GitHub avant publication
```

Le moteur (`src/moteur/`) est fait de fonctions pures. Les règles sont dans
`src/donnees/regles.js` et `src/donnees/parasites.js`, leur contenu dans
`conseils.json` sous le même identifiant.

## Mise en ligne

1. Rendre le dépôt public (Pages l'exige sur un compte GitHub gratuit).
2. Settings > Pages > Source > « GitHub Actions ».
3. Fusionner sur `main`, ou relancer le workflow « Vérifier et publier ».
