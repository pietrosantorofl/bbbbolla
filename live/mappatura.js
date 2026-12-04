/* bolla® live — mappatura: le visuals si vedono solo dentro i cerchi bianchi della parete.
   La fonte (visuals bolla, un video o una finestra catturata) riempie lo schermo; sopra c'è una maschera nera
   con i buchi sui cerchi. I cerchi partono dalla foto della parete (coordinate in pixel della foto 2000 × 1501);
   quattro maniglie, sui centri di quattro cerchi ai bordi del gruppo, deformano tutto con una omografia,
   come la prospettiva del proiettore, e ogni cerchio si ritocca a mano. Le maniglie stanno dentro i cerchi,
   così restano raggiungibili anche quando i cerchi arrivano al bordo della proiezione. Tutto si salva nel browser. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var CHIAVE = "bolla-mappatura-v1";

  // cerchi bianchi nella foto della parete: x, y, raggio (la sfera stampata col logo resta fuori)
  var CERCHI_FOTO = [
    [628, 628, 62], [733, 546, 36], [867, 582, 71], [776, 656, 28], [1155, 548, 60], [1035, 628, 53], [1338, 610, 71],
    [1181, 668, 53], [958, 726, 36], [1249, 760, 28], [662, 780, 36], [795, 876, 74], [958, 840, 45], [1143, 854, 72],
    [1332, 858, 62], [647, 912, 46], [562, 946, 31], [1254, 988, 47], [1336, 1002, 36]
  ];
  // le quattro maniglie: centri dei cerchi 1, 7, 19 e 17 (in alto a sinistra, in alto a destra, in basso a destra, in basso a sinistra)
  var ANCORE = [0, 6, 18, 16];
  var ANCORE_FOTO = ANCORE.map(function (i) { return [CERCHI_FOTO[i][0], CERCHI_FOTO[i][1]]; });

  // posizione trovata col proiettore sulla parete del MONO il 4.12.2026: è quella di partenza e quella di "Ripristina"
  // (maniglie A B C D in frazioni dello schermo, nessun cerchio ritoccato a mano)
  var PARETE = {
    punti: [[0.0854400507513127, 0.1864421308820181], [0.95354244004612, 0.1634728259226417],
      [0.9467765466340005, 0.9366588334762401], [0.024051864772353625, 0.8044673323616823]],
    morbido: 6, margine: 1
  };

  function iniziale() {
    return {
      punti: PARETE.punti.map(function (p) { return p.slice(); }), ancore: 1,
      cerchi: CERCHI_FOTO.map(function (c) { return { x: c[0], y: c[1], r: c[2], dx: 0, dy: 0, s: 1 }; }),
      morbido: PARETE.morbido, margine: PARETE.margine, fonte: "visuals"
    };
  }

  // si parte sempre dal preset PARETE (scelta dell'utente): i ritocchi valgono finché la pagina resta aperta.
  // Dal browser si ricordano solo fonte, bordo morbido e pannello chiuso.
  var st = iniziale(), salvato;
  try { salvato = JSON.parse(localStorage.getItem(CHIAVE)) || {}; } catch (e) { salvato = {}; }
  ["fonte", "morbido", "pannelloChiuso"].forEach(function (k) { if (salvato[k] != null) st[k] = salvato[k]; });
  function salva() { try { localStorage.setItem(CHIAVE, JSON.stringify(st)); } catch (e) { /* storage non disponibile */ } }

  // sbloccata = false: mouse, rotella e tasti non toccano la mappatura (niente spostamenti per sbaglio)
  var modifica = true, mascheraAttiva = true, bianco = false, sel = -1, selA = -1, sbloccata = false;

  /* ============================================================
     Omografia: 4 punti della foto -> 4 punti dello schermo
     ============================================================ */
  function omografia(da, a) {
    var M = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = da[i][0], y = da[i][1], u = a[i][0], v = a[i][1];
      M.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      M.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    // eliminazione di Gauss con pivot
    for (var c = 0; c < 8; c++) {
      var p = c;
      for (var r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t; t = b[c]; b[c] = b[p]; b[p] = t;
      if (Math.abs(M[c][c]) < 1e-12) return null;
      for (r = 0; r < 8; r++) {
        if (r === c) continue;
        var f = M[r][c] / M[c][c];
        for (var k = c; k < 8; k++) M[r][k] -= f * M[c][k];
        b[r] -= f * b[c];
      }
    }
    var h = b.map(function (v, i) { return v / M[i][i]; });
    return function (x, y) { var w = h[6] * x + h[7] * y + 1; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]; };
  }

  var W = 0, H = 0, dpr = 1, forme = [];
  function puntiPx() { return st.punti.map(function (p) { return [p[0] * W, p[1] * H]; }); }

  // ogni cerchio della foto diventa un poligono sullo schermo (l'immagine esatta del cerchio in prospettiva)
  function calcola() {
    var Hf = omografia(ANCORE_FOTO, puntiPx());
    forme = [];
    if (!Hf) return;
    st.cerchi.forEach(function (c) {
      var ctr = Hf(c.x, c.y), pts = [], k = c.s * st.margine, raggio = 0;
      for (var i = 0; i < 96; i++) {
        var a = i / 96 * Math.PI * 2, q = Hf(c.x + c.r * Math.cos(a), c.y + c.r * Math.sin(a));
        var x = ctr[0] + (q[0] - ctr[0]) * k + c.dx * W, y = ctr[1] + (q[1] - ctr[1]) * k + c.dy * H;
        pts.push([x, y]);
      }
      var cx = ctr[0] + c.dx * W, cy = ctr[1] + c.dy * H;
      pts.forEach(function (p) { raggio += Math.hypot(p[0] - cx, p[1] - cy); });
      forme.push({ pts: pts, cx: cx, cy: cy, r: raggio / pts.length });
    });
  }

  /* ============================================================
     Disegno: maschera (nera fuori dai cerchi) e guide della mappatura
     ============================================================ */
  var cm = $("maschera"), xm = cm.getContext("2d");
  var cg = $("guide"), xg = cg.getContext("2d");

  function dimensiona() {
    dpr = window.devicePixelRatio || 1; W = innerWidth; H = innerHeight;
    [cm, cg].forEach(function (c) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); });
    disegna();
  }

  function tracciato(ctx, f) {
    ctx.beginPath();
    f.pts.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); });
    ctx.closePath();
  }

  function disegna() {
    calcola();
    xm.setTransform(dpr, 0, 0, dpr, 0, 0);
    xm.clearRect(0, 0, W, H);
    if (mascheraAttiva) {
      xm.globalCompositeOperation = "source-over";
      xm.filter = "none";
      xm.fillStyle = modifica && !bianco ? "rgba(0,0,0,.82)" : "#000";
      xm.fillRect(0, 0, W, H);
      if (bianco) {
        // prova di allineamento: cerchi bianchi pieni, si vedono bene sulla parete
        xm.fillStyle = "#fff";
        forme.forEach(function (f) { tracciato(xm, f); xm.fill(); });
      } else {
        xm.globalCompositeOperation = "destination-out";
        xm.filter = st.morbido > 0 ? "blur(" + st.morbido + "px)" : "none";
        xm.fillStyle = "#000";
        forme.forEach(function (f) { tracciato(xm, f); xm.fill(); });
        xm.filter = "none";
        xm.globalCompositeOperation = "source-over";
      }
    }

    xg.setTransform(dpr, 0, 0, dpr, 0, 0);
    xg.clearRect(0, 0, W, H);
    if (!modifica) return;
    if (!sbloccata) {
      // bloccata: solo i contorni, tenui
      forme.forEach(function (f) { tracciato(xg, f); xg.lineWidth = 1; xg.strokeStyle = "rgba(34,195,238,.45)"; xg.stroke(); });
      return;
    }
    var P = puntiPx();
    xg.setLineDash([6, 6]); xg.lineWidth = 1; xg.strokeStyle = "rgba(240,48,127,.7)";
    xg.beginPath(); P.forEach(function (p, i) { if (i) xg.lineTo(p[0], p[1]); else xg.moveTo(p[0], p[1]); }); xg.closePath(); xg.stroke();
    xg.setLineDash([]);
    forme.forEach(function (f, i) {
      tracciato(xg, f);
      xg.lineWidth = i === sel ? 3 : 1.5;
      xg.strokeStyle = i === sel ? "#ffd23f" : "rgba(34,195,238,.95)";
      xg.stroke();
      xg.fillStyle = i === sel ? "#ffd23f" : "rgba(255,255,255,.85)";
      xg.font = "600 13px Helvetica Neue, Arial, sans-serif"; xg.textAlign = "center"; xg.textBaseline = "middle";
      if (ANCORE.indexOf(i) < 0 || i >= CERCHI_FOTO.length) xg.fillText(String(i + 1), f.cx, f.cy);
    });
    // maniglie: mirino rosa sul centro del cerchio, lettera accanto
    P.forEach(function (p, i) {
      var su = i === selA;
      xg.lineWidth = su ? 3 : 2; xg.strokeStyle = su ? "#ffd23f" : "#f0307f";
      xg.beginPath(); xg.arc(p[0], p[1], 12, 0, Math.PI * 2); xg.stroke();
      xg.beginPath(); xg.moveTo(p[0] - 18, p[1]); xg.lineTo(p[0] + 18, p[1]); xg.moveTo(p[0], p[1] - 18); xg.lineTo(p[0], p[1] + 18); xg.stroke();
      xg.fillStyle = su ? "#ffd23f" : "#f0307f";
      xg.beginPath(); xg.arc(p[0] + 20, p[1] - 20, 9, 0, Math.PI * 2); xg.fill();
      xg.fillStyle = "#fff"; xg.font = "700 11px Helvetica Neue, Arial, sans-serif"; xg.fillText("ABCD"[i], p[0] + 20, p[1] - 19.5);
    });
  }

  /* ============================================================
     Mouse: angoli, cerchi, gruppo intero
     ============================================================ */
  var trascina = null;
  function vicinoAngolo(x, y) {
    var P = puntiPx();
    for (var i = 0; i < 4; i++) if (Math.hypot(P[i][0] - x, P[i][1] - y) < 20) return i;
    return -1;
  }
  function sopraCerchio(x, y) {
    var best = -1, d = 1e9;
    forme.forEach(function (f, i) { var q = Math.hypot(f.cx - x, f.cy - y); if (q < f.r && q < d) { d = q; best = i; } });
    return best;
  }

  cg.addEventListener("pointerdown", function (e) {
    if (!modifica || !sbloccata) return;
    cg.setPointerCapture(e.pointerId);
    var a = vicinoAngolo(e.clientX, e.clientY);
    if (a >= 0) { selA = a; sel = -1; trascina = { tipo: "angolo", i: a, x: e.clientX, y: e.clientY, p: st.punti[a].slice() }; disegna(); return; }
    selA = -1;
    var c = sopraCerchio(e.clientX, e.clientY);
    if (c >= 0) { sel = c; selA = -1; trascina = { tipo: "cerchio", i: c, x: e.clientX, y: e.clientY }; disegna(); return; }
    sel = -1;
    trascina = { tipo: "tutto", x: e.clientX, y: e.clientY };
    disegna();
  });
  cg.addEventListener("pointermove", function (e) {
    if (!trascina) {
      if (modifica) cg.style.cursor = vicinoAngolo(e.clientX, e.clientY) >= 0 ? "grab" : sopraCerchio(e.clientX, e.clientY) >= 0 ? "move" : "crosshair";
      return;
    }
    if (trascina.tipo === "angolo") st.punti[trascina.i] = [trascina.p[0] + (e.clientX - trascina.x) / W, trascina.p[1] + (e.clientY - trascina.y) / H];
    else {
      var dx = (e.clientX - trascina.x) / W, dy = (e.clientY - trascina.y) / H;
      trascina.x = e.clientX; trascina.y = e.clientY;
      if (trascina.tipo === "cerchio") { st.cerchi[trascina.i].dx += dx; st.cerchi[trascina.i].dy += dy; }
      else st.punti.forEach(function (p) { p[0] += dx; p[1] += dy; });
    }
    disegna();
  });
  cg.addEventListener("pointerup", function () { if (trascina) { trascina = null; salva(); } });

  cg.addEventListener("wheel", function (e) {
    if (!modifica || !sbloccata) return;
    e.preventDefault();
    var k = Math.exp(-e.deltaY * .0015);
    var c = sopraCerchio(e.clientX, e.clientY);
    if (c >= 0) { sel = c; st.cerchi[c].s = Math.max(.2, st.cerchi[c].s * k); }
    else {
      // ingrandisce tutto il gruppo attorno al puntatore
      var mx = e.clientX / W, my = e.clientY / H;
      st.punti.forEach(function (p) { p[0] = mx + (p[0] - mx) * k; p[1] = my + (p[1] - my) * k; });
    }
    disegna(); salva();
  }, { passive: false });

  cg.addEventListener("dblclick", function (e) {
    if (!modifica || !sbloccata || sopraCerchio(e.clientX, e.clientY) >= 0) return;
    // nuovo cerchio: si riporta il punto nella foto con l'omografia inversa
    var inv = omografia(puntiPx(), ANCORE_FOTO);
    if (!inv) return;
    var q = inv(e.clientX, e.clientY);
    st.cerchi.push({ x: q[0], y: q[1], r: 40, dx: 0, dy: 0, s: 1 });
    sel = st.cerchi.length - 1;
    disegna(); salva();
  });

  /* ============================================================
     Tasti (anche quando il fuoco è dentro le visuals)
     ============================================================ */
  function tasto(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== "range") return;
    var k = e.key.toLowerCase();
    if (k === "e") { modifica = !modifica; sel = -1; selA = -1; aggiornaModo(); avviso(modifica ? "Pannello aperto" : "Spettacolo: E per riaprire il pannello"); return; }
    if (k === "m") { mascheraAttiva = !mascheraAttiva; aggiornaModo(); avviso(mascheraAttiva ? "Maschera attiva" : "Maschera spenta: si vede tutta la fonte"); return; }
    if (k === "t") { impostaBianco(!bianco); return; }
    if (k === "f") { schermoIntero(); return; }
    if (k === "h" && modifica) { apriPannello(st.pannelloChiuso); return; }
    if (!modifica || !sbloccata) return;
    if (k === "tab") { e.preventDefault(); selA = -1; sel = (sel + (e.shiftKey ? -1 : 1) + st.cerchi.length) % st.cerchi.length; disegna(); return; }
    if (k === "escape") { sel = -1; selA = -1; disegna(); return; }
    if (selA >= 0 && /^arrow/.test(k)) {
      var pa = st.punti[selA], pas = e.shiftKey ? 10 : 1;
      if (k === "arrowleft") pa[0] -= pas / W;
      if (k === "arrowright") pa[0] += pas / W;
      if (k === "arrowup") pa[1] -= pas / H;
      if (k === "arrowdown") pa[1] += pas / H;
      e.preventDefault(); disegna(); salva(); return;
    }
    if (sel < 0) return;
    var c = st.cerchi[sel], passo = (e.shiftKey ? 10 : 1);
    if (k === "arrowleft") c.dx -= passo / W;
    else if (k === "arrowright") c.dx += passo / W;
    else if (k === "arrowup") c.dy -= passo / H;
    else if (k === "arrowdown") c.dy += passo / H;
    else if (k === "+" || k === "=") c.s *= e.shiftKey ? 1.05 : 1.01;
    else if (k === "-" || k === "_") c.s /= e.shiftKey ? 1.05 : 1.01;
    else if (k === "backspace" || k === "delete") { st.cerchi.splice(sel, 1); sel = -1; }
    else return;
    e.preventDefault();
    disegna(); salva();
  }
  addEventListener("keydown", tasto);

  function aggiornaModo() {
    cg.classList.toggle("attivo", modifica && mascheraAttiva && sbloccata);
    $("pannello").hidden = !modifica;
    $("linguetta").hidden = !modifica;
    apriPannello(!st.pannelloChiuso);
    // senza maschera e fuori dalla mappatura i clic arrivano alla fonte (per esempio il tasto Avvia delle visuals)
    disegna();
  }

  // pannello a scomparsa: si chiude verso sinistra e resta la linguetta per riaprirlo
  function apriPannello(aperto) {
    st.pannelloChiuso = !aperto; salva();
    $("pannello").classList.toggle("chiuso", !aperto);
    $("linguetta").classList.toggle("via", aperto);
  }
  $("chiudi").addEventListener("click", function () { apriPannello(false); });
  $("linguetta").addEventListener("click", function () { apriPannello(true); });

  function impostaSblocco(v) {
    sbloccata = v; sel = -1; selA = -1;
    $("sblocca").setAttribute("aria-pressed", String(v));
    $("sblocca").textContent = v ? "🔓 Blocca mappatura" : "🔒 Sblocca mappatura";
    $("margine").disabled = !v;
    aggiornaModo();
  }
  $("sblocca").addEventListener("click", function () {
    impostaSblocco(!sbloccata);
    avviso(sbloccata ? "Mappatura sbloccata: i ritocchi valgono finché non ricarichi la pagina" : "Mappatura bloccata");
  });

  function schermoIntero() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(function () {});
  }

  var tAvviso = 0;
  function avviso(testo) {
    var a = $("avviso");
    a.textContent = testo; a.hidden = false; a.style.opacity = 1;
    clearTimeout(tAvviso);
    tAvviso = setTimeout(function () { a.style.opacity = 0; }, 2200);
  }

  /* ============================================================
     Fonte: visuals bolla (stessa origine, microfono permesso), un video del Mac o una finestra catturata
     ============================================================ */
  var iframe = $("fonteVisuals"), video = $("fonteVideo"), flusso = null;
  function fermaVideo() {
    if (flusso) { flusso.getTracks().forEach(function (t) { t.stop(); }); flusso = null; }
    video.pause(); video.removeAttribute("src"); video.srcObject = null; video.hidden = true;
  }
  function usaFonte(f) {
    st.fonte = f; salva();
    Array.prototype.forEach.call($("fonti").children, function (b) { b.setAttribute("aria-pressed", String(b.dataset.fonte === f)); });
  }
  function usaVisuals() {
    fermaVideo();
    if (!iframe.getAttribute("src")) {
      // il link segreto visuals (#k=...) passa alle visuals e sparisce dalla barra degli indirizzi
      iframe.src = "schermo.html" + location.search + location.hash;
      if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    }
    iframe.hidden = false;
    usaFonte("visuals");
  }
  function usaVideo(file) {
    fermaVideo();
    video.src = URL.createObjectURL(file);
    video.hidden = false; iframe.hidden = true;
    video.play().catch(function () {});
    usaFonte("video");
    avviso(file.name);
  }
  function usaCattura() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) { avviso("Questo browser non può catturare finestre"); return; }
    navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: false }).then(function (s) {
      fermaVideo();
      flusso = s; video.srcObject = s; video.hidden = false; iframe.hidden = true;
      video.play().catch(function () {});
      s.getVideoTracks()[0].addEventListener("ended", usaVisuals);
      usaFonte("cattura");
    }).catch(function () { avviso("Cattura annullata"); });
  }
  $("fonti").addEventListener("click", function (e) {
    var f = e.target.dataset && e.target.dataset.fonte;
    if (f === "visuals") usaVisuals();
    if (f === "video") $("sceltaVideo").click();
    if (f === "cattura") usaCattura();
  });
  $("sceltaVideo").addEventListener("change", function () { if (this.files[0]) usaVideo(this.files[0]); this.value = ""; });

  // i tasti premuti dentro le visuals arrivano anche qui
  iframe.addEventListener("load", function () {
    try { iframe.contentWindow.addEventListener("keydown", tasto); } catch (e) { /* altra origine */ }
    controllaAvvio();
  });

  // Avvia delle visuals dal pannello: preme il loro tasto Avvia senza spegnere la maschera
  function avvioVisuals() {
    try { return iframe.contentDocument.getElementById("avvio"); } catch (e) { return null; }
  }
  // stato delle visuals nel pannello: da avviare (tasto), avviate, oppure perché non partono
  function controllaAvvio() {
    var a = avvioVisuals(), b = a && iframe.contentDocument.getElementById("avvia");
    var visuals = st.fonte === "visuals", pronto = visuals && a && !a.hidden && b && !b.hidden;
    $("avviaVisuals").hidden = !pronto;
    $("avviaVisuals").disabled = !!(b && b.disabled);
    var testo = "";
    if (visuals) {
      if (!a) testo = "Visuals in caricamento…";
      else if (a.hidden) testo = "✓ Visuals avviate." + (bianco ? " Spegni Cerchi bianchi (T) per vederle." : " Premi E per lo spettacolo.");
      else if (!pronto) testo = "Manca il link segreto visuals. Apri il tuo link segreto (quello che finisce con schermo.html#k=…) " +
        "e cambia schermo.html in mappatura.html: da lì in poi questo browser se lo ricorda.";
    }
    $("statoVisuals").textContent = testo;
    $("statoVisuals").hidden = !testo;
  }
  setInterval(controllaAvvio, 1000);
  $("avviaVisuals").addEventListener("click", function () {
    var f;
    try { f = iframe.contentDocument.getElementById("avvioModulo"); } catch (e) { f = null; }
    if (!f) return;
    f.requestSubmit();
    avviso("Avvio delle visuals: consenti il microfono se Chrome lo chiede");
    setTimeout(controllaAvvio, 300);
    // un errore delle visuals (link non valido, rete) resterebbe nascosto dalla maschera: si ripete qui sotto
    setTimeout(function () {
      var err;
      try { err = iframe.contentDocument.getElementById("avvioErrore").textContent; } catch (e) { err = ""; }
      if (err) avviso("Visuals: " + err);
    }, 4000);
  });

  /* ============================================================
     Pannello
     ============================================================ */
  function impostaBianco(v) { bianco = v; $("bianco").setAttribute("aria-pressed", String(v)); disegna(); controllaAvvio(); }
  $("bianco").addEventListener("click", function () { impostaBianco(!bianco); });
  $("ripristina").addEventListener("click", function () {
    if (!confirm("Tornare al preset della parete del MONO? I ritocchi fatti si perdono.")) return;
    var f = st.fonte; st = iniziale(); st.fonte = f; sel = -1; salva(); impostaCursori(); disegna();
  });
  function impostaCursori() {
    $("morbido").value = st.morbido; $("morbidoV").textContent = st.morbido + " px";
    $("margine").value = st.margine; $("margineV").textContent = Math.round(st.margine * 100) + "%";
  }
  $("morbido").addEventListener("input", function () { st.morbido = +this.value; impostaCursori(); disegna(); salva(); });
  $("margine").addEventListener("input", function () { st.margine = +this.value; impostaCursori(); disegna(); salva(); });

  impostaCursori();
  $("margine").disabled = true;
  addEventListener("resize", dimensiona);
  dimensiona();
  aggiornaModo();
  usaVisuals();
})();
