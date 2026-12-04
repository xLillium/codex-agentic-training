---
name: pr-readiness
description: Relire un diff PulseAPI et préparer les preuves de validation quand une personne demande une revue avant PR ou un bilan de livraison.
---

# Relire un changement PulseAPI

1. Identifier la mission et reformuler le comportement attendu en une phrase.
2. Depuis le kata, lire `git status --short`, `git diff -- .` et `git diff --cached -- .`. Consulter aussi les nouveaux fichiers du changement.
3. Suivre une requête depuis la route jusqu’au calcul ou au stockage. Vérifier le contrat HTTP, les invariants de montant et la portée du tenant lorsque le diff les touche.
4. Exécuter `npm test`, `npm run lint` et le `npm run check:mX` correspondant (remplacer X par le numéro).
5. Rendre un verdict avec fichier, comportement observable et test associé pour chaque constat. Signaler les contrôles non exécutés et leur raison. Laisser le choix de publication à l’auteur.
