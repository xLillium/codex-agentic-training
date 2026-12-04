# Guide Animateur — Formation Développement Agentique avec Codex

> **Rôle :** Architecte Logiciel / Tech Lead animant la session d'onboarding Codex  
> **Objectif de la journée :** Faire passer l'équipe d'une utilisation opportuniste ("chat + copier-coller") à une **pratique d'ingénierie agentique disciplinée, vérifiable et sécurisée** — tout en donnant envie d'expérimenter.

---

## 1. Posture culturelle : réussir l'adhésion de la salle

Dans toute équipe qui reçoit des licences Codex, vous aurez généralement trois profils dans la pièce :
1. **Les sceptiques expérimentés** (*« Je code plus vite sans IA, ça génère du code médiocre »*) → Ne les contredisez pas sur l'ancien usage chat. Montrez-leur que le **Harness Engineering**, les contraintes explicites et la review indépendante transforment l'agent en levier pour les tâches à forte friction (tests, refactors mécaniques, audit de edge cases, exploration de legacy).
2. **Les enthousiastes pressés** (*« Génial, j'accepte tout en auto »*) → Recadrez tôt : **la vitesse de génération n'est pas la vitesse de livraison**. Sans tests, sans lecture du diff et sans invariants métier, on accélère uniquement la production de dette (*AI slop*).
3. **Les curieux prudents** (*« Par où commencer ? Est-ce que je risque de casser mon repo ou fuiter un secret ? »*) → Donnez-leur des rails concrets dès les 15 premières minutes : `--sandbox read-only`, `/plan`, `AGENTS.md`, et la cheatsheet [CODEX-CHEATSHEET.md](CODEX-CHEATSHEET.md).

**Phrase boussole à répéter pendant la formation :**
> *« Avec Codex, votre valeur d'ingénieur ne diminue pas — elle monte d'un cran : moins de mécanique répétitive, plus de temps sur le design, les invariants métier, les cas limites et la preuve par les tests. »*

---

## 2. Conducteur détaillé (Format 3h30 — Demi-journée)

> **Variante express 2h00 :** Condensez la présentation à 35 min (gardez uniquement Démo 1 et Démo 3), faites les Missions 1, 2 et 4 en salle, et laissez les Missions 3 et 5 en défi autonome sur la semaine.

| Horaire | Durée | Séquence | Support & Objectif |
|---|---|---|---|
| **00:00 – 00:10** | 10 min | **Ouverture & Icebreaker** | Tour de table éclair : 1 frustration actuelle sur le dev quotidien, 1 crainte face aux agents IA. Posez le cadre : *expérimenter sans dogme, garder l'exigence d'ingénieur*. |
| **00:10 – 00:25** | 15 min | **Slides 1 à 5 : Paradigme, Boucle Agentique, Surfaces & O-C-C-V** | [presentation/index.html](../presentation/index.html) — Échelle de maturité 0→4, pourquoi la boucle outil + test tue l'hallucination, choix CLI / App / IDE / Cloud, framework **O-C-C-V**. |
| **00:25 – 00:30** | 5 min | **Micro-Démo 1 (Live)** | `codex --sandbox read-only` + `/plan` sur `hands-on/pulse-api` pour auditer l'architecture sans toucher un fichier. |
| **00:30 – 00:45** | 15 min | **Slides 6 à 11 : Context (`AGENTS.md`), Skills, Harness, Sécurité, Slash Commands & MCP** | Différence `AGENTS.md` (always-on) vs `SKILL.md` (progressive disclosure), Harness Engineering, sandbox & trust boundary, `/compact` et `/review`. |
| **00:45 – 00:50** | 5 min | **Micro-Démo 2 (Live)** | Comparer `codex debug prompt-input` avec le starter `AGENTS.md` vs `hands-on/solutions/AGENTS.gold.md` (montrer concrètement le contexte injecté). |
| **00:50 – 01:00** | 10 min | **Slides 12 à 18 : Worktrees, Qualité/Review, Anti-Patterns, Culture & Intro `PulseAPI`** | Parallélisme Tech Lead, règle *Author ≠ Reviewer*, 7 anti-patterns, présentation des 5 missions. |
| **01:00 – 01:10** | 10 min | **Pause & Check environnement** | Chaque dev exécute `node -v`, `npm test`, `npm run lint` dans `hands-on/pulse-api` et vérifie son accès Codex. |
| **01:10 – 01:25** | 15 min | **Hands-On — Mission 1** | Exploration read-only & `/plan` → `notes/mission1-audit.md` + `npm run check:m1`. |
| **01:25 – 01:55** | 30 min | **Hands-On — Mission 2** | Refonte `AGENTS.md` + bugfix TDD (`src/pricing.js` & `src/ledger.js`) + `npm run check:m2`. **Mini-débrief 5 min** : comparez deux `AGENTS.md` de la salle. |
| **01:55 – 02:25** | 30 min | **Hands-On — Mission 3** | Feature `GET /api/invoices/export` (pagination curseur, `json\|ndjson`, validation 400) + `/diff` + `/compact` + `npm run check:m3`. |
| **02:25 – 02:50** | 25 min | **Hands-On — Mission 4 + Micro-Démo 3** | Création du Skill `.agents/skills/security-audit/SKILL.md` + `/review` (`codex review --uncommitted`) + correctifs `src/webhooks.js` & `src/auth.js`/`src/server.js` + `npm run check:m4`. |
| **02:50 – 03:15** | 25 min | **Hands-On — Mission 5 (Boss Level)** | Deux Git worktrees parallèles (`src/metrics.js` + `GET /api/metrics` et `src/retry-queue.js`), merge `--no-ff`, check headless `codex exec --sandbox read-only` + `npm run check:all`. |
| **03:15 – 03:30** | 15 min | **Débrief collectif & Plan 30-60-90 jours** | Retours à chaud, 3 engagements d'équipe dès demain, distribution de [CODEX-CHEATSHEET.md](CODEX-CHEATSHEET.md). |

---

## 3. Scripts des 3 Micro-Démos Live (et Plan B hors-ligne)

> **Règle d'or en démo live :** Préparez votre terminal dans une copie dédiée de `hands-on/pulse-api` (jamais le repo original non sauvegardé) avec une police >= 16 pt et un contraste élevé.

### Démo 1 — Explorer sans risque (`--sandbox read-only` + `/plan`)
- **But :** Rassurer immédiatement les devs sceptiques et montrer que l'agent lit le vrai code au lieu d'inventer.
- **Commande :**
  ```bash
  cd hands-on/pulse-api
  codex --sandbox read-only
  ```
- **Prompt live :**
  > `/plan Analyse @src/server.js, @src/pricing.js, @src/ledger.js, @src/webhooks.js et @src/auth.js. Résume l'architecture en 5 puces et liste 3 risques métier ou sécurité concrets avec fichier:ligne. Ne modifie aucun fichier.`
- **Ce qu'il faut pointer à l'écran :** La lecture ciblée des fichiers, les citations exactes `fichier:ligne`, et le fait que la sandbox `read-only` garantit mécaniquement zéro écriture accidentelle.
- **Plan B (si réseau/API lent) :** Affichez `hands-on/solutions/mission1-audit.gold.md` et commentez la structure attendue.

### Démo 2 — Rendre visible le Context Engineering (`codex debug prompt-input`)
- **But :** Démystifier `AGENTS.md` en montrant que c'est un fichier déterministe lu au démarrage et soumis à un budget de contexte.
- **Commande :**
  ```bash
  codex debug prompt-input
  ```
- **Ce qu'il faut pointer à l'écran :** Comparez le `AGENTS.md` pauvre du starter (aucune commande de test, aucun invariant centimes) avec `hands-on/solutions/AGENTS.gold.md` (<120 lignes, commandes exactes, invariants et règles *Do Not*). Expliquez pourquoi un `AGENTS.md` de 600 lignes dilue l'attention du modèle.
- **Plan B :** Ouvrez les deux fichiers côte à côte (`hands-on/pulse-api/AGENTS.md` vs `hands-on/solutions/AGENTS.gold.md`) dans votre éditeur.

### Démo 3 — La règle *Author ≠ Reviewer* (`codex review --uncommitted`)
- **But :** Prouver qu'une session fraîche spécialisée en review attrape des bugs subtils que le développeur (ou l'agent auteur) a manqués.
- **Commande :**
  ```bash
  codex review --uncommitted
  ```
- **Ce qu'il faut pointer à l'écran :** La vérification de la frontière de confiance sur `src/webhooks.js` (le starter rejette tout par défaut *fail-closed* : la revue vérifie l'usage de `crypto.timingSafeEqual` avec contrôle de longueur et la fenêtre anti-replay `±300s`) et la preuve d'isolation multi-tenant sur `src/auth.js`/`src/server.js` (lectures et exports).
- **Plan B :** Projetez la checklist de `hands-on/solutions/security-audit-SKILL.md` et montrez le diff entre le starter `src/webhooks.js` et `hands-on/solutions/patches/src/webhooks.js`.

---

## 4. Repères de coaching par mission (`PulseAPI`)

Pendant les phases hands-on, circulez dans la salle plutôt que de rester au bureau. Voici quoi observer :

| Mission | Piège fréquent des participants | Coup de pouce de l'architecte |
|---|---|---|
| **M1 — Read-only & `/plan`** | Lancer un prompt vague (*« explique le projet »*) ou oublier `--sandbox read-only`. | Encouragez à citer explicitement `@src/pricing.js`, `@src/ledger.js`, `@src/webhooks.js`, `@src/auth.js` et demander `fichier:ligne`. |
| **M2 — `AGENTS.md` + Bugfix TDD** | Écrire un roman de 300 lignes dans `AGENTS.md`, ou corriger le bug sans écrire d'abord un test qui échoue. | Rappelez les 2 invariants : **calcul entier en centimes** dans `src/pricing.js` et **idempotence stricte (replay identique = même facture, payload différent = 409)** dans `src/ledger.js`. Exigez `npm test` + `npm run lint` après chaque changement. |
| **M3 — `GET /api/invoices/export`** | Ne pas borner les cas d'erreur (`limit=0`, `limit=999`, `format=xml`, curseur corrompu) ou casser la pagination sur la dernière page. | Invitez à utiliser `/plan` pour figer le contrat d'interface avant de coder, puis `/diff` et `/compact` avant d'enchaîner sur M4. |
| **M4 — Skill & Sécurité** | Copier tout le guide sécu dans `AGENTS.md` au lieu de créer un `SKILL.md` dédié, ou oublier la vérification de longueur avant `crypto.timingSafeEqual` (qui lève une exception `RangeError` si les buffers diffèrent en taille !). | Soulignez la différence entre `AGENTS.md` (règles permanentes) et `.agents/skills/security-audit/SKILL.md` (chargé à la demande). Montrez le test d'isolation inter-tenant (`tenant-beta` ne doit jamais voir les factures de `tenant-acme`). |
| **M5 — Worktrees & `codex exec`** | Créer les worktrees sur la même branche ou éditer `src/server.js` depuis les 2 worktrees en même temps (conflit garanti). | Insistez sur la **table d'ownership disjointe** : Worktree A crée `src/metrics.js` (+ branchement `GET /api/metrics`), Worktree B crée `src/retry-queue.js` (+ tests unitaires dédiés) sans toucher `src/server.js`. Fusion propre `git merge --no-ff`, puis `git worktree remove`. |

> **Rattrapage express :** Si un binôme bloque sur M2 ou M3 et risque de rater M4/M5, vous pouvez leur fournir le patch ciblé depuis `hands-on/solutions/patches/` afin que tout le monde vive l'expérience Skill/Review et Worktrees.

---

## 5. Foire aux objections (Réponses d'Architecte)

### « Je code plus vite moi-même que d'écrire un bon prompt. »
> C'est souvent vrai sur une modification triviale de 5 lignes — et dans ce cas, **faites-le à la main** ! L'agent est rentable dès qu'il y a exploration multi-fichiers, boilerplate testable, cas limites fastidieux, migration ou double revue. Le vrai gain vient aussi du parallélisme (Mission 5) : pendant que Codex implémente un module bien spécifié dans un worktree, vous concevez le suivant ou revoyez une PR.

### « Ça va remplir nos repos de code généré incompréhensible (AI slop). »
> Uniquement si on laisse tomber nos standards d'ingénierie. La règle est simple : **l'auteur de la PR reste 100 % propriétaire de chaque ligne mergée**. On impose le même harness (lint, types, tests comportementaux, revue croisée) et des diffs petits, atomiques et lisibles.

### « Nos repos legacy n'ont presque pas de tests : le Harness Engineering ne s'applique pas chez nous ! »
> C'est justement le cas d'usage le plus puissant de Codex : **commencer par écrire des tests de caractérisation** (*golden master / characterization tests*) sur le comportement actuel avant tout refactor. On construit le filet de sécurité en 15 minutes au lieu de 2 jours.

### « Quid de la confidentialité, des secrets et des commandes destructrices ? »
> Trois garde-fous non négociables : (1) licences entreprise avec politique *zero data retention* selon le contrat de l'organisation, (2) jamais de `.env`, tokens ou données clients réelles dans les prompts ni dans `AGENTS.md`, (3) sandbox `read-only` pour l'exploration, `workspace-write` au quotidien, et `--yolo` / `danger-full-access` **strictement interdit** hors conteneur jetable isolé.

### « Les juniors ne vont plus apprendre les fondamentaux. »
> Si un junior copie-colle sans comprendre, oui. Si on l'encourage à utiliser `/plan`, demander des explications `fichier:ligne`, écrire les scénarios d'acceptation avant le code et défendre son diff en code review, il voit **10× plus de patterns d'architecture et de tests** en un trimestre qu'en travaillant seul.

---

## 6. Plan d'adoption d'équipe 30 – 60 – 90 jours

Ne laissez pas l'énergie de la formation retomber le lundi matin. Proposez ce jalonnement concret à votre équipe :

### J+30 — Fondations & Hygiène (Objectif : chaque repo actif est "agent-ready")
- Créer un `AGENTS.md` concis (< 150 lignes) sur les 3 dépôts principaux de l'équipe (commandes build/test/lint, architecture, règles *Do Not*).
- Partager un `.codex/config.toml` recommandé et la [CODEX-CHEATSHEET.md](CODEX-CHEATSHEET.md) sur l'intranet/wiki.
- Rituel hebdomadaire de 20 min (*« Codex Show & Tell »*) : 2 devs montrent un prompt qui a brillé et 1 échec instructif.

### J+60 — Capitalisation & Qualité (Objectif : réutiliser les savoir-faire)
- Créer 2 à 3 **Agent Skills** d'équipe versionnés (ex. : `pr-readiness`, `security-audit`, `db-migration-checklist`, `new-endpoint`).
- Généraliser la revue préalable `/review` (ou `@codex review` sur PR) avant de solliciter un relecteur humain.
- Renforcer la vitesse des tests unitaires/intégration (< 10 s sur le scope local) pour accélérer les boucles agentiques.

### J+90 — Passage à l'échelle (Objectif : workflows parallèles & CI)
- Connecter 1 ou 2 serveurs **MCP** internes utiles et sûrs (documentation interne, tracker d'issues, schémas en lecture seule).
- Adopter les **Git Worktrees** (ou Codex App multi-threads) pour les tâches parallèles et les correctifs urgents sans polluer la branche courante.
- Intégrer une première vérification headless `codex exec --sandbox read-only` en CI (ex. : détection de régressions de contrat, audit de docs ou triage de logs).

### Métriques à suivre (et pièges à éviter)

| À NE PAS mesurer (Vanity Metrics) | À MESURER (Ingénierie réelle) |
|---|---|
| Nombre de lignes de code générées par IA | Lead time entre ouverture et merge de PR |
| Pourcentage de commits "écrits par Codex" | Taux de régressions / incidents post-merge |
| Nombre brut de prompts envoyés par dev | Couverture des cas limites & temps moyen de code review |
| | Satisfaction développeur & nombre de Skills / `AGENTS.md` maintenus |

---

## 7. Atelier d'inspiration (10 min) : de consommateur à créateur de Skills (Java · Angular · GitLab · Jira)

À la fin du débrief (ou juste après la Slide 7), ouvrez [presentation/skills-catalogue.html](../presentation/skills-catalogue.html) (et partagez [CATALOGUE-SKILLS-JAVA-ANGULAR-GITLAB-JIRA.md](CATALOGUE-SKILLS-JAVA-ANGULAR-GITLAB-JIRA.md) + les 5 anatomies d'exemple dans [skill-blueprints/](skill-blueprints/)).

**Message clé à dire explicitement à la salle :**
> *« Je ne suis pas là pour vous donner une boîte de skills tout faits à consommer passivement. Ce que je veux, c'est le réflexe : dès que vous vous surprenez à reprompter une deuxième fois la même galère Java, Angular, GitLab ou Jira, vous en faites VOTRE skill avec vos conventions et vous le partagez à l'équipe. »*

1. **Allumez l'étincelle avec 2 pistes concrètes (3 min) :** montrez comment une douleur vécue (ex. une migration Flyway qui verrouille en prod, un `.subscribe()` Angular qui fuit, ou un pipeline GitLab rouge) devient un skill maison avec une commande de preuve — pas un prompt jetable.
2. **Tour de table « Règle des 2 fois » (5 min) :** « Quelle tâche répétitive de votre dernier sprint avez-vous expliquée ou repromptée ≥ 2 fois ? » — notez les 3 meilleures idées et formez 3 binômes volontaires pour créer le premier vrai skill maison cette semaine (en s'aidant de `$skill-creator-meta`).
3. **Annoncez le rituel de partage (2 min) :** un dépôt GitLab partagé `engineering/codex-skills` + 15 min de *Skill of the Week* chaque semaine (1 dev, 1 galère vécue, 1 skill créé maison, 1 démo live).
