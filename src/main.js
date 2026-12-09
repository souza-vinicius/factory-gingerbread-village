const sceneImage = document.querySelector("[data-village-scene]");
const sceneFallback = document.querySelector("[data-scene-fallback]");

sceneImage?.addEventListener(
  "error",
  () => {
    sceneImage.hidden = true;
    if (sceneFallback) sceneFallback.hidden = false;
  },
  { once: true },
);

const gameMount = document.querySelector("#game-mount");
const gameStatus = gameMount?.querySelector("[data-game-status]");

if (gameMount) {
  import("./gingerbread-game.js")
    .then(({ mountGingerbreadGame }) => {
      if (typeof mountGingerbreadGame !== "function") {
        throw new TypeError("The game module must export mountGingerbreadGame(container).");
      }

      gameStatus?.remove();
      const cleanup = mountGingerbreadGame(gameMount);

      if (typeof cleanup === "function") {
        window.addEventListener("pagehide", () => cleanup(), { once: true });
      }
    })
    .catch((error) => {
      console.error("The gingerbread game could not be loaded.", error);

      const message = document.createElement("p");
      message.className = "game-fallback";
      message.setAttribute("role", "status");
      message.textContent = "The game is getting its final sugar dusting. Please refresh in a moment.";
      gameMount.replaceChildren(message);
    });
}
