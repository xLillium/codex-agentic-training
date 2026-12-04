# Kit de Formation — Développement Agentique avec Codex (0 → Hero)

> **Public :** Équipes de développement logiciel venant de recevoir leurs licences OpenAI Codex  
> **Animation :** Architecte Logiciel / Tech Lead  
> **Format :** Demi-journée (~3h30) — 1h de présentation + démos live, 2h15 de hands-on progressif, 15 min de débrief & feuille de route 30-60-90 jours  
> **Prérequis techniques :** Node.js >= 20, Git, Codex CLI (ou Codex App / Extension IDE). **Zéro `npm install` requis** pour le lab (fonctionne hors-ligne et derrière proxy d'entreprise).

---

## Contenu du kit

| Dossier / Fichier | Rôle |
|---|---|
| [presentation/index.html](presentation/index.html) | **Présentation interactive autonome (18 slides)** : design éditorial sombre/clair, schémas SVG d'architecture, notes orateur intégrées (`N`), vue grille (`O`), plein écran (`F`), export PDF (`Ctrl+P`). |
| [presentation/skills-catalogue.html](presentation/skills-catalogue.html) | **21 pistes d'inspiration Skills (Java · Angular · GitLab · Jira)** : page interactive conçue pour lancer le réflexe *builder & partage* (« fait 2 fois = faites-en un Skill maison »), filtres par domaine/maturité/recherche `/` et exemples d'anatomie `SKILL.md` à adapter. |
| [docs/CATALOGUE-SKILLS-JAVA-ANGULAR-GITLAB-JIRA.md](docs/CATALOGUE-SKILLS-JAVA-ANGULAR-GITLAB-JIRA.md) | **Guide d'inspiration & Playbook *GitLab Skill Registry*** : 21 pistes concrètes (zéro slop), filtre anti-slop, gouvernance `engineering/codex-skills` et rituel hebdo de partage. |
| [docs/skill-blueprints/](docs/skill-blueprints/) | **5 anatomies d'exemple `SKILL.md` (points de départ à adapter)** : `flyway-safe-migration`, `angular-signals-migrator`, `gitlab-ci-failure-triage`, `jira-ticket-to-plan` et `skill-creator-meta`. |
| [docs/GUIDE-ANIMATEUR.md](docs/GUIDE-ANIMATEUR.md) | **Conducteur de l'Architecte** : minutage précis, scripts de 3 démos live (avec plan B), réponses aux objections d'équipe, repères de débrief par mission et plan d'adoption 30-60-90 jours. |
| [docs/CODEX-CHEATSHEET.md](docs/CODEX-CHEATSHEET.md) | **Mémo développeur 1 page** : framework O-C-C-V, slash commands, CLI flags, checklist `AGENTS.md`, squelette `SKILL.md`, Git worktrees et règles sécurité. |
| [hands-on/pulse-api/](hands-on/pulse-api/) | **Repo starter exécutable (`PulseAPI`)** : microservice REST de facturation & webhooks (Node >=20, 0 dépendance npm) avec bugs métier réalistes, pièges sécurité, `AGENTS.md` minimal, `.codex/config.toml.example`, starter Skill et vérificateur automatique des 5 missions. |
| [hands-on/pulse-api/MISSIONS.md](hands-on/pulse-api/MISSIONS.md) | **Workbook participant (5 missions 0 → Hero)** : prompts Avant/Après, commandes Codex exactes, validations exécutables et bonus. |
| [hands-on/solutions/](hands-on/solutions/) | **Solutions de référence formateur** : `AGENTS.gold.md`, `security-audit-SKILL.md`, correctifs complets et script automatisé `verify-solutions.mjs` (exécuté en dossier temporaire sans modifier le starter). |

---

## Démarrage rapide (2 minutes)

### 1. Ouvrir la présentation (Animateur)

Ouvrez directement [presentation/index.html](presentation/index.html) dans votre navigateur (Chrome, Edge, Firefox ou Safari — aucun serveur ni CDN requis).

Raccourcis utiles pendant la session :
- `→` / `Espace` / `←` : naviguer entre les slides
- `N` : afficher/masquer les **notes animateur** (timing, points clés, transitions démos)
- `O` : vue **grille panoramique** de toutes les slides
- `T` : basculer thème **sombre / clair** (pratique selon le vidéoprojecteur)
- `F` : plein écran

### 2. Vérifier l'environnement du Hands-On (Participants)

```bash
cd hands-on/pulse-api
node -v          # >= 20.x recommandé
npm test         # Doit passer (tests baseline verts)
npm run lint     # Doit passer (0 erreur)
```

Puis ouvrez [hands-on/pulse-api/MISSIONS.md](hands-on/pulse-api/MISSIONS.md) et commencez la **Mission 1**.

### 3. Vérifier les solutions de référence (Animateur, avant l'atelier)

```bash
cd hands-on/solutions
node verify-solutions.mjs
```

Ce script applique les solutions dans un répertoire temporaire isolé, exécute `npm test`, `npm run lint` et `node scripts/check-mission.mjs all`, puis nettoie le dossier temporaire sans jamais altérer le starter `hands-on/pulse-api/`.

---

## Progression pédagogique : de 0 à Hero en 5 missions

| Mission | Niveau | Compétences Codex SOTA pratiquées | Cible `PulseAPI` |
|---|---|---|---|
| **Mission 1** | Niv 1 — Exploration sûre | `--sandbox read-only`, `@file`, `/plan` avant tout edit | Cartographie → `notes/mission1-audit.md` |
| **Mission 2** | Niv 2 — Contexte & TDD | `AGENTS.md`, `codex debug prompt-input`, prompt **O-C-C-V**, boucle Red-Green | Bugs arrondi centimes (`src/pricing.js`) & idempotence (`src/ledger.js`) |
| **Mission 3** | Niv 3 — Harness Engineering | `/plan` validé, `/diff`, `/compact`, contrat API exécutable | Feature `GET /api/invoices/export` (curseur, `json\|ndjson`, validation 400) |
| **Mission 4** | Niv 3+ — Skills & Review | Agent Skill (`SKILL.md`), progressive disclosure, `/review` (`codex review --uncommitted`) | Vérification webhook `timingSafeEqual` / anti-replay ±300s (`src/webhooks.js`) & preuve d'isolation multi-tenant (`src/auth.js`, `src/server.js`) |
| **Mission 5** | Niv 4 — Tech Lead Agentique | **Git Worktrees** parallèles, ownership disjoint, intégration `--no-ff`, `codex exec` CI | `src/metrics.js` (`GET /api/metrics` admin) + `src/retry-queue.js` (backoff exponentiel + DLQ) |

---

## Prochaine étape pour l'animateur

Lisez [docs/GUIDE-ANIMATEUR.md](docs/GUIDE-ANIMATEUR.md) (10 minutes) avant la session pour caler les 3 micro-démos live et préparer le débrief culturel avec votre équipe.
