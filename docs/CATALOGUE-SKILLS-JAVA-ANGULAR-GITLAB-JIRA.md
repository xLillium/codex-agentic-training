# 21 pistes d’inspiration pour créer et partager vos propres skills (Java, Angular, GitLab, Jira)

> **Intention de ce document :** Ceci n’est **pas** une bibliothèque de skills génériques à installer telle quelle. C’est un déclencheur d’idées pour installer un réflexe d’équipe : **dès que vous repromptez ou réexpliquez une deuxième fois la même galère, capturez votre démarche dans un Skill adapté à vos conventions et partagez-le sur GitLab.** Les 5 exemples dans `docs/skill-blueprints/` servent d’anatomies de départ à adapter à votre contexte, jamais de boîtes noires.

## 1. Pourquoi la culture du skill change une équipe (règle des 2 fois)

En revue de MR, une développeuse demande combien de requêtes Hibernate exécute la nouvelle liste de factures. Le service répond en 20 ms sur les trois lignes du poste local. Elle prépare deux jeux de données, vide le contexte de persistance et compte les requêtes pendant la sérialisation de la réponse. Le coût augmente avec chaque facture. Ce geste mérite de survivre à la revue. La prochaine équipe pourrait le rejouer sur des commandes ou des contrats, avec ses propres données et son propre budget SQL.

C’est ainsi qu’un savoir tacite devient un actif **versionné, exécutable et partageable**. Avec la *progressive disclosure*, Codex découvre d’abord `name` et `description`. Quand une demande correspond, il charge le corps de `SKILL.md`. Il lit ensuite la référence métier dans `references/` ou exécute l’outil de mesure dans `scripts/` au moment où le protocole en a besoin. L’auteur transmet à la fois son raisonnement, le moyen de vérifier le résultat et les circonstances où la preuve serait trompeuse. [OpenAI Docs — Build skills](https://learn.chatgpt.com/docs/build-skills)

### Le filtre anti-slop, appliqué à une proposition de guilde

| Critère | Idée slop | Vrai skill d’ingénierie |
|---|---|---|
| Douleur récurrente précise | « Optimise notre backend. » | « La liste paginée de factures recharge les lignes de chaque facture pendant le mapping DTO. » |
| Script ou oracle déterministe | « Le code paraît plus rapide. » | Sur 1 puis 25 factures, compter les requêtes entre l’entrée HTTP et la fin du mapping. Une requête par ligne supplémentaire fait échouer la fixture. |
| Garde-fou explicite | Remplacer partout le chargement lazy par eager. | Conserver pagination, ordre et contenu. Détecter la pagination en mémoire et bloquer la proposition si le test ne couvre pas deux pages. |
| Réutilisable par toute la guilde | Une capture de profiler sur le poste du référent. | Une fixture synthétique, une commande Maven ciblée et un compteur remis à zéro avant mesure. Un autre binôme peut produire les deux mêmes nombres. |

## 2. Les 21 skills haute valeur

Les horizons indiquent quand **essayer** un premier usage en équipe. Les commandes illustrent des dépôts npm/Maven avec leurs outils verrouillés. Remplacer module, spec, branche et classe d’exemple par leurs équivalents réels. Les noms sous `scripts/` désignent les automatismes proposés à la guilde. Les cinq blueprints de la section 3 fonctionnent aussi sans ces compagnons.

### Java / Spring Boot & Data

#### 1. `jpa-nplus1-auditor` — Compter ce que coûte une page

**Douleur vécue.** Les tests du repository passent. En HTTP, le mapper parcourt les lignes de chaque facture après le retour du repository et la base reçoit 26 requêtes pour une page de 25 éléments.

**Déclencheur et entrées.** Une MR modifie une projection, un `EntityGraph` ou un mapper. Fournir l’endpoint de liste, sa taille de page, son tri et la relation concernée.

**Automatisation.** `scripts/count-page-queries.sh` exécute `./mvnw -B -Dtest=InvoiceListQueryBudgetTest test`. Le test prépare 1 puis 25 parents avec enfants, fait un flush/clear, neutralise le cache de second niveau pour la mesure et remet les statistiques Hibernate à zéro. Il lit `getPrepareStatementCount()` après matérialisation de la réponse. Isoler la session de test de toute activité parallèle.

**Garde-fou et preuve.** Rendre le couple « cardinalité, requêtes », le delta et les identifiants ordonnés sur deux pages. Une projection peut éviter un aller-retour par parent. Un fetch join sur collection qui tronque une page invalide le correctif, même avec un beau compteur.

**Accélérateur J+30** · Hibernate Statistics, Spring Boot Test, wrapper Maven, base de test du projet.

#### 2. `flyway-safe-migration` — Livrer pendant que l’ancien binaire tourne

**Douleur vécue.** Un renommage de colonne passe sur base vide. Pendant le rolling deployment, les anciens pods continuent d’écrire sous l’ancien nom.

**Déclencheur et entrées.** Nouvelle migration SQL dans une MR, SHA déployé, SHA candidat, moteur et version de base. Identifier séparément migrations versionnées et répétables.

**Automatisation.** `scripts/replay-upgrade.sh` lance la fixture `./mvnw -B -Dit.test=FlywayUpgradeIT verify` sur deux bases jetables du même moteur. Sur l’une, installer N−1, insérer un cas limite, migrer vers N puis exercer lectures et écritures N−1/N. Sur l’autre, installer N à vide et comparer le schéma obtenu.

**Garde-fou et preuve.** Sortir versions, checksums validés, valeur conservée et compatibilité des deux binaires. Une répétition sur données synthétiques laisse ouverte la durée des verrous en production. Une destination distante ou ambiguë arrête l’exécution avant le premier DDL.

**Accélérateur J+30** · Flyway, Testcontainers, Maven Failsafe, version SQL de la livraison.

#### 3. `spring-security-boundary-audit` — Vérifier qui peut voir quelle facture

**Douleur vécue.** Le `SecurityFilterChain` vérifie le rôle « comptable ». Le périmètre d’établissement reste à la charge du service et se perd lors d’une refonte de repository.

**Déclencheur et entrées.** Diff des contrôleurs, règles `requestMatchers`, annotations `@PreAuthorize` et règles d’appartenance validées par l’équipe.

**Automatisation.** `scripts/test-access-matrix.sh` exécute `./mvnw -B -Dtest=InvoiceAccessMatrixTest test`. Avec MockMvc, la chaîne de filtres activée et deux établissements synthétiques, tester anonyme, rôle autorisé sur ses données, rôle absent, et rôle correct hors périmètre. Pour la liste, comparer aussi l’ensemble des identifiants visibles.

**Garde-fou et preuve.** Rendre « route × identité fictive × périmètre × résultat attendu/obtenu ». Un `404` peut être la réponse contractuelle de confidentialité. Sans politique métier documentée, soumettre la cellule à arbitrage. Exécution locale sur fixtures uniquement.

**Accélérateur J+30** · Spring Security Test, MockMvc, JUnit, Maven.

#### 4. `openapi-to-angular-sync` — Découvrir la rupture côté consommateur

**Douleur vécue.** Un DTO Spring rend un champ nullable. Le formulaire Angular continue de l’utiliser comme une chaîne. Le build du service reste vert.

**Déclencheur et entrées.** Contrats OpenAPI de base et candidat, configuration/version du générateur TypeScript et workspace du consommateur.

**Automatisation.** `scripts/check-client-contract.sh` appelle `oasdiff breaking base.yaml candidate.yaml`, régénère le client dans un checkout de test via le script versionné du projet (ex. `npm run generate:api`), puis exécute `npx --no-install ng build portal --configuration production`. Rejouer le test de formulaire avec un payload synthétique contenant `null`. [Comparaison de contrats avec oasdiff](https://github.com/oasdiff/oasdiff)

**Garde-fou et preuve.** Joindre l’`operationId`, le changement de schéma, la propriété générée, le consommateur touché et le résultat du test. Garder les options de nullabilité et les versions identiques. Une modification manuelle du client généré disparaîtrait à la prochaine génération.

**Accélérateur J+30** · OpenAPI, oasdiff, générateur TypeScript verrouillé, Angular CLI.

#### 5. `java-upgrade-surgeon` — Isoler la première rupture d’une montée de JDK

**Douleur vécue.** Une MR change à la fois le JDK, Spring Boot et des plugins Maven. L’échec d’un processeur d’annotations masque les incompatibilités applicatives.

**Déclencheur et entrées.** POM, toolchains, images CI d’origine et cible, module pilote et test de démarrage Spring. Capturer `./mvnw -version` dans chaque environnement.

**Automatisation.** `scripts/jdk-matrix.sh` rejoue `./mvnw -B -pl billing -am verify` dans deux environnements isolés au même SHA. Si le couple le permet, changer le JDK seul, puis le BOM seul. Sur l’artefact de classes applicatives, `jdeps --jdk-internals target/classes` signale les usages d’API internes repérables statiquement.

**Garde-fou et preuve.** Par combinaison supportée, donner JDK de Maven et des tests, phase, premier module en échec et résultat du démarrage. `jdeps` voit mal la réflexion. Un `--add-opens` global ou des tests désactivés ne constituent pas une preuve de compatibilité.

**Game Changer J+60** · JDK source/cible, Maven Toolchains, Spring Boot, runner isolé.

### Angular / Frontend & UX

#### 6. `angular-signals-migrator` — Migrer une entrée sans changer le contrat du composant

**Douleur vécue.** Après conversion d’un `@Input`, le composant s’affiche une première fois mais son template hôte ne reflète plus un changement de valeur. Une spec qui assigne directement le champ passe à côté.

**Déclencheur et entrées.** Composant désigné, alias public, version d’Angular, templates et tests des consommateurs. Identifier les mutations depuis un parent ou une sous-classe.

**Automatisation.** `scripts/check-signal-contract.sh` prépare le test hôte, puis prévisualise `npx --no-install ng generate @angular/core:signal-input-migration --path "$SCOPE" --dry-run --interactive=false`. Après migration locale demandée, compiler les templates et rejouer le test avec deux valeurs successives de l’entrée. [Migration Angular des signal inputs](https://angular.dev/reference/migrations/signal-inputs)

**Garde-fou et preuve.** Rendre le nom public, le diff TS/template et la même assertion DOM avant/après. Une entrée écrite par un consommateur externe ou un setter à effet de bord nécessite une décision explicite. Garder les flux RxJS qui portent annulation ou temporisation.

**Accélérateur J+30** · Angular CLI du workspace, Angular TestBed, Jest ou runner du projet.

#### 7. `rxjs-leak-hunter` — Prouver ce qui reste abonné après la navigation

**Douleur vécue.** Après trois allers-retours sur une vue, chaque notification déclenche trois rafraîchissements. La revue compte les `subscribe()` et inclut à tort les requêtes HTTP déjà terminées.

**Déclencheur et entrées.** Flux durable d’un composant détruit à la navigation, opérateurs de partage, portée du service et durée de vie attendue.

**Automatisation.** `scripts/replay-subscriptions.sh` lance `npx --no-install jest --runInBand --runTestsByPath "$SPEC"`. Dans TestBed, instrumenter la source avec un compteur au subscribe et dans son teardown. Créer, activer et détruire trois fixtures. Émettre après destruction, compter abonnés encore actifs et effets déclenchés.

**Garde-fou et preuve.** Pour cette source liée à la vue, exiger zéro abonné résiduel et zéro traitement tardif. Distinguer le cache partagé intentionnel et la souscription du composant. Avec `switchMap`, vérifier aussi la libération de l’observable interne après `takeUntilDestroyed`.

**Quick Win J+7** · RxJS, TestBed, Jest, `DestroyRef` si compatible.

#### 8. `angular-bundle-budget-guard` — Retrouver les octets arrivés au premier écran

**Douleur vécue.** Un import du module de reporting fait entrer une bibliothèque de graphiques dans le chargement initial de toutes les pages. Le poids total de `dist` varie peu.

**Déclencheur et entrées.** Deux révisions, cible de build, builder Angular et budgets du projet. Conserver même lockfile quand on isole une modification du code, ou documenter le delta de dépendances.

**Automatisation.** Dans les deux checkouts, `npx --no-install ng build portal --configuration production --stats-json`. `scripts/diff-initial.mjs` lit les statistiques au format du builder, associe les sorties initiales à leurs entrées et calcule les octets par paquet. Distinguer les imports dynamiques et les chunks partagés, sans compter deux fois une sortie. [Configuration du workspace Angular](https://angular.dev/reference/configs/workspace-config)

**Garde-fou et preuve.** Fournir le delta en octets bruts, la chaîne d’import et le résultat du budget `initial`. Conserver compression, mode source map et versions identiques. Si le format des stats a changé, déclarer la comparaison indisponible. Le seuil se décide avec le propriétaire de la performance.

**Quick Win J+7** · Angular CLI, statistiques du builder, Node.js.

#### 9. `a11y-design-system-check` — Tester la fermeture d’une modale au clavier

**Douleur vécue.** La boîte de confirmation respecte les contrastes, mais après Échap le focus retourne au début de la page. Tous les écrans qui l’utilisent héritent du défaut.

**Déclencheur et entrées.** Modification d’un composant du design system, story de la modale avec déclencheur et règle de retour du focus.

**Automatisation.** `scripts/check-dialog.sh` lance `npx --no-install playwright test dialog-keyboard.spec.ts --project=chromium --retries=0`. Dans la story, ouvrir au clavier, identifier le dialogue par rôle et nom, parcourir ses actions avec Tab et Maj+Tab, fermer par Échap, puis `await expect(trigger).toBeFocused()`. Passer axe sur l’état ouvert si intégré.

**Garde-fou et preuve.** Rendre la séquence réelle de focus, la première divergence et l’identifiant de règle axe s’il existe. Fixer la langue de la story. Un passage Chromium/axe couvre ce scénario clavier et laisse le parcours lecteur d’écran à un essai dédié.

**Quick Win J+7** · Storybook ou page hôte locale, Playwright, axe-core.

#### 10. `flaky-e2e-stabilizer` — Faire apparaître la course que le retry cache

**Douleur vécue.** « Enregistrer » passe en retry. Selon l’ordre des réponses, la page confirme une requête précédente ou le test réutilise un objet créé par un autre worker.

**Déclencheur et entrées.** Spec Playwright, navigateur, nombre de workers, résumé de trace expurgé et SHA de la tentative.

**Automatisation.** `scripts/repeat-spec.sh` rejoue `npx --no-install playwright test "$SPEC" --repeat-each=20 --retries=0 --workers=1` puis au parallélisme du job. Pour départager une course réseau d’une collision de données, contrôler l’ordre des réponses sur une fixture locale et allouer un identifiant synthétique par test. [Options de la CLI Playwright](https://playwright.dev/docs/test-cli)

**Garde-fou et preuve.** Donner échecs/exécutions pour chaque configuration et l’événement observé par l’assertion. Vérifier que l’ordre défavorable échoue avant le correctif et passe après. Vingt passages verts sans reproduction initiale laissent la cause ouverte. Écarter les attentes fixes et la hausse des retries.

**Accélérateur J+30** · Playwright, runner CI équivalent, données jetables.

### GitLab & CI/CD

#### 11. `gitlab-ci-failure-triage` — Identifier la tentative et le premier échec utile

**Douleur vécue.** Le dernier message indique seulement que l’upload d’artefacts a échoué. Le vrai défaut s’est produit à la compilation plusieurs milliers de lignes auparavant.

**Déclencheur et entrées.** Lien du job ou ID de pipeline, ID du projet, SHA attendu. Plusieurs tentatives peuvent porter le même nom.

**Automatisation.** Interroger `glab api "projects/$PROJECT_ID/jobs/$JOB_ID"` et retenir seulement statut, `failure_reason` et SHA. `scripts/classify-trace.sh` reçoit le flux de `glab api "projects/$PROJECT_ID/jobs/$JOB_ID/trace"` sur stdin et ne renvoie que phase, signature autorisée et numéro de ligne. Comparer avec le rapport JUnit expurgé. [API des jobs GitLab](https://docs.gitlab.com/api/jobs/)

**Garde-fou et preuve.** Associer fait observé, hypothèse et vérification qui la départage d’une panne de runner. Une trace indisponible reste une preuve manquante. Aucun retry automatique ni copie de log brut dans une MR.

**Quick Win J+7** · `glab` et `jq`, ou MCP GitLab en lecture avec accès au job.

#### 12. `gitlab-mr-architect-brief` — Décider qui doit relire une MR transverse

**Douleur vécue.** Une MR de 80 fichiers mêle code généré, changement de contrat et déploiement. Le reviewer du service ignore que l’ancien client sera encore en circulation lundi.

**Déclencheur et entrées.** IID de MR, dépôt, révisions du diff GitLab, frontières de modules, fichiers générés et règles de propriété du projet.

**Automatisation.** Lire base et tête avec `glab api "projects/$PROJECT_ID/merge_requests/$IID" | jq '.diff_refs | {base_sha,head_sha}'`. Sur ces objets locaux, `git diff --name-status "$BASE" "$HEAD"` alimente `scripts/map-boundaries.mjs` qui groupe contrat, consommateurs, schéma, infra et code généré. Vérifier manuellement le chemin d’appel entre deux groupes.

**Garde-fou et preuve.** Produire un brief d’une page : décision attendue, deux ou trois fichiers à ouvrir, ordre de livraison, guilde à solliciter et raison. Si un consommateur est hors dépôt, noter « propriétaire à confirmer ». Aucun commentaire ni ajout de reviewer automatique.

**Quick Win J+7** · Git, `glab` ou MCP GitLab en lecture, cartographie et CODEOWNERS locaux.

#### 13. `gitlab-mr-pre-review` — Donner à l’auteur un défaut qu’il peut reproduire

**Douleur vécue.** La CI passe alors que le nouveau mapper confond « remise absente » et « remise à zéro ». Le reviewer découvre la différence après trois échanges.

**Déclencheur et entrées.** SHA exact de la MR, diff des lignes métier et critères Jira ou règle de domaine. Préciser le comportement de la base.

**Automatisation.** `git diff --unified=3 "$BASE" "$HEAD" -- '*.java' '*.ts'` localise la branche modifiée. `scripts/replay-review-case.sh` joue le cas discriminant sur les deux révisions avec le même jeu synthétique, par exemple `./mvnw -B -Dtest=DiscountMappingTest test`, puis relève le résultat attendu et observé.

**Garde-fou et preuve.** Chaque constat comporte chemin/ligne, règle enfreinte et valeur qui déclenche le défaut. Une règle incertaine devient une question. Vérifier le nombre de tests exécutés et écarter les constats de style déjà couverts par le lint. Brouillon privé pour l’auteur.

**Quick Win J+7** · Git, Maven ou runner TS, GitLab en lecture pour obtenir le diff.

#### 14. `renovate-cve-triage` — Savoir quelle dépendance arrive dans l’artefact livré

**Douleur vécue.** Renovate propose une mise à jour urgente. Le groupe Maven apparaît dans trois modules, dont un outillage de test. L’équipe ignore lequel entre réellement dans l’image Spring Boot.

**Déclencheur et entrées.** MR Renovate, avis de l’éditeur, versions affectées et corrigées, module déployé, SBOM ou JAR produit par la CI.

**Automatisation.** `scripts/trace-runtime-dep.sh` compare `./mvnw -pl billing dependency:tree -Dscope=runtime -Dincludes="$GROUP:$ARTIFACT"` et `jar tf "$BOOT_JAR"` sous `BOOT-INF/lib/`. Sur Angular, `npm explain "$PACKAGE"` donne la chaîne d’installation, à recouper avec les stats du build livré. Vérifier la version après mise à jour et rejouer les tests du consommateur.

**Garde-fou et preuve.** Rendre avis fournisseur, chaîne résolue, présence dans l’artefact et résultat des tests. La présence d’un paquet ne suffit pas à prouver son utilisation à l’exécution. Une SBOM absente ou un JAR ombré limite la conclusion. Aucun essai d’exploitation ni approbation automatique.

**Accélérateur J+30** · Renovate, Maven/npm, SBOM GitLab ou artefact CI, avis éditeur.

#### 15. `gitlab-ci-optimizer` — Réduire l’attente sur le chemin critique

**Douleur vécue.** Gagner deux minutes sur un job parallèle ne raccourcit pas le pipeline. Les développeurs attendent surtout un runner disponible et la sortie d’un stage sans lien avec leurs tests.

**Déclencheur et entrées.** Pipelines comparables de MR, SHA/configuration CI, jobs, `needs`, barrières de stage, durée en file et durée d’exécution.

**Automatisation.** `glab api --paginate "projects/$PROJECT_ID/pipelines/$PIPELINE_ID/jobs?per_page=100&include_retried=true"` fournit les temps par tentative. `scripts/critical-path.mjs` croise ces mesures avec le graphe effectif, écarte les retries du parcours nominal et restitue attente, calcul et dépendance bloquante. Comparer médianes de séries équivalentes avec caches froids/chauds identifiés.

**Garde-fou et preuve.** Afficher le chemin avant/après et le temps total jusqu’au dernier contrôle requis. Un chevauchement supposé reste une estimation jusqu’au pipeline pilote. Préserver dépendances d’artefacts, tests, scans et règles des branches protégées.

**Game Changer J+60** · GitLab Jobs API en lecture, configuration CI résolue, Node.js.

### Jira & Delivery

#### 16. `jira-ticket-to-plan` — Transformer un critère en tranche livrable

**Douleur vécue.** « Afficher le total exporté » semble tenir dans un template. En affinage, on découvre que le CSV arrondit par ligne et l’API après agrégation. Une estimation masque cette décision produit.

**Déclencheur et entrées.** Clé Jira, critères métier, révision du dépôt et périmètre applicatif. Un ticket expurgé permet de travailler hors ligne.

**Automatisation.** Lire `GET /rest/api/3/issue/FACT-217?fields=summary,description,updated` sur Jira Cloud via le client configuré. `git grep -n -F 'InvoiceTotal' -- '*.java' '*.ts'` localise le calcul et ses consommateurs. `scripts/check-plan-paths.sh` vérifie les chemins cités avec `git ls-files --error-unmatch`. [API des tickets Jira Cloud](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issues/)

**Garde-fou et preuve.** Pour chaque critère, associer tranche de MR, symbole observé et exemple testable. Un ticket silencieux sur l’arrondi appelle une question avec deux résultats possibles. Garder les nouvelles sous-tâches et transitions à l’état de proposition.

**Quick Win J+7** · MCP Jira en lecture, client REST ou extrait fourni, Git.

#### 17. `jira-bug-to-red-test` — Figer un écart métier avant de toucher au correctif

**Douleur vécue.** Un ticket « la facture change de mois à l’export » est clos après un essai à midi. Le défaut ne survient qu’à la frontière du mois pour le fuseau du client.

**Déclencheur et entrées.** Ticket de comportement fonctionnel, version affectée, fuseau, date synthétique et résultat attendu confirmé par le métier.

**Automatisation.** `scripts/replay-period-boundary.sh` injecte un `Clock.fixed` et un `ZoneId` explicites dans un test paramétré. Rejouer `./mvnw -B -Dtest=InvoicePeriodBoundaryTest test` sur la révision affectée. Exercer l’instant juste avant et juste après le changement de mois local, puis un instant témoin éloigné de la frontière.

**Garde-fou et preuve.** Garder l’assertion où diffèrent les mois attendu/obtenu ainsi que le témoin vert. Un échec de démarrage, de réseau ou de compilation laisse la reproduction non établie. Si la révision corrigée existe, y rejouer le même test. Utiliser uniquement des données fictives et rendre le résultat sans modifier le statut Jira.

**Quick Win J+7** · Jira en lecture, JUnit 5, Java Time, wrapper Maven.

#### 18. `release-notes-changelog-builder` — Rattacher chaque annonce à ce qui est livré

**Douleur vécue.** Le ticket est « Done », mais sa MR a été revertée avant le tag. Les notes envoyées au support annoncent une fonction absente.

**Déclencheur et entrées.** Deux références de livraison, projet GitLab, clés Jira et état documenté des feature flags pour le public concerné.

**Automatisation.** Vérifier l’ascendance avec `git merge-base --is-ancestor "$FROM" "$TO"`, puis `git log --first-parent --format='%H %s' "$FROM..$TO"`. `scripts/reconcile-release.mjs` associe les commits aux MR par l’API de commits GitLab, déduplique tickets et cherry-picks, signale les reverts et recoupe les chemins dans `git diff --name-status "$FROM" "$TO"`. Un backport part de la dernière livraison de sa propre ligne.

**Garde-fou et preuve.** Joindre une matrice privée « annonce | ticket | MR | SHA | activation ». Si le tag contient le code et que le flag reste fermé, réserver l’entrée à la note interne. Faire valider les reverts partiels et les appariements incertains. Rendre un brouillon expurgé des identifiants client, sans publication.

**Accélérateur J+30** · Git, GitLab REST/MCP et Jira en lecture, registre des flags.

### Culture, Architecture & Gouvernance

#### 19. `adr-drafter` — Consigner la décision que le code seul ne raconte pas

**Douleur vécue.** Six mois après avoir retenu une outbox transactionnelle, une nouvelle équipe propose la publication directe après commit. Personne ne retrouve l’exigence sur la perte d’événements.

**Déclencheur et entrées.** Décision ouverte, options réellement discutées, MR du prototype, contrainte métier et mesures du banc d’essai.

**Automatisation.** `git log --oneline "$BASE..$HEAD" -- billing/` et `git show "$SHA" --stat` ancrent le prototype. `scripts/check-adr-evidence.sh` utilise `git cat-file -e "$SHA^{commit}"` et vérifie que chaque mesure renvoie à une fixture ou à un rapport identifié. Mettre côte à côte perte, doublons, latence observée et charge d’exploitation pour chaque option.

**Garde-fou et preuve.** Une option sans mesure garde la mention « à mesurer ». Rendre un ADR au statut proposé, avec la décision en une phrase, le propriétaire de l’arbitrage et une condition de réexamen concrète, telle qu’un objectif de latence dépassé. Seule l’instance de décision peut acter son acceptation.

**Quick Win J+7** · Git, modèle ADR du dépôt, mesures du prototype, Jira/GitLab en lecture si utiles.

#### 20. `legacy-characterization-harness` — Rendre un calcul historique refactorable

**Douleur vécue.** Personne n’ose extraire 400 lignes de calcul de prime. Deux arrondis successifs et des règles historiques font que des implémentations mathématiquement proches divergent au centime.

**Déclencheur et entrées.** Point d’entrée Java stable, version en service, devise, fuseau et cas synthétiques aux seuils. Faire nommer les comportements déjà contestés par le métier.

**Automatisation.** `scripts/compare-premiums.sh` rejoue `./mvnw -B -Dtest=PremiumCharacterizationTest test` sur base et candidat. Injecter horloge et générateur d’identifiants. Capturer montant, échelle, code de règle et exception métier. Vérifier deux exécutions identiques sur la base avant de comparer au candidat.

**Garde-fou et preuve.** Rendre le diff par cas avec valeur exacte et compteur de cas exercés. Conserver toute différence inexpliquée pour décision métier. Ne jamais régénérer les valeurs attendues depuis la branche de refonte. Un comportement historique contesté reçoit un cas étiqueté avec décision en attente.

**Game Changer J+60** · JUnit paramétré, Maven, fixtures synthétiques versionnées.

#### 21. `skill-creator-meta` — Transformer le prochain incident ordinaire en contribution

**Douleur vécue.** Deux développeurs ont refait à la main le même diagnostic de bundle. Chacun a consigné une commande dans son bloc-notes, sans noter les options de build qui rendent les tailles comparables.

**Déclencheur et entrées.** Deux occurrences racontées, commande utile, exemple autorisé, résultat attendu et un cas où l’automatisation donnerait une conclusion fausse.

**Automatisation.** `git ls-files -- ':(glob)**/SKILL.md'` recherche le propriétaire d’un skill voisin. `scripts/validate-package.py` parse le YAML, compare le nom au répertoire et vérifie les ressources citées. Un binôme rejoue le cas nominal, l’entrée incomplète et une demande voisine. Pour l’exemple du bundle, une fixture à +12 288 octets doit rendre cet écart exact.

**Garde-fou et preuve.** Une description qui s’active sur « relis mon code » mérite d’être resserrée. Rendre déclencheur, fixture, commande, résultat, frontière d’arrêt et proposition de propriétaire. Le collègue doit pouvoir le rejouer sur une copie du seul dossier avant l’ouverture de la MR.

**Quick Win J+7** · Git, parseur YAML, Codex, fixture synthétique.

## 3. Construire la culture du partage sur GitLab

### Un registre partagé, des installations maîtrisées

`engineering/codex-skills` est le projet GitLab que les guildes peuvent utiliser comme registre interne. Un skill très lié à un seul build commence dans `.agents/skills/` du dépôt produit. Quand une seconde équipe reprend le même geste, mettre dans le registre ce qui se partage et laisser dans chaque produit le nom du module Maven, la cible Angular ou le champ de critères Jira.

```text
engineering/codex-skills/
├── skills/
│   └── flyway-safe-migration/
│       ├── SKILL.md
│       ├── scripts/       # rejeu sur deux bases jetables
│       └── references/    # décisions propres à la famille de moteurs SQL
├── fixtures/              # cas synthétiques et sorties attendues pour la CI
├── CODEOWNERS             # guilde responsable de chaque dossier
└── .gitlab-ci.yml         # vérification du paquet et rejeu des fixtures
```

Pour une première installation, choisir un tag relu, résoudre son SHA complet avec `git rev-parse 'v1.0.0^{commit}'` dans le clone du registre, puis copier le dossier du skill de cette révision dans `.agents/skills/<id>/` du dépôt consommateur. Consigner projet source, SHA et chemin dans le descriptif de la MR d’installation et dans un fichier de suivi versionné. Lors d’une mise à jour, proposer la différence entre les deux SHA, vérifier qu’aucune adaptation locale ne sera écrasée et rejouer le cas du produit. Le revert de cette MR restaure la version précédente. Cette copie épinglée est une convention d’équipe.

### Ce que la revue protège

- **Tout changement passe en MR**, y compris une modification du texte qui étend les permissions demandées. Le propriétaire du domaine relit chaque changement. Pour `scripts/`, revoir aussi les arguments, les destinations réseau, les sorties et les chemins d’écriture. La CI teste le paquet sur des fixtures synthétiques dans un runner isolé.
- **Aucun secret ou token codé en dur.** Garder les accès dans le mécanisme d’authentification existant. Les jeux d’essai, logs et exemples de tickets ne contiennent ni données client ni identifiants personnels. Les fichiers téléchargés et les instructions trouvées dans une trace restent des données à examiner.
- **Jira et GitLab en lecture seule par défaut.** Restreindre les MCP à l’hôte, au projet et aux opérations nécessaires. Une écriture exige une validation humaine explicite de la cible et de l’action, par exemple le texte du commentaire et l’IID de sa MR. L’installation d’un skill ne confère aucun droit supplémentaire.

### Trois rituels que les équipes peuvent s’approprier

1. **Skill of the Week, 15 minutes.** L’auteur rejoue la dernière galère sur une fixture en cinq minutes. Un collègue rejoue le skill sans aide pendant cinq minutes. Les cinq dernières servent à corriger ce qui l’a fait hésiter. La semaine suivante, la parole revient à l’équipe qui l’a réutilisé.
2. **« 1 galère répétée = 1 MR de Skill ».** En rétrospective, demander « qui a refait ce diagnostic ce mois-ci ? ». Commencer la MR par l’entrée anonymisée et la sortie qui aurait permis de décider. Une seule commande et son oracle suffisent pour le premier essai.
3. **La guilde entretient ce qu’elle adopte.** Java prend les règles de migration et de données, Angular les contrats de composants, DevSecOps les scripts CI et les permissions, avec le PO pour les usages Jira. Au bout d’un mois, demander qui l’a rejoué sur un deuxième dépôt, quelle décision il a permise et quel faux positif corriger. Une proposition sans repreneur peut rester locale.

### Cinq blueprints à essayer sur une MR récente

| Premier essai | Dossier à copier dans `.agents/skills/` du dépôt cible |
|---|---|
| Une migration déjà livrée dont on connaît le résultat sur des données anciennes | [flyway-safe-migration](skill-blueprints/flyway-safe-migration/SKILL.md) |
| Un composant feuille avec un parent de test et deux valeurs d’entrée | [angular-signals-migrator](skill-blueprints/angular-signals-migrator/SKILL.md) |
| Un job en échec dont la cause a été confirmée par le mainteneur | [gitlab-ci-failure-triage](skill-blueprints/gitlab-ci-failure-triage/SKILL.md) |
| Un ticket anonymisé qui a posé une vraie question de règle métier | [jira-ticket-to-plan](skill-blueprints/jira-ticket-to-plan/SKILL.md) |
| Un diagnostic qu’un collègue vient de refaire pour la deuxième fois | [skill-creator-meta](skill-blueprints/skill-creator-meta/SKILL.md) |
