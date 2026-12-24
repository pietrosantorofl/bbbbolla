/* bolla® — logica della pagina (non serve modificarlo: i contenuti sono in config.js) */
(function () {
  "use strict";

  var C = window.BOLLA;
  var DEMO = !C.apiUrl;
  // lingua (js/i18n.js): T traduce i testi della pagina, L i valori di config.js, M i messaggi del backend
  var T = I18N.T, L = I18N.L, M = I18N.M;
  var MESI = I18N.mesi;
  var GIORNI = I18N.giorni;

  /* ---------- serata da mostrare ---------- */
  function parseData(s) { var p = s.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function oggi() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }

  var future = C.serate
    .filter(function (s) { return parseData(s.data) >= oggi(); })
    .sort(function (a, b) { return a.data < b.data ? -1 : 1; });
  var richiesta = new URLSearchParams(location.search).get("serata");
  var serata = C.serate.filter(function (s) { return s.id === richiesta; })[0] || future[0] || C.serate[C.serate.length - 1];
  var passata = parseData(serata.data) < oggi();
  // pass: false = serata senza pass gratuiti (niente scheda, niente bottoni "Prenota pass"): restano workshop e cena
  var conPass = serata.pass !== false;

  /* ---------- helpers ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function bind(name, fn) { $$('[data-bind="' + name + '"]').forEach(fn); }
  function setText(name, text) { bind(name, function (n) { n.textContent = text; }); }
  function pending(text) { return el("span", "pending", text); }
  // supporto: nelle schermate dove può esserci un problema tecnico, l'email a cui scrivere (link cliccabile)
  var SUPPORTO = "bollacatania@gmail.com";
  function supporto(testo) {
    var p = el("p", "notice notice--supporto");
    var parti = T(testo).split("{email}");
    p.appendChild(document.createTextNode(parti[0]));
    var a = el("a", null, SUPPORTO);
    a.href = "mailto:" + SUPPORTO;
    p.appendChild(a);
    if (parti[1]) p.appendChild(document.createTextNode(parti[1]));
    return p;
  }

  var d = parseData(serata.data);
  var dataBreve = ("0" + d.getDate()).slice(-2) + "." + ("0" + (d.getMonth() + 1)).slice(-2) + "." + d.getFullYear();
  var dataLunga = GIORNI[d.getDay()] + " " + d.getDate() + " " + MESI[d.getMonth()] + " " + d.getFullYear();

  /* ---------- contenuti ---------- */
  setText("dataBreve", dataBreve);
  setText("dataLunga", dataLunga);
  setText("anno", new Date().getFullYear());
  document.title = C.rassegna.nome + " — " + dataBreve + (conPass ? T(serata.passRidotto ? " · Pass ridotto" : " · Pass gratuiti") : "");

  bind("quando", function (n) {
    n.textContent = dataLunga.charAt(0).toUpperCase() + dataLunga.slice(1);
    n.appendChild(document.createElement("br"));
    n.appendChild(serata.orario
      ? document.createTextNode(serata.orario.fine ? T("Ore {inizio} – {fine}", serata.orario) : T("Dalle {ora}", { ora: serata.orario.inizio }))
      : pending(T("Orario in arrivo")));
  });

  bind("dove", function (n) {
    var l = serata.luogo || {};
    if (!l.nome) { n.appendChild(pending(T("Location in arrivo"))); return; }
    var nome = l.mappa ? el("a", null, l.nome) : document.createTextNode(l.nome);
    if (l.mappa) { nome.href = l.mappa; nome.target = "_blank"; nome.rel = "noopener"; }
    n.appendChild(nome);
    if (l.indirizzo) { n.appendChild(document.createElement("br")); n.appendChild(document.createTextNode(l.indirizzo)); }
  });

  // prima il prezzo al botteghino, sotto l'ingresso gratuito con pass
  bind("ingresso", function (n) {
    // ingresso: false = niente riga Ingresso (es. finché non si sa)
    if (serata.ingresso === false) { n.parentNode.hidden = true; return; }
    // ingresso: testo = la riga così com'è (es. serata senza pass: gratis fino a mezzanotte, poi a pagamento)
    // oppure una lista di testi, uno per riga (es. 25.12: gratuito fino alle 22, poi 10€ o ridotto con pass)
    if (serata.ingresso) {
      [].concat(serata.ingresso).forEach(function (t, i) {
        if (i) n.appendChild(document.createElement("br")); else n.textContent = "";
        n.appendChild(document.createTextNode(L(t)));
      });
      return;
    }
    if (!serata.senzaPass) return;
    n.textContent = L(serata.senzaPass);
    n.appendChild(document.createElement("br"));
    n.appendChild(el("strong", null, T("Gratuito con pass")));
  });

  bind("presentazione", function (n) { if (C.rassegna.presentazione) n.textContent = L(C.rassegna.presentazione); });


  // nome dell'artista: link al profilo (Instagram, nuova scheda) o a una pagina del sito, se c'è
  function nomeArtista(a, cls) {
    // più artisti sulla stessa riga (es. due selezioni alla stessa ora): ognuno col suo link, separati da " · "
    if (a.artisti) {
      var g = el("span", cls);
      a.artisti.forEach(function (x, i) {
        if (i) g.appendChild(document.createTextNode(" · "));
        g.appendChild(nomeArtista(x));
      });
      return g;
    }
    if (!a.link) return el("span", cls, L(a.nome));
    var l = el("a", (cls ? cls + " " : "") + "artista", L(a.nome));
    l.href = a.link;
    if (/^https?:/.test(a.link)) { l.target = "_blank"; l.rel = "noopener"; }
    return l;
  }

  // sfera della locandina: quella della serata (es. ricolorata per un ospite), altrimenti la sfera bolla® di sempre
  bind("sfera", function (n) {
    if (!serata.sfera) return;
    n.src = serata.sfera.src;
    if (serata.sfera.ombra) n.style.filter = "drop-shadow(18px 28px 40px " + serata.sfera.ombra + ")";
    // bolle: la grafica divisa in livelli, ogni bolla con il suo movimento e il logo al centro di quella con logo: true.
    // Con "riduci movimento" resta l'immagine fissa (src).
    var bolle = serata.sfera.bolle;
    var fermo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!bolle || !bolle.length || fermo) return;
    var gruppo = el("div", "sfera-bolle");
    gruppo.setAttribute("role", "img");
    gruppo.setAttribute("aria-label", n.alt || "bolla®");
    if (n.style.filter) gruppo.style.filter = n.style.filter;
    var conLogo = null;
    bolle.forEach(function (b) {
      var d = el("div", "sfera-bolle__bolla sfera-bolle__bolla--" + (b.moto || "deriva"));
      d.style.left = b.box[0] + "%"; d.style.top = b.box[1] + "%"; d.style.width = d.style.height = b.box[2] + "%";
      var i = el("img"); i.src = b.src; i.alt = ""; i.decoding = "async";
      d.appendChild(i);
      gruppo.appendChild(d);
      if (b.logo) conLogo = b;
    });
    if (conLogo) {
      // il logo sta sopra tutte le bolle ma si muove insieme alla sua
      var lg = el("div", "sfera-bolle__logo sfera-bolle__bolla--" + (conLogo.moto || "deriva"));
      lg.style.left = (conLogo.box[0] + conLogo.box[2] / 2) + "%";
      lg.style.top = (conLogo.box[1] + conLogo.box[2] / 2) + "%";
      var li = el("img"); li.src = "assets/bolla-logo.png"; li.alt = "";
      lg.appendChild(li);
      gruppo.appendChild(lg);
    }
    n.replaceWith(gruppo);
  });

  // locandinaInArrivo: sotto la sfera la scritta "Locandina in arrivo" (finché la locandina non c'è)
  if (serata.locandinaInArrivo && !serata.locandinaHero) {
    var stage = $(".hero__stage");
    if (stage) stage.insertAdjacentElement("afterend", el("p", "locandina__arrivo pending", T("Locandina in arrivo")));
  }

  // locandinaHero: la locandina della serata (immagine) al posto di sfera, date e programma
  bind("locandinaHero", function (n) {
    var l = serata.locandinaHero;
    if (!l) return;
    n.src = l.src;
    n.alt = L(l.alt) || "";
    if (l.formato) { var f = l.formato.split(":"); n.width = 1080; n.height = Math.round(1080 * f[1] / f[0]); }
    n.hidden = false;
    var box = n.closest(".locandina");
    // locandina animata: video muto in loop al posto dell'immagine (che resta come anteprima e per "riduci movimento")
    var fermo = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (l.video && !fermo) {
      var v = document.createElement("video");
      v.className = n.className + " locandina__img--video";
      v.poster = l.src;
      v.width = n.width; v.height = n.height;
      v.muted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("preload", "auto");
      v.setAttribute("role", "img");
      v.setAttribute("aria-label", n.alt);
      v.src = l.video;
      n.replaceWith(v);
      var p = v.play();
      if (p && p.catch) p.catch(function () { /* autoplay bloccato (es. risparmio energetico): resta il primo fotogramma */ });
    }
    box.classList.add("locandina--immagine");
    // grande: true = la locandina più grande (larghezza fissa, si scorre), invece di stare tutta nello schermo
    if (l.grande) box.classList.add("locandina--grande");
    $(".hero__stage", box).hidden = true;
    $(".programma", box).hidden = true;
  });

  // collaborazione: { nome, src, w, h, alt, link } = grafica di chi organizza la serata con noi, intera, sopra la line-up
  bind("collaborazione", function (n) {
    var c = serata.collaborazione;
    if (!c) return;
    n.appendChild(el("figcaption", "section-title", T("In collaborazione con") + " " + c.nome));
    var img = el("img", "collab__img");
    img.src = c.src; img.alt = L(c.alt) || ""; img.width = c.w; img.height = c.h; img.loading = "lazy";
    var box = n;
    if (c.link) { box = el("a"); box.href = c.link; box.target = "_blank"; box.rel = "noopener"; n.appendChild(box); }
    box.appendChild(img);
    n.hidden = false;
  });

  // locandina: a sinistra il programma in ordine di orario (gli orari sono nella line-up), a destra food & beverage
  bind("lineupHero", function (n) {
    // programmaPubblico: false = nella locandina solo sfera e date
    // line-up vuota (serata ancora da annunciare): nella locandina solo sfera e date
    if (serata.programmaPubblico === false || !serata.lineup.length) { n.hidden = true; return; }
    var lista = $(".programma__lista", n), fb = $(".programma__fb ul", n);
    serata.lineup.forEach(function (a) {
      var li = el("li", a.main ? "is-main" : null);
      var nome = el("span", "programma__nome");
      nome.appendChild(nomeArtista(a));
      if (a.tag) nome.appendChild(el("sup", "tag", L(a.tag)));
      if (a.note) nome.appendChild(el("span", "note", "[" + L(a.note) + "]"));
      li.appendChild(nome);
      (a.minore ? fb : lista).appendChild(li);
    });
    if (!fb.children.length) $(".programma__fb", n).hidden = true;
  });

  // voci con "dettagli": si aprono e chiudono con un clic (details/summary, accessibile da tastiera)
  bind("lineup", function (n) {
    // programmaPubblico: false = al posto dei nomi una riga "TO BE ANNOUNCED", finché non esce la locandina;
    // sopra, solo le voci già annunciate (annunciato: true, es. il workshop del 4.12)
    var voci = serata.programmaPubblico === false
      ? serata.lineup.filter(function (a) { return a.annunciato; })
      : serata.lineup;
    // line-up vuota: niente titolo "Line-up" e niente lista
    if (serata.programmaPubblico !== false && !voci.length) {
      n.hidden = true;
      var titolo = n.previousElementSibling;
      if (titolo && titolo.classList.contains("section-title")) titolo.hidden = true;
      return;
    }
    voci.forEach(function (a) {
      var li = el("li", [a.minore ? "is-minore" : "", a.dettagli ? "ha-dettagli" : ""].join(" ").trim() || null);
      li.setAttribute("data-ora", a.ora || "");
      var riga = li;
      if (a.dettagli) {
        var det = el("details");
        riga = el("summary");
        riga.setAttribute("data-ora", a.ora || "");
        det.appendChild(riga);
        det.appendChild(dettagliArtista(a.dettagli, prenotaDi(a)));
        li.appendChild(det);
      }
      var name = el("span", "lineup__name");
      name.appendChild(nomeArtista(a));
      if (a.note) name.appendChild(el("span", "lineup__note", L(a.note)));
      riga.appendChild(name);
      if (a.tag) riga.appendChild(el("span", "lineup__tag", L(a.tag)));
      if (a.dettagli) riga.appendChild(el("span", "lineup__toggle"));
      n.appendChild(li);
    });
    if (serata.programmaPubblico === false) {
      var tba = el("li");
      tba.setAttribute("data-ora", "");
      // programmaTesto: testo della riga (es. "COMING SOON" per l'11.12), altrimenti "TO BE ANNOUNCED"
      tba.appendChild(el("span", "lineup__name", L(serata.programmaTesto) || "TO BE ANNOUNCED"));
      n.appendChild(tba);
    }
  });

  function dettagliArtista(d, prenota) {
    var box = el("div", "lineup__more");
    if (d.titolo) box.appendChild(el("p", "lineup__more-titolo", L(d.titolo)));
    // foto della voce (es. locandina ritagliata dei Liotru Afro Beat, 4.12): sopra la bio, più grande dei ritratti
    if (d.foto) {
      var f = el("img", "lineup__more-foto");
      f.src = d.foto.src;
      f.alt = L(d.foto.alt) || "";
      if (d.foto.w) { f.width = d.foto.w; f.height = d.foto.h; }
      f.loading = "lazy";
      f.decoding = "async";
      box.appendChild(f);
    }
    (d.testo || []).forEach(function (t) { box.appendChild(el("p", null, L(t))); });
    (d.persone || []).forEach(function (p) {
      var w = el("div", "lineup__persona" + (p.foto ? " lineup__persona--foto" : ""));
      // foto: ritratto 4:5 accanto alla bio (es. Officina Tropicale 27.11)
      if (p.foto) {
        var img = el("img", "lineup__persona-foto");
        img.src = p.foto;
        img.alt = p.nome;
        img.width = 640;
        img.height = 800;
        img.loading = "lazy";
        img.decoding = "async";
        w.appendChild(img);
      }
      var corpo = p.foto ? el("div") : w;
      var h = el("p", "lineup__persona-nome", p.nome);
      if (p.ruolo) h.appendChild(el("span", null, " · " + L(p.ruolo)));
      corpo.appendChild(h);
      if (p.testo) corpo.appendChild(el("p", null, L(p.testo)));
      // instagram: nome del profilo senza @ (es. i DJ del 4.12): link "@profilo" sotto il nome
      if (p.instagram) {
        var ig = el("a", "lineup__persona-ig", "@" + p.instagram);
        ig.href = "https://www.instagram.com/" + encodeURIComponent(p.instagram) + "/";
        ig.target = "_blank";
        ig.rel = "noopener";
        var r = el("p");
        r.appendChild(ig);
        corpo.appendChild(r);
      }
      if (corpo !== w) w.appendChild(corpo);
      box.appendChild(w);
    });
    if (prenota) {
      var b = el("a", "btn btn--small lineup__prenota", L(prenota.testo));
      b.href = prenota.href;
      box.appendChild(b);
    }
    return box;
  }

  // serata → attività: la voce della line-up con "attivita" prende il bottone dalla voce "attivita" di config.js
  // (pagina prenota.html?e=<id>, oppure la sua "pagina"). Senza voce, o senza bottone, l'attività non si prenota.
  function prenotaDi(a) {
    var x = a.attivita && (C.attivita || []).filter(function (e) { return e.id === a.attivita; })[0];
    if (!x || !x.bottone) return null;
    // bottone nella voce della line-up: testo diverso in home (es. tre workshop nella stessa serata, 11.12)
    // ?da=sito: fonte "sito" per chi prenota partendo dalla home (js/visite.js)
    return { href: (x.pagina ? x.pagina + "?da=sito" : "prenota.html?e=" + encodeURIComponent(x.id) + "&da=sito"), testo: a.bottone || x.bottone };
  }

  // accanto a "Prenota pass": un bottone per ogni voce della line-up che si prenota (workshop, cena…)
  bind("prenotazioni", function (n) {
    serata.lineup.forEach(function (a) {
      var p = prenotaDi(a);
      if (!p) return;
      // senza pass sono i bottoni principali della serata
      var b = el("a", conPass ? "btn btn--ghost" : "btn", L(p.testo));
      b.href = p.href;
      n.appendChild(b);
    });
  });

  // il testo unico parla dei pass: senza pass non serve
  bind("info", function (n) { if (!conPass) { n.hidden = true; return; } n.textContent = L(serata.passRidotto && C.infoUtiliRidotto || serata.passSingolo && C.infoUtiliSingolo || C.infoUtili); });

  bind("altreSerate", function (n) {
    var altre = future.filter(function (s) { return s.id !== serata.id; });
    if (!altre.length) return;
    var ul = $(".altre__list", n);
    altre.forEach(function (s) {
      var sd = parseData(s.data);
      var a = el("a");
      a.href = "?serata=" + encodeURIComponent(s.id);
      a.appendChild(el("span", null, sd.getDate() + " " + MESI[sd.getMonth()]));
      a.appendChild(el("span", null, (s.lineup.map(function (x) { return L(x.nome); }).slice(0, 2).join(", ") || C.rassegna.nome) + " →"));
      var li = el("li"); li.appendChild(a); ul.appendChild(li);
    });
    n.hidden = false;
  });

  bind("maggiorenne", function (n) {
    if (C.rassegna.richiediMaggiorenne) { n.hidden = false; $("input", n).required = true; }
  });
  bind("demo", function (n) { n.hidden = !DEMO; });

  /* ---------- API (Apps Script, o demo nel browser) ---------- */
  function api(action, dati) {
    // fonte: da dove arriva chi chiede il pass (js/visite.js)
    var body = Object.assign({ action: action, serata: serata.id, fonte: window.BOLLA_FONTE || "" }, dati || {});
    if (DEMO) return window.BOLLA_DEMO.call(body);
    // text/plain evita il preflight CORS, che Apps Script non gestisce
    return fetch(C.apiUrl, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(body)
    }).then(function (r) { return r.json(); });
  }

  /* ---------- modalità della pagina ---------- */
  var params = new URLSearchParams(location.search);
  var chiavePass = params.get("pass");
  var idInvito = params.get("invito");
  var idGruppo = params.get("gruppo");
  var modo = chiavePass ? "pass" : idInvito ? "invito" : idGruppo ? "unisciti" : "crea";
  // passSingolo: serata senza gruppi (colonna pass_singolo del foglio Serate): ognuno chiede il suo pass;
  // anche un vecchio link di gruppo porta al modulo del pass singolo
  if (serata.passSingolo && (modo === "crea" || modo === "unisciti")) modo = "singolo";
  var DIM = C.rassegna.dimensioneGruppo;
  var base = location.origin + location.pathname;

  var form = $("#form");
  var card = $(".card");
  var lead = $(".card__lead");
  var groupBox = $(".group");
  var result = $(".result");
  var cta = $(".mobile-cta");
  var titolo = $("#booking-title");

  var TESTI = {
    crea: {
      titolo: T("Pass di gruppo"),
      lead: T("Il pass gratuito è per gruppi da {n}. Registrati, poi manda il link del gruppo ai tuoi {amici} amici. Quando tutti e {n} hanno confermato la propria email, ognuno riceve il suo pass con QR. Se il gruppo non si completa, nessuno riceve il pass.", { n: DIM, amici: DIM - 1 }),
      bottone: T("Crea il gruppo"),
      cta: T("Crea il tuo gruppo")
    },
    unisciti: { titolo: T("Entra nel gruppo"), lead: "", bottone: T("Entra nel gruppo"), cta: T("Entra nel gruppo") },
    invito: { titolo: T("Pass su invito"), lead: "", bottone: T("Richiedi il pass"), cta: T("Richiedi il pass") },
    singolo: {
      // passRidotto: il pass dà il prezzo ridotto invece dell'ingresso gratuito (es. 25.12)
      titolo: T(serata.passRidotto ? "Pass ridotto" : "Pass gratuito"),
      lead: serata.passRidotto ? L(serata.passRidotto) + " " + T("Registrati: il pass ti arriva via email con il QR.")
        : T("Il pass è gratuito e personale: registrati e ti arriva via email con il QR."),
      bottone: T("Richiedi il pass"),
      cta: T("Richiedi il pass")
    },
    pass: { titolo: T("Il tuo pass"), lead: "", bottone: "", cta: T("Il tuo pass") }
  };
  titolo.textContent = TESTI[modo].titolo;
  lead.textContent = TESTI[modo].lead;
  $("[type=submit]", form).textContent = TESTI[modo].bottone;
  cta.textContent = TESTI[modo].cta;

  function linkGruppo(id) { return base + "?gruppo=" + encodeURIComponent(id); }

  /* ---------- disponibilità: solo "Disponibile" / "Esaurito" ---------- */
  function renderStato(testo, classe) {
    var box = $(".status");
    box.className = "status" + (classe ? " status--" + classe : "");
    $(".status__label", box).textContent = testo;
  }

  // Posti finiti: il modulo resta, ma diventa iscrizione alla lista d'attesa (nome ed email).
  var inAttesa = false;
  function attivaAttesa() {
    inAttesa = true;
    titolo.textContent = T("Lista d'attesa");
    lead.textContent = T(serata.passRidotto ? "I pass sono esauriti. Lascia nome ed email: se si libera un posto ti scriviamo noi." : "I pass gratuiti sono esauriti. Lascia nome ed email: se si libera un posto ti scriviamo noi.") +
      (serata.senzaPass ? T(" Senza pass: {prezzo}.", { prezzo: L(serata.senzaPass) }) : "");
    var cognome = form.cognome;
    cognome.required = false;
    cognome.closest(".field").hidden = true;
    cognome.closest(".field-row").classList.add("field-row--uno");
    $("[type=submit]", form).textContent = T("Mettimi in lista d'attesa");
    cta.textContent = T("Lista d'attesa");
  }

  function blocca(messaggio, conLinkNuovoGruppo, senzaSupporto) {
    form.hidden = true;
    var p = el("p", "notice", M(messaggio));
    lead.textContent = "";
    lead.appendChild(p);
    if (conLinkNuovoGruppo) {
      var a = el("a", "btn btn--ghost btn--block", T("Crea un nuovo gruppo"));
      a.href = base;
      lead.appendChild(a);
    }
    if (!senzaSupporto) lead.appendChild(supporto("Pensi che sia un errore o hai un problema tecnico? Scrivici a {email}."));
    cta.classList.add("is-hidden");
  }

  /* ---------- gruppo: avanzamento ---------- */
  function renderGruppo(g, target) {
    target.textContent = "";
    target.hidden = false;
    var head = el("div", "group__head");
    head.appendChild(el("span", null, g.capogruppo ? T("Gruppo di {nome}", { nome: g.capogruppo }) : T("Il gruppo")));
    head.appendChild(el("strong", null, T("{n}/{tot} confermati", { n: g.confermati, tot: g.dimensione })));
    target.appendChild(head);
    var ol = el("ol", "group__slots");
    for (var i = 0; i < g.dimensione; i++) {
      var m = g.membri[i];
      var li = el("li", m ? (m.confermato ? "is-ok" : "is-wait") : "is-free");
      li.appendChild(el("span", "group__dot"));
      li.appendChild(el("span", "group__name", m ? m.nome + (m.tu ? T(" (tu)") : "") : T("Posto libero")));
      li.appendChild(el("span", "group__state", m ? (m.confermato ? T("confermato") : T("deve confermare l'email")) : ""));
      ol.appendChild(li);
    }
    target.appendChild(ol);
    if (g.stato === "aperto") {
      var sc = new Date(g.scadenza);
      var quando = T("{giorno} {d} {mese} alle {ora}", { giorno: GIORNI[sc.getDay()], d: sc.getDate(), mese: MESI[sc.getMonth()], ora: ("0" + sc.getHours()).slice(-2) + ":" + ("0" + sc.getMinutes()).slice(-2) });
      target.appendChild(el("p", "group__note", T("Il gruppo va completato entro {quando}.", { quando: quando })));
    }
  }

  function shareBox(link) {
    var w = el("div", "share");
    var input = el("input", "share__link");
    input.readOnly = true; input.value = link; input.setAttribute("aria-label", T("Link del gruppo"));
    input.addEventListener("focus", function () { input.select(); });
    w.appendChild(input);
    var row = el("div", "share__row");
    var testo = T("Ti aspetto a {nome} il {data}: entra nel mio gruppo per il pass gratuito ", { nome: C.rassegna.nome, data: dataBreve });
    if (navigator.share) {
      var sh = el("button", "btn btn--small", T("Condividi"));
      sh.type = "button";
      sh.addEventListener("click", function () { navigator.share({ title: C.rassegna.nome, text: testo, url: link }).catch(function () {}); });
      row.appendChild(sh);
    }
    var wa = el("a", "btn btn--small", "WhatsApp");
    wa.href = "https://wa.me/?text=" + encodeURIComponent(testo + link);
    wa.target = "_blank"; wa.rel = "noopener";
    row.appendChild(wa);
    var cp = el("button", "btn btn--small btn--ghost", T("Copia link"));
    cp.type = "button";
    cp.addEventListener("click", function () {
      (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject())
        .then(function () { cp.textContent = T("Copiato"); }, function () { input.focus(); document.execCommand("copy"); cp.textContent = T("Copiato"); });
      setTimeout(function () { cp.textContent = T("Copia link"); }, 2000);
    });
    row.appendChild(cp);
    w.appendChild(row);
    return w;
  }

  function mostraRisultato(nodi) {
    form.hidden = true;
    groupBox.hidden = true;
    lead.textContent = "";
    result.textContent = "";
    nodi.forEach(function (n) { result.appendChild(n); });
    result.hidden = false;
    result.focus({ preventScroll: true });
    cta.classList.add("is-hidden");
  }

  /* ---------- caricamento iniziale ---------- */
  var statoGruppo = null;
  // modulo firmato dal server: serve per inviare e ha un tempo minimo (anti-bot)
  var modulo = null;
  var moduloDa = 0;
  var SECONDI_MINIMI = 4.5;
  function nuovoModulo(r) { modulo = r.modulo; moduloDa = Date.now(); }

  // Il backend può impiegare diversi secondi a rispondere: il modulo si mostra subito
  // e si compila nel frattempo; l'invio aspetta la risposta (serve il modulo firmato).
  var statoPronto = null;

  function avvia() {
    if (modo === "pass") return caricaPass();
    if (modo === "invito") lead.textContent = T("Controllo il tuo invito…");
    if (modo === "unisciti") lead.textContent = T("Carico il gruppo…");
    form.hidden = false;
    statoPronto = api("stato", { invito: idInvito, gruppo: idGruppo }).then(function (r) {
      if (!r || !r.ok) { renderStato(T("Non disponibile"), "esaurito"); blocca((r && r.messaggio) || T("Serata non disponibile.")); return; }
      if (r.dimensioneGruppo) DIM = r.dimensioneGruppo;
      nuovoModulo(r);
      if (!r.serata.aperta) {
        renderStato(passata ? T("Serata passata") : T("Prenotazioni chiuse"), "esaurito");
        return blocca(passata ? "Questa serata è passata." : "Le prenotazioni per questa serata sono chiuse.", false, true);
      }
      var esaurito = modo === "invito" || modo === "singolo" ? !r.serata.postiSingolo : modo === "crea" && !r.serata.postiGruppo;
      renderStato(esaurito ? T("Esaurito") : T("Disponibile"), esaurito ? "esaurito" : "ok");

      if (modo === "invito") {
        if (!r.invito.valido) return blocca(M(r.invito.messaggio) + T(" Senza invito puoi creare un gruppo da {n}.", { n: DIM }), true);
        if (esaurito) return attivaAttesa();
        lead.textContent = T("Hai un invito: il pass è personale e arriva via email con il QR.");
      } else if (modo === "unisciti") {
        var g = r.gruppo;
        if (!g.valido) return blocca(g.messaggio, true);
        statoGruppo = g;
        renderGruppo(g, groupBox);
        if (g.stato !== "aperto") return blocca(g.stato === "completo" ? "Questo gruppo è già completo." : T("Questo gruppo è scaduto prima di essere completato."), true);
        if (g.membri.length >= g.dimensione) return blocca(T("Il gruppo è al completo. Se qualcuno non conferma entro poche ore il posto si libera."), true);
        lead.textContent = T("{chi} ti ha invitato nel suo gruppo. Registrati con la tua email e conferma dal link che ti arriva: quando tutti e {n} hanno confermato, ognuno riceve il suo pass con QR. Se il gruppo non si completa, nessuno lo riceve.", { chi: g.capogruppo || T("Un amico"), n: g.dimensione });
      } else if (esaurito) {
        attivaAttesa();
      }
    }).catch(function () {
      renderStato(T("Non verificabile"));
      blocca(T("Connessione non riuscita. Ricarica la pagina tra poco."));
    });
  }

  function caricaPass() {
    $(".status").hidden = true;
    lead.textContent = T("Carico il tuo pass…");
    api("pass", { chiave: chiavePass }).then(function (r) {
      if (!r || !r.ok) return blocca((r && r.messaggio) || "Link non valido.", true);
      if (r.pass.serata !== serata.id) {
        location.replace(base + "?pass=" + encodeURIComponent(chiavePass) + "&serata=" + encodeURIComponent(r.pass.serata));
        return;
      }
      lead.textContent = "";
      var nodi = [];
      if (r.avviso) nodi.push(el("p", "notice", M(r.avviso)));
      if (r.pass.attivo) {
        nodi = nodi.concat(ticket(r));
      } else {
        nodi.push(el("p", "done__kicker", T("Ciao {nome}", { nome: r.pass.nome })));
        if (r.pass.stato === "confermato") nodi.push(el("p", "done__name", T("Email confermata")));
        if (r.gruppo) {
          var gbox = el("div", "group");
          renderGruppo(r.gruppo, gbox);
          nodi.push(gbox);
          if (r.gruppo.stato === "aperto") {
            nodi.push(el("p", "done__text", T("Il pass con QR si attiva solo quando tutti e {n} hanno confermato: ti arriva via email e lo trovi anche qui. Se il gruppo non si completa in tempo, nessuno riceve il pass. Manca qualcuno? Rimanda il link del gruppo:", { n: r.gruppo.dimensione })));
            nodi.push(shareBox(linkGruppo(r.gruppo.id)));
            nodi.push(el("p", "notice", T("Quando arriva, il pass potrebbe finire nello spam o nella scheda Promozioni: controlla anche lì.")));
            nodi.push(supporto("Problemi con il pass o con le email? Scrivici a {email}: ti aiutiamo noi."));
          } else if (r.gruppo.stato !== "completo") {
            var a = el("a", "btn btn--ghost btn--block", T("Crea un nuovo gruppo"));
            a.href = base;
            nodi.push(a);
          }
        }
      }
      mostraRisultato(nodi);
    }).catch(function () { blocca(T("Connessione non riuscita. Ricarica la pagina tra poco.")); });
  }

  function ticket(r) {
    var nodi = [];
    nodi.push(el("p", "done__kicker", r.pass.checkin ? T("Sei già entrato") : T("Ci vediamo dentro la bolla")));
    nodi.push(el("p", "done__name", r.pass.nome + " " + r.pass.cognome));
    var t = el("div", "ticket");
    var banner = el("img", "ticket__banner");
    banner.src = "assets/banner-sfera.jpg"; banner.alt = ""; banner.width = 851; banner.height = 315;
    t.appendChild(banner);
    t.appendChild(el("span", "ticket__label", T("Codice pass")));
    t.appendChild(el("span", "ticket__code", r.pass.codice));
    t.appendChild(el("span", "ticket__meta", (r.pass.singolo ? T("Pass personale") : r.pass.tipo === "invito" ? T("Su invito") : T("Pass di gruppo")) + " · " + dataBreve));
    if (window.qrcode && r.qr) {
      var qr = qrcode(0, "M");
      qr.addData(r.qr);
      qr.make();
      var box = el("div", "ticket__qr");
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", T("QR code del pass"));
      box.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
      t.appendChild(box);
    }
    nodi.push(t);
    nodi.push(el("p", "done__text", T("Mostra questo QR all'ingresso. Vale una sola volta: non condividerlo.")));
    var ics = el("button", "btn btn--ghost btn--block", T("Aggiungi al calendario"));
    ics.type = "button";
    ics.addEventListener("click", function () { scaricaIcs(r.pass.codice); });
    nodi.push(ics);
    return nodi;
  }

  /* ---------- invio ---------- */
  var errBox = $(".form__error");
  var errSupporto = supporto("Se il problema continua, scrivici a {email}.");
  errSupporto.hidden = true;
  errBox.parentNode.insertBefore(errSupporto, errBox.nextSibling);
  // conSupporto: errori del server o della rete (non i campi da correggere, né pass esauriti o serata chiusa)
  function errore(msg, conSupporto) { errBox.textContent = M(msg); errBox.hidden = !msg; errSupporto.hidden = !msg || !conSupporto; }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    errore("");
    var primoErrato = null;
    (inAttesa ? ["nome", "email"] : ["nome", "cognome", "email"]).forEach(function (c) {
      var i = form[c];
      i.value = i.value.trim();
      var ok = i.checkValidity() && i.value.length > 0;
      i.setAttribute("aria-invalid", ok ? "false" : "true");
      if (!ok && !primoErrato) primoErrato = i;
    });
    if (primoErrato) { errore(T(primoErrato.name === "email" ? "Controlla l'indirizzo email." : inAttesa ? "Inserisci il tuo nome." : "Inserisci nome e cognome.")); primoErrato.focus(); return; }
    if (C.rassegna.richiediMaggiorenne && !form.maggiorenne.checked) { errore(T("L'evento è riservato ai maggiorenni.")); return; }
    if (form.website.value) return; // bot

    var btn = $("[type=submit]", form);
    var testo = btn.textContent;
    btn.textContent = "";
    btn.appendChild(el("span", "spinner"));
    btn.appendChild(el("span", null, T("Un attimo…")));
    form.classList.add("is-loading");

    var dati = {
      nome: form.nome.value,
      cognome: form.cognome.value,
      email: form.email.value.toLowerCase(),
      // niente caselle: cliccando il bottone si accettano informativa e newsletter (testo sotto il bottone)
      privacy: true,
      newsletter: true,
      maggiorenne: C.rassegna.richiediMaggiorenne ? form.maggiorenne.checked : null,
      website: form.website.value
    };
    var azione = inAttesa ? "lista_attesa" : modo === "invito" ? "invito" : modo === "singolo" ? "singolo" : modo === "unisciti" ? "unisciti" : "crea_gruppo";
    if (modo === "invito") dati.invito = idInvito;
    if (modo === "unisciti") dati.gruppo = idGruppo;

    // aspetta la risposta di "stato"; chi compila più in fretta del minimo aspetta in silenzio il tempo che manca
    statoPronto
      .then(function () {
        if (form.hidden || !modulo) throw new Error("modulo");
        var attesa = Math.max(0, SECONDI_MINIMI * 1000 - (Date.now() - moduloDa));
        return new Promise(function (ok) { setTimeout(ok, attesa); });
      })
      .then(function () { dati.modulo = modulo; return api(azione, dati); })
      .then(function (r) {
        if (!r || !r.ok) {
          errore((r && r.messaggio) || T("Qualcosa è andato storto. Riprova tra poco."), !r || ["esaurito", "chiusa", "modulo"].indexOf(r.errore) < 0);
          if (r && r.errore === "modulo") {
            return api("stato", {}).then(function (s) {
              if (s && s.ok) { nuovoModulo(s); errore(T("La sessione era scaduta: abbiamo ricaricato il modulo, premi di nuovo il bottone.")); }
            });
          }
          return;
        }
        fatto(azione, dati, r);
      })
      .catch(function () { errore(T("Connessione non riuscita. Controlla la rete e riprova."), true); })
      .then(function () {
        form.classList.remove("is-loading");
        btn.textContent = testo;
      });
  });

  function fatto(azione, dati, r) {
    var nodi = [el("p", "done__kicker", T("Ci siamo quasi")), el("p", "done__name", (dati.nome + " " + dati.cognome).trim())];
    if (azione === "lista_attesa") {
      nodi[0].textContent = T("Sei in lista d'attesa");
      nodi.push(el("p", "done__text", T("Se si libera un posto ti scriviamo a {email}. Non serve fare altro.", dati)));
    } else if (azione === "crea_gruppo") {
      var ol = el("ol", "steps");
      ol.appendChild(el("li", null, T("Apri l'email che ti abbiamo mandato a {email} e conferma (controlla anche lo spam).", dati)));
      ol.appendChild(el("li", null, T("Manda questo link ai tuoi {amici} amici: ognuno si registra con la propria email.", { amici: DIM - 1 })));
      ol.appendChild(el("li", null, T("Quando tutti e {n} hanno confermato, ognuno riceve il suo pass con QR. Se il gruppo non si completa, nessuno riceve il pass.", { n: DIM })));
      nodi.push(ol);
      nodi.push(shareBox(linkGruppo(r.gruppo.id)));
    } else if (azione === "unisciti") {
      nodi.push(el("p", "done__text", T("Ti abbiamo mandato una email a {email}. Apri il link per confermare il tuo posto nel gruppo (controlla anche lo spam).", dati)));
    } else {
      nodi[0].textContent = T("Pass inviato");
      nodi.push(el("p", "done__text", T("Il tuo pass con QR è in arrivo a {email}. Controlla anche lo spam.", dati)));
    }
    // vale per tutte le email: possono arrivare con qualche minuto di ritardo o finire fuori dalla posta in arrivo
    nodi.push(el("p", "notice", T("Non trovi l'email? Può volerci qualche minuto: controlla anche lo spam e la scheda Promozioni.")));
    nodi.push(supporto("Dopo 15 minuti non è ancora arrivata, o hai sbagliato a scrivere l'email? Scrivici a {email}: ti aiutiamo noi."));
    mostraRisultato(nodi);
  }

  /* ---------- calendario (.ics) ---------- */
  function scaricaIcs(codice) {
    var ymd = serata.data.replace(/-/g, "");
    var dt;
    if (serata.orario && !serata.orario.fine) {
      // orario di fine non dichiarato: evento di 5 ore nel calendario
      dt = "DTSTART;TZID=Europe/Rome:" + ymd + "T" + serata.orario.inizio.replace(":", "") + "00\r\nDURATION:PT5H";
    } else if (serata.orario) {
      var fine = serata.orario.fine;
      var giornoFine = fine < serata.orario.inizio ? new Date(d.getTime() + 864e5) : d;
      var ymdFine = giornoFine.getFullYear() + ("0" + (giornoFine.getMonth() + 1)).slice(-2) + ("0" + giornoFine.getDate()).slice(-2);
      dt = "DTSTART;TZID=Europe/Rome:" + ymd + "T" + serata.orario.inizio.replace(":", "") + "00\r\n" +
           "DTEND;TZID=Europe/Rome:" + ymdFine + "T" + fine.replace(":", "") + "00";
    } else {
      var dopo = new Date(d.getTime() + 864e5);
      dt = "DTSTART;VALUE=DATE:" + ymd + "\r\nDTEND;VALUE=DATE:" + dopo.getFullYear() + ("0" + (dopo.getMonth() + 1)).slice(-2) + ("0" + dopo.getDate()).slice(-2);
    }
    var luogo = serata.luogo && serata.luogo.nome ? [serata.luogo.nome, serata.luogo.indirizzo].filter(Boolean).join(", ") : "";
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//bbbbolla.it//pass//IT", "BEGIN:VEVENT",
      "UID:" + serata.id + "@bbbbolla.it",
      "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, ""),
      dt,
      "SUMMARY:" + [C.rassegna.nome].concat(serata.lineup.filter(function (a) { return !a.minore; }).map(function (a) { return L(a.nome); }).join(", ") || []).join(" — "),
      "DESCRIPTION:Pass " + codice + " — " + location.href,
      luogo ? "LOCATION:" + luogo.replace(/,/g, "\\,") : null,
      "END:VEVENT", "END:VCALENDAR"
    ].filter(Boolean).join("\r\n");
    var a = el("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "bolla-" + serata.id + ".ics";
    document.body.appendChild(a); a.click(); a.remove();
  }

  // serata senza pass: via la scheda e i bottoni "Prenota pass" (un link a un pass già esistente si apre lo stesso)
  if (!conPass && (modo === "crea" || modo === "singolo")) {
    $("#prenota").hidden = true;
    $$('a[href="#prenota"]').forEach(function (a) { a.hidden = true; });
    $(".layout").classList.add("layout--senza-pass");
  } else {
    avvia();
  }

  /* ---------- pulsazione: bottone cliccato e poi la scheda, quando ci arriva lo scorrimento ---------- */
  function pulsa(n) { n.classList.remove("pulsa"); void n.offsetWidth; n.classList.add("pulsa"); }
  $$('a[href="#prenota"]').forEach(function (a) {
    a.addEventListener("click", function () {
      pulsa(a);
      setTimeout(function () { pulsa(card); }, 500);
    });
  });

  /* ---------- UI: barra in alto e CTA mobile ---------- */
  var topbar = $(".topbar");
  addEventListener("scroll", function () { topbar.classList.toggle("is-scrolled", scrollY > 8); }, { passive: true });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { cta.classList.toggle("is-hidden", en.isIntersecting || !result.hidden || form.hidden); });
    }, { threshold: 0.15 }).observe($("#prenota"));
  }
})();
