# Audit langue et interface — Tokantranoko 1.0

## Bugs corrigés

1. **Retour Malagasy → Français**
   - Cause : l'ancienne couche de traduction modifiait directement les textes du DOM et ne restaurait rien lorsque la langue repassait en français.
   - Correction : les textes français d'origine sont maintenant mémorisés et restaurés, y compris les placeholders des champs.

2. **Texte inutile sous le choix de langue**
   - Le paragraphe explicatif sous Français / Malagasy a été supprimé.

3. **Support par e-mail**
   - En interface Malagasy, le sujet et le modèle de message de signalement/suggestion sont maintenant en Malagasy naturel.
   - En interface française, ils restent en français.

4. **Anciennes mentions de développement**
   - Suppression des références visibles à Phase 3/4/5/6 et v2.8.

5. **Traduction dynamique**
   - La couche de traduction continue de gérer les textes ajoutés après le rendu sans empêcher le retour au français.
   - Les termes à conserver tels quels (PIN, JIRAMA, Internet, Mobile Money, MVola, Orange Money, Airtel Money, etc.) restent reconnaissables.

## Contrôles statiques effectués

- version publique : 1.0.0
- équilibre accolades/parenthèses
- absence de top-level await
- absence de Workbox
- présence du support créateur
- restauration Français et placeholders
- suppression du paragraphe de langue
- suppression des anciennes mentions de phases

## Contrôle final sur Termux

Après `npm install`, exécuter :

    npm run check
    npm run build

Puis tester successivement :
Français → Malagasy → Français → Malagasy, sans recharger la page.
