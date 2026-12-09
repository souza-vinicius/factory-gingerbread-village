# Gingerbread Village

A small, dependency-free winter postcard with an illustrated gingerbread village and a candy-catching mini-game.

## Run locally

There is no build step or package install. From this directory, start any static HTTP server. For example:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. Serve the page over HTTP rather than opening `index.html` directly, so the native JavaScript module can load.

## Project files

- `index.html` — semantic page structure, navigation, story, and game mount point.
- `styles.css` — responsive postcard layout, visual details, focus states, and reduced-motion styles.
- `src/main.js` — loads the game module, reports a friendly fallback if it is unavailable, and handles the hero-art fallback.
- `assets/village-scene.svg` — the self-contained village illustration used in the hero.
- `src/gingerbread-game.js` and `src/game.css` — the mini-game module and its scoped styles.

The village illustration and game are separate, dependency-free pieces. If either is not present yet, the page shell remains readable and the game mount shows a short status message.
