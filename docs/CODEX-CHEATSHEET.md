# Codex Cheatsheet — Développement Agentique SOTA

> **Mémo rapide 1 page** — À garder ouvert dans votre terminal ou épinglé dans l'espace équipe.  
> **Principe cardinal :** *Spécifiez l'objectif, fournissez le contexte minimal exact, imposez un oracle de vérification exécutable, et relisez toujours le diff final.*

---

## 1. Quelle surface Codex choisir ?

| Surface | Cas d'usage idéal | Point fort |
|---|---|---|
| **Codex CLI** (`codex`) | Dev quotidien, debug, TDD, scripts | Rapide, natif terminal, sandbox OS, scripts `codex exec` |
| **Codex App** | Piloter 2–4 tâches en parallèle | Vue multi-threads, gestion native des worktrees & reviews |
| **Extension IDE** | Édits inline, revue fichier par fichier | Continuité directe avec l'éditeur (VS Code, JetBrains, Cursor) |
| **Codex Cloud / GitHub** | Tâches longues asynchrones, `@codex review` | VM sandboxée préchargée, revues de PR automatisées |

---

## 2. Le Framework de Prompting SOTA : **O-C-C-V**

Copiez-adaptez cette structure dès qu'une tâche dépasse 10 lignes :

```text
Objectif : <ce qui doit devenir vrai, en 1–2 phrases mesurables>
Contexte : @src/module.js @tests/module.test.js <erreur / spec exacte>
Contraintes :
- Modifier uniquement <fichiers autorisés>
- Zéro nouvelle dépendance ; respecter <invariant métier / sécurité>
- Ne PAS modifier <zones hors périmètre>
Vérification :
- Écrire un test qui échoue avant le correctif (Red -> Green)
- Exécuter `npm test && npm run lint` après la dernière modification
- Résumer les fichiers changés et la preuve d'exécution
```

---

## 3. Commandes CLI & Slash Commands essentielles

### CLI (terminal)
```bash
codex                                       # Session interactive (workspace-write par défaut)
codex --sandbox read-only                   # Exploration / diagnostic garanti sans écriture
codex --sandbox workspace-write             # Édition confinée au dossier du projet
codex debug prompt-input                    # Inspecter le contexte exact (AGENTS.md inclus)
codex review --uncommitted                  # Revue indépendante des modifications locales
codex exec --sandbox read-only "<prompt>"   # Exécution headless pour scripts & CI/CD
codex mcp add <nom> --url <url>             # Connecter un serveur MCP (docs, issues, outils)
codex -c model_reasoning_effort=high        # Surcharger un paramètre config.toml à la volée
```

### Slash Commands (dans une session Codex)
| Commande | Usage SOTA |
|---|---|
| `/plan` | **Toujours avant une feature ou un refactor** : figer l'architecture et les étapes avant toute écriture |
| `/diff` | Inspecter rapidement tous les changements disque de la session |
| `/review` | Lancer une revue critique ciblée (bugs, edge cases, sécurité) |
| `/compact` | Résumer l'historique pour libérer la fenêtre de contexte lors d'une session longue |
| `/model` | Ajuster le modèle ou l'effort de raisonnement (`low` / `medium` / `high`) sans perdre la session |
| `/skills` | Lister et activer les Agent Skills disponibles |

---

## 4. `AGENTS.md` vs `SKILL.md` (Context Engineering)

| Critère | `AGENTS.md` (Always-On) | `SKILL.md` (Progressive Disclosure) |
|---|---|---|
| **Quand chargé ?** | À chaque session (hiérarchie racine → sous-dossiers) | Uniquement lorsque la tâche correspond à sa description |
| **Taille cible** | **Concis (< 150 lignes)** — chaque ligne consomme du budget | Autant de détails/scripts/checklists que nécessaire |
| **Contenu idéal** | Commandes build/test/lint, carte d'architecture, invariants métier, règles *Do Not* | Procédures répétables : audit sécu, migration DB, checklist PR, scaffolding |

### Checklist d'un `AGENTS.md` efficace
- [ ] Commandes exactes : `test`, `lint`, `build`, `start`
- [ ] Carte courte des répertoires (`src/`, `tests/`, points d'entrée)
- [ ] Invariants critiques (ex. : *montants en centimes entiers*, *isolation tenant obligatoire*)
- [ ] Liste courte de **Do Not** (ex. : *pas de dépendance externe*, *ne pas éditer les migrations appliquées*)
- [ ] Vérifié avec `codex debug prompt-input`

### Squelette minimal d'un Agent Skill (`.agents/skills/<nom>/SKILL.md`)
```markdown
---
name: security-audit
description: Audite les endpoints HTTP, l'authz multi-tenant et les webhooks HMAC avant merge.
---
# Security Audit Skill
1. Vérifier la comparaison cryptographique en temps constant (`timingSafeEqual` + check longueur).
2. Vérifier la fenêtre anti-replay et la validation stricte des entrées.
3. Vérifier l'isolation `tenantId` et les rôles sur chaque route.
4. Exécuter `npm test && npm run lint` et rapporter chaque constat avec `fichier:ligne`.
```

---

## 5. Parallélisme propre avec Git Worktrees

Travaillez en mode **Tech Lead** sur 2 tâches **à fichiers strictement disjoints** :

```bash
# 1. Créer deux worktrees isolés depuis main
git worktree add ../wt-metrics -b feat/metrics
git worktree add ../wt-retry   -b feat/retry-queue

# 2. Lancer une session Codex dans chaque dossier (ou 2 threads dans Codex App)
#    Règle d'or : ownership disjoint (ex. wt-metrics -> src/metrics.js, wt-retry -> src/retry-queue.js)

# 3. Intégrer proprement sur main et vérifier le tout
git checkout main
git merge --no-ff feat/metrics
git merge --no-ff feat/retry-queue
npm test && npm run lint

# 4. Nettoyer les worktrees après intégration
git worktree remove ../wt-metrics
git worktree remove ../wt-retry
git branch -d feat/metrics feat/retry-queue
```

---

## 6. Les 6 Règles d'Or Sécurité & Qualité

1. **Author ≠ Reviewer** : validez vos changements non triviaux avec une session fraîche (`/review` ou `codex review --uncommitted`) et relisez **chaque ligne du diff**.
2. **Preuve après le dernier edit** : toute édition invalide les tests précédents — relancez toujours le harness après la dernière touche.
3. **Boucles bornées** : ne lancez jamais une boucle auto-réparatrice infinie en CI ; plafonnez les tentatives et exigez un critère d'arrêt déterministe.
4. **Sandbox adaptée** : `read-only` pour explorer, `workspace-write` pour coder, `--yolo` / `danger-full-access` **uniquement en conteneur jetable**.
5. **Hygiène des secrets** : jamais de `.env`, clés API réelles, tokens ou PII dans vos prompts, `AGENTS.md` ou logs partagés.
6. **Trust boundary** : sur un dépôt inconnu, inspectez `.codex/config.toml`, `AGENTS.md` et les serveurs MCP avant d'accorder `--trust`.
