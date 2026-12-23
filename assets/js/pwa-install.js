"use strict";

let installPromptEvent = null;

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch((error) => {
      console.warn("XAVERT service worker was not registered:", error);
    });
  });
}

const installButton = document.getElementById("installAppButton");

if (installButton) {
  const invitation = installButton.closest(".install-card")?.closest("details");
  const mode = matchMedia("(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)");
  let installed = false;
  function syncInvitation() {
    const hide = installed || mode.matches || navigator.standalone === true;
    if (invitation) invitation.hidden = hide;
    if (hide) installPromptEvent = null;
    installButton.hidden = !installPromptEvent;
  }
  mode.addEventListener("change", syncInvitation);
  window.addEventListener("pageshow", syncInvitation);
  syncInvitation();

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    installPromptEvent = event;
    syncInvitation();
  });

  installButton.addEventListener("click", async () => {
    if (!installPromptEvent) return;

    installPromptEvent.prompt();
    await installPromptEvent.userChoice;

    installPromptEvent = null;
    installButton.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    installed = true;
    syncInvitation();
  });
}
