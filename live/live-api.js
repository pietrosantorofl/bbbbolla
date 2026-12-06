/* bolla® live — collegamento al backend (Apps Script) o, con ?demo, a un finto backend nel browser.
   In demo schermo e regia si parlano tramite localStorage: aprili nello stesso browser
   (live/schermo.html?demo, live/regia.html?demo) per provare tutto senza toccare il foglio vero. */
(function () {
  var C = window.BOLLA;
  var DEMO = !C.apiUrl;
  var CHIAVE_DEMO = "bolla-live-demo-2";
  var CHIAVE_ACCESSO = "bolla-visuals-accesso";

  function leggiLocale(k, vuoto) {
    try { return JSON.parse(localStorage.getItem(k)) || vuoto; } catch (e) { return vuoto; }
  }
  function scriviLocale(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage pieno o bloccato */ }
  }

  function demo(body) {
    var regia = leggiLocale(CHIAVE_DEMO + "-regia", null);
    if (body.action === "live_feed") {
      if (body.stato) scriviLocale(CHIAVE_DEMO + "-schermo", { t: Date.now(), stato: body.stato });
      return { ok: true, regia: regia };
    }
    if (body.action === "live_regia") {
      if (body.regia && (!regia || body.regia.rev > regia.rev)) { regia = body.regia; scriviLocale(CHIAVE_DEMO + "-regia", regia); }
      return { ok: true, regia: regia, schermo: leggiLocale(CHIAVE_DEMO + "-schermo", null), ora: Date.now() };
    }
    return { ok: false, errore: "dati", messaggio: "Azione sconosciuta." };
  }

  // Link segreto visuals (#k=...): si salva nel browser e sparisce dalla barra degli indirizzi.
  // Schermo e regia aperti nello stesso browser lo condividono.
  function accesso() {
    var dalLink = (location.hash.match(/[#&]k=([A-Za-z0-9]+)/) || [])[1];
    if (dalLink) {
      try { localStorage.setItem(CHIAVE_ACCESSO, dalLink); } catch (e) { /* storage non disponibile */ }
      history.replaceState(null, "", location.pathname + location.search);
      return dalLink;
    }
    try { return localStorage.getItem(CHIAVE_ACCESSO) || (DEMO ? "demo" : null); } catch (e) { return DEMO ? "demo" : null; }
  }

  window.BOLLA_LIVE = {
    demo: DEMO,
    // impostazioni delle visuals decise dalla regia (rev = quando sono cambiate: vince la più recente)
    regiaIniziale: function () {
      return { rev: 0, tipo: 0, auto: false, velocita: 1, bassi: 1, audioId: "", comandi: [] };
    },
    accesso: accesso,
    dimentica: function () { try { localStorage.removeItem(CHIAVE_ACCESSO); } catch (e) { /* niente */ } },
    // schermo e regia nello stesso computer si parlano subito, senza passare dal server
    canale: window.BroadcastChannel ? new BroadcastChannel("bolla-visuals") : null,
    api: function (action, dati) {
      var body = Object.assign({ action: action }, dati || {});
      if (DEMO) {
        return new Promise(function (ok) { setTimeout(function () { ok(demo(body)); }, 250 + Math.random() * 300); });
      }
      return fetch(C.apiUrl, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(body)
      }).then(function (r) { return r.json(); });
    }
  };
})();
