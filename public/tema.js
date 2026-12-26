// Aplica el modo día/noche antes de pintar, para que no parpadee: lo elegido o, si no, lo del sistema.
(function () {
  try {
    var t = localStorage.getItem("tema");
    if (t !== "dark" && t !== "light") t = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    document.documentElement.dataset.theme = t;
  } catch { /* sin localStorage: queda el modo día */ }
})();
