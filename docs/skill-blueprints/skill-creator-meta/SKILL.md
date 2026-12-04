---
name: skill-creator-meta
description: "Capturer une procédure d’équipe déjà répétée dans un skill Codex partageable, à partir d’un cas réel anonymisé, d’un résultat vérifiable et d’un cas où il faut s’arrêter."
---

# Faire passer un geste de métier d’une personne à une autre

1. **Partir du dernier incident ordinaire.** Recueille un déclencheur concret, les entrées minimales, l’étape où le senior a dû exercer son jugement et le signe qu’il avait fini. Exemple : deux pipelines ont signalé un dépassement de budget Angular. Le geste transmissible consiste à identifier le chunk initial qui a grossi entre deux builds comparables. Demande à quel moment le collègue perd du temps et quelle décision la sortie doit lui permettre de prendre. Sans résultat observable, rends une fiche de cadrage avec la question manquante.
2. **Choisir le point de publication.** Pour une demande de conception, propose le texte en conversation. Si l’écriture locale est demandée, utilise la destination indiquée ou `.agents/skills/<id>/` dans le projet. Un registre partagé peut organiser ses sources dans `skills/<id>/`. Contrôle les dossiers existants avec `git ls-files -- ':(glob)**/SKILL.md'` et `git status --short --untracked-files=all -- "$DIR"`. Si le nom ou la destination existe, inspecte aussi les fichiers locaux. Préserve les usages existants ou propose un identifiant distinct.
3. **Écrire le minimum reproductible.** Utilise un identifiant kebab-case et un frontmatter YAML avec `name` et `description`. La description nomme la situation d’activation et le livrable. Le corps fixe l’entrée, les commandes, le résultat, la frontière d’arrêt et la forme utile au lecteur suivant. Place un calcul déterministe répété dans `scripts/` et une règle longue propre au domaine dans `references/`. Documente les paramètres et le code retour d’un script. Préfère des fixtures synthétiques aux traces de production. N’incorpore ni token, ni données personnelles, ni configuration d’accès.
4. **Tenter le geste.** Rejoue sur trois entrées : un cas nominal au résultat connu, une entrée incomplète et une demande voisine qui ne devrait pas activer ce skill. Compare le résultat observé à l’attendu, y compris les effets de bord. Pour un analyseur de budget, un écart de 12 288 octets sur un chunk initial doit ressortir tel quel, une statistique absente doit produire « mesure indisponible » et un changement de libellé isolé relève de la revue habituelle. Si le routage implicite n’a pas été essayé dans Codex, distingue la relecture de description de l’essai réalisé.
5. **Valider le paquet.** Définis `DIR` comme le dossier du skill produit. Si PyYAML est déjà disponible, cette commande vérifie le contrat minimal d’en-tête :

   ```sh
   python3 - "$DIR" <<'PY'
   import pathlib, re, sys, yaml
   p = pathlib.Path(sys.argv[1]).resolve()
   s = (p / 'SKILL.md').read_text(encoding='utf-8').replace('\r\n', '\n')
   m = re.match(r'\A---\n(.+?)\n---\n(.+)', s, re.S)
   assert m, 'Frontmatter YAML manquant ou mal fermé'
   f = yaml.safe_load(m[1])
   assert re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', p.name), f'Nom de dossier invalide : {p.name}'
   assert f.get('name') == p.name, f"name ({f.get('name')}) != dossier ({p.name})"
   assert isinstance(f.get('description'), str) and f['description'].strip(), 'description vide'
   assert m[2].strip(), 'Corps du SKILL.md vide'
   print('SKILL OK:', p.name)
   PY
   ```

   À défaut, utilise le validateur YAML déjà verrouillé par le dépôt. Lance chaque helper avec ses fixtures et archive les résultats attendus/obtenus dans le descriptif proposé de la MR. Une ressource citée comme requise doit être livrée et accessible depuis le dossier copié seul.

**Remise.** Indique le chemin, le propriétaire proposé, le déclencheur, les trois cas, les codes de sortie et les permissions utilisées. Donne à un collègue la commande de rejeu sur donnée fictive. Aucune promotion dans le registre, publication, création de MR ou écriture Jira automatique. Une publication requiert la cible et l’accord explicite de la personne.

**Extensions pour la guilde.** `scripts/validate-package.py` peut mutualiser les contrôles d’en-tête et de ressources. `references/fixture-policy.md` peut expliciter les jeux anonymisés admis. Le fichier présent reste utilisable seul.
