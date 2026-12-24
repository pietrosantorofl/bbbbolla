/**
 * bolla® — backend dei pass gratuiti (Google Apps Script + Google Sheet).
 *
 * Due modi per avere un pass (1 persona = 1 pass = 1 QR):
 *   - INVITO: link unlisted bbbbolla.it/?invito=<token>. Il pass parte subito via email.
 *   - GRUPPO: chi arriva senza invito crea un gruppo e gira il link bbbbolla.it/?gruppo=<id>.
 *     Ognuno si registra con la propria email e conferma aprendo il link personale ricevuto.
 *     Quando tutti i membri hanno confermato, i pass si attivano e ognuno riceve il suo QR.
 *
 * Il QR contiene la "chiave" del pass: stessa chiave del link personale bbbbolla.it/?pass=<chiave>.
 *
 * Fogli (creati da setup()):
 *   Serate  id | titolo | data | capienza | aperta | orario | luogo | senza_pass | chiusura_pass | chiusura_gruppi |
 *           promemoria | solleciti | regalo | pass_singolo | ingresso   (vedi "Serate e automazioni";
 *           pass_singolo TRUE = niente gruppi: ognuno chiede il suo pass dal sito, azione singolo)
 *   Inviti  token | etichetta | serata | max | scadenza | attivo | creato   (ogni invito vale per tutte le serate:
 *           la colonna serata non conta più; max = pass per serata)
 *   Gruppi  id | serata | creato | scadenza | capogruppo | stato | completato | confermati
 *   Pass    creato | serata | tipo | rif | nome | cognome | email | email_norm | chiave | codice | stato | confermato | checkin | newsletter | checkin_da | fonte
 *   Attesa  creato | serata | nome | cognome | email | email_norm | arrivato_da | newsletter | note
 *   Contatti creato | email_norm | email | nome | cognome | newsletter | prima | ultima | serate | aggiornato   (una riga per persona)
 *   Attività id | serata | tipo | titolo | inizio | prenotazione | posti | max_persone | attivo | avvisa | link | email | contributo | pagamento
 *           (tutto quello che succede in una serata: workshop, cena, live, dj…; vedi "Attività e prenotazioni")
 *   Prenotazioni creato | attivita | nome | cognome | telefono | telefono_norm | persone | note | email | fonte   (una riga per prenotazione)
 *   Visite  giorno | pagina | fonte | visite   (solo conteggi, nessun dato personale: vedi "Visite e provenienza")
 *   Collegamenti: Serate.id ← Pass/Gruppi/Attesa.serata · Serate.id ← Attività.serata · Attività.id ← Prenotazioni.attivita
 *   Archivio …: le righe delle serate passate, spostate dalla sveglia (vedi "Archivio")
 *
 * Web App: POST body JSON { action, ... } con action = stato | crea_gruppo | unisciti | invito | singolo | pass
 */

var CONFIG = {
  nomeMittente: 'bolla®',
  replyTo: 'bollacatania@gmail.com',   // le risposte alle email arrivano qui
  mittenteBrevo: 'pass@bbbbolla.it',   // mittente delle email inviate con Brevo (dominio da autenticare su Brevo)
  sito: 'https://bbbbolla.it',
  // valori di partenza: ogni serata può cambiarli nelle sue colonne del foglio Serate (luogo, orario, senza_pass…)
  luogo: 'MONO, Via Gornalunga 12, 95129 Catania CT',   // compare nelle email
  orario: 'dalle 20:00',          // compare nelle email
  senzaPass: '5€ al botteghino dopo le 22:30',  // compare nelle email ('' = niente)
  newsletterObbligatoria: true,   // deve coincidere con newsletterObbligatoria in js/config.js
  dimensioneGruppo: 3,
  chiusuraGruppi: '22:00',        // il giorno della serata: entro quest'ora il gruppo va completato, dopo non se ne creano di nuovi
  chiusuraPass: '22:00',          // il giorno della serata: da quest'ora nessun pass nuovo; il modulo resta, all'invio risponde "esauriti"
  oreConferma: 48,                // dopo, un membro che non ha confermato perde il posto nel gruppo
  minutiTraReinvii: 15,           // anti-spam: ogni quanto si può rimandare il link alla stessa persona
  riservaGmail: 20,               // con Gmail come canale principale: a queste email rimaste oggi si passa a Brevo

  /* anti-bot */
  secondiMinimiModulo: 4,         // un modulo inviato prima di N secondi dall'apertura viene respinto
  oreValiditaModulo: 2,           // dopo, il modulo va ricaricato
  maxRegistrazioniAlMinuto: 60,   // tetto globale: oltre, le richieste vengono respinte per un minuto

  /* serata nuova dal menu del foglio (bolla® → Nuova serata…). Dal 07.11 nessun invio automatico (scelta dell'utente):
     automazioni vuote = spente. Per riaccenderne una scrivi l'ora nella riga della serata (es. promemoria "-2 14:00",
     solleciti "09:30", regalo "18:00, 22:00"). Recap via email tolto il 24.11: i numeri stanno nella dashboard. */
  nuovaSerata: {
    promemoria: '',
    solleciti: '',
    regalo: ''                              // vuoto = chi è in un gruppo incompleto non riceve il pass
  },

  /* archivio: le righe di una serata passano nei fogli "Archivio …" dopo questi giorni, di notte */
  giorniPrimaArchivio: 2,
  oreArchivio: [3, 6],            // tra le 3:00 e le 6:00, quando nessuno usa il sito

  /* email temporanee: lista pubblica aggiornata (~10.000 domini) + controllo che il dominio riceva posta */
  listaUsaEGetta: 'https://raw.githubusercontent.com/disposable-email-domains/disposable-email-domains/main/disposable_email_blocklist.conf',
  controlloDominio: true,

  /* visite del sito: tetto globale al minuto (oltre, le visite non si contano: protegge le quote di Apps Script) */
  visiteMaxAlMinuto: 300
};

var TZ = 'Europe/Rome';
var COLONNE = {
  Serate: ['id', 'titolo', 'data', 'capienza', 'aperta', 'orario', 'luogo', 'senza_pass', 'chiusura_pass', 'chiusura_gruppi',
    'promemoria', 'solleciti', 'regalo', 'pass_singolo', 'ingresso'],
  Inviti: ['token', 'etichetta', 'serata', 'max', 'scadenza', 'attivo', 'creato'],
  Gruppi: ['id', 'serata', 'creato', 'scadenza', 'capogruppo', 'stato', 'completato', 'confermati'],
  Pass: ['creato', 'serata', 'tipo', 'rif', 'nome', 'cognome', 'email', 'email_norm', 'chiave', 'codice', 'stato', 'confermato', 'checkin', 'newsletter', 'checkin_da', 'fonte'],
  Attesa: ['creato', 'serata', 'nome', 'cognome', 'email', 'email_norm', 'arrivato_da', 'newsletter', 'note'],
  Contatti: ['creato', 'email_norm', 'email', 'nome', 'cognome', 'newsletter', 'prima', 'ultima', 'serate', 'aggiornato'],
  // email: TRUE = la prenotazione chiede anche l'email e manda la conferma; contributo: testo libero (es. "5€") nella conferma;
  // pagamento: link per pagare il contributo (es. SumUp): la conferma dice in evidenza che il posto vale solo dopo il pagamento
  'Attività': ['id', 'serata', 'tipo', 'titolo', 'inizio', 'prenotazione', 'posti', 'max_persone', 'attivo', 'avvisa', 'link', 'email', 'contributo', 'pagamento'],
  Prenotazioni: ['creato', 'attivita', 'nome', 'cognome', 'telefono', 'telefono_norm', 'persone', 'note', 'email', 'fonte'],
  Visite: ['giorno', 'pagina', 'fonte', 'visite']
};
var COLONNE_TESTO = ['id', 'data', 'serata', 'rif', 'chiave', 'codice', 'capogruppo', 'token', 'email', 'email_norm', 'nome', 'cognome',
  'telefono', 'telefono_norm', 'confermati', 'attivita', 'prima', 'ultima', 'inizio', 'link',
  'orario', 'chiusura_pass', 'chiusura_gruppi', 'promemoria', 'solleciti', 'regalo', 'contributo', 'pagamento', 'fonte', 'pagina', 'giorno'];
// fogli spostati in archivio, con la colonna che dice a quale serata appartiene la riga
var DA_ARCHIVIARE = { Pass: 'serata', Gruppi: 'serata', Attesa: 'serata' };
// riserva se la lista online non è raggiungibile
var DOMINI_USA_E_GETTA = ['mailinator.com', 'yopmail.com', 'yopmail.fr', 'guerrillamail.com', 'guerrillamail.info', 'sharklasers.com',
  'grr.la', '10minutemail.com', 'temp-mail.org', 'tempmail.com', 'tempmail.net', 'trashmail.com', 'getnada.com', 'dispostable.com',
  'maildrop.cc', 'throwawaymail.com', 'mohmal.com', 'emailondeck.com', 'mintemail.com', 'tempr.email', 'fakeinbox.com', 'mailnesia.com',
  'tmail.ws', 'tmpmail.org', 'mail.tm', 'spamgourmet.com', 'jetable.org', 'mailcatch.com', 'moakt.com', 'burnermail.io'];
// provider noti: niente controllo DNS
var DOMINI_NOTI = ['gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.it', 'outlook.com', 'outlook.it', 'live.com', 'live.it',
  'yahoo.com', 'yahoo.it', 'icloud.com', 'me.com', 'libero.it', 'virgilio.it', 'tiscali.it', 'alice.it', 'tim.it', 'email.it',
  'fastwebnet.it', 'proton.me', 'protonmail.com', 'pec.it'];

/* ============================================================
   Setup e menu del foglio
   ============================================================ */

function setup() {
  var ss = SpreadsheetApp.getActive();
  rinominaModelloVecchio_(ss);
  Object.keys(COLONNE).forEach(function (nome) {
    var sh = ss.getSheetByName(nome) || ss.insertSheet(nome);
    if (sh.getLastRow() === 0) {
      sh.appendRow(COLONNE[nome]);
      sh.setFrozenRows(1);
      // id e chiavi come testo: "1e50..." o "0123" non devono diventare numeri
      COLONNE[nome].forEach(function (c, i) {
        if (COLONNE_TESTO.indexOf(c) >= 0) sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat('@');
      });
    }
  });
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('bolla®')
    .addItem('Nuova serata…', 'nuovaSerataDaMenu')
    .addItem('Crea link invito…', 'creaInvitoDaMenu')
    .addItem('Esporta newsletter', 'esportaNewsletter')
    .addSeparator()
    .addItem('Crea link segreto staff (app ingresso)', 'creaLinkStaffDaMenu')
    .addItem('Crea link segreto visuals (schermo e regia)', 'creaLinkVisualsDaMenu')
    .addItem('Crea link segreto dashboard (numeri)', 'creaLinkDashboardDaMenu')
    .addItem('Crea link segreto pagina di stato (backend)', 'creaLinkStatoDaMenu')
    .addItem('Imposta chiave Brevo…', 'impostaChiaveBrevoDaMenu')
    .addItem('Invia email di prova (Brevo)', 'emailProvaDaMenu')
    .addItem('Attiva sveglia automatica', 'attivaSvegliaDaMenu')
    .addToUi();
}

// Dal menu: Google chiede qui le autorizzazioni nuove (la pagina della Web App non può farlo).
function attivaSvegliaDaMenu() {
  SpreadsheetApp.getUi().alert('Sveglia automatica: ' + installaSveglia_());
}

function creaInvitoDaMenu() {
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('Nuovo invito', 'Nome del link (es. "Artisti", "Amici di Marco"):', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var r2 = ui.prompt('Nuovo invito', 'Quanti pass al massimo con questo link? Lascia vuoto per nessun limite.', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  var testoMax = r2.getResponseText().trim();
  var max = testoMax ? Math.floor(Number(testoMax)) : '';
  if (testoMax && !(max > 0)) { ui.alert('Numero non valido.'); return; }
  var token = token_(12);
  appendi_('Inviti', { token: token, etichetta: r1.getResponseText().trim(), serata: '', max: max, scadenza: '', attivo: 'TRUE', creato: new Date() });
  ui.alert('Link invito creato', CONFIG.sito + '/?invito=' + token +
    '\n\nVale per tutte le serate (il tetto vale per ogni serata). Per limitarlo a una serata scrivi il suo id nella colonna "serata". ' +
    'Per spegnerlo scrivi FALSE in "attivo".', ui.ButtonSet.OK);
}

// Una riga nel foglio Serate, con le automazioni di CONFIG.nuovaSerata già compilate (si cambiano nella riga).
// Il sito mostra la serata quando la aggiungi anche in js/config.js, con lo stesso id.
function nuovaSerataDaMenu() {
  var ui = SpreadsheetApp.getUi();
  var r1 = ui.prompt('Nuova serata', 'Data (AAAA-MM-GG, es. 2026-11-13). Diventa anche l\'id della serata.', ui.ButtonSet.OK_CANCEL);
  if (r1.getSelectedButton() !== ui.Button.OK) return;
  var data = r1.getResponseText().trim();
  if (!/^\d{4}-\d\d-\d\d$/.test(data)) { ui.alert('Data non valida: scrivila come 2026-11-13.'); return; }
  var db = carica_(['Serate']);
  if (trova_(db.Serate, 'id', data)) { ui.alert('Esiste già una serata con id ' + data + '.'); return; }
  var r2 = ui.prompt('Nuova serata', 'Titolo (compare nelle email e nell\'app ingresso):', ui.ButtonSet.OK_CANCEL);
  if (r2.getSelectedButton() !== ui.Button.OK) return;
  var r3 = ui.prompt('Nuova serata', 'Capienza (posti per i pass):', ui.ButtonSet.OK_CANCEL);
  if (r3.getSelectedButton() !== ui.Button.OK) return;
  var capienza = Math.floor(Number(r3.getResponseText().trim()));
  if (!(capienza > 0)) { ui.alert('Numero non valido.'); return; }
  var n = CONFIG.nuovaSerata;
  appendi_('Serate', { id: data, titolo: r2.getResponseText().trim() || 'bolla®', data: data, capienza: capienza, aperta: 'TRUE',
    promemoria: n.promemoria, solleciti: n.solleciti, regalo: n.regalo });
  ui.alert('Serata ' + data + ' creata', 'Automazioni nella riga (cancella una cella per spegnerla):\n' +
    '• promemoria di conferma: ' + (n.promemoria || 'no') + '\n• solleciti: ' + (n.solleciti || 'no') +
    '\n• pass dati lo stesso ai gruppi incompleti: ' + (n.regalo || 'no') +
    '\n\nLuogo, orario e prezzo senza pass: se diversi dal solito, scrivili nelle colonne luogo, orario, senza_pass.' +
    '\nRicorda di aggiungere la serata anche in js/config.js (line-up), con id ' + data + '.', ui.ButtonSet.OK);
}

/* ============================================================
   HTTP
   ============================================================ */

// Aprire l'URL della Web App da browser: crea i fogli se mancano e mostra lo stato.
// La prima volta, da proprietario, Google chiede anche le autorizzazioni.
// Dal 07.11 la pagina di stato si vede solo con il link segreto (…/exec?k=<segreto>, menu del foglio):
// senza, una riga e basta, nessuna lettura dei fogli e nessun lavoro.
function doGet(e) {
  if (!accessoStato_(e && e.parameter && e.parameter.k)) {
    Utilities.sleep(800);
    return HtmlService.createHtmlOutput('<!doctype html><meta charset="utf-8"><p style="font-family:Helvetica,Arial,sans-serif">bolla&reg;</p>')
      .setTitle('bolla®');
  }
  setup();
  aggiornamentiUnaTantum_(); // idempotente: ogni aggiornamento gira una volta sola
  var db = carica_(['Serate', 'Pass', 'Gruppi']);
  aggiornaConfermati_(db);
  var props = PropertiesService.getScriptProperties();
  var emailEventi = props.getProperty('EVENTI_BREVO_EMAIL');
  if (emailEventi && chiaveBrevo_()) eventiBrevo_(emailEventi);
  var sveglia = installaSveglia_();
  var ss = SpreadsheetApp.getActive();
  var quota = quotaGmail_();
  var s = prossimaSerata_(db);
  var riga = function (testo, k) { return '<p>' + testo + ': ' + esc_(props.getProperty(k) || 'nessuno') + '</p>'; };
  var html = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<div style="font-family:Helvetica,Arial,sans-serif;max-width:480px;margin:40px auto;padding:0 16px">' +
    '<h1 style="font-size:40px;margin:0">bolla&reg;</h1>' +
    '<p style="font-size:18px">Backend dei pass attivo.</p>' +
    '<p>Fogli: ' + Object.keys(COLONNE).map(function (n) { return ss.getSheetByName(n) ? n + ' ✓' : n + ' ✗'; }).join(' · ') + '</p>' +
    '<p>Email Gmail ancora inviabili oggi: ' + (quota < 0 ? 'non disponibile ora' : quota) + '</p>' +
    '<p>Brevo: ' + (chiaveBrevo_() ? 'collegato ✓' : 'non collegato') + '</p>' +
    '<p>Canale email principale: ' + (chiaveBrevo_() && !usaGmail_(quota) ? 'Brevo' : 'Gmail') +
      (gmailPrima_() ? ' (Gmail finché restano più di ' + CONFIG.riservaGmail + ' email oggi, poi Brevo)' : '') + '</p>' +
    '<p>Prossima serata: ' + (s ? esc_(s.id + ' — ' + s.titolo) : 'nessuna') + '</p>' + (s ? automazioniInfo_(s) : '') +
    riga('Ultima prova Brevo', 'BREVO_ESITO') +
    riga('Automazioni 27.11 copiate dal 6.11', 'AUTOMAZIONI_27_11') +
    riga('Prove email automatiche 27.11', 'PROVE_27_11') +
    riga('Recap eliminato', 'RECAP_TOLTO') +
    riga('Promemoria di conferma', 'PROMEMORIA_ESITO') +
    riga('Solleciti', 'SOLLECITI_ESITO') +
    riga('Pass dati lo stesso (gruppi incompleti)', 'REGALO_ESITO') +
    riga('Backup nel Drive', 'BACKUP_ESITO') +
    riga('Archivio', 'ARCHIVIO_ESITO') +
    riga('Contatti', 'CONTATTI_ESITO') +
    riga('Avvisi prenotazioni eventi', 'AVVISI_ESITO') +
    riga('Ricerca segnalazione', 'CERCA_ESITO') +
    riga('QR esterni', 'QR_ESTERNI_ESITO') +
    riga('Attività e prenotazioni (riordino del 09.11)', 'MODELLO_ESITO') +
    riga('Fogli vecchi eliminati', 'VECCHI_ESITO') +
    '<p>Tab del file: ' + ss.getSheets().map(function (sh) { return esc_(sh.getName()) + ' (' + Math.max(0, sh.getLastRow() - 1) + ')'; }).join(' · ') + '</p>' +
    riga('Mail Vibes', 'VIBES_ESITO') +
    riga('Mail Vibes secondo Brevo', 'VIBES_VERIFICA') +
    riga('Mail invito', 'INVITO_ESITO') +
    riga('Mail invito, destinatari', 'INVITO_CONTEGGIO') +
    riga('Drum Circle, PayPal ai già prenotati', 'DRUMCIRCLE_PAYPAL_ESITO') +
    riga('Drum Circle, avviso orario 20:00', 'DRUMCIRCLE_ORARIO_ESITO') +
    riga('Prove conferme 18–29.12 (cene e workshop)', 'PROVE_FESTE_ESITO') +
    riga('Prenotazioni per attività (conteggio del 14.12)', 'PRENOTAZIONI_CONTEGGIO') +
    riga('Prenotazioni cena 13.11 eliminate', 'ELIMINA_CENA_1311_ESITO') +
    riga('Archivi per serata (conteggio del 14.12)', 'ARCHIVI_CONTEGGIO') +
    riga('Archivi 30.10, 6.11, 13.11 eliminati', 'ELIMINA_ARCHIVI_ESITO') +
    riga('Eventi Brevo', 'EVENTI_BREVO') +
    '<p>Sveglia automatica: ' + sveglia + '</p>' +
    erroriAggiornamenti_() + colonneSfasate_(ss) + confermeInSospeso_(db) + (s ? gruppiInSospeso_(db, s.id) : '') + '</div>';
  return HtmlService.createHtmlOutput(html).setTitle('bolla® backend');
}

function doPost(e) {
  var d;
  try {
    d = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_(errore_('dati', 'Richiesta non valida.'));
  }
  try {
    switch (d.action) {
      case 'stato': return json_(azioneStato_(d));
      case 'crea_gruppo': return json_(azioneCreaGruppo_(d));
      case 'unisciti': return json_(azioneUnisciti_(d));
      case 'invito': return json_(azioneInvito_(d));
      case 'singolo': return json_(azioneSingolo_(d));
      case 'pass': return json_(azionePass_(d));
      case 'lista_attesa': return json_(azioneListaAttesa_(d));
      case 'staff_lista': return json_(azioneStaffLista_(d));
      case 'staff_checkin': return json_(azioneStaffCheckin_(d));
      case 'live_feed': return json_(azioneLiveFeed_(d));
      case 'live_regia': return json_(azioneLiveRegia_(d));
      case 'dashboard': return json_(azioneDashboard_(d));
      case 'visita': return json_(azioneVisita_(d));
      case 'evento_stato': return json_(azioneEventoStato_(d));
      case 'evento_prenota': return json_(azioneEventoPrenota_(d));
      // pagine dei primi eventi (workshop.html, 6nov-tavolacunzata): stesse azioni, risposta nel loro formato
      case 'workshop_stato': return json_(azioneEventoStato_(d, 'workshop'));
      case 'workshop_prenota': return json_(azioneEventoPrenota_(d, 'workshop'));
      case 'cena_stato': return json_(azioneEventoStato_(d, 'cena'));
      case 'cena_prenota': return json_(azioneEventoPrenota_(d, 'cena'));
    }
    return json_(errore_('dati', 'Azione sconosciuta.'));
  } catch (err) {
    console.error(err && err.stack || err);
    return json_(errore_('server', 'Errore temporaneo. Riprova tra poco.'));
  }
}

/* ---------- sveglia ----------
 * Apps Script "si addormenta" dopo qualche minuto senza richieste e la prima risposta
 * può impiegare oltre 20 secondi. Un trigger ogni 5 minuti tiene caldi script, cache e foglio,
 * e intanto fa il lavoro a orario: automazioni delle serate e archivio.
 * Lo installa doGet: basta aprire l'URL della Web App da proprietario.
 * Google concede ai trigger 90 minuti al giorno: la sveglia legge solo i fogli che servono, una volta. */
function sveglia() {
  CacheService.getScriptCache().get('sveglia');
  aggiornamentiUnaTantum_();
  // finché l'ultima prova Brevo è fallita, riprova a ogni giro: quando funziona arriva l'email e si ferma
  var esitoBrevo = PropertiesService.getScriptProperties().getProperty('BREVO_ESITO') || '';
  if (chiaveBrevo_() && esitoBrevo.indexOf('errore') === 0) provaBrevo_();
  dominiUsaEGetta_();
  var db = carica_(['Serate', 'Pass', 'Gruppi']);
  aggiornaConfermati_(db);
  linkAttivita_();
  salvaVisite_();
  automazioni_(db);
  backupMattinoDopo_(db);
  archivio_(db);
}

// Il mattino dopo ogni serata (dalle 8 alle 12) una copia verificata del file nel Drive, una volta sola per serata
// (proprietà "backup-dopo:<serata>"). Esito e link in "Backup nel Drive" nella pagina di stato.
// L'archivio di due giorni dopo fa comunque il suo backup prima di spostare le righe.
function backupMattinoDopo_(db) {
  try {
    var ora = Number(Utilities.formatDate(new Date(), TZ, 'H'));
    if (ora < 8 || ora >= 12) return;
    var ieri = spostaGiorno_(oggi_(), -1);
    var props = PropertiesService.getScriptProperties();
    db.Serate.forEach(function (r) {
      var s = serata_(db, r.id);
      if (!s || s.data !== ieri || props.getProperty('backup-dopo:' + s.id)) return;
      // segnato prima di partire: se la copia non si verifica non si ritenta ogni 5 minuti (l'esito lo dice)
      props.setProperty('backup-dopo:' + s.id, new Date().toISOString());
      backupDrive_();
    });
  } catch (err) {
    console.error('Backup del mattino dopo non riuscito: ' + err);
  }
}

// Colonna "confermati" del foglio Gruppi (es. 2/3), solo da leggere: la riscrive la sveglia ogni 5 minuti,
// solo per le serate da ieri in poi e solo nelle celle cambiate. Un errore qui non deve fermare la sveglia.
function aggiornaConfermati_(db) {
  try {
    if (!db.Gruppi.length) return;
    var col = db.Gruppi[0]._head.indexOf('confermati') + 1;
    db.Gruppi.forEach(function (g) {
      if (!g.id || !serataInCorso_(db, g.serata)) return;
      var v = statoGruppo_(db, g).confermati.length + '/' + CONFIG.dimensioneGruppo;
      if (String(g.confermati) === v) return;
      // l'apostrofo tiene il testo: "1/3" altrimenti diventa una data
      g._foglio.getRange(g._riga, col).setValue("'" + v);
      g.confermati = v;
    });
  } catch (err) {
    console.error('Colonna confermati non aggiornata: ' + err);
  }
}

// Modifiche ai dati da fare una volta sola: partono con la sveglia (ogni 5 minuti), ognuna segnata
// nelle proprietà dello script così non si ripete. Poi la riga puoi cambiarla a mano nel foglio.
// Le voci già fatte si tolgono da qui (restano nella storia di git): ogni giro rilegge solo quelle nuove.
// Promemoria, solleciti e pass regalo non stanno qui: si impostano per serata nel foglio Serate.
function aggiornamentiUnaTantum_() {
  var props = PropertiesService.getScriptProperties();
  var fatti = props.getProperties();
  [
    // serata bolla® del 25.12 (richiesta dell'utente, 22.12): porte 20:00, gratis fino alle 22:00, poi 10€ o 5€ con pass.
    // Pass singoli e capienza 300 come il 18.12, automazioni spente come CONFIG.nuovaSerata. Colonna nuova: ingresso.
    { id: 'serata-2026-12-25', fai: function () {
      assicuraColonne_('Serate');
      var db = carica_(['Serate']);
      var campi = { pass_singolo: 'TRUE', orario: 'dalle 20:00', senza_pass: 'gratuito fino alle 22:00, poi 10€',
        ingresso: 'Gratuito fino alle 22:00 · dalle 22:00 10€, ridotto 5€ con pass' };
      var r = trova_(db.Serate, 'id', '2026-12-25');
      if (r) aggiorna_(db.Serate, r, campi);
      else {
        var n = CONFIG.nuovaSerata;
        appendi_('Serate', Object.assign({ id: '2026-12-25', titolo: 'bolla®', data: '2026-12-25', capienza: 300, aperta: 'TRUE',
          promemoria: n.promemoria, solleciti: n.solleciti, regalo: n.regalo }, campi));
      }
      CacheService.getScriptCache().remove('stato:2026-12-25');
    } },
    // 85 QR di un'altra biglietteria per la serata del 18.12 (richiesta dell'utente, 18.12), come l'11.12:
    // pass su invito confermati, rif 'qr-esterni', contano nella capienza. Esito: "QR esterni" nella pagina di stato.
    { id: 'qr-esterni-2026-12-18', fai: function () {
      var out = conLock_(function () { aggiungiQrEsterni_('2026-12-18', [
        'FV85A37BVKH69G0988YD8KT4RE', 'GSF4860ETGK5KQ964PPSZ96173', 'Y923DH2HBKWW1TDKC97CW0C1GJ', '4K0KFY76ZNHP3999BSNQT0XDVD',
        'FQE6FJ0RS5QC0D5WFDCZ5VW5PZ', '5XGC2CZ5T7FEJ1SG69M90ZAEPP', 'DCRHRQE9WW4ENH08A0V3B002DW', 'KZ7TEG4D6TYK1MF6SRYGK334FK',
        'DYKFFDSR7SY85MNK333XWP74BJ', 'B6KE5GCF53ZGW59CW7BF91SZ34', 'R03AT3BNWXK3PDAS0PDNFQRQE5', 'DK0FQMP2VP6WK5AGDC2FQRJMRD',
        'K5VZJF27MP714GVQSFE15A2M1P', '9HNCZ4AHJ12BNWZHPE0R5FG57A', 'NXG0NCPW7FDC39A3XDZBS7HP11', '419PMZZCP9S563CT2P5PDR6WA7',
        'YPJQ7TF8BQB2VCCK0C9TXZAQXW', 'NEDG1KY71ABEFW9ZZWQG5ZVWJ5', 'HFPPHP04GKNVTAK1Q62XT0EW7B', 'T394Z0CW3E9WYQ12KGP0BBQYW5',
        'M7RJK2SAGS56BE61CE8M5J11YA', 'J9VRZGJN8HTR1N5FWZDPH74QHX', '6XT4SR34YM9GX689XM1P54VE1G', 'MMTRTQ44NWJ32WNEDE2096A8AB',
        'MCJG0BBNJ17R5AWMEK4YSS81AG', 'B2VB3378WGKP2NC6MCK435QNN1', '8R8HXD4ZNFXWM1E2MMQBDC4PCH', 'R5Y0H714TBP5GCXZEM6PEB2PG0',
        'C871WAT5S34T7MA1ZZHGPWAH0H', '1XT553DZ03HQ5DX3RTD29Q00K2', 'Q23Y0B0NSW60FA9ZYSB347TSG4', '3RR8WH27SAVCVC7AJ81G2B7CN4',
        'NAWYEKE8BJ1C7BEM2RGHHBHBHJ', 'CY096PZB9Z3ZXPM79E6BZKAMHG', '31X5XHPNDVMEWMP8XCW4YV2NMH', 'VV2TQEP952X9FX9D9DQMM8Y71T',
        'GXB5DE9Y4P5PD54EFASR3QREKA', 'B08PZFK0HWGVCS2WD2VABS12XX', 'C1YNT72ZX6YN79PBBNFK6AN0DH', '0HJKC0PCTWK8GTJX4T6E9G9MHY',
        '1N2C5WNZ0YM4JAJA6Z5TW6ZEVQ', 'AKPTVH6G2KBZJSEKGEGVM4B28G', 'F3FB6WDM1J70V99291MPX24PKD', 'DDK372KMY7PQSKKTRFMFGJP4J6',
        'AZAA65B6NMWFRYQN416PJDPWHH', '7TSJNFFQ0ZB0QTMKY08AGTR6DT', 'BY0YTBMF15GGY556MVWVSBV5Y7', '0M9BMC4Z5G8XC3ZHJ8JXYJEZ37',
        '08GP8TC5N9ZFN4SRWZBGJ6C4SN', 'D0Q1RP8X68FCV6DBCJZZQ0YA1P', 'G0YRWTS751YF7Y1C9E6EVB88KG', '1B79YYV30EVK3JHMDMJVA6VJC0',
        'Z7T9750DH0EXMYVQ8GD53X41PY', 'X16BDBPNRCC0S7FSAWW0497F1Z', '4GV7ZZ536PDEC262S94WY6HENC', '58R74VVQ44G2CPBF91YQBQX2EK',
        'P2CWNWWX4JSMD6YZ7235GFWP1H', '79NH9S0KZQSJXJBYMDBGZJP7WQ', '48JE9H311CPVK6Q3JQXB8TQEDW', 'BGWRYMJX9ZYEMJNWTH3Q70NDVP',
        'AAB182T4JX3MZPNTDYAXR61RJ8', '1S70KSQP40Y3Q0V1HEG8Y31P1V', 'J6K79A2QRSAJBHMNXW033GJ8K3', 'G6ERPA6WJS8TA6C8SR3JH0SGN5',
        'XK47NRDX6ZRNMBB9YP6AYTA3D9', '3K51FPDBVS2SXAEZ5SVZAGJATM', 'EFQWYCCZJ3FB5XWGATR1RRN05K', 'F9AGP1YD1A5ENEH1VV86QSXMAP',
        'SFXWRGTS7SA6NCW0HCWEMJ8KSZ', 'J3053YF52SH07JPEDM97KD241Q', 'MWH1BZY4NBFABF2DYKGX8BTKY1', 'VQS9SYAPT2Q0WBSX84EY608XMN',
        '4W4M0N2K4R6Z2B6ACEASDJ963K', 'RVGRXARRJJVKEP68QMT74SYCEH', 'YYAC2D9FJV26EDE2VT80CSTCWN', '6EE5CD546C66XEDDB3WV9M01EQ',
        'K611KNCS5CTYTD78E2WFACXVAN', 'PEAS72TKW3SHYPSN5DQXSZQFY0', 'R8VNXKAM19246WC7JPB4D3N4WE', 'JJYCVJ2P936MVFPMRKH8BV7GAB',
        'DXQHBARMB7DMGE5MERNGQZYVWE', 'AJ6G5V8X9CYMJ86TJA44WQ79BF', 'SGJCPC6B8C6RF4HE8ZVY2Z7RTD', '51NNB4M1WBH8R6QE6VCXQVB0CE',
        'FHHP6F3N8QATKGPHAS604MPYED'
      ]); });
      CacheService.getScriptCache().removeAll(['staff:2026-12-18', 'stato:2026-12-18']);
      return out;
    } },
    // eliminazione definitiva delle righe d'archivio delle serate 30.10, 6.11 e 13.11, oltre i 30 giorni promessi
    // nell'informativa (ok esplicito dell'utente, 14.12: "elimina le righe", non anonimizzare). Conteggio prima:
    // Archivio Pass 344, Archivio Gruppi 60, Archivio Prenotazioni 77. La dashboard perde i numeri di quelle serate.
    // Dopo, il conteggio per serata si ripete (ARCHIVI_CONTEGGIO). Esito in ELIMINA_ARCHIVI_ESITO.
    { id: 'elimina-archivi-scaduti-2026-12-14', fai: function () {
      var via = { '2026-10-30': true, '2026-11-06': true, '2026-11-13': true };
      var ds = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || ''); };
      var att = {};
      carica_([FOGLIO_ATTIVITA])[FOGLIO_ATTIVITA].forEach(function (e) { att[e.id] = ds(e.serata); });
      var elimina = function (nome, scaduta) {
        var sh = SpreadsheetApp.getActive().getSheetByName('Archivio ' + nome);
        if (!sh || sh.getLastRow() < 2) return 0;
        var righe = leggiFoglio_(sh, nome, false).filter(scaduta);
        if (!righe.length) return 0;
        var blocchi = [];
        righe.forEach(function (r) {
          var b = blocchi[blocchi.length - 1];
          if (b && b.fine + 1 === r._riga) b.fine = r._riga; else blocchi.push({ inizio: r._riga, fine: r._riga });
        });
        if (sh.getMaxRows() - righe.length < 2) sh.insertRowsAfter(sh.getMaxRows(), 1);
        blocchi.reverse().forEach(function (b) { sh.deleteRows(b.inizio, b.fine - b.inizio + 1); });
        SpreadsheetApp.flush();
        return righe.length;
      };
      var out = conLock_(function () {
        return 'Archivio Pass ' + elimina('Pass', function (r) { return via[ds(r.serata)]; }) +
          ', Archivio Gruppi ' + elimina('Gruppi', function (r) { return via[ds(r.serata)]; }) +
          ', Archivio Prenotazioni ' + elimina('Prenotazioni', function (r) { return via[att[r.attivita]]; });
      });
      if (typeof out !== 'string') throw new Error('foglio occupato, si riprova al prossimo giro');
      props.setProperty('ELIMINA_ARCHIVI_ESITO', new Date().toISOString().slice(0, 16) + ' righe eliminate: ' + out);
      // conteggio dopo, per verifica
      props.deleteProperty('fatto:conta-archivi-2026-12-14');
    } },
    // solo lettura (richiesta dell'utente, 14.12: "pulizia dei tab da eliminare"): righe dei fogli Archivio contate per serata,
    // per decidere con l'utente cosa cancellare oltre i 30 giorni promessi nell'informativa. Esito in ARCHIVI_CONTEGGIO.
    { id: 'conta-archivi-2026-12-14', fai: function () {
      var att = {};
      carica_([FOGLIO_ATTIVITA])[FOGLIO_ATTIVITA].forEach(function (e) { att[e.id] = e.serata instanceof Date ? Utilities.formatDate(e.serata, TZ, 'yyyy-MM-dd') : String(e.serata || ''); });
      var conta = function (righe, serata) {
        var per = {};
        righe.forEach(function (r) { var k = serata(r) || '?'; per[k] = (per[k] || 0) + 1; });
        return Object.keys(per).sort().map(function (k) { return k + ' ' + per[k]; }).join(', ');
      };
      var ds = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || ''); };
      props.setProperty('ARCHIVI_CONTEGGIO', new Date().toISOString().slice(0, 16) +
        ' ¦ Archivio Pass: ' + conta(leggiArchivio_('Pass'), function (r) { return ds(r.serata); }) +
        ' ¦ Archivio Gruppi: ' + conta(leggiArchivio_('Gruppi'), function (r) { return ds(r.serata); }) +
        ' ¦ Archivio Prenotazioni: ' + conta(leggiArchivio_('Prenotazioni'), function (r) { return att[r.attivita] || ('attività ' + r.attivita); }));
    } },
    // eliminazione definitiva delle prenotazioni della cena Cucina Romantica del 13.11 rimaste nel foglio Prenotazioni
    // (ok esplicito dell'utente, 14.12; l'archiviazione automatica non le aveva spostate). Erano 8 righe, 27 persone.
    // La pagina della cena prometteva la cancellazione entro 30 giorni: nessuna copia in archivio. Esito in ELIMINA_CENA_1311_ESITO.
    { id: 'elimina-cena-cucinaromantica-2026-11-13', fai: function () {
      var n = conLock_(function () {
        var sh = SpreadsheetApp.getActive().getSheetByName('Prenotazioni');
        if (!sh || sh.getLastRow() < 2) return 0;
        var righe = leggiFoglio_(sh, 'Prenotazioni', false).filter(function (r) { return r.attivita === 'cucinaromantica-2026-11-13'; });
        if (!righe.length) return 0;
        var blocchi = [];
        righe.forEach(function (r) {
          var b = blocchi[blocchi.length - 1];
          if (b && b.fine + 1 === r._riga) b.fine = r._riga; else blocchi.push({ inizio: r._riga, fine: r._riga });
        });
        if (sh.getMaxRows() - righe.length < 2) sh.insertRowsAfter(sh.getMaxRows(), 1);
        blocchi.reverse().forEach(function (b) { sh.deleteRows(b.inizio, b.fine - b.inizio + 1); });
        SpreadsheetApp.flush();
        return righe.length;
      });
      if (typeof n !== 'number') throw new Error('foglio occupato, si riprova al prossimo giro');
      var resto = carica_(['Prenotazioni']).Prenotazioni.filter(function (r) { return r.attivita === 'cucinaromantica-2026-11-13'; }).length;
      props.setProperty('ELIMINA_CENA_1311_ESITO', new Date().toISOString().slice(0, 16) + ' eliminate ' + n + ' righe, rimaste ' + resto);
    } },
    // solo lettura (richiesta dell'utente, 14.12: "prenotazioni vecchie di Cucina Romantica nel tab Prenotazioni"):
    // righe del foglio Prenotazioni contate per attività, con la prima e l'ultima data di creazione. Niente nomi né telefoni.
    // Serve a scegliere con l'utente cosa eliminare. Esito in PRENOTAZIONI_CONTEGGIO, nella pagina di stato.
    { id: 'conta-prenotazioni-2026-12-14', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA, 'Prenotazioni']);
      var per = {};
      db.Prenotazioni.forEach(function (r) {
        var k = String(r.attivita || '(vuota)');
        var d = data_(r.creato);
        var g = d && !isNaN(d) ? Utilities.formatDate(d, TZ, 'dd.MM') : '?';
        if (!per[k]) per[k] = { n: 0, persone: 0, da: g, a: g };
        per[k].n++; per[k].persone += Number(r.persone) || 1; per[k].a = g;
      });
      var out = Object.keys(per).map(function (k) {
        var e = trova_(db[FOGLIO_ATTIVITA], 'id', k);
        return k + ': ' + per[k].n + ' righe, ' + per[k].persone + ' persone, ' + per[k].da + '–' + per[k].a + (e ? '' : ' (attività non nel foglio)');
      });
      props.setProperty('PRENOTAZIONI_CONTEGGIO', new Date().toISOString().slice(0, 16) + ' totale ' + db.Prenotazioni.length + ' ¦ ' + out.join(' ¦ '));
    } },
    // workshop Ojo de Dios 18.12: contributo 10€ (richiesta dell'utente, 13.12). Nessun link di pagamento:
    // la conferma dice "ti contatteremo per il pagamento del contributo".
    { id: 'ojodedios-contributo-2026-12-13', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'ojodedios-2026-12-18');
      if (!e) throw new Error('attività ojodedios-2026-12-18 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { contributo: '10€' });
    } },
    // workshop di linoleum 18.12 (richiesta dell'utente, 13.12): contributo 10€ e pagamento con il link PayPal.me di Agata Vitale
    // (colonna pagamento con URL https: la conferma mostra il bottone "Paga ora").
    { id: 'linoleum-pagamento-2026-12-13', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'linoleum-2026-12-18');
      if (!e) throw new Error('attività linoleum-2026-12-18 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { contributo: '10€', pagamento: 'https://www.paypal.me/AgataVitale' });
    } },
    // email di prenotazione confermata delle 5 attività del 18–29.12, solo a pietrosantoro90 (richiesta dell'utente, 13.12).
    // Le cene non chiedono l'email a chi prenota: per loro è solo un'anteprima di come sarebbe la conferma.
    // Esito (canale per attività) in PROVE_FESTE_ESITO, nella pagina di stato.
    { id: 'prove-conferme-feste-2026-12-13', fai: function () {
      var db = carica_(['Serate', FOGLIO_ATTIVITA]);
      var esiti = ['ojodedios-2026-12-18', 'linoleum-2026-12-18', 'cucinaromantica-2026-12-18', 'cucinaromantica-2026-12-21',
        'cucinaromantica-2026-12-29'].map(function (id) {
        var ev = evento_(db, id);
        if (!ev) return id + ' non trovata';
        try {
          return id + ' ' + emailConfermaAttivita_(ev, { nome: 'Pietro', cognome: 'Prova', telefono: '+39 333 123 4567',
            email: 'pietrosantoro90@gmail.com', persone: ev.maxPersone ? 2 : '' }, serata_(db, ev.serata), { prefisso: '[Prova] ' });
        } catch (err) { return id + ' ERRORE ' + String(err.message).slice(0, 80); }
      });
      props.setProperty('PROVE_FESTE_ESITO', new Date().toISOString().slice(0, 16) + ' ' + esiti.join(' · '));
    } },
    // serata bolla® del 18.12 (richiesta dell'utente, 13.12: locandina in home). Solo se manca: capienza 300, pass singoli
    // come l'11.12, automazioni spente come CONFIG.nuovaSerata. Svuota la cache dello stato, così il sito la vede subito.
    { id: 'serata-2026-12-18', fai: function () {
      assicuraColonne_('Serate');
      var db = carica_(['Serate']);
      var r = trova_(db.Serate, 'id', '2026-12-18');
      if (r) aggiorna_(db.Serate, r, { pass_singolo: 'TRUE' });
      else {
        var n = CONFIG.nuovaSerata;
        appendi_('Serate', { id: '2026-12-18', titolo: 'bolla®', data: '2026-12-18', capienza: 300, aperta: 'TRUE', pass_singolo: 'TRUE',
          promemoria: n.promemoria, solleciti: n.solleciti, regalo: n.regalo });
      }
      CacheService.getScriptCache().remove('stato:2026-12-18');
    } },
    // Cucina Romantica & Valerio Brunetto, pop-up delle feste (richiesta dell'utente, 13.12): tre cene come quella del 13.11,
    // pagine nascoste bbbbolla.it/18dic-, 21dic-, 29dic-cucinaromantica/. 70 posti, nessun limite di persone per prenotazione
    // (= i posti), prenotazioni fino alle 19:00 del giorno, avviso con l'elenco a Pietro e a Cucina Romantica.
    // 21 e 29 non hanno una serata bolla®: il giorno viene dalla colonna serata (come manga 22.01).
    { id: 'cene-cucinaromantica-2026-12', fai: function () {
      assicuraColonne_(FOGLIO_ATTIVITA);
      var db = carica_([FOGLIO_ATTIVITA]);
      [['2026-12-18', '18dic', 'Cena — Cucina Romantica & Valerio Brunetto, Le Feste (+ bolla®)'],
       ['2026-12-21', '21dic', 'Cena special — Cucina Romantica & Valerio Brunetto, Le Feste'],
       ['2026-12-29', '29dic', 'Cena — Cucina Romantica & Valerio Brunetto, Le Feste (+ Caveau)']].forEach(function (c) {
        var id = 'cucinaromantica-' + c[0];
        var campi = { serata: c[0], tipo: 'cena', titolo: c[2], inizio: "'19:00", prenotazione: true, posti: 70, max_persone: 70,
          attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com, romanticacucina@gmail.com', link: CONFIG.sito + '/' + c[1] + '-cucinaromantica/' };
        var e = trova_(db[FOGLIO_ATTIVITA], 'id', id);
        if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
        else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: id }, campi));
      });
    } },
    // workshop del 18.12 (richiesta dell'utente, 13.12): Ojo de Dios con Alessia Volpe e linoleum con Agata Vitale,
    // pagine prenota.html?e=<id> (link scritto dalla sveglia), una persona per prenotazione, email con conferma, avviso a Pietro.
    // Posti VUOTI (= nessun limite) finché l'utente non scrive il numero nella colonna posti: lo decide lui.
    // Si crea solo se manca, così non cancella i posti scritti a mano se la voce ripartisse.
    { id: 'workshop-2026-12-18', fai: function () {
      assicuraColonne_(FOGLIO_ATTIVITA);
      var db = carica_([FOGLIO_ATTIVITA]);
      [['ojodedios-2026-12-18', 'Workshop Ojo de Dios con Alessia Volpe'],
       ['linoleum-2026-12-18', 'Workshop di linoleum con Agata Vitale']].forEach(function (w) {
        if (trova_(db[FOGLIO_ATTIVITA], 'id', w[0])) return;
        appendi_(FOGLIO_ATTIVITA, { id: w[0], serata: '2026-12-18', tipo: 'workshop', titolo: w[1], inizio: "'19:00",
          prenotazione: true, posti: '', max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com', email: true, contributo: '', pagamento: '' });
      });
    } },
    // 38 QR di un'altra biglietteria per la serata dell'11.12 (richiesta dell'utente, 11.12), come il 4.12:
    // pass su invito confermati, rif 'qr-esterni', contano nella capienza. Esito: "QR esterni" nella pagina di stato.
    { id: 'qr-esterni-2026-12-11', fai: function () {
      var out = conLock_(function () { aggiungiQrEsterni_('2026-12-11', [
        '3FTGZDKAQP77YDTEGX3BY04JM8', '0WYACF3SF058YRGHDE503NY7G9', 'RHK02NTGEAMCW24W7XADZ3NNCH', '9QBC5VHN4388XKEV8GSSR0VMHS',
        '5B2AZEAM0DBJN8N0E79KVXBZR5', 'W3KKHRSES0WF6KXCSMN7HPY8K1', 'CBBN3DBNCSY99VXGCV9GAA32HH', '1EV5AB4SFJ2QT1M68289B2E9NR',
        '4T27P231HFB0Z9A0SBMPK69MDM', 'NFXW9PQP2EMT1AYJH33H2FA1Y8', 'MZG92GBY1ATS7QBCZ7RP0HXREN', '9P3517GD42YXKWV8JMQ6S95J00',
        'S6GA6N7EA71W0NWG7R8QEZNK9D', 'FFVNNBKQX38QDHEF9E8M49V0EH', 'JY7ZK4PT4ZQ32FJJANYEE8KMDP', 'Q1C7FW9C8NC00NDHYM9S3W442A',
        'A38C76SWCPE7QE3N6HGZH2GE7N', 'F2F9X94TPN54JMWNCF29A2XQ35', 'JEG1T2GN12C5WRARNZP0H4PENX', '4CCHJN9C4CR2KBBB0CEJ2GMRT0',
        'SFTPKXZ26DJ7X6EV0SYQF4NCES', 'ET4PJHK9QQA6JPA2PATM96ZFXB', 'RR17NNXHQ0E6TBM6CRM7P2FHC2', 'N4FJQDWPDVFVTSTQETE9XRYSXD',
        'EMP0Z9EQGPVBKZ3AQTFGN5T22X', 'MV06C1P75R3J0DMJP7P0MY62YV', 'TNXEM1S6QFBG5R2QPW4EQT7XCK', '8KET44CSEJJ0FMV3XFVWNMGGFF',
        '62EMK9F3PH1JYXQHQ8TJ6YWH32', 'GQNC5FGHX28Y62WKQTNKJ0BQG0', 'T9VYAHD2PJWBEGVGGVX0GYG8N9', 'D4JMCRTM16QDVBJ473FDV0HS7D',
        '16HGZB12P5W4W6QR02C5HNZ9AA', 'D326NMPWVGYHZPXVD9TEGTFQDR', 'ZF2XJ3RHK51DC9B2FNNJDZFHEK', 'KTNSKPVS20EGADJEGQJCWBDNZW',
        'DC1X0SJH0PQ1YFRGHPERT80SD6', 'DJB9ES25PY2VK81XDJGNW62V8M'
      ]); });
      CacheService.getScriptCache().removeAll(['staff:2026-12-11', 'stato:2026-12-11']);
      return out;
    } },
    // Drum Circle 11.12 spostato alle 20:00 per motivi logistici (richiesta dell'utente, 11.12): ora nel foglio (conferme
    // nuove e prenotazioni aperte fino alle 20:00), poi l'avviso a tutti gli iscritti al Drum Circle, con la copia di prova a Pietro.
    { id: 'drumcircle-ore20-2026-12-11', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'drumcircle-2026-12-11');
      if (!e) throw new Error('attività drumcircle-2026-12-11 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { inizio: "'20:00" });
    } },
    { id: 'drumcircle-ore20-prova-2026-12-11', fai: function () { orarioDrumCircle_('pietrosantoro90@gmail.com'); } },
    { id: 'drumcircle-ore20-invio-2026-12-11', fai: function () { orarioDrumCircle_(); } },
    // Drum Circle 11.12: indirizzo PayPal vero al posto del segnaposto XXX (richiesta dell'utente, 11.12):
    // la mail di conferma chiede di pagare a romina.pincha9@gmail.com
    { id: 'drumcircle-paypal-2026-12-11', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'drumcircle-2026-12-11');
      if (!e) throw new Error('attività drumcircle-2026-12-11 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { pagamento: 'paypal:romina.pincha9@gmail.com' });
    } },
    // conferma rimandata con l'indirizzo PayPal a chi ha prenotato il Drum Circle quando c'era ancora XXX
    // (richiesta dell'utente, 11.12). Prima la prova a Pietro e il conteggio: l'invio vero dopo l'ok sulla prova.
    { id: 'drumcircle-paypal-prova-2026-12-11', fai: function () { paypalDrumCircle_('pietrosantoro90@gmail.com'); } },
    // invio vero a tutti i prenotati con XXX (l'utente, 11.12: "manda a tutti", senza aspettare la prova)
    { id: 'drumcircle-paypal-invio-2026-12-11', fai: function () { paypalDrumCircle_(); } },
    // workshop di manga dell'11.12: prenotazioni chiuse (richiesta dell'utente, 11.12; il bottone in home era già stato tolto)
    { id: 'manga-chiuso-2026-12-11', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'manga-2026-12-11');
      if (!e) throw new Error('attività manga-2026-12-11 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { attivo: 'FALSE' });
    } },
    // workshop Songwriting Circles con Reiwa Pia, martedì 5.01.2027 (richiesta dell'utente, 24.12): 19:30, MONO, 40 posti, gratuito.
    // Pagina prenota.html?e=songwriting-2027-01-05
    { id: 'songwriting-2027-01-05', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      if (trova_(db[FOGLIO_ATTIVITA], 'id', 'songwriting-2027-01-05')) return;
      appendi_(FOGLIO_ATTIVITA, { id: 'songwriting-2027-01-05', serata: '2027-01-05', tipo: 'workshop',
        titolo: 'Songwriting Circles con Reiwa Pia', inizio: "'19:30", prenotazione: true, posti: 40, max_persone: '', attivo: 'TRUE',
        avvisa: 'pietrosantoro90@gmail.com', email: true });
    } },
    // copia del workshop di manga per venerdì 22.01.2027 (richiesta dell'utente, 11.12): pagina prenota.html?e=manga-2027-01-22,
    // stessi valori dell'11.12 (19:00, 40 posti, email con conferma, contributo 20€, pagamento SumUp, avviso a Pietro e a CHE).
    // Nessuna serata 2027-01-22 nel foglio Serate: il giorno viene dalla colonna serata.
    { id: 'manga-2027-01-22', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2027-01-22', tipo: 'workshop', titolo: 'Workshop di manga — yonkoma con CHE', inizio: "'19:00",
        prenotazione: true, posti: 40, max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com, murdahsrvc@gmail.com',
        email: true, contributo: '20€', pagamento: 'https://pay.sumup.com/p/s/XCIX38ZEUO' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'manga-2027-01-22');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'manga-2027-01-22' }, campi));
    } },
    // promemoria della serata dell'11.12 a tutti gli iscritti alla newsletter (richiesta dell'utente, 10.12: "mail di recap
    // verso tutti i contatti", senza link al workshop di sale aromatico). Prima solo la prova a Pietro e il conteggio:
    // l'invio a tutti si aggiunge dopo l'ok sulla prova.
    // promemoria 18.12 (richiesta dell'utente, 17.12): prima la prova a Pietro e il conteggio; l'invio vero solo dopo il suo ok
    // invito 25.12 (richiesta dell'utente, 23.12): solo la prova a Pietro e il conteggio; l'invio vero si aggiunge dopo il suo ok
    { id: 'invito-2026-12-25-prova', fai: function () { mailInvito_('2026-12-25', INVITO_25_12.prova('pietrosantoro90@gmail.com')); } },
    // seconda prova con BELLIFRESCHI (richiesta dell'utente, 24.12)
    { id: 'invito-2026-12-25-prova-2', fai: function () { mailInvito_('2026-12-25', INVITO_25_12.prova('pietrosantoro90@gmail.com')); } },
    // terza prova: oggetto dell'utente, bottone anche sopra la locandina, grafica BELLIFRESCHI dopo il secondo bottone (24.12)
    { id: 'invito-2026-12-25-prova-3', fai: function () { mailInvito_('2026-12-25', INVITO_25_12.prova('pietrosantoro90@gmail.com')); } },
    { id: 'invito-2026-12-25-prova-4', fai: function () { mailInvito_('2026-12-25', INVITO_25_12.prova('pietrosantoro90@gmail.com')); } },
    // invio vero (ok dell'utente, 24.12: "Invia ai 479")
    { id: 'invito-2026-12-25', fai: function () { mailInvito_('2026-12-25', INVITO_25_12.senzaPass()); } },
    // invito-2026-12-25-lista (24.12): inviato ai collaboratori con mailInvitoLista_; indirizzi tolti da qui, il repository è pubblico.
    // Chi ha prenotato un workshop NON è incluso: privacy.html e il modulo dicono che quell'email non si usa per la newsletter.
    { id: 'invito-2026-12-25-conteggio-2', fai: function () { contaInvito_('2026-12-25', INVITO_25_12.tutti()); } },
    { id: 'invito-2026-12-25-conteggio', fai: function () { contaInvito_('2026-12-25', INVITO_25_12.tutti()); } },
    { id: 'invito-2026-12-18-prova', fai: function () { mailInvito_('2026-12-18', INVITO_18_12.prova('pietrosantoro90@gmail.com')); } },
    // invio vero (ok dell'utente, 17.12: "Solo senza pass (370)")
    { id: 'invito-2026-12-18', fai: function () { mailInvito_('2026-12-18', INVITO_18_12.senzaPass()); } },
    { id: 'invito-2026-12-18-prova-neon', fai: function () { mailInvito_('2026-12-18', INVITO_18_12.prova('pietrosantoro90@gmail.com')); } },
    { id: 'invito-2026-12-18-conteggio', fai: function () { contaInvito_('2026-12-18', INVITO_18_12.tutti()); } },
    { id: 'invito-2026-12-11-prova', fai: function () { mailInvito_('2026-12-11', INVITO_11_12.prova('pietrosantoro90@gmail.com')); } },
    { id: 'invito-2026-12-11-conteggio', fai: function () { contaInvito_('2026-12-11', INVITO_11_12.tutti()); } },
    // invio solo a chi non ha il pass per l'11.12 (ok dell'utente sulla prova, 10.12: 331 contatti in quel momento).
    // Chi ha il pass si conta all'invio. Se il giro si interrompe, la sveglia riprende dagli altri.
    { id: 'invito-2026-12-11', fai: function () { mailInvito_('2026-12-11', INVITO_11_12.senzaPass()); } },
    // workshop di sale aromatico tolto dal sito (richiesta dell'utente, 10.12): prenotazioni chiuse anche nel foglio
    { id: 'salearomatico-chiuso-2026-12-10', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'salearomatico-2026-12-11');
      if (!e) throw new Error('attività salearomatico-2026-12-11 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { attivo: 'FALSE' });
    } },
    // contributo del workshop sale aromatico portato a 15€ (richiesta dell'utente, 09.12; prima 20€)
    { id: 'salearomatico-contributo-15-2026-12-09', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'salearomatico-2026-12-11');
      if (!e) throw new Error('attività salearomatico-2026-12-11 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { contributo: '15€' });
    } },
    // Cucina Romantica: sale aromatico e stampa artigianale con Martina Grasso, 11.12 alle 19:00 al MONO
    // (richiesta dell'utente, 06.12): pagina prenota.html?e=salearomatico-2026-12-11 (link scritto dalla sveglia),
    // 20 posti, una persona per prenotazione, email obbligatoria con conferma, contributo 20€. Link di pagamento ed
    // email di Martina in arrivo: si aggiungono nelle colonne pagamento e avvisa. Avviso per ora solo a Pietro.
    { id: 'salearomatico-2026-12-11', fai: function () {
      assicuraColonne_(FOGLIO_ATTIVITA);
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2026-12-11', tipo: 'workshop', titolo: 'Sale aromatico e stampa artigianale (Cucina Romantica)', inizio: "'19:00",
        prenotazione: true, posti: 20, max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com',
        email: true, contributo: '15€', pagamento: '' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'salearomatico-2026-12-11');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'salearomatico-2026-12-11' }, campi));
    } },
    // Drum Circle con Romina Adorno Pincha, 11.12 alle 19:00 al MONO (richiesta dell'utente, 06.12):
    // pagina prenota.html?e=drumcircle-2026-12-11 (link scritto dalla sveglia), 30 posti, una persona per prenotazione,
    // email obbligatoria con conferma, contributo 8€ via PayPal (indirizzo ancora segnaposto XXX: si cambia nella colonna
    // pagamento, scrivendo "paypal:<indirizzo>"), prenotazioni fino alle 19:00 dell'11.12, avviso a Pietro e a Romina.
    { id: 'drumcircle-2026-12-11', fai: function () {
      assicuraColonne_(FOGLIO_ATTIVITA);
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2026-12-11', tipo: 'workshop', titolo: 'Drum Circle con Romina Adorno Pincha', inizio: "'19:00",
        prenotazione: true, posti: 30, max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com, romina.pincha9@gmail.com',
        email: true, contributo: '8€', pagamento: 'paypal:XXX' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'drumcircle-2026-12-11');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'drumcircle-2026-12-11' }, campi));
    } },
    // conferma di prova del Drum Circle con il riquadro PayPal, solo a Pietro (06.12). Esito in DRUMCIRCLE_PROVA_ESITO.
    { id: 'drumcircle-2026-12-11-prova', fai: function () {
      var db = carica_(['Serate', FOGLIO_ATTIVITA]);
      var ev = evento_(db, 'drumcircle-2026-12-11');
      if (!ev || !ev.paypal) throw new Error('attività drumcircle-2026-12-11 senza indirizzo PayPal nel foglio');
      var canale = emailConfermaAttivita_(ev, { nome: 'Pietro', cognome: 'Prova', telefono: '+39 333 123 4567', email: 'pietrosantoro90@gmail.com', persone: '' },
        serata_(db, ev.serata), { prefisso: '[Prova] ' });
      props.setProperty('DRUMCIRCLE_PROVA_ESITO', new Date().toISOString().slice(0, 16) + ' contributo ' + ev.contributo + ' ' + canale);
    } },
    // 81 QR di un'altra biglietteria per la serata del 4.12 (richiesta dell'utente, 04.12), sotto lock come il 27.11:
    // pass su invito confermati, rif 'qr-esterni', contano nella capienza. Esito: "QR esterni" nella pagina di stato.
    { id: 'qr-esterni-2026-12-04', fai: function () {
      var out = conLock_(function () { aggiungiQrEsterni_('2026-12-04', [
        '5DW5GF6N63QCEZD5VCQCVD78GQ', 'GBER8NE65TR6Y8WZ91AP14SZR0', 'F0CCTQ3WTKVHSWV6F4D5GN89JD', 'NZT4XBHG536GNRF4FJ663KA1RX',
        'CYENRWHQ4B24Y82045BM20YF4Z', 'MY9WQY4T5QRTC3565Q87YGNE8T', 'VJ0X9G9VVXB1XFR1ZP3HJ0RA96', 'JDJMDKCTMTXRD2388YRD1NPY7J',
        '0NFV8NN4YHP0A6K0PR3QJD8QDN', '65JRJA5FRFE5G31PXT21EDZP90', 'BQDTW9YV9CGNK7K6D54NKF9D0Q', 'N84GSXR2RMWF3AKE2Y6ZCF9NBJ',
        'QGCS1ZMPE732RSBP75B5NSY54S', '9S61E0557ZBRHC3KEBWNJVPY5W', '4GNMQZXT6CDHAGST63D7TGXE2E', 'QYCF9Z8JNXFRERSSQ4F2PV9RQX',
        '1G6GXVBHJGAP030G7HNGXZ1APT', 'DGJQBDXVJRZRQ0JVTEGZ02CRW0', 'P3R8Q02HDPA182D17Q59302MK2', 'ENCSG0YJXKHVP6XAVZA4JRYY5Y',
        'A1CR19MR1GWDKSA5Y5HQ3ZPENB', 'SS206RBBABCKPKB413GAT36F5C', 'PN3PYN6PFGE4AG7WMMM33CS6E7', 'W65GKXECXPVBGJPTNSWQPYVH26',
        'V911SKYXCKM9MRF0X53889GPX6', '9EYJAPMVZZ6KAWWFT9926YQV55', 'RWN48HMZQK9ERQQJQ17MTR7KFV', 'MR71VF7GVKHE481MM1XRDYNSV3',
        '6ACPCBZYBF1WVMDH815NRTY7TZ', 'GHNA5S0XE2ZNA5KY4S2B85K1KF', '05C3EFCCE6GA10Y6M4E4EM2S3Y', 'GVAB5GCEZZGCJ42Z33G7RSVRZK',
        '2PCB7GCJX7EK4V5QFAEQXRX8M0', '98SC4TBCBV923F2S012F33RMF2', '1B8SWR4F1FDXZXGVS8HEE3KBHP', 'Q1AT6V8X5TSVR4MKFZFVMEDMQW',
        'M0KHKH28A2G9AQPDYT68KR2NC8', 'DM2DW6H9Q8778A4HE6J65BNE8N', '56NYQ78XZXFG2FEQZ3PWYHRYFR', 'GKSF267YJAKCSTEN3070QKFPZ3',
        '4RHMTRYBAW642N5RPTGHBZXPS3', 'QYP695MV8PFN8AA3M10EFVJN72', 'P32KFJHKW24MWC506SNZ3V6MHN', 'XTE2JNZRVSWTSCRTNV2MW3MJ07',
        'XVBW39JEXHN1FV081JPTZPM8T8', '36992CPVWTEHQBCSKRZMA5WFJJ', '3YNCVRFFQZRC52W76S6J9B8H5J', 'PH5MSY104JK7877PWTQ2ZEKTE2',
        'BPDZ5ZXXMZSQQG2TS73612DNA4', 'J87661KWK5V9Q0FEVTECWS9MS7', 'QH9D53S6PTR7873R7R3DCSNHJZ', '0QDMEMY80WB4MMK009SS5Y4YM3',
        'RSWJFBY3Q2CB5W87GMYMSG68GZ', 'S49ANKRNEZWJBMQTABSZ3PRRXP', 'K1NTDQ1Q661YRY3K0B4RRDNGES', '1K5F881TXWFQCG2JJPNNQHHZSB',
        'AECZH1B1JA82MYAGEAQ85BZJZK', 'YFPR01RJVPCJ6RFB5V1S5N7SAN', '52P0CEPHGMMFGBPCVPM4GSXKX3', 'G1TM5VMQMBGPHX72YEXW89WZJQ',
        '92425A529AETWVVC43K5GPW7S1', '1P807PXDDNS92219YME3H68V3Z', 'NN8NQYK8MRKGWK391TPJRF6KMG', 'H493Y064W3VC6MTJH1JDC5XAEP',
        '7WEJQ4FC2N512VZNE5EEMGK3D4', 'Q4KKPG83269KY5YGE91BWBWNSF', 'B17NN4VXX49ACNBWVST5NCP9NB', 'DV0M2EJ6RTVKHZFVHXW72NF8HX',
        'YRMQ1TBF017YSJZ8M5BVW4EBPJ', 'DA44YKTA1YE3518N6J8V0XEQMX', 'YAT4ADHQDRK0A8KEHBNGNQ43JA', 'XQ61MWRWJSYDMSPM1NZFM28VGH',
        '2H209VMTJ2Z0PJKAYW9HVWTM59', 'EVVBPASS3R72QN9SNJKNHN2P7N', 'P6Z8WM88CFDZ12M9D64670FH94', 'NSEZPDDWY6YW3BVSJRAJ82CV1Y',
        'W0D0MHQ0N0G3RDS223EB31S6A2', 'QSN5F0BMCAS36HMF3R6CJSQS0K', 'ZDFY5TAKEJ8W45YXC73YNBA48Q', '9QPV75F41V7PHZ1W939FR7TM2W',
        'BRR23GJ26MZDMQVBFRJJPT5WTT'
      ]); });
      CacheService.getScriptCache().removeAll(['staff:2026-12-04', 'stato:2026-12-04']);
      return out;
    } },
    // pass del 4.12 rimandato con il QR (richiesta dell'utente, 04.12): solo se quell'email ha un pass vivo per la serata.
    // Se non c'è, l'errore compare nella pagina di stato. Esito (solo il codice) in REINVIO_ESITO.
    { id: 'reinvio-pass-2026-12-04-koublede01', fai: function () {
      var db = carica_(['Serate', 'Pass', 'Gruppi']);
      var s = serata_(db, '2026-12-04');
      var e = normEmail_('koublede01@gmail.com');
      var pass = db.Pass.filter(function (r) { return r.serata === s.id && r.email_norm === e && passVivo_(db, r); })[0];
      if (!pass) throw new Error('nessun pass vivo per il 4.12 con questa email');
      emailPass_(pass, s);
      PropertiesService.getScriptProperties().setProperty('REINVIO_ESITO', new Date().toISOString().slice(0, 16) + ' ' + pass.codice + ' rimandato');
    } },
    // promemoria della serata del 4.12 (richiesta dell'utente, 03.12): prima solo la prova a Pietro e il conteggio dei destinatari.
    // L'invio a tutti solo dopo l'ok sulla prova.
    { id: 'invito-2026-12-04-prova', fai: function () { mailInvito_('2026-12-04', INVITO_04_12.prova('pietrosantoro90@gmail.com')); } },
    { id: 'invito-2026-12-04-conteggio', fai: function () { contaInvito_('2026-12-04', INVITO_04_12.tutti()); } },
    // invio solo a chi non ha il pass per il 4.12 (ok dell'utente sulla prova, 03.12: 205 contatti in quel momento).
    // Chi ha il pass si conta all'invio. Se il giro si interrompe, la sveglia riprende dagli altri.
    { id: 'invito-2026-12-04', fai: function () { mailInvito_('2026-12-04', INVITO_04_12.senzaPass()); } },
    // workshop di manga 11.12 (richiesta dell'utente, 03.12): contributo 20€, 40 posti, avviso anche a CHE,
    // link SumUp per pagare: la conferma dice in evidenza che la prenotazione vale solo dopo il pagamento.
    { id: 'manga-2026-12-11-pagamento', fai: function () {
      assicuraColonne_(FOGLIO_ATTIVITA);
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'manga-2026-12-11');
      if (!e) throw new Error('attività manga-2026-12-11 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { contributo: '20€', posti: 40,
        avvisa: 'pietrosantoro90@gmail.com, murdahsrvc@gmail.com', pagamento: 'https://pay.sumup.com/p/s/XCIX38ZEUO' });
    } },
    // la colonna contributo diventa testo (il foglio leggeva "20€" come numero e il simbolo spariva dalla mail),
    // poi il 20€ del workshop manga riscritto come testo e una nuova conferma di prova solo a Pietro (03.12)
    { id: 'contributo-testo-2026-12-03', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'manga-2026-12-11');
      if (!e) throw new Error('attività manga-2026-12-11 non trovata');
      var col = e._head.indexOf('contributo') + 1;
      e._foglio.getRange(1, col, e._foglio.getMaxRows(), 1).setNumberFormat('@');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { contributo: '20€' });
    } },
    { id: 'manga-2026-12-11-prova-euro', fai: function () {
      var db = carica_(['Serate', FOGLIO_ATTIVITA]);
      var ev = evento_(db, 'manga-2026-12-11');
      var canale = emailConfermaAttivita_(ev, { nome: 'Pietro', cognome: 'Prova', telefono: '+39 333 123 4567', email: 'pietrosantoro90@gmail.com', persone: '' },
        serata_(db, ev.serata), { prefisso: '[Prova] ' });
      PropertiesService.getScriptProperties().setProperty('MANGA_PROVA_ESITO', new Date().toISOString().slice(0, 16) + ' euro ' + ev.contributo + ' ' + canale);
    } },
    // conferma di prova con il riquadro del pagamento, a Pietro e a CHE (richiesta dell'utente, 03.12)
    { id: 'manga-2026-12-11-prova', fai: function () {
      var db = carica_(['Serate', FOGLIO_ATTIVITA]);
      var ev = evento_(db, 'manga-2026-12-11');
      if (!ev || !ev.pagamento) throw new Error('link di pagamento non ancora nel foglio');
      var s = serata_(db, ev.serata);
      var esiti = [['Pietro', 'pietrosantoro90@gmail.com'], ['CHE', 'murdahsrvc@gmail.com']].map(function (x) {
        return x[1].split('@')[0] + ' ' + emailConfermaAttivita_(ev, { nome: x[0], cognome: 'Prova', telefono: '+39 333 123 4567', email: x[1], persone: '' },
          s, { prefisso: '[Prova] ' });
      });
      PropertiesService.getScriptProperties().setProperty('MANGA_PROVA_ESITO', new Date().toISOString().slice(0, 16) + ' ' + esiti.join(', '));
    } },
    // 92 QR di un'altra biglietteria per la serata del 27.11 (richiesta dell'utente, 27.11), sotto lock
    // perché la serata è aperta e i codici BOL- dei pass nuovi non devono sovrapporsi. Esito: "QR esterni" in /exec.
    { id: 'qr-esterni-2026-11-27', fai: function () {
      var out = conLock_(function () { aggiungiQrEsterni_('2026-11-27', [
        'XAWJ9V5AFCQPGFY0G6D4H29RP7', 'MARA16RCWSK6C410N9MXJGB22W', 'NXX65PGPBKDR9KSZPRZHR6QN8X', 'JBBC4VCYF84CKK215DQVJ6J59P',
        'ANKXBTZP8RNECETXYPHX8F1QRY', '3ZZNG8EXW3VTRP0QSKAAHBBWSG', 'FX0STP5END6QCNGW0RSF358ZQD', 'MXZ6V7VNTGZDZXFAPR3HX9WR6Z',
        '72SB25PS47D3S7VP6JYKWJ6FNE', '9BV504CHZYHMHMHDK4KMG0Y4GE', 'RGGC7TS2X2ZPT53RH8GPNEQ5R2', 'GANRHSV8K9WQSEHR50EKTRS98F',
        'M3EEH2XA8ZG1TGHHENBP97YGER', '5TDBTAVG820JWQJGKK3T5XSM0P', 'FK8TVB4RCDNYEY74TDXS3SGDCS', '7KPREHAVFD52S97V10JRQ89R92',
        'TWM4RZ65A3X1NW2RQ9R63R6ZH6', 'N0JK2A3Y05QNHKPXVGRC4RDBTE', 'GTHYWESB2D2YC59JP5FSYBKM9A', 'GCGYZ2VJPK7JJKQB1ZH6VCW2WN',
        'F6E7FQF3Q0S81KPSMSCRVJQ305', 'NAZFPVX1ZWFE6T36MMJXT5ZBQH', '4RHH2VXCEW7ZFR7E817R63NJGX', 'F1REX4DZRGWJ2B414YJYK69P4Z',
        'N52MAMPSCZCP4TPKH3GBN6ZAFM', 'P27X8PFJZ3P3C0EWY2BZW65JF9', '2SFH2XXD6FT92Q38GNCB6D6451', 'J65ZJN1DMSNN4GKFTMVZDK72Y3',
        '5PD5R74GNDCVTMJ85NBNK0Q706', '0TMFQ41RPAYTQ89ATKHH1GED70', 'VY3XFQPMFHBY5P6EAB9Y27FXHD', 'R9AYSF2P6RR6TE096XCFMJBAAS',
        'TQW5Q28Z3JG0CKJZQ4YR0Z7M8X', 'KC45RCXYWKMW7V19WQN2AQDXRY', 'C4NF0796FVQ0AHB1W065FB6DZS', 'Y1203EYVSGS0TCQRAZSR3N17FK',
        'WPQ6A7T9FR6ABZXS8ZN161MJXP', 'DF829K0ACAAN1508393ZGHD6K4', 'NJJ2Q9KMBG0TWR52754B3Z9TYX', 'ZGV9NGTXBH06WDA5P8VVA6417M',
        'RPDQ7CZS7K2T0AJDR832ZMWF3J', '6GJH24ZBRVEW9126X54E0HGRMS', '5AZ65C7NQV4H6GK2JPM7AED1VT', '4J0JMT5E8NN9TVJA56B58XFSPR',
        'QHZFAZVS8PDD4WBJVCTK061QTS', '3XYYNBNEJD1Z08KSHA1XVCPW1A', 'FA02PYZETF5Y840TWGTRBCCFC4', 'ADVMB3XFMXFD2P825MKVSQ0AMM',
        'WM7DFWYHWVWCXXA4H9EWQ5M1ZM', 'EBMGA1D42BZJFHDYBAEP7RSXAA', '4W36YHX13WKSC1SVTKGXK8Q814', 'KGVS1XF2FGM01JPD87HP4YFRAE',
        'VS25M0R90DPD4QQ59DMF9C8JA9', 'T0W26S3YA3JPR1QJT4B6FS6178', '717RACZEMBHWC1SQE13Z5SRBHP', '6GGBXHYW21GEW8R4MVAX5TXQVZ',
        'RT5YNMQ0885AT3KNE2XASJ1GSF', '72GHN5FPW001C1HVZHVZRGQ94Y', '0MJ5V03GFNXN2YQ6M3MCVNXBKG', 'S674X97A6ETBW2YD49JXJF575D',
        'XJ7KWX0B2DAGC06QT1A7ZWHV0K', 'HPCP4K5YN95TJJHQWWTH214WAF', '8F1T67AF97K6ECQHWFXV2NJ6V0', '26CWR2JZKFY9T7DRQESHP1TAES',
        '1R65C64QFHA49D0JRV9PYH5KGV', 'MHP2X7S4ZPKGN0QFTXCAHA08S4', 'YXTVZQ5S4QGMYVHPRYJ83SAHSR', '2KKE8K8DPVG87ADNKRDWN2V6PN',
        'QCMMZBSTVFJZSSD74X1K44KZ06', 'MSJPD71G93YDQR0BVCR56BCPKF', '2NH0W2FXJ4KWBXT4HWEVVCWXFA', '969KEVE95Q0RQ2AN00AWN4HJ73',
        'B1E9V2TNHW7E4F6SJN3G5RJ7WN', 'YT3HAP0G7MP660YSBJMYE39P2K', '0V31J2Y1ACN8CC3WXT9GG6027F', '70RQZXWQ6FQ7HRYBQ4FR5KXF99',
        'S1XV9YZ2V32N59DGKRJRGEP0ZA', 'WPQZG0NWXJCV33H1FMM6A4PEV4', 'F43GWQ9QGTGF72FJG583PCA2CJ', '81MG8M3AEKBFFQDGYSB43B771F',
        'M1CPT0P3EJZGY0S97P6D4FR6H7', 'ZZNGJA64R9RN8DXA69MBAZQN9M', 'AKK63YKS3NAA1RD66B9CP7S2C4', '2SQMPJNMF14NSM2PM1SGMD2MHJ',
        'H77Z5TDGA50NTVSMCWD4X51S4Y', 'RXDS70VKKAQWW31JTW818E9B29', 'BX2T0J6VJ4H30XM7T7V0CW1N02', 'GRPWVAW0MJF29KT52WTG2RE71G',
        '02XW9YV2ZXDMP8XFW93JNV0JM1', 'VV0BC3F3ZNBWSY5N6C3ZSQ9WQF', '2FW0FXSGV6S56MXX7PVAVGXS7N', 'XPAPXFMY3T0736HQXPNJT9HN9T'
      ]); });
      CacheService.getScriptCache().remove('staff:2026-11-27');
      return out;
    } },
    // mail d'invito al 27.11 (richiesta dell'utente, 25.11): prima solo la prova a Pietro e il conteggio dei destinatari
    // (tutti gli iscritti alla newsletter, anche chi ha già il pass). L'invio a tutti solo dopo l'ok sulla prova.
    { id: 'invito-2026-11-27-prova', fai: function () { mailInvito_('2026-11-27', INVITO_27_11.prova('pietrosantoro90@gmail.com')); } },
    { id: 'invito-2026-11-27-conteggio', fai: function () { contaInvito_('2026-11-27', INVITO_27_11.tutti()); } },
    // seconda prova (25.11): sotto la locandina i bottoni del pass e di Psi.mposio, poi la spiegazione, senza programma
    { id: 'invito-2026-11-27-prova-2', fai: function () { mailInvito_('2026-11-27', INVITO_27_11.prova('pietrosantoro90@gmail.com')); } },
    // invio a chi non ha il pass per il 27.11 (ok dell'utente sulla seconda prova, 25.11: 163 contatti in quel momento),
    // programmato per il 26.11 alle 17:00, anticipato alle 16:46 ("spara le mail"). Chi ha il pass si conta all'invio. Se il giro si interrompe, la sveglia riprende dagli altri.
    { id: 'invito-2026-11-27', fai: function () { mailInvito_('2026-11-27', INVITO_27_11.senzaPass()); } },
    // recap via email eliminato per tutte le serate (richiesta dell'utente, 24.11: ormai c'è la dashboard):
    // via le colonne recap e recap_a dal foglio Serate e l'esito RECAP_ESITO. Esito in RECAP_TOLTO.
    { id: 'recap-eliminato-2026-11-24', fai: function () {
      var sh = SpreadsheetApp.getActive().getSheetByName('Serate');
      var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0];
      var tolte = [];
      for (var c = head.length - 1; c >= 0; c--) {
        if (head[c] === 'recap' || head[c] === 'recap_a') { sh.deleteColumn(c + 1); tolte.push(head[c]); }
      }
      var props = PropertiesService.getScriptProperties();
      props.deleteProperty('RECAP_ESITO');
      props.setProperty('RECAP_TOLTO', new Date().toISOString().slice(0, 16) + ' colonne tolte: ' + (tolte.join(', ') || 'nessuna (già tolte)'));
    } },
    // prova della conferma Psi.mposio con l'avviso sul pagamento (22.11), solo a Pietro
    { id: 'psimposio-email-prova-pagamento-2026-11-22', fai: function () {
      var db = carica_(['Serate', FOGLIO_ATTIVITA]);
      var ev = evento_(db, 'psimposio-2026-11-27');
      if (!ev) throw new Error('attività psimposio-2026-11-27 non trovata');
      emailConfermaAttivita_(ev, { nome: 'Pietro', cognome: 'Santoro', telefono: '+39 333 123 4567', email: 'pietrosantoro90@gmail.com', persone: 2 },
        serata_(db, ev.serata), { prefisso: '[Prova] ' });
    } },
    // Psi.mposio 27.11: contributo da 5€ a 6€ (richiesta dell'utente, 22.11); compare nella mail di conferma
    { id: 'psimposio-contributo-6-2026-11-22', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'psimposio-2026-11-27');
      if (!e) throw new Error('attività psimposio-2026-11-27 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { contributo: '6€' });
    } },
    // Psi.mposio 27.11 (richiesta dell'utente, 20.11 sera): campo "persone" nella prenotazione, senza limite per prenotazione
    // (max_persone = posti, come la cena del 13.11); i posti si contano sommando le persone.
    { id: 'psimposio-persone-2026-11-20', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'psimposio-2026-11-27');
      if (!e) throw new Error('attività psimposio-2026-11-27 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { max_persone: Number(e.posti) || 100 });
    } },
    // Psi.mposio 27.11 (richiesta dell'utente, 20.11): la prenotazione chiede anche l'email e manda la conferma, con il contributo di 5€.
    // Prima si aggiungono le colonne nuove (email, contributo) al foglio Attività, poi una conferma di prova solo a Pietro.
    { id: 'psimposio-email-2026-11-20', fai: function () {
      assicuraColonne_(FOGLIO_ATTIVITA);
      assicuraColonne_('Prenotazioni');
      var db = carica_([FOGLIO_ATTIVITA]);
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'psimposio-2026-11-27');
      if (!e) throw new Error('attività psimposio-2026-11-27 non trovata');
      aggiorna_(db[FOGLIO_ATTIVITA], e, { email: true, contributo: '5€' });
    } },
    { id: 'psimposio-email-prova-2026-11-20', fai: function () {
      var db = carica_(['Serate', FOGLIO_ATTIVITA]);
      var ev = evento_(db, 'psimposio-2026-11-27');
      if (!ev || !ev.chiediEmail) throw new Error('colonna email non ancora attiva');
      var canale = emailConfermaAttivita_(ev, { nome: 'Pietro', cognome: 'Santoro', telefono: '+39 333 123 4567', email: 'pietrosantoro90@gmail.com', persone: '' },
        serata_(db, ev.serata), { prefisso: '[Prova] ' });
      PropertiesService.getScriptProperties().setProperty('PSIMPOSIO_PROVA_ESITO', new Date().toISOString().slice(0, 16) + ' inviata con ' + canale);
    } },
    // 4.12 senza gruppi (richiesta dell'utente, 01.12): colonna pass_singolo nel foglio Serate, TRUE per il 4.12;
    // ognuno chiede il suo pass dal sito. Svuota la cache dello stato, così il sito lo vede subito.
    { id: 'pass-singolo-2026-12-04', fai: function () {
      assicuraColonne_('Serate');
      var db = carica_(['Serate']);
      var r = trova_(db.Serate, 'id', '2026-12-04');
      if (!r) throw new Error('serata 2026-12-04 non trovata');
      aggiorna_(db.Serate, r, { pass_singolo: 'TRUE' });
      CacheService.getScriptCache().remove('stato:2026-12-04');
    } },
    // serata del 4.12 (serve al workshop STEREOCOOL: luogo nella mail di conferma). Solo se manca: capienza 300,
    // automazioni spente come CONFIG.nuovaSerata. Pass, orario e ingresso si decidono dopo, a mano nel foglio Serate.
    { id: 'serata-2026-12-04', fai: function () {
      var db = carica_(['Serate']);
      if (trova_(db.Serate, 'id', '2026-12-04')) return;
      var n = CONFIG.nuovaSerata;
      appendi_('Serate', { id: '2026-12-04', titolo: 'bolla®', data: '2026-12-04', capienza: 300, aperta: 'TRUE',
        promemoria: n.promemoria, solleciti: n.solleciti, regalo: n.regalo });
    } },
    // serata dell'11.12 (serve al workshop di manga: luogo nella mail di conferma). Solo se manca: capienza 300,
    // automazioni spente come CONFIG.nuovaSerata. Pass, orario e ingresso si decidono dopo, a mano nel foglio Serate.
    { id: 'serata-2026-12-11', fai: function () {
      var db = carica_(['Serate']);
      if (trova_(db.Serate, 'id', '2026-12-11')) return;
      var n = CONFIG.nuovaSerata;
      appendi_('Serate', { id: '2026-12-11', titolo: 'bolla®', data: '2026-12-11', capienza: 300, aperta: 'TRUE',
        promemoria: n.promemoria, solleciti: n.solleciti, regalo: n.regalo });
    } },
    // workshop di manga (yonkoma) con CHE, sponsor l'artistica, 11.12 alle 19:00 (richiesta dell'utente, 03.12):
    // pagina prenota.html?e=manga-2026-12-11 (link scritto dalla sveglia), 20 posti, una persona per prenotazione,
    // email obbligatoria con conferma, contributo 15€ (materiale incluso), prenotazioni fino alle 19:00 dell'11.12, avviso solo a Pietro.
    { id: 'manga-2026-12-11', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2026-12-11', tipo: 'workshop', titolo: 'Workshop di manga — yonkoma con CHE', inizio: "'19:00",
        prenotazione: true, posti: 20, max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com', email: true,
        contributo: '15€' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'manga-2026-12-11');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'manga-2026-12-11' }, campi));
    } },
    // workshop "Dall'idea al suono" con STEREOCOOL, 4.12 alle 19:30 (richiesta dell'utente, 30.11):
    // pagina prenota.html?e=stereocool-2026-12-04 (link scritto dalla sveglia), 30 posti, una persona per prenotazione,
    // email obbligatoria con conferma, contributo 8€, prenotazioni fino alle 19:30 del 4.12, avviso solo a Pietro.
    { id: 'stereocool-2026-12-04', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2026-12-04', tipo: 'workshop', titolo: "Workshop Dall'idea al suono — STEREOCOOL", inizio: "'19:30",
        prenotazione: true, posti: 30, max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com', email: true, contributo: '8€' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'stereocool-2026-12-04');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'stereocool-2026-12-04' }, campi));
    } },
    // serata del 27.11 con i pass gratuiti (richiesta dell'utente, 19.11): capienza 300, automazioni spente come CONFIG.nuovaSerata
    // (senza pass 5€ dopo le 22:30 è il valore di sempre, scritto solo sul sito). Dopo, la riga si cambia a mano nel foglio Serate.
    { id: 'serata-2026-11-27', fai: function () {
      var db = carica_(['Serate']);
      if (trova_(db.Serate, 'id', '2026-11-27')) return;
      var n = CONFIG.nuovaSerata;
      appendi_('Serate', { id: '2026-11-27', titolo: 'bolla®', data: '2026-11-27', capienza: 300, aperta: 'TRUE',
        promemoria: n.promemoria, solleciti: n.solleciti, regalo: n.regalo });
    } },
    // psicoaperitivo "STARE IN BOLLA — cos'è il flow?" a cura di Psi.mposio, 27.11 (richiesta dell'utente, 19.11):
    // pagina prenota.html?e=psimposio-2026-11-27 (link scritto dalla sveglia), 100 posti, una persona per prenotazione,
    // prenotazioni fino alle 19:00 del 27, avviso solo a Pietro.
    { id: 'psimposio-2026-11-27', fai: function () {
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2026-11-27', tipo: 'talk', titolo: 'Psicoaperitivo Psi.mposio — Stare in bolla', inizio: "'19:00",
        prenotazione: true, posti: 100, max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'psimposio-2026-11-27');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'psimposio-2026-11-27' }, campi));
    } },
    // backup verificato nel Drive chiesto dall'utente il 16.11 (dopo la serata del 13.11)
    { id: 'backup-2026-11-16', fai: function () { if (!backupDrive_()) throw new Error('backup nel Drive non verificato'); } },
    // riordino del database (richiesta dell'utente, 09.11): Eventi → Attività, prenotazioni di Workshop e Cena (e dei loro
    // archivi) nel foglio Prenotazioni. Prima un backup verificato nel Drive; i fogli vecchi restano come "vecchio – …"
    { id: 'attivita-e-prenotazioni-2026-11-09', fai: function () { modelloAttivita_(); } },
    // una settimana dopo, i fogli "vecchio – …" si eliminano (il backup del 09.11 resta nel Drive)
    { id: 'fogli-vecchi-via-2026-11-16', dopo: '2026-11-16 10:00', fai: function () { eliminaFogliVecchi_(); } },
    // cena del 13.11 con Cucina Romantica & Valerio Brunetto (richiesta dell'utente, 09.11): pagina bbbbolla.it/13nov-cucinaromantica/,
    // 70 posti, nessun limite di persone per prenotazione (= i posti), prenotazioni fino alle 19:00 del 13, avviso con l'elenco a ogni prenotazione.
    // Dopo, la riga si cambia a mano nel foglio Attività (per esempio "inizio" quando c'è l'orario).
    { id: 'cena-cucinaromantica-2026-11-13', fai: function () {
      if (!SpreadsheetApp.getActive().getSheetByName(FOGLIO_ATTIVITA)) throw new Error('foglio Attività non ancora pronto');
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2026-11-13', tipo: 'cena', titolo: 'Cena — Cucina Romantica & Valerio Brunetto', inizio: "'19:00",
        prenotazione: true, posti: 70, max_persone: 70, attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com, romanticacucina@gmail.com',
        link: CONFIG.sito + '/13nov-cucinaromantica/' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'cucinaromantica-2026-11-13');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'cucinaromantica-2026-11-13' }, campi));
    } },
    // workshop di conduction e danza del 13.11 con Andrea Liotta (richiesta dell'utente, 09.11): pagina prenota.html?e=conduction-2026-11-13
    // (link scritto dalla sveglia), 30 posti, una persona per prenotazione, prenotazioni fino alle 19:00 del 13, avviso solo a Pietro.
    { id: 'workshop-conduction-2026-11-13', fai: function () {
      if (!SpreadsheetApp.getActive().getSheetByName(FOGLIO_ATTIVITA)) throw new Error('foglio Attività non ancora pronto');
      var db = carica_([FOGLIO_ATTIVITA]);
      var campi = { serata: '2026-11-13', tipo: 'workshop', titolo: 'Workshop di conduction e danza', inizio: "'19:00",
        prenotazione: true, posti: 30, max_persone: '', attivo: 'TRUE', avvisa: 'pietrosantoro90@gmail.com' };
      var e = trova_(db[FOGLIO_ATTIVITA], 'id', 'conduction-2026-11-13');
      if (e) aggiorna_(db[FOGLIO_ATTIVITA], e, campi);
      else appendi_(FOGLIO_ATTIVITA, Object.assign({ id: 'conduction-2026-11-13' }, campi));
    } },
    // 11.11: la colonna "serata" del foglio Attività aveva 46339 al posto di 2026-11-13 (giorno riscritto in una cella con
    // formato numero). Il codice ora lo legge lo stesso; qui la colonna torna testo, così nel foglio si legge di nuovo la data.
    { id: 'attivita-serata-testo-2026-11-11', fai: function () {
      var sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO_ATTIVITA);
      if (!sh || sh.getLastRow() < 2) return;
      var righe = leggiFoglio_(sh, FOGLIO_ATTIVITA, false);
      var col = righe.length ? righe[0]._head.indexOf('serata') + 1 : 0;
      if (col < 1) return;
      var rg = sh.getRange(2, col, righe.length, 1);
      rg.setNumberFormat('@');
      rg.setValues(righe.map(function (r) { return [String(r.serata)]; }));
    } },
    // mail di recap del 13.11 (richiesta dell'utente, 12.11): prima solo la prova a Pietro e il conteggio dei destinatari;
    // l'invio a tutti si aggiunge dopo l'ok dell'utente sulla prova
    { id: 'invito-2026-11-13-prova', fai: function () { mailInvito_('2026-11-13', INVITO_13_11.prova('pietrosantoro90@gmail.com')); } },
    { id: 'invito-2026-11-13-conteggio', fai: function () { contaInvito_('2026-11-13', INVITO_13_11.tutti()); } },
    // seconda prova (12.11): oggetto con 13/11 e Cucina Romantica prima del workshop
    { id: 'invito-2026-11-13-prova-2', fai: function () { mailInvito_('2026-11-13', INVITO_13_11.prova('pietrosantoro90@gmail.com')); } },
    // invio a tutti gli iscritti (ok dell'utente sulla seconda prova, 12.11): se il giro si interrompe, la sveglia riprende dagli altri
    { id: 'invito-2026-11-13', fai: function () { mailInvito_('2026-11-13', INVITO_13_11.tutti()); } }
  ].forEach(function (a) {
    if (fatti['fatto:' + a.id]) return;
    // "dopo": non prima di quest'ora (yyyy-MM-dd HH:mm, ora italiana)
    if (a.dopo && new Date() < Utilities.parseDate(a.dopo, TZ, 'yyyy-MM-dd HH:mm')) return;
    // la sveglia e la pagina di stato possono partire insieme: un aggiornamento già in corso non si rilancia
    var cache = CacheService.getScriptCache();
    if (cache.get('in-corso:' + a.id)) return;
    cache.put('in-corso:' + a.id, '1', 600);
    try {
      a.fai();
      props.setProperty('fatto:' + a.id, new Date().toISOString());
    } catch (err) {
      // un aggiornamento fallito non blocca gli altri: l'errore compare nella pagina di stato
      props.setProperty('errore:' + a.id, new Date().toISOString() + ' ' + String(err.message).slice(0, 200));
    }
  });
}

// Le righe nuove si scrivono nell'ordine di COLONNE, ma si leggono per intestazione:
// se nel foglio una colonna è stata spostata, cancellata o inserita, i dati finiscono sotto l'intestazione sbagliata.
function colonneSfasate_(ss) {
  return Object.keys(COLONNE).map(function (nome) {
    var sh = ss.getSheetByName(nome);
    if (!sh || sh.getLastColumn() === 0) return '';
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    var ok = COLONNE[nome].every(function (c, i) { return head[i] === c; });
    return ok ? '' : '<p style="color:#c4231b">Colonne del foglio ' + esc_(nome) + ' fuori ordine: ' + esc_(head.join(' | ')) +
      '<br>Ordine atteso: ' + esc_(COLONNE[nome].join(' | ')) + '</p>';
  }).join('');
}

// Solo numeri (la pagina è pubblica): pass di gruppo non ancora confermati e stato del loro gruppo, serate da ieri in poi.
function confermeInSospeso_(db) {
  var conta = {};
  db.Pass.forEach(function (r) {
    if (r.tipo !== 'gruppo' || r.stato !== 'da_confermare' || !serataInCorso_(db, r.serata)) return;
    var g = gruppo_(db, r.rif);
    var st = g ? statoGruppo_(db, g).stato : 'senza gruppo';
    var chiave = st + (oreDa_(r.creato) > CONFIG.oreConferma ? ', oltre ' : ', entro ') + CONFIG.oreConferma + ' ore';
    conta[chiave] = (conta[chiave] || 0) + 1;
  });
  var righe = Object.keys(conta).map(function (k) { return k + ': ' + conta[k]; });
  return '<p>Pass da confermare: ' + (righe.length ? esc_(righe.join(' · ')) : 'nessuno') + '</p>';
}

// Per decidere i solleciti: un gruppo non completo per riga, con chi manca (solo codici, niente id del gruppo:
// il link del gruppo fa entrare chiunque). "promemoria" = ha già ricevuto il promemoria di conferma.
function gruppiInSospeso_(db, serata) {
  var s = serata_(db, serata);
  if (!s) return '';
  var avvisati = PropertiesService.getScriptProperties().getProperty('PROMEMORIA_ESITO') || '';
  var completi = 0;
  var righe = [];
  db.Gruppi.forEach(function (g) {
    if (g.serata !== serata || g.stato === 'annullato') return;
    var st = statoGruppo_(db, g);
    if (st.stato === 'completo') { completi++; return; }
    var capo = st.membri.filter(function (r) { return r.chiave === g.capogruppo; })[0];
    var mancano = st.membri.filter(function (r) { return r.stato !== 'confermato'; }).map(function (r) {
      return r.codice + (r.chiave === g.capogruppo ? ' capo' : '') + ' ' + Math.round(oreDa_(r.creato)) + 'h' +
        (avvisati.indexOf(r.codice) >= 0 ? ' promemoria' : '');
    });
    righe.push(st.stato + ', ' + st.confermati.length + '/' + st.membri.length + ' confermati su ' + CONFIG.dimensioneGruppo +
      ', capo ' + (capo ? capo.codice + (st.capoConfermato ? ' confermato' : ' non confermato') : 'mancante') +
      ', creato ' + Utilities.formatDate(data_(g.creato), TZ, 'dd.MM HH:mm') + (mancano.length ? ' — mancano: ' + mancano.join(', ') : ''));
  });
  return '<p>Gruppi ' + esc_(serata) + ': completi ' + completi + ' · non completi ' + righe.length + '</p>' +
    (righe.length ? '<ol style="font-size:13px">' + righe.map(function (r) { return '<li>' + esc_(r) + '</li>'; }).join('') + '</ol>' : '');
}

function erroriAggiornamenti_() {
  var props = PropertiesService.getScriptProperties().getProperties();
  return Object.keys(props).filter(function (k) { return k.indexOf('errore:') === 0 && !props['fatto:' + k.slice(7)]; })
    .map(function (k) { return '<p>Aggiornamento non riuscito ' + esc_(k.slice(7)) + ': ' + esc_(props[k]) + '</p>'; }).join('');
}

function installaSveglia_() {
  var esiste = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'sveglia'; });
  if (!esiste) ScriptApp.newTrigger('sveglia').timeBased().everyMinutes(5).create();
  return esiste ? 'attiva ✓' : 'attivata ora ✓';
}

/* ============================================================
   Azioni
   ============================================================ */

// Disponibilità della serata + validità di invito o gruppo (sola lettura)
// È la richiesta più frequente (ogni apertura del sito): senza invito né gruppo la risposta sulla serata
// viene dalla cache (60 secondi, svuotata a ogni nuovo pass o gruppo) e i fogli non si leggono.
// I controlli veri sui posti li rifanno sempre le azioni che scrivono.
function azioneStato_(d) {
  var cache = CacheService.getScriptCache();
  var kSerata = 'stato:' + String(d.serata || '');
  var pubblica = !d.invito && !d.gruppo && cache.get(kSerata);
  if (pubblica) return { ok: true, modulo: tokenModulo_(), dimensioneGruppo: CONFIG.dimensioneGruppo, serata: JSON.parse(pubblica) };
  var db = carica_(['Serate', 'Pass', 'Gruppi'].concat(d.invito ? ['Inviti'] : []));
  var s = serata_(db, d.serata);
  if (!s) return errore_('serata', 'Serata non trovata.');
  // capienza e posti rimasti non escono mai dal backend: solo se c'è posto per un gruppo o per una persona
  var liberi = disponibili_(db, s);
  var out = { ok: true, modulo: tokenModulo_(), dimensioneGruppo: CONFIG.dimensioneGruppo,
    serata: { aperta: serataAperta_(s), postiGruppo: liberi >= CONFIG.dimensioneGruppo, postiSingolo: liberi >= 1, singolo: passSingolo_(s) } };
  cache.put(kSerata, JSON.stringify(out.serata), 60);
  if (d.invito) {
    var inv = invito_(db, d.invito, s);
    // il nome dell'invito resta nel foglio: al pubblico basta sapere che è valido
    out.invito = inv.errore ? { valido: false, messaggio: inv.messaggio } : { valido: true };
  }
  if (d.gruppo) {
    var g = gruppo_(db, d.gruppo);
    if (!g || g.serata !== s.id) out.gruppo = { valido: false, messaggio: 'Questo link di gruppo non esiste.' };
    else out.gruppo = pubblicoGruppo_(db, g, null);
  }
  return out;
}

function azioneCreaGruppo_(d) {
  return registrazione_(d, function (p) {
    var db = carica_(['Serate', 'Pass', 'Gruppi']);
    var s = serata_(db, d.serata);
    var chiusa = controllaSerata_(s);
    if (chiusa) return chiusa;
    if (passChiusi_(s)) return errorePassChiusi_();
    if (passSingolo_(s)) return errore_('singolo', 'Per questa serata non servono gruppi: ricarica la pagina e chiedi il tuo pass.');
    if (new Date() > scadenzaGruppi_(s)) return erroreGruppiChiusi_(s);
    var dup = duplicato_(db, s, p);
    if (dup) return dup;
    if (disponibili_(db, s) < CONFIG.dimensioneGruppo) return errore_('esaurito', 'Non ci sono più posti per un gruppo da ' + CONFIG.dimensioneGruppo + '.');
    if (!quotaOk_()) return erroreQuota_();

    var now = new Date();
    var g = { id: token_(10), serata: s.id, creato: now, scadenza: scadenzaGruppi_(s), capogruppo: '', stato: 'aperto', completato: '' };
    var pass = nuovoPass_(db, s, p, 'gruppo', g.id, 'da_confermare');
    g.capogruppo = pass.chiave;
    appendi_('Gruppi', g);
    appendi_('Pass', pass);
    return { ok: true, gruppo: { id: g.id, link: linkGruppo_(g.id) }, _email: function () { emailConferma_(pass, s, g, true); } };
  });
}

function azioneUnisciti_(d) {
  return registrazione_(d, function (p) {
    var db = carica_(['Serate', 'Pass', 'Gruppi']);
    var s = serata_(db, d.serata);
    var chiusa = controllaSerata_(s);
    if (chiusa) return chiusa;
    if (passChiusi_(s)) return errorePassChiusi_();
    var g = gruppo_(db, d.gruppo);
    if (!g || g.serata !== s.id) return errore_('gruppo', 'Questo link di gruppo non esiste.');
    var st = statoGruppo_(db, g);
    if (st.stato !== 'aperto') return errore_('gruppo', messaggioGruppoChiuso_(st.stato));
    if (st.attivi.length >= CONFIG.dimensioneGruppo) return errore_('pieno', 'Il gruppo è già al completo.');
    var dup = duplicato_(db, s, p);
    if (dup) return dup;
    if (!quotaOk_()) return erroreQuota_();

    var pass = nuovoPass_(db, s, p, 'gruppo', g.id, 'da_confermare');
    appendi_('Pass', pass);
    return { ok: true, _email: function () { emailConferma_(pass, s, g, false); } };
  });
}

// Pass singolo dal sito (serata con pass_singolo TRUE, richiesta dell'utente 01.12): niente gruppo, ognuno chiede il suo.
// Stesso percorso del pass su invito: pass personale confermato, il QR arriva solo via email (così chi lo usa
// possiede davvero quell'indirizzo). Nel foglio Pass: tipo 'invito', rif 'senza-invito', così capienza, check-in,
// staff e dashboard lo trattano come un pass su invito.
var RIF_SINGOLO = 'senza-invito';
function passSingolo_(s) { return !!s && vero_(s.pass_singolo); }

function azioneSingolo_(d) {
  return registrazione_(d, function (p) {
    var db = carica_(['Serate', 'Pass', 'Gruppi', 'Contatti']);
    var s = serata_(db, d.serata);
    var chiusa = controllaSerata_(s);
    if (chiusa) return chiusa;
    if (passChiusi_(s)) return errorePassChiusi_();
    if (!passSingolo_(s)) return errore_('singolo', 'Per questa serata il pass gratuito è di gruppo: ricarica la pagina.');
    var dup = duplicato_(db, s, p);
    if (dup) return dup;
    if (disponibili_(db, s) < 1) return errore_('esaurito', 'Pass esauriti. Seguici per le prossime serate.');
    if (!quotaOk_()) return erroreQuota_();

    var pass = nuovoPass_(db, s, p, 'invito', RIF_SINGOLO, 'confermato');
    pass.confermato = new Date();
    appendi_('Pass', pass);
    contatto_(db, pass);
    return { ok: true, _email: function () { emailPass_(pass, s); } };
  });
}

function azioneInvito_(d) {
  return registrazione_(d, function (p) {
    var db = carica_(['Serate', 'Pass', 'Gruppi', 'Inviti', 'Contatti']);
    var s = serata_(db, d.serata);
    var chiusa = controllaSerata_(s);
    if (chiusa) return chiusa;
    if (passChiusi_(s)) return errorePassChiusi_();
    var inv = invito_(db, d.invito, s);
    if (inv.errore) return inv;
    var dup = duplicato_(db, s, p);
    if (dup) return dup;
    if (disponibili_(db, s) < 1) return errore_('esaurito', 'Pass esauriti. Seguici per le prossime serate.');
    if (!quotaOk_()) return erroreQuota_();

    // il QR arriva solo via email: così chi lo usa possiede davvero quell'indirizzo
    var pass = nuovoPass_(db, s, p, 'invito', inv.token, 'confermato');
    pass.confermato = new Date();
    appendi_('Pass', pass);
    contatto_(db, pass);
    return { ok: true, _email: function () { emailPass_(pass, s); } };
  });
}

// Controlli comuni a ogni registrazione: modulo (timer + firma), dati, tetto al minuto, lock.
function registrazione_(d, fn, cognomeFacoltativo) {
  var bot = controllaModulo_(d.modulo);
  if (bot) return bot;
  if (d.website) return errore_('modulo', 'Richiesta non valida.'); // honeypot compilato
  var p = persona_(d, cognomeFacoltativo);
  if (p.errore) return p;
  p.fonte = fonte_(d.fonte);
  return conLock_(function () {
    if (tettoRaggiunto_()) return errore_('occupato', 'In questo momento stanno arrivando troppe registrazioni. Riprova tra un minuto.');
    var out = fn(p);
    if (out && out.ok) {
      contaRegistrazione_();
      segnaModuloUsato_(d.modulo);
    }
    return out;
  });
}

// Lista d'attesa: a posti esauriti si lasciano nome ed email. Nessun pass: decidi tu chi richiamare
// (per esempio mandando un link invito). Chi ha già un pass vivo per la serata viene rimandato al suo link.
function azioneListaAttesa_(d) {
  return registrazione_(d, function (p) {
    var db = carica_(['Serate', 'Pass', 'Gruppi', 'Attesa']);
    var s = serata_(db, d.serata);
    if (!s) return errore_('serata', 'Serata non trovata.');
    if (new Date() > fineSerata_(s)) return errore_('chiusa', 'Questa serata è passata.');
    var dup = duplicato_(db, s, p);
    if (dup) return dup;
    var gia = db.Attesa.some(function (r) { return r.serata === s.id && r.email_norm === p.emailNorm; });
    if (gia) return errore_('attesa', 'Sei già in lista d\'attesa per questa serata: ti scriviamo noi se si libera un posto.');
    var posizione = db.Attesa.filter(function (r) { return r.serata === s.id; }).length + 1;
    var riga = {
      creato: new Date(), serata: s.id, nome: p.nome, cognome: p.cognome, email: p.email, email_norm: p.emailNorm,
      arrivato_da: d.invito ? 'invito ' + pulisci_(d.invito, 20) : 'sito', newsletter: p.newsletter ? 'TRUE' : 'FALSE', note: ''
    };
    appendi_('Attesa', riga);
    return { ok: true, posizione: posizione, _email: quotaOk_() ? function () { emailAttesa_(riga, s); } : null };
  }, true);
}

// Pagina personale: aprirla dal link dell'email conferma l'indirizzo.
function azionePass_(d) {
  var chiave = String(d.chiave || '');
  if (!/^[a-f0-9]{24}$/.test(chiave)) return errore_('pass', 'Link non valido.');

  return conLock_(function () {
    var db = carica_(['Serate', 'Pass', 'Gruppi', 'Contatti']);
    var pass = trova_(db.Pass, 'chiave', chiave);
    if (!pass) return errore_('pass', 'Link non valido.');
    var s = serata_(db, pass.serata);
    var avvisi = null;

    if (pass.tipo === 'gruppo' && pass.stato === 'da_confermare') {
      var g = gruppo_(db, pass.rif);
      var st = statoGruppo_(db, g);
      var scaduto = oreDa_(pass.creato) > CONFIG.oreConferma;
      if (st.stato !== 'aperto') {
        avvisi = messaggioGruppoChiuso_(st.stato);
      } else if (scaduto && st.attivi.length >= CONFIG.dimensioneGruppo) {
        avvisi = 'Hai confermato troppo tardi: il tuo posto nel gruppo è stato preso da qualcun altro.';
      } else if (pass.chiave === g.capogruppo && disponibili_(db, s) < CONFIG.dimensioneGruppo) {
        // la conferma del capogruppo blocca i posti per tutto il gruppo
        avvisi = 'Nel frattempo i posti sono finiti: non è più possibile formare un gruppo per questa serata.';
      } else {
        aggiorna_(db.Pass, pass, { stato: 'confermato', confermato: new Date() });
        contatto_(db, pass);
      }
    }

    var dopo = null;
    var g2 = pass.tipo === 'gruppo' ? gruppo_(db, pass.rif) : null;
    if (g2) {
      var st2 = statoGruppo_(db, g2);
      if (st2.stato === 'aperto' && st2.confermati.length === CONFIG.dimensioneGruppo) {
        aggiorna_(db.Gruppi, g2, { stato: 'completo', completato: new Date() });
        var membri = st2.confermati;
        dopo = function () {
          membri.forEach(function (m) {
            try { emailPass_(m, s); } catch (err) { console.error('Email pass non inviata a ' + m.email + ': ' + err); }
          });
        };
      }
    }

    var attivo = pass.stato === 'confermato' && (pass.tipo === 'invito' || (g2 && g2.stato === 'completo'));
    return {
      ok: true,
      avviso: avvisi,
      pass: {
        nome: pass.nome, cognome: pass.cognome, codice: pass.codice, tipo: pass.tipo, singolo: pass.rif === RIF_SINGOLO,
        stato: pass.stato, attivo: !!attivo, serata: s.id, checkin: !!pass.checkin
      },
      qr: attivo ? pass.chiave : null,
      gruppo: g2 ? pubblicoGruppo_(db, g2, pass.chiave) : null,
      _email: dopo
    };
  });
}

/* ---------- attività e prenotazioni ----------
 * Serata → attività → prenotazioni. Ogni attività è una riga del foglio Attività: si aggiunge o si cambia lì,
 * senza pubblicare il codice.
 *   id           unico, es. samba-2026-11-06; lo stesso della voce "attivita" della line-up in js/config.js
 *   serata       id della serata (foglio Serate) di cui fa parte
 *   tipo         workshop, cena, live, dj, talk, altro (solo per leggere il foglio e per le pagine vecchie)
 *   titolo       come compare nelle email di avviso e nella dashboard
 *   inizio       HH:mm (giorno della serata) oppure AAAA-MM-GG HH:mm: da quest'ora le prenotazioni si chiudono
 *   prenotazione casella spuntata (TRUE) = si prenota; vuota = attività senza prenotazione (dj set, live…)
 *   posti        posti in tutto (sommando le persone); vuoto o 0 = nessun limite
 *   max_persone  persone al massimo in una prenotazione; vuoto o 0 = una persona, il modulo non chiede quante
 *   attivo       FALSE = prenotazioni chiuse a mano (vuoto = aperte fino all'inizio)
 *   avvisa       email separate da virgola: a ogni prenotazione arriva un avviso con nome, telefono e persone; vuoto = nessuno
 *   link         il link da condividere: lo scrive la sveglia (bbbbolla.it/prenota.html?e=<id>) se la cella è vuota;
 *                si può sostituire con un'altra pagina (es. bbbbolla.it/6nov-tavolacunzata/)
 * Le prenotazioni (foglio Prenotazioni, colonna attivita = id) chiedono nome, cognome e telefono (niente email, niente pass):
 * lo staff richiama al telefono se serve. Stesso anti-bot dei pass (modulo firmato, honeypot, tetto al minuto);
 * lo stesso numero non può prenotare due volte la stessa attività. */
// pagine dei primi eventi rimaste in cache nei browser, che non mandano l'id
var EVENTI_PAGINE_VECCHIE = { workshop: 'cumbia-2026-10-30', cena: 'tavolacunzata-2026-11-06' };
var FOGLIO_ATTIVITA = 'Attività';

function linkPrenota_(id) {
  return CONFIG.sito + '/prenota.html?e=' + encodeURIComponent(id);
}

// "21:30" vale nel giorno della serata; "2026-11-13 21:30" così com'è. null se manca o non si legge.
function inizioAttivita_(db, e) {
  var v = e.inizio instanceof Date ? Utilities.formatDate(e.inizio, TZ, 'yyyy-MM-dd HH:mm') : String(e.inizio || '').trim();
  if (/^\d{1,2}[:.]\d\d$/.test(v)) {
    var s = db.Serate ? serata_(db, e.serata) : null;
    var giorno = s ? s.data : /^\d{4}-\d\d-\d\d$/.test(e.serata) ? e.serata : '';
    if (!giorno) return null;
    v = giorno + ' ' + ('0' + v.replace('.', ':')).slice(-5);
  }
  if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(v)) return null;
  return Utilities.parseDate(v, TZ, 'yyyy-MM-dd HH:mm');
}

// Indicazioni per chi partecipa, in evidenza nella mail di conferma dell'attività (id → testo).
// linoleum 18.12 (richiesta dell'utente, 16.12): stesso testo della pagina prenota.html?e=linoleum-2026-12-18.
var NOTE_CONFERMA = {
  'linoleum-2026-12-18': 'Sei invitato a portare un bozzetto del disegno che vuoi incidere: la matrice sarà in formato A6 (10,5 × 14,8 cm).'
};

function evento_(db, id, tipo) {
  var e = trova_(db[FOGLIO_ATTIVITA], 'id', String(id || (tipo && EVENTI_PAGINE_VECCHIE[tipo]) || ''));
  if (!e) return null;
  return { id: e.id, tipo: e.tipo, titolo: e.titolo, serata: e.serata, inizio: inizioAttivita_(db, e), posti: Number(e.posti) || 0,
    maxPersone: Number(e.max_persone) || 0, prenotabile: vero_(e.prenotazione), attivo: e.attivo === '' || vero_(e.attivo),
    chiediEmail: vero_(e.email), contributo: contributo_(e.contributo),
    pagamento: /^https:\/\/\S+$/.test(String(e.pagamento || '').trim()) ? String(e.pagamento).trim() : '',
    // "paypal:<indirizzo>" nella colonna pagamento: la conferma chiede di pagare con PayPal a quell'indirizzo (Drum Circle 11.12)
    paypal: /^paypal:\s*\S+/i.test(String(e.pagamento || '').trim()) ? String(e.pagamento).trim().replace(/^paypal:\s*/i, '') : '',
    avvisa: String(e.avvisa || '').split(/[\s,;]+/).filter(function (x) { return x.indexOf('@') > 0; }),
    nota: NOTE_CONFERMA[e.id] || '' };
}

// Il foglio legge "20€" come numero in valuta e restituisce 20: senza simbolo si aggiunge "€" (03.12, nella mail mancava)
function contributo_(v) {
  var t = String(v == null ? '' : v).trim();
  return /^\d+([.,]\d+)?$/.test(t) ? t.replace('.', ',') + '€' : t;
}

function eventoAperto_(ev) {
  return ev.prenotabile && ev.attivo && !!ev.inizio && new Date() < ev.inizio;
}

// prenotazioni di un'attività (db.Prenotazioni già letto)
function prenotazioniDi_(db, ev) {
  return db.Prenotazioni.filter(function (r) { return r.attivita === ev.id; });
}

// attività di una serata che si prenotano (o che hanno già prenotazioni), per la dashboard
function attivitaConPrenotazione_(db, idSerata) {
  return db[FOGLIO_ATTIVITA].filter(function (e) { return e.serata === idSerata; })
    .map(function (e) { return evento_(db, e.id); })
    .filter(function (ev) { return ev.prenotabile || prenotazioniDi_(db, ev).length; });
}

// posti ancora liberi, sommando le persone (Infinity se l'attività non ha un limite)
function postiEvento_(db, ev) {
  if (!ev.posti) return Infinity;
  var presi = 0;
  prenotazioniDi_(db, ev).forEach(function (r) { presi += Number(r.persone) || 1; });
  return ev.posti - presi;
}

function nomeEvento_(ev) {
  return ev.tipo === 'cena' ? 'la cena' : ev.tipo === 'workshop' ? 'il workshop' : 'l\'attività';
}

// tipo: solo per le pagine vecchie (workshop_stato, cena_stato), che vogliono la risposta nel loro formato
function azioneEventoStato_(d, tipo) {
  var db = carica_(['Serate', FOGLIO_ATTIVITA, 'Prenotazioni']);
  var ev = evento_(db, d.evento, tipo);
  if (!ev) return errore_('evento', 'Evento non trovato.');
  var liberi = postiEvento_(db, ev);
  var max = Math.max(0, Math.min(ev.maxPersone || 1, liberi));
  var out = { ok: true, modulo: tokenModulo_() };
  if (tipo === 'workshop') out.workshop = { aperto: eventoAperto_(ev), posti: liberi > 0 };
  else if (tipo === 'cena') out.cena = { aperta: eventoAperto_(ev), posti: liberi > 0, maxPersone: max };
  else out.evento = { id: ev.id, aperto: eventoAperto_(ev), posti: liberi > 0, maxPersone: ev.maxPersone ? max : 0 };
  return out;
}

function azioneEventoPrenota_(d, tipo) {
  var bot = controllaModulo_(d.modulo);
  if (bot) return bot;
  if (d.website) return errore_('modulo', 'Richiesta non valida.'); // honeypot compilato
  var nome = pulisci_(d.nome, 60);
  var cognome = pulisci_(d.cognome, 60);
  if (!nome || !cognome) return errore_('dati', 'Inserisci nome e cognome.');
  var tel = telefono_(d.telefono);
  if (!tel) return errore_('dati', 'Controlla il numero di telefono.');
  if (d.privacy !== true) return errore_('dati', 'Serve il consenso privacy.');
  // email (attività con la colonna "email" spuntata): stessi controlli del pass, fuori dal lock perché il DNS può essere lento
  var email = String(d.email || '').trim().toLowerCase().slice(0, 120);
  if (email) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return errore_('dati', "Controlla l'indirizzo email.");
    var erroreEmail = controllaDominio_(email.split('@')[1]);
    if (erroreEmail) return erroreEmail;
  }

  return conLock_(function () {
    if (tettoRaggiunto_()) return errore_('occupato', 'In questo momento stanno arrivando troppe registrazioni. Riprova tra un minuto.');
    var db = carica_(['Serate', FOGLIO_ATTIVITA, 'Prenotazioni']);
    var ev = evento_(db, d.evento, tipo);
    if (!ev) return errore_('evento', 'Evento non trovato.');
    if (ev.chiediEmail && !email) return errore_('dati', "Controlla l'indirizzo email.");
    if (!ev.chiediEmail) email = '';
    var persone = ev.maxPersone ? Number(d.persone) : 1;
    if (!(persone >= 1 && persone <= Math.max(1, ev.maxPersone) && Math.floor(persone) === persone)) return errore_('dati', 'Scegli per quante persone prenoti.');
    var cosa = nomeEvento_(ev);
    if (!ev.prenotabile) return errore_('chiusa', 'Per ' + cosa + ' non serve prenotare.');
    if (!eventoAperto_(ev)) return errore_('chiusa', 'Le prenotazioni per ' + cosa + ' sono chiuse.');
    var sue = prenotazioniDi_(db, ev);
    var gia = sue.some(function (r) { return r.telefono_norm === tel.norm; });
    if (gia) return errore_('duplicato', 'Questo numero ha già una prenotazione per ' + cosa + '.');
    var liberi = postiEvento_(db, ev);
    if (liberi <= 0) return errore_('esaurito', 'I posti per ' + cosa + ' sono esauriti.');
    if (persone > liberi) return errore_('posti', liberi === 1 ? 'Resta un solo posto: prenota per 1 persona.' : 'Restano solo ' + liberi + ' posti: prenota per meno persone.');
    // orario di prenotazione (pagine con il campo, es. cena del 13.11): "HH:mm" nella colonna note come "ore HH:mm"
    var orario = /^\d{1,2}[:.]\d\d$/.test(String(d.orario || '').trim()) ? ('0' + String(d.orario).trim().replace('.', ':')).slice(-5) : '';
    var riga = { creato: new Date(), attivita: ev.id, nome: nome, cognome: cognome, telefono: tel.testo, telefono_norm: tel.norm,
      persone: ev.maxPersone ? persone : '', note: orario ? 'ore ' + orario : '', email: email, fonte: fonte_(d.fonte) };
    appendi_('Prenotazioni', riga);
    contaRegistrazione_();
    segnaModuloUsato_(d.modulo);
    // avviso agli organizzatori (colonna "avvisa"), dopo il lock: con i totali aggiornati
    var totali = { prenotazioni: 1, persone: persone };
    sue.forEach(function (r) { totali.prenotazioni++; totali.persone += Number(r.persone) || 1; });
    var elenco = sue.concat([riga]);
    var s = serata_(db, ev.serata);
    return { ok: true, _email: function () {
      // conferma a chi prenota (se ha lasciato l'email) e avviso agli organizzatori: un errore nell'una non blocca l'altra
      if (riga.email) {
        try { emailConfermaAttivita_(ev, riga, s); }
        catch (err) { console.error('Conferma prenotazione non inviata: ' + err); }
      }
      if (ev.avvisa.length) avvisoPrenotazione_(ev, riga, totali, elenco);
    } };
  });
}

// La sveglia scrive il link di prenotazione nelle attività con la casella "prenotazione" e la cella link vuota;
// toglie quello scritto da lei se la prenotazione viene spenta. Un link scritto a mano non si tocca.
function linkAttivita_() {
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName(FOGLIO_ATTIVITA);
    if (!sh || sh.getLastRow() < 2) return;
    var righe = leggiFoglio_(sh, FOGLIO_ATTIVITA, true);
    righe.forEach(function (r) {
      if (!r.id) return;
      var auto = linkPrenota_(r.id);
      var giusto = vero_(r.prenotazione) ? (r.link || auto) : (r.link === auto ? '' : r.link);
      if (giusto !== r.link) aggiorna_(null, r, { link: giusto });
    });
    caselleAttivita_(sh, righe);
  } catch (err) {
    console.error('Link attività non aggiornati: ' + err);
  }
}

// Caselle "prenotazione" solo fino all'ultima riga scritta: una casella vuota vale FALSE e Sheets la conta come riga
// piena (con le caselle su tutta la colonna il foglio sembrava lungo 1000 righe e le righe nuove finivano in fondo).
// Una riga nuova scritta a mano riceve la sua casella al giro dopo della sveglia.
function caselleAttivita_(sh, righe) {
  var col = righe.length ? righe[0]._head.indexOf('prenotazione') + 1 : 0;
  if (col < 1) return;
  var ultima = 1;
  righe.forEach(function (r) {
    var piena = r._head.some(function (h) { return h === 'prenotazione' ? vero_(r[h]) : r[h] !== ''; });
    if (piena) ultima = r._riga;
  });
  if (sh.getLastRow() > ultima) {
    var coda = sh.getRange(ultima + 1, col, sh.getMaxRows() - ultima, 1);
    coda.clearDataValidations();
    coda.clearContent();
  }
  if (ultima < 2) return;
  var rg = sh.getRange(2, col, ultima - 1, 1);
  if (rg.getDataValidations().some(function (x) { return !x[0]; })) rg.setDataValidation(SpreadsheetApp.newDataValidation().requireCheckbox().build());
}

// Email agli indirizzi della colonna "avvisa" dell'attività: la prenotazione nuova e sotto l'elenco completo di tutte
// le prenotazioni dell'attività (richiesta dell'utente, 09.11), in ordine di arrivo. Esito (senza dati personali) nella pagina di stato.
// orario scelto nella prenotazione ("ore HH:mm" nella colonna note), '' se non c'è
function orarioPrenotazione_(r) {
  var m = /ore (\d\d:\d\d)/.exec(String(r.note || ''));
  return m ? m[1] : '';
}

// Conferma a chi prenota un'attività con l'email (es. Psi.mposio 27.11): cosa, quando, dove, contributo (con l'avviso che
// li contatteremo per il pagamento, richiesta dell'utente 22.11), e come disdire.
// Con il link di pagamento (colonna pagamento, es. workshop manga 11.12, richiesta dell'utente 03.12): riquadro in evidenza
// in cima, "la prenotazione è effettiva solo dopo il pagamento", con il bottone per pagare; oggetto "Prenotazione ricevuta".
// Con "paypal:<indirizzo>" (Drum Circle 11.12, richiesta dell'utente 06.12): stesso riquadro, ma con l'indirizzo PayPal
// a cui mandare il contributo (causale nome e cognome) al posto del bottone.
// o.prefisso: '[Prova] ' per le prove
// Drum Circle 11.12: chi ha prenotato prima dell'indirizzo PayPal vero (voce drumcircle-paypal-2026-12-11) riceve di nuovo la
// conferma, con in cima la nota di correzione. prova = un indirizzo: manda solo a lui (dati di prova) e conta i destinatari veri.
// Indirizzi fatti in DRUMCIRCLE_PAYPAL_FATTI, così un secondo giro non rimanda. Esito in DRUMCIRCLE_PAYPAL_ESITO.
function paypalDrumCircle_(prova) {
  var props = PropertiesService.getScriptProperties();
  var quando = props.getProperty('fatto:drumcircle-paypal-2026-12-11');
  if (!quando) throw new Error('indirizzo PayPal non ancora nel foglio');
  var limite = new Date(quando);
  var db = carica_(['Serate', FOGLIO_ATTIVITA, 'Prenotazioni']);
  var ev = evento_(db, 'drumcircle-2026-12-11');
  if (!ev || !ev.paypal || ev.paypal === 'XXX') throw new Error('indirizzo PayPal non valido: ' + (ev && ev.paypal));
  var s = serata_(db, ev.serata);
  var fatti = (props.getProperty('DRUMCIRCLE_PAYPAL_FATTI') || '').split('\n').filter(String);
  var visti = {};
  var lista = prenotazioniDi_(db, ev).filter(function (r) {
    var d = r.creato instanceof Date ? r.creato : new Date(r.creato);
    var e = normEmail_(r.email);
    if (!e || visti[e] || isNaN(d) || d >= limite || fatti.indexOf(e) >= 0) return false;
    visti[e] = true;
    return true;
  });
  var o = { correzione: true };
  var esito = new Date().toISOString().slice(0, 16) + ' ';
  if (prova) {
    o.prefisso = '[Prova] ';
    var canale = emailConfermaAttivita_(ev, { nome: 'Pietro', cognome: 'Prova', telefono: '+39 333 123 4567', email: prova, persone: '' }, s, o);
    props.setProperty('DRUMCIRCLE_PAYPAL_ESITO', esito + 'prova ' + canale + ' · da mandare a ' + lista.length + ' prenotati');
    return;
  }
  var inviate = 0, errori = 0;
  lista.forEach(function (r) {
    try { emailConfermaAttivita_(ev, r, s, o); inviate++; fatti.push(normEmail_(r.email)); }
    catch (err) { errori++; console.error('PayPal Drum Circle non inviato: ' + err); }
  });
  props.setProperty('DRUMCIRCLE_PAYPAL_FATTI', fatti.join('\n'));
  props.setProperty('DRUMCIRCLE_PAYPAL_ESITO', esito + inviate + ' inviate, ' + errori + ' non riuscite');
}

// Drum Circle 11.12: avviso del cambio di orario (19:00 → 20:00, motivi logistici) a ogni iscritto con l'email, una volta
// per indirizzo. prova = un indirizzo: manda solo a lui e conta i destinatari veri. Fatti in DRUMCIRCLE_ORARIO_FATTI,
// esito in DRUMCIRCLE_ORARIO_ESITO (pagina di stato).
function orarioDrumCircle_(prova) {
  var props = PropertiesService.getScriptProperties();
  var db = carica_(['Serate', FOGLIO_ATTIVITA, 'Prenotazioni']);
  var ev = evento_(db, 'drumcircle-2026-12-11');
  if (!ev || !ev.inizio || Utilities.formatDate(ev.inizio, TZ, 'HH:mm') !== '20:00') throw new Error('orario del Drum Circle non ancora alle 20:00 nel foglio');
  var s = serata_(db, ev.serata);
  var fatti = (props.getProperty('DRUMCIRCLE_ORARIO_FATTI') || '').split('\n').filter(String);
  var visti = {};
  var lista = prenotazioniDi_(db, ev).filter(function (r) {
    var e = normEmail_(r.email);
    if (!e || visti[e] || fatti.indexOf(e) >= 0) return false;
    visti[e] = true;
    return true;
  });
  var esito = new Date().toISOString().slice(0, 16) + ' ';
  if (prova) {
    var canale = emailOrarioDrumCircle_(ev, { nome: 'Pietro', email: prova }, s, '[Prova] ');
    props.setProperty('DRUMCIRCLE_ORARIO_ESITO', esito + 'prova ' + canale + ' · da mandare a ' + lista.length + ' iscritti');
    return;
  }
  var inviate = 0, errori = 0;
  lista.forEach(function (r) {
    try { emailOrarioDrumCircle_(ev, r, s, ''); inviate++; fatti.push(normEmail_(r.email)); }
    catch (err) { errori++; console.error('Orario Drum Circle non inviato: ' + err); }
  });
  props.setProperty('DRUMCIRCLE_ORARIO_FATTI', fatti.join('\n'));
  props.setProperty('DRUMCIRCLE_ORARIO_ESITO', esito + inviate + ' inviate, ' + errori + ' non riuscite');
}

function emailOrarioDrumCircle_(ev, r, s, prefisso) {
  var luogo = s && s.luogo ? s.luogo : 'MONO, Via Gornalunga 12, Catania';
  var righe = [['Cosa', 'Drum Circle con Romina Adorno Pincha'], ['Quando', 'Oggi, venerdì 11 dicembre, ore 20:00'], ['Dove', luogo]];
  var tabella = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:15px">' +
    righe.map(function (x) {
      return '<tr><td style="padding:8px 0;border-top:1px solid #d6d3ce;width:100px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#5f5b56">' + x[0] + '</td>' +
        '<td style="padding:8px 0;border-top:1px solid #d6d3ce">' + esc_(x[1]) + '</td></tr>';
    }).join('') + '</table>';
  var frase = 'Per motivi logistici il Drum Circle di stasera si sposta di un\'ora: si comincia alle 20:00 invece che alle 19:00. Il resto non cambia.';
  var corpo = kicker_('Cambio di orario') +
    titolo_('Ciao ' + esc_(r.nome) + ', il Drum Circle è alle 20:00') +
    paragrafo_('Per motivi logistici il Drum Circle di stasera si sposta di un\'ora: si comincia alle <strong>20:00</strong> invece che alle 19:00. ' +
      'Il resto non cambia, il tuo posto è confermato.') +
    tabella +
    nota_('Con il nuovo orario non riesci più a venire? Rispondi a questa email: liberiamo il posto per qualcun altro.');
  var testo = 'Ciao ' + r.nome + ',\n\n' + frase + '\n\n' + righe.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n') +
    '\n\nCon il nuovo orario non riesci più a venire? Rispondi a questa email: liberiamo il posto per qualcun altro.';
  return invia_(r.email, prefisso + 'Drum Circle di stasera: si comincia alle 20:00', testo,
    layout_({ banner: 'banner-logo.jpg', anteprima: 'Per motivi logistici il Drum Circle si sposta alle 20:00', corpo: corpo,
      s: { titolo: s ? s.titolo : 'bolla®' }, newsletter: false }));
}

function emailConfermaAttivita_(ev, r, s, o) {
  o = o || {};
  var titolo = ev.titolo || ev.id;
  var quando = ev.inizio ? giorno_(ev.inizio) + ' ' + Utilities.formatDate(ev.inizio, TZ, 'yyyy') + ', ore ' + Utilities.formatDate(ev.inizio, TZ, 'HH:mm') : '';
  var righe = [['Cosa', titolo]];
  if (quando) righe.push(['Quando', quando]);
  // attività senza serata nel foglio Serate (es. Songwriting Circles 5.01, manga 22.01): il luogo solito, CONFIG.luogo (24.12)
  righe.push(['Dove', (s && s.luogo) || CONFIG.luogo]);
  if (ev.contributo) righe.push(['Contributo', ev.contributo + ' per partecipare']);
  righe.push(['Telefono', r.telefono]);
  var persone = ev.maxPersone ? Number(r.persone) || 1 : 1;
  if (ev.maxPersone) righe.push(['Persone', persone]);
  var tabella = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:15px">' +
    righe.map(function (x) {
      return '<tr><td style="padding:8px 0;border-top:1px solid #d6d3ce;width:100px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#5f5b56">' + x[0] + '</td>' +
        '<td style="padding:8px 0;border-top:1px solid #d6d3ce">' + esc_(String(x[1])) + '</td></tr>';
    }).join('') + '</table>';
  var link = ev.pagamento, paypal = ev.paypal;
  var paga = link || paypal;
  var causale = String(r.nome || '') + ' ' + String(r.cognome || '');
  var avvisoPaga = 'La prenotazione è effettiva solo dopo il pagamento' + (ev.contributo ? ' del contributo di ' + ev.contributo : '') + '.';
  var riquadroPaga = !paga ? '' :
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr>' +
    '<td style="padding:20px;border-radius:14px;background:#ffe3f0;border:3px solid #e5249a">' +
    '<p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#e5249a">&#9888; Attenzione</p>' +
    '<p style="margin:0 0 16px;font-size:20px;line-height:1.3;font-weight:700;color:#121212">' + esc_(avvisoPaga) + '</p>' +
    '<p style="margin:0 0 16px;font-size:15px;line-height:1.5;color:#121212">Finché non completi il pagamento il posto non è garantito.</p>' +
    (link ? bottone_(esc_(link), 'Paga ora' + (ev.contributo ? ' ' + esc_(ev.contributo) : '')) +
      '<p style="margin:8px 0 0;font-size:12px;line-height:1.4;color:#5f5b56;text-align:center;word-break:break-all">' +
      '<a href="' + esc_(link) + '" style="color:#5f5b56">' + esc_(link) + '</a></p>'
    : '<p style="margin:0 0 6px;font-size:15px;line-height:1.5;color:#121212">Invia ' + (ev.contributo ? '<strong>' + esc_(ev.contributo) + '</strong> ' : 'il contributo ') +
      'con PayPal all\'indirizzo:</p>' +
      '<p style="margin:0 0 12px;font-size:20px;line-height:1.3;font-weight:700;color:#121212;word-break:break-all">' + esc_(paypal) + '</p>' +
      '<p style="margin:0;font-size:15px;line-height:1.5;color:#121212">Nella causale scrivi <strong>' + esc_(causale) + '</strong>.</p>') +
    '</td></tr></table>';
  var corpo =
    kicker_(paga ? 'Prenotazione ricevuta' : 'Prenotazione confermata') +
    titolo_('Ciao ' + esc_(r.nome) + (paga ? ', manca un ultimo passo' : ', ti aspettiamo')) +
    // o.correzione (Drum Circle 11.12): la prima conferma aveva un indirizzo PayPal segnaposto
    (o.correzione ? paragrafo_('Nella prima mail di conferma l\'indirizzo PayPal era sbagliato: quello giusto è qui sotto. ' +
      'Se hai già pagato, ignora questa mail.') : '') +
    riquadroPaga +
    paragrafo_(paga ? 'Abbiamo ricevuto la tua prenotazione per <strong>' + esc_(titolo) + '</strong>.'
      : 'Il tuo posto per <strong>' + esc_(titolo) + '</strong> è prenotato.') +
    tabella +
    (ev.nota ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px"><tr>' +
      '<td style="padding:16px 20px;border-radius:14px;background:#f3f1ec;border:1px solid #d6d3ce">' +
      '<p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#e5249a">Da portare</p>' +
      '<p style="margin:0;font-size:16px;line-height:1.5;color:#121212">' + esc_(ev.nota) + '</p></td></tr></table>' : '') +
    (ev.contributo && !paga ? paragrafo_('<strong>Ti contatteremo a brevissimo con le indicazioni per il pagamento del contributo.</strong>') : '') +
    (s && s.capienza ? paragrafo_('Dopo, la serata bolla® continua: se non l\'hai ancora fatto, prenota anche il pass gratuito.') +
      bottone_(CONFIG.sito + '/?serata=' + encodeURIComponent(s.id) + '#prenota', 'Prenota il pass', true) : '') +
    nota_('Non puoi più venire? Rispondi a questa email: liberiamo il posto per qualcun altro.');
  var testo = (o.correzione ? "Nella prima mail di conferma l'indirizzo PayPal era sbagliato: quello giusto è qui sotto. Se hai già pagato, ignora questa mail.\n\n" : '') +
    (paga ? 'ATTENZIONE: ' + avvisoPaga + '\n' + (link ? 'Paga qui: ' + link
      : 'Paga con PayPal' + (ev.contributo ? ' ' + ev.contributo : '') + " all'indirizzo " + paypal + ', causale: ' + causale) + '\n\n' +
      'Ciao ' + r.nome + ', abbiamo ricevuto la tua prenotazione per ' + titolo + '.\n\n'
    : 'Ciao ' + r.nome + ', il tuo posto per ' + titolo + ' è prenotato.\n\n') +
    righe.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n') +
    (ev.nota ? '\n\nDA PORTARE: ' + ev.nota : '') +
    (ev.contributo && !paga ? '\n\nTi contatteremo a brevissimo con le indicazioni per il pagamento del contributo.' : '') +
    '\n\nNon puoi più venire? Rispondi a questa email: liberiamo il posto per qualcun altro.';
  return invia_(r.email, (o.prefisso || '') + (o.correzione ? 'Indirizzo PayPal corretto — ' : paga ? 'Prenotazione ricevuta, completa il pagamento — ' : 'Prenotazione confermata — ') + titolo +
    (quando ? ' · ' + Utilities.formatDate(ev.inizio, TZ, 'dd.MM') : ''),
    testo, layout_({ banner: 'banner-logo.jpg', anteprima: paga ? avvisoPaga : 'Il tuo posto è prenotato' + (quando ? ': ' + quando : ''), corpo: corpo,
      s: { titolo: s ? s.titolo : 'bolla®' }, newsletter: false }));
}

function avvisoPrenotazione_(ev, r, totali, elenco) {
  var titolo = ev.titolo || ev.id;
  var persone = ev.maxPersone ? Number(r.persone) : 1;
  var conOrario = (elenco || [r]).some(function (x) { return orarioPrenotazione_(x); });
  var righe = [
    ['Nome', r.nome + ' ' + r.cognome],
    ['Telefono', r.telefono]
  ].concat(r.email ? [['Email', r.email]] : []).concat([
    ['Persone', persone]
  ]).concat(conOrario ? [['Orario', orarioPrenotazione_(r) || '—']] : []).concat([
    ['Quando', Utilities.formatDate(r.creato, TZ, 'dd.MM.yyyy HH:mm')],
    ['Totale prenotazioni', totali.prenotazioni],
    ['Totale persone', totali.persone + (ev.posti ? ' su ' + ev.posti : '')]
  ]);
  var oggetto = 'Nuova prenotazione — ' + titolo + ': ' + r.nome + ' ' + r.cognome + ', ' + (persone === 1 ? '1 persona' : persone + ' persone') +
    (orarioPrenotazione_(r) ? ', ore ' + orarioPrenotazione_(r) : '');
  var tutte = (elenco || [r]).slice().sort(function (a, b) { return data_(a.creato) - data_(b.creato); }).map(function (x, i) {
    var quando = data_(x.creato);
    return { n: i + 1, nome: x.nome + ' ' + x.cognome, telefono: x.telefono, tel: x.telefono_norm, persone: ev.maxPersone ? (Number(x.persone) || 1) : 1,
      quando: quando && !isNaN(quando) ? Utilities.formatDate(quando, TZ, 'dd.MM HH:mm') : '', orario: orarioPrenotazione_(x), nuova: x === r };
  });
  var testo = oggetto + '\n\n' + righe.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n') +
    '\n\nTutte le prenotazioni (' + tutte.length + '):\n' + tutte.map(function (x) {
      return x.n + '. ' + x.nome + ' — ' + x.telefono + ' — ' + (x.persone === 1 ? '1 persona' : x.persone + ' persone') +
        (conOrario ? ' — ' + (x.orario ? 'ore ' + x.orario : 'senza orario') : '') + ' — ' + x.quando;
    }).join('\n');
  var cella = 'padding:6px 10px 6px 0;border-top:1px solid #e2dfda;vertical-align:top';
  var tabella = '<h3 style="margin:24px 0 8px;font-size:16px">Tutte le prenotazioni (' + tutte.length + ' · ' + totali.persone +
    (totali.persone === 1 ? ' persona' : ' persone') + (ev.posti ? ' su ' + ev.posti : '') + ')</h3>' +
    '<table style="border-collapse:collapse;font-size:14px;width:100%">' +
    '<tr style="color:#5f5b56;font-size:12px;text-align:left"><th style="padding:0 10px 4px 0">#</th><th style="padding:0 10px 4px 0">Nome</th>' +
    '<th style="padding:0 10px 4px 0">Telefono</th><th style="padding:0 10px 4px 0;text-align:right">Persone</th>' + (conOrario ? '<th style="padding:0 10px 4px 0">Orario</th>' : '') +
    '<th style="padding:0 0 4px 0">Quando</th></tr>' +
    tutte.map(function (x) {
      var st = cella + (x.nuova ? ';font-weight:bold' : '');
      return '<tr><td style="' + st + ';color:#5f5b56">' + x.n + '</td><td style="' + st + '">' + esc_(x.nome) + (x.nuova ? ' (nuova)' : '') + '</td>' +
        '<td style="' + st + ';white-space:nowrap"><a href="tel:' + esc_(x.tel) + '" style="color:#121212">' + esc_(x.telefono) + '</a></td>' +
        '<td style="' + st + ';text-align:right">' + x.persone + '</td>' + (conOrario ? '<td style="' + st + ';white-space:nowrap">' + esc_(x.orario || '—') + '</td>' : '') +
        '<td style="' + st + ';white-space:nowrap;color:#5f5b56">' + esc_(x.quando) + '</td></tr>';
    }).join('') + '</table>';
  var html = '<div style="font-family:Helvetica,Arial,sans-serif;max-width:620px">' +
    '<h2 style="margin:0 0 12px">bolla&reg; · ' + esc_(titolo) + '</h2>' +
    '<p style="margin:0 0 12px">Nuova prenotazione:</p>' +
    '<table style="border-collapse:collapse;font-size:15px">' + righe.map(function (x) {
      var v = x[0] === 'Telefono' ? '<a href="tel:' + esc_(r.telefono_norm) + '">' + esc_(String(x[1])) + '</a>' : esc_(String(x[1]));
      return '<tr><td style="padding:4px 16px 4px 0;color:#5f5b56">' + esc_(x[0]) + '</td><td style="padding:4px 0;font-weight:bold">' + v + '</td></tr>';
    }).join('') + '</table>' + tabella +
    '<p style="font-size:12px;color:#777;margin-top:16px">Le prenotazioni sono anche nel foglio Prenotazioni (colonna attivita = ' + esc_(ev.id) + ').</p></div>';
  var esiti = ev.avvisa.map(function (a) {
    try { return a.split('@')[0] + ' ' + invia_(a, oggetto, testo, html); }
    catch (err) { return a.split('@')[0] + ' errore: ' + String(err.message).slice(0, 80); }
  });
  accoda_('AVVISI_ESITO', Utilities.formatDate(new Date(), TZ, 'dd.MM HH:mm') + ' ' + ev.id + ' ' + esiti.join(', '));
}

// Numero italiano o internazionale: "333 123 4567", "+39 333…", "0039 333…" diventano tutti +393331234567
function telefono_(v) {
  var testo = pulisci_(v, 30);
  var cifre = testo.replace(/[\s.\-\/()]/g, '');
  if (/^00\d/.test(cifre)) cifre = '+' + cifre.slice(2);
  if (/^\d/.test(cifre)) cifre = '+39' + cifre;
  if (!/^\+\d{8,15}$/.test(cifre)) return null;
  return { testo: testo, norm: cifre };
}

/* ============================================================
   Regole
   ============================================================ */

function persona_(d, cognomeFacoltativo) {
  var nome = pulisci_(d.nome, 60);
  var cognome = pulisci_(d.cognome, 60);
  var email = String(d.email || '').trim().toLowerCase().slice(0, 120);
  if (!nome) return errore_('dati', 'Inserisci il tuo nome.');
  if (!cognome && !cognomeFacoltativo) return errore_('dati', 'Inserisci nome e cognome.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return errore_('dati', "Controlla l'indirizzo email.");
  var erroreEmail = controllaDominio_(email.split('@')[1]);
  if (erroreEmail) return erroreEmail;
  if (d.privacy !== true) return errore_('dati', 'Serve il consenso privacy.');
  var newsletter = d.newsletter === true;
  if (CONFIG.newsletterObbligatoria && !newsletter) return errore_('dati', 'Il pass gratuito è riservato agli iscritti alla newsletter di bolla®.');
  return { nome: nome, cognome: cognome, email: email, emailNorm: normEmail_(email), newsletter: newsletter };
}

// Stessa persona = stessa email normalizzata (Gmail ignora punti e +etichetta).
// Non rivela mai il codice: rimanda il link personale al vero proprietario dell'email.
function duplicato_(db, s, p) {
  var esistente = null;
  db.Pass.forEach(function (r) {
    if (r.serata === s.id && r.email_norm === p.emailNorm && passVivo_(db, r)) esistente = r;
  });
  if (!esistente) return null;
  reinvia_(db, esistente, s);
  return errore_('duplicato', 'Questa email è già registrata per la serata. Ti abbiamo rimandato il link personale: controlla la posta (anche lo spam).');
}

// Un pass "vivo" occupa la persona: confermato, oppure in attesa dentro un gruppo ancora aperto.
function passVivo_(db, r) {
  if (r.stato === 'annullato') return false;
  if (r.tipo === 'invito') return r.stato === 'confermato';
  var g = gruppo_(db, r.rif);
  if (!g) return false;
  var st = statoGruppo_(db, g);
  if (st.stato === 'completo') return r.stato === 'confermato';
  if (st.stato !== 'aperto') return false;
  return st.attivi.indexOf(r) >= 0;
}

function statoGruppo_(db, g) {
  var membri = membriGruppo_(db, g.id).filter(function (r) { return r.stato !== 'annullato'; });
  var attivi = membri.filter(function (r) { return r.stato === 'confermato' || oreDa_(r.creato) <= CONFIG.oreConferma; });
  var confermati = membri.filter(function (r) { return r.stato === 'confermato'; });
  var capo = membri.filter(function (r) { return r.chiave === g.capogruppo; })[0];
  var stato = g.stato;
  if (stato === 'aperto') {
    if (new Date() > scadenzaGruppo_(db, g)) stato = 'scaduto';
    else if (!capo || attivi.indexOf(capo) < 0) stato = 'scaduto';
  }
  return { stato: stato, membri: membri, attivi: attivi, confermati: confermati, capoConfermato: !!capo && capo.stato === 'confermato' };
}

// Pass di gruppo per id del gruppo (annullati compresi). L'indice si costruisce una volta per richiesta:
// senza, ogni gruppo scorrerebbe tutto il foglio Pass.
function membriGruppo_(db, id) {
  if (!db._membri) {
    db._membri = {};
    db.Pass.forEach(function (r) {
      if (r.tipo !== 'gruppo') return;
      (db._membri[r.rif] = db._membri[r.rif] || []).push(r);
    });
  }
  return db._membri[id] || [];
}

// I gruppi della serata si chiudono tutti alla stessa ora (chiusura_gruppi della serata, o CONFIG.chiusuraGruppi).
function scadenzaGruppi_(s) {
  return Utilities.parseDate(s.data + ' ' + s.chiusuraGruppi, TZ, 'yyyy-MM-dd HH:mm');
}

function scadenzaGruppo_(db, g) {
  var s = serata_(db, g.serata);
  return s ? scadenzaGruppi_(s) : data_(g.scadenza);
}

function erroreGruppiChiusi_(s) {
  return errore_('chiusa', 'I pass di gruppo si potevano chiedere fino alle ' + s.chiusuraGruppi + ' del giorno della serata.' +
    (s.senzaPass ? ' Senza pass: ' + s.senzaPass + '.' : ''));
}

function messaggioGruppoChiuso_(stato) {
  if (stato === 'completo') return 'Il gruppo è già completo.';
  if (stato === 'annullato') return 'Questo gruppo è stato annullato.';
  return 'Questo gruppo è scaduto prima di essere completato. Puoi crearne uno nuovo.';
}

// Posti occupati: pass su invito + gruppi completi o con capogruppo confermato (bloccano tutti i posti del gruppo)
function disponibili_(db, s) {
  var usati = 0;
  db.Pass.forEach(function (r) {
    if (r.serata === s.id && r.tipo === 'invito' && r.stato === 'confermato') usati++;
  });
  db.Gruppi.forEach(function (g) {
    if (g.serata !== s.id) return;
    var st = statoGruppo_(db, g);
    if (st.stato === 'completo' || (st.stato === 'aperto' && st.capoConfermato)) usati += CONFIG.dimensioneGruppo;
  });
  return Math.max(0, s.capienza - usati);
}

function invito_(db, token, s) {
  var inv = trova_(db.Inviti, 'token', String(token || ''));
  var nonValido = errore_('invito', 'Questo invito non è valido o è scaduto.');
  if (!inv || !vero_(inv.attivo)) return nonValido;
  // ogni invito vale per tutte le serate (richiesta dell'utente, 06.11): la colonna serata non conta più,
  // così anche i link creati per il 30.10 funzionano alle serate dopo
  if (inv.scadenza && new Date() > data_(inv.scadenza)) return nonValido;
  // il tetto vale per ogni serata: un link per tutte le serate non si esaurisce dopo la prima
  var usati = db.Pass.filter(function (r) { return r.tipo === 'invito' && r.rif === inv.token && r.serata === s.id && r.stato === 'confermato'; }).length;
  // max vuoto = nessun limite: vale solo la capienza della serata
  if (Number(inv.max) > 0 && usati >= Number(inv.max)) return errore_('invito', 'I pass di questo invito sono finiti.');
  return inv;
}

function controllaSerata_(s) {
  if (!s) return errore_('serata', 'Serata non trovata.');
  if (!serataAperta_(s)) return errore_('chiusa', 'Le prenotazioni per questa serata sono chiuse.');
  return null;
}

// Dopo chiusura_pass (o CONFIG.chiusuraPass) niente pass nuovi. La pagina non lo dice prima: chi invia il modulo legge "esauriti".
function passChiusi_(s) {
  return new Date() >= Utilities.parseDate(s.data + ' ' + s.chiusuraPass, TZ, 'yyyy-MM-dd HH:mm');
}

function errorePassChiusi_() {
  return errore_('esaurito', 'Pass esauriti. Seguici per le prossime serate.');
}

function serataAperta_(s) {
  return vero_(s.aperta) && new Date() <= fineSerata_(s);
}

function pubblicoGruppo_(db, g, chiaveMia) {
  var st = statoGruppo_(db, g);
  var capo = st.membri.filter(function (r) { return r.chiave === g.capogruppo; })[0];
  return {
    valido: true,
    id: g.id,
    link: linkGruppo_(g.id),
    stato: st.stato,
    dimensione: CONFIG.dimensioneGruppo,
    capogruppo: capo ? capo.nome : '',
    scadenza: scadenzaGruppo_(db, g).toISOString(),
    confermati: st.confermati.length,
    // solo nome + iniziale: niente email né cognomi completi
    membri: st.attivi.map(function (r) {
      return { nome: r.nome + ' ' + r.cognome.charAt(0) + '.', confermato: r.stato === 'confermato', tu: r.chiave === chiaveMia };
    })
  };
}

function nuovoPass_(db, s, p, tipo, rif, stato) {
  return {
    creato: new Date(), serata: s.id, tipo: tipo, rif: rif,
    nome: p.nome, cognome: p.cognome, email: p.email, email_norm: p.emailNorm,
    chiave: token_(24), codice: nuovoCodice_(db), stato: stato, confermato: '', checkin: '', newsletter: p.newsletter ? 'TRUE' : 'FALSE',
    fonte: p.fonte || ''
  };
}

function reinvia_(db, pass, s) {
  var cache = CacheService.getScriptCache();
  var k = 'reinvio:' + pass.chiave;
  if (cache.get(k)) return;
  cache.put(k, '1', CONFIG.minutiTraReinvii * 60);
  var g = pass.tipo === 'gruppo' ? gruppo_(db, pass.rif) : null;
  var attivo = pass.tipo === 'invito' || (!!g && statoGruppo_(db, g).stato === 'completo');
  try {
    if (attivo) emailPass_(pass, s);
    else emailConferma_(pass, s, null, false);
  } catch (err) {
    console.error('Reinvio non riuscito: ' + err);
  }
}

/* ============================================================
   Link segreti, al posto dei PIN. Si creano dal menu del foglio; crearne uno nuovo disattiva il vecchio.
   - staff:   bbbbolla.it/staff.html#k=<segreto>            (app ingresso, telefoni alla porta)
   - visuals: bbbbolla.it/live/schermo.html#k=<segreto>     (computer del proiettore)
              bbbbolla.it/live/regia.html#k=<segreto>       (chi gestisce le visuals)
   - dashboard: bbbbolla.it/dashboard.html#k=<segreto>      (numeri di pass, gruppi, prenotazioni: solo conteggi)
   Il segreto sta dopo il #: il browser non lo manda a nessun server, la pagina lo salva e lo toglie dalla barra.
   Le pagine lo mandano al backend nel campo "accesso".
   ============================================================ */

var LINK_SEGRETI = {
  staff: { prop: 'LINK_STAFF', nome: 'Link staff (app ingresso)', pagine: [['App ingresso', '/staff.html']], menu: 'Crea link segreto staff' },
  visuals: { prop: 'LINK_VISUALS', nome: 'Link visuals', pagine: [['Schermo (computer del proiettore)', '/live/schermo.html'], ['Regia (chi gestisce le visuals)', '/live/regia.html']], menu: 'Crea link segreto visuals' },
  dashboard: { prop: 'LINK_DASHBOARD', nome: 'Link dashboard', pagine: [['Dashboard (numeri delle serate)', '/dashboard.html']], menu: 'Crea link segreto dashboard' }
};

function creaLinkStaffDaMenu() { creaLinkDaMenu_('staff'); }

// Pagina di stato del backend: link …/exec?k=<segreto>. Nelle proprietà resta solo l'impronta SHA-256 del segreto.
function accessoStato_(k) {
  var impronta = PropertiesService.getScriptProperties().getProperty('LINK_STATO_SHA');
  return !!impronta && !!k && String(k).length >= 24 && hashChiave_(String(k)) === impronta;
}

function creaLinkStatoDaMenu() {
  var ui = SpreadsheetApp.getUi();
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('LINK_STATO_SHA')) {
    var r = ui.alert('Link pagina di stato', 'Esiste già un link. Crearne uno nuovo disattiva quello vecchio. Continuo?', ui.ButtonSet.YES_NO);
    if (r !== ui.Button.YES) return;
  }
  var segreto = token_(32);
  props.setProperty('LINK_STATO_SHA', hashChiave_(segreto));
  // stesso indirizzo di apiUrl in js/config.js (deployment-id.txt)
  var url = 'https://script.google.com/macros/s/AKfycbzEckzChK4ZcFHJ7wOjREzUTepDHg8QxMismXJwFMElQ1BRL8c74Ltsrsx2YinHvO5v4w/exec?k=' + segreto;
  var html = '<div style="font-family:Helvetica,Arial,sans-serif"><p style="margin:0 0 4px;font-weight:600">Pagina di stato del backend</p>' +
    '<input readonly value="' + esc_(url) + '" onclick="this.select()" style="width:100%;padding:8px;font:13px monospace;box-sizing:border-box">' +
    '<p style="margin-top:16px;color:#555;font-size:13px">Clicca il link per selezionarlo e copialo. Chi lo ha vede la pagina di stato.</p></div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(200), 'Link pagina di stato');
}
function creaLinkVisualsDaMenu() { creaLinkDaMenu_('visuals'); }
function creaLinkDashboardDaMenu() { creaLinkDaMenu_('dashboard'); }

function creaLinkDaMenu_(tipo) {
  var t = LINK_SEGRETI[tipo];
  var ui = SpreadsheetApp.getUi();
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty(t.prop)) {
    var r = ui.alert(t.nome, 'Esiste già un link. Crearne uno nuovo disattiva quello vecchio su tutti i dispositivi. Continuo?', ui.ButtonSet.YES_NO);
    if (r !== ui.Button.YES) return;
  }
  var segreto = token_(32);
  props.setProperty(t.prop, segreto);
  // finestra con i link da copiare (il testo di ui.alert non si seleziona bene)
  var righe = t.pagine.map(function (p) {
    var url = CONFIG.sito + p[1] + '#k=' + segreto;
    return '<p style="margin:14px 0 4px;font-weight:600">' + esc_(p[0]) + '</p>' +
      '<input readonly value="' + esc_(url) + '" onclick="this.select()" style="width:100%;padding:8px;font:13px monospace;box-sizing:border-box">';
  }).join('');
  var html = '<div style="font-family:Helvetica,Arial,sans-serif">' + righe +
    '<p style="margin-top:16px;color:#555;font-size:13px">Clicca un link per selezionarlo e copialo. Mandalo solo a chi deve usarlo: ' +
    'chi lo ha può entrare. Per disattivarlo crea un link nuovo dal menu.</p></div>';
  ui.showModalDialog(HtmlService.createHtmlOutput(html).setWidth(560).setHeight(140 + 70 * t.pagine.length), t.nome);
}

// segreto sbagliato: risposta rallentata, e comunque 32 caratteri casuali non si indovinano
function controllaAccesso_(tipo, accesso) {
  var t = LINK_SEGRETI[tipo];
  var giusto = PropertiesService.getScriptProperties().getProperty(t.prop);
  if (!giusto) return errore_('accesso', 'Link non ancora creato: nel foglio usa il menu bolla® → ' + t.menu + '.');
  if (String(accesso || '') !== giusto) {
    Utilities.sleep(1000);
    return errore_('accesso', 'Link non valido o sostituito: chiedi il link nuovo.');
  }
  return null;
}

/* ============================================================
   Dashboard (bbbbolla.it/dashboard.html, link segreto dashboard): i numeri di una serata e l'andamento delle serate.
   Solo conteggi: niente nomi, email o telefoni, così un link finito in giro non espone dati personali.
   Legge anche i fogli "Archivio …", per le serate passate. Risposta in cache 30 secondi per serata.
   ============================================================ */

// Righe del foglio più quelle del suo archivio (se c'è): le serate passate stanno lì
function conArchivio_(ss, nome) {
  var righe = [];
  [nome, 'Archivio ' + nome].forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (sh && sh.getLastRow() > 1) righe = righe.concat(leggiFoglio_(sh, nome, false));
  });
  return righe;
}

function azioneDashboard_(d) {
  var no = controllaAccesso_('dashboard', d.accesso);
  if (no) return no;
  var cache = CacheService.getScriptCache();
  var k = 'dash:' + String(d.serata || '');
  var pronta = !d.fresco && cache.get(k);
  if (pronta) return JSON.parse(pronta);
  var out = datiDashboard_(d.serata);
  var testo = JSON.stringify(out);
  if (testo.length < 90000) cache.put(k, testo, 30);
  return out;
}

function datiDashboard_(idSerata) {
  var ss = SpreadsheetApp.getActive();
  var db = carica_(['Serate', FOGLIO_ATTIVITA, 'Inviti', 'Contatti']);
  ['Pass', 'Gruppi', 'Attesa', 'Prenotazioni'].forEach(function (n) { db[n] = conArchivio_(ss, n); });
  var serate = db.Serate.map(function (r) { return serata_(db, r.id); }).filter(Boolean)
    .sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
  var s = serata_(db, idSerata) || prossimaSerata_(db);
  if (!s) return errore_('serata', 'Nessuna serata nel foglio.');

  var giornoOra = function (v, f) { var x = data_(v); return x && !isNaN(x) ? Utilities.formatDate(x, TZ, f) : ''; };
  var gruppiDi = function (id) { return db.Gruppi.filter(function (g) { return g.serata === id && g.stato !== 'annullato'; }); };
  var contaGruppi = function (id) {
    var c = { completo: 0, aperto: 0, scaduto: 0 };
    gruppiDi(id).forEach(function (g) { var st = statoGruppo_(db, g).stato; c[st] = (c[st] || 0) + 1; });
    return c;
  };

  // la serata scelta
  var tutti = db.Pass.filter(function (r) { return r.serata === s.id; });
  var pass = tutti.filter(function (r) { return r.stato !== 'annullato'; });
  var validi = pass.filter(function (r) { return passAttivo_(db, r); });
  var conta = function (righe, f) { return righe.filter(f).length; };
  var esterni = function (r) { return r.rif === 'qr-esterni'; };

  // gruppi aperti: quanti hanno confermato su quanti posti
  var aperti = [];
  gruppiDi(s.id).forEach(function (g) {
    var st = statoGruppo_(db, g);
    if (st.stato === 'aperto') aperti.push({ membri: st.attivi.length, confermati: st.confermati.length });
  });
  aperti.sort(function (a, b) { return b.confermati - a.confermati || b.membri - a.membri; });

  // pass chiesti giorno per giorno (annullati esclusi, QR esterni a parte)
  var perGiorno = {};
  pass.forEach(function (r) {
    if (esterni(r)) return;
    var g = giornoOra(r.creato, 'yyyy-MM-dd');
    if (!g) return;
    var x = perGiorno[g] = perGiorno[g] || { giorno: g, invito: 0, gruppo: 0 };
    x[r.tipo === 'invito' ? 'invito' : 'gruppo']++;
  });
  var andamento = Object.keys(perGiorno).sort().map(function (g) { return perGiorno[g]; });

  // ingressi ogni 15 minuti
  var perQuarto = {};
  pass.forEach(function (r) {
    var x = data_(r.checkin);
    if (!r.checkin || !x || isNaN(x)) return;
    var q = new Date(Math.floor(x.getTime() / 900000) * 900000);
    var kq = Utilities.formatDate(q, TZ, 'yyyy-MM-dd HH:mm');
    perQuarto[kq] = (perQuarto[kq] || 0) + 1;
  });
  var ingressi = Object.keys(perQuarto).sort().map(function (kq) { return { ora: kq.slice(11), n: perQuarto[kq] }; });

  // pass per link invito (etichetta del foglio Inviti)
  var etichette = {};
  db.Inviti.forEach(function (i) { etichette[i.token] = i.etichetta || 'Invito senza nome'; });
  var perInvito = {};
  validi.forEach(function (r) {
    if (r.tipo !== 'invito') return;
    var nome = esterni(r) ? 'QR di un\'altra biglietteria' : r.rif === RIF_SINGOLO ? 'Pass singolo dal sito' : etichette[r.rif] || 'Invito senza nome';
    perInvito[nome] = (perInvito[nome] || 0) + 1;
  });
  var inviti = Object.keys(perInvito).map(function (n) { return { nome: n, pass: perInvito[n] }; })
    .sort(function (a, b) { return b.pass - a.pass; });

  // attività con prenotazione della serata
  var eventi = attivitaConPrenotazione_(db, s.id).map(function (ev) {
    var righe = prenotazioniDi_(db, ev);
    var persone = 0;
    righe.forEach(function (r) { persone += Number(r.persone) || 1; });
    var ultima = righe.reduce(function (m, r) { var x = data_(r.creato); return x && x > m ? x : m; }, null);
    return { id: ev.id, tipo: ev.tipo, titolo: ev.titolo || ev.id, inizio: ev.inizio && !isNaN(ev.inizio) ? Utilities.formatDate(ev.inizio, TZ, 'HH:mm') : '',
      posti: ev.posti, prenotazioni: righe.length, persone: persone, aperto: eventoAperto_(ev),
      ultima: ultima ? Utilities.formatDate(ultima, TZ, 'dd.MM HH:mm') : '' };
  });

  var gruppi = contaGruppi(s.id);
  var newsletter = conta(db.Contatti, function (c) { return vero_(c.newsletter); });

  // da dove arrivano pass e prenotazioni (colonna fonte, dal 07.12.2026) e visite del sito nelle due settimane prima
  var perFonte = function (righe, peso) {
    var c = {};
    righe.forEach(function (r) { var f = r.fonte || 'non tracciato'; c[f] = (c[f] || 0) + (peso ? peso(r) : 1); });
    return Object.keys(c).map(function (f) { return { fonte: f, n: c[f] }; }).sort(function (a, b) { return b.n - a.n; });
  };
  var prenotazioniSerata = [];
  attivitaConPrenotazione_(db, s.id).forEach(function (ev) { prenotazioniSerata = prenotazioniSerata.concat(prenotazioniDi_(db, ev)); });
  var dal = spostaGiorno_(s.data, -13);
  var visiteRighe = carica_(['Visite']).Visite.filter(function (r) { return r.giorno >= dal && r.giorno <= s.data; });
  var visiteGiorni = {};
  for (var gv = dal; gv <= s.data; gv = spostaGiorno_(gv, 1)) visiteGiorni[gv] = 0;
  visiteRighe.forEach(function (r) { visiteGiorni[r.giorno] += Number(r.visite) || 0; });
  var sommaPer = function (campo) {
    var c = {};
    visiteRighe.forEach(function (r) { c[r[campo]] = (c[r[campo]] || 0) + (Number(r.visite) || 0); });
    return Object.keys(c).map(function (k) { return { nome: k, n: c[k] }; }).sort(function (a, b) { return b.n - a.n; });
  };
  var provenienza = {
    pass: perFonte(validi.filter(function (r) { return !esterni(r); })),
    prenotazioni: perFonte(prenotazioniSerata, function (r) { return Number(r.persone) || 1; }),
    visite: {
      dal: dal,
      totale: visiteRighe.reduce(function (a, r) { return a + (Number(r.visite) || 0); }, 0),
      giorni: Object.keys(visiteGiorni).map(function (k) { return { giorno: k, n: visiteGiorni[k] }; }),
      fonti: sommaPer('fonte'),
      pagine: sommaPer('pagina')
    }
  };

  // tutte le serate, per confrontarle
  var storico = serate.slice().reverse().map(function (x) {
    var p = db.Pass.filter(function (r) { return r.serata === x.id && r.stato !== 'annullato'; });
    var v = p.filter(function (r) { return passAttivo_(db, r); });
    var pren = 0;
    attivitaConPrenotazione_(db, x.id).forEach(function (ev) {
      prenotazioniDi_(db, ev).forEach(function (r) { pren += Number(r.persone) || 1; });
    });
    return { id: x.id, data: x.data, titolo: x.titolo, validi: v.length, entrati: conta(p, function (r) { return !!r.checkin; }),
      gruppi: contaGruppi(x.id).completo, prenotati: pren, nuoviContatti: conta(db.Contatti, function (c) { return c.prima === x.id; }) };
  });

  return {
    ok: true,
    aggiornato: new Date().toISOString(),
    serate: serate.map(function (x) { return { id: x.id, data: x.data, titolo: x.titolo }; }),
    serata: { id: s.id, titolo: s.titolo, data: s.data, capienza: s.capienza, chiusuraPass: s.chiusuraPass, chiusuraGruppi: s.chiusuraGruppi,
      oggi: s.data === oggi_(), passata: s.data < oggi_() },
    pass: {
      validi: validi.length,
      invito: conta(validi, function (r) { return r.tipo === 'invito' && !esterni(r); }),
      esterni: conta(validi, esterni),
      gruppo: conta(validi, function (r) { return r.tipo === 'gruppo'; }),
      inAttesaDelGruppo: conta(pass, function (r) { return r.stato === 'confermato' && !passAttivo_(db, r); }),
      daConfermare: conta(pass, function (r) { return r.stato === 'da_confermare'; }),
      annullati: conta(tutti, function (r) { return r.stato === 'annullato'; }),
      entrati: conta(pass, function (r) { return !!r.checkin; }),
      newsletter: conta(validi, function (r) { return vero_(r.newsletter); })
    },
    gruppi: { completi: gruppi.completo, aperti: gruppi.aperto, scaduti: gruppi.scaduto, dimensione: CONFIG.dimensioneGruppo, inCorso: aperti },
    attesa: conta(db.Attesa, function (r) { return r.serata === s.id; }),
    eventi: eventi,
    andamento: andamento,
    ingressi: ingressi,
    inviti: inviti,
    contatti: { totale: db.Contatti.length, newsletter: newsletter, nuovi: conta(db.Contatti, function (c) { return c.prima === s.id; }) },
    provenienza: provenienza,
    storico: storico
  };
}

/* ============================================================
   Visuals: schermo (proiettore) e regia (chi gestisce le visuals), pagine live/schermo.html e live/regia.html,
   aperte dal link segreto visuals. La regia salva le impostazioni, lo schermo le legge e manda indietro
   il suo stato (audio, tipo di visuals) che la regia mostra.
   Il pubblico non invia più nulla (QR, chat ed emozioni tolti il 07.12.2026 su richiesta dell'utente: non si usavano).
   ============================================================ */

// Lo schermo chiede le impostazioni della regia e manda il suo stato.
function azioneLiveFeed_(d) {
  var e = controllaAccesso_('visuals', d.accesso);
  if (e) return e;
  if (d.stato) {
    var stato = JSON.stringify(d.stato);
    if (stato.length < 8000) CacheService.getScriptCache().put('live:schermo', JSON.stringify({ t: Date.now(), stato: d.stato }), 120);
  }
  return { ok: true, regia: leggiRegia_() };
}

// Regia: legge impostazioni e stato dello schermo e, se manda "regia", la salva.
// Vince la versione più recente (rev = ora in cui la regia l'ha cambiata).
function azioneLiveRegia_(d) {
  var e = controllaAccesso_('visuals', d.accesso);
  if (e) return e;
  if (d.regia && typeof d.regia === 'object') {
    var testo = JSON.stringify(d.regia);
    if (testo.length > 9000) return errore_('dati', 'Impostazioni troppo grandi.');
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var attuale = leggiRegia_();
      if (!attuale || Number(d.regia.rev) > Number(attuale.rev)) {
        CacheService.getScriptCache().put('live:regia', testo, 21600);
        PropertiesService.getScriptProperties().setProperty('LIVE_REGIA', testo);
      }
    } finally {
      lock.releaseLock();
    }
  }
  var schermo = CacheService.getScriptCache().get('live:schermo');
  return {
    ok: true,
    regia: leggiRegia_(),
    schermo: schermo ? JSON.parse(schermo) : null,
    ora: Date.now()
  };
}

function leggiRegia_() {
  var testo = CacheService.getScriptCache().get('live:regia') || PropertiesService.getScriptProperties().getProperty('LIVE_REGIA');
  return testo ? JSON.parse(testo) : null;
}

/* ============================================================
   Visite e provenienza (richiesta dell'utente, 07.12.2026: "sapere da dove arriva ogni pass")
   - Ogni pagina pubblica del sito manda una volta per scheda l'azione "visita" con pagina e fonte.
     Fonte = parametro ?da= del link (bio, storia, sponsorizzata, newsletter…) oppure, senza parametro,
     l'app o il sito da cui si arriva (instagram, facebook, google, altro-sito) o "diretto".
   - Niente cookie, niente IP, niente dati personali: solo il conteggio per giorno, pagina e fonte.
     I conteggi stanno in cache e la sveglia li somma ogni 5 minuti nel foglio Visite.
   - La stessa fonte va con il modulo: colonna "fonte" nei fogli Pass e Prenotazioni.
   ============================================================ */

function fonte_(v) {
  return String(v || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
}

function azioneVisita_(d) {
  var pagina = String(d.pagina || '').toLowerCase().replace(/[^a-z0-9:_.-]/g, '').slice(0, 60);
  if (!pagina) return errore_('dati', 'Pagina mancante.');
  var fonte = fonte_(d.fonte) || 'diretto';
  var cache = CacheService.getScriptCache();
  // lock dell'utente proprietario: separato da quello dello script, una visita non rallenta mai un pass
  var lock = LockService.getUserLock();
  if (!lock.tryLock(3000)) return { ok: true };
  try {
    var kMin = 'visite:min:' + Math.floor(Date.now() / 60000);
    var n = Number(cache.get(kMin) || 0);
    if (n >= CONFIG.visiteMaxAlMinuto) return { ok: true };
    cache.put(kMin, String(n + 1), 120);
    var buf = JSON.parse(cache.get('visite:buffer') || '{}');
    var k = oggi_() + '|' + pagina + '|' + fonte;
    buf[k] = (buf[k] || 0) + 1;
    cache.put('visite:buffer', JSON.stringify(buf), 21600);
  } finally {
    lock.releaseLock();
  }
  return { ok: true };
}

// Dalla sveglia: somma nel foglio Visite i conteggi arrivati dall'ultimo giro. Se il foglio non si scrive,
// i conteggi tornano in cache e si riprova al giro dopo.
function salvaVisite_() {
  var cache = CacheService.getScriptCache();
  if (!cache.get('visite:buffer')) return;
  var lock = LockService.getUserLock();
  if (!lock.tryLock(5000)) return;
  var buf;
  try {
    buf = JSON.parse(cache.get('visite:buffer') || '{}');
    cache.remove('visite:buffer');
  } finally {
    lock.releaseLock();
  }
  var chiavi = Object.keys(buf);
  if (!chiavi.length) return;
  try {
    var indice = {};
    carica_(['Visite']).Visite.forEach(function (r) { indice[r.giorno + '|' + r.pagina + '|' + r.fonte] = r; });
    chiavi.forEach(function (k) {
      var r = indice[k];
      if (r) aggiorna_(null, r, { visite: (Number(r.visite) || 0) + buf[k] });
      else {
        var p = k.split('|');
        appendi_('Visite', { giorno: p[0], pagina: p[1], fonte: p[2], visite: buf[k] });
      }
      delete buf[k];
    });
  } catch (err) {
    console.error('Visite non salvate: ' + err);
    if (!Object.keys(buf).length) return;
    if (!lock.tryLock(5000)) return;
    try {
      var nuovo = JSON.parse(cache.get('visite:buffer') || '{}');
      Object.keys(buf).forEach(function (k) { nuovo[k] = (nuovo[k] || 0) + buf[k]; });
      cache.put('visite:buffer', JSON.stringify(nuovo), 21600);
    } finally {
      lock.releaseLock();
    }
  }
}

/* ============================================================
   Staff: verifica dei QR all'ingresso (pagina bbbbolla.it/staff.html, aperta dal link segreto staff)
   ============================================================ */

// Un pass fa entrare se: confermato, non annullato e (su invito, oppure gruppo completo)
function passAttivo_(db, r) {
  if (r.stato !== 'confermato') return false;
  if (r.tipo === 'invito') return true;
  var g = gruppo_(db, r.rif);
  return !!g && g.stato === 'completo';
}

// QR di un'altra biglietteria: 26 caratteri in base32 di Crockford, salvati in minuscolo nella colonna "chiave"
var QR_ESTERNO = /^[0-9a-hjkmnp-tv-z]{26}$/;

// Ogni QR diventa un pass su invito confermato, senza email: conta nella capienza e compare nella lista staff.
// Nome "QR esterno" e cognome = primi 6 caratteri, per cercarlo a mano nell'app se il QR non si legge.
function aggiungiQrEsterni_(serata, codici) {
  var db = carica_(['Pass']);
  var aggiunti = 0, gia = 0, scartati = 0;
  codici.forEach(function (q) {
    var chiave = String(q).trim().toLowerCase();
    if (!QR_ESTERNO.test(chiave)) { scartati++; return; }
    if (trova_(db.Pass, 'chiave', chiave)) { gia++; return; }
    var r = { creato: new Date(), serata: serata, tipo: 'invito', rif: 'qr-esterni', nome: 'QR esterno', cognome: chiave.slice(0, 6).toUpperCase(),
      email: '', email_norm: '', chiave: chiave, codice: nuovoCodice_(db), stato: 'confermato', confermato: new Date(), checkin: '', newsletter: 'FALSE', checkin_da: '' };
    appendi_('Pass', r);
    db.Pass.push(r);
    aggiunti++;
  });
  PropertiesService.getScriptProperties().setProperty('QR_ESTERNI_ESITO', new Date().toISOString().slice(0, 16) + ' aggiunti ' + aggiunti +
    (gia ? ', già presenti ' + gia : '') + (scartati ? ', scartati ' + scartati : ''));
}

function hashChiave_(chiave) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, chiave).map(function (b) {
    return ('0' + ((b + 256) % 256).toString(16)).slice(-2);
  }).join('');
}

function quandoEntrato_(r) {
  if (!r.checkin) return null;
  return r.checkin instanceof Date ? r.checkin.toISOString() : String(r.checkin);
}

// Lista dei pass attivi della serata. Al posto della chiave c'è il suo hash: il telefono riconosce
// subito il QR scansionato, ma se lo perdi nessuno può ricavarne i QR.
// Ogni telefono alla porta la chiede ogni minuto: la risposta resta in cache 20 secondi (svuotata a ogni ingresso).
function azioneStaffLista_(d) {
  var no = controllaAccesso_('staff', d.accesso);
  if (no) return no;
  var cache = CacheService.getScriptCache();
  var k = 'staff:' + String(d.serata || '');
  var pronta = cache.get(k);
  if (pronta) return JSON.parse(pronta);
  var db = carica_(['Serate', 'Pass', 'Gruppi']);
  var s = serata_(db, d.serata);
  if (!s) return errore_('serata', 'Serata non trovata.');
  var pass = db.Pass.filter(function (r) { return r.serata === s.id && passAttivo_(db, r); }).map(function (r) {
    return { h: hashChiave_(r.chiave), nome: r.nome, cognome: r.cognome, codice: r.codice, tipo: r.tipo, gruppo: r.tipo === 'gruppo' ? r.rif : '', dentro: quandoEntrato_(r) };
  });
  var out = { ok: true, serata: { id: s.id, titolo: s.titolo, capienza: s.capienza }, pass: pass, aggiornato: new Date().toISOString() };
  var testo = JSON.stringify(out);
  if (testo.length < 90000) cache.put(k, testo, 20); // una voce di cache tiene al massimo 100 KB
  return out;
}

function azioneStaffCheckin_(d) {
  var no = controllaAccesso_('staff', d.accesso);
  if (no) return no;
  return conLock_(function () {
    var db = carica_(['Pass', 'Gruppi']);
    var chiave = String(d.chiave || '').trim().toLowerCase();
    var codice = String(d.codice || '').trim().toUpperCase();
    var r = /^[a-f0-9]{24}$/.test(chiave) || QR_ESTERNO.test(chiave) ? trova_(db.Pass, 'chiave', chiave)
      : /^BOL-[A-Z0-9]{5}$/.test(codice) ? trova_(db.Pass, 'codice', codice) : null;
    if (!r) return { ok: true, esito: 'sconosciuto' };
    var info = { nome: r.nome, cognome: r.cognome, codice: r.codice, tipo: r.tipo, serata: r.serata };
    if (r.serata !== String(d.serata)) return { ok: true, esito: 'altra_serata', pass: info };
    if (r.stato === 'annullato') return { ok: true, esito: 'annullato', pass: info };
    if (!passAttivo_(db, r)) return { ok: true, esito: 'non_attivo', pass: info };
    var gia = quandoEntrato_(r);
    var da = gia ? r.checkin_da : pulisci_(d.dispositivo, 24);
    if (!gia) aggiorna_(db.Pass, r, { checkin: new Date(), checkin_da: da });
    var gruppo = r.tipo === 'gruppo' ? db.Pass.filter(function (m) { return m.rif === r.rif && m.tipo === 'gruppo' && passAttivo_(db, m); }).map(function (m) {
      return { nome: m.nome + ' ' + m.cognome, dentro: !!quandoEntrato_(m), tu: m === r };
    }) : null;
    return { ok: true, esito: gia ? 'gia_entrato' : 'entrato', quando: gia, da: da || '', pass: info, gruppo: gruppo };
  });
}

/* ============================================================
   Anti-bot
   ============================================================ */

// Il server firma l'ora in cui consegna il modulo (azione "stato").
// All'invio verifica firma ed età: un bot deve chiedere un modulo nuovo e aspettare ogni volta.
function tokenModulo_() {
  var base = Date.now() + '.' + token_(8); // parte casuale: moduli diversi anche nello stesso millisecondo
  return base + '.' + firma_(base);
}

function controllaModulo_(tok) {
  var parti = String(tok || '').split('.');
  if (parti.length !== 3 || firma_(parti[0] + '.' + parti[1]) !== parti[2]) return errore_('modulo', 'Sessione non valida. Ricarica la pagina e riprova.');
  var secondi = (Date.now() - Number(parti[0])) / 1000;
  if (secondi < CONFIG.secondiMinimiModulo) return errore_('veloce', 'Hai fatto prestissimo! Ricontrolla i dati e invia di nuovo tra qualche secondo.');
  if (secondi > CONFIG.oreValiditaModulo * 3600) return errore_('modulo', 'La pagina è aperta da troppo tempo. Ricaricala e riprova.');
  if (CacheService.getScriptCache().get('modulo:' + parti[2])) return errore_('modulo', 'Questo modulo è già stato inviato. Ricarica la pagina per una nuova registrazione.');
  return null;
}

function segnaModuloUsato_(tok) {
  var firma = String(tok).split('.')[2];
  CacheService.getScriptCache().put('modulo:' + firma, '1', Math.min(21600, CONFIG.oreValiditaModulo * 3600));
}

function firma_(testo) {
  var props = PropertiesService.getScriptProperties();
  var segreto = props.getProperty('SEGRETO');
  if (!segreto) {
    segreto = token_(64);
    props.setProperty('SEGRETO', segreto);
  }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(testo, segreto)).replace(/=+$/, '').slice(0, 22);
}

function chiaveMinuto_() {
  return 'registrazioni:' + Math.floor(Date.now() / 60000);
}

function tettoRaggiunto_() {
  return Number(CacheService.getScriptCache().get(chiaveMinuto_()) || 0) >= CONFIG.maxRegistrazioniAlMinuto;
}

function contaRegistrazione_() {
  var cache = CacheService.getScriptCache();
  var k = chiaveMinuto_();
  cache.put(k, String(Number(cache.get(k) || 0) + 1), 120);
}

/* ============================================================
   Email temporanee e domini inesistenti
   ============================================================ */

function controllaDominio_(dominio) {
  if (DOMINI_NOTI.indexOf(dominio) >= 0) return null;
  var lista = dominiUsaEGetta_();
  var parti = dominio.split('.');
  // controlla anche i sottodomini: x.mailinator.com
  for (var i = 0; i < parti.length - 1; i++) {
    if (lista[parti.slice(i).join('.')]) return errore_('dati', 'Le email temporanee non sono accettate: usa la tua email personale.');
  }
  if (CONFIG.controlloDominio && !dominioRiceveEmail_(dominio)) return errore_('dati', 'Il dominio dell\'email (' + dominio + ') non riceve posta. Controlla di averla scritta bene.');
  return null;
}

// Lista scaricata al massimo ogni 6 ore e tenuta in cache (a pezzi: max 100 KB per voce)
function dominiUsaEGetta_() {
  var cache = CacheService.getScriptCache();
  var testo = null;
  var n = Number(cache.get('usaegetta:n') || 0);
  if (n) {
    var pezzi = cache.getAll(Array.apply(null, Array(n)).map(function (_, i) { return 'usaegetta:' + i; }));
    testo = '';
    for (var i = 0; i < n; i++) {
      if (pezzi['usaegetta:' + i] == null) { testo = null; break; }
      testo += pezzi['usaegetta:' + i];
    }
  }
  if (testo == null) {
    try {
      var r = UrlFetchApp.fetch(CONFIG.listaUsaEGetta, { muteHttpExceptions: true });
      if (r.getResponseCode() === 200) {
        testo = r.getContentText();
        var voci = {};
        var k = 0;
        for (var j = 0; j < testo.length; j += 90000) voci['usaegetta:' + (k++)] = testo.slice(j, j + 90000);
        voci['usaegetta:n'] = String(k);
        cache.putAll(voci, 21600);
      }
    } catch (err) {
      console.error('Lista email temporanee non scaricata: ' + err);
    }
  }
  var set = {};
  DOMINI_USA_E_GETTA.forEach(function (x) { set[x] = true; });
  if (testo) testo.split('\n').forEach(function (x) { x = x.trim().toLowerCase(); if (x && x.charAt(0) !== '#') set[x] = true; });
  return set;
}

// Chiede a Google DNS se il dominio ha un record MX (o almeno A). In caso di errore di rete lascia passare.
function dominioRiceveEmail_(dominio) {
  var cache = CacheService.getScriptCache();
  var k = 'dns:' + dominio;
  var noto = cache.get(k);
  if (noto) return noto === 'si';
  var esito = true;
  try {
    var mx = JSON.parse(UrlFetchApp.fetch('https://dns.google/resolve?type=MX&name=' + encodeURIComponent(dominio), { muteHttpExceptions: true }).getContentText());
    if (mx.Status === 3) esito = false; // NXDOMAIN: il dominio non esiste
    else if (mx.Status === 0 && !(mx.Answer || []).some(function (a) { return a.type === 15; })) {
      var a = JSON.parse(UrlFetchApp.fetch('https://dns.google/resolve?type=A&name=' + encodeURIComponent(dominio), { muteHttpExceptions: true }).getContentText());
      esito = (a.Answer || []).some(function (x) { return x.type === 1; });
    }
  } catch (err) {
    console.error('Controllo DNS non riuscito per ' + dominio + ': ' + err);
    return true;
  }
  cache.put(k, esito ? 'si' : 'no', 21600);
  return esito;
}

/* ============================================================
   Email
   ============================================================ */

function emailConferma_(pass, s, g, capogruppo) {
  var data = dataBreve_(s);
  var link = linkPass_(pass.chiave);
  var dim = CONFIG.dimensioneGruppo;
  var corpo =
    kicker_('Un ultimo passo') +
    titolo_('Ciao ' + esc_(pass.nome) + ', conferma la tua email') +
    paragrafo_('Apri il tuo link personale: così sappiamo che l\'indirizzo è tuo e il tuo posto nel gruppo è confermato.') +
    bottone_(link, 'Conferma la mia email') +
    riquadro_(
      '<p style="margin:0 0 6px;font-size:15px;font-weight:700">Come funziona il pass di gruppo</p>' +
      '<p style="margin:0;font-size:14px;line-height:1.5">Il pass è per gruppi da ' + dim + '. Si attiva solo quando <strong>tutti e ' + dim + '</strong> hanno confermato la propria email: ' +
      'allora ognuno riceve il suo QR. Se il gruppo non si completa entro le ' + s.chiusuraGruppi + ' del ' + data + ', <strong>nessuno riceve il pass</strong>.</p>') +
    (capogruppo && g ?
      '<p style="margin:24px 0 8px;font-size:15px;font-weight:700">Manda questo link ai tuoi ' + (dim - 1) + ' amici</p>' +
      '<p style="margin:0 0 12px;padding:12px 14px;border:1.5px dashed #121212;border-radius:12px;background:#ffffff;font-size:14px;word-break:break-all">' +
        '<a href="' + linkGruppo_(g.id) + '" style="color:#121212">' + linkGruppo_(g.id) + '</a></p>' +
      bottone_('https://wa.me/?text=' + encodeURIComponent('Entra nel mio gruppo per il pass gratuito di bolla® (' + data + '): ' + linkGruppo_(g.id)), 'Invia su WhatsApp', true) : '') +
    nota_('Hai ' + CONFIG.oreConferma + ' ore per confermare: dopo, il tuo posto nel gruppo può essere preso da qualcun altro.');
  invia_(pass.email, 'Conferma il tuo posto — bolla® ' + data,
    'Ciao ' + pass.nome + ', conferma la tua email aprendo questo link: ' + link +
      '. Il pass si attiva solo quando tutti e ' + dim + ' i membri del gruppo hanno confermato.',
    layout_({ banner: 'banner-logo.jpg', anteprima: 'Conferma la tua email per il pass di gruppo', corpo: corpo, s: s, newsletter: vero_(pass.newsletter) }), null);
}

// Stato dell'account Brevo e ultimi eventi (richiesta, consegna, blocco, rimbalzo…) di alcuni indirizzi separati da virgola,
// salvati senza gli indirizzi (indirizzo 1, 2…) per la pagina di stato.
function eventiBrevo_(emails) {
  var opz = { headers: { 'api-key': chiaveBrevo_(), accept: 'application/json' }, muteHttpExceptions: true };
  var parti = [];
  var acc = UrlFetchApp.fetch('https://api.brevo.com/v3/account', opz);
  if (acc.getResponseCode() !== 200) parti.push('account: errore ' + acc.getResponseCode() + ' ' + acc.getContentText().slice(0, 200));
  else parti.push('account: ' + (JSON.parse(acc.getContentText()).plan || []).map(function (p) {
    return p.type + ' crediti ' + p.credits + (p.creditsType ? ' ' + p.creditsType : '') + (p.endDate ? ' fino al ' + p.endDate : '');
  }).join(', '));
  String(emails).split(',').forEach(function (email, i) {
    var r = UrlFetchApp.fetch('https://api.brevo.com/v3/smtp/statistics/events?limit=8&sort=desc&email=' + encodeURIComponent(email.trim()), opz);
    var testo;
    if (r.getResponseCode() !== 200) testo = 'errore ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 200);
    else testo = (JSON.parse(r.getContentText()).events || []).map(function (e) {
      return String(e.date).slice(5, 16) + ' ' + e.event + (e.reason ? ' (' + String(e.reason).slice(0, 80) + ')' : '') + ' «' + String(e.subject || '').slice(0, 25) + '»';
    }).join(' · ') || 'nessun evento';
    parti.push('indirizzo ' + (i + 1) + ': ' + testo);
  });
  PropertiesService.getScriptProperties().setProperty('EVENTI_BREVO', new Date().toISOString().slice(0, 16) + ' ' + parti.join(' ¦ '));
}

// Esito di un invio in Brevo, contato sugli eventi con quell'oggetto (le prove "[Prova] …" non contano):
// per ogni tipo di evento quanti indirizzi diversi, più i motivi di rimbalzi e blocchi. Solo numeri, niente indirizzi.
function verificaMailBrevo_(chiave, oggetto, dal, al) {
  var opz = { headers: { 'api-key': chiaveBrevo_(), accept: 'application/json' }, muteHttpExceptions: true };
  var tipi = ['requests', 'delivered', 'deferred', 'softBounces', 'hardBounces', 'blocked', 'invalid', 'spam', 'unsubscribed', 'opened', 'clicks'];
  var motivi = {};
  var parti = tipi.map(function (tipo) {
    var indirizzi = {}, offset = 0, pagina;
    do {
      var r = UrlFetchApp.fetch('https://api.brevo.com/v3/smtp/statistics/events?limit=2500&offset=' + offset + '&startDate=' + dal +
        '&endDate=' + al + '&event=' + tipo, opz);
      if (r.getResponseCode() !== 200) return tipo + ' errore ' + r.getResponseCode() + ' ' + r.getContentText().slice(0, 120);
      pagina = JSON.parse(r.getContentText()).events || [];
      pagina.forEach(function (e) {
        if (String(e.subject || '') !== oggetto) return;
        indirizzi[String(e.email).toLowerCase()] = 1;
        if (e.reason && ['softBounces', 'hardBounces', 'blocked', 'invalid', 'deferred'].indexOf(tipo) >= 0) {
          var m = tipo + ': ' + String(e.reason).slice(0, 80);
          motivi[m] = (motivi[m] || 0) + 1;
        }
      });
      offset += pagina.length;
    } while (pagina.length === 2500);
    return tipo + ' ' + Object.keys(indirizzi).length;
  });
  var m = Object.keys(motivi).map(function (k) { return k + ' (' + motivi[k] + ')'; });
  PropertiesService.getScriptProperties().setProperty(chiave, new Date().toISOString().slice(0, 16) + ' «' + oggetto + '» dal ' + dal +
    ' al ' + al + ': ' + parti.join(' · ') + (m.length ? ' ¦ motivi: ' + m.join(' · ') : ''));
}

/* Promemoria a chi ha un pass di gruppo ancora da confermare. La scadenza è la sua: CONFIG.oreConferma ore
 * dall'iscrizione, ma mai dopo la chiusura dei gruppi. Se non conferma il capogruppo, il gruppo si chiude per tutti. */
function infoPromemoria_(db, pass) {
  var s = serata_(db, pass.serata);
  var g = gruppo_(db, pass.rif);
  var st = statoGruppo_(db, g);
  var entro = new Date(data_(pass.creato).getTime() + CONFIG.oreConferma * 36e5);
  var chiusura = scadenzaGruppi_(s);
  return {
    s: s, gruppo: g, stato: st.stato, capogruppo: g.capogruppo === pass.chiave,
    confermati: st.confermati.length, membri: st.membri.length, scadenza: entro < chiusura ? entro : chiusura
  };
}

// Esito (solo codici, niente indirizzi) nella pagina di stato.
function promemoriaConferme_(serata) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('lock occupato, riprovo al prossimo giro');
  var esiti = [];
  try {
    var db = carica_(['Serate', 'Pass', 'Gruppi']);
    var now = new Date();
    db.Pass.filter(function (r) { return r.tipo === 'gruppo' && r.stato === 'da_confermare' && r.serata === serata; }).forEach(function (pass) {
      if (!gruppo_(db, pass.rif)) { esiti.push(pass.codice + ' saltato (gruppo mancante)'); return; }
      var info = infoPromemoria_(db, pass);
      if (info.stato !== 'aperto') { esiti.push(pass.codice + ' saltato (gruppo ' + info.stato + ')'); return; }
      if (info.scadenza < now) { esiti.push(pass.codice + ' saltato (scaduto)'); return; }
      try {
        var canale = emailPromemoriaConferma_(pass, info.s, info, '');
        esiti.push(pass.codice + ' inviata' + (info.capogruppo ? ' (capogruppo)' : '') + ' con ' + canale);
      } catch (err) {
        esiti.push(pass.codice + ' errore: ' + String(err.message).slice(0, 80));
      }
    });
  } finally {
    lock.releaseLock();
  }
  PropertiesService.getScriptProperties().setProperty('PROMEMORIA_ESITO', new Date().toISOString().slice(0, 16) + ' ' + serata + ' ' + (esiti.join(' · ') || 'nessun pass da confermare'));
}

/* Solleciti del giorno della serata, prima della chiusura dei gruppi:
 *  - gruppo scaduto perché il capogruppo non ha confermato in tempo: chi non ha confermato riparte da adesso
 *    (la scadenza diventa la chiusura dei gruppi) e riceve la proroga;
 *  - gruppo aperto: chi non ha confermato riceve il sollecito;
 *  - chi ha confermato in un gruppo aperto non completo (anche riaperto qui) riceve "manca qualcuno".
 * Esito per codice nella pagina di stato. */
function solleciti_(serata) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('lock occupato, riprovo al prossimo giro');
  var esiti = [];
  try {
    var db = carica_(['Serate', 'Pass', 'Gruppi']);
    var s = serata_(db, serata);
    var now = new Date();
    if (now >= scadenzaGruppi_(s)) throw new Error('gruppi già chiusi');
    var invii = [];
    db.Gruppi.forEach(function (g) {
      if (g.serata !== serata || g.stato !== 'aperto') return;
      var st = statoGruppo_(db, g);
      var capo = st.membri.filter(function (r) { return r.chiave === g.capogruppo; })[0];
      var riaperto = false;
      if (st.stato === 'scaduto') {
        if (!capo || capo.stato !== 'da_confermare') return;
        st.membri.forEach(function (r) { if (r.stato === 'da_confermare') aggiorna_(db.Pass, r, { creato: now }); });
        riaperto = true;
        st = statoGruppo_(db, g);
      }
      if (st.stato !== 'aperto') return;
      // se il capogruppo non ha confermato, il gruppo vive solo fino alla sua scadenza
      var entro = capo.stato === 'confermato' ? scadenzaGruppi_(s) : infoPromemoria_(db, capo).scadenza;
      st.membri.forEach(function (r) {
        if (r.stato === 'confermato') invii.push({ pass: r, fai: emailGruppoIncompleto_, tipo: 'manca qualcuno', entro: entro });
        // oltre le 48 ore si conferma ancora, se nel gruppo c'è posto (vedi azionePass_)
        else if (st.attivi.indexOf(r) >= 0 || st.attivi.length < CONFIG.dimensioneGruppo) invii.push({ pass: r, fai: emailPromemoriaConferma_, tipo: riaperto ? 'proroga' : 'sollecito' });
        else esiti.push(r.codice + ' saltato (posto preso)');
      });
    });
    invii.forEach(function (x) {
      var info = infoPromemoria_(db, x.pass);
      if (x.tipo !== 'manca qualcuno') info.tipo = x.tipo;
      // i membri possono confermare fino alla chiusura (se nel gruppo c'è posto), il capogruppo fino alla sua scadenza
      if (x.entro) info.scadenza = x.entro;
      else if (!info.capogruppo || info.scadenza < now) info.scadenza = scadenzaGruppi_(s);
      try {
        var canale = x.fai(x.pass, info.s, info, '');
        esiti.push(x.pass.codice + ' ' + x.tipo + (info.capogruppo ? ' (capogruppo)' : '') + ' con ' + canale);
      } catch (err) {
        esiti.push(x.pass.codice + ' ' + x.tipo + ' errore: ' + String(err.message).slice(0, 80));
      }
    });
  } finally {
    lock.releaseLock();
  }
  PropertiesService.getScriptProperties().setProperty('SOLLECITI_ESITO', new Date().toISOString().slice(0, 16) + ' ' + serata + ' ' + (esiti.join(' · ') || 'nessuno'));
}

/* Chi ha confermato in un gruppo ancora incompleto riceve il pass lo stesso: gli orari sono nella colonna "regalo"
 * della serata (il 30.10: 18:00 e 22:00; vuota = nessun pass regalo).
 * Il gruppo passa a "completo", così i pass confermati diventano validi all'ingresso (passAttivo_) e compaiono nell'app staff;
 * chi non ha confermato resta senza pass. Esito per codice nella pagina di stato. */
function passRegalo_(serata) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('lock occupato, riprovo al prossimo giro');
  var esiti = [];
  try {
    var db = carica_(['Serate', 'Pass', 'Gruppi']);
    var s = serata_(db, serata);
    var now = new Date();
    db.Gruppi.forEach(function (g) {
      if (g.serata !== serata || g.stato !== 'aperto') return;
      var confermati = statoGruppo_(db, g).confermati;
      if (!confermati.length) return;
      aggiorna_(db.Gruppi, g, { stato: 'completo', completato: now });
      confermati.forEach(function (r) {
        try {
          emailPass_(r, s, { regalo: true });
          esiti.push(r.codice + ' inviato');
        } catch (err) {
          esiti.push(r.codice + ' errore: ' + String(err.message).slice(0, 80));
        }
      });
    });
  } finally {
    lock.releaseLock();
  }
  accoda_('REGALO_ESITO', new Date().toISOString().slice(0, 16) + ' ' + serata + ' ' + (esiti.join(' · ') || 'nessuno'));
}

/* Conferma a mano un pass di gruppo per chi ci ha scritto che il link non arriva. Controllo di sicurezza: il cognome
 * deve contenere cognomeParte. Se l'indirizzo nel foglio è diverso da quello da cui ci ha scritto, si corregge.
 * Se così il gruppo arriva a CONFIG.dimensioneGruppo confermati, diventa completo e ognuno riceve il pass (come in azionePass_).
 * Esito, solo codici, nella pagina di stato (riga "Ricerca segnalazione"). */
function confermaAMano_(codice, email, cognomeParte) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('lock occupato, riprovo al prossimo giro');
  var esito;
  try {
    var db = carica_(['Serate', 'Pass', 'Gruppi', 'Contatti']);
    var pass = trova_(db.Pass, 'codice', codice);
    if (!pass) throw new Error(codice + ' non trovato');
    if (String(pass.cognome).toLowerCase().indexOf(cognomeParte) < 0) throw new Error(codice + ': il cognome non corrisponde, non tocco niente');
    if (pass.tipo !== 'gruppo') throw new Error(codice + ' non è un pass di gruppo');
    var s = serata_(db, pass.serata);
    var g = gruppo_(db, pass.rif);
    var st = statoGruppo_(db, g);
    if (st.stato !== 'aperto') throw new Error(codice + ': gruppo ' + st.stato + ', non tocco niente');
    var n = normEmail_(email);
    var cambi = {};
    if (pass.email_norm !== n) {
      var altro = db.Pass.filter(function (r) { return r !== pass && r.serata === pass.serata && r.email_norm === n && r.stato !== 'annullato'; })[0];
      if (altro) throw new Error(codice + ': l\'indirizzo è già su ' + altro.codice + ', non tocco niente');
      cambi.email = email;
      cambi.email_norm = n;
    }
    if (pass.stato === 'da_confermare') { cambi.stato = 'confermato'; cambi.confermato = new Date(); }
    aggiorna_(db.Pass, pass, cambi);
    contatto_(db, pass);
    esito = codice + (cambi.email ? ' email corretta,' : ' email già giusta,') + ' confermato';
    var st2 = statoGruppo_(db, g);
    if (st2.stato === 'aperto' && st2.confermati.length >= CONFIG.dimensioneGruppo) {
      aggiorna_(db.Gruppi, g, { stato: 'completo', completato: new Date() });
      esito += ', gruppo completo, pass: ' + st2.confermati.map(function (m) {
        try { emailPass_(m, s); return m.codice + ' inviato'; }
        catch (err) { return m.codice + ' errore: ' + String(err.message).slice(0, 80); }
      }).join(', ');
    } else {
      esito += ', gruppo ancora ' + st2.stato + ' (' + st2.confermati.length + '/' + st2.membri.length + ')';
    }
  } finally {
    lock.releaseLock();
  }
  accoda_('CERCA_ESITO', new Date().toISOString().slice(0, 16) + ' ' + esito);
}

/* Completa a mano un gruppo ancora aperto e manda il pass ai confermati. Chi ha già un pass confermato altrove
 * (stessa email o cognome che contiene cognomeDoppione) è un doppione: la riga resta com'è e non riceve niente.
 * Righe senza chiave o codice (aggiunte a mano) non ricevono email. Esito nella riga "Ricerca segnalazione". */
function completaGruppoAMano_(id, emailDoppione, cognomeDoppione) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('lock occupato, riprovo al prossimo giro');
  var esiti = [];
  try {
    var db = carica_(['Serate', 'Pass', 'Gruppi']);
    var g = gruppo_(db, id);
    if (!g) throw new Error('gruppo non trovato');
    if (g.stato !== 'aperto') throw new Error('gruppo ' + g.stato + ' nel foglio, non tocco niente');
    var s = serata_(db, g.serata);
    var n = normEmail_(emailDoppione);
    var daAvvisare = [];
    statoGruppo_(db, g).membri.forEach(function (r) {
      var nome = r.codice || 'riga ' + r._riga;
      var suo = r.email_norm === n || String(r.cognome).toLowerCase().indexOf(cognomeDoppione) >= 0;
      var altrove = suo && db.Pass.some(function (x) {
        return x !== r && x.serata === g.serata && x.stato === 'confermato' && (x.email_norm === n || x.email_norm === r.email_norm);
      });
      if (altrove) { esiti.push(nome + ' ha già un pass altrove, lasciato com\'è e niente email'); return; }
      if (r.stato !== 'confermato') { esiti.push(nome + ' non confermato, niente pass'); return; }
      if (!/^[a-f0-9]{24}$/.test(String(r.chiave)) || !r.codice) { esiti.push(nome + ' senza chiave o codice, niente email'); return; }
      daAvvisare.push(r);
    });
    if (!daAvvisare.length) throw new Error('nessun confermato da avvisare: ' + esiti.join(', '));
    aggiorna_(db.Gruppi, g, { stato: 'completo', completato: new Date() });
    daAvvisare.forEach(function (r) {
      try { emailPass_(r, s); esiti.push(r.codice + ' pass inviato'); }
      catch (err) { esiti.push(r.codice + ' errore: ' + String(err.message).slice(0, 80)); }
    });
  } finally {
    lock.releaseLock();
  }
  accoda_('CERCA_ESITO', new Date().toISOString().slice(0, 16) + ' gruppo completato a mano: ' + esiti.join(', '));
}

// prefisso: '' per le email vere, '[Prova …] ' per quelle di prova
function emailPromemoriaConferma_(pass, s, info, prefisso) {
  var data = dataBreve_(s);
  var link = linkPass_(pass.chiave);
  var dim = CONFIG.dimensioneGruppo;
  var entro = dataOra_(info.scadenza);
  // info.tipo: promemoria (default), sollecito (giorno della serata), proroga (gruppo scaduto e riaperto da noi)
  var t = {
    promemoria: { kicker: 'Promemoria', titolo: 'il tuo posto ti aspetta', oggetto: 'Manca solo il tuo clic',
      intro: 'Hai chiesto un pass di gruppo per bolla® di ' + giorno_(fineSerata_(s)) + ', ma la tua email non è ancora confermata. ' },
    sollecito: { kicker: 'Ultime ore', titolo: 'conferma entro le ' + Utilities.formatDate(info.scadenza, TZ, 'HH:mm'), oggetto: 'Ultime ore per confermare il pass',
      intro: 'Stasera c\'è bolla® e la tua email per il pass di gruppo non è ancora confermata. ' },
    proroga: { kicker: 'Buone notizie', titolo: 'abbiamo riaperto il tuo gruppo', oggetto: 'Abbiamo riaperto il tuo gruppo',
      intro: 'Il tempo per confermare il tuo pass di gruppo era finito, ma abbiamo deciso di prorogarlo fino a ' + entro + '. ' }
  }[info.tipo || 'promemoria'];
  var corpo =
    kicker_(t.kicker) +
    titolo_('Ciao ' + esc_(pass.nome) + ', ' + t.titolo) +
    paragrafo_(t.intro + 'Senza conferma il pass non si attiva, né per te né per il tuo gruppo.') +
    bottone_(link, 'Conferma la mia email') +
    riquadro_(
      '<p style="margin:0 0 6px;font-size:15px;font-weight:700">Il tuo gruppo: ' + info.confermati + ' su ' + dim + ' ' +
        (info.confermati === 1 ? 'ha' : 'hanno') + ' confermato</p>' +
      '<p style="margin:0;font-size:14px;line-height:1.5">' + (info.capogruppo
        ? 'Il gruppo l\'hai creato tu: se non confermi, si chiude anche per gli altri.'
        : 'Gli altri aspettano te: il pass arriva a tutti solo quando confermate in ' + dim + '.') + '</p>') +
    (info.capogruppo && info.gruppo && info.membri < dim ?
      '<p style="margin:24px 0 8px;font-size:15px;font-weight:700">Ti manca ancora qualcuno? Gira questo link</p>' +
      '<p style="margin:0 0 12px;padding:12px 14px;border:1.5px dashed #121212;border-radius:12px;background:#ffffff;font-size:14px;word-break:break-all">' +
        '<a href="' + linkGruppo_(info.gruppo.id) + '" style="color:#121212">' + linkGruppo_(info.gruppo.id) + '</a></p>' +
      bottone_('https://wa.me/?text=' + encodeURIComponent('Entra nel mio gruppo per il pass gratuito di bolla® (' + data + '): ' + linkGruppo_(info.gruppo.id)), 'Invia su WhatsApp', true) : '') +
    '<div style="height:24px"></div>' +
    dettagli_(s, data) +
    nota_('Hai tempo fino a ' + entro + '. Dopo, ' + (+info.scadenza >= +scadenzaGruppi_(s) ? 'i gruppi si chiudono e non si può più confermare'
      : info.capogruppo ? 'il gruppo si chiude' : 'il tuo posto può passare a qualcun altro') +
      '. Se non ti serve più, ignora questa email.');
  return invia_(pass.email, prefisso + t.oggetto + ' — bolla® ' + data,
    'Ciao ' + pass.nome + ', la tua email per il pass di gruppo di bolla® del ' + data + ' non è ancora confermata. ' +
      'Conferma entro ' + entro + ' aprendo questo link: ' + link,
    layout_({ banner: 'banner-logo.jpg', anteprima: 'Conferma entro ' + entro + ', poi il pass si attiva', corpo: corpo, s: s, newsletter: vero_(pass.newsletter) }));
}

// A chi ha confermato ma è in un gruppo non ancora completo: manca qualcuno, o la conferma di qualcuno.
function emailGruppoIncompleto_(pass, s, info, prefisso) {
  var data = dataBreve_(s);
  var dim = CONFIG.dimensioneGruppo;
  var entro = dataOra_(info.scadenza);
  var mancaGente = info.membri < dim;
  var corpo =
    kicker_('Ultime ore') +
    titolo_('Ciao ' + esc_(pass.nome) + ', al tuo gruppo manca ancora qualcuno') +
    paragrafo_('Tu hai confermato, grazie! Ma il pass arriva a tutti solo quando confermate in ' + dim + ', e oggi alle ' + s.chiusuraGruppi +
      ' i gruppi si chiudono: se il tuo non è completo, nessuno riceve il pass.') +
    riquadro_(
      '<p style="margin:0 0 6px;font-size:15px;font-weight:700">Il tuo gruppo: ' + info.confermati + ' su ' + dim + ' ' +
        (info.confermati === 1 ? 'ha' : 'hanno') + ' confermato</p>' +
      '<p style="margin:0;font-size:14px;line-height:1.5">' + (mancaGente
        ? 'Nel gruppo ci sono ' + info.membri + ' persone su ' + dim + ': gira il link qui sotto a chi vuoi portare.'
        : 'Siete in ' + dim + ', ma qualcuno non ha ancora confermato la sua email: scrivigli di controllare la posta (anche lo spam).') + '</p>') +
    (mancaGente && info.gruppo ?
      '<p style="margin:24px 0 8px;font-size:15px;font-weight:700">Il link del gruppo</p>' +
      '<p style="margin:0 0 12px;padding:12px 14px;border:1.5px dashed #121212;border-radius:12px;background:#ffffff;font-size:14px;word-break:break-all">' +
        '<a href="' + linkGruppo_(info.gruppo.id) + '" style="color:#121212">' + linkGruppo_(info.gruppo.id) + '</a></p>' +
      bottone_('https://wa.me/?text=' + encodeURIComponent('Entra nel mio gruppo per il pass gratuito di bolla® (' + data + '): ' + linkGruppo_(info.gruppo.id)), 'Invia su WhatsApp', true) : '') +
    '<div style="height:24px"></div>' +
    dettagli_(s, data) +
    nota_('Il gruppo va completato entro ' + entro + '.');
  return invia_(pass.email, prefisso + 'Al tuo gruppo manca qualcuno — bolla® ' + data,
    'Ciao ' + pass.nome + ', tu hai confermato ma il tuo gruppo per bolla® del ' + data + ' non è ancora completo (' + info.confermati + ' su ' + dim +
      '). Va completato entro ' + entro + (mancaGente && info.gruppo ? ': ' + linkGruppo_(info.gruppo.id) : '.'),
    layout_({ banner: 'banner-logo.jpg', anteprima: 'Il gruppo va completato entro ' + entro, corpo: corpo, s: s, newsletter: vero_(pass.newsletter) }));
}

function emailAttesa_(r, s) {
  var data = dataBreve_(s);
  var corpo =
    kicker_('Lista d\'attesa') +
    titolo_('Ciao ' + esc_(r.nome) + ', sei in lista') +
    paragrafo_((s.ingresso ? 'I pass' : 'I pass gratuiti') + ' per la serata del ' + data + ' sono esauriti, ma ti abbiamo messo in lista d\'attesa. ' +
      'Se si libera un posto ti scriviamo noi a questo indirizzo.') +
    dettagli_(s, data) +
    nota_('Non serve fare altro. Questa email non è un pass e non dà diritto all\'ingresso.');
  invia_(r.email, 'Sei in lista d\'attesa — bolla® ' + data,
    'Ciao ' + r.nome + ', sei in lista d\'attesa per bolla® del ' + data + '. Se si libera un posto ti scriviamo noi.',
    layout_({ banner: 'banner-logo.jpg', anteprima: 'Sei in lista d\'attesa: ti scriviamo se si libera un posto', corpo: corpo, s: s, newsletter: vero_(r.newsletter) }), null);
}

// o.regalo: pass dato lo stesso a chi era in un gruppo non completo; o.prefisso: '[Prova] ' per le prove
function emailPass_(pass, s, o) {
  o = o || {};
  var data = dataBreve_(s);
  var corpo =
    kicker_(o.regalo ? 'Il pass è tuo lo stesso' : 'Il tuo pass è attivo') +
    titolo_('Ciao ' + esc_(pass.nome) + ', ci vediamo dentro la bolla') +
    (o.regalo ? paragrafo_('Il tuo gruppo non si è completato in tempo, ma siamo felici di averti dentro in ogni caso. ' +
      'Il pass è attivo: ti aspettiamo.') : '') +
    // biglietto: QR grande, codice, nome
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;border:1.5px solid #121212;border-radius:18px;background:#ffffff">' +
      '<tr><td align="center" style="padding:24px 16px 8px">' +
        qrTabella_(pass.chiave, 200) +
      '</td></tr>' +
      '<tr><td align="center" style="padding:4px 16px 0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#5f5b56">Codice pass</td></tr>' +
      '<tr><td align="center" style="padding:2px 16px 0;font-size:32px;font-weight:700;letter-spacing:3px;color:#121212">' + pass.codice + '</td></tr>' +
      '<tr><td align="center" style="padding:4px 16px 20px;font-size:15px;color:#121212">' + esc_(pass.nome + ' ' + pass.cognome) +
        ' · ' + (pass.rif === RIF_SINGOLO ? 'pass personale' : pass.tipo === 'invito' ? 'su invito' : 'pass di gruppo') + '</td></tr>' +
      '<tr><td style="height:8px;font-size:0;line-height:0;background:#f0307f;background-image:linear-gradient(90deg,#f8893c,#f0307f 50%,#ff3b1c);border-radius:0 0 16px 16px">&nbsp;</td></tr>' +
    '</table>' +
    dettagli_(s, data) +
    bottone_(linkPass_(pass.chiave), 'Apri il pass sul sito') +
    nota_('Mostra il QR all\'ingresso, dal telefono va benissimo. Il pass è personale e vale una sola volta: non condividerlo. ' +
      'Non garantisce l\'ingresso dopo il raggiungimento della capienza massima: arriva presto.');
  invia_(pass.email, (o.prefisso || '') + (o.regalo ? 'Il pass è tuo lo stesso — bolla® ' : 'Il tuo pass bolla® — ') + data + ' · ' + pass.codice,
    'Pass ' + pass.codice + ' per ' + pass.nome + ' ' + pass.cognome + ' — ' + data + '. Apri: ' + linkPass_(pass.chiave),
    layout_({ banner: 'banner-sfera.jpg', anteprima: 'Pass ' + pass.codice + ': mostra il QR all\'ingresso', corpo: corpo, s: s, newsletter: vero_(pass.newsletter) }));
}

// Struttura a tabelle: è quella che i client email (Gmail, Outlook, Apple Mail) mostrano meglio.
function layout_(o) {
  var img = CONFIG.sito + '/assets/' + o.banner;
  return '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  // modalità scura: chiede ai client di non invertire i colori, così il QR resta nero su bianco
  '<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"></head>' +
  '<body style="margin:0;padding:0;background:#e9e7e3">' +
  '<div style="display:none;max-height:0;overflow:hidden;opacity:0">' + esc_(o.anteprima) + '</div>' +
  '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#e9e7e3;font-family:Helvetica,Arial,sans-serif;color:#121212">' +
    '<tr><td align="center" style="padding:28px 12px">' +
      '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#f3f2ef;border:1.5px solid #121212;border-radius:22px;overflow:hidden">' +
        // o.sopra (25.12): riga sopra il banner, es. il bottone del pass
        (o.sopra ? '<tr><td style="padding:20px 24px 12px">' + o.sopra + '</td></tr>' : '') +
        '<tr><td style="padding:0;line-height:0"><a href="' + CONFIG.sito + '"><img src="' + img + '" width="520" alt="' + esc_(o.bannerAlt || 'bolla®') + '" style="display:block;width:100%;max-width:520px;height:auto;border:0"></a></td></tr>' +
        '<tr><td style="padding:28px 24px 8px">' + o.corpo + '</td></tr>' +
        '<tr><td style="padding:8px 24px 28px">' +
          // s.titolo vuoto (mail Vibes): niente riga col titolo, la linea passa sopra il testo della newsletter
          (o.s.titolo ? '<p style="margin:16px 0 0;padding-top:16px;border-top:1px solid #d6d3ce;font-size:13px;color:#5f5b56">' + esc_(o.s.titolo) + '</p>' : '') +
          (o.newsletter ? '<p style="' + (o.s.titolo ? 'margin:8px 0 0;' : 'margin:16px 0 0;padding-top:16px;border-top:1px solid #d6d3ce;') + 'font-size:12px;line-height:1.5;color:#5f5b56">Sei iscritto alla newsletter di bolla®: ti scriveremo solo per le prossime serate e non cederemo la tua email a terzi. Per disiscriverti rispondi con "cancellami".</p>' : '') +
        '</td></tr>' +
      '</table>' +
      '<p style="margin:16px 0 0;font-size:12px;color:#5f5b56;font-family:Helvetica,Arial,sans-serif"><a href="' + CONFIG.sito + '" style="color:#5f5b56">bbbbolla.it</a></p>' +
    '</td></tr>' +
  '</table></body></html>';
}

function kicker_(t) {
  return '<p style="margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#e5249a">' + t + '</p>';
}

function titolo_(t) {
  return '<h1 style="margin:0 0 14px;font-size:28px;line-height:1.1;letter-spacing:-0.5px;font-weight:700;color:#121212">' + t + '</h1>';
}

function paragrafo_(t) {
  return '<p style="margin:0 0 20px;font-size:16px;line-height:1.5">' + t + '</p>';
}

function riquadro_(html) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0 0"><tr>' +
    '<td style="padding:16px;border-radius:14px;background:#ffffff;border-left:4px solid #f0307f">' + html + '</td></tr></table>';
}

function nota_(t) {
  return '<p style="margin:20px 0 0;font-size:13px;line-height:1.5;color:#5f5b56">' + t + '</p>';
}

function dettagli_(s, data) {
  var righe = [['Quando', data + (s.orario ? ', ' + s.orario : '')]];
  if (s.luogo) righe.push(['Dove', s.luogo]);
  // s.ingresso: testo libero per le serate senza pass (es. 13.11: gratis prima di mezzanotte, 10€ dopo)
  righe.push(['Ingresso', s.ingresso || (s.senzaPass ? s.senzaPass + ' · ' : '') + 'Gratuito con pass']);
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:15px">' +
    righe.map(function (r) {
      return '<tr><td style="padding:8px 0;border-top:1px solid #d6d3ce;width:90px;font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#5f5b56">' + r[0] + '</td>' +
        '<td style="padding:8px 0;border-top:1px solid #d6d3ce">' + esc_(r[1]) + '</td></tr>';
    }).join('') +
  '</table>';
}

function bottone_(href, testo, secondario) {
  var stile = secondario
    ? 'background:#ffffff;color:#121212;border:1.5px solid #121212'
    : 'background:#121212;color:#f3f2ef;border:1.5px solid #121212';
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px"><tr><td align="center">' +
    '<a href="' + href + '" style="display:inline-block;' + stile + ';text-decoration:none;font-weight:700;font-size:16px;padding:14px 28px;border-radius:999px">' + testo + '</a>' +
  '</td></tr></table>';
}

/* Due canali di invio:
 *  - Brevo (chiave API nelle proprietà dello script, menu bolla® → Imposta chiave Brevo): canale principale per tutte
 *    le email. Mittente sul dominio autenticato bbbbolla.it, molto meno spam. Brevo non supporta immagini
 *    dentro il testo: il QR è disegnato con una tabella HTML (qrTabella_), niente allegati.
 *  - Gmail (MailApp, 100 al giorno): solo di riserva, se Brevo non è collegato o rifiuta l'invio. */
function invia_(a, oggetto, testo, html) {
  var brevo = chiaveBrevo_();
  var quota = quotaGmail_();
  var gmailLibero = quota !== 0;
  // EMAIL_GMAIL_PRIMA (proprietà dello script): Gmail come canale principale, Brevo di riserva (es. Brevo non consegna)
  var ordine = !brevo ? ['gmail'] : usaGmail_(quota) ? ['gmail', 'brevo'] : ['brevo', 'gmail'];
  var ultimoErrore = null;
  for (var i = 0; i < ordine.length; i++) {
    try {
      if (ordine[i] === 'brevo') {
        if (!brevo) continue;
        inviaBrevo_(brevo, a, oggetto, testo, html);
      } else {
        if (!gmailLibero) continue;
        inviaGmail_(a, oggetto, testo, html);
      }
      return ordine[i];
    } catch (err) {
      ultimoErrore = err;
      console.error('Invio con ' + ordine[i] + ' non riuscito a ' + a + ': ' + err);
    }
  }
  throw ultimoErrore || new Error('Nessun canale email disponibile');
}

function inviaGmail_(a, oggetto, testo, html) {
  var opzioni = { name: CONFIG.nomeMittente, htmlBody: html };
  if (CONFIG.replyTo) opzioni.replyTo = CONFIG.replyTo;
  MailApp.sendEmail(a, oggetto, testo, opzioni);
}

function inviaBrevo_(chiave, a, oggetto, testo, html) {
  var corpo = {
    sender: { name: CONFIG.nomeMittente, email: CONFIG.mittenteBrevo },
    to: [{ email: a }],
    subject: oggetto,
    htmlContent: html,
    textContent: testo,
    tags: ['bolla-pass'],
    // aiuta Gmail e Outlook a considerare le email legittime (e a non metterle in spam)
    headers: { 'List-Unsubscribe': '<mailto:' + CONFIG.replyTo + '?subject=cancellami>' }
  };
  if (CONFIG.replyTo) corpo.replyTo = { email: CONFIG.replyTo };
  var r = UrlFetchApp.fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'post',
    contentType: 'application/json',
    headers: { 'api-key': chiave, accept: 'application/json' },
    payload: JSON.stringify(corpo),
    muteHttpExceptions: true
  });
  if (r.getResponseCode() >= 300) throw new Error('Brevo ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 300));
}

function chiaveBrevo_() {
  return PropertiesService.getScriptProperties().getProperty('BREVO_API_KEY');
}

// Email Gmail ancora inviabili oggi; -1 se Google in quel momento non risponde (capita): in quel caso si prova a inviare lo stesso.
function quotaGmail_() {
  try {
    return MailApp.getRemainingDailyQuota();
  } catch (err) {
    console.error('Quota Gmail non leggibile: ' + err);
    return -1;
  }
}

function gmailPrima_() {
  return PropertiesService.getScriptProperties().getProperty('EMAIL_GMAIL_PRIMA') === 'si';
}

// Gmail prima di Brevo finché restano più di CONFIG.riservaGmail email oggi (quota -1 = non leggibile: Gmail resta)
function usaGmail_(quota) {
  return gmailPrima_() && (quota < 0 || quota > CONFIG.riservaGmail);
}

function quotaOk_() {
  return !!chiaveBrevo_() || quotaGmail_() !== 0;
}

function impostaChiaveBrevoDaMenu() {
  var ui = SpreadsheetApp.getUi();
  var r = ui.prompt('Chiave Brevo', 'Incolla la chiave API di Brevo (Brevo → SMTP & API → API Keys). Lascia vuoto per scollegare Brevo.', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  var chiave = r.getResponseText().trim();
  var props = PropertiesService.getScriptProperties();
  if (chiave) props.setProperty('BREVO_API_KEY', chiave); else props.deleteProperty('BREVO_API_KEY');
  ui.alert(chiave ? 'Chiave salvata. Ora usa "Invia email di prova" per controllare.' : 'Brevo scollegato: le email partono solo da Gmail.');
}

// Email di prova automatica: l'esito (mai la chiave) resta nelle proprietà e compare nella pagina di stato del backend
function provaBrevo_() {
  var props = PropertiesService.getScriptProperties();
  var chiave = chiaveBrevo_();
  if (!chiave) return;
  try {
    inviaBrevo_(chiave, CONFIG.replyTo, '[Prova] bolla® via Brevo', 'Email di prova inviata con Brevo.',
      layout_({ banner: 'banner-sfera.jpg', anteprima: 'Email di prova', corpo: kicker_('Prova') + titolo_('Brevo funziona') +
        paragrafo_('Questa email è partita da Brevo con mittente ' + CONFIG.mittenteBrevo + '.'), s: { titolo: 'bolla®' }, newsletter: false }), null);
    props.setProperty('BREVO_ESITO', 'ok ' + new Date().toISOString());
  } catch (err) {
    props.setProperty('BREVO_ESITO', 'errore ' + new Date().toISOString() + ': ' + String(err.message).slice(0, 300));
  }
}

// Manda a te (replyTo) un'email di prova con QR passando da Brevo, per verificare chiave, mittente e dominio
function emailProvaDaMenu() {
  var ui = SpreadsheetApp.getUi();
  var chiave = chiaveBrevo_();
  if (!chiave) { ui.alert('Prima imposta la chiave Brevo dal menu.'); return; }
  var db = carica_(['Serate']);
  var s = serata_(db, db.Serate[0] && db.Serate[0].id);
  var finto = { nome: 'Prova', cognome: 'Brevo', email: CONFIG.replyTo, codice: 'BOL-PROVA', chiave: token_(24), tipo: 'invito', newsletter: 'FALSE' };
  try {
    var data = dataBreve_(s);
    inviaBrevo_(chiave, CONFIG.replyTo, '[Prova] Il tuo pass bolla® — ' + data, 'Email di prova inviata con Brevo.',
      layout_({ banner: 'banner-sfera.jpg', anteprima: 'Email di prova', corpo: kicker_('Prova') + titolo_('Brevo funziona') +
        paragrafo_('Questa email è partita da Brevo con mittente ' + CONFIG.mittenteBrevo + '. Sotto trovi il QR come appare nei pass.') +
        qrTabella_(finto.chiave, 200), s: s, newsletter: false }));
    ui.alert('Email di prova inviata a ' + CONFIG.replyTo + '. Controlla la posta (anche lo spam).');
  } catch (err) {
    ui.alert('Invio con Brevo non riuscito:\n\n' + err.message);
  }
}

function erroreQuota_() {
  return errore_('email', 'Oggi abbiamo raggiunto il limite di email inviabili. Riprova domani.');
}

// QR della chiave del pass disegnato con una tabella HTML: si vede dentro l'email senza immagini né allegati
// (Gmail blocca le immagini data:, Brevo non manda immagini inline). Le celle vicine dello stesso colore
// si uniscono (colspan) per tenere l'email leggera; la prima riga, alta 0, fissa la larghezza delle colonne.
function qrTabella_(chiave, lato) {
  var qr = qrcode(0, 'M');
  qr.addData(chiave);
  qr.make();
  var n = qr.getModuleCount(), bordo = 2, tot = n + 2 * bordo;
  var cella = Math.max(4, Math.round(lato / tot));
  var scuro = function (r, c) { return r >= 0 && c >= 0 && r < n && c < n && qr.isDark(r, c); };
  var td = 'style="padding:0;font-size:0;line-height:0;mso-line-height-rule:exactly"';
  var colonne = '';
  for (var i = 0; i < tot; i++) colonne += '<td width="' + cella + '" height="0" ' + td + '></td>';
  var righe = '<tr>' + colonne + '</tr>';
  for (var r = -bordo; r < n + bordo; r++) {
    var riga = '';
    for (var c = -bordo; c < n + bordo;) {
      var nero = scuro(r, c), lung = 1;
      while (c + lung < n + bordo && scuro(r, c + lung) === nero) lung++;
      riga += '<td' + (lung > 1 ? ' colspan="' + lung + '"' : '') + ' width="' + (cella * lung) + '" height="' + cella + '" bgcolor="' +
        (nero ? '#000000' : '#ffffff') + '" ' + td + '></td>';
      c += lung;
    }
    righe += '<tr>' + riga + '</tr>';
  }
  return '<table role="presentation" class="qr" cellpadding="0" cellspacing="0" border="0" width="' + (cella * tot) + '" bgcolor="#ffffff" ' +
    'style="border-collapse:collapse;table-layout:fixed;width:' + (cella * tot) + 'px;margin:0 auto;background:#ffffff">' + righe + '</table>';
}

/* ============================================================
   Contatti e newsletter
   Foglio Contatti: una riga per persona (email normalizzata), scritta quando un suo pass diventa confermato
   (email verificata). "serate" = a quante serate ha avuto un pass, "prima" e "ultima" = id delle serate.
   Disiscrizione: scrivi FALSE nella colonna "newsletter" del foglio Contatti. Vale per sempre: un nuovo pass
   non la riattiva (per riattivarla scrivi TRUE a mano). Anche FALSE nel foglio Pass, come prima, vale come disiscrizione.
   Menu bolla® → Esporta newsletter: ricrea il foglio "Newsletter" (un'email per riga, solo gli iscritti).
   ============================================================ */

// Dentro il lock, con db.Contatti caricato. Pass senza email (QR esterni): niente contatto.
function contatto_(db, pass) {
  if (!pass.email_norm) return;
  var c = trova_(db.Contatti, 'email_norm', pass.email_norm);
  var now = new Date();
  if (!c) {
    appendi_('Contatti', { creato: now, email_norm: pass.email_norm, email: pass.email, nome: pass.nome, cognome: pass.cognome,
      newsletter: vero_(pass.newsletter) ? 'TRUE' : 'FALSE', prima: pass.serata, ultima: pass.serata, serate: 1, aggiornato: now });
    return;
  }
  var cambi = { aggiornato: now };
  if (c.ultima !== pass.serata) { cambi.ultima = pass.serata; cambi.serate = (Number(c.serate) || 0) + 1; }
  // un no alla newsletter vale sempre; un sì non riattiva chi si è disiscritto
  if (!vero_(pass.newsletter) && vero_(c.newsletter)) cambi.newsletter = 'FALSE';
  aggiorna_(db.Contatti, c, cambi);
}

// Rifà il foglio Contatti dai pass confermati (foglio Pass e archivio). Le disiscrizioni già scritte in Contatti restano.
function ricostruisciContatti_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('lock occupato, riprovo al prossimo giro');
  try {
    var db = carica_(['Pass', 'Contatti']);
    var no = {};
    db.Contatti.forEach(function (c) { if (c.email_norm && String(c.newsletter) !== '' && !vero_(c.newsletter)) no[c.email_norm] = true; });
    var per = {};
    var ordine = [];
    leggiArchivio_('Pass').concat(db.Pass).forEach(function (r) {
      if (!r.email_norm) return;
      if (!vero_(r.newsletter)) no[r.email_norm] = true;
      if (r.stato !== 'confermato') return;
      var c = per[r.email_norm];
      if (!c) {
        c = per[r.email_norm] = { creato: r.confermato || r.creato, email_norm: r.email_norm, email: r.email, nome: r.nome, cognome: r.cognome,
          prima: r.serata, ultima: r.serata, serate: {} };
        ordine.push(c);
      }
      c.serate[r.serata] = true;
      if (String(r.serata) < String(c.prima)) c.prima = r.serata;
      if (String(r.serata) > String(c.ultima)) c.ultima = r.serata;
    });
    // disiscritti senza un pass confermato: restano come FALSE, così un pass futuro non li riscrive alla newsletter
    leggiArchivio_('Pass').concat(db.Pass).forEach(function (r) {
      if (!r.email_norm || per[r.email_norm] || !no[r.email_norm]) return;
      per[r.email_norm] = { creato: r.creato, email_norm: r.email_norm, email: r.email, nome: r.nome, cognome: r.cognome, prima: '', ultima: '', serate: {} };
      ordine.push(per[r.email_norm]);
    });
    db.Contatti.forEach(function (c) {
      if (!c.email_norm || per[c.email_norm] || !no[c.email_norm]) return;
      per[c.email_norm] = { creato: c.creato, email_norm: c.email_norm, email: c.email, nome: c.nome, cognome: c.cognome, prima: c.prima, ultima: c.ultima, serate: {} };
      ordine.push(per[c.email_norm]);
    });
    var now = new Date();
    var sh = SpreadsheetApp.getActive().getSheetByName('Contatti');
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    var valori = ordine.map(function (c) {
      var riga = { creato: c.creato, email_norm: c.email_norm, email: c.email, nome: c.nome, cognome: c.cognome,
        newsletter: no[c.email_norm] ? 'FALSE' : 'TRUE', prima: c.prima, ultima: c.ultima, serate: Object.keys(c.serate).length, aggiornato: now };
      return head.map(function (h) { return riga[h] == null ? '' : cella_(riga[h]); });
    });
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, head.length).clearContent();
    if (valori.length) sh.getRange(2, 1, valori.length, head.length).setValues(valori);
    PropertiesService.getScriptProperties().setProperty('CONTATTI_ESITO', now.toISOString().slice(0, 16) + ' ricostruiti: ' + valori.length +
      ' persone, iscritte alla newsletter ' + valori.filter(function (v) { return v[head.indexOf('newsletter')] === 'TRUE'; }).length);
  } finally {
    lock.releaseLock();
  }
}

function esportaNewsletter() {
  var db = carica_(['Pass', 'Contatti']);
  // FALSE scritto nel foglio Pass (come si faceva prima del foglio Contatti) passa anche nei Contatti
  var noPass = {};
  db.Pass.forEach(function (r) { if (r.email_norm && !vero_(r.newsletter)) noPass[r.email_norm] = true; });
  var righe = [];
  db.Contatti.forEach(function (c) {
    if (!c.email_norm) return;
    if (noPass[c.email_norm] && vero_(c.newsletter)) aggiorna_(db.Contatti, c, { newsletter: 'FALSE' });
    if (vero_(c.newsletter)) righe.push([c.creato, c.nome, c.cognome, c.email]);
  });

  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName('Newsletter') || ss.insertSheet('Newsletter');
  sh.clearContents();
  sh.appendRow(['iscritto il', 'nome', 'cognome', 'email']);
  if (righe.length) sh.getRange(2, 1, righe.length, 4).setValues(righe);
  sh.setFrozenRows(1);
}

/* ============================================================
   Mail Vibes: grazie per la serata e link a foto e video (bbbbolla.it/vibes.html#<serata>)
   A tutti gli iscritti alla newsletter del foglio Contatti (FALSE in Contatti o nel foglio Pass = escluso).
   Parte da una voce una tantum con "dopo". Solo Brevo: Gmail (100 al giorno) resta per i pass della serata dopo.
   Chi l'ha già ricevuta non la riceve di nuovo: gli indirizzi fatti sono nella proprietà VIBES_FATTI:<serata>,
   così un giro interrotto (tempo massimo di Apps Script, Brevo che rifiuta) riparte dagli altri al giro dopo.
   Esito, solo numeri, nella pagina di stato (riga "Mail Vibes").
   ============================================================ */

// o.racconto: frase sulla serata (HTML già sicuro); o.prossima e o.prossimaTesto: id e due righe sulla serata dopo,
// per il riquadro con il bottone del pass (facoltativi);
// o.prova: un solo indirizzo, con [Prova] nell'oggetto e senza segnare niente.
function mailVibes_(serata, o) {
  var db = carica_(['Serate', 'Pass', 'Contatti']);
  var s = serata_(db, serata);
  if (!s) throw new Error('serata ' + serata + ' non trovata');
  o.dopo = o.prossima ? serata_(db, o.prossima) : null;
  mailATutti_(db, {
    etichetta: serata, fatti: 'VIBES_FATTI:' + serata, esito: 'VIBES_ESITO', prova: o.prova, oggetto: oggettoVibes_(),
    testo: function (c) { return testoVibes_(c.nome, s); },
    html: function (c) { return emailVibes_(c.nome, s, o); }
  });
}

// Elenco di indirizzi nelle proprietà dello script, a blocchi di 150: una proprietà tiene al massimo 9 KB (circa 350 indirizzi).
// Chiavi: k, k:2, k:3… Il primo blocco ha la stessa chiave di prima, quindi gli elenchi vecchi si leggono ancora.
function leggiElenco_(props, k) {
  var righe = [], v;
  for (var i = 1; (v = props.getProperty(i === 1 ? k : k + ':' + i)); i++) righe = righe.concat(v.split('\n').filter(Boolean));
  return righe;
}
function scriviElenco_(props, k, righe) {
  for (var i = 1, da = 0; da < righe.length || i === 1; i++, da += 150) {
    props.setProperty(i === 1 ? k : k + ':' + i, righe.slice(da, da + 150).join('\n'));
  }
}

/* Una mail a tutti gli iscritti alla newsletter (Contatti con newsletter TRUE, tranne chi in un pass ha detto no), solo con Brevo.
 * m.prova = un indirizzo: parte solo a quello, con "[Prova]" nell'oggetto e il nome Pietro.
 * Gli indirizzi già fatti restano nella proprietà m.fatti ("!" = provato e non riuscito, non si riprova): niente doppioni,
 * e dopo un'interruzione si riprende da dove si era rimasti. m.testo(c) e m.html(c) ricevono il contatto.
 * m.filtro(c), facoltativo: false = quel contatto non la riceve. */
function mailATutti_(db, m) {
  var brevo = chiaveBrevo_();
  if (!brevo) throw new Error('Brevo non collegato');
  var props = PropertiesService.getScriptProperties();

  if (m.prova) {
    var pietro = { nome: 'Pietro', email: m.prova, email_norm: String(m.prova).toLowerCase() };
    inviaBrevo_(brevo, m.prova, '[Prova] ' + m.oggetto, m.testo(pietro), m.html(pietro));
    accoda_(m.esito, new Date().toISOString().slice(0, 16) + ' ' + m.etichetta + ' prova inviata');
    return;
  }

  var fatti = {};
  leggiElenco_(props, m.fatti).forEach(function (e) { if (e) fatti[e.replace(/^!/, '')] = e; });
  var noPass = {};
  db.Pass.forEach(function (r) { if (r.email_norm && !vero_(r.newsletter)) noPass[r.email_norm] = true; });
  var lista = db.Contatti.filter(function (c) {
    return c.email_norm && c.email && vero_(c.newsletter) && !noPass[c.email_norm] && !fatti[c.email_norm] && (!m.filtro || m.filtro(c));
  });

  var inizio = Date.now();
  var inviate = 0, errori = 0, diFila = [];
  var salva = function () { scriviElenco_(props, m.fatti, Object.keys(fatti).map(function (k) { return fatti[k]; })); };
  salva();   // se l'elenco non si può scrivere ci si ferma qui, prima di inviare
  try {
    for (var i = 0; i < lista.length; i++) {
      // Apps Script si ferma a 6 minuti: oltre i 4 si riprende al giro dopo
      if (Date.now() - inizio > 4 * 60 * 1000) throw new Error('tempo finito, continuo al prossimo giro');
      var c = lista[i];
      try {
        inviaBrevo_(brevo, c.email, m.oggetto, m.testo(c), m.html(c));
        fatti[c.email_norm] = c.email_norm;
        inviate++;
        diFila = [];
      } catch (err) {
        console.error('Mail ' + m.esito + ' non inviata a ' + c.email + ': ' + err);
        // "!" = provata e non riuscita: non si riprova
        fatti[c.email_norm] = '!' + c.email_norm;
        errori++;
        diFila.push(c.email_norm);
        // tre errori di fila: Brevo non risponde, non l'indirizzo. Quei tre si riprovano al giro dopo
        if (diFila.length >= 3) {
          diFila.forEach(function (e) { delete fatti[e]; });
          errori -= diFila.length;
          throw new Error('Brevo rifiuta: ' + String(err.message).slice(0, 120));
        }
      }
      if (inviate % 20 === 0) salva();
    }
  } finally {
    salva();
    var tutti = Object.keys(fatti);
    accoda_(m.esito, new Date().toISOString().slice(0, 16) + ' ' + m.etichetta + ': ' + inviate + ' inviate in questo giro, ' +
      errori + ' non riuscite; in tutto ' + tutti.filter(function (k) { return fatti[k] === k; }).length + ' inviate, ' +
      (lista.length - inviate - errori) + ' ancora da inviare');
  }
}

/* Mail d'invito a una serata: locandina al posto del banner, programma con i link, bottoni per pass, workshop e cena.
 * Chi ha già un pass vivo per la serata trova "Apri il tuo pass" al posto di "Prenota il pass". */
function mailInvito_(serata, o) {
  var db = carica_(['Serate', 'Pass', 'Gruppi', 'Contatti']);
  var s = serata_(db, serata);
  if (!s) throw new Error('serata ' + serata + ' non trovata');
  var passDi = {};
  db.Pass.forEach(function (r) { if (r.serata === s.id && r.email_norm && passVivo_(db, r)) passDi[r.email_norm] = r; });
  var filtro = filtroInvito_(db, s, o);
  mailATutti_(db, {
    etichetta: serata, fatti: 'INVITO_FATTI:' + serata, esito: 'INVITO_ESITO', prova: o.prova, oggetto: o.oggetto, filtro: filtro,
    testo: function (c) { return testoInvito_(c.nome, s, o, passDi[c.email_norm]); },
    html: function (c) { return temaMail_(emailInvito_(c.nome, s, o, passDi[c.email_norm]), o.tema); }
  });
}

// La stessa mail d'invito a una lista di indirizzi scelti a mano (es. collaboratori), anche se non iscritti alla newsletter.
// Salta chi l'ha già ricevuta con mailInvito_ e chi si è disiscritto. Ogni indirizzo è segnato prima dell'invio: niente doppioni.
function mailInvitoLista_(serata, o, indirizzi) {
  var brevo = chiaveBrevo_();
  if (!brevo) throw new Error('Brevo non collegato');
  var db = carica_(['Serate', 'Pass', 'Gruppi', 'Contatti']);
  var s = serata_(db, serata);
  if (!s) throw new Error('serata ' + serata + ' non trovata');
  var props = PropertiesService.getScriptProperties();
  var k = 'INVITO_LISTA:' + serata;
  var gia = {}, no = {}, passDi = {}, contatto = {};
  leggiElenco_(props, 'INVITO_FATTI:' + serata).concat(leggiElenco_(props, k)).forEach(function (e) { if (e.charAt(0) !== '!') gia[e] = true; });
  db.Contatti.forEach(function (c) { if (c.email_norm) { contatto[c.email_norm] = c; if (!vero_(c.newsletter)) no[c.email_norm] = true; } });
  db.Pass.forEach(function (r) {
    if (!r.email_norm) return;
    if (!vero_(r.newsletter)) no[r.email_norm] = true;
    if (r.serata === s.id && passVivo_(db, r)) passDi[r.email_norm] = r;
  });
  var inviate = [], doppie = [], disiscritti = [], errori = [];
  indirizzi.forEach(function (a) {
    var n = normEmail_(a);
    if (gia[n]) { doppie.push(a); return; }
    if (no[n]) { disiscritti.push(a); return; }
    gia[n] = true;
    scriviElenco_(props, k, leggiElenco_(props, k).concat(n));
    var nome = (contatto[n] && contatto[n].nome) || '';
    // senza nome: "Ciao,"
    var pulisci = function (t) { return nome ? t : t.replace('Ciao ,', 'Ciao,'); };
    try {
      inviaBrevo_(brevo, a, o.oggetto, pulisci(testoInvito_(nome, s, o, passDi[n])), temaMail_(pulisci(emailInvito_(nome, s, o, passDi[n])), o.tema));
      inviate.push(a);
    } catch (err) {
      console.error('Invito non inviato a ' + a + ': ' + err);
      errori.push(a);
    }
  });
  accoda_('INVITO_ESITO', new Date().toISOString().slice(0, 16) + ' ' + serata + ' lista: ' + inviate.length + ' inviate, ' + errori.length +
    ' non riuscite (' + errori.join(', ') + '), ' + doppie.length + ' già ricevuta (' + doppie.join(', ') + '), ' +
    disiscritti.length + ' disiscritti (' + disiscritti.join(', ') + ')');
}

// o.tema (18.12, richiesta dell'utente 17.12: "nella mail la stessa palette del sito"): ricolora la mail con i colori del tema
// del sito (css/style.css .tema-neon). Sostituisce i colori fissi di layout_, bottone_, kicker_ ecc.; senza tema la mail resta com'è.
var TEMI_MAIL = {
  neon: {
    '#e9e7e3': '#1a131c',   // fondo esterno
    '#f3f2ef': '#241b27',   // carta (--paper); è anche il testo del bottone principale
    '#ffffff': '#2f2333',   // riquadri e bottoni secondari (--paper-2)
    '#121212': '#00f25e',   // testo, bordi, bottone principale (--ink)
    '#5f5b56': '#d3a9d8',   // testo secondario (--muted)
    '#d6d3ce': '#4a3a4f',   // linee
    '#e5249a': '#e0309a', '#f0307f': '#e0309a'   // magenta (--pink)
  },
  // 25.12: rosso e oro della locandina (.tema-rosso)
  rosso: {
    '#e9e7e3': '#260505',   // fondo esterno
    '#f3f2ef': '#4b0c0c',   // carta (--paper); è anche il testo del bottone principale
    '#ffffff': '#360808',   // riquadri e bottoni secondari (--paper-2)
    '#121212': '#f3bb62',   // testo, bordi, bottone principale (--ink)
    '#5f5b56': '#dfa88e',   // testo secondario (--muted)
    '#d6d3ce': '#7d4526',   // linee
    '#e5249a': '#ffe0a8', '#f0307f': '#ffe0a8'   // accenti: oro chiaro, il magenta sul rosso si legge male
  }
};
function temaMail_(html, tema) {
  var t = tema && TEMI_MAIL[tema];
  if (!t) return html;
  return html.replace(/#(e9e7e3|f3f2ef|ffffff|121212|5f5b56|d6d3ce|e5249a|f0307f)\b/gi, function (c) { return t[c.toLowerCase()]; });
}

// o.iscrittiPrima ('yyyy-MM-dd'): solo i contatti con la prima conferma (colonna "creato") prima di quel giorno, ora italiana.
// o.senzaPass: niente mail a chi ha già un pass per la serata (qualsiasi riga del foglio Pass non annullata).
function filtroInvito_(db, s, o) {
  var limite = o.iscrittiPrima ? Utilities.parseDate(o.iscrittiPrima + ' 00:00', TZ, 'yyyy-MM-dd HH:mm') : null;
  var conPass = {};
  db.Pass.forEach(function (r) { if (r.serata === s.id && r.email_norm && r.stato !== 'annullato') conPass[r.email_norm] = true; });
  return function (c) {
    if (o.senzaPass && conPass[c.email_norm]) return false;
    if (!limite) return true;
    var d = c.creato instanceof Date ? c.creato : new Date(c.creato);
    return !isNaN(d) && String(c.creato) !== '' && d < limite;
  };
}

// Quanti riceverebbero la mail d'invito, senza inviare niente (solo numeri, per la pagina di stato)
function contaInvito_(serata, o) {
  var db = carica_(['Serate', 'Pass', 'Gruppi', 'Contatti']);
  var s = serata_(db, serata);
  var noPass = {};
  db.Pass.forEach(function (r) { if (r.email_norm && !vero_(r.newsletter)) noPass[r.email_norm] = true; });
  var iscritti = db.Contatti.filter(function (c) { return c.email_norm && c.email && vero_(c.newsletter) && !noPass[c.email_norm]; });
  var conta = function (oo) { var f = filtroInvito_(db, s, oo); return iscritti.filter(f).length; };
  // il giorno dopo il limite: per contare anche chi si è iscritto il giorno stesso
  var giorno = o.iscrittiPrima ? Utilities.formatDate(new Date(Utilities.parseDate(o.iscrittiPrima + ' 12:00', TZ, 'yyyy-MM-dd HH:mm').getTime() + 86400000), TZ, 'yyyy-MM-dd') : '';
  PropertiesService.getScriptProperties().setProperty('INVITO_CONTEGGIO', new Date().toISOString().slice(0, 16) + ' ' + serata +
    ': iscritti alla newsletter ' + iscritti.length +
    ' · senza pass per la serata ' + conta({ senzaPass: true }) +
    ' · iscritti prima del ' + o.iscrittiPrima + ' ' + conta({ iscrittiPrima: o.iscrittiPrima }) +
    ' · entrambe le cose (riceveranno la mail) ' + conta(o) +
    (giorno ? ' · se valesse anche chi si è iscritto il giorno stesso ' + conta({ senzaPass: o.senzaPass, iscrittiPrima: giorno }) : ''));
}

function testoInvito_(nome, s, o, pass) {
  if (o.compatta) {
    return (pass ? 'Il tuo pass: ' + linkPass_(pass.chiave) : (o.passTesto || 'Prenota il pass gratuito') + ': ' + (o.linkPass || CONFIG.sito + '/#prenota') +
      (o.notaPass ? ' (' + o.notaPass.titolo + ' ' + o.notaPass.testo + ')' : '')) +
      o.bottoni.map(function (b) { return ' — ' + b.testo + ': ' + b.href; }).join('') + '\n\n' +
      'Ciao ' + nome + ',\n' + o.racconto + '\n\n' + giorno_(fineSerata_(s)) + ', ' + o.orario + ', ' + s.luogo + '. Ingresso: ' +
      o.ingresso.charAt(0).toLowerCase() + o.ingresso.slice(1) + '.';
  }
  return 'Ciao ' + nome + ', ' + o.invito + ' ' + giorno_(fineSerata_(s)) + ', ' + o.orario + ', ' + String(s.luogo).split(',')[0] + '. ' +
    o.programma.map(function (p) { return (p.ora ? p.ora + ' ' : '') + p.nome; }).join(' · ') + '. ' +
    (o.senzaPassSerata ? 'Ingresso: ' + o.ingresso.charAt(0).toLowerCase() + o.ingresso.slice(1) + '.' : pass ? 'Il tuo pass: ' + linkPass_(pass.chiave) : 'Il pass è gratuito: ' + CONFIG.sito + '/#prenota') + ' — ' +
    o.bottoni.map(function (b) { return b.testo + ': ' + b.href; }).join(' — ');
}

// o.notaPass { titolo, testo } (4.12, richiesta dell'utente 03.12): avviso in evidenza sotto i bottoni, solo a chi non ha il pass
function notaPass_(n) {
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 0"><tr>' +
    '<td style="padding:14px 16px;border-radius:14px;background:#ffffff;border-left:4px solid #e5249a;font-size:15px;line-height:1.45;color:#121212">' +
    '<strong>' + esc_(n.titolo) + '</strong> ' + esc_(n.testo) + '</td></tr></table>';
}

// o.collaborazione { titolo, src, alt } (25.12): grafica di chi organizza la serata con noi, sotto il bottone del pass
function collaborazione_(c) {
  return '<div style="height:20px;line-height:20px">&nbsp;</div>' + kicker_(esc_(c.titolo)) +
    '<a href="' + CONFIG.sito + '/?da=newsletter"><img src="' + CONFIG.sito + '/assets/' + c.src + '" width="470" alt="' + esc_(c.alt) +
    '" style="display:block;width:100%;max-width:470px;height:auto;margin:10px 0 0;border:0;border-radius:14px"></a>';
}

function emailInvito_(nome, s, o, pass) {
  var a = function (href, t) { return '<a href="' + href + '" style="color:#121212;text-decoration:underline">' + t + '</a>'; };
  var luogo = String(s.luogo).split(',')[0];
  // o.senzaPassSerata (13.11): serata senza pass, niente bottone del pass; o.ingresso va nella riga "Ingresso"
  var dettagli = dettagli_({ orario: o.orario, luogo: s.luogo, senzaPass: s.senzaPass, ingresso: o.ingresso }, giorno_(fineSerata_(s)));
  // programma: ora a sinistra, nome (con link) e una riga sotto
  var programma = '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;font-size:15px">' +
    o.programma.map(function (p) {
      var nomi = p.link ? a(p.link, esc_(p.nome)) : (p.artisti || [p]).map(function (x) { return x.link ? a(x.link, esc_(x.nome)) : esc_(x.nome); }).join(' · ');
      return '<tr><td style="padding:10px 0;border-top:1px solid #d6d3ce;width:56px;vertical-align:top;font-weight:700;font-size:14px">' + (p.ora || '') + '</td>' +
        '<td style="padding:10px 0;border-top:1px solid #d6d3ce;vertical-align:top"><span style="font-weight:700">' + nomi + '</span>' +
        (p.nota ? '<br><span style="font-size:13px;color:#5f5b56">' + esc_(p.nota) + '</span>' : '') + '</td></tr>';
    }).join('') + '</table>';
  // o.compatta (27.11, richiesta dell'utente 25.11): sotto la locandina subito il bottone del pass e quello della prenotazione,
  // poi la spiegazione con i dettagli, e basta: niente programma, riquadri e link in fondo
  if (o.compatta) {
    // o.linkPass (11.12): link del pass con la fonte (?da=newsletter); senza, quello di sempre
    var bottonePass = pass ? bottone_(linkPass_(pass.chiave), 'Apri il tuo pass')
      : bottone_(o.linkPass || CONFIG.sito + '/#prenota', o.passTesto ? '<span style="font-size:14px;white-space:nowrap">' + esc_(o.passTesto) + '</span>' : 'Prenota il pass gratuito');
    var corpoCompatto =
      bottonePass +
      (o.collaborazione ? collaborazione_(o.collaborazione) : '') +
      (!pass && o.notaPass ? notaPass_(o.notaPass) + '<div style="height:16px;line-height:16px">&nbsp;</div>' : '') +
      o.bottoni.map(function (b) { return bottone_(b.href, esc_(b.testo), true); }).join('') +
      (pass ? nota_('Hai già il pass per questa serata: all\'ingresso mostra il QR.') : '') +
      '<div style="height:20px;line-height:20px">&nbsp;</div>' +
      kicker_(Utilities.formatDate(fineSerata_(s), TZ, 'dd.MM') + ' · ' + esc_(luogo)) +
      titolo_(o.titolo) +
      paragrafo_('Ciao ' + esc_(nome) + ',') +
      paragrafo_(o.racconto) +
      dettagli;
    return layout_({ banner: o.locandina, bannerAlt: o.locandinaAlt, anteprima: o.anteprima, corpo: corpoCompatto, sopra: o.passSopra ? bottonePass : '', s: { titolo: '' }, newsletter: true });
  }
  var corpo =
    kicker_(Utilities.formatDate(fineSerata_(s), TZ, 'dd.MM') + ' · ' + esc_(luogo)) +
    titolo_(o.titolo) +
    paragrafo_('Ciao ' + esc_(nome) + ',') +
    paragrafo_(o.racconto) +
    dettagli +
    (o.senzaPassSerata ? ''
      : pass
      ? bottone_(linkPass_(pass.chiave), 'Apri il tuo pass') + nota_('Hai già il pass per questa serata: all\'ingresso mostra il QR.')
      : bottone_(CONFIG.sito + '/#prenota', 'Prenota il pass gratuito')) +
    '<p style="margin:28px 0 0;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#5f5b56">Programma</p>' +
    programma +
    o.bottoni.map(function (b) {
      return riquadro_('<p style="margin:0 0 6px;font-size:15px;font-weight:700">' + esc_(b.titolo) + '</p>' +
        '<p style="margin:0 0 14px;font-size:14px;line-height:1.5">' + esc_(b.descrizione) + '</p>' + bottone_(b.href, esc_(b.testo), true));
    }).join('') +
    nota_(a(o.mappa, 'Come arrivare al ' + esc_(luogo)) + ' · ' + a(o.instagram, 'bolla® su Instagram') + ' · ' +
      a(CONFIG.sito + '/vibes.html', o.vibesTesto || 'Le Vibes della prima serata'));
  return layout_({ banner: o.locandina, bannerAlt: o.locandinaAlt, anteprima: o.anteprima, corpo: corpo, s: { titolo: '' }, newsletter: true });
}

// testi della mail d'invito al 6.11 (come la pagina: js/config.js, serata 2026-11-06)
var INVITO_06_11 = {
  base: function () {
    return {
      oggetto: 'Venerdì 6 novembre torna bolla®: samba, cena colombiana e Tavola Cunzata',
      anteprima: 'Workshop di samba, cena colombiana, Tavola Cunzata dal vivo, jam session e selezioni fino a tardi',
      locandina: 'locandine/2026-11-06-serata.jpg',
      locandinaAlt: 'Locandina di bolla® del 6 novembre 2026',
      titolo: 'Ti aspettiamo nella bolla®',
      racconto: 'Venerdì 6 novembre si parte alle 19:00 con il workshop di samba e percussioni, poi la cena colombiana di Marina, ' +
        'Tavola Cunzata che registra dal vivo, la jam session e le selezioni di Milenaria e Dario Aiello fino a tardi.',
      invito: 'ti aspettiamo alla seconda serata di bolla®:',
      orario: 'dalle 19:00',
      mappa: 'https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania',
      instagram: 'https://www.instagram.com/bbbbolla/',
      // destinatari (richiesta dell'utente, 05.11): iscritti entro il 30.10 compreso e senza pass per il 6.11
      iscrittiPrima: '2026-10-31',
      senzaPass: true,
      programma: [
        { ora: '19:00', nome: 'Workshop di samba e percussioni', link: 'https://www.instagram.com/sambazita_/', nota: 'a cura di Sambazita · su prenotazione' },
        { ora: '20:00', nome: 'Cena colombiana', link: CONFIG.sito + '/6nov-tavolacunzata/', nota: 'con Marina dell’Antojito Colombiano · 15€ con bevanda, su prenotazione' },
        { ora: '21:00', nome: 'Tavola Cunzata', link: 'https://www.instagram.com/tavolacunzata.podcast/', nota: 'live podcast con Marina dell’Antojito Colombiano' },
        { ora: '22:00', nome: 'Live Jam Session', nota: 'con l’orchestra del podcast' },
        { ora: '23:30', nome: 'Milenaria · Dario Aiello', nota: 'selezioni musicali: cumbia · downtempo · elettronica',
          artisti: [{ nome: 'Milenaria', link: 'https://www.instagram.com/milenaria.sur/' }, { nome: 'Dario Aiello', link: 'https://www.instagram.com/darioaiello77/' }] },
        { nome: 'Vini Manciaciumi', link: 'https://www.instagram.com/manciaciumi.etna/', nota: 'cantina del giorno' },
        { nome: 'MONAMOUR', nota: 'cucina dalle 19 alle 23' }
      ],
      bottoni: [
        { titolo: 'Workshop di samba e percussioni · 19:00', descrizione: 'Con la Scuola Popolare Sambazita. Aperto a tutti, nessuna esperienza richiesta.',
          testo: 'Prenota il workshop', href: CONFIG.sito + '/prenota.html?e=samba-2026-11-06' },
        { titolo: 'Cena colombiana · 20:00', descrizione: 'Arroz con pollo, empanadas e bebida “La Colombiana”, anche in versione veggy. 15€ con bevanda inclusa.',
          testo: 'Prenota la cena', href: CONFIG.sito + '/6nov-tavolacunzata/' }
      ]
    };
  },
  prova: function (a) { var o = INVITO_06_11.base(); o.prova = a; return o; },
  tutti: function () { return INVITO_06_11.base(); }
};

// testi della mail di recap del 13.11 a tutti gli iscritti alla newsletter (richiesta dell'utente, 12.11; come la pagina:
// js/config.js, serata 2026-11-13). Serata senza pass: ingresso libero prima di mezzanotte, 10€ dopo.
var INVITO_13_11 = {
  base: function () {
    return {
      oggetto: 'Venerdì 13/11 a bolla®: Cucina Romantica, conduction e danza e il live di My friend Dario',
      anteprima: 'Cena con Cucina Romantica, workshop di conduction e danza, live e DJ set. Gratis prima di mezzanotte.',
      locandina: 'locandine/2026-11-13-serata.jpg',
      locandinaAlt: 'Locandina di bolla® del 13 novembre 2026',
      titolo: 'Ti aspettiamo nella bolla®',
      racconto: 'Venerdì 13 novembre si parte alle 19:00 con il workshop di conduction e danza di Andrea Liotta e Gaia Centamore ' +
        'e la cena di Cucina Romantica. Alle 22:00 il live di My friend Dario con Andrea Liotta, poi il DJ set di Franzuá fino a tardi. ' +
        'Nel bicchiere, i vini Tre.Mi.La consigliati da Valerio Brunetto.',
      invito: 'ti aspettiamo a bolla®',
      orario: 'dalle 19:00',
      senzaPassSerata: true,
      ingresso: 'Gratis prima di mezzanotte, 10€ dopo mezzanotte',
      mappa: 'https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania',
      instagram: 'https://www.instagram.com/bbbbolla/',
      vibesTesto: 'Le Vibes delle serate passate',
      programma: [
        { ora: '19:00', nome: 'Workshop di conduction e danza', link: CONFIG.sito + '/prenota.html?e=conduction-2026-11-13',
          nota: 'a cura di Andrea Liotta e Gaia Centamore · su prenotazione' },
        { ora: '19:00', nome: 'Cena con Cucina Romantica', link: CONFIG.sito + '/13nov-cucinaromantica/', nota: 'piattini di stagione · su prenotazione' },
        { ora: '22:00', nome: 'My friend Dario + Andrea Liotta', nota: 'live',
          artisti: [{ nome: 'My friend Dario', link: 'https://www.instagram.com/myfriend.dario/' }, { nome: 'Andrea Liotta', link: 'https://www.instagram.com/andrea_liotta_music/' }] },
        { ora: '23:30', nome: 'Franzuá', link: 'https://www.instagram.com/franzua_imagerie/', nota: 'DJ set: downtempo · cumbia · afrobeat' },
        { nome: 'Vini Tre.Mi.La', link: 'https://tremilawine.com', nota: 'di Gloria Di Paola · consigliati da Valerio Brunetto, host' }
      ],
      bottoni: [
        { titolo: 'Workshop di conduction e danza · 19:00', descrizione: 'Il corpo suona, il suono muove: un direttore, un gruppo di musicisti ' +
          'e uno di danzatori compongono dal vivo. Per tutti: serve solo la voglia di ascoltare. Posti limitati.',
          testo: 'Prenota il workshop', href: CONFIG.sito + '/prenota.html?e=conduction-2026-11-13' },
        { titolo: 'Cena con Cucina Romantica · dalle 19:00', descrizione: 'Piattini di stagione con ingredienti del territorio ed erbe spontanee, ' +
          'dall’antipasto al dolce. Posti limitati.',
          testo: 'Prenota il tavolo', href: CONFIG.sito + '/13nov-cucinaromantica/' }
      ]
    };
  },
  prova: function (a) { var o = INVITO_13_11.base(); o.prova = a; return o; },
  tutti: function () { return INVITO_13_11.base(); }
};

// testi della mail d'invito al 27.11 a tutti gli iscritti alla newsletter (richiesta dell'utente, 25.11; come la pagina:
// js/config.js, serata 2026-11-27). Serata con pass gratuito: chi ce l'ha già vede "Apri il tuo pass".
// Orari del live e del DJ set non ancora decisi: nel programma restano senza ora.
var INVITO_27_11 = {
  base: function () {
    var psimposio = CONFIG.sito + '/prenota.html?e=psimposio-2026-11-27';
    return {
      oggetto: 'Venerdì 27/11 a bolla®: Stare in bolla, Officina Tropicale e il DJ set di Mycelium Collective',
      anteprima: 'Psicoaperitivo sul flow con Psi.mposio, il live di Officina Tropicale e il DJ set fino a tardi. Pass gratuito.',
      locandina: 'locandine/2026-11-27-serata.jpg',
      locandinaAlt: 'Locandina di bolla® del 27 novembre 2026',
      titolo: 'Ti aspettiamo nella bolla®',
      racconto: 'Venerdì 27 novembre si parte alle 19:00 con lo psicoaperitivo di Psi.mposio: un salotto psicologico attorno ai tavoli ' +
        'per parlare di cosa vuol dire stare in bolla e seguire il proprio flow. Poi il live & impro di Officina Tropicale ' +
        'e il DJ set di Franzuá e Andrea Guglielmino (Mycelium Collective) fino a tardi. ' +
        'Nel bicchiere il vino del giorno di Cantina Tre.Mi.La, in cucina monAmour dalle 19 alle 23.',
      invito: 'ti aspettiamo a bolla®',
      compatta: true,
      orario: 'dalle 19:00',
      ingresso: 'Gratuito con pass · 5€ al botteghino dopo le 22:30',
      mappa: 'https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania',
      instagram: 'https://www.instagram.com/bbbbolla/',
      vibesTesto: 'Le Vibes delle serate passate',
      programma: [
        { ora: '19:00', nome: 'Stare in bolla — cos’è il flow?', link: psimposio, nota: 'psicoaperitivo a cura di Psi.mposio · 6€, su prenotazione' },
        { nome: 'Officina Tropicale', link: CONFIG.sito, nota: 'live & impro · Karen Ramirez, Roberto Oliveri, Maria Conticello, Dario Aiello' },
        { nome: 'Franzuá · Andrea Guglielmino', nota: 'DJ set · Mycelium Collective',
          artisti: [{ nome: 'Franzuá', link: 'https://www.instagram.com/franzua_imagerie/' }, { nome: 'Andrea Guglielmino' }] },
        { nome: 'Cantina Tre.Mi.La', link: 'https://tremilawine.com', nota: 'vino del giorno · di Gloria Di Paola' },
        { nome: 'monAmour', nota: 'cucina dalle 19 alle 23' }
      ],
      bottoni: [
        { titolo: 'Psicoaperitivo “Stare in bolla” · 19:00', descrizione: 'Con le psicoterapeute Marika Toscano e Giuliana Palmieri: ' +
          'come riconoscere la bolla, come entrarci, come uscirne. Contributo 6€, posti limitati.',
          testo: 'Prenota lo psicoaperitivo di Psi.mposio', href: psimposio }
      ]
    };
  },
  prova: function (a) { var o = INVITO_27_11.base(); o.prova = a; return o; },
  tutti: function () { return INVITO_27_11.base(); },
  senzaPass: function () { var o = INVITO_27_11.base(); o.senzaPass = true; return o; }
};

// promemoria della serata del 4.12 a tutti gli iscritti alla newsletter (richiesta dell'utente, 03.12: "ricordare la serata
// di domani a tutti i contatti"), anche a chi ha già il pass, che trova "Apri il tuo pass". Stessa forma compatta del 27.11,
// testi dalla line-up di js/config.js (serata 2026-12-04). Pass singoli, niente gruppi.
var INVITO_04_12 = {
  base: function () {
    var workshop = CONFIG.sito + '/prenota.html?e=stereocool-2026-12-04';
    return {
      oggetto: 'Domani a bolla®: STEREOCOOL, Liotru Afro Beat e il DJ set di Poliritmia, Kabir e Cape Coral',
      anteprima: 'Venerdì 4/12 dalle 19:00 al MONO: workshop di produzione musicale, live afrobeat e DJ set fino a tardi. Pass gratuito.',
      locandina: 'locandine/2026-12-04-serata.jpg',
      locandinaAlt: 'Locandina di bolla® del 4 dicembre 2026',
      titolo: 'Domani ti aspettiamo nella bolla®',
      racconto: 'Domani, venerdì 4 dicembre, la bolla® torna al MONO. Alle 19:30 c’è “Dall’idea al suono”, il workshop di produzione ' +
        'musicale di Andrea Cipria (STEREOCOOL): fare musica con le proprie orecchie, dall’idea al brano finito. Contributo 8€, posti limitati. ' +
        'Alle 22:30 il live & impro dei Liotru Afro Beat, tra groove afrobeat, balafon, djembe e kamale n’goni, ' +
        'poi dalle 00:30 il DJ set di Poliritmia, Kabir e Cape Coral fino a tardi. In cucina monAmour dalle 19 alle 23.',
      invito: 'domani ti aspettiamo a bolla®',
      compatta: true,
      // pass singoli dal 4.12 (richiesta dell'utente, 03.12): nota sotto il bottone del pass
      notaPass: { titolo: 'Novità: niente più gruppi da tre.', testo: 'Il pass ora lo stacchi direttamente, solo per te, ' +
        'senza aspettare che si iscrivano gli amici.' },
      orario: 'dalle 19:00',
      ingresso: 'Gratuito con pass · 5€ al botteghino dopo le 22:30',
      mappa: 'https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania',
      instagram: 'https://www.instagram.com/bbbbolla/',
      vibesTesto: 'Le Vibes delle serate passate',
      programma: [
        { ora: '19:30', nome: 'Dall’idea al suono', link: workshop, nota: 'workshop con STEREOCOOL · 8€, su prenotazione' },
        { ora: '22:30', nome: 'Liotru Afro Beat', link: CONFIG.sito, nota: 'live & impro' },
        { ora: '00:30', nome: 'Poliritmia · Kabir · Cape Coral', nota: 'DJ set',
          artisti: [{ nome: 'Poliritmia', link: 'https://www.instagram.com/poliritmia/' }, { nome: 'Kabir', link: 'https://www.instagram.com/pierlupunto/' },
            { nome: 'Cape Coral', link: 'https://www.instagram.com/_cutra/' }] },
        { nome: 'monAmour', nota: 'cucina dalle 19 alle 23' }
      ],
      bottoni: [
        { titolo: 'Workshop “Dall’idea al suono” · 19:30', descrizione: 'Produzione musicale con Andrea Cipria (STEREOCOOL). ' +
          'Ogni età, ogni DAW. Contributo 8€, posti limitati.', testo: 'Prenota il workshop con STEREOCOOL', href: workshop }
      ]
    };
  },
  prova: function (a) { var o = INVITO_04_12.base(); o.prova = a; return o; },
  tutti: function () { return INVITO_04_12.base(); },
  senzaPass: function () { var o = INVITO_04_12.base(); o.senzaPass = true; return o; }
};

// promemoria della serata dell'11.12 a tutti gli iscritti alla newsletter (richiesta dell'utente, 10.12), anche a chi ha già
// il pass, che trova "Apri il tuo pass". Stessa forma compatta del 4.12, testi dalla line-up di js/config.js (serata 2026-12-11).
// Il workshop di sale aromatico è nella locandina ma è tolto dal sito: nella mail resta solo la locandina, il testo non lo cita (scelta dell'utente).
var INVITO_11_12 = {
  base: function () {
    var manga = CONFIG.sito + '/prenota.html?e=manga-2026-12-11&da=newsletter';
    var drum = CONFIG.sito + '/prenota.html?e=drumcircle-2026-12-11&da=newsletter';
    return {
      oggetto: 'Domani a bolla®: workshop, Officina Tropicale e il DJ set di Turkistan, Parallel e Franzuá',
      anteprima: 'Venerdì 11/12 dalle 19:00 al MONO: manga, Drum Circle, live & impro e DJ set fino a tardi. Pass gratuito.',
      locandina: 'locandine/2026-12-11-serata.jpg',
      locandinaAlt: 'Locandina di bolla® dell’11 dicembre 2026',
      titolo: 'Domani ti aspettiamo nella bolla®',
      racconto: 'Domani, venerdì 11 dicembre, la bolla® torna al MONO. Dalle 19:00 i workshop: “Disegna il tuo Yonkoma”, ' +
        'il fumetto in quattro vignette con CHE (contributo 20€, materiale incluso), e il Drum Circle con Romina Adorno Pincha, ' +
        'tamburi e percussioni in cerchio senza bisogno di esperienza (contributo 8€). Posti limitati, su prenotazione. ' +
        'Poi il live & impro di Officina Tropicale e dalle 00:30 il DJ set di Turkistan, Parallel e Franzuá fino a tardi. ' +
        'In cucina monAmour dalle 19 alle 23.',
      invito: 'domani ti aspettiamo a bolla®',
      compatta: true,
      linkPass: CONFIG.sito + '/?da=newsletter#prenota',
      orario: 'dalle 19:00',
      ingresso: 'Gratuito con pass · 5€ al botteghino dopo le 22:30',
      mappa: 'https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania',
      instagram: 'https://www.instagram.com/bbbbolla/',
      vibesTesto: 'Le Vibes delle serate passate',
      programma: [
        { ora: '19:00', nome: 'Disegna il tuo Yonkoma', link: manga, nota: 'workshop di manga con CHE · 20€, su prenotazione' },
        { ora: '19:00', nome: 'Drum Circle', link: drum, nota: 'workshop con Romina Adorno Pincha · 8€, su prenotazione' },
        { nome: 'Officina Tropicale', link: CONFIG.sito, nota: 'live & impro' },
        { ora: '00:30', nome: 'Turkistan · Parallel · Franzuá', nota: 'DJ set',
          artisti: [{ nome: 'Turkistan', link: 'https://www.instagram.com/turki__stan/' }, { nome: 'Parallel', link: 'https://www.instagram.com/parallel_release/' },
            { nome: 'Franzuá', link: 'https://www.instagram.com/franzua_imagerie/' }] },
        { nome: 'monAmour', nota: 'cucina dalle 19 alle 23' }
      ],
      bottoni: [
        { titolo: 'Workshop “Disegna il tuo Yonkoma” · 19:00', descrizione: 'Il fumetto in quattro vignette con CHE. ' +
          'Contributo 20€, materiale incluso, posti limitati.', testo: 'Prenota il workshop di manga', href: manga },
        { titolo: 'Drum Circle · 19:00', descrizione: 'Tamburi e percussioni in cerchio con Romina Adorno Pincha. ' +
          'Senza esperienza. Contributo 8€, posti limitati.', testo: 'Prenota il Drum Circle', href: drum }
      ]
    };
  },
  prova: function (a) { var o = INVITO_11_12.base(); o.prova = a; return o; },
  tutti: function () { return INVITO_11_12.base(); },
  senzaPass: function () { var o = INVITO_11_12.base(); o.senzaPass = true; return o; }
};

// promemoria della serata del 18.12 agli iscritti alla newsletter (richiesta dell'utente, 17.12: "mail di recap da mandare ai contatti").
// Stessa forma compatta dell'11.12, testi dalla line-up di js/config.js (serata 2026-12-18). Orari di live (22:30) e DJ set (00:30) dall'utente, 17.12.
var INVITO_18_12 = {
  base: function () {
    var ojo = CONFIG.sito + '/prenota.html?e=ojodedios-2026-12-18&da=newsletter';
    var lino = CONFIG.sito + '/prenota.html?e=linoleum-2026-12-18&da=newsletter';
    var cena = CONFIG.sito + '/18dic-cucinaromantica/?da=newsletter';
    return {
      oggetto: 'Domani a bolla®: Cratere Centrale live, workshop e il DJ set di Franco Corica, Franzuá e Barbarella le Mariage',
      anteprima: 'Venerdì 18/12 dalle 19:00 al MONO: Ojo de Dios, linoleum, Cucina Romantica, live e DJ set fino a tardi. Pass gratuito.',
      locandina: 'locandine/2026-12-18-serata.jpg',
      locandinaAlt: 'Locandina di bolla® del 18 dicembre 2026',
      titolo: 'Domani ti aspettiamo nella bolla®',
      racconto: 'Domani, venerdì 18 dicembre, la bolla® torna al MONO. Dalle 19:00 i workshop: “Come creare il tuo Ojo de Dios” ' +
        'con Alessia Volpe, fili di lana colorata intrecciati su bastoncini di legno, e “Apprendi l’arte del linoleum” con Agata Vitale, ' +
        'per incidere e stampare la tua matrice (contributo 10€ ciascuno, posti limitati, su prenotazione). ' +
        'In cucina il pop-up delle feste di Cucina Romantica & Valerio Brunetto, dalle 19 alle 23 (meglio prenotare il tavolo). ' +
        'Alle 22:30 il live di Cratere Centrale, funk e jazz su ritmi broken beat, house e hip hop, e dalle 00:30 il DJ set di Franco Corica, ' +
        'Franzuá e Barbarella le Mariage fino a tardi.',
      invito: 'domani ti aspettiamo a bolla®',
      compatta: true,
      tema: 'neon',   // stessa palette della home (richiesta dell'utente, 17.12)
      linkPass: CONFIG.sito + '/?da=newsletter#prenota',
      orario: 'dalle 19:00',
      ingresso: 'Gratuito con pass · 5€ al botteghino dopo le 22:30',
      mappa: 'https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania',
      instagram: 'https://www.instagram.com/bbbbolla/',
      vibesTesto: 'Le Vibes delle serate passate',
      programma: [
        { ora: '19:00', nome: 'Come creare il tuo Ojo de Dios', link: ojo, nota: 'workshop con Alessia Volpe · 10€, su prenotazione' },
        { ora: '19:00', nome: 'Apprendi l’arte del linoleum', link: lino, nota: 'workshop con Agata Vitale · 10€, su prenotazione' },
        { ora: '19:00', nome: 'Cucina Romantica & Valerio Brunetto', link: cena, nota: 'pop-up delle feste, cucina dalle 19 alle 23' },
        { ora: '22:30', nome: 'Cratere Centrale', link: 'https://www.instagram.com/craterecentrale/', nota: 'live' },
        { ora: '00:30', nome: 'Franco Corica · Franzuá · Barbarella le Mariage', nota: 'DJ set',
          artisti: [{ nome: 'Franco Corica' }, { nome: 'Franzuá', link: 'https://www.instagram.com/franzua_imagerie/' },
            { nome: 'Barbarella le Mariage', link: 'https://www.instagram.com/barbarella_lemariage/' }] }
      ],
      bottoni: [
        { titolo: 'Workshop “Come creare il tuo Ojo de Dios” · 19:00', descrizione: 'Con Alessia Volpe. ' +
          'Contributo 10€, posti limitati.', testo: 'Prenota Ojo de Dios', href: ojo },
        { titolo: 'Workshop “Apprendi l’arte del linoleum” · 19:00', descrizione: 'Con Agata Vitale. Porta un bozzetto: la matrice è A6. ' +
          'Contributo 10€, posti limitati.', testo: 'Prenota il linoleum', href: lino },
        { titolo: 'Cucina Romantica & Valerio Brunetto · 19–23', descrizione: 'Il pop-up delle feste, menù alla carta.',
          testo: 'Prenota il tavolo', href: cena }
      ]
    };
  },
  prova: function (a) { var o = INVITO_18_12.base(); o.prova = a; return o; },
  tutti: function () { return INVITO_18_12.base(); },
  senzaPass: function () { var o = INVITO_18_12.base(); o.senzaPass = true; return o; }
};

// invito alla serata del 25.12 (richiesta dell'utente, 23.12). Forma compatta del 18.12, palette rosso/oro della locandina.
// Il pass qui è un ridotto (5€ invece di 10€ dalle 22:00), non un ingresso gratuito: o.passTesto cambia il bottone.
var INVITO_25_12 = {
  base: function () {
    return {
      oggetto: 'Natale in Bolla con Electro Hamad, Bluemarina, BELLIFRESCHI, Franzuá e Dario',
      anteprima: 'Venerdì 25/12 dalle 20:00 al MONO. Ingresso gratuito fino alle 22:00, poi 10€ o 5€ con pass.',
      locandina: 'locandine/2026-12-25-serata.jpg',
      locandinaAlt: 'Locandina di bolla® del 25 dicembre 2026',
      titolo: 'La sera di Natale ti aspettiamo nella bolla®',
      racconto: 'Venerdì 25 dicembre la bolla® torna al MONO, in collaborazione con BELLIFRESCHI. Porte aperte dalle 20:00. Alle 21:00 il DJ set di Franzuá. ' +
        'Alle 22:30 il live di Electro Hamad, cantautore, produttore e polistrumentista giordano-palestinese: maqam arabi, ritmi techno e suoni acid, ' +
        'con strumenti tradizionali come oud, saz e buzuq. ' +
        'A mezzanotte il DJ set di Bluemarina, nata sulle rive dello Stretto di Messina e resident del Magick Bar di Roma, ' +
        'e dalle 02:30 quello di Dario Aiello. ' +
        'Fino alle 22:00 l’ingresso è gratuito per tutti. Se arrivi dopo, con il pass entri a 5€ invece di 10€: ' +
        'puoi chiederlo sul sito fino alle 22:00 del 25 dicembre.',
      invito: 'ti aspettiamo a bolla®',
      compatta: true,
      tema: 'rosso',
      passTesto: 'PASS RIDOTTO - RISPARMIA 5€',   // testo dell'utente, 24.12
      linkPass: CONFIG.sito + '/?da=newsletter#prenota',
      orario: 'dalle 20:00',
      ingresso: 'Gratuito fino alle 22:00 · poi 10€, ridotto 5€ con pass',
      passSopra: true,   // bottone del pass anche sopra la locandina
      // grafica della collaborazione intera, subito dopo il bottone del pass sotto la locandina
      collaborazione: { titolo: 'In collaborazione con BELLIFRESCHI', src: 'locandine/2026-12-25-bellifreschi.jpg',
        alt: 'Grafica rosa e blu della serata del 25.12.26 al MONO: BELLIFRESCHI, Costa e Normanno' },
      programma: [],
      bottoni: []
    };
  },
  prova: function (a) { var o = INVITO_25_12.base(); o.prova = a; return o; },
  tutti: function () { return INVITO_25_12.base(); },
  senzaPass: function () { var o = INVITO_25_12.base(); o.senzaPass = true; return o; }
};

// testi della mail Vibes del 30.10
var VIBES_30_10 = {
  base: function () {
    return {
      racconto: 'Venerdì 30 ottobre abbiamo iniziato con la prima serata di bolla®: il workshop di cumbia colombiana, ' +
        'il live di Selva Cosmica e le selezioni di Franzuà e Dario Aiello fino a tardi.',
      prossima: '2026-11-06',
      prossimaTesto: 'con un workshop, la cena colombiana di Tavola Cunzata e un DJ set fino a tardi'
    };
  },
  prova: function (a) { var o = VIBES_30_10.base(); o.prova = a; return o; },
  tutti: function () { return VIBES_30_10.base(); }
};

function oggettoVibes_() {
  return 'Grazie per essere entrati nella bolla®';
}

function testoVibes_(nome, s) {
  return 'Ciao ' + nome + ', grazie per la serata di bolla® del ' + dataBreve_(s) + '. ' +
    'Foto e video della serata sono sul sito, nella sezione Vibes: ' + linkVibes_(s) + ' — ' +
    'Ti riconosci in una foto e preferisci che non ci sia? Rispondi a questa email e la togliamo.';
}

function linkVibes_(s) { return CONFIG.sito + '/vibes.html#' + s.id; }

function emailVibes_(nome, s, o) {
  var dopo = o.dopo;
  var luogo = String(s.luogo).split(',')[0];
  var corpo =
    kicker_(Utilities.formatDate(fineSerata_(s), TZ, 'dd.MM') + ' · ' + esc_(luogo)) +
    titolo_('Grazie per esserci stati') +
    paragrafo_('Ciao ' + esc_(nome) + ',') +
    paragrafo_(o.racconto) +
    bottone_(linkVibes_(s), 'Guarda le Vibes') +
    (dopo ? riquadro_(
      '<p style="margin:0 0 6px;font-size:15px;font-weight:700">Prossima serata: ' + esc_(giorno_(fineSerata_(dopo))) + '</p>' +
      '<p style="margin:0 0 14px;font-size:14px;line-height:1.5">Al ' + esc_(String(dopo.luogo).split(',')[0]) + ', ' + esc_(dopo.orario) +
        (o.prossimaTesto ? ', ' + o.prossimaTesto : '') + '. Il pass è gratuito: prenotalo sul sito.</p>' +
      bottone_(CONFIG.sito + '/#prenota', 'Prenota il pass', true)) : '') +
    nota_('Ti riconosci in una foto e preferisci che non ci sia? Rispondi a questa email e la togliamo.');
  return layout_({ banner: 'banner-sfera.jpg', anteprima: 'Foto e video del ' + giorno_(fineSerata_(s)).replace(/^\S+ /, '') + ' sono sul sito',
    corpo: corpo, s: { titolo: '' }, newsletter: true });   // niente titolo della serata in fondo (richiesta dell'utente)
}

/* ============================================================
   Serate e automazioni
   Ogni serata è una riga del foglio Serate (menu bolla® → Nuova serata…). Colonne facoltative, vuote = valore di CONFIG:
     orario, luogo, senza_pass        testi delle email (senza_pass "-" = nessun ingresso senza pass)
     ingresso                         riga "Ingresso" delle email al posto di "<senza_pass> · Gratuito con pass" (es. pass ridotto)
     chiusura_pass, chiusura_gruppi   HH:mm del giorno della serata
   Automazioni, vuote = spente. Una o più ore separate da virgola; ognuna parte una volta sola:
     promemoria  email a chi non ha ancora confermato il pass di gruppo                     es. "-2 14:00"
     solleciti   ultime ore / gruppo riaperto / manca qualcuno (prima della chiusura gruppi) es. "09:30"
     regalo      pass dato lo stesso a chi ha confermato in un gruppo incompleto           es. "18:00, 22:00"
   Un'ora è "HH:mm" (il giorno della serata), "-N HH:mm" (N giorni prima) o "AAAA-MM-GG HH:mm".
   La sveglia (ogni 5 minuti) le fa partire. Con troppo ritardo (sveglia ferma, riga scritta tardi) l'automazione
   si salta invece di partire fuori tempo. Esito nella pagina di stato del backend.
   ============================================================ */

// ritardoMax in minuti
var AUTOMAZIONI = [
  { campo: 'promemoria', ritardoMax: 180, fai: function (s) { promemoriaConferme_(s.id); } },
  { campo: 'solleciti', ritardoMax: 180, fai: function (s) { solleciti_(s.id); } },
  { campo: 'regalo', ritardoMax: 360, fai: function (s) { passRegalo_(s.id); } }
];

function automazioni_(db) {
  var props = PropertiesService.getScriptProperties();
  var fatti = props.getProperties();
  var now = new Date();
  db.Serate.forEach(function (r) {
    var s = serata_(db, r.id);
    if (!s || !serataInCorso_(db, s.id)) return;
    AUTOMAZIONI.forEach(function (a) {
      var orari = orariSerata_(s, r[a.campo]).filter(function (o) { return !o.errore; });
      orari.forEach(function (o) {
        var k = chiaveAutomazione_(s, a.campo, o);
        if (fatti[k] || now < o.quando) return;
        if ((now - o.quando) / 60000 > a.ritardoMax) { props.setProperty(k, 'saltata, in ritardo ' + now.toISOString().slice(0, 16)); return; }
        // segnata prima di partire: se qualcosa va storto a metà, le email non partono due volte
        props.setProperty(k, 'in corso ' + now.toISOString().slice(0, 16));
        try {
          a.fai(s, { ora: o.ora, ultimo: orari[orari.length - 1].ora });
          props.setProperty(k, 'fatta ' + new Date().toISOString().slice(0, 16));
        } catch (err) {
          props.setProperty(k, 'errore ' + new Date().toISOString().slice(0, 16) + ' ' + String(err.message).slice(0, 200));
        }
      });
    });
  });
}

function chiaveAutomazione_(s, campo, o) {
  return 'auto:' + s.id + ':' + campo + ':' + o.quando.toISOString().slice(0, 16);
}

// Per la pagina di stato: le automazioni della serata, con l'esito di quelle già partite.
function automazioniInfo_(s) {
  var props = PropertiesService.getScriptProperties().getProperties();
  var db = carica_(['Serate']);
  var r = trova_(db.Serate, 'id', s.id);
  var righe = AUTOMAZIONI.map(function (a) {
    var orari = orariSerata_(s, r[a.campo]);
    if (!orari.length) return a.campo + ': spenta';
    return a.campo + ': ' + orari.map(function (o) {
      if (o.errore) return '"' + o.testo + '" non valida';
      return Utilities.formatDate(o.quando, TZ, 'dd.MM HH:mm') + ' ' + (props[chiaveAutomazione_(s, a.campo, o)] || 'da fare');
    }).join(', ');
  });
  return '<ul style="font-size:13px">' + righe.map(function (t) { return '<li>' + esc_(t) + '</li>'; }).join('') + '</ul>';
}

// "HH:mm", "-N HH:mm" o "AAAA-MM-GG HH:mm", separati da virgola
function orariSerata_(s, testo) {
  return String(testo || '').split(',').map(function (t) { return t.trim(); }).filter(Boolean).map(function (t) {
    var m = /^(?:([+-]?\d+)\s+)?(\d{1,2}):(\d\d)$/.exec(t);
    var m2 = /^(\d{4}-\d\d-\d\d)\s+(\d{1,2}):(\d\d)$/.exec(t);
    if (!m && !m2) return { testo: t, errore: true };
    var giorno = m ? spostaGiorno_(s.data, Number(m[1] || 0)) : m2[1];
    var ora = ('0' + (m || m2)[2]).slice(-2) + ':' + (m || m2)[3];
    return { testo: t, ora: ora, quando: Utilities.parseDate(giorno + ' ' + ora, TZ, 'yyyy-MM-dd HH:mm') };
  });
}

/* ============================================================
   Archivio
   CONFIG.giorniPrimaArchivio giorni dopo la serata, di notte, la sveglia sposta le sue righe dai fogli Pass, Gruppi,
   e Attesa nei fogli "Archivio Pass", "Archivio Gruppi"… (stesse colonne, nello stesso file), e le prenotazioni
   delle sue attività in "Archivio Prenotazioni". Le righe del foglio Attività restano. Così i fogli che il sito legge a ogni richiesta
   restano piccoli. Per cercare qualcuno di una serata passata: fogli Archivio. Il link personale di un pass
   archiviato risponde "Link non valido". Esito nella pagina di stato.
   Prima di spostare qualcosa fa una copia completa del file nel Drive (backupDrive_) e controlla che la copia
   abbia le stesse righe: senza un backup verificato l'archivio non parte.
   ============================================================ */

// Copia del file nel Drive del proprietario ("bolla® backup AAAA-MM-GG HH:mm"), con lo stesso numero di righe
// in ogni foglio. Restituisce true se la copia è verificata; esito e link nella pagina di stato.
function backupDrive_() {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('BACKUP_TENTATO', String(Date.now()));
  var ss = SpreadsheetApp.getActive();
  var quando = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  var copia = ss.copy('bolla® backup ' + quando);
  var esito = quando + ' ' + copia.getUrl();
  var ok = false;
  try {
    var diversi = ss.getSheets().filter(function (sh) {
      var c = copia.getSheetByName(sh.getName());
      return !c || c.getLastRow() !== sh.getLastRow() || c.getLastColumn() !== sh.getLastColumn();
    }).map(function (sh) { return sh.getName(); });
    ok = !diversi.length;
    esito += ok ? ' · verificato: ' + ss.getSheets().length + ' fogli, stesse righe' : ' · DIVERSO in: ' + diversi.join(', ');
  } catch (err) {
    esito += ' · verifica non riuscita: ' + String(err.message).slice(0, 120);
  }
  props.setProperty('BACKUP_ESITO', esito);
  if (ok) props.setProperty('BACKUP_VERIFICATO', String(Date.now()));
  return ok;
}

function archivio_(db) {
  var ora = Number(Utilities.formatDate(new Date(), TZ, 'H'));
  if (ora < CONFIG.oreArchivio[0] || ora >= CONFIG.oreArchivio[1]) return;
  var limite = spostaGiorno_(oggi_(), -CONFIG.giorniPrimaArchivio);
  var props = PropertiesService.getScriptProperties();
  var fatti = props.getProperties();
  db.Serate.forEach(function (r) {
    var s = serata_(db, r.id);
    if (!s || s.data >= limite || fatti['archiviata:' + s.id]) return;
    archiviaSerata_(s);
  });
}

function archiviaSerata_(s) {
  var props = PropertiesService.getScriptProperties();
  // backup verificato nell'ultima ora (più serate nella stessa notte: uno basta), altrimenti se ne fa uno adesso
  var ultimo = Number(props.getProperty('BACKUP_VERIFICATO') || 0);
  if (Date.now() - ultimo > 36e5) {
    // dopo un backup non riuscito si riprova il giorno dopo, non a ogni giro della sveglia (una copia ogni 5 minuti)
    var tentato = Number(props.getProperty('BACKUP_TENTATO') || 0);
    if (Date.now() - tentato < 20 * 36e5 || !backupDrive_()) {
      accoda_('ARCHIVIO_ESITO', new Date().toISOString().slice(0, 16) + ' ' + s.id + ': non archiviata, backup non verificato');
      return false;
    }
  }
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return false; // riprova al prossimo giro
  var conti = [];
  try {
    Object.keys(DA_ARCHIVIARE).forEach(function (nome) {
      var col = DA_ARCHIVIARE[nome];
      var n = sposta_(nome, function (r) {
        return r[col] === s.id;
      });
      if (n) conti.push(nome + ' ' + n);
    });
    var sue = {};
    carica_([FOGLIO_ATTIVITA])[FOGLIO_ATTIVITA].forEach(function (e) { if (e.serata === s.id) sue[e.id] = true; });
    var n = sposta_('Prenotazioni', function (r) { return sue[r.attivita] === true; });
    if (n) conti.push('Prenotazioni ' + n);
    // le automazioni della serata non servono più
    Object.keys(props.getProperties()).forEach(function (k) { if (k.indexOf('auto:' + s.id + ':') === 0) props.deleteProperty(k); });
    props.setProperty('archiviata:' + s.id, new Date().toISOString());
  } finally {
    lock.releaseLock();
  }
  accoda_('ARCHIVIO_ESITO', new Date().toISOString().slice(0, 16) + ' ' + s.id + ': ' + (conti.join(', ') || 'niente da spostare'));
  return true;
}

// Sposta nel foglio "Archivio <nome>" le righe per cui sposta(riga) è vero e restituisce quante sono.
// Blocchi di righe consecutive: prima si copiano in ordine (valori così come sono), poi si cancellano dal basso.
function sposta_(nome, sposta) {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(nome);
  if (!sh || sh.getLastRow() < 2) return 0;
  var righe = leggiFoglio_(sh, nome, false).filter(sposta);
  if (!righe.length) return 0;
  var nc = sh.getLastColumn();
  var arch = ss.getSheetByName('Archivio ' + nome) || ss.insertSheet('Archivio ' + nome, ss.getSheets().length);
  // intestazioni sempre uguali a quelle del foglio (anche se nel frattempo si sono aggiunte colonne)
  sh.getRange(1, 1, 1, nc).copyTo(arch.getRange(1, 1, 1, nc), { contentsOnly: true });
  arch.setFrozenRows(1);
  var blocchi = [];
  righe.forEach(function (r) {
    var b = blocchi[blocchi.length - 1];
    if (b && b.fine + 1 === r._riga) b.fine = r._riga; else blocchi.push({ inizio: r._riga, fine: r._riga });
  });
  var dest = arch.getLastRow() + 1;
  blocchi.forEach(function (b) {
    var n = b.fine - b.inizio + 1;
    sh.getRange(b.inizio, 1, n, nc).copyTo(arch.getRange(dest, 1, n, nc), { contentsOnly: true });
    dest += n;
  });
  SpreadsheetApp.flush();
  // un foglio non può restare senza righe oltre l'intestazione
  if (sh.getMaxRows() - righe.length < 2) sh.insertRowsAfter(sh.getMaxRows(), 1);
  blocchi.reverse().forEach(function (b) { sh.deleteRows(b.inizio, b.fine - b.inizio + 1); });
  SpreadsheetApp.flush();
  return righe.length;
}

function leggiArchivio_(nome) {
  var sh = SpreadsheetApp.getActive().getSheetByName('Archivio ' + nome);
  return sh && sh.getLastRow() > 1 ? leggiFoglio_(sh, nome, false) : [];
}

/* ============================================================
   Riordino del 09.11 (richiesta dell'utente): serata → attività → prenotazioni
   Prima: foglio Eventi (solo ciò che si prenotava) e prenotazioni in tre fogli (Prenotazioni, Workshop, Cena).
   Dopo: foglio Attività (tutto ciò che succede nella serata) e un solo foglio Prenotazioni, colonna "attivita".
   ============================================================ */

var FOGLI_VECCHI = ['Eventi', 'Workshop', 'Cena', 'Archivio Workshop', 'Archivio Cena'];
var PREFISSO_VECCHIO = 'vecchio – ';

// Lo chiama setup(), quindi la prima richiesta con il codice nuovo, prima di leggere qualsiasi foglio: nessuna richiesta
// trova un foglio Attività vuoto. Eventi diventa Attività (allora ogni riga si prenotava: casella "prenotazione" spuntata)
// e nelle prenotazioni la colonna "evento" diventa "attivita". Le righe di Workshop e Cena le sposta modelloAttivita_.
function rinominaModelloVecchio_(ss) {
  var eventi = ss.getSheetByName('Eventi');
  if (eventi && !ss.getSheetByName(FOGLIO_ATTIVITA)) {
    eventi.setName(FOGLIO_ATTIVITA);
    var nc = eventi.getLastColumn(), nr = eventi.getLastRow();
    eventi.getRange(1, nc + 1).setValue('prenotazione');
    var si = [];
    for (var i = 1; i < nr; i++) si.push([true]);
    if (si.length) eventi.getRange(2, nc + 1, si.length, 1).setValues(si);
  }
  ['Prenotazioni', 'Archivio Prenotazioni'].forEach(function (n) {
    var sh = ss.getSheetByName(n);
    if (!sh || !sh.getLastColumn()) return;
    var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
    if (head.indexOf('evento') >= 0 && head.indexOf('attivita') < 0) sh.getRange(1, head.indexOf('evento') + 1).setValue('attivita');
  });
}

function righeDi_(ss, nome) {
  var sh = ss.getSheetByName(nome);
  return sh && sh.getLastRow() > 1 ? leggiFoglio_(sh, nome, false) : [];
}

// Riscrive il foglio con le colonne di COLONNE nell'ordine giusto; le colonne in più messe a mano restano, in fondo,
// tranne quelle di "togli". Restituisce le righe scritte (rilette dal foglio).
function riscriviFoglio_(ss, nome, colonne, righe, togli) {
  var sh = ss.getSheetByName(nome) || ss.insertSheet(nome, ss.getSheets().length);
  var extra = [];
  righe.forEach(function (r) {
    (r._head || []).forEach(function (h) {
      h = String(h);
      if (h && colonne.indexOf(h) < 0 && togli.indexOf(h) < 0 && extra.indexOf(h) < 0) extra.push(h);
    });
  });
  var head = colonne.concat(extra);
  var valori = [head].concat(righe.map(function (r) { return head.map(function (h) { return r[h] == null ? '' : r[h]; }); }));
  if (valori.length > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), valori.length - sh.getMaxRows());
  sh.clearContents();
  sh.clearFormats();
  head.forEach(function (h, i) { if (COLONNE_TESTO.indexOf(h) >= 0) sh.getRange(1, i + 1, sh.getMaxRows(), 1).setNumberFormat('@'); });
  sh.getRange(1, 1, valori.length, head.length).setValues(valori);
  sh.setFrozenRows(1);
  delete TESTATE_[nome];
  SpreadsheetApp.flush();
  return Math.max(0, sh.getLastRow() - 1);
}

// Le prenotazioni di Workshop e Cena (e dei loro archivi) vanno in Prenotazioni e Archivio Prenotazioni.
// Si può ripetere: una prenotazione già presente (stessa attività, telefono e ora) non si copia due volte.
function unisciPrenotazioni_(ss, dest, fonti) {
  var righe = righeDi_(ss, dest).map(function (r) { if (!r.attivita && r.evento) r.attivita = r.evento; return r; });
  var chiave = function (r) { var c = data_(r.creato); return r.attivita + '|' + r.telefono_norm + '|' + (c && !isNaN(c) ? c.getTime() : r.creato); };
  var ci = {};
  righe.forEach(function (r) { ci[chiave(r)] = true; });
  var conti = [dest + ' ' + righe.length];
  fonti.forEach(function (f) {
    var nuove = righeDi_(ss, f.nome).map(function (r) {
      r.attivita = r[f.colonna];
      if (f.colonna === 'workshop') r.persone = '';
      return r;
    }).filter(function (r) { return r.attivita && !ci[chiave(r)] && (ci[chiave(r)] = true); });
    if (nuove.length) conti.push(f.nome + ' ' + nuove.length);
    righe = righe.concat(nuove);
  });
  if (!righe.length && !ss.getSheetByName(dest)) return '';
  var scritte = riscriviFoglio_(ss, dest, COLONNE.Prenotazioni, righe, ['evento', 'workshop', 'cena']);
  if (scritte !== righe.length) throw new Error(dest + ': scritte ' + scritte + ' righe su ' + righe.length);
  return conti.join(' + ') + ' = ' + scritte;
}

function modelloAttivita_() {
  var props = PropertiesService.getScriptProperties();
  var ss = SpreadsheetApp.getActive();
  setup(); // Eventi → Attività, se nessuna richiesta l'ha già fatto
  // backup verificato nell'ultima ora; se non riesce si riprova dopo un'ora, non a ogni giro della sveglia
  if (Date.now() - Number(props.getProperty('BACKUP_VERIFICATO') || 0) > 36e5) {
    if (Date.now() - Number(props.getProperty('MODELLO_BACKUP_TENTATO') || 0) < 36e5) throw new Error('backup non verificato, riprovo tra un\'ora');
    props.setProperty('MODELLO_BACKUP_TENTATO', String(Date.now()));
    if (!backupDrive_()) throw new Error('backup nel Drive non verificato: niente spostato');
  }
  var out = conLock_(function () {
    var esito = [];
    // Attività: colonne nell'ordine nuovo, senza "foglio"; link di prenotazione compilato
    var att = righeDi_(ss, FOGLIO_ATTIVITA);
    var ids = {};
    att.forEach(function (r) { ids[r.id] = true; });
    righeDi_(ss, 'Eventi').forEach(function (r) { if (r.id && !ids[r.id]) { r.prenotazione = true; att.push(r); ids[r.id] = true; } });
    att.forEach(function (r) {
      r.prenotazione = vero_(r.prenotazione);
      if (r.id === EVENTI_PAGINE_VECCHIE.cena && !r.link) r.link = CONFIG.sito + '/6nov-tavolacunzata/';
      if (r.prenotazione && !r.link) r.link = linkPrenota_(r.id);
    });
    var n = riscriviFoglio_(ss, FOGLIO_ATTIVITA, COLONNE[FOGLIO_ATTIVITA], att, ['foglio']);
    if (n !== att.length) throw new Error('Attività: scritte ' + n + ' righe su ' + att.length);
    try {
      var sh = ss.getSheetByName(FOGLIO_ATTIVITA);
      caselleAttivita_(sh, leggiFoglio_(sh, FOGLIO_ATTIVITA, false));
    } catch (err) { /* senza caselle funziona lo stesso: TRUE/FALSE scritti a mano */ }
    esito.push('Attività ' + n);
    esito.push(unisciPrenotazioni_(ss, 'Prenotazioni', [{ nome: 'Workshop', colonna: 'workshop' }, { nome: 'Cena', colonna: 'cena' }]));
    var arch = unisciPrenotazioni_(ss, 'Archivio Prenotazioni', [{ nome: 'Archivio Workshop', colonna: 'workshop' }, { nome: 'Archivio Cena', colonna: 'cena' }]);
    if (arch) esito.push(arch);
    // solo dopo i controlli: i fogli vecchi restano una settimana con un nome che li mette da parte
    var rinominati = [];
    FOGLI_VECCHI.forEach(function (nome) {
      var sh = ss.getSheetByName(nome);
      if (sh && !ss.getSheetByName(PREFISSO_VECCHIO + nome)) { sh.setName(PREFISSO_VECCHIO + nome); rinominati.push(nome); }
    });
    if (rinominati.length) esito.push('messi da parte: ' + rinominati.join(', '));
    return { ok: true, esito: esito.join(' · ') };
  });
  if (!out.ok) throw new Error(out.messaggio);
  props.setProperty('MODELLO_ESITO', new Date().toISOString().slice(0, 16) + ' ' + out.esito);
}

// Una settimana dopo il riordino: via i fogli "vecchio – …" (solo quelli del modello vecchio, per nome).
function eliminaFogliVecchi_() {
  var ss = SpreadsheetApp.getActive();
  var via = [];
  FOGLI_VECCHI.forEach(function (nome) {
    var sh = ss.getSheetByName(PREFISSO_VECCHIO + nome);
    if (!sh) return;
    via.push(nome + ' (' + Math.max(0, sh.getLastRow() - 1) + ' righe)');
    ss.deleteSheet(sh);
  });
  PropertiesService.getScriptProperties().setProperty('VECCHI_ESITO', new Date().toISOString().slice(0, 16) + ' ' + (via.join(', ') || 'nessuno'));
}

/* ============================================================
   Accesso ai fogli
   ============================================================ */

// intestazioni lette in questa esecuzione: appendi_ non le rilegge
var TESTATE_ = {};

// Legge solo i fogli che servono: ogni foglio in più è tempo in più a ogni richiesta.
// Senza nomi legge tutti i fogli di COLONNE.
function carica_(nomi) {
  var ss = SpreadsheetApp.getActive();
  nomi = nomi || Object.keys(COLONNE);
  var fogli = {};
  var elenca = function () { ss.getSheets().forEach(function (sh) { fogli[sh.getName()] = sh; }); };
  elenca();
  if (nomi.some(function (n) { return !fogli[n]; })) { setup(); elenca(); }
  var db = {};
  nomi.forEach(function (nome) { db[nome] = leggiFoglio_(fogli[nome], nome, true); });
  return db;
}

// Righe del foglio come oggetti { intestazione: valore, _riga, _foglio, _head, _nome }.
// aggiungi: le colonne di COLONNE mancanti (aggiunte in versioni successive) vanno in fondo.
function leggiFoglio_(sh, nome, aggiungi) {
  var values = sh.getDataRange().getValues();
  var head = values[0];
  if (aggiungi) {
    COLONNE[nome].forEach(function (c) {
      if (head.indexOf(c) >= 0) return;
      head.push(c);
      sh.getRange(1, head.length).setValue(c);
      // colonne di testo: niente conversioni in date o numeri ("09:30", "1/3", "1e50…")
      if (COLONNE_TESTO.indexOf(c) >= 0) sh.getRange(1, head.length, sh.getMaxRows(), 1).setNumberFormat('@');
    });
    TESTATE_[nome] = head;
  }
  var righe = [];
  for (var i = 1; i < values.length; i++) {
    var r = { _riga: i + 1, _foglio: sh, _head: head, _nome: nome };
    for (var j = 0; j < head.length; j++) {
      var h = head[j], v = values[i][j];
      if (v === undefined) v = '';
      // Sheets può trasformare "2026-10-30" o "18:00" in una data anche nelle colonne testo: la riportiamo a stringa
      if (v instanceof Date && COLONNE_TESTO.indexOf(h) >= 0) {
        r[h] = Utilities.formatDate(v, TZ, v.getFullYear() < 1901 ? 'HH:mm' : h === 'inizio' ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
      } else if ((h === 'serata' || h === 'data') && typeof v === 'number' && v > 40000 && v < 60000 && v === Math.floor(v)) {
        // giorno riscritto a mano in una cella con formato numero: Sheets lo salva come seriale (46339 = 2026-11-13,
        // successo l'11.11 nel foglio Attività: cena e workshop risultavano chiusi). Lo riportiamo a "AAAA-MM-GG".
        r[h] = Utilities.formatDate(new Date(Date.UTC(1899, 11, 30) + v * 864e5), 'UTC', 'yyyy-MM-dd');
      } else r[h] = v instanceof Date ? v : String(v);
    }
    righe.push(r);
  }
  return righe;
}

// Aggiunge in fondo all'intestazione del foglio le colonne di COLONNE che mancano (per aggiorna_ su colonne nuove)
function assicuraColonne_(nome) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nome);
  var head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
  COLONNE[nome].forEach(function (c) {
    if (head.indexOf(c) < 0) { head.push(c); sh.getRange(1, head.length).setValue(c); }
  });
  TESTATE_[nome] = head;
  invalidaCache_(nome, {});
}

// Ogni valore va sotto la sua intestazione: il foglio resta giusto anche se qualcuno sposta o inserisce colonne.
function appendi_(nome, obj) {
  var sh = SpreadsheetApp.getActive().getSheetByName(nome);
  var head = TESTATE_[nome];
  if (!head) {
    head = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(String);
    COLONNE[nome].forEach(function (c) {
      if (head.indexOf(c) < 0) { head.push(c); sh.getRange(1, head.length).setValue(c); }
    });
    TESTATE_[nome] = head;
  }
  sh.appendRow(head.map(function (h) {
    return COLONNE[nome].indexOf(h) < 0 || obj[h] == null ? '' : cella_(obj[h]);
  }));
  invalidaCache_(nome, obj);
}

function aggiorna_(tabella, r, campi) {
  Object.keys(campi).forEach(function (c) {
    var col = r._head.indexOf(c) + 1;
    r._foglio.getRange(r._riga, col).setValue(campi[c]);
    r[c] = campi[c];
  });
  invalidaCache_(r._nome, r);
}

// Un pass o un gruppo nuovo o cambiato: posti liberi e lista staff di quella serata vanno ricalcolati
function invalidaCache_(nome, riga) {
  if ((nome === 'Pass' || nome === 'Gruppi') && riga && riga.serata) {
    CacheService.getScriptCache().removeAll(['stato:' + riga.serata, 'staff:' + riga.serata]);
  }
}

function trova_(tabella, campo, valore) {
  for (var i = 0; i < tabella.length; i++) if (tabella[i][campo] === valore) return tabella[i];
  return null;
}

// Colonne vuote della serata = valori di CONFIG
function serata_(db, id) {
  var s = trova_(db.Serate, 'id', String(id || ''));
  if (!s) return null;
  var testo = function (v, base) { v = String(v == null ? '' : v).trim(); return v === '' ? base : v === '-' ? '' : v; };
  return {
    id: s.id,
    titolo: s.titolo || 'bolla®',
    data: s.data instanceof Date ? Utilities.formatDate(s.data, TZ, 'yyyy-MM-dd') : s.data,
    capienza: Number(s.capienza) || 0,
    aperta: s.aperta,
    orario: testo(s.orario, CONFIG.orario),
    luogo: testo(s.luogo, CONFIG.luogo),
    senzaPass: testo(s.senza_pass, CONFIG.senzaPass),
    chiusuraPass: ora_(s.chiusura_pass) || CONFIG.chiusuraPass,
    chiusuraGruppi: ora_(s.chiusura_gruppi) || CONFIG.chiusuraGruppi,
    pass_singolo: s.pass_singolo,
    ingresso: testo(s.ingresso, '')   // riga "Ingresso" delle email così com'è, se il pass non dà l'ingresso gratuito (es. 25.12: ridotto)
  };
}

function gruppo_(db, id) {
  return trova_(db.Gruppi, 'id', String(id || ''));
}

// La prima serata da oggi in poi; se non ce n'è, l'ultima passata.
function prossimaSerata_(db) {
  var oggi = oggi_();
  var serate = db.Serate.map(function (r) { return serata_(db, r.id); }).filter(Boolean)
    .sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : 0; });
  return serate.filter(function (s) { return s.data >= oggi; })[0] || serate[serate.length - 1] || null;
}

// Serata di ieri, di oggi o futura: le altre non hanno più niente da aggiornare
function serataInCorso_(db, id) {
  if (!db._inCorso) {
    var ieri = spostaGiorno_(oggi_(), -1);
    db._inCorso = {};
    db.Serate.forEach(function (r) { var s = serata_(db, r.id); if (s && s.data >= ieri) db._inCorso[s.id] = true; });
  }
  return !!db._inCorso[id];
}

/* ============================================================
   Utilità
   ============================================================ */

// Esegue fn con il lock; manda le email dopo aver rilasciato il lock.
function conLock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(15000)) return errore_('occupato', 'Troppe richieste in questo momento. Riprova tra qualche secondo.');
  var out;
  try {
    out = fn();
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
  if (out && typeof out._email === 'function') {
    try { out._email(); } catch (err) { console.error('Email non inviata: ' + err); }
  }
  if (out) delete out._email;
  return out;
}

function fineSerata_(s) {
  return Utilities.parseDate(s.data + ' 23:59', TZ, 'yyyy-MM-dd HH:mm');
}

function dataBreve_(s) {
  return Utilities.formatDate(fineSerata_(s), TZ, 'dd.MM.yyyy');
}

// "venerdì 30 ottobre"
function giorno_(d) {
  var p = Utilities.formatDate(d, TZ, 'yyyy-MM-dd').split('-').map(Number);
  var giorni = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
  var mesi = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
  return giorni[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] + ' ' + p[2] + ' ' + mesi[p[1] - 1];
}

// "venerdì 30 ottobre alle 18:00"
function dataOra_(d) {
  return giorno_(d) + ' alle ' + Utilities.formatDate(d, TZ, 'HH:mm');
}

function data_(v) {
  return v instanceof Date ? v : new Date(v);
}

function oggi_() {
  return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
}

// "2026-11-06" spostato di n giorni (anche negativi)
function spostaGiorno_(ymd, n) {
  var p = String(ymd).split('-').map(Number);
  return new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)).toISOString().slice(0, 10);
}

// "9:30" → "09:30"; testo non valido → ''
function ora_(v) {
  var m = /^(\d{1,2}):(\d\d)$/.exec(String(v == null ? '' : v).trim());
  return m && Number(m[1]) < 24 ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
}

// Esiti che si accumulano (pass regalo, ricerche): restano gli ultimi, una proprietà tiene al massimo 9 KB
function accoda_(k, testo) {
  var props = PropertiesService.getScriptProperties();
  var prima = props.getProperty(k);
  props.setProperty(k, ((prima ? prima + ' ¦ ' : '') + testo).slice(-3000));
}

function oreDa_(v) {
  return (new Date() - data_(v)) / 36e5;
}

function vero_(v) {
  var s = String(v).toLowerCase();
  return v === true || s === 'true' || s === 'si' || s === 'sì' || s === 'vero';
}

function linkGruppo_(id) { return CONFIG.sito + '/?gruppo=' + id; }
function linkPass_(chiave) { return CONFIG.sito + '/?pass=' + chiave; }

// Gmail ignora i punti e tutto ciò che segue "+": a.b+x@gmail.com = ab@gmail.com
function normEmail_(email) {
  var parti = email.split('@');
  var locale = parti[0].split('+')[0];
  var dominio = parti[1] === 'googlemail.com' ? 'gmail.com' : parti[1];
  if (dominio === 'gmail.com') locale = locale.replace(/\./g, '');
  return locale + '@' + dominio;
}

// Token casuali da UUID v4 (generatore crittografico di Google), in esadecimale
function token_(lunghezza) {
  var s = '';
  while (s.length < lunghezza) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, lunghezza);
}

function nuovoCodice_(db) {
  var usati = {};
  db.Pass.forEach(function (r) { usati[r.codice] = true; });
  var alfabeto = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var codice;
  do {
    codice = 'BOL-';
    var hex = Utilities.getUuid().replace(/-/g, '');
    for (var i = 0; i < 5; i++) codice += alfabeto.charAt(parseInt(hex.substr(i * 2, 2), 16) % alfabeto.length);
  } while (usati[codice]);
  return codice;
}

function pulisci_(s, max) {
  return String(s || '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

// evita che un testo come "=IMPORTXML(...)" diventi una formula nel foglio
function cella_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function esc_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function errore_(codice, messaggio) {
  return { ok: false, errore: codice, messaggio: messaggio };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
