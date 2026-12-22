/* bolla® — tema di tutto il sito: la palette presa dalla locandina della prossima serata.
   Si carica nell'<head> di ogni pagina pubblica, prima che la pagina si disegni.
   TEMA: "rosso" (25.12) oppure "" = palette di base (carta grigio caldo e inchiostro nero).
   I colori sono in css/style.css (.tema-<nome>), che cambia anche il logo. */
(function () {
  "use strict";
  var TEMA = "rosso";
  var BARRA = { rosso: "#4b0c0c" };   // colore della barra del browser sul telefono
  if (!TEMA) return;
  document.documentElement.classList.add("tema-" + TEMA);
  var tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.content = BARRA[TEMA];
})();
