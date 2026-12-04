---
name: flyway-safe-migration
description: "Relire une migration Flyway de MR Spring Boot avant livraison, vérifier son passage depuis la version déployée et sa compatibilité avec deux versions de l’application."
---

# Vérifier le passage de N−1 à N

Prends la révision réellement déployée, le SHA candidat, le module et la version du moteur SQL. Une branche cible suffit pour relire le diff. Pour conclure sur une montée de version, il faut aussi connaître le point de départ du déploiement.

1. **Inventorier.** Depuis la racine, exécute `git diff --name-status "$BASE" "$CANDIDATE" -- ':(glob)**/db/migration/**'` pour comparer les deux arbres livrés. Pour la revue d’une MR seule, comparer sa base de divergence à sa tête. Adapte le chemin aux `locations` Flyway du projet. Distingue nouvelles migrations versionnées, modifications de versions livrées et migrations répétables `R__`. Une version livrée réécrite appelle une nouvelle migration corrective. Pour une répétable, vérifie que la réapplication conserve les données.
2. **Lire le DDL et ses consommateurs.** Pour une colonne renommée, recherche l’ancien nom dans les entités JPA, les requêtes natives et les batchs de la version déployée. Décris la séquence de livraison précise qui permet à l’ancien binaire de continuer à lire **et écrire**. Pour un ajout `NOT NULL`, vérifie les lignes existantes et l’insertion effectuée par l’ancien binaire. Pour un index, relève le verrou attendu et la politique transactionnelle du moteur. Un volume synthétique ne prédit pas la durée d’un verrou en production.
3. **Rejouer en isolation.** Utilise le harnais de migration du projet seulement après avoir vérifié qu’il crée sa propre base éphémère, sans profil distant, callbacks externes ni secrets de production. Sur la base créée pour ce test, appliquer les scripts de la révision déployée, charger les cas synthétiques aux limites, puis appliquer le candidat. Une seconde base vide vérifie l’installation neuve. Exemple pour un projet Maven avec Failsafe et une classe dédiée, depuis son module :

   ```sh
   ./mvnw -B -Dit.test=FlywayUpgradeIT -DfailIfNoTests=true verify
   ```

   Remplace la classe par le test existant et emploie le wrapper à son vrai chemin. Contrôle le rapport `target/failsafe-reports/TEST-*.xml` de cette exécution : test attendu exécuté, zéro erreur, échec ou test ignoré. Le harnais doit appeler `Flyway.validate()` après migration, contrôler la valeur des données converties et rejouer les lectures/écritures applicatives ciblées. Si seul le démarrage à vide est testé, le passage N−1 → N reste **non vérifié**. [Sémantique de la validation Flyway](https://documentation.red-gate.com/flyway/reference/commands/validate)
4. **Décider.** Rends un tableau « migration | appelant exposé | observation | action avant déploiement ». Termine par les deux SHA, la version SQL, les commandes, les résultats des deux parcours et la stratégie de reprise. Par exemple, différer la suppression d’une colonne jusqu’au retrait de tous ses lecteurs. Cite uniquement des identifiants techniques et des compteurs agrégés.

Une cible dont l’isolation reste incertaine impose de s’arrêter à la revue statique. N’exécute ni `clean`, ni `repair`, ni DDL sur une instance partagée. Ce diagnostic ne publie rien dans GitLab ou Jira.

**Si la guilde industrialise le skill**, placer la séquence à deux révisions dans `scripts/replay-upgrade.sh` et les règles de verrouillage propres à chaque version du moteur dans `references/ddl.md`. Le protocole ci-dessus s’utilise aussi sans ces fichiers.
