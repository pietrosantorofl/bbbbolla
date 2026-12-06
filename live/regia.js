/* bolla® live — regia delle visuals (live/regia.html, aperta dal link segreto visuals).
   Cambia tipo, velocità, bassi e ingresso audio, pulisce il campo:
   sullo schermo proiettato non compare nessun pannello. Le impostazioni vanno al server (e, se lo schermo
   è aperto nello stesso computer, anche subito via BroadcastChannel); lo schermo rimanda il suo stato. */
(function () {
  var L = window.BOLLA_LIVE;
  var $ = function (id) { return document.getElementById(id); };
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  var TIPI_BASE = ["Seta", "Liquido", "Lava", "Aurora", "Caleidoscopio", "Tunnel", "Mandala"];   // finché lo schermo non manda i suoi
  var FRESCO = 8000;   // ms: oltre, lo schermo risulta non collegato

  var accesso = L.accesso();
  if (!accesso) { $("senzaAccesso").hidden = false; return; }
  $("pannello").hidden = false;
  $("esci").hidden = L.demo;
  $("apriSchermo").href = "schermo.html" + (L.demo ? "?demo" : "#k=" + accesso);

  var regia = L.regiaIniziale();
  var schermo = null;        // { t: quando è arrivato (ora locale), stato }

  /* ---------- invio delle modifiche ---------- */
  var tInvio = 0;
  function cambia(fn) {
    fn(regia);
    regia.rev = Date.now();
    if (L.canale) L.canale.postMessage({ tipo: "regia", regia: regia });
    clearTimeout(tInvio);
    tInvio = setTimeout(function () { leggi(true); }, 250);
    disegna();
  }
  function comando(cosa) {
    cambia(function (r) {
      r.comandi = (r.comandi || []).concat({ id: Date.now() + "-" + Math.random().toString(36).slice(2, 6), cosa: cosa }).slice(-10);
    });
  }

  /* ---------- lettura dal server (ogni 2 secondi) ---------- */
  function leggi(conModifiche) {
    return L.api("live_regia", conModifiche ? { accesso: accesso, regia: regia } : { accesso: accesso }).then(function (r) {
      if (!r.ok) {
        if (r.errore === "accesso") { L.dimentica(); $("pannello").hidden = true; $("senzaAccesso").hidden = false; $("senzaAccessoTesto").textContent = r.messaggio; return; }
        return;
      }
      if (r.regia && r.regia.rev > regia.rev) regia = Object.assign(L.regiaIniziale(), r.regia);
      // lo stato dallo schermo vale se è recente rispetto all'ora del server
      if (r.schermo && r.ora - r.schermo.t < FRESCO && (!schermo || Date.now() - schermo.t > 1500)) schermo = { t: Date.now() - (r.ora - r.schermo.t), stato: r.schermo.stato };
      disegna();
    }).catch(function () { /* rete assente: riprova al prossimo giro */ });
  }
  function giro() { leggi(false).then(function () { setTimeout(giro, 2000); }); }

  if (L.canale) L.canale.addEventListener("message", function (e) {
    var m = e.data || {};
    if (m.tipo === "schermo") { schermo = { t: Date.now(), stato: m.stato }; disegna(); }
    if (m.tipo === "regia" && m.regia && m.regia.rev > regia.rev) { regia = Object.assign(L.regiaIniziale(), m.regia); disegna(); }
  });

  /* ---------- controlli ---------- */
  function tipiNomi() { return (schermo && schermo.stato.tipi) || TIPI_BASE; }
  var tipiDisegnati = "";
  function disegnaTipi() {
    var nomi = tipiNomi();
    if (nomi.join() === tipiDisegnati) return;
    tipiDisegnati = nomi.join();
    $("tipi").textContent = "";
    nomi.forEach(function (nome, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "bottone"; b.textContent = nome; b.dataset.tipo = i;
      b.addEventListener("click", function () { cambia(function (r) { r.tipo = i; }); });
      $("tipi").appendChild(b);
    });
  }

  $("auto").addEventListener("change", function () { var v = this.checked; cambia(function (r) { r.auto = v; }); });
  $("velocita").addEventListener("input", function () { var v = +this.value; cambia(function (r) { r.velocita = v; }); });
  $("bassi").addEventListener("input", function () { var v = +this.value; cambia(function (r) { r.bassi = v; }); });
  $("ingresso").addEventListener("change", function () { var v = this.value; cambia(function (r) { r.audioId = v; }); });
  $("pulisci").addEventListener("click", function () { comando("pulisci"); });
  $("esci").addEventListener("click", function () { L.dimentica(); location.reload(); });

  /* ---------- disegno ---------- */
  var MISURE = [["level", "volume"], ["mid", "medi"], ["high", "alti"], ["bass", "bassi"]];
  MISURE.forEach(function (m) {
    var d = document.createElement("div");
    d.className = "misura";
    d.innerHTML = "<b style=\"font-weight:400\">" + m[1] + "</b><span><i id=\"misura-" + m[0] + "\"></i></span>";
    $("misure").appendChild(d);
  });

  function formatta(n) { return "×" + (Math.round(n * 100) / 100); }

  var ingressiDisegnati = "";
  function disegna() {
    var s = schermo && Date.now() - schermo.t < FRESCO ? schermo.stato : null;

    var st = $("stato");
    st.classList.toggle("ok", !!s);
    st.textContent = s ? "schermo collegato · " + s.fps + " fps · " + (s.audio && s.audio.vero ? "microfono" : "suono simulato") : "schermo non collegato";

    disegnaTipi();
    var attivo = s ? s.tipo : regia.tipo;   // con il giro automatico il tipo lo sceglie lo schermo
    Array.prototype.forEach.call($("tipi").children, function (b) { b.setAttribute("aria-pressed", String(+b.dataset.tipo === attivo)); });
    $("auto").checked = !!regia.auto;
    if (document.activeElement !== $("velocita")) $("velocita").value = regia.velocita;
    if (document.activeElement !== $("bassi")) $("bassi").value = regia.bassi;
    $("velocitaValore").textContent = formatta(regia.velocita);
    $("bassiValore").textContent = regia.bassi ? formatta(regia.bassi) : "ignorati";

    MISURE.forEach(function (m) { $("misura-" + m[0]).style.width = (s && s.audio ? clamp(s.audio[m[0]] || 0, 0, 1) * 100 : 0) + "%"; });

    var ingressi = (s && s.dispositivi) || [];
    var chiave = JSON.stringify(ingressi) + regia.audioId;
    if (chiave !== ingressiDisegnati) {
      ingressiDisegnati = chiave;
      var sel = $("ingresso");
      sel.length = 1;
      ingressi.forEach(function (d) { var o = document.createElement("option"); o.value = d.id; o.textContent = d.nome || "Ingresso audio"; sel.appendChild(o); });
      sel.value = regia.audioId || "";
    }
  }

  disegna();
  giro();
  setInterval(disegna, 1000);   // lo stato "collegato" scade anche se non arriva niente
})();
