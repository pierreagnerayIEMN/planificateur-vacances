# Vacances en groupe

```bash
npm ci
npm run dev      # développement
npm test         # tests de la logique
npm run build    # site statique dans dist/
```

Node 22 recommandé. Déploiement : pousser sur `main`, puis dans le dépôt GitHub choisir
Settings → Pages → Source : **GitHub Actions**.

## Partage entre amis

Il n'y a pas de serveur : chacun travaille dans son navigateur.

1. L'organisateur crée le voyage et envoie le JSON exporté.
2. Chacun l'importe, ajoute idées et pastilles, puis renvoie son export.
3. Importer un fichier du **même voyage** fusionne : pour chaque élément, la modification la plus récente gagne.

## Règles de calcul

- Une idée coûte à ceux qui ont posé leur pastille ; une activité validée ou faite coûte à tous les ciblés.
- Une activité validée pour tout le groupe devient un pilier ; pour un sous-groupe, elle reste en branche.
- Sans horaires propres, une activité est proposée entre le début et la fin de journée configurés.
- Les temps de trajet ne sont pas pris en compte.
