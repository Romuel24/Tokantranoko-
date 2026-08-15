# Tokantranoko 1.0 — Audit correctif

## Erreur TS1117 corrigée
La clé `Mes dettes et créances` était présente deux fois dans l'objet `mgUi` de `src/i18n.ts`.
Le doublon a été supprimé.

## Audit de traduction
- aucune clé de traduction dupliquée ;
- Français : `Dettes`, `Dette`, `Je dois`, `On me doit` ;
- Malagasy : `Trosa` et formulations Malagasy ;
- introduction française sans `Trosa` ;
- mécanisme de retour Malagasy → Français conservé ;
- ancien paragraphe explicatif du choix de langue absent.

## Audit technique statique
- version publique 1.0.0 ;
- aucun `top-level await` ;
- aucune référence Workbox dans App.tsx ;
- structure JSX/TypeScript cohérente au contrôle statique.

Sur Termux, le contrôle définitif reste :
`npm run check`
puis
`npm run build`.
