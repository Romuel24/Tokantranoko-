# Audit Tokantranoko 1.0.0

## Bugs / incohérences corrigés
1. **Ancien cache PWA visible sur localhost** : nettoyage automatique des anciens service workers et caches en mode dev.
2. **Mouvement automatique modifiable** : les mouvements issus d’une facture, d’un Trosa, de JIRAMA ou d’une rentrée prévue sont protégés.
3. **Rentrée prévue impossible à annuler** : ajout d’une annulation cohérente qui supprime aussi le mouvement associé.
4. **Filtres historique perdus** : filtres catégorie + date début/fin restaurés.
5. **Catégories revenu/dépense** : listes séparées et libellés Malagasy d’affichage sans changer la valeur stockée.
6. **Date de prochaine rentrée dépassée** : alerte et calcul sécurisé au lieu d’utiliser silencieusement une date passée.
7. **Comparaison de prix trompeuse** : comparaison uniquement pour un même produit et une même unité.
8. **Objectif d’épargne initial supérieur à la cible** : bornage automatique.
9. **Thème système figé** : écoute désormais les changements de thème du téléphone.
10. **Version/cache incohérents** : version et nom de cache alignés sur 1.0.0.
11. **Données numériques corrompues** : calcul des portefeuilles ignore les montants non numériques au lieu de propager `NaN`.
12. **Nom de facture vide** : validation renforcée.

## Localisation Malagasy
- Traduction sémantique, non littérale.
- Vocabulaire adapté à la gestion quotidienne à Madagascar.
- Conservation volontaire de termes usuels quand une traduction forcée serait moins claire.
- Catégories, priorités, niveaux de besoin, messages de sécurité, alertes, budget, Trosa, marché, JIRAMA, sauvegarde et onboarding couverts.

## Contrôles statiques
- TS/TSX : syntaxe OK.
- TypeScript sémantique avec stubs d’audit : OK.
- `sw.js` : syntaxe JavaScript OK.
- JSON manifest/package : valides.
