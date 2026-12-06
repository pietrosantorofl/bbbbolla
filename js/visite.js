/* bolla® — visite e provenienza (richiesta dell'utente, 07.12.2026: "sapere da dove arriva ogni pass").
   Senza cookie e senza dati personali.
   - Fonte: parametro ?da= del link (es. bbbbolla.it/?da=bio, ?da=storia, ?da=sponsorizzata, ?da=newsletter);
     senza parametro, l'app o il sito da cui si arriva (instagram, facebook, google, whatsapp, altro-sito) o "diretto".
     Resta nella memoria della scheda (sessionStorage, si cancella alla chiusura) e parte con i moduli di pass e
     prenotazioni (window.BOLLA_FONTE, letto da main.js e prenota.js). Il ?da= sparisce dalla barra: chi copia
     il link e lo gira non porta con sé la fonte di chi l'ha aperto.
   - Visita: una per pagina e per scheda, al backend solo pagina e fonte (azione "visita"): il foglio Visite
     tiene il conteggio per giorno, pagina e fonte. Niente IP, niente identificativi. */
(function () {
  "use strict";

  var C = window.BOLLA || {};
  var CHIAVE = "bolla-fonte";
  function leggi(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function scrivi(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* storage non disponibile */ } }
  function pulisci(v) { return String(v || "").toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 32); }

  function provenienza() {
    var ua = navigator.userAgent || "";
    if (/Instagram/i.test(ua)) return "instagram";
    if (/FBAN|FBAV|FB_IAB/.test(ua)) return "facebook";
    var host = "";
    try { host = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) { host = ""; }
    if (!host || host === location.hostname) return "";
    if (/(^|\.)instagram\.com$/.test(host)) return "instagram";
    if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(host)) return "facebook";
    if (/(^|\.)google\./.test(host)) return "google";
    if (/whatsapp|(^|\.)wa\.me$/.test(host)) return "whatsapp";
    if (/brevo|sendibt|sendinblue/.test(host)) return "newsletter";
    return "altro-sito";
  }

  var params = new URLSearchParams(location.search);
  var daLink = pulisci(params.get("da"));
  // un link con ?da= vince; altrimenti resta la prima fonte della scheda.
  // ?da=sito (bottoni interni del sito, richiesta dell'utente 07.12) vince solo su "diretto": chi è arrivato dalla bio
  // o da instagram e poi clicca un bottone del sito resta "bio" / "instagram".
  var salvata = leggi(CHIAVE);
  if (daLink === "sito" && salvata && salvata !== "diretto") daLink = "";
  var fonte = daLink || salvata || provenienza() || "diretto";
  scrivi(CHIAVE, fonte);
  window.BOLLA_FONTE = fonte;
  if (params.has("da")) {
    // solo il ?da= sparisce, il resto dell'indirizzo resta com'è (es. ?demo, ?e=…)
    var resto = location.search.replace(/([?&])da=[^&]*(&|$)/g, function (m, prima, dopo) { return dopo ? prima : ""; });
    history.replaceState(history.state, "", location.pathname + resto + location.hash);
  }

  // pagina: home, prenota:<attività>, vibes, archivio, manifesto, privacy
  var file = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  var pagina = file === "index" ? "home" : file;
  if (pagina === "prenota" && params.get("e")) pagina += ":" + params.get("e");
  pagina = pagina.toLowerCase().replace(/[^a-z0-9:_.-]/g, "").slice(0, 60);

  // non si contano: il link personale del pass (arriva dall'email di conferma), i robot, una pagina già contata
  if (params.has("pass")) return;
  if (navigator.webdriver || /bot|crawl|spider|slurp|preview|facebookexternalhit|lighthouse/i.test(navigator.userAgent || "")) return;
  var visto = "bolla-visto:" + pagina;
  if (leggi(visto)) return;
  scrivi(visto, "1");

  var corpo = { action: "visita", pagina: pagina, fonte: fonte };
  // dopo il caricamento: la pagina chiede prima i suoi dati (posti, stato del pass)
  setTimeout(function () {
    if (!C.apiUrl) { if (window.BOLLA_DEMO) window.BOLLA_DEMO.call(corpo); return; }
    fetch(C.apiUrl, {
      method: "POST",
      credentials: "omit",
      keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(corpo)
    }).catch(function () { /* una visita persa non conta */ });
  }, 1500);
})();
