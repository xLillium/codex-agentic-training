---
name: angular-signals-migrator
description: "Migrer les @Input d’un composant Angular désigné vers les signal inputs en conservant alias, templates consommateurs et comportement lors des changements de valeur."
---

# Migrer un composant avec ses consommateurs

Pars du workspace Angular, de la classe visée et du périmètre accepté. Travaille en lecture seule pour une demande d’évaluation. Si la migration locale est demandée, relève `git status --short` pour identifier les modifications déjà en cours. Un conflit sur le même composant mérite d’être résolu avant toute réécriture automatique.

1. **Établir le contrat public.** Lis `angular.json`, le manifeste et le lockfile. Depuis la racine du workspace équipé de ses dépendances, lance `node -p "require('@angular/core/package.json').version"`. La migration officielle vise les signal inputs stables à partir d’Angular 19. Si le projet utilise une version antérieure ou si le schematic est absent, donne l’inventaire et arrête la transformation. Identifie les alias, les valeurs par défaut, les entrées obligatoires, les transformations et les écritures depuis la classe, un test, une sous-classe ou un `ViewChild`. Recherche aussi les usages du sélecteur dans les templates.
2. **Prendre un témoin.** Avec le runner du projet, exécute le test du composant hôte. Il doit lier l’entrée par son nom public et la faire passer d’une première valeur à une seconde sur la même instance. Relève le texte DOM, l’événement ou le calcul observable attendu. Pour une entrée qui accepte `0`, `false` ou `null`, exerce cette valeur dans le témoin. Si le contrat n’est pas couvert et que l’édition est autorisée, écris ce test et fais-le passer avant la migration.
3. **Prévisualiser, puis appliquer.** Pour un projet npm, avec les dépendances locales déjà installées et `SCOPE` défini au répertoire ciblé :

   ```sh
   npx --no-install ng generate @angular/core:signal-input-migration --help
   npx --no-install ng generate @angular/core:signal-input-migration --path "$SCOPE" --dry-run --interactive=false
   ```

   Garde l’analyse des références sur l’ensemble du workspace. Si le dry-run touche un consommateur hors du périmètre autorisé, présente les chemins et suspends l’application. Si la demande couvre le patch, relance la seconde commande sans `--dry-run`. Laisse les entrées incompatibles en place. Préserve les setters à effet de bord, les flux RxJS avec annulation et les API des bibliothèques dont les consommateurs externes sont inconnus. [Schematic officiel Angular](https://angular.dev/reference/migrations/signal-inputs)
4. **Comparer.** Exécute le même test et la compilation de production de chaque projet consommateur concerné, par exemple `npx --no-install ng build "$APP" --configuration production`. Pour Jest, si le projet l’utilise, `npx --no-install jest --runInBand --runTestsByPath "$SPEC"` sélectionne la spec hôte. Vérifie que le test a réellement tourné, que les bindings de template compilent et que le diff conserve l’alias. Ne corrige pas un échec en rendant une entrée obligatoire optionnelle.

**Résultat.** Fournis la table « entrée publique | avant | après | consommateur témoin | décision », les fichiers modifiés et les codes de sortie avant/après. Précise les usages que l’analyse du workspace ne voit pas. Les changements restent locaux. Aucune publication GitLab ou Jira.

**Extensions possibles.** `scripts/check-signal-contract.sh` peut enchaîner build et test avec les cibles nommées du monorepo. `references/public-inputs.md` peut recenser les entrées publiques des composants distribués séparément. Ces extensions sont facultatives.
