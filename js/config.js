/* ============================================================
   bolla® — CONTENUTI DEL SITO
   Modifica solo questo file per aggiornare testi, serate e line-up.
   Un valore null nasconde l'elemento (o mostra "in arrivo").
   ============================================================ */

/* bio di Andrea Liotta (dal suo documento, 10.11): nella line-up del 13.11 (live) e nella pagina del workshop di conduction */
var BIO_ANDREA_LIOTTA = [
  { it: "Batterista, percussionista e compositore catanese, classe 1994, Andrea Liotta sperimenta musiche che rimettono in discussione lo spazio sonoro e il rapporto tra acustico ed elettronico. Il suo linguaggio intreccia percussioni elettroacustiche e vibrafono moderno: una performance densa e ipnotica, fatta di suoni metallici e suoni caldi, che alterna momenti quieti ad altri intensi e sostenuti.",
    en: "Drummer, percussionist and composer from Catania, born in 1994, Andrea Liotta experiments with music that questions sound space and the relationship between acoustic and electronic. His language weaves electroacoustic percussion with the modern vibraphone: a dense, hypnotic performance of metallic and warm sounds, moving between quiet moments and intense, sustained ones." },
  { it: "Laureato con il massimo dei voti in Strumenti a Percussione al Conservatorio “A. Corelli” di Messina, si è formato in masterclass con nomi come Jojo Mayer, Roy Hargrove, Fabrizio Bosso ed Evelyn Glennie. Ha vinto il premio “Paolo Randazzo” (2015), il primo premio per la miglior composizione al Festival Internazionale Johnny Răducanu di Brăila, in Romania, con l’ensemble VARKES (2021) e, da marimbista, il terzo premio de L’Albero della Musica (2022). È stato tra i primi classificati all’Ibla Grand Prize, con il patrocinio della Carnegie Hall di New York.",
    en: "He graduated with top marks in Percussion Instruments at the “A. Corelli” Conservatory in Messina and trained in masterclasses with names such as Jojo Mayer, Roy Hargrove, Fabrizio Bosso and Evelyn Glennie. He won the “Paolo Randazzo” prize (2015), first prize for best composition at the Johnny Răducanu International Festival in Brăila, Romania, with the VARKES ensemble (2021) and, as a marimba player, third prize at L’Albero della Musica (2022). He was among the top finalists of the Ibla Grand Prize, under the patronage of Carnegie Hall in New York." },
  { it: "Ospite di Catania Jazz Marathon e del Sicilian Jazz Festival, oggi suona dal vivo e in studio come sideman in diverse formazioni e insegna.",
    en: "A guest of Catania Jazz Marathon and the Sicilian Jazz Festival, today he plays live and in the studio as a sideman in several bands, and teaches." }
];

// bio di Gaia Centamore (conduce il workshop del 13.11 con Andrea Liotta, richiesta dell'utente 12.11): sintesi dei punti dati dall'utente
var BIO_GAIA_CENTAMORE = [
  { it: "Gaia Centamore è danzatrice, coreografa e insegnante. Si è diplomata in danza contemporanea all’Accademia Nazionale di Danza di Roma e si è perfezionata con il corso Modem Codici Gestuali a Scenario Pubblico e con il corso professionale R.O.S. (Research Open Space) al Centro Opus Ballet.",
    en: "Gaia Centamore is a dancer, choreographer and teacher. She graduated in contemporary dance at the Accademia Nazionale di Danza in Rome and trained further with the Modem Codici Gestuali course at Scenario Pubblico and the R.O.S. (Research Open Space) professional course at Centro Opus Ballet." },
  { it: "Ha danzato come interprete per coreografi e compagnie come Virgilio Sieni, Daniele Ninarello, DNA Dance Company, Compagnia Opus Ballet e CanGo, e in produzioni come Echea (ZA DanceWorks / Andrea Zardi) e Primitive Accommodation. È stata assistente coreografa per la compagnia AppStage 2020 di Bologna.",
    en: "She has danced for choreographers and companies such as Virgilio Sieni, Daniele Ninarello, DNA Dance Company, Compagnia Opus Ballet and CanGo, and in productions such as Echea (ZA DanceWorks / Andrea Zardi) and Primitive Accommodation. She was assistant choreographer for the AppStage 2020 company in Bologna." },
  { it: "Oggi insegna e crea coreografie in Sicilia: collabora con la scuola Danzamica di Trecastagni e tiene corsi di danza contemporanea e movimento.",
    en: "Today she teaches and choreographs in Sicily, working with the Danzamica school in Trecastagni and running contemporary dance and movement classes." }
];

/* Songwriting Circles 5.01.2027 (testi dell'utente, 24.12): nella line-up della home e nella pagina di prenotazione */
var TESTO_SONGWRITING = [
  { it: "Due ore di songwriting senza filtri con Reiwa Pia, aperte a tutti, musicisti e non.",
    en: "Two hours of unfiltered songwriting with Reiwa Pia, open to everyone, musicians or not." },
  { it: "Partiremo dagli oggetti che ci portiamo dietro ogni giorno, uno scontrino, un mazzo di chiavi, un accendino, per trasformarli in parole, melodie e ritornelli.",
    en: "We will start from the things we carry with us every day, a receipt, a bunch of keys, a lighter, and turn them into words, melodies and choruses." },
  { it: "Attraverso attività creative, scrittura istintiva e improvvisazione, daremo vita a nuove canzoni.",
    en: "Through creative activities, instinctive writing and improvisation, we will bring new songs to life." },
  { it: "Non serve saper cantare, suonare o conoscere la teoria musicale. Nessuna audizione, nessun giudizio, nessuna nota sbagliata. Solo la voglia di divertirsi, conoscere nuove persone e fare musica insieme.",
    en: "You don’t need to sing, play or know music theory. No auditions, no judgement, no wrong notes. Just the wish to have fun, meet new people and make music together." },
  { it: "Tornerai a casa con l’inizio di una canzone che, prima di quella sera, non esisteva.",
    en: "You will go home with the beginning of a song that did not exist before that night." },
  { it: "Dress code: tasche piene e occhiali da sole. Obbligatori. :P",
    en: "Dress code: full pockets and sunglasses. Mandatory. :P" }
];
var BIO_REIWA_PIA =
  { it: "Reiwa Pia è una cantautrice, producer e music educator catanese. Laureata in Songwriting a Londra, con un Master in Film Scoring, affianca alla propria attività artistica quella di produzione e formazione musicale. Dopo diversi anni all’estero, torna a Catania con il desiderio di creare nuovi spazi di incontro, sperimentazione e condivisione attraverso la musica.",
    en: "Reiwa Pia is a singer-songwriter, producer and music educator from Catania. With a degree in Songwriting in London and a Master’s in Film Scoring, she combines her own artistic work with music production and teaching. After several years abroad, she is back in Catania with the wish to create new spaces for meeting, experimenting and sharing through music." };

window.BOLLA = {
  /* URL della Web App di Google Apps Script (vedi apps-script/README).
     Lascia stringa vuota per la modalità DEMO (prenotazioni finte, solo nel browser). */
  apiUrl: /[?&]demo\b/.test(location.search) ? "" :   // ?demo = prova nel browser, senza toccare il foglio vero
    "https://script.google.com/macros/s/AKfycbzEckzChK4ZcFHJ7wOjREzUTepDHg8QxMismXJwFMElQ1BRL8c74Ltsrsx2YinHvO5v4w/exec",

  rassegna: {
    nome: "bolla®",
    // i testi possono essere una stringa o { it: "...", en: "..." } (versione inglese del sito)
    sottotitolo: { it: "Rassegna di musica live", en: "Live music series" },
    /* testo in cima alla pagina, prima della sfera (con il link al manifesto) */
    presentazione: {
      it: "bolla® è una rassegna di musica dal vivo a Catania: live, workshop, lab e talk, tra elettronica, world music, nu-jazz, soul e i ritmi ancestrali del sud del mondo.",
      en: "bolla® is a live music series in Catania: live sets, workshops, labs and talks, across electronic music, world music, nu-jazz, soul and the ancestral rhythms of the Global South."
    },
    /* Senza invito il pass è per gruppi: deve coincidere con CONFIG.dimensioneGruppo in apps-script/Code.gs */
    dimensioneGruppo: 3,
    richiediMaggiorenne: false,
    /* true = iscrizione alla newsletter necessaria per avere il pass.
       Deve coincidere con CONFIG.newsletterObbligatoria in apps-script/Code.gs */
    newsletterObbligatoria: true
  },

  /* Una voce per serata. La pagina mostra la prossima serata in programma.
     Per mostrarne una specifica: bbbbolla.it/?serata=<id>
     L'id deve coincidere con la colonna "id" del foglio "Serate". */
  serate: [
    {
      id: "2026-10-30",
      data: "2026-10-30",          // AAAA-MM-GG
      // locandine per la pagina Eventi passati (archivio.html), una accanto all'altra; immagini in assets/locandine/
      locandine: [
        { src: "assets/locandine/2026-10-30-serata.jpg", alt: { it: "Locandina della serata del 30 ottobre 2026", en: "Poster of the 30 October 2026 night" } },
        { src: "assets/locandine/2026-10-30-workshop.jpg", alt: { it: "Locandina del workshop La Cumbia tradizionale colombiana", en: "Poster of the Traditional Colombian Cumbia workshop" } },
        // locandina della cantina in 3:4 come le altre due, ricostruita l'11.11 sulla base dell'utente con i testi della storia originale
        { src: "assets/locandine/2026-10-30-vini.jpg", alt: { it: "Locandina della cantina: Vini Controcorrente di Nino Calì, host Valerio Brunetto", en: "Poster of the winery: Controcorrente wines by Nino Calì, hosted by Valerio Brunetto" } }
      ],
      // foto e video per la pagina Vibes (vibes.html#2026-10-30), file in assets/vibes/2026-10-30/
      // tipo: "foto" o "video"; src: null = segnaposto "in arrivo" finché non arriva il file
      // formato: larghezza:altezza ("9:16" video verticale dal telefono, "4:5", "3:2"…); poster: anteprima del video
      vibes: [
        { tipo: "foto", src: "assets/vibes/2026-10-30/bolle.webp", formato: "941:1672",
          alt: { it: "Una bolla di sapone durante il workshop di cumbia, con i tamburi sullo sfondo", en: "A soap bubble during the cumbia workshop, with the drums in the background" } },
        { tipo: "video", src: "assets/vibes/2026-10-30/selva-cosmica-live.mp4", poster: "assets/vibes/2026-10-30/selva-cosmica-live.jpg", formato: "9:16",
          alt: { it: "Il live di Selva Cosmica", en: "Selva Cosmica live" } },
        { tipo: "video", src: "assets/vibes/2026-10-30/dj-set.mp4", poster: "assets/vibes/2026-10-30/dj-set.jpg", formato: "9:16",
          alt: { it: "Il DJ set a fine serata, tra le bolle", en: "The late-night DJ set, among the bubbles" } }
      ],
      orario: { inizio: "20:00", fine: null },   // fine: null = "dalle 20:00"
      senzaPass: { it: "5€ al botteghino dopo le 22:30", en: "€5 at the box office after 10:30 pm" },   // null = nessun ingresso senza pass
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      lineup: [
        {
          // ora: orario in locandina (in ordine di programma); minore: true = food & beverage, colonna a destra;
          // main: true = main act, più grande nella locandina
          // link: profilo Instagram (si apre in una nuova scheda) oppure una pagina del sito
          // attivita: id della riga del foglio Attività (e della voce "attivita" qui sotto): se si prenota, compare il bottone
          nome: { it: "La Cumbia tradizionale colombiana", en: "Traditional Colombian Cumbia" }, ora: "20:00", tag: "Workshop", link: "workshop.html",
          attivita: "cumbia-2026-10-30",
          // dettagli: testo breve (massimo 5 righe) che si apre cliccando la voce nella line-up
          dettagli: {
            titolo: { it: "Laboratorio di percussioni e canto afrocolombiani", en: "An Afro-Colombian percussion and singing workshop" },
            testo: [
              { it: "Laboratorio sui ritmi afrocolombiani, dalla cumbia al bullerengue: voce, corpo e tamburo per creare musica insieme, in cerchio. Nessuna esperienza richiesta.",
                en: "A workshop on Afro-Colombian rhythms, from cumbia to bullerengue: voice, body and drum to make music together, in a circle. No experience needed." },
              { it: "Con Karen Andrea Ramirez Viasus (percussioni) e Ana Milena Lozada Avella (voce).", en: "With Karen Andrea Ramirez Viasus (percussion) and Ana Milena Lozada Avella (vocals)." }
            ]
          }
        },
        {
          nome: "Selva Cosmica", ora: "21:30", tag: "Live", main: true, link: "https://www.instagram.com/selvacosmica_music/",
          dettagli: {
            testo: [
              { it: "Collettivo aperto e in continua evoluzione, un ponte sonoro tra Sicilia e Colombia nato dal DJ e produttore Dario Aiello. Oggi suona con le percussioni di Romina Adorno Pincha e Karen Andrea Ramirez e la voce di Anami: ritmi ancestrali del Sud del mondo che si rivestono di elettronica e dub techno, una preghiera psichedelica per la pista da ballo.",
                en: "An open, ever-evolving collective, a sonic bridge between Sicily and Colombia born from DJ and producer Dario Aiello. Today it plays with percussion by Romina Adorno Pincha and Karen Andrea Ramirez and the voice of Anami: ancestral rhythms of the Global South dressed in electronics and dub techno, a psychedelic prayer for the dance floor." }
            ]
          }
        },
        { nome: "Franzuà", ora: "23:00", tag: { it: "Sel Musicali", en: "Selections" }, note: "downtempo · cumbia · afrobeat", link: "https://www.instagram.com/franzua_imagerie/" },
        { nome: "Dario Aiello", ora: "23:00", tag: { it: "Sel Musicali", en: "Selections" }, note: { it: "elettronica · dub · downtempo", en: "electronic · dub · downtempo" }, link: "https://www.instagram.com/darioaiello77/" },
        // minore: true = più piccolo delle proposte musicali (vino, cibo)
        { nome: "Vini CONTROCORRENTE di Nino Calì", note: "Host: Valerio Brunetto", tag: { it: "Vino del giorno", en: "Wine of the day" }, minore: true, link: "https://www.instagram.com/controcorrente.etnawines/" },
        { nome: "SPIZZICO", tag: { it: "Food dalle 20:00", en: "Food from 8 pm" }, minore: true }
      ]
    },
    {
      id: "2026-11-06",
      data: "2026-11-06",
      // locandina definitiva (Canva, 1080x1350 = 4:5), per la pagina Eventi passati
      locandine: [
        { src: "assets/locandine/2026-11-06-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 6 novembre 2026", en: "Poster of the 6 November 2026 night" } },
        { src: "assets/locandine/2026-11-06-workshop.jpg", formato: "4:5", alt: { it: "Locandina del workshop di samba e percussioni con Sambazita", en: "Poster of the samba and percussion workshop with Sambazita" } },
        { src: "assets/locandine/2026-11-06-vino.jpg", formato: "4:5", alt: { it: "Locandina della cantina del giorno: Vini Manciaciumi di Dario Sciuto", en: "Poster of the winery of the day: Manciaciumi wines by Dario Sciuto" } }
      ],
      // locandinaHero: nella home l'immagine della locandina al posto di sfera, date e programma
      locandinaHero: { src: "assets/locandine/2026-11-06-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 6 novembre 2026: workshop di samba e percussioni, live podcast Tavola Cunzata e cena colombiana, live jam session, Vini Manciaciumi, Milenaria e Dario Aiello", en: "Poster of the 6 November 2026 night: samba and percussion workshop, Tavola Cunzata live podcast and Colombian dinner, live jam session, Manciaciumi wines, Milenaria and Dario Aiello" } },
      // foto e video per la pagina Vibes (vibes.html#2026-11-06), file in assets/vibes/2026-11-06/
      vibes: [
        { tipo: "foto", src: "assets/vibes/2026-11-06/cerchio-samba.webp", formato: "3:4",
          alt: { it: "Il cerchio del workshop di samba e percussioni, visto dall’alto", en: "The samba and percussion workshop circle, seen from above" } },
        { tipo: "foto", src: "assets/vibes/2026-11-06/tamburi.webp", formato: "3:4",
          alt: { it: "Tamburi e mani in movimento durante il workshop", en: "Drums and hands in motion during the workshop" } },
        { tipo: "foto", src: "assets/vibes/2026-11-06/tamburi-2.webp", formato: "3:4",
          alt: { it: "Partecipanti del workshop ai tamburi di Sambazita", en: "Workshop participants playing Sambazita’s drums" } },
        { tipo: "video", src: "assets/vibes/2026-11-06/samba-workshop.mp4", poster: "assets/vibes/2026-11-06/samba-workshop.jpg", formato: "9:16",
          alt: { it: "Il workshop di samba con Sambazita, tra tamburi e bolle", en: "The samba workshop with Sambazita, among drums and bubbles" } },
        { tipo: "video", src: "assets/vibes/2026-11-06/jam-session.mp4", poster: "assets/vibes/2026-11-06/jam-session.jpg", formato: "9:16",
          alt: { it: "La live jam session e il pubblico", en: "The live jam session and the crowd" } },
        { tipo: "video", src: "assets/vibes/2026-11-06/tavola-cunzata-live.mp4", poster: "assets/vibes/2026-11-06/tavola-cunzata-live.jpg", formato: "3:4",
          alt: { it: "Tavola Cunzata dal vivo, tra racconti e danza colombiana", en: "Tavola Cunzata live, with stories and Colombian dance" } },
        { tipo: "foto", src: "assets/vibes/2026-11-06/selezione.webp", formato: "3:4",
          alt: { it: "La selezione musicale a fine serata", en: "The late-night music selection" } }
      ],
      // sfera ricolorata con i colori di Tavola Cunzata (si vede solo senza locandinaHero)
      sfera: { src: "assets/sfera-tavola-cunzata.webp", ombra: "rgba(3, 195, 241, .35)" },
      orario: { inizio: "19:00", fine: null },
      senzaPass: { it: "5€ al botteghino dopo le 22:30", en: "€5 at the box office after 10:30 pm" },
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      lineup: [
        {
          nome: { it: "Workshop di SAMBA e PERCUSSIONI", en: "SAMBA and PERCUSSION Workshop" }, ora: "19:00", tag: "Workshop",
          note: { it: "a cura di Sambazita", en: "by Sambazita" }, link: "https://www.instagram.com/sambazita_/",
          attivita: "samba-2026-11-06",
          dettagli: {
            testo: [
              { it: "Un workshop aperto a chiunque abbia voglia di mettersi in gioco, scoprire nuove sonorità e lasciarsi coinvolgere dall’energia della musica brasiliana.",
                en: "A workshop open to anyone who wants to get involved, discover new sounds and be swept up by the energy of Brazilian music." },
              { it: "Il samba non è solo musica: è corpo, condivisione, energia collettiva. È imparare ad ascoltarsi, trovare il proprio tempo e diventare parte di un unico grande suono. Nessuna esperienza richiesta.",
                en: "Samba isn’t just music: it’s body, sharing, collective energy. It’s learning to listen to each other, finding your own time and becoming part of one big sound. No experience needed." }
            ]
          }
        },
        {
          nome: { it: "Cena Colombiana", en: "Colombian Dinner" }, ora: "20:00", tag: { it: "Cena", en: "Dinner" },
          note: { it: "con Marina dell’Antojito Colombiano", en: "with Marina of Antojito Colombiano" }, link: "6nov-tavolacunzata/",
          attivita: "tavolacunzata-2026-11-06",
          dettagli: {
            testo: [
              { it: "Marina e la sua cucina dell’Antojito Colombiano. La cena è su prenotazione, prezzo speciale 15€ con bevanda inclusa.",
                en: "Marina and her Antojito Colombiano cooking. The dinner is by reservation, special price €15 including a drink." },
              { it: "Menù: arroz con pollo (riso con pollo, tipico colombiano) · due empanadas, pollo e carne · hawaiana (cipollina colombiana) · bebida “La Colombiana” gusto uva o fragola, analcolica. Menù veggy: arroz con verdure · due empanadas alle verdure · platanos · bebida “La Colombiana”.",
                en: "Menu: arroz con pollo (chicken and rice, a Colombian classic) · two empanadas, chicken and beef · hawaiana (Colombian spring onion) · “La Colombiana” soft drink, grape or strawberry. Veggie menu: rice with vegetables · two vegetable empanadas · platanos · “La Colombiana” soft drink." }
            ]
          }
        },
        {
          nome: "Tavola Cunzata", ora: "21:00", tag: "Live Podcast", main: true, link: "https://www.instagram.com/tavolacunzata.podcast/",
          note: { it: "ospite: Marina dell’Antojito Colombiano", en: "guest: Marina of Antojito Colombiano" },
          dettagli: {
            testo: [
              { it: "Tavola Cunzata si registra dal vivo e a tavola c’è Marina dell’Antojito Colombiano: dopo la cena, un viaggio da Catania fino alla Colombia tra racconti, musica, parole e sapori.",
                en: "Tavola Cunzata records live, with Marina of Antojito Colombiano at the table: after dinner, a journey from Catania to Colombia through stories, music, words and flavours." },
              { it: "La sua storia, le tradizioni e i piatti di casa, i modi di dire e cosa vuol dire portare le proprie radici dall’altra parte del mondo.",
                en: "Her story, home traditions and dishes, sayings, and what it means to carry your roots to the other side of the world." }
            ]
          }
        },
        { nome: "Live Jam Session", ora: "22:00", tag: "Live", note: { it: "con l’orchestra del podcast", en: "with the podcast’s orchestra" } },
        {
          nome: "Milenaria · Dario Aiello", ora: "23:30", tag: { it: "Sel Musicali", en: "Selections" }, note: { it: "cumbia · downtempo · elettronica", en: "cumbia · downtempo · electronic" },
          artisti: [{ nome: "Milenaria", link: "https://www.instagram.com/milenaria.sur/" }, { nome: "Dario Aiello", link: "https://www.instagram.com/darioaiello77/" }]
        },
        // minore: true = più piccolo delle proposte musicali (vino, cibo)
        {
          nome: "Vini Manciaciumi", tag: { it: "Cantina del giorno", en: "Winery of the day" }, minore: true, link: "https://www.instagram.com/manciaciumi.etna/",
          dettagli: {
            testo: [
              { it: "Nati sull’Etna nel 2020, intorno a una vecchia vigna. In siciliano “manciaciumi” è l’irrequietezza, il bisogno di fare, sperimentare, muoversi.",
                en: "Born on Etna in 2020, around an old vineyard. In Sicilian, “manciaciumi” means restlessness, the urge to do, experiment, move." },
              { it: "Oggi è il progetto di Dario Sciuto e Virginia Paracino, tutto etneo: versanti, vitigni e terroir di un unico vulcano.",
                en: "Today it’s Dario Sciuto and Virginia Paracino’s project, all from Etna: the slopes, grapes and terroirs of a single volcano." }
            ]
          }
        },
        { nome: "MONAMOUR", tag: { it: "Cucina dalle 19 alle 23", en: "Kitchen 7–11 pm" }, minore: true }
      ]
    },
    {
      id: "2026-11-13",
      data: "2026-11-13",
      locandine: [
        { src: "assets/locandine/2026-11-13-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 13 novembre 2026", en: "Poster of the 13 November 2026 night" } },
        { src: "assets/locandine/2026-11-13-workshop.jpg", formato: "4:5", alt: { it: "Locandina del workshop di conduction e danza con Andrea Liotta e Gaia Centamore", en: "Poster of the conduction and dance workshop with Andrea Liotta and Gaia Centamore" } },
        { src: "assets/locandine/2026-11-13-vino.jpg", formato: "4:5", alt: { it: "Locandina della cantina: Vini Tre.Mi.La di Gloria Di Paola, host Valerio Brunetto", en: "Poster of the winery: Tre.Mi.La wines by Gloria Di Paola, hosted by Valerio Brunetto" } }
      ],
      // locandinaHero: nella home la locandina al posto delle bolle animate (che restano qui sotto, non si vedono)
      locandinaHero: { src: "assets/locandine/2026-11-13-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 13 novembre 2026: workshop di conduction e danza, live di My friend Dario e Andrea Liotta, Vini Tre.Mi.La con Valerio Brunetto, DJ set di Franzuá, Cucina Romantica", en: "Poster of the 13 November 2026 night: conduction and dance workshop, My friend Dario and Andrea Liotta live, Tre.Mi.La wines with Valerio Brunetto, Franzuá DJ set, Cucina Romantica" } },
      // foto e video per la pagina Vibes (vibes.html#2026-11-13), file in assets/vibes/2026-11-13/
      // video stabilizzati, schiariti e accorciati (16.11): via la panoramica buia e il mixer mosso, via l'inizio sfocato del live
      vibes: [
        { tipo: "video", src: "assets/vibes/2026-11-13/visuals-live.mp4", poster: "assets/vibes/2026-11-13/visuals-live.jpg", formato: "9:16",
          alt: { it: "Le visuals sulle bolle e il palco pronto per il live", en: "The visuals on the bubbles and the stage set for the live show" } },
        { tipo: "video", src: "assets/vibes/2026-11-13/cena-vini.mp4", poster: "assets/vibes/2026-11-13/cena-vini.jpg", formato: "9:16",
          alt: { it: "La cena di Cucina Romantica nel cortile e i vini Tre.Mi.La", en: "Cucina Romantica's dinner in the courtyard and Tre.Mi.La wines" } },
        { tipo: "video", src: "assets/vibes/2026-11-13/live.mp4", poster: "assets/vibes/2026-11-13/live.jpg", formato: "9:16",
          alt: { it: "Il live: percussioni e synth sotto le visuals", en: "The live set: percussion and synths under the visuals" } },
        { tipo: "video", src: "assets/vibes/2026-11-13/dj-set.mp4", poster: "assets/vibes/2026-11-13/dj-set.jpg", formato: "9:16",
          alt: { it: "Si balla durante il DJ set", en: "Dancing during the DJ set" } }
      ],
      // pass: false = niente pass gratuiti questa volta (scelta dell'utente, 09.11): niente scheda né bottoni "Prenota pass"
      pass: false,
      // bolle: la grafica divisa in livelli (assets/sfera-13-11/), ognuna con il suo movimento;
      // box = [sinistra, alto, lato] in % del quadrato della sfera; moto: deriva · ondeggia · orbita · rimbalza;
      // logo: true = scritta bolla® al centro di quella bolla. src = immagine fissa (anteprima e "riduci movimento").
      sfera: { src: "assets/sfera-13-11.webp", ombra: "rgba(240, 48, 90, .35)",
        bolle: [
          { src: "assets/sfera-13-11/blu.webp", box: [22.877, 55.959, 38.63], moto: "deriva" },
          { src: "assets/sfera-13-11/red.webp", box: [17.808, 17.877, 58.63], moto: "ondeggia", logo: true },
          { src: "assets/sfera-13-11/tl.webp",  box: [-0.822, 5.411, 45.753], moto: "orbita" },
          { src: "assets/sfera-13-11/gia.webp", box: [69.863, 57.74, 30.959], moto: "rimbalza" }
        ] },
      orario: { inizio: "19:00", fine: null },
      ingresso: { it: "Gratis prima di mezzanotte, 10€ dopo mezzanotte", en: "Free before midnight, €10 after midnight" },
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      lineup: [
        {
          nome: { it: "Workshop di conduction e danza", en: "Conduction and dance workshop" }, ora: "19:00", tag: "Workshop",
          note: { it: "a cura di Andrea Liotta e Gaia Centamore", en: "by Andrea Liotta and Gaia Centamore" },
          attivita: "conduction-2026-11-13",
          dettagli: {
            testo: [
              { it: "Il corpo suona, il suono muove. Un direttore, un gruppo di musicisti, un gruppo di danzatori: due ore per comporre dal vivo.",
                en: "The body plays, the sound moves. A conductor, a group of musicians, a group of dancers: two hours to compose live." },
              { it: "Il direttore guida i musicisti con i gesti, senza spartito, e i danzatori si muovono sulla musica che nasce. Per tutti: si partecipa in piedi, da seduti o con le sole mani. Porta abiti comodi.",
                en: "The conductor leads the musicians with gestures, without a score, and the dancers move to the music as it is born. For everyone: take part standing, sitting or with just your hands. Wear comfortable clothes." },
              { it: "A cura di Andrea Liotta (musica e conduction) e Gaia Centamore (danza).",
                en: "Led by Andrea Liotta (music and conduction) and Gaia Centamore (dance)." }
            ].concat(BIO_GAIA_CENTAMORE)
          }
        },
        {
          nome: { it: "Cena con Cucina Romantica", en: "Dinner with Cucina Romantica" }, ora: "19:00", tag: { it: "Cena", en: "Dinner" },
          note: { it: "piattini di stagione", en: "seasonal small plates" }, link: "https://www.instagram.com/cucina.romantica/",
          attivita: "cucinaromantica-2026-11-13",
          dettagli: {
            testo: [
              { it: "Piattini di stagione con ingredienti del territorio, erbe spontanee e tanto cuore: sapori siciliani d’autunno, dall’antipasto al dolce. Cucina aperta dalle 19 alle 23, posti limitati: prenota il tavolo.",
                en: "Seasonal small plates with local ingredients, wild herbs and lots of heart: Sicilian autumn flavours, from starters to dessert. Kitchen open 7–11 pm, limited seats: book a table." }
            ]
          }
        },
        {
          nome: "My friend Dario + Andrea Liotta", ora: "22:00", tag: "Live", main: true,
          artisti: [{ nome: "My friend Dario", link: "https://www.instagram.com/myfriend.dario/" }, { nome: "Andrea Liotta", link: "https://www.instagram.com/andrea_liotta_music/" }],
          dettagli: { titolo: "Andrea Liotta", testo: BIO_ANDREA_LIOTTA }
        },
        { nome: "Franzuá", ora: "23:30", tag: "DJ set", note: "downtempo · cumbia · afrobeat", link: "https://www.instagram.com/franzua_imagerie/" },
        // minore: true = più piccolo delle proposte musicali (vino, cibo)
        {
          nome: "Vini Tre.Mi.La", tag: { it: "Cosa beviamo?", en: "What are we drinking?" }, minore: true, link: "https://tremilawine.com",
          note: { it: "di Gloria Di Paola · host Valerio Brunetto", en: "by Gloria Di Paola · host Valerio Brunetto" },
          dettagli: {
            testo: [
              { it: "Valerio Brunetto consiglia Tre.Mi.La: la piccola azienda vitivinicola artigianale fondata da Gloria Di Paola nel 2019, alle pendici dell’Etna. Il nome unisce i tre paesi delle sue radici: Trecastagni, Milo e Lavinaio.",
                en: "Valerio Brunetto recommends Tre.Mi.La: the small artisan winery founded by Gloria Di Paola in 2019 on the slopes of Etna. The name joins the three villages of her roots: Trecastagni, Milo and Lavinaio." },
              { it: "Vigne lavorate a mano, nel rispetto della biodiversità: Carricante, Catarratto e Nerello Mascalese, con un obiettivo, vinificare su tutti e quattro i versanti del vulcano.",
                en: "Vineyards worked by hand, respecting biodiversity: Carricante, Catarratto and Nerello Mascalese, with one goal: making wine on all four slopes of the volcano." }
            ]
          }
        },
        { nome: "Cucina Romantica", tag: { it: "Cucina dalle 19 alle 23", en: "Kitchen 7–11 pm" }, minore: true, link: "https://www.instagram.com/cucina.romantica/" }
      ]
    },
    {
      // 27.11 (richiesta dell'utente, 19.11): locandina animata senza line-up in loop nella home, pass gratuiti aperti,
      // psicoaperitivo di Psi.mposio su prenotazione. Line-up ancora in definizione: orari di live e DJ set in arrivo.
      id: "2026-11-27",
      data: "2026-11-27",
      // locandinaHero: locandina statica con la line-up (richiesta dell'utente, 20.11: al posto del video in loop, più grande);
      // dal 24.11 la versione definitiva dell'utente (Drive, Locandine/bolla-27-11-serata-definitiva.jpg)
      locandinaHero: { src: "assets/locandine/2026-11-27-serata.jpg", formato: "4:5", grande: true,
        alt: { it: "Locandina della serata del 27 novembre 2026 al MONO: Stare in Bolla, cos’è il flow? Psicoaperitivo a cura di PSI.MPOSIO; Officina Tropicale live & impro; Franzuá & Andrea Guglielmino DJ set (Mycelium Collective); Cantina Tre.Mi.La, vino del giorno; monAmour, cucina aperta dalle 19 alle 23",
               en: "Poster of the 27 November 2026 night at MONO: Stare in Bolla, what is flow? Psycho-aperitivo by PSI.MPOSIO; Officina Tropicale live & impro; Franzuá & Andrea Guglielmino DJ set (Mycelium Collective); Tre.Mi.La winery, wine of the day; monAmour, kitchen open 7–11 pm" } },
      locandine: [
        { src: "assets/locandine/2026-11-27-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 27 novembre 2026", en: "Poster of the 27 November 2026 night" } },
        { src: "assets/locandine/2026-11-27-psimposio.jpg", formato: "4:5", alt: { it: "Locandina dello psicoaperitivo Stare in Bolla a cura di PSI.MPOSIO", en: "Poster of the Stare in Bolla psycho-aperitivo by PSI.MPOSIO" } }
      ],
      // foto e video per la pagina Vibes (vibes.html#2026-11-27), file in assets/vibes/2026-11-27/ (richiesta dell'utente, 30.11):
      // un video per momento, stabilizzati e schiariti con tools/video/stabilizza (720x1280, 30 fps)
      vibes: [
        { tipo: "video", src: "assets/vibes/2026-11-27/workshop.mp4", poster: "assets/vibes/2026-11-27/workshop.jpg", formato: "9:16",
          alt: { it: "Lo psicoaperitivo di Psi.mposio: il pubblico applaude, le psicoterapeute e i tavoli", en: "Psi.mposio's psycho-aperitivo: the audience applauding, the psychotherapists and the tables" } },
        { tipo: "video", src: "assets/vibes/2026-11-27/live.mp4", poster: "assets/vibes/2026-11-27/live.jpg", formato: "9:16",
          alt: { it: "Un bicchiere che si apre sul palco: il live di Officina Tropicale", en: "A glass opening onto the stage: Officina Tropicale live" } },
        { tipo: "video", src: "assets/vibes/2026-11-27/dj-set.mp4", poster: "assets/vibes/2026-11-27/dj-set.jpg", formato: "9:16",
          alt: { it: "Si balla durante il DJ set sotto le bolle", en: "Dancing during the DJ set under the bubbles" } }
      ],
      orario: { inizio: "19:00", fine: null },
      senzaPass: { it: "5€ al botteghino dopo le 22:30", en: "€5 at the box office after 10:30 pm" },
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      lineup: [
        {
          nome: { it: "STARE IN BOLLA — cos’è il flow?", en: "STARE IN BOLLA — what is flow?" }, ora: "19:00", tag: { it: "Psicoaperitivo", en: "Psycho-aperitivo" },
          note: { it: "a cura di Psi.mposio", en: "by Psi.mposio" },
          attivita: "psimposio-2026-11-27",
          dettagli: {
            testo: [
              { it: "Un “salotto psicologico” attorno ai tavoli, con qualcosa da bere e da mangiare: parliamo di cosa significa stare in bolla, come riconoscerla, come entrarci, come uscirne e cosa vuol dire seguire il proprio flow.",
                en: "A “psychological living room” around the tables, with something to drink and eat: we talk about what it means to be in the bubble, how to recognise it, get in, get out, and what it means to follow your own flow." },
              { it: "Con le psicoterapeute Marika Toscano e Giuliana Palmieri. Contributo 6€, posti limitati, prenotazione richiesta.",
                en: "With psychotherapists Marika Toscano and Giuliana Palmieri. €6 contribution, limited places, booking required." }
            ]
          }
        },
        // foto e bio dei musicisti (richiesta dell'utente, 24.11): ritratti 4:5 in assets/artisti/2026-11-27, originali nel Drive
        {
          nome: "OFFICINA TROPICALE", tag: "Live & impro", main: true,
          dettagli: {
            persone: [
              { nome: "Karen Ramirez", foto: "assets/artisti/2026-11-27/karen-ramirez.webp",
                ruolo: { it: "batteria e percussioni", en: "drums and percussion" },
                testo: { it: "Batterista, percussionista e polistrumentista, con studi alla Facultad de Artes (ASAB) dell’Università Francisco José de Caldas. Da più di dieci anni è musicista di sessione tra latin, salsa, rock, jazz e blues, in festival, concerti ed eventi in Colombia, Spagna, Italia, Albania, Grecia, Turchia, Egitto e Germania.",
                  en: "Drummer, percussionist and multi-instrumentalist, trained at the Facultad de Artes (ASAB) of the Francisco José de Caldas University. For more than ten years a session musician across latin, salsa, rock, jazz and blues, at festivals, concerts and events in Colombia, Spain, Italy, Albania, Greece, Turkey, Egypt and Germany." } },
              { nome: "Roberto Oliveri", foto: "assets/artisti/2026-11-27/roberto-oliveri.webp",
                ruolo: { it: "piano e tastiere", en: "piano and keys" },
                testo: { it: "Pianista, tastierista e polistrumentista siciliano di Valguarnera Caropepe. Autodidatta, sale sul palco a 11 anni. I viaggi, e soprattutto il Sud America, hanno contaminato la sua musica: piano, organo e tastiere tra rock, blues, funk, jazz, ritmi latini e sfumature elettroniche.",
                  en: "Sicilian pianist, keyboard player and multi-instrumentalist from Valguarnera Caropepe. Self-taught, he was on stage at 11. His travels, above all to South America, shaped his music: piano, organ and keys across rock, blues, funk, jazz, Latin rhythms and electronic shades." } },
              { nome: "Maria Conticello", foto: "assets/artisti/2026-11-27/maria-conticello.webp",
                ruolo: { it: "voce e chitarra", en: "vocals and guitar" },
                testo: { it: "Scopre la musica a 16 anni, con la chitarra nell’angolo della camera: improvvisa e comincia a scrivere. L’amore per la sua terra la porta ad agraria, quello per la musica al conservatorio, dove studia canto jazz. Nei live si lascia attraversare da folk, bossa e cumbia; nelle sue canzoni resta il sapore di casa.",
                  en: "She found music at 16, with the guitar in the corner of her room: she improvised and started writing. Love for her land took her to study agriculture, love for music to the conservatory, where she studies jazz singing. Live, she lets folk, bossa and cumbia run through her; her songs keep the taste of home." } },
              { nome: "Dario Aiello", foto: "assets/artisti/2026-11-27/dario-aiello.webp",
                ruolo: { it: "DJ e produttore", en: "DJ and producer" },
                testo: { it: "DJ e produttore, ha dato vita a Selva Cosmica, collettivo aperto e in continua evoluzione che fa da ponte sonoro tra Sicilia e Colombia: ritmi ancestrali del Sud del mondo che si rivestono di elettronica e dub techno. Nei suoi set si muove tra elettronica, dub e downtempo.",
                  en: "DJ and producer, he started Selva Cosmica, an open, ever-evolving collective that builds a sonic bridge between Sicily and Colombia: ancestral rhythms of the Global South dressed in electronics and dub techno. His sets move between electronic music, dub and downtempo." } }
            ]
          }
        },
        {
          nome: "Franzuà & Andrea Guglielmino", tag: "DJ set", note: "Mycelium Collective",
          artisti: [{ nome: "Franzuà", link: "https://www.instagram.com/franzua_imagerie/" }, { nome: "Andrea Guglielmino" }]
        },
        // minore: true = più piccolo delle proposte musicali (vino, cibo); Tre.Mi.La aggiunta il 23.11 (richiesta dell'utente)
        {
          nome: "Cantina Tre.Mi.La", tag: { it: "Vino del giorno", en: "Wine of the day" }, minore: true, link: "https://tremilawine.com",
          note: { it: "di Gloria Di Paola", en: "by Gloria Di Paola" },
          dettagli: {
            testo: [
              { it: "Tre.Mi.La è la piccola azienda vitivinicola artigianale fondata da Gloria Di Paola nel 2019, alle pendici dell’Etna. Il nome unisce i tre paesi delle sue radici: Trecastagni, Milo e Lavinaio.",
                en: "Tre.Mi.La is the small artisan winery founded by Gloria Di Paola in 2019 on the slopes of Etna. The name joins the three villages of her roots: Trecastagni, Milo and Lavinaio." },
              { it: "Vigne lavorate a mano, nel rispetto della biodiversità: Carricante, Catarratto e Nerello Mascalese, con un obiettivo, vinificare su tutti e quattro i versanti del vulcano.",
                en: "Vineyards worked by hand, respecting biodiversity: Carricante, Catarratto and Nerello Mascalese, with one goal: making wine on all four slopes of the volcano." }
            ]
          }
        },
        { nome: "MONAMOUR", tag: { it: "Cucina dalle 19 alle 23", en: "Kitchen 7–11 pm" }, minore: true }
      ]
    },
    {
      // 4.12 (richiesta dell'utente, 30.11): bolla della serata (grafica dell'utente + logo bianco);
      // dall'1.12 locandina definitiva dell'utente in home e line-up completa (dalla locandina). Pass gratuiti dall'1.12.
      id: "2026-12-04",
      data: "2026-12-04",
      sfera: { src: "assets/sfera-04-12.webp", ombra: "rgba(232, 92, 52, .35)" },
      locandinaHero: { src: "assets/locandine/2026-12-04-serata.jpg", formato: "4:5", grande: true,
        alt: { it: "Locandina della serata del 4 dicembre 2026 al MONO: Dall’Idea al Suono, workshop, fare musica con le proprie orecchie; Liotru Afro Beat live & impro; Poliritmia, Kabir, Cape Coral DJ set; monAmour, cucina aperta dalle 19 alle 23",
               en: "Poster of the 4 December 2026 night at MONO: From Idea to Sound, workshop, making music with your own ears; Liotru Afro Beat live & impro; Poliritmia, Kabir, Cape Coral DJ set; monAmour, kitchen open 7–11 pm" } },
      locandine: [
        { src: "assets/locandine/2026-12-04-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 4 dicembre 2026", en: "Poster of the 4 December 2026 night" } },
        { src: "assets/locandine/2026-12-04-workshop.jpg", formato: "4:5", alt: { it: "Locandina del workshop Dall’idea al suono con STEREOCOOL", en: "Poster of the From idea to sound workshop with STEREOCOOL" } },
        // grafica della storia Liotru Afro Beat portata a 1080x1350 (richiesta dell'utente, 06.12): tolte righe vuote
        // sopra il logo, tra data e "Live", tra titolo e nomi, e il fondo sotto i volti (Sorgenti storia Liotru Afro Beat/ritaglio-4x5.py)
        { src: "assets/locandine/2026-12-04-liotru.jpg", formato: "4:5", alt: { it: "Grafica del live dei Liotru Afro Beat: Marco Letizia, Valerio Corona, Pier Dugukolò e Gianluca Ricceri davanti alla bolla", en: "Liotru Afro Beat live graphic: Marco Letizia, Valerio Corona, Pier Dugukolò and Gianluca Ricceri in front of the bubble" } }
      ],
      // video per la pagina Vibes (vibes.html#2026-12-04), file in assets/vibes/2026-12-04/ (richiesta dell'utente, 06.12):
      // IMG_4990 6-18 s (live), IMG_4995 intero (pista), IMG_5043 0-13 s (DJ set), con tools/video/stabilizza (720x1280, 30 fps)
      vibes: [
        { tipo: "video", src: "assets/vibes/2026-12-04/live.mp4", poster: "assets/vibes/2026-12-04/live.jpg", formato: "9:16",
          alt: { it: "Il live dei Liotru Afro Beat: djembe, batteria e balafon davanti alla parete delle bolle", en: "Liotru Afro Beat live: djembe, drums and balafon in front of the bubble wall" } },
        { tipo: "video", src: "assets/vibes/2026-12-04/pista.mp4", poster: "assets/vibes/2026-12-04/pista.jpg", formato: "9:16",
          alt: { it: "Si balla sotto il palco durante il live, braccia alzate", en: "Dancing in front of the stage during the live set, arms in the air" } },
        { tipo: "video", src: "assets/vibes/2026-12-04/dj-set.mp4", poster: "assets/vibes/2026-12-04/dj-set.jpg", formato: "9:16",
          alt: { it: "Si balla durante il DJ set sotto le volte del MONO", en: "Dancing during the DJ set under the MONO arches" } }
      ],
      orario: { inizio: "19:00", fine: null },   // cucina aperta dalle 19 (locandina)
      // pass gratuiti aperti come il 27.11 (richiesta dell'utente, 01.12): capienza 300 nel foglio Serate
      senzaPass: { it: "5€ al botteghino dopo le 22:30", en: "€5 at the box office after 10:30 pm" },
      // pass singoli, niente gruppi da 3 (richiesta dell'utente, 01.12): deve coincidere con pass_singolo nel foglio Serate
      passSingolo: true,
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      lineup: [
        {
          nome: { it: "Dall’idea al suono", en: "From idea to sound" }, ora: "19:30", tag: "Workshop",
          note: { it: "con STEREOCOOL", en: "with STEREOCOOL" },
          attivita: "stereocool-2026-12-04",
          dettagli: {
            testo: [
              { it: "Fare musica con le proprie orecchie: un workshop di produzione che unisce estetica e tecnica, per portare da soli un’idea fino al brano finito. Ogni età, ogni DAW.",
                en: "Making music with your own ears: a production workshop that brings aesthetics and technique together, to take an idea all the way to a finished track on your own. Any age, any DAW." },
              { it: "Contributo 8€, posti limitati, prenotazione richiesta.",
                en: "€8 contribution, limited places, booking required." }
            ],
            persone: [
              { nome: "Andrea Cipria (STEREOCOOL)", foto: "assets/artisti/2026-12-04/stereocool.jpg",
                ruolo: { it: "producer, musicista e DJ", en: "producer, musician and DJ" },
                testo: { it: "Producer, musicista e DJ di lungo corso: il mestiere lo pratica e lo insegna, anche in scuole come la NAM di Milano, con allievi dai 14 ai 60 anni. Instagram: @stereocool.",
                  en: "A long-standing producer, musician and DJ who both practises and teaches the craft, including at schools such as NAM in Milan, with students aged 14 to 60. Instagram: @stereocool." } }
            ]
          }
        },
        // resto della line-up dalla locandina definitiva (1.12)
        // bio dei Liotru Afro Beat (testo dell'utente, 01.12)
        // 03.12 (richiesta dell'utente): ora dalla storia (22:30), "Live", locandina della storia ritagliata e formazione
        {
          nome: "LIOTRU AFRO BEAT", ora: "22:30", tag: "Live", main: true,
          dettagli: {
            foto: { src: "assets/artisti/2026-12-04/liotru-afro-beat.webp", w: 800, h: 881,
              alt: { it: "Liotru Afro Beat: Marco Letizia, Valerio Corona, Pier Dugukolò e Gianluca Ricceri davanti alla bolla della serata",
                en: "Liotru Afro Beat: Marco Letizia, Valerio Corona, Pier Dugukolò and Gianluca Ricceri in front of the night’s bubble" } },
            testo: [
              { it: "Una band ispirata alle sonorità africane, ricca di ritmi e groove coinvolgenti che trasformano l’eredità afro in un’esperienza moderna e trascinante dove le melodie si muovono tra tradizione e contemporaneità.",
                en: "A band inspired by African sounds, full of rhythms and compelling grooves that turn the Afro heritage into a modern, irresistible experience where melodies move between tradition and the contemporary." },
              { it: "I brani dei Liotru Afro Beat si sviluppano su groove ostinati e circolari, tipici dell’afrobeat, sui quali si innestano melodie e cadenze ispirate da varie culture musicali.",
                en: "Liotru Afro Beat’s songs grow on insistent, circular grooves, typical of afrobeat, onto which melodies and cadences inspired by many musical cultures are grafted." },
              { it: "La sezione ritmica è composta da batteria, basso e chitarra, a cui si aggiungono strumenti tipici e tradizionali dell’Africa occidentale come il Djembe, il Tama (talking drum), il Balafon (xilofono in legno con risuonatori in zucca), il kamale n’goni, un’arpa a corde tipica del Mali.",
                en: "The rhythm section is drums, bass and guitar, joined by traditional West African instruments such as the djembe, the tama (talking drum), the balafon (a wooden xylophone with gourd resonators) and the kamale n’goni, a string harp typical of Mali." }
            ],
            persone: [
              { nome: "Marco Letizia", ruolo: { it: "kamale n’goni e chitarra", en: "kamale n’goni and guitar" } },
              { nome: "Pier Dugukolò", ruolo: { it: "balafon e djembe", en: "balafon and djembe" } },
              { nome: "Gianluca Ricceri", ruolo: { it: "basso", en: "bass" } },
              { nome: "Valerio Corona", ruolo: { it: "batteria", en: "drums" } }
            ]
          }
        },
        // 03.12: DJ set dalle 00:30, ognuno col suo profilo Instagram (anche nella scheda)
        {
          nome: "Poliritmia · Kabir · Cape Coral", ora: "00:30", tag: "DJ set",
          artisti: [{ nome: "Poliritmia", link: "https://www.instagram.com/poliritmia/" },
            { nome: "Kabir", link: "https://www.instagram.com/pierlupunto/" },
            { nome: "Cape Coral", link: "https://www.instagram.com/_cutra/" }],
          dettagli: {
            persone: [
              { nome: "Poliritmia", instagram: "poliritmia" },
              { nome: "Kabir", instagram: "pierlupunto" },
              { nome: "Cape Coral", instagram: "_cutra" }
            ]
          }
        },
        { nome: "MONAMOUR", tag: { it: "Cucina dalle 19 alle 23", en: "Kitchen 7–11 pm" }, minore: true }
      ]
    },
    {
      // 11.12 (richiesta dell'utente, 06.12): in home la sfera bolla® di sempre (assets/sfera-logo.webp, nessuna voce sfera),
      // data e luogo, line-up "COMING SOON". Senza pass 5€ al botteghino dopo le 22:30 (scelta dell'utente, 07.12).
      // I workshop della sera (manga, Drum Circle) hanno data e luogo propri nelle loro attività.
      // 10.12 (richiesta dell'utente): tolto dal sito il workshop di sale aromatico (voce in line-up e pagina di prenotazione).
      // 07.12 (richiesta dell'utente): i tre workshop in line-up con i bottoni di prenotazione e pass gratuiti aperti.
      id: "2026-12-11",
      data: "2026-12-11",
      // pass singoli, niente gruppi da 3: coincide con pass_singolo del foglio Serate (lo stato del backend dà singolo: true)
      passSingolo: true,
      // locandina della serata dell'utente in home (richiesta dell'utente, 08.12), grande come il 4.12
      locandinaHero: { src: "assets/locandine/2026-12-11-serata.jpg", formato: "4:5", grande: true,
        alt: { it: "Locandina della serata dell'11 dicembre 2026 al MONO: workshop Disegna il tuo Yonkoma, Drum Circle, autoproduzione di sale aromatico e stampa artigianale; Officina Tropicale live & impro; Turkistan, Parallel, Franzuá DJ set; monAmour, cucina aperta dalle 19 alle 23",
               en: "Poster of the 11 December 2026 night at MONO: workshops Draw your own Yonkoma, Drum Circle, homemade aromatic salt and hand printing; Officina Tropicale live & impro; Turkistan, Parallel, Franzuá DJ set; monAmour, kitchen open 7–11 pm" } },
      // locandine per Eventi passati (richiesta dell'utente, 13.12): serata, workshop di manga, Drum Circle
      locandine: [
        { src: "assets/locandine/2026-12-11-serata.jpg", alt: { it: "Locandina della serata dell'11 dicembre 2026", en: "Poster of the 11 December 2026 night" } },
        { src: "assets/locandine/2026-12-11-workshop-manga.jpg", alt: { it: "Locandina del workshop di manga con CHE", en: "Poster of the manga workshop with CHE" } },
        { src: "assets/locandine/2026-12-11-workshop-drum-circle.jpg", alt: { it: "Locandina del Drum Circle con Romina Adorno Pincha", en: "Poster of the Drum Circle with Romina Adorno Pincha" } }
      ],
      senzaPass: { it: "5€ al botteghino dopo le 22:30", en: "€5 at the box office after 10:30 pm" },
      orario: { inizio: "19:00", fine: null },   // i workshop dell'11.12 iniziano alle 19:00
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      // programmaPubblico: false = riga al posto dei nomi; programmaTesto = il testo di quella riga (default "TO BE ANNOUNCED")
      // 08.12 (richiesta dell'utente): line-up completa dalla locandina della serata, niente più "COMING SOON"
      // (ora del live non sulla locandina: per ora senza ora; DJ set 00:30 dall'utente)
      // annunciato: true = in home sopra "COMING SOON" (quando programmaPubblico è false); bottone = testo del bottone in home (i tre workshop hanno
      // lo stesso "Prenota il workshop" nelle loro pagine, qui serve distinguerli)
      lineup: [
        {
          nome: { it: "Workshop di manga", en: "Manga workshop" }, ora: "19:00", tag: "Workshop", annunciato: true,
          note: { it: "con CHE", en: "with CHE" },
          // 11.12 (richiesta dell'utente): bottone di prenotazione tolto dalla home, la pagina prenota.html?e=manga-2026-12-11 resta
          // attivita: "manga-2026-12-11",
          // bottone: { it: "Prenota manga", en: "Book manga" },
          dettagli: {
            testo: [
              { it: "Yonkoma, una storia in quattro vignette: progetti e disegni il tuo fumetto, dall’idea alla tavola finita. Materiale incluso, in regalo pennino e portapennino offerti da l’artistica.",
                en: "Yonkoma, a story in four panels: plan and draw your own comic, from the idea to the finished page. Materials included, plus a nib and nib holder from l’artistica." },
              { it: "Contributo 20€, posti limitati, prenotazione richiesta.",
                en: "€20 contribution, limited places, booking required." }
            ],
            persone: [
              { nome: "CHE", instagram: "murdahsrvc", ruolo: { it: "autore di MURDAH SRVC", en: "author of MURDAH SRVC" } }
            ]
          }
        },
        {
          nome: "Drum Circle", ora: "20:00", tag: "Workshop", annunciato: true,   // 11.12: spostato alle 20:00 per motivi logistici (richiesta dell'utente)
          note: { it: "con Romina Adorno Pincha", en: "with Romina Adorno Pincha" },
          attivita: "drumcircle-2026-12-11",
          bottone: { it: "Prenota Drum Circle", en: "Book Drum Circle" },
          dettagli: {
            testo: [
              { it: "Tamburi e percussioni in cerchio: si improvvisano ritmi insieme, senza pubblico e senza bisogno di esperienza musicale o spartiti.",
                en: "Drums and percussion in a circle: improvising rhythms together, with no audience and no musical experience or sheet music needed." },
              { it: "Contributo 8€, posti limitati, prenotazione richiesta.",
                en: "€8 contribution, limited places, booking required." }
            ],
            persone: [
              { nome: "Romina Adorno Pincha",
                ruolo: { it: "percussionista, facilitatrice Drum Circle", en: "percussionist, Drum Circle facilitator" },
                testo: { it: "Percussionista con esperienza ventennale, facilitatrice Drum Circle e direttrice della BandaCircular.",
                  en: "Percussionist with twenty years of experience, Drum Circle facilitator and director of BandaCircular." } }
            ]
          }
        },
        // scheda di Officina Tropicale come il 27.11 (richiesta dell'utente, 08.12)
        {
          nome: "OFFICINA TROPICALE", tag: "Live & impro", main: true,
          dettagli: {
            persone: [
              { nome: "Karen Ramirez", foto: "assets/artisti/2026-11-27/karen-ramirez.webp",
                ruolo: { it: "batteria e percussioni", en: "drums and percussion" },
                testo: { it: "Batterista, percussionista e polistrumentista, con studi alla Facultad de Artes (ASAB) dell’Università Francisco José de Caldas. Da più di dieci anni è musicista di sessione tra latin, salsa, rock, jazz e blues, in festival, concerti ed eventi in Colombia, Spagna, Italia, Albania, Grecia, Turchia, Egitto e Germania.",
                  en: "Drummer, percussionist and multi-instrumentalist, trained at the Facultad de Artes (ASAB) of the Francisco José de Caldas University. For more than ten years a session musician across latin, salsa, rock, jazz and blues, at festivals, concerts and events in Colombia, Spain, Italy, Albania, Greece, Turkey, Egypt and Germany." } },
              { nome: "Roberto Oliveri", foto: "assets/artisti/2026-11-27/roberto-oliveri.webp",
                ruolo: { it: "piano e tastiere", en: "piano and keys" },
                testo: { it: "Pianista, tastierista e polistrumentista siciliano di Valguarnera Caropepe. Autodidatta, sale sul palco a 11 anni. I viaggi, e soprattutto il Sud America, hanno contaminato la sua musica: piano, organo e tastiere tra rock, blues, funk, jazz, ritmi latini e sfumature elettroniche.",
                  en: "Sicilian pianist, keyboard player and multi-instrumentalist from Valguarnera Caropepe. Self-taught, he was on stage at 11. His travels, above all to South America, shaped his music: piano, organ and keys across rock, blues, funk, jazz, Latin rhythms and electronic shades." } },
              { nome: "Maria Conticello", foto: "assets/artisti/2026-11-27/maria-conticello.webp",
                ruolo: { it: "voce e chitarra", en: "vocals and guitar" },
                testo: { it: "Scopre la musica a 16 anni, con la chitarra nell’angolo della camera: improvvisa e comincia a scrivere. L’amore per la sua terra la porta ad agraria, quello per la musica al conservatorio, dove studia canto jazz. Nei live si lascia attraversare da folk, bossa e cumbia; nelle sue canzoni resta il sapore di casa.",
                  en: "She found music at 16, with the guitar in the corner of her room: she improvised and started writing. Love for her land took her to study agriculture, love for music to the conservatory, where she studies jazz singing. Live, she lets folk, bossa and cumbia run through her; her songs keep the taste of home." } },
              { nome: "Dario Aiello", foto: "assets/artisti/2026-11-27/dario-aiello.webp",
                ruolo: { it: "DJ e produttore", en: "DJ and producer" },
                testo: { it: "DJ e produttore, ha dato vita a Selva Cosmica, collettivo aperto e in continua evoluzione che fa da ponte sonoro tra Sicilia e Colombia: ritmi ancestrali del Sud del mondo che si rivestono di elettronica e dub techno. Nei suoi set si muove tra elettronica, dub e downtempo.",
                  en: "DJ and producer, he started Selva Cosmica, an open, ever-evolving collective that builds a sonic bridge between Sicily and Colombia: ancestral rhythms of the Global South dressed in electronics and dub techno. His sets move between electronic music, dub and downtempo." } }
            ]
          }
        },
        {
          nome: "Turkistan · Parallel · Franzuá", ora: "00:30", tag: "DJ set",   // ora: richiesta dell'utente, 08.12
          // profili Instagram di Turkistan e Parallel dall'utente (08.12), anche nella scheda come il 4.12
          artisti: [{ nome: "Turkistan", link: "https://www.instagram.com/turki__stan/" },
            { nome: "Parallel", link: "https://www.instagram.com/parallel_release/" },
            { nome: "Franzuá", link: "https://www.instagram.com/franzua_imagerie/" }],
          dettagli: {
            persone: [
              { nome: "Turkistan", instagram: "turki__stan" },
              { nome: "Parallel", instagram: "parallel_release" },
              { nome: "Franzuá", instagram: "franzua_imagerie" }
            ]
          }
        },
        { nome: "MONAMOUR", tag: { it: "Cucina dalle 19 alle 23", en: "Kitchen 7–11 pm" }, minore: true }
      ]
    },
    {
      // 18.12 (richiesta dell'utente, 13.12): locandina della serata in home. Line-up dalla locandina.
      // Pass singoli e 5€ dopo le 22:30 come l'11.12 (scelta di Claude, da confermare con l'utente).
      id: "2026-12-18",
      data: "2026-12-18",
      passSingolo: true,
      locandinaHero: { src: "assets/locandine/2026-12-18-serata.jpg", formato: "4:5", grande: true,
        alt: { it: "Locandina della serata del 18 dicembre 2026 al MONO: Cratere Centrale live; Franco Corica, Franzuá, Barbarella le Mariage DJ set; workshop Come creare il tuo Ojo de Dios con Alessia Volpe e Apprendi l'arte del linoleum con Agata Vitale; Cucina Romantica, cucina aperta dalle 19 alle 23",
               en: "Poster of the 18 December 2026 night at MONO: Cratere Centrale live; Franco Corica, Franzuá, Barbarella le Mariage DJ set; workshops Make your own Ojo de Dios with Alessia Volpe and Learn the art of linocut with Agata Vitale; Cucina Romantica, kitchen open 7–11 pm" } },
      locandine: [
        { src: "assets/locandine/2026-12-18-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 18 dicembre 2026", en: "Poster of the 18 December 2026 night" } },
        { src: "assets/locandine/2026-12-cucina-romantica-feste.jpg", alt: { it: "Locandina del pop-up delle feste di Cucina Romantica & Valerio Brunetto al MONO", en: "Poster of the Cucina Romantica & Valerio Brunetto holiday pop-up at MONO" } }
        // le foto dei due workshop sono state tolte da qui (richiesta dell'utente, 24.12)
      ],
      // Vibes: video dell'utente (24.12), non ricompressi; il secondo del live tolto su sua richiesta (28.12)
      vibes: [
        { tipo: "video", src: "assets/vibes/2026-12-18/live.mp4", poster: "assets/vibes/2026-12-18/live.jpg", formato: "464:848",
          alt: { it: "Il live di Cratere Centrale: tastiere, sax, chitarra e percussioni tra le bolle", en: "Cratere Centrale live: keyboards, sax, guitar and percussion among the bubbles" } },
        { tipo: "video", src: "assets/vibes/2026-12-18/dj-set.mp4", poster: "assets/vibes/2026-12-18/dj-set.jpg", formato: "464:848",
          alt: { it: "Il DJ set in console, davanti al muro in pietra", en: "The DJ set at the decks, by the stone wall" } },
        { tipo: "video", src: "assets/vibes/2026-12-18/cortile.mp4", poster: "assets/vibes/2026-12-18/cortile.jpg", formato: "464:848",
          alt: { it: "Il pubblico nel cortile e al bar del MONO", en: "The crowd in the courtyard and at the MONO bar" } }
      ],
      senzaPass: { it: "5€ al botteghino dopo le 22:30", en: "€5 at the box office after 10:30 pm" },
      orario: { inizio: "19:00", fine: null },
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      lineup: [
        {
          nome: { it: "Come creare il tuo Ojo de Dios", en: "Make your own Ojo de Dios" }, ora: "19:00", tag: "Workshop",
          note: { it: "con Alessia Volpe", en: "with Alessia Volpe" },
          attivita: "ojodedios-2026-12-18",
          bottone: { it: "Prenota Ojo de Dios", en: "Book Ojo de Dios" },
          dettagli: {
            // foto in home (richiesta dell'utente, 17.12: "popola anche home per i workshop")
            foto: { src: "assets/artisti/2026-12-18/ojo-de-dios-gruppo.jpg", w: 1008, h: 1166,
              alt: { it: "Ojo de Dios di lana colorata intrecciati durante un workshop", en: "Ojo de Dios woven in coloured wool during a workshop" } },
            testo: [
              { it: "ELEMENTA — ARIA. Invisible Threads: l’antica arte dell’Ojo de Dios, oggetto rituale della cultura Wixárika, intrecciando fili di lana colorata su bastoncini di legno.",
                en: "ELEMENTA — AIR. Invisible Threads: the ancient art of the Ojo de Dios, a ritual object of the Wixárika culture, weaving coloured wool around wooden sticks." },
              { it: "Contributo 10€, posti limitati: è richiesta la prenotazione.", en: "€10 contribution, limited places: booking required." }
            ],
            persone: [
              { nome: "Alessia Volpe", foto: "assets/artisti/2026-12-18/alessia-volpe-ritratto.jpg",
                ruolo: { it: "educatrice esperienziale, fondatrice di TSO", en: "experiential educator, founder of TSO" } }
            ]
          }
        },
        {
          nome: { it: "Apprendi l’arte del linoleum", en: "Learn the art of linocut" }, ora: "19:00", tag: "Workshop",
          note: { it: "con Agata Vitale", en: "with Agata Vitale" },
          attivita: "linoleum-2026-12-18",
          bottone: { it: "Prenota linoleum", en: "Book linocut" },
          dettagli: {
            // foto e testi dalla pagina del workshop (richiesta dell'utente, 17.12: "popola anche home per i workshop")
            foto: { src: "assets/artisti/2026-12-18/linoleum-tigre.jpg", w: 900, h: 1200,
              alt: { it: "Matrice di linoleum con la testa di una tigre a fauci aperte, incisa a metà, e le sgorbie accanto", en: "Linoleum block with a tiger's head, jaws open, half carved, with the gouges beside it" } },
            testo: [
              { it: "Incidi a mano la tua matrice di linoleum e stampala. Porta un bozzetto del disegno che vuoi incidere: la matrice sarà in formato A6 (10,5 × 14,8 cm).",
                en: "Carve your own linoleum block by hand and print it. Bring a sketch of the design you want to carve: the block will be A6 size (10.5 × 14.8 cm)." },
              { it: "Contributo 10€, posti limitati: la prenotazione è effettiva dopo il pagamento con PayPal.", en: "€10 contribution, limited places: your booking is confirmed after paying with PayPal." }
            ],
            persone: [
              { nome: "Agata Vitale", ruolo: { it: "linoleografia", en: "linocut" }, instagram: "l_aita" }
            ]
          }
        },
        {
          nome: "Cucina Romantica", ora: "19:00", tag: { it: "Cena · cucina aperta 19–23", en: "Dinner · kitchen open 7–11 pm" },
          note: { it: "& Valerio Brunetto, pop-up delle feste", en: "& Valerio Brunetto, holiday pop-up" },
          attivita: "cucinaromantica-2026-12-18",
          bottone: { it: "Prenota il tavolo", en: "Book a table" }
        },
        {
          // bio dal press kit della band e foto dalla grafica social (richiesta dell'utente, 17.12)
          nome: "CRATERE CENTRALE", ora: "22:30", tag: "Live", main: true,   // orari live e DJ set: utente, 17.12
          note: "funk · jazz · broken beat",
          artisti: [{ nome: "CRATERE CENTRALE", link: "https://www.instagram.com/craterecentrale/" }],
          dettagli: {
            foto: { src: "assets/artisti/2026-12-18/cratere-centrale.jpg", w: 720, h: 900,
              alt: { it: "Cratere Centrale: i quattro musicisti davanti a un muro con graffiti", en: "Cratere Centrale: the four musicians in front of a graffiti wall" } },
            testo: [
              { it: "Band siciliana fondata da Dario Aiello e Andrea Normanno, musicisti, DJ e producer catanesi cresciuti tra club culture, funk e jazz. Con Daniele Salamone tra piano rhodes e synth bass e Cristiano Giardini al sax, mescolano funk e jazz a ritmi broken beat, house e hip hop.",
                en: "Sicilian band founded by Dario Aiello and Andrea Normanno, musicians, DJs and producers from Catania raised on club culture, funk and jazz. With Daniele Salamone on Rhodes and synth bass and Cristiano Giardini on sax, they blend funk and jazz with broken beat, house and hip hop." },
              { it: "Esordio al Ricci Weekender 2019 in apertura a Motor City Drum Ensemble e Gilles Peterson, poi live in tutta Italia (Biko a Milano, Dumbo a Bologna, La Claque a Genova) accanto a Nu Genea, Joshua Idehen e James Senese & Napoli Centrale. L’EP “Cratere Centrale” (2022) e il 7” “Excursions Vol. 2” (2023), su Roots Underground Records, sono stati apprezzati da Gilles Peterson, Volcov, Jimpster e da radio come Worldwide FM e The Lot Radio.",
                en: "They debuted at Ricci Weekender 2019 opening for Motor City Drum Ensemble and Gilles Peterson, then played across Italy (Biko in Milan, Dumbo in Bologna, La Claque in Genoa) alongside Nu Genea, Joshua Idehen and James Senese & Napoli Centrale. The EP “Cratere Centrale” (2022) and the 7” “Excursions Vol. 2” (2023), on Roots Underground Records, were praised by Gilles Peterson, Volcov, Jimpster and radio such as Worldwide FM and The Lot Radio." },
              { it: "Dario Aiello, chitarra e synth · Andrea Normanno, batteria · Daniele Salamone, piano e synth bass · Cristiano Giardini, sax e percussioni.",
                en: "Dario Aiello, guitar and synth · Andrea Normanno, drums · Daniele Salamone, piano and synth bass · Cristiano Giardini, sax and percussion." }
            ]
          }
        },
        {
          nome: "Franco Corica · Franzuá · Barbarella le Mariage", ora: "00:30", tag: "DJ set",
          // bio dalle grafiche social e dal press kit di Barbarella (richiesta dell'utente, 17.12); Instagram di Barbarella dal press kit
          artisti: [{ nome: "Franco Corica" }, { nome: "Franzuá", link: "https://www.instagram.com/franzua_imagerie/" },
            { nome: "Barbarella le Mariage", link: "https://www.instagram.com/barbarella_lemariage/" }],
          dettagli: {
            persone: [
              { nome: "Franco Corica", foto: "assets/artisti/2026-12-18/franco-corica.jpg",
                ruolo: { it: "DJ e producer", en: "DJ and producer" },
                testo: { it: "Un ampio immaginario sonoro che fonde house, techno ed electro con jazz contemporaneo e campioni dai territori inesplorati della musica dei videogiochi.",
                  en: "A wide sonic imagination that fuses house, techno and electro with contemporary jazz and samples from the uncharted lands of video game music." } },
              { nome: "Franzuá", instagram: "franzua_imagerie" },
              { nome: "Barbarella le Mariage", foto: "assets/artisti/2026-12-18/barbarella-le-mariage.jpg",
                ruolo: { it: "DJ e sound researcher", en: "DJ and sound researcher" },
                testo: { it: "Si muove tra club culture, paesaggio sonoro e pratiche collettive, tra ambient, dub psichedelico, trip hop, downtempo e techno. Attraverso loop, stratificazioni e ritmi morbidi costruisce set che invitano ad abbandonarsi al movimento, senza prendersi troppo sul serio.",
                  en: "She moves between club culture, soundscape and collective practices, across ambient, psychedelic dub, trip hop, downtempo and techno. With loops, layers and soft rhythms she builds sets that invite you to let go and move, without taking yourself too seriously." },
                instagram: "barbarella_lemariage" }
            ]
          }
        }
      ]
    },
    {
      // 25.12 (richiesta dell'utente, 22.12): locandina della serata; la palette di tutto il sito è in js/tema.js.
      // Orari e prezzi dall'utente (22.12). Il pass qui non dà l'ingresso gratuito ma il ridotto: 5€ invece di 10€ dalle 22:00
      // (passRidotto: cambia i testi della scheda in js/main.js).
      id: "2026-12-25",
      data: "2026-12-25",
      passSingolo: true,
      passRidotto: { it: "Con il pass entri a 5€ invece di 10€ dalle 22:00 in poi. Fino alle 22:00 l'ingresso è gratuito per tutti.",
        en: "With the pass you pay €5 instead of €10 from 10 pm. Until 10 pm entry is free for everyone." },
      ingresso: [
        { it: "Gratuito fino alle 22:00", en: "Free until 10 pm" },
        { it: "Dalle 22:00: 10€, ridotto 5€ con pass", en: "From 10 pm: €10, or €5 with a pass" }
      ],
      senzaPass: { it: "gratuito fino alle 22:00, poi 10€", en: "free until 10 pm, then €10" },
      locandinaHero: { src: "assets/locandine/2026-12-25-serata.jpg", formato: "4:5", grande: true,
        alt: { it: "Locandina della serata del 25 dicembre 2026 al MONO: Electro Hamad live; Bluemarina DJ set; Dario Aiello e Franzuá DJ set. Al centro la bolla con gli auguri di Natale in calligrafia araba",
               en: "Poster of the 25 December 2026 night at MONO: Electro Hamad live; Bluemarina DJ set; Dario Aiello and Franzuá DJ set. In the centre, the bubble with Christmas greetings in Arabic calligraphy" } },
      locandine: [
        { src: "assets/locandine/2026-12-25-serata.jpg", formato: "4:5", alt: { it: "Locandina della serata del 25 dicembre 2026", en: "Poster of the 25 December 2026 night" } },
        { src: "assets/locandine/2026-12-25-bellifreschi.jpg", intera: true, sfondo: "#ff9df0", alt: { it: "Grafica rosa e blu della serata del 25.12.26 al MONO: BELLIFRESCHI, Costa e Normanno", en: "Pink and blue artwork for the 25.12.26 night at MONO: BELLIFRESCHI, Costa and Normanno" } }
      ],
      // serata in collaborazione con BELLIFRESCHI (richiesta dell'utente, 24.12): grafica sopra la line-up
      collaborazione: { nome: "BELLIFRESCHI", src: "assets/locandine/2026-12-25-bellifreschi.jpg", w: 1080, h: 1440,
        alt: { it: "Grafica rosa e blu della serata del 25.12.26 al MONO: BELLIFRESCHI, Costa e Normanno", en: "Pink and blue artwork for the 25.12.26 night at MONO: BELLIFRESCHI, Costa and Normanno" } },
      orario: { inizio: "20:00", fine: null },   // apertura porte
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      // orari aggiornati dall'utente (22.12, pomeriggio)
      lineup: [
        { nome: "Franzuá", ora: "21:00", tag: "DJ set", link: "https://www.instagram.com/franzua_imagerie/" },
        {
          // bio e foto dall'utente (22.12)
          nome: "Electro Hamad", ora: "22:30", tag: "Live", main: true,
          dettagli: {
            foto: { src: "assets/artisti/2026-12-25/electro-hamad.jpg", w: 960, h: 1200,
              alt: { it: "Electro Hamad di profilo, in camicia bianca, con il suo oud", en: "Electro Hamad in profile, in a white shirt, holding his oud" } },
            testo: [
              { it: "Cantautore, produttore e polistrumentista giordano-palestinese attivo anche in Italia.",
                en: "Jordanian-Palestinian singer-songwriter, producer and multi-instrumentalist, also active in Italy." },
              { it: "La sua musica parte dai maqam, i sistemi melodici della tradizione araba, e li unisce ai ritmi della techno e ai suoni acid, creando paesaggi sonori ipnotici. Accanto all’elettronica suona dal vivo strumenti tradizionali come l’oud, il saz e il buzuq.",
                en: "His music starts from the maqamat, the melodic systems of the Arab tradition, and joins them with techno rhythms and acid sounds, creating hypnotic soundscapes. Alongside electronics, he plays traditional instruments live, such as the oud, the saz and the buzuq." }
            ]
          }
        },
        {
          // bio (PDF) e foto dall'utente (22.12); Instagram dal link nel PDF; traduzione inglese nostra
          nome: "Bluemarina", ora: "00:00", tag: "DJ set",
          artisti: [{ nome: "Bluemarina", link: "https://www.instagram.com/bluemarina_._/" }],
          dettagli: {
            foto: { src: "assets/artisti/2026-12-25/bluemarina.jpg", w: 960, h: 1200,
              alt: { it: "Bluemarina, capelli neri con la frangia, guarda in camera con una mano davanti al viso", en: "Bluemarina, black hair with a fringe, looks at the camera with a hand in front of her face" } },
            testo: [
              { it: "Bluemarina è una DJ e designer nata sulle rive dello Stretto di Messina, oggi con base a Roma. Il territorio in cui è cresciuta è un luogo di passaggio e attraversamento, plasmato da correnti, venti e flussi migratori. Da questo paesaggio parte la sua ricerca sonora che, prendendo il mare come dispositivo simbolico e politico, si orienta verso le culture che si incontrano ai margini.",
                en: "Bluemarina is a DJ and designer born on the shores of the Strait of Messina and now based in Rome. The land she grew up in is a place of passage and crossing, shaped by currents, winds and migration. Her sonic research starts from this landscape: taking the sea as a symbolic and political device, it turns towards the cultures that meet at the margins." },
              { it: "I suoi set seguono una logica istintiva, mai troppo prevedibile, che va da derive ipnotiche a decelerazioni ritmiche, attraversano tempi e intensità differenti, ma mantenendo sempre uno scambio energetico con il dancefloor per favorire il benessere collettivo della festa.",
                en: "Her sets follow an instinctive, never too predictable logic, from hypnotic drifts to rhythmic slowdowns. They cross different tempos and intensities, always keeping an exchange of energy with the dancefloor for the collective wellbeing of the party." },
              { it: "La sua selezione è un piccolo atlante fuori controllo: elettronica obliqua, trame percussive, psichedelia, bassline profonde, broken beats e suggestioni mediterranee convivono con naturalezza. Il suo approccio curatoriale è guidato dalla curiosità e dal gusto per le deviazioni, guarda al suono come a un territorio da esplorare, contaminare e, quando serve, sabotare.",
                en: "Her selection is a small atlas out of control: oblique electronics, percussive textures, psychedelia, deep basslines, broken beats and Mediterranean echoes live together naturally. Her curatorial approach is guided by curiosity and a taste for detours: she sees sound as a territory to explore, contaminate and, when needed, sabotage." },
              { it: "È DJ resident del Magick Bar di Roma e da un paio d’anni porta avanti “Gospel delle Sirene”, un progetto di ricerca sonora e un archivio in continua evoluzione, nato raccogliendo registrazioni ambientali e testimonianze dei pescatori dello Stretto.",
                en: "She is a resident DJ at Magick Bar in Rome and for a couple of years has been running “Gospel delle Sirene”, a sound research project and ever-evolving archive, born from collecting field recordings and accounts from the fishermen of the Strait." }
            ]
          }
        },
        // in parallelo a Bluemarina (richiesta dell'utente, 25.12)
        { nome: "BELLIFRESCHI", ora: "00:00", tag: "DJ set", note: { it: "in cava fino alle 5:00", en: "in the cava until 5 am" } },
        {
          nome: "Dario Aiello", ora: "02:30", tag: "DJ set",
          artisti: [{ nome: "Dario Aiello", link: "https://www.instagram.com/darioaiello77/" }],
          dettagli: {
            persone: [
              { nome: "Dario Aiello", foto: "assets/artisti/2026-11-27/dario-aiello.webp",
                ruolo: { it: "DJ e produttore", en: "DJ and producer" },
                testo: { it: "DJ e produttore, ha dato vita a Selva Cosmica, collettivo aperto e in continua evoluzione che fa da ponte sonoro tra Sicilia e Colombia: ritmi ancestrali del Sud del mondo che si rivestono di elettronica e dub techno. Nei suoi set si muove tra elettronica, dub e downtempo.",
                  en: "DJ and producer, he started Selva Cosmica, an open, ever-evolving collective that builds a sonic bridge between Sicily and Colombia: ancestral rhythms of the Global South dressed in electronics and dub techno. His sets move between electronic music, dub and downtempo." } }
            ]
          }
        }
      ]
    },
    {
      // 5.01.2027 (richiesta dell'utente, 31.12): Songwriting Circles, senza pass: si prenota il workshop.
      // Home con la grafica di sempre: sfera bolla® e palette di base (js/tema.js).
      id: "2027-01-05",
      data: "2027-01-05",
      pass: false,
      locandine: [
        { src: "assets/locandine/2027-01-05-songwriting-circles.jpg", formato: "4:5", alt: { it: "Locandina di Songwriting Circles con Reiwa Pia, 5 gennaio 2027", en: "Poster of Songwriting Circles with Reiwa Pia, 5 January 2027" } }
      ],
      orario: { inizio: "19:30", fine: null },
      ingresso: { it: "Partecipazione gratuita, su prenotazione", en: "Free of charge, booking required" },
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      lineup: [
        {
          nome: "Songwriting Circles", ora: "19:30", tag: "Workshop", main: true,
          note: { it: "con Reiwa Pia", en: "with Reiwa Pia" },
          attivita: "songwriting-2027-01-05",
          dettagli: {
            foto: { src: "assets/locandine/2027-01-05-songwriting-circles.jpg", w: 1080, h: 1350, alt: { it: "Locandina di Songwriting Circles con Reiwa Pia", en: "Poster of Songwriting Circles with Reiwa Pia" } },
            titolo: { it: "Hai una canzone in tasca. Ancora non lo sai.", en: "You have a song in your pocket. You just don’t know it yet." },
            testo: TESTO_SONGWRITING.concat([BIO_REIWA_PIA])
          }
        }
      ]
    }
  ],

  /* Attività che si prenotano (workshop, cene…): testi della pagina bbbbolla.it/prenota.html?e=<id>.
     Serata → attività → prenotazioni: id coincide con la colonna "id" del foglio Attività (dove stanno serata, posti,
     chiusura e persone per prenotazione) e con la voce "attivita" della line-up, che così mostra il bottone di prenotazione.
     pagina: un'altra pagina di prenotazione al posto di prenota.html (es. la cena del 6.11).
     data e luogo: quelli della serata indicata, oppure data/luogo scritti qui (attività fuori dalle serate). */
  attivita: [
    {
      id: "cumbia-2026-10-30",
      tipo: "workshop",                 // come la colonna "tipo" del foglio Attività
      etichetta: "Workshop",            // riga piccola sopra il titolo
      serata: "2026-10-30",             // serata bolla® di cui fa parte (data, luogo, link al pass)
      ora: "20:00",
      durata: 2,                        // ore, per il calendario (fino all'inizio dei live)
      titolo: { it: "La Cumbia tradizionale colombiana", en: "Traditional Colombian Cumbia" },
      sottotitolo: { it: "Laboratorio di percussioni e canto afrocolombiani", en: "An Afro-Colombian percussion and singing workshop" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      locandina: { it: "assets/workshop-cumbia.jpg", en: "assets/workshop-cumbia-en.jpg" },
      conduttori: [
        { nome: "Karen Andrea Ramirez Viasus", ruolo: { it: "batteria e percussioni", en: "drums and percussion" } },
        { nome: "Ana Milena Lozada Avella", ruolo: { it: "voce", en: "vocals" } }
      ],
      testo: [
        { it: "Un laboratorio sui ritmi afrocolombiani, dalla cumbia al bullerengue: voce, corpo e tamburo per creare musica insieme, in cerchio.",
          en: "A workshop on Afro-Colombian rhythms, from cumbia to bullerengue: voice, body and drum to make music together, in a circle." },
        { it: "Nessuna esperienza richiesta.",
          en: "No experience needed." }
      ]
    },
    {
      id: "samba-2026-11-06",
      tipo: "workshop",
      etichetta: "Workshop",
      serata: "2026-11-06",
      ora: "19:00",
      durata: 1,
      titolo: { it: "Workshop di SAMBA e PERCUSSIONI", en: "SAMBA and PERCUSSION Workshop" },
      sottotitolo: { it: "a cura di Sambazita", en: "by Sambazita" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      logo: { src: "assets/sambazita-logo.png", alt: "Scuola Popolare Sambazita" },
      conduttori: [
        { nome: "Sambazita", ruolo: { it: "samba e percussioni brasiliane", en: "Brazilian samba and percussion" } }
      ],
      testo: [
        { it: "BOLLA incontra il ritmo del samba con un workshop aperto a chiunque abbia voglia di mettersi in gioco, scoprire nuove sonorità e lasciarsi coinvolgere dall’energia della musica brasiliana.",
          en: "BOLLA meets the rhythm of samba with a workshop open to anyone who wants to get involved, discover new sounds and be swept up by the energy of Brazilian music." },
        { it: "Il samba non è solo musica: è corpo, condivisione, energia collettiva. È imparare ad ascoltarsi, trovare il proprio tempo e diventare parte di un unico grande suono.",
          en: "Samba isn’t just music: it’s body, sharing, collective energy. It’s learning to listen to each other, finding your own time and becoming part of one big sound." },
        { it: "Porta la tua curiosità, al resto pensiamo insieme. Nessuna esperienza richiesta.",
          en: "Bring your curiosity, we’ll figure out the rest together. No experience needed." }
      ]
    },
    {
      // la pagina della cena resta bbbbolla.it/6nov-tavolacunzata/ (js/cena.js); questa voce serve a prenota.html e alla demo
      id: "tavolacunzata-2026-11-06",
      tipo: "cena",
      pagina: "6nov-tavolacunzata/",
      etichetta: "Tavola Cunzata",
      data: "2026-11-06",
      ora: "20:00",
      durata: 3,
      titolo: "Cena colombiana",
      sottotitolo: "Marina e la sua cucina dell’Antojito Colombiano",
      bottone: { it: "Prenota la cena", en: "Book the dinner" },
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      }
    },
    {
      // pagina della cena: bbbbolla.it/13nov-cucinaromantica/ (js/cena.js, testi e menù nell'HTML)
      id: "cucinaromantica-2026-11-13",
      tipo: "cena",
      pagina: "13nov-cucinaromantica/",
      etichetta: "Cena",
      serata: "2026-11-13",             // data e luogo della serata
      ora: "19:00",                     // null = la pagina scrive "Orario in arrivo"
      durata: 3,
      titolo: "Cucina Romantica & Valerio Brunetto",
      sottotitolo: "Cena al MONO",
      bottone: { it: "Prenota il tavolo", en: "Book a table" }
    },
    {
      // bbbbolla.it/prenota.html?e=conduction-2026-11-13 — testi dal carosello del workshop (richiesta dell'utente, 09.11)
      id: "conduction-2026-11-13",
      tipo: "workshop",
      etichetta: "Workshop",
      serata: "2026-11-13",
      ora: "19:00",
      durata: 2,
      titolo: { it: "Workshop di conduction e danza", en: "Conduction and dance workshop" },
      sottotitolo: { it: "Il corpo suona, il suono muove", en: "The body plays, the sound moves" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      conduttori: [
        { nome: "Andrea Liotta", ruolo: { it: "direzione e conduction", en: "direction and conduction" } },
        { nome: "Gaia Centamore", ruolo: { it: "danza", en: "dance" } }
      ],
      testo: [
        { it: "Un direttore, un gruppo di musicisti, un gruppo di danzatori. Due ore per comporre dal vivo.",
          en: "A conductor, a group of musicians, a group of dancers. Two hours to compose live." },
        { it: "Cos’è la conduction? Un direttore guida i musicisti con i gesti, senza spartito, e i danzatori si muovono sulla musica che nasce. Tre dei gesti che imparerai: pugno, stop e silenzio; mano aperta, via, suonate; cerchio, ripeti in loop.",
          en: "What is conduction? A conductor leads the musicians with gestures, without a score, and the dancers move to the music as it is born. Three of the gestures you’ll learn: fist, stop and silence; open hand, go, play; circle, repeat in a loop." },
        { it: "Due ore, sei momenti: il cerchio (un nome, un gesto sonoro), corpo e suono (camminata, pulsazione, body percussion), i codici (il direttore insegna i gesti ai musicisti), due gruppi (musicisti sui gesti, danzatori sulla musica), i dialoghi (a coppie: un suono, un movimento) e la composizione, un pezzo costruito tutti insieme. Più una pausa e il cerchio finale.",
          en: "Two hours, six moments: the circle (a name, a sound gesture), body and sound (walking, pulse, body percussion), the codes (the conductor teaches the gestures to the musicians), two groups (musicians on the gestures, dancers on the music), the dialogues (in pairs: a sound, a movement) and the composition, a piece built all together. Plus a break and the closing circle." },
        { it: "Due gruppi di persone diverse, un’unica composizione: la musica nasce dai gesti e il movimento nasce dalla musica. Nessun errore possibile.",
          en: "Two groups of different people, one single composition: the music is born from the gestures and the movement is born from the music. No mistakes possible." },
        { it: "Per tutti: adulti, ragazzi, gruppi misti. Si partecipa in piedi, da seduti o con le sole mani, ognuno con il proprio modo di esserci. Serve solo la voglia di ascoltare.",
          en: "For everyone: adults, young people, mixed groups. You can take part standing, sitting or with just your hands, each in their own way. All you need is the will to listen." }
      ].concat(BIO_ANDREA_LIOTTA, BIO_GAIA_CENTAMORE, [
        { it: "Posti limitati. Porta abiti comodi.",
          en: "Limited places. Wear comfortable clothes." }
      ])
    },
    {
      // bbbbolla.it/prenota.html?e=psimposio-2026-11-27 — testi dalla presentazione di Psi.mposio (richiesta dell'utente, 19.11)
      id: "psimposio-2026-11-27",
      tipo: "talk",
      etichetta: { it: "Psicoaperitivo", en: "Psycho-aperitivo" },
      serata: "2026-11-27",
      ora: "19:00",
      durata: 1.5,
      titolo: { it: "STARE IN BOLLA — cos’è il flow?", en: "STARE IN BOLLA — what is flow?" },
      sottotitolo: { it: "Psicoaperitivo a cura di Psi.mposio", en: "A psycho-aperitivo by Psi.mposio" },
      bottone: { it: "Prenota PSI.MPOSIO", en: "Book PSI.MPOSIO" },
      contributo: { it: "contributo 6€", en: "€6 contribution" },
      email: true,                  // email obbligatoria + conferma via email (richiesta dell'utente, 20.11); colonna "email" del foglio Attività   // quota per partecipare, accanto a data e ora
      locandina: "assets/locandine/2026-11-27-psimposio.jpg",   // locandina del 20.11 (Drive, Social/2026-11-27 …/Locandine)
      locandinaPrima: true,         // sopra il testo (richiesta dell'utente, 20.11)
      locandinaFormato: "4:5",
      conduttori: [
        { nome: "dott.ssa Marika Toscano", ruolo: { it: "psicoterapeuta", en: "psychotherapist" } },
        { nome: "dott.ssa Giuliana Palmieri", ruolo: { it: "psicoterapeuta", en: "psychotherapist" } }
      ],
      testo: [
        { it: "Per questo Psi.mposio parliamo di cosa significa stare in bolla: come riconoscerla, come entrarci, come uscirne e cosa vuol dire seguire il proprio flow. Un’occasione per fermarsi un po’, stare insieme e vedere cosa succede quando ci concediamo di… stare in bolla.",
          en: "At this Psi.mposio we talk about what it means to be in the bubble: how to recognise it, how to get in, how to get out and what it means to follow your own flow. A chance to slow down, be together and see what happens when we allow ourselves to… stay in the bubble." },
        { it: "Cos’è Psi.mposio? Un “salotto psicologico” nato nel 2023 dall’incontro di tre psicoterapeuti: uno spazio libero e informale per parlare di psicologia e confrontarsi su temi che riguardano tutti noi. Non una conferenza e nemmeno un gruppo terapeutico, ma un’occasione per stare insieme, riflettere, ascoltare e lasciarsi incuriosire da punti di vista diversi dal proprio.",
          en: "What is Psi.mposio? A “psychological living room” born in 2023 from three psychotherapists: a free, informal space to talk about psychology and share thoughts on topics that concern us all. Not a lecture and not a therapy group, but a chance to be together, reflect, listen and get curious about points of view different from your own." },
        { it: "Come funziona? Ci si siede attorno ai tavoli, si prende qualcosa da bere e da mangiare e, per circa un’ora e mezza, si parte da un tema psicologico. Dopo una breve introduzione arriva l’attività: scrivere pensieri anonimi, disegnare, rispondere a domande, fare un gioco o semplicemente osservare e ascoltare. Non ci sono risposte giuste o sbagliate: ognuno partecipa nel modo che sente più adatto a sé.",
          en: "How does it work? We sit around the tables with something to drink and eat and, for about an hour and a half, start from a psychological theme. After a short introduction comes the activity: writing anonymous thoughts, drawing, answering questions, playing a game or simply watching and listening. There are no right or wrong answers: everyone takes part in the way that feels right." },
        { it: "Da ciò che emerge, Marika e Giuliana propongono una restituzione e si apre il confronto: puoi intervenire, fare domande, raccontare il tuo punto di vista oppure, semplicemente, ascoltare. Anche stare in silenzio e ascoltare è un modo di partecipare.",
          en: "From what emerges, Marika and Giuliana offer their reflections and the conversation opens up: you can speak, ask questions, share your point of view or simply listen. Staying silent and listening is a way of taking part too." },
        { it: "Negli incontri passati si è parlato, tra le altre cose, di dipendenze relazionali, autostima, comunicazione e incomprensioni, senso di colpa, sessualità, paura del giudizio ed ecoansia.",
          en: "Past meetings covered, among other things, relationship dependency, self-esteem, communication and misunderstandings, guilt, sexuality, fear of judgement and eco-anxiety." },
        { it: "Chi conduce? Marika Toscano e Giuliana Palmieri si sono conosciute alla scuola di specializzazione a orientamento cognitivo-costruttivista-complesso: da colleghe sono diventate amiche e oggi lavorano nello stesso studio, con giovani adulti e adulti che attraversano momenti di difficoltà legati ad ansia, depressione, pensieri ossessivi e difficoltà relazionali.",
          en: "Who leads it? Marika Toscano and Giuliana Palmieri met at their cognitive-constructivist-complex specialisation school: from colleagues they became friends, and today they work in the same practice with young adults and adults going through difficult times linked to anxiety, depression, obsessive thoughts and relationship issues." },
        { it: "Marika approfondisce neurodivergenze, disturbi della personalità e disregolazione emotiva, e porta creatività, cura per i materiali e struttura alle idee. Giuliana lavora soprattutto con adolescenti, coppie e dinamiche relazionali: più estroversa e istintiva, si lascia guidare da ciò che accade nel momento. Due modi diversi di stare nella relazione, che insieme si completano.",
          en: "Marika focuses on neurodivergence, personality disorders and emotional dysregulation, and brings creativity, care for materials and structure to ideas. Giuliana works mainly with teenagers, couples and relationship dynamics: more outgoing and instinctive, she follows what happens in the moment. Two different ways of being in a relationship, which complete each other." },
        { it: "Contributo per partecipare: 6€. Posti limitati: è richiesta la prenotazione.",
          en: "Contribution to take part: €6. Limited places: booking required." }
      ]
    },
    {
      // bbbbolla.it/prenota.html?e=stereocool-2026-12-04 — workshop di produzione musicale con STEREOCOOL (richiesta dell'utente, 30.11):
      // testi dalla presentazione dell'utente, foto 4:5 dell'utente (ritaglio senza la scritta Meta AI), contributo 8€, inizio 19:30
      id: "stereocool-2026-12-04",
      tipo: "workshop",
      etichetta: "Workshop",
      serata: "2026-12-04",
      ora: "19:30",
      durata: 2,
      titolo: { it: "Dall’idea al suono", en: "From idea to sound" },
      sottotitolo: { it: "Fare musica con le proprie orecchie — con STEREOCOOL", en: "Making music with your own ears — with STEREOCOOL" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      contributo: { it: "contributo 8€", en: "€8 contribution" },
      email: true,                  // email obbligatoria + conferma via email con il contributo (come Psi.mposio 27.11)
      locandina: "assets/locandine/2026-12-04-workshop.jpg",   // locandina del 30.11 (Drive, Social/2026-12-04 — Workshop STEREOCOOL/Locandine), al posto della foto
      locandinaPrima: true,
      locandinaFormato: "4:5",
      conduttori: [
        { nome: "Andrea Cipria (STEREOCOOL)", ruolo: { it: "producer, musicista e DJ", en: "producer, musician and DJ" },
          instagram: "stereocool" }   // link al profilo Instagram nel riquadro "Con" (richiesta dell'utente, 30.11)
      ],
      testo: [
        { it: "Tra un’idea in testa e un brano finito c’è una distanza che si colma solo capendo come funziona la musica. Questo workshop nasce per accorciare quella distanza.",
          en: "Between an idea in your head and a finished track there is a gap you can only close by understanding how music works. This workshop is here to shorten that gap." },
        { it: "Unisce estetica e tecnica: una parte teorica insegna a scegliere il perché prima del come, poi si imparano tecniche consolidate che reggono alla prova del tempo e metodi che funzionano per trasformare i pensieri in suoni.",
          en: "It brings aesthetics and technique together: a theory part teaches you to choose the why before the how, then you learn proven techniques that stand the test of time and working methods to turn thoughts into sounds." },
        { it: "Non c’è un’età giusta per cominciare e non c’è una DAW di riferimento. Ogni tecnica viaggia da un programma all’altro: ognuno può lavorare nel software che sente già suo.",
          en: "There is no right age to start and no reference DAW. Every technique travels from one program to another: everyone can work in the software that already feels like their own." },
        { it: "L’obiettivo finale è l’autosufficienza. Con ascolto attivo, analisi e comprensione del metodo, impari a portare da solo un’idea fino alla realizzazione, senza aspettare che qualcuno lo faccia al posto tuo.",
          en: "The final goal is self-sufficiency. Through active listening, analysis and understanding the method, you learn to take an idea all the way to the finished result on your own, without waiting for someone to do it for you." },
        { it: "A guidarti c’è Andrea Cipria, in arte STEREOCOOL: producer, musicista e DJ di lungo corso, che il mestiere lo pratica e lo insegna, anche in scuole prestigiose come la NAM di Milano, con allievi dai 14 ai 60 anni.",
          en: "Your guide is Andrea Cipria, aka STEREOCOOL: a long-standing producer, musician and DJ who both practises and teaches the craft, including at renowned schools such as NAM in Milan, with students aged 14 to 60." },
        { it: "Contributo per partecipare: 8€. Posti limitati: è richiesta la prenotazione.",
          en: "Contribution to take part: €8. Limited places: booking required." }
      ]
    },
    {
      // bbbbolla.it/prenota.html?e=manga-2026-12-11 — workshop di manga (yonkoma) con CHE, sponsor l'artistica (richiesta dell'utente, 03.12):
      // venerdì 11.12 alle 19:00 al MONO, quota 20€ con materiale incluso (dal 03.12, prima 15€), in regalo pennino e portapennino.
      // Il posto vale solo dopo il pagamento SumUp: il link è nella mail di conferma (colonna pagamento del foglio Attività).
      // Nessuna serata 2026-12-11 in questo file: data e luogo sono scritti qui, così la home resta sul 4.12.
      id: "manga-2026-12-11",
      tipo: "workshop",
      etichetta: "Workshop",
      data: "2026-12-11",
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      ora: "19:00",
      durata: 2,
      titolo: { it: "Workshop di manga", en: "Manga workshop" },
      sottotitolo: { it: "Yonkoma, una storia in quattro vignette — con CHE", en: "Yonkoma, a story in four panels — with CHE" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      contributo: { it: "contributo 20€", en: "€20 contribution" },
      email: true,                  // email obbligatoria + conferma via email con il contributo (come STEREOCOOL 4.12)
      locandina: "assets/locandine/2026-12-11-workshop-manga.jpg",   // dal Drive, Social/2026-12-11 — Workshop Manga…/Locandine
      locandinaPrima: true,
      locandinaFormato: "4:5",
      conduttori: [
        { nome: "CHE", ruolo: { it: "autore di MURDAH SRVC", en: "author of MURDAH SRVC" },
          instagram: "murdahsrvc" }   // link "@murdahsrvc" nel riquadro "Con" (richiesta dell'utente, 03.12)
      ],
      testo: [
        { it: "Lo yonkoma è il fumetto in quattro vignette della tradizione giapponese: 起 l’inizio, 承 lo sviluppo, 転 la svolta, 結 il finale. Poche vignette, una storia intera.",
          en: "Yonkoma is the four-panel comic of the Japanese tradition: 起 the opening, 承 the development, 転 the twist, 結 the ending. A few panels, a whole story." },
        { it: "In questo workshop progetti e disegni il tuo yonkoma, dall’idea alla tavola finita, guidato da CHE, autore di MURDAH SRVC.",
          en: "In this workshop you plan and draw your own yonkoma, from the idea to the finished page, guided by CHE, author of MURDAH SRVC." },
        { it: "Il materiale è incluso: foglio, matite e gomma. In regalo pennino e portapennino offerti da l’artistica, che sostiene il workshop.",
          en: "Materials are included: paper, pencils and eraser. You also take home a nib and nib holder, a gift from l’artistica, who supports the workshop." },
        { it: "Contributo per partecipare: 20€, materiale incluso. Posti limitati: la prenotazione è effettiva solo dopo il pagamento, con il link che trovi nella mail di conferma.",
          en: "Contribution to take part: €20, materials included. Limited places: your booking is confirmed only after payment, via the link in the confirmation email." }
      ]
    },
    {
      // bbbbolla.it/prenota.html?e=songwriting-2027-01-05 — Songwriting Circles con Reiwa Pia (testi dell'utente, 24.12; inglese nostro).
      // Ora, luogo, 40 posti (foglio Attività) e partecipazione gratuita: dati dell'utente, 24.12.
      id: "songwriting-2027-01-05",
      tipo: "workshop",
      etichetta: "Workshop",
      data: "2027-01-05",
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      ora: "19:30",
      durata: 2,
      titolo: "Songwriting Circles",
      sottotitolo: { it: "Hai una canzone in tasca. Ancora non lo sai. — con Reiwa Pia", en: "You have a song in your pocket. You just don’t know it yet. — with Reiwa Pia" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      contributo: { it: "partecipazione gratuita", en: "free of charge" },
      email: true,
      locandina: "assets/locandine/2027-01-05-songwriting-circles.jpg",   // versione "notte" (scelta dell'utente), dal Drive, Social/2027-01-05 — …/Locandine
      locandinaPrima: true,
      locandinaFormato: "4:5",
      conduttori: [
        { nome: "Reiwa Pia", ruolo: { it: "cantautrice, producer e music educator", en: "singer-songwriter, producer and music educator" } }
      ],
      testo: TESTO_SONGWRITING.concat([BIO_REIWA_PIA])
    },
    {
      // bbbbolla.it/prenota.html?e=manga-2027-01-22 — copia del workshop di manga dell'11.12, riproposto venerdì 22.01.2027
      // (richiesta dell'utente, 11.12): stessi testi, ora, luogo, contributo e pagamento SumUp (colonna pagamento del foglio Attività).
      // Locandina: quella dell'11.12 con la sola data cambiata (11.12). Nessuna serata 2027-01-22 in questo file.
      id: "manga-2027-01-22",
      tipo: "workshop",
      etichetta: "Workshop",
      data: "2027-01-22",
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      ora: "19:00",
      durata: 2,
      titolo: { it: "Workshop di manga", en: "Manga workshop" },
      sottotitolo: { it: "Yonkoma, una storia in quattro vignette — con CHE", en: "Yonkoma, a story in four panels — with CHE" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      contributo: { it: "contributo 20€", en: "€20 contribution" },
      email: true,                  // email obbligatoria + conferma via email con il contributo (come STEREOCOOL 4.12)
      locandina: "assets/locandine/2027-01-22-workshop-manga.jpg",   // dal Drive, Social/2027-01-22 — Workshop Manga/Locandine
      locandinaPrima: true,
      locandinaFormato: "4:5",
      conduttori: [
        { nome: "CHE", ruolo: { it: "autore di MURDAH SRVC", en: "author of MURDAH SRVC" },
          instagram: "murdahsrvc" }
      ],
      testo: [
        { it: "Lo yonkoma è il fumetto in quattro vignette della tradizione giapponese: 起 l’inizio, 承 lo sviluppo, 転 la svolta, 結 il finale. Poche vignette, una storia intera.",
          en: "Yonkoma is the four-panel comic of the Japanese tradition: 起 the opening, 承 the development, 転 the twist, 結 the ending. A few panels, a whole story." },
        { it: "In questo workshop progetti e disegni il tuo yonkoma, dall’idea alla tavola finita, guidato da CHE, autore di MURDAH SRVC.",
          en: "In this workshop you plan and draw your own yonkoma, from the idea to the finished page, guided by CHE, author of MURDAH SRVC." },
        { it: "Il materiale è incluso: foglio, matite e gomma. In regalo pennino e portapennino offerti da l’artistica, che sostiene il workshop.",
          en: "Materials are included: paper, pencils and eraser. You also take home a nib and nib holder, a gift from l’artistica, who supports the workshop." },
        { it: "Contributo per partecipare: 20€, materiale incluso. Posti limitati: la prenotazione è effettiva solo dopo il pagamento, con il link che trovi nella mail di conferma.",
          en: "Contribution to take part: €20, materials included. Limited places: your booking is confirmed only after payment, via the link in the confirmation email." }
      ]
    },
    {
      // bbbbolla.it/prenota.html?e=drumcircle-2026-12-11 — Drum Circle con Romina Adorno Pincha (richiesta dell'utente, 06.12):
      // venerdì 11.12 alle 19:00 al MONO (stessa sera del workshop manga), 30 posti, contributo 8€ via PayPal:
      // il posto vale solo dopo il pagamento, l'indirizzo PayPal è nella mail di conferma (colonna pagamento del foglio Attività).
      id: "drumcircle-2026-12-11",
      tipo: "workshop",
      etichetta: "Workshop",
      data: "2026-12-11",
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      ora: "20:00",                 // 11.12: era 19:00, spostato per motivi logistici (richiesta dell'utente)
      durata: 2,
      titolo: "Drum Circle",
      sottotitolo: { it: "Tamburi e percussioni in cerchio — con Romina Adorno Pincha", en: "Drums and percussion in a circle — with Romina Adorno Pincha" },
      bottone: { it: "Prenota il Drum Circle", en: "Book the Drum Circle" },
      contributo: { it: "contributo 8€", en: "€8 contribution" },
      email: true,                  // email obbligatoria + conferma via email con il pagamento PayPal (come manga 11.12)
      // locandina del 07.12 (Drive, Social/2026-12-11 …/Locandine) al posto delle foto (richiesta dell'utente)
      locandina: "assets/locandine/2026-12-11-workshop-drum-circle.jpg",
      locandinaPrima: true,
      locandinaFormato: "4:5",
      conduttori: [
        { nome: "Romina Adorno Pincha", ruolo: { it: "percussionista, facilitatrice Drum Circle", en: "percussionist, Drum Circle facilitator" } }
      ],
      testo: [
        { it: "Un drum circle è un incontro musicale informale: un gruppo di persone si siede in cerchio per suonare tamburi e percussioni, improvvisando ritmi insieme. Non servono esperienza musicale né spartiti.",
          en: "A drum circle is an informal musical gathering: a group of people sit in a circle to play drums and percussion, improvising rhythms together. No musical experience or sheet music needed." },
        { it: "Come funziona? Nessun pubblico: tutti partecipano attivamente, senza distinzione tra musicisti e spettatori.",
          en: "How does it work? No audience: everyone takes an active part, with no line between musicians and listeners." },
        { it: "Il cerchio favorisce l’ascolto reciproco, il contatto visivo e la parità tra i partecipanti.",
          en: "The circle encourages listening to each other, eye contact and equality among participants." },
        { it: "La facilitatrice aiuta a coordinare il ritmo e l’energia del gruppo con gesti e segnali, lasciando comunque spazio all’improvvisazione libera.",
          en: "The facilitator helps coordinate the group’s rhythm and energy with gestures and signals, while still leaving room for free improvisation." },
        { it: "Gli strumenti: djembe, congas, darbouka, shaker, campanacci o qualsiasi percussione a portata di mano.",
          en: "The instruments: djembe, congas, darbuka, shakers, cowbells or any percussion within reach." },
        { it: "Il Lab. è condotto da Romina Adorno Pincha, percussionista con esperienza ventennale, facilitatrice Drum Circle e direttrice della BandaCircular.",
          en: "The Lab is led by Romina Adorno Pincha, a percussionist with twenty years of experience, Drum Circle facilitator and director of BandaCircular." },
        { it: "Contributo per partecipare: 8€. Posti limitati: la prenotazione è effettiva solo dopo il pagamento con PayPal, con le indicazioni che trovi nella mail di conferma.",
          en: "Contribution to take part: €8. Limited places: your booking is confirmed only after paying with PayPal, following the instructions in the confirmation email." }
      ]
    },
    // Cucina Romantica & Valerio Brunetto, pop-up delle feste al MONO (richiesta dell'utente, 13.12): tre cene con la stessa
    // struttura della cena del 13.11 (pagina nascosta, js/cena.js, testi e menù nell'HTML, locandina col fiocco verde sul rosso
    // + logo bolla® bianco in basso a destra (richiesta dell'utente): assets/locandine/2026-12-cucina-romantica-feste.jpg).
    {
      // bbbbolla.it/18dic-cucinaromantica/ — 18.12 + bolla®, menù alla carta dalla foto dell'utente
      id: "cucinaromantica-2026-12-18",
      tipo: "cena",
      pagina: "18dic-cucinaromantica/",
      etichetta: "Cena",
      serata: "2026-12-18",
      ora: "19:00",
      durata: 3,
      titolo: "Cucina Romantica & Valerio Brunetto",
      sottotitolo: "Le Feste — pop-up al MONO",
      bottone: { it: "Prenota il tavolo", en: "Book a table" }
    },
    {
      // bbbbolla.it/21dic-cucinaromantica/ — 21.12 cena special fuori format bolla® (locandina senza logo bolla®, richiesta dell'utente):
      // menù di Martina Grasso alla carta o degustazione 38€. Nessuna serata bolla®.
      id: "cucinaromantica-2026-12-21",
      tipo: "cena",
      pagina: "21dic-cucinaromantica/",
      etichetta: "Cena special",
      data: "2026-12-21",
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      ora: "19:00",
      durata: 3,
      titolo: "Cucina Romantica & Valerio Brunetto",
      sottotitolo: "Le Feste — cena special al MONO",
      bottone: { it: "Prenota il tavolo", en: "Book a table" }
    },
    {
      // bbbbolla.it/29dic-cucinaromantica/ — 29.12 + Caveau, stesso menù del 18.12. Nessuna serata bolla®.
      id: "cucinaromantica-2026-12-29",
      tipo: "cena",
      pagina: "29dic-cucinaromantica/",
      etichetta: "Cena",
      data: "2026-12-29",
      luogo: {
        nome: "MONO",
        indirizzo: "Via Gornalunga, 12, 95129 Catania CT",
        mappa: "https://www.google.com/maps/search/?api=1&query=MONO+Via+Gornalunga+12+95129+Catania"
      },
      ora: "19:00",
      durata: 3,
      titolo: "Cucina Romantica & Valerio Brunetto",
      sottotitolo: "Le Feste — pop-up al MONO",
      bottone: { it: "Prenota il tavolo", en: "Book a table" }
    },
    {
      // bbbbolla.it/prenota.html?e=ojodedios-2026-12-18 — testo di Alessia Volpe (richiesta dell'utente, 13.12).
      // Posti: li scrive l'utente nella colonna posti del foglio Attività. Ora 19:00 e niente contributo: da confermare.
      id: "ojodedios-2026-12-18",
      tipo: "workshop",
      etichetta: "Workshop",
      serata: "2026-12-18",
      ora: "19:00",
      durata: 2,
      titolo: { it: "Come creare il tuo Ojo de Dios", en: "Make your own Ojo de Dios" },
      sottotitolo: { it: "ELEMENTA — ARIA · Invisible Threads — con Alessia Volpe", en: "ELEMENTA — AIR · Invisible Threads — with Alessia Volpe" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      contributo: { it: "contributo 10€", en: "€10 contribution" },   // richiesta dell'utente, 13.12 (link di pagamento non dato)
      email: true,
      // foto dell'utente (13.12): un Ojo de Dios sopra il testo, poi altri lavori e il ritratto di Alessia dopo il testo
      locandina: "assets/artisti/2026-12-18/ojo-de-dios.jpg",
      locandinaPrima: true,
      locandinaFormato: "2:3",
      fotoDopo: [
        { src: "assets/artisti/2026-12-18/ojo-de-dios-gruppo.jpg", formato: "1008:1166",
          alt: { it: "Ojo de Dios di lana colorata appesi a un muro al sole, con nappe e perline di legno", en: "Colourful wool Ojo de Dios hanging on a sunlit wall, with tassels and wooden beads" } },
        { src: "assets/artisti/2026-12-18/alessia-volpe.jpg", formato: "912:902",
          alt: { it: "Alessia Volpe sorride, con un foulard verde e azzurro tra i capelli", en: "Alessia Volpe smiling, with a green and blue scarf in her hair" } }
      ],
      conduttori: [
        { nome: "Alessia Volpe", ruolo: { it: "educatrice esperienziale, fondatrice di TSO", en: "experiential educator, founder of TSO" } }
      ],
      testo: [
        { it: "Scopriremo l’antica arte dell’Ojo de Dios, oggetto rituale della cultura Wixárika, simbolo di protezione e visione spirituale.",
          en: "We will discover the ancient art of the Ojo de Dios, a ritual object of the Wixárika culture and a symbol of protection and spiritual vision." },
        { it: "Attraverso l’intreccio di fili di lana colorata su bastoncini di legno, ciascuno realizzerà la propria creazione geometrica, da affidare simbolicamente al vento.",
          en: "By weaving coloured wool threads around wooden sticks, everyone will make their own geometric creation, to be symbolically entrusted to the wind." },
        { it: "Un’esperienza tra arte e ritualità, per riscoprire il valore della lentezza, del gesto manuale e dei legami invisibili che ci uniscono.",
          en: "An experience between art and ritual, to rediscover the value of slowness, of handwork and of the invisible threads that connect us." },
        { it: "Condotto da Alessia Volpe, educatrice esperienziale e fondatrice di TSO, ideatrice di esperienze in cui arte, natura e connessioni umane si intrecciano.",
          en: "Led by Alessia Volpe, experiential educator and founder of TSO, who creates experiences where art, nature and human connections intertwine." },
        { it: "Ancient rituals for contemporary humans.", en: "Ancient rituals for contemporary humans." },
        { it: "Contributo per partecipare: 10€. Posti limitati: è richiesta la prenotazione.", en: "Contribution to take part: €10. Limited places: booking required." }
      ]
    },
    {
      // bbbbolla.it/prenota.html?e=linoleum-2026-12-18 — workshop di linoleum con Agata Vitale (richiesta dell'utente, 13.12).
      // Descrizione in arrivo dall'utente: per ora testo segnaposto. Posti dal foglio Attività; ora 19:00 da confermare.
      id: "linoleum-2026-12-18",
      tipo: "workshop",
      etichetta: "Workshop",
      serata: "2026-12-18",
      ora: "19:00",
      durata: 2,
      titolo: { it: "Apprendi l’arte del linoleum", en: "Learn the art of linocut" },
      sottotitolo: { it: "con Agata Vitale", en: "with Agata Vitale" },
      bottone: { it: "Prenota il workshop", en: "Book the workshop" },
      contributo: { it: "contributo 10€", en: "€10 contribution" },   // richiesta dell'utente, 13.12
      email: true,                  // conferma via email con il link PayPal di Agata (colonna pagamento del foglio Attività)
      // foto dell'utente (16.12): matrici colorate sopra il testo, poi le altre matrici in lavorazione dopo il testo
      locandina: "assets/artisti/2026-12-18/linoleum-matrici.jpg",
      locandinaPrima: true,
      locandinaFormato: "3:4",
      fotoDopo: [
        { src: "assets/artisti/2026-12-18/linoleum-tigre.jpg", formato: "3:4",
          alt: { it: "Matrice di linoleum con la testa di una tigre a fauci aperte, incisa a metà, e le sgorbie accanto", en: "Linoleum block with a tiger's head, jaws open, half carved, with the gouges beside it" } },
        { src: "assets/artisti/2026-12-18/linoleum-foglia.jpg", formato: "3:4",
          alt: { it: "Matrice di linoleum ritagliata a forma di foglia di monstera, con i trucioli e una sgorbia sul tappetino da taglio", en: "Linoleum block cut into a monstera leaf, with shavings and a gouge on the cutting mat" } },
        { src: "assets/artisti/2026-12-18/linoleum-volto.jpg", formato: "3:4",
          alt: { it: "Dettaglio in bianco e nero di una matrice incisa: un volto tra capelli mossi e ali", en: "Black and white detail of a carved block: a face among flowing hair and wings" } },
        { src: "assets/artisti/2026-12-18/linoleum-sgorbia.jpg", formato: "3:4",
          alt: { it: "Sgorbia con il manico di legno su una matrice incisa con un motivo floreale", en: "Wooden-handled gouge on a block carved with a floral pattern" } }
      ],
      conduttori: [
        { nome: "Agata Vitale", ruolo: { it: "linoleografia", en: "linocut" }, instagram: "l_aita" }   // richiesta dell'utente, 16.12
      ],
      testo: [
        { it: "Descrizione del workshop in arrivo.", en: "Workshop description coming soon." },
        // richiesta dell'utente, 16.12: bozzetto da portare, matrice A6 (stesso testo nella mail di conferma, NOTE_CONFERMA in Code.gs)
        { it: "Chi partecipa è invitato a portare un bozzetto del disegno che vuole incidere: la matrice sarà in formato A6 (10,5 × 14,8 cm).",
          en: "Participants are invited to bring a sketch of the design they want to carve: the block will be A6 size (10.5 × 14.8 cm)." },
        { it: "Contributo per partecipare: 10€. Posti limitati: la prenotazione è effettiva solo dopo il pagamento con PayPal, con il link che trovi nella mail di conferma.",
          en: "Contribution to take part: €10. Limited places: your booking is confirmed only after paying with PayPal, via the link in the confirmation email." }
      ]
    }
  ],

  /* testo unico sotto la line-up */
  infoUtili: {
    it: "Ingresso gratuito con pass personale, per gruppi da 3 persone oppure su invito. I posti sono limitati e il pass non garantisce l'ingresso a capienza raggiunta: arriva presto.",
    en: "Free entry with a personal pass, for groups of 3 or by invitation. Places are limited and the pass doesn't guarantee entry once the venue is full: come early."
  },
  /* serate con passRidotto: il pass dà il prezzo ridotto, non l'ingresso gratuito */
  infoUtiliRidotto: {
    it: "Il pass è personale: ognuno chiede il suo. I pass sono limitati e non garantiscono l'ingresso a capienza raggiunta: arriva presto.",
    en: "The pass is personal: everyone gets their own. Passes are limited and don't guarantee entry once the venue is full: come early."
  },
  /* stesso testo per le serate con passSingolo: true (niente gruppi) */
  infoUtiliSingolo: {
    it: "Ingresso gratuito con pass personale: ognuno chiede il suo. I posti sono limitati e il pass non garantisce l'ingresso a capienza raggiunta: arriva presto.",
    en: "Free entry with a personal pass: everyone gets their own. Places are limited and the pass doesn't guarantee entry once the venue is full: come early."
  }
};
