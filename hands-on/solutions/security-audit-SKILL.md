---
name: security-audit
description: Vérifier les frontières de confiance de PulseAPI lors d’une revue qui touche les webhooks, l’authentification, les exports ou les rôles.
---

# Examiner une frontière de confiance

1. Lire le contrat de M4 et le diff du kata. Inventorier l’acteur, la donnée protégée et la décision d’autorisation de chaque route modifiée.
2. Suivre l’identité produite par `authenticateRequest`. Pour lecture, export et métriques, relever où le tenant est imposé et où le rôle est contrôlé.
3. Lire le chemin de vérification du webhook. Confirmer le HMAC sur les octets reçus, les deux bornes de fraîcheur et la comparaison de longueurs avant `timingSafeEqual`.
4. Utiliser uniquement les fixtures locales. Associer à chaque droit un cas autorisé et un cas refusé. Conserver les changements de code pour une demande de correction explicite.
5. Exécuter `npm test`, `npm run lint` et `npm run check:m4`. Pour un changement sur les métriques, ajouter `npm run check:m5`.
6. Livrer un tableau décision / emplacement / preuve / lacune. Distinguer une hypothèse issue de la lecture d’un résultat constaté par un test. Ne jamais intégrer de données de production au rapport.
