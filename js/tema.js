/* bolla® — tema di tutto il sito: la palette presa dalla locandina della prossima serata.
   Si carica nell'<head> di ogni pagina pubblica, prima che la pagina si disegni.
   TEMA: "rosso" (25.12) oppure "" = palette di base (carta grigio caldo e inchiostro nero).
   PAGINE: singole pagine di prenotazione (prenota.html?e=<id>) con la palette della loro grafica, al posto di TEMA.
   I colori sono in css/style.css (.tema-<nome>), che cambia anche il logo. */
(function () {
  "use strict";
  var TEMA = "";   // dal 31.12 palette di base (richiesta dell'utente)
  var PAGINE = { "songwriting-2027-01-05": "notte" };   // petrolio e corallo, come la grafica (richiesta dell'utente, 24.12)
  var BARRA = { rosso: "#4b0c0c", notte: "#0f303b" };   // colore della barra del browser sul telefono
  var evento = /[?&]e=([\w-]+)/.exec(location.search);
  if (evento && PAGINE.hasOwnProperty(evento[1])) TEMA = PAGINE[evento[1]];
  if (!TEMA) return;
  document.documentElement.classList.add("tema-" + TEMA);
  var tc = document.querySelector('meta[name="theme-color"]');
  if (tc) tc.content = BARRA[TEMA];
})();
