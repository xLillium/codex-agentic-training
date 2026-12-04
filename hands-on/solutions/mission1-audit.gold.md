# Audit initial de PulseAPI

**Décision à prendre.** Peut-on relancer une importation interrompue sans changer le nombre de factures ni leur montant ?

Dans `src/server.js`, la création passe du JSON à `ledger.createInvoice`. Dans `src/ledger.js`, chaque création attribue un UUID, même quand l’appelant fournit la même clé. La fixture nominale crée et relit une seule facture. Elle ne permet pas de conclure sur un rejeu. Priorité P1 : exiger une seule écriture par couple tenant/clé, puis un conflit si le contenu change.

Dans `src/pricing.js`, le calcul additionne des montants en euros avant de multiplier par 100. Le test à 25 euros passe. Le code laisse ouverte la question de l’arrondi de 10,005 euros pour trois unités. Écrire d’abord le résultat métier attendu, 3 003 centimes si l’unité est arrondie avant multiplication.

Dans `src/auth.js`, une identité de démonstration détermine tenant et rôle. La route de lecture vérifie le tenant. Le futur export devra appliquer la même règle avant pagination. Dans `src/webhooks.js`, la vérification refuse tout événement. Le test négatif existant peut donc réussir sans qu’aucun événement authentique soit traité. Prévoir un cas signé valide et les bornes temporelles.

**Ordre proposé.** Fixer le contrat et le rejeu en M2, paginer en M3, vérifier les frontières en M4. Les tests de départ restent un témoin de compatibilité.
