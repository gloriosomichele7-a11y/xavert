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

// Keep offline preparation accessible after the install invitation disappears.
if (installButton && "serviceWorker" in navigator) {
  const panel = document.createElement("details");
  panel.innerHTML = '<summary>Offline tools</summary><div lang="en" class="install-card">' +
    '<p>Connect once to save PDF, spreadsheet, Word and ID tools (about 13 MB). AI models, extra fonts and OCR languages may need internet access on first use.</p>' +
    '<button type="button" class="install-app-button">Prepare offline tools</button>' +
    '<p role="status" class="install-note"></p></div>';
  installButton.closest("details").after(panel);
  const button = panel.querySelector("button");
  const status = panel.querySelector('[role="status"]');
  async function prepare() {
    if (button.disabled) return;
    button.disabled = true;
    status.textContent = "Saving tools on this device...";
    const channel = new MessageChannel();
    let timeout;
    try {
      const result = await new Promise((resolve, reject) => {
        timeout = setTimeout(reject, 180000);
        channel.port1.onmessage = event => resolve(event.data);
        navigator.serviceWorker.ready.then(registration => {
          registration.active.postMessage("prepare", [channel.port2]);
        }).catch(reject);
      });
      if (!result.ok) throw Error(result.reason);
      status.textContent = "Offline tools are ready. Run this again if browser storage is cleared.";
    } catch (error) {
      status.textContent = error?.message === "QuotaExceededError"
        ? "Free some space on this device and try again."
        : "Offline setup did not finish. Check your connection and free space, then try again.";
    } finally {
      clearTimeout(timeout);
      channel.port1.close();
      button.disabled = false;
    }
  }
  button.addEventListener("click", prepare);
  window.addEventListener("appinstalled", () => {
    panel.open = true;
    prepare();
  });
}
