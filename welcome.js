/* Reusable same-document welcome overlay. No tracking, storage, or parent-frame API. */
(() => {
  "use strict";
  const dialog = document.getElementById("welcome-dialog");
  const reopen = document.querySelector("[data-open-welcome]");
  if (!dialog) return;

  function openWelcome() {
    if (!dialog.open) dialog.showModal();
  }
  function closeWelcome() {
    if (dialog.open) dialog.close();
  }
  document.querySelectorAll("[data-close-welcome]").forEach(button => {
    button.addEventListener("click", closeWelcome);
  });
  if (reopen) reopen.addEventListener("click", openWelcome);
  dialog.addEventListener("close", () => {
    if (reopen) reopen.focus({ preventScroll: true });
  });
  // Keep movement keys inside the modal; Tab and Escape retain native dialog behavior.
  for (const type of ["keydown", "keyup", "keypress"]) {
    dialog.addEventListener(type, event => event.stopPropagation());
  }
  window.MainLobbyWelcome = Object.freeze({ open: openWelcome, close: closeWelcome });
  // Every document arrival shows the welcome; closing does not navigate or reload.
  openWelcome();
})();
