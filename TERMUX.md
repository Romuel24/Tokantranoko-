# Tokantranoko 1.0.0 dans Termux

```bash
cd ~/Tokantranoko
npm install
npm run check
npm run build
npm run dev -- --host 0.0.0.0 --port 5174
```

Ouvrir ensuite `http://localhost:5174`.

La version 2.8 nettoie automatiquement les anciens service workers et caches Tokantranoko en mode développement, ce qui limite le retour d’une ancienne interface sur localhost.
