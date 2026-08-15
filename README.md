# Tokantranoko 1.0.0 — Malagasy intelligent + audit complet

Version stabilisée pour Termux et Android.

## Points majeurs
- Interface Français / Malagasy enrichie, basée sur le sens et le contexte malgache plutôt que sur une traduction mot à mot.
- Les termes sans équivalent naturel ou déjà largement compris restent en français/usage courant : PIN, JIRAMA, Internet, Mobile Money, MVola, Orange Money, Airtel Money, sauvegarde, etc.
- Les catégories restent stockées avec des identifiants stables en français afin de préserver les anciennes données ; seul leur affichage est traduit.
- Correction du cache/service worker en développement sur localhost.
- Historique : recherche + filtre type + catégorie + dates.
- Protection des mouvements automatiques (facture, Trosa, JIRAMA, rentrée prévue) contre modification/suppression incohérente.
- Une rentrée prévue reçue peut être annulée proprement en cas d’erreur.
- Vérification de la date de prochaine rentrée si elle est dépassée.
- Comparaison de prix seulement entre le même produit et la même unité.
- Objectifs d’épargne : montant initial borné au montant cible.
- Thème système réagit aux changements clair/sombre du téléphone.

## Contrôles effectués
- Analyse syntaxique TypeScript/TSX de tous les fichiers source.
- Contrôle sémantique TypeScript avec stubs d’audit des dépendances externes.
- Validation JSON de `package.json` et `manifest.webmanifest`.
- `node --check` du service worker.
- Recherche des anciennes causes connues : pas de Workbox, pas de top-level await.

Le build réel avec les dépendances doit être confirmé dans Termux avec `npm install`, `npm run check`, puis `npm run build`.
