# PulseAPI · contrat de contribution

## Se repérer

- Lancer les commandes depuis le répertoire contenant package.json.
- Node.js ≥ 20, modules ESM, bibliothèque standard uniquement.
- `src/server.js` adapte HTTP au domaine et expose `createApp()`.
- `src/auth.js` détermine le tenant et le rôle.
- `src/input.js` valide et normalise les données.
- `src/pricing.js` calcule les montants sans accès au stockage.
- `src/ledger.js` conserve factures et clés de rejeu en mémoire.
- `src/webhooks.js` authentifie les octets reçus.
- `tests/fixtures.js` démarre une application isolée sur le port 0.

## Préserver les invariants

- Convertir le prix unitaire en centimes entiers avant multiplication par la quantité.
- Arrondir les demi-centimes vers le haut, puis arrondir la remise globale et enfin la TVA.
- Calculer la TVA sur le sous-total diminué de la remise.
- L’idempotence porte sur le couple tenant + clé et le contenu métier normalisé.
- Un rejeu identique renvoie la facture initiale. Un contenu différent produit HTTP 409.
- Appliquer le tenant authentifié avant lecture, agrégat ou pagination.
- Réserver les métriques aux admins du tenant.
- Authentifier le webhook sur le corps brut et imposer une dérive maximale de 300 secondes.

## Vérifier et livrer

- Ajouter un cas qui échoue pour la raison métier visée avant de corriger.
- Exécuter `npm test` puis `npm run lint`.
- Exécuter `npm run check:m2` pour la tarification ou le rejeu.
- Pour chaque mission, lancer son contrôle et relever son code de sortie.
- Examiner `git diff` et les nouveaux fichiers avant le commit.
- Ne pas modifier le vérificateur pour rendre une mission verte.
- Ne pas ajouter de dépendance npm ni journaliser de clés ou de corps signés.
- Ne pas toucher aux autres répertoires de formation.
- Chaque serveur de test et chaque fichier temporaire appartiennent à leur test.
