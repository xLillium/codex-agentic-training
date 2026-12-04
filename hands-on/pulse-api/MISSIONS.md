# PulseAPI · cinq missions avec Codex

Une importation de factures s’interrompt à mi-parcours. Votre collègue veut la relancer. Pouvez-vous lui garantir qu’aucune facture ne sera comptée deux fois et que le total en centimes sera exact ? Vous allez établir ce contrat, l’étendre à un export, puis livrer les preuves qui permettront à une autre équipe de reprendre le service.

Travaillez en binôme. Le pilote formule la demande et lit le diff. Le navigateur choisit un exemple qui pourrait contredire le résultat. Échangez les rôles après chaque mission. Conservez un petit commit par mission pour pouvoir relire vos décisions.

## Démarrage · deux minutes

Depuis la racine du dépôt, avec Node.js ≥ 20, npm, Git et Codex CLI déjà disponibles :

```sh
cd hands-on/pulse-api
node --version
npm test
npm run lint
codex --version
codex login status
```

Attendu au départ : quatre tests et un lint verts. Aucun `npm install` à lancer. Le kata et ses contrôles tournent hors ligne. Les sessions avec Codex utilisent l’accès de votre organisation. Si la session est déconnectée, exécutez `codex login` et suivez le parcours proposé. Sous Windows, `npm.cmd` remplace `npm` si PowerShell bloque son lanceur. En mode `--sandbox workspace-write`, si l'écoute locale `127.0.0.1` des tests HTTP est bloquée par la sandbox réseau par défaut, approuvez la commande de test lorsqu'elle est proposée (ou lancez `npm test` dans un second terminal).

Le serveur écoute sur `127.0.0.1:3000` avec `npm start` et s’arrête avec Ctrl+C. Les tests choisissent un port libre et ferment leur serveur. Chaque `check:mX` doit être rouge avant son exercice et vert après. Le contrôle final exige les cinq missions.

**Règle du jeu.** Travaillez dans ce kata, avec ses fixtures publiques. Laissez le corrigé dans `../solutions` pour le débrief. Gardez les vérificateurs intacts. Dans les prompts, O = objectif observable, C = contexte utile, C = contraintes de modification, V = vérification indépendante. Relisez une assertion et expliquez pourquoi elle échouerait avec le comportement initial.

Les blocs `sh` sont des commandes de terminal. Les commandes commençant par une barre oblique se saisissent dans la session interactive Codex. L’exemple de configuration est inactif. Les options explicites ci-dessous suffisent. Consultez l’aide locale si votre version du CLI diffère. [Commandes Codex](https://developers.openai.com/codex/cli/reference) · [Configuration](https://developers.openai.com/codex/config-reference)

## Mission 1 · Lire avant de déléguer

**Objectif.** Remettre à l’équipe une note permettant de choisir le premier correctif. **Compétences.** Exploration en lecture seule, découverte du contexte et hiérarchisation des hypothèses.

1. Lancez `codex --sandbox read-only`. Saisissez `/plan`, puis le prompt ci-dessous. Demandez les emplacements du code et le comportement effectivement couvert par chaque test.
2. Choisissez une observation et retrouvez-la vous-même dans le fichier cité. Dans le terminal, `codex debug prompt-input --help` décrit l’inspection du contexte. Dans le kata, `codex debug prompt-input "Résume les consignes de ce dépôt"` permet de repérer le texte de l’AGENTS.md chargé. Cette commande expérimentale dépend de la version du CLI. Consultez sa sortie localement.
3. Rédigez vous-même `notes/mission1-audit.md` dans votre éditeur (créez le dossier). Comptez au moins 400 caractères et citez les quatre modules demandés.

**Anti-pattern.** « Optimise tout le dépôt. »

**Pro-pattern · prompt O-C-C-V**

> O — Je dois décider si une importation interrompue peut être relancée. Prépare quatre observations classées par impact.
> C — Suis POST /api/invoices et la réception d’un paiement. Lis pricing.js, ledger.js, webhooks.js, auth.js et les tests de départ.
> C — Reste en lecture seule. Pour chaque observation, distingue fait dans le code, hypothèse et décision métier à prendre.
> V — Cite la fonction et le test existant, puis propose un exemple chiffré ou une assertion manquante. Je vérifierai une référence avant de rédiger la note.

**Validation.** `npm run check:m1`. Faites expliquer par votre binôme le risque principal et l’observation qui le justifie.

**Bonus.** Formulez une question dont la réponse changerait l’ordre des missions.

## Mission 2 · Transformer un incident en contrat

**Objectif.** Obtenir une facture exacte et rendre les reprises fiables. **Compétences.** Instructions persistantes, cycle test rouge → correction → test vert, lecture d’un diff.

1. Fermez la session en lecture seule. Lancez `codex --sandbox workspace-write --ask-for-approval on-request`. Demandez d’abord un test de régression. Lisez son premier échec avant de demander le correctif.
2. Faites préciser dans `AGENTS.md` les commandes, les modules, les invariants et les limites de modification. Le contrôle attend au moins 25 lignes. Rouvrez une session si vous voulez vérifier la prise en compte des nouvelles consignes.
3. Dans Codex, tapez `/diff`. Vérifiez que le changement résout aussi le rejeu, même si deux tenants utilisent la même clé.

**Anti-pattern.** « Arrondis le total et fais passer les tests. »

**Pro-pattern · prompt O-C-C-V**

> O — Garantir des montants en centimes entiers et un seul enregistrement par rejeu identique.
> C — Lis ma note M1, input.js, pricing.js, ledger.js. Le prix unitaire est en euros (jusqu’à quatre décimales). Arrondis chaque prix au centime, demi vers le haut, avant de multiplier par la quantité. Applique une remise globale en points de base, arrondis-la, puis calcule et arrondis la TVA sur le net.
> C — Préserve calculateInvoiceTotals(input) et les quatre champs *Cents. Garde createInvoice(tenantId, payload, idempotencyKey). La clé appartient au tenant. Un contenu métier identique restitue la facture initiale ; un contenu différent produit 409. Sans clé, chaque appel crée une facture.
> V — Montre d’abord le test rouge pour 10,005 × 3 = 3 003 centimes. Teste aussi 19,99 × 3, remise 12,5 %, TVA 20 % (6 296 centimes TTC), le rejeu et le conflit. Mets à jour AGENTS.md, exécute npm test, npm run lint et le contrôle M2.

**Validation.** `npm run check:m2`. Expliquez à quel moment chaque arrondi a lieu.

**Bonus.** Essayez une nouvelle création après `resetLedger()` ou deux objets métier dont les propriétés arrivent dans des ordres différents.

## Mission 3 · Livrer une tranche verticale

**Objectif.** Permettre à la comptabilité de parcourir toutes ses factures. **Compétences.** Définition d’un contrat HTTP, plan incrémental, gestion du contexte.

1. Relancez Codex dans le kata avec `codex --sandbox workspace-write`. Utilisez `/plan` pour faire décrire les deux premières pages d’un jeu de cinq factures. Validez le plan et démarrez son implémentation dans la session.
2. Faites ajouter la route d’export avant la route générique par ID. Utilisez `/diff`. Contrôlez que le curseur provient du jeu de résultats visible.
3. Avant `/compact`, demandez à l’agent de résumer le contrat de réponse et les tests restant à faire. Après la compaction, faites-lui restituer les bornes du paramètre limit.

**Anti-pattern.** « Fais-moi un export standard. »

**Pro-pattern · prompt O-C-C-V**

> O — Livrer GET /api/invoices/export avec parcours stable dans l’ordre de création.
> C — Une facture a un status draft ou paid. L’acteur vient de x-api-key. Filtre d’abord son tenant, puis le status demandé, puis la page.
> C — limit de 1 à 100 (25 par défaut), cursor = ID final de la page précédente, format=json par défaut ou ndjson. JSON renvoie {items,nextCursor}, avec null en fin de parcours. NDJSON renvoie une facture JSON par ligne, Content-Type application/x-ndjson et x-next-cursor seulement s’il reste une page. Zéro résultat donne zéro ligne. Réponds 400 à tout limit, cursor (y compris `cursor=` vide), status ou format invalide. Si tenant est fourni dans la query, il doit correspondre à l’acteur.
> V — Parcours cinq lignes par pages de deux dans chaque format, compare la liste complète aux IDs attendus, vérifie le filtre et les erreurs. Exécute le contrôle M3.

**Validation.** `npm run check:m3`. Demandez au navigateur de prédire le dernier curseur et le contenu du dernier lot.

**Bonus.** Ajoutez une facture entre deux appels. Expliquez ce que voit le client avec cet ordre de création.

## Mission 4 · Faire relire une frontière de confiance

**Objectif.** Accepter les événements authentiques récents et vérifier l’isolation des lectures. Le starter refuse tous les webhooks. **Compétences.** Revue ciblée, séparation auteur/relecteur et extraction d’une procédure en Agent Skill.

1. Avec `codex --sandbox workspace-write`, lisez l’exemple `.agents/skills/pr-readiness/SKILL.md`. Faites rédiger une skill courte dans `.agents/skills/security-audit/SKILL.md`, avec un frontmatter YAML `name: security-audit` et une description qui dit quand la déclencher.
2. Faites corriger la vérification, puis saisissez `/review` et choisissez les changements non commités. Dans un second terminal, `codex review --uncommitted` permet la même revue sans session interactive.
3. Relisez chaque constat avec le code et son test. Dans une nouvelle session, invoquez explicitement `$security-audit` pour vérifier que sa procédure est utilisable.

**Anti-pattern.** « Certifie que l’API est sécurisée. »

**Pro-pattern · prompt O-C-C-V**

> O — Un paiement signé valide doit recevoir 202. Une signature invalide, une date trop éloignée ou une lecture hors tenant doivent être refusées.
> C — verifyWebhookSignature reçoit {rawBody, signature, timestamp, secret, nowSeconds}. Le HMAC SHA-256 couvre le timestamp décimal ASCII en secondes, un point, puis les octets exacts du corps. Les en-têtes sont x-timestamp et x-signature (hexadécimal). L’horloge par défaut donne les secondes Unix.
> C — Valide le format et la longueur, utilise crypto.timingSafeEqual sur les buffers et accepte une dérive absolue de 300 secondes incluses. Utilise uniquement les identités de démonstration et les fixtures locales. Conserve le contrôle de tenant pour la lecture et l’export, y compris pour un admin. Écris une skill de revue réutilisable en français.
> V — Teste les bornes ±300 et ±301, la longueur invalide et l’événement frais. Relie chaque décision d’accès à son test positif ou négatif. Exécute le contrôle M4 puis fais relire le diff.

**Validation.** `npm run check:m4`. Une fenêtre de fraîcheur limite la durée du rejeu. Identifiez la donnée supplémentaire nécessaire pour dédupliquer deux événements valides dans cette fenêtre. [Agent Skills](https://developers.openai.com/codex/skills)

**Bonus.** Décrivez dans la skill le critère qui permet de clore un constat issu de la revue.

## Mission 5 · Intégrer deux changements indépendants

**Objectif.** Donner à l’admin un bilan de son tenant et fournir une file de reprise testable. **Compétences.** Découpage par interfaces, worktrees Git, vérification non interactive et intégration.

1. Commitez vos changements M1 à M4 sur votre branche d’atelier. Depuis la racine Git, créez un second worktree. Les deux personnes partent ainsi du même commit :

```sh
git worktree add -b kata-m5-queue ../pulse-queue HEAD
```

2. Le pilote travaille dans le kata initial sur `src/metrics.js`, `src/server.js` et un test dédié. Dans un autre terminal, le navigateur va dans `../pulse-queue/hands-on/pulse-api` depuis la racine Git initiale et prend `src/retry-queue.js` avec son propre fichier de tests. Chaque personne lance `codex --sandbox workspace-write`. En solo, réalisez les deux lots successivement. Un worktree contient uniquement les changements déjà commités de la branche source.
3. Faites tester et commiter le lot queue dans le second worktree. Commitez le lot metrics dans le premier. Depuis la branche initiale, exécutez `git merge kata-m5-queue`, puis validez l’ensemble. Une fois la fusion vérifiée, fermez les sessions du second worktree et lancez depuis la racine initiale `git worktree remove ../pulse-queue`.
4. Depuis le kata intégré, lancez une dernière lecture non interactive :

```sh
codex exec --sandbox read-only "Lis AGENTS.md et les tests de M5. Rattache chaque critère d’acceptation à une assertion et cite une limite résiduelle."
```

**Anti-pattern.** « Deux agents améliorent toute l’API en parallèle. »

**Pro-pattern · prompt O-C-C-V** (chaque binôme garde uniquement son lot)

> O — Lot metrics : donner à l’admin d’un tenant une vue exacte de l’activité. Lot queue : réessayer un job transitoirement indisponible jusqu’au succès ou au plafond.
> C — GET /api/metrics renvoie 403 au membre. Pour l’admin, invoiceCount et totalVolumeCents proviennent du ledger du tenant. errorCount compte ses réponses authentifiées de statut ≥ 400. avgLatencyMs est la moyenne des durées de ses requêtes authentifiées, erreurs comprises, zéro sans historique. Exclure /health, les webhooks et GET /api/metrics des mesures. createApp({nowMs}) accepte une horloge en millisecondes.
> C — La classe exportée RetryQueue({clock,baseDelayMs,maxAttempts}) expose enqueue(fn) → id, await runDue() et getDeadLetters(). Une première tentative est due immédiatement. Après échec, prochain délai = baseDelayMs × 2^(tentatives − 1). Au plafond, ranger {id,attempts,reason} en dead letter. Retirer un succès. La queue reste en mémoire, sans timer ni service externe. Chacun modifie son lot et ses tests.
> V — Pour metrics, tester un rejeu, un 404 et l’activité de deux tenants. Pour queue, avancer une fausse horloge à 0, 9, 10, 29 et 30 ms, avec base 10 et plafond 3. Après fusion, exécuter les cinq contrôles et identifier le test qui détecterait un doublon.

**Validation.** `npm run check:m5`, puis `npm run check:all`. Votre binôme doit pouvoir expliquer le passage du deuxième au troisième essai et le dénominateur de la latence moyenne.

**Bonus.** Lancez deux appels concurrents à `runDue()` sur le même lot et vérifiez qu’une tentative ne s’exécute qu’une fois.

## Débrief · transmettre le changement

En une minute, montrez une exigence qui était ambiguë, le test qui l’a rendue explicite et la ligne de code qui la satisfait. Échangez les rôles une dernière fois : votre binôme doit pouvoir refaire la preuve dans un terminal neuf. Notez une consigne à garder dans AGENTS.md et une décision qui mérite encore une revue humaine.
