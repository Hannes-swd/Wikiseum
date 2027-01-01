// Übersetzungen der Oberfläche. Die Sprache ist dieselbe wie die der Wikipedia (Auswahl unten im Startmenü).
// Im HTML: data-i18n="schlüssel" (Text), data-i18n-ph (Platzhalter), data-i18n-title, data-i18n-aria.

const T = {
  de: {
    title: 'Wikiseum – das begehbare Wikipedia-Museum',
    brandSub: 'Ein Museum, das aus Wikipedia gebaut wird. Jeder Artikel ist ein Flügel, jeder Link ein Portal.',
    ask: 'Welchen Flügel möchtest du betreten?', searchPh: 'Thema eingeben', enter: 'Eintreten',
    modes: 'Spielmodi', race: 'Wettlauf', raceTeaser: 'Vom Start zum Ziel, nur über Portale.',
    daily: 'Tages-Speedrun', dailyTeaser: 'Heute für alle dieselbe Strecke, mit Bestenliste.', dailyToday: 'Heute: {start} → {target}',
    account: 'Konto', guest: 'Gast', signedIn: 'Angemeldet', name: 'Name',
    accNoteGuest: 'So sehen dich die anderen Besucher. Ohne Anmeldung bist du Gast, dein Name bleibt in diesem Browser gespeichert.',
    accNoteUser: 'Dein Name ist in deinem Konto gespeichert und auf jedem Gerät derselbe.',
    login: 'Mit E-Mail anmelden', logout: 'Abmelden', signIn: 'Anmelden',
    back: 'Zurück',
    raceSub: 'Finde den Weg vom Start zum Ziel, nur über Portale und Links. Gezählt werden Zeit und Portale.',
    start: 'Start', target: 'Ziel', startPh: 'z. B. Kaffee', targetPh: 'z. B. Mond', randomRoute: 'Zufällige Strecke',
    solo: 'Allein', duo: 'Zu zweit', go: 'Los',
    duoNoteIn: 'Einer erstellt einen Raum, die anderen treten mit dem Code bei. Ein Konto braucht ihr nicht, euer Name reicht.',
    duoNoteOut: 'Zu zweit braucht ihr beide ein Konto. Melde dich zuerst an.',
    createRoom: 'Raum erstellen', or: 'oder', code: 'Code', join: 'Beitreten', room: 'Raum', leaveRoom: 'Raum verlassen',
    waitRoute: 'Warte auf die Strecke …', you: 'du', host: 'Gastgeber', present: 'dabei', connecting: 'Verbinde …',
    lobbyAllHere: 'Alle da. Du startest den Lauf.', lobbyGiveCode: 'Gib deinem Mitspieler den Code {code}.',
    lobbyHostStarts: 'Der Gastgeber startet den Lauf.', lobbyWaitHost: 'Warte auf den Gastgeber …',
    dailyStart: 'Starten', dailyLoginStart: 'Anmelden und starten', inviteLink: 'Einladungslink kopieren', inviteCopied: 'Einladungslink kopiert.', invited: 'Du wurdest eingeladen.', groupBoard: 'Gruppenbestenliste', boardToday: 'Bestenliste heute',
    colPortals: 'Portale', colTime: 'Zeit',
    dailyDate: '{date}. Alle laufen heute dieselbe Strecke. Gewertet wird deine beste Zeit.',
    dailyMine: 'Deine Bestzeit heute: {time} mit {portals}.', dailyDown: 'Der Tages-Speedrun ist gerade nicht erreichbar.',
    boardEmpty: 'Noch niemand im Ziel. Sei die oder der Erste.',
    language: 'Sprache', fine: 'Texte aus Wikipedia (CC BY-SA 4.0), Bilder aus Wikimedia Commons.',
    mapTitle: 'Karte (M)', portals1: '{n} Portal', portalsN: '{n} Portale', menu: 'Menü',
    resGoal: 'Im Ziel', time: 'Zeit', portalsLabel: 'Portale', yourPath: 'Dein Weg', result: 'Ergebnis',
    keepExploring: 'Weiter erkunden', puzzleSolved: 'Rätsel gelöst!', raceFinished: 'Ziel erreicht!', mainMenu: 'Hauptmenü',
    pause: 'Pause', wing: 'Flügel', racing: 'Wettlauf läuft', resume: 'Weiter', enterWing: 'Betreten',
    abort: 'Lauf abbrechen', floorplan: 'Grundriss', articleOnWiki: 'Artikel auf Wikipedia',
    kWalk: 'gehen', kRun: 'rennen', kSpace: 'Leertaste', kJump: 'springen', kClick: 'Klick / E', kLook: 'ansehen, Portal öffnen',
    kEmotes: 'winken, Daumen, tanzen, springen, nicken, Kopf schütteln', kMenu: 'dieses Menü',
    bigmapHint: 'Mausrad zoomt, Ziehen verschiebt. Klick auf einen Raum, um dorthin zu gehen. Schließen mit M oder Esc.',
    close: 'Schließen', closeEsc: 'Schließen (Esc)',
    people1: '1 weiterer Besucher in diesem Flügel', peopleN: '{n} weitere Besucher in diesem Flügel',
    inBackground: 'Im Hintergrund', opening: 'Öffne den Flügel „{title}“ …', loadFail: '„{title}“ konnte nicht geladen werden: {err}',
    nextTo: 'Weiter zu', facts: 'Steckbrief', imagePage: 'Bildseite mit Lizenz und Urheber', openOnWiki: 'Artikel auf Wikipedia öffnen',
    hall: 'Eingangshalle', corridor: 'Gang', gallery: 'Galerie der Verbindungen {n}',
    backTo: 'Zurück zu', welcome: 'Willkommen im Flügel', furtherArticles: 'Weiterführende Artikel', intro: 'Einführung',
    partOf: 'Teil {a} von {b}', readMore: 'Weiterlesen  →', open: 'Öffnen  →', untitled: 'Ohne Titel',
    needRoute: 'Bitte Start und Ziel eingeben.', sameArticle: 'Start und Ziel sind derselbe Artikel.',
    noRandom: 'Keine zufällige Strecke gefunden.', notPage: '„{q}“ ist keine Wikipedia-Seite.',
    notPageCard: 'Keine Wikipedia-Seite „{q}“', pickSuggestion: 'Wähle einen der Vorschläge.',
    loginUnavailable: 'Anmeldung ist gerade nicht verfügbar.', enterCode: 'Bitte den Code eingeben.',
    noServer: 'Keine Verbindung zum Server. Gleich noch einmal versuchen.',
    notCounted: 'Lauf wird nicht gewertet: {reason}', serverDown: 'Server nicht erreichbar',
    modeDaily: 'Tages-Speedrun', modeDuo: 'Wettlauf zu zweit', modeSolo: 'Wettlauf',
    checking: 'Weg wird geprüft …', newBest: 'Neue Bestzeit für heute. Platz {rank} von {total}.',
    keptBest: 'Deine Bestzeit bleibt {time} mit {portals}. Platz {rank} von {total}.',
    notAccepted: 'Der Server hat den Lauf nicht angenommen.', notRated: 'Dieser Lauf wurde nicht gewertet.',
    oppDone: '{name} ist im Ziel: {time}, {portals}', oppLeft: '{name} hat aufgegeben', oppAt: 'bei „{at}“',
    duoFirst: 'Du bist als Erstes im Ziel. {names} läuft noch.', duoWon: 'Du hast gewonnen.', duoLost: '{name} war schneller.',
    backMark: 'zurück', dailyLangNote: 'Der Tages-Speedrun läuft auf Englisch.',
    'err.login': 'Bitte zuerst anmelden.', 'err.run': 'Lauf nicht gefunden.', 'err.server': 'Serverfehler',
    'err.nolink': 'Kein Link von „{from}“ nach „{to}“', 'err.unknown': 'Unbekannter Artikel: {title}',
    'err.badback': 'Ungültiger Rückweg', 'err.notarget': 'Ziel nicht erreicht', 'err.invalid': 'Ungültiger Weg',
    'err.path': 'Lauf nicht gewertet: {reason}',
  },
  en: {
    title: 'Wikiseum – the walk-through Wikipedia museum',
    brandSub: 'A museum built from Wikipedia. Every article is a wing, every link a portal.',
    ask: 'Which wing do you want to enter?', searchPh: 'Enter a topic', enter: 'Enter',
    modes: 'Game modes', race: 'Race', raceTeaser: 'From start to goal, only through portals.',
    daily: 'Daily speedrun', dailyTeaser: 'The same route for everyone today, with a leaderboard.', dailyToday: 'Today: {start} → {target}',
    account: 'Account', guest: 'Guest', signedIn: 'Signed in', name: 'Name',
    accNoteGuest: 'This is how other visitors see you. Without signing in you are a guest, and your name is saved in this browser.',
    accNoteUser: 'Your name is saved in your account and is the same on every device.',
    login: 'Sign in with email', logout: 'Sign out', signIn: 'Sign in',
    back: 'Back',
    raceSub: 'Find the way from start to goal, only through portals and links. Time and portals are counted.',
    start: 'Start', target: 'Goal', startPh: 'e.g. Coffee', targetPh: 'e.g. Moon', randomRoute: 'Random route',
    solo: 'Alone', duo: 'Two players', go: 'Go',
    duoNoteIn: 'One of you creates a room, the others join with the code. No account needed, your name is enough.',
    duoNoteOut: 'For two players you both need an account. Sign in first.',
    createRoom: 'Create room', or: 'or', code: 'Code', join: 'Join', room: 'Room', leaveRoom: 'Leave room',
    waitRoute: 'Waiting for the route …', you: 'you', host: 'host', present: 'joined', connecting: 'Connecting …',
    lobbyAllHere: 'Everyone is here. You start the race.', lobbyGiveCode: 'Give your friend the code {code}.',
    lobbyHostStarts: 'The host starts the race.', lobbyWaitHost: 'Waiting for the host …',
    dailyStart: 'Start', dailyLoginStart: 'Sign in and start', inviteLink: 'Copy invite link', inviteCopied: 'Invite link copied.', invited: 'You’re invited.', groupBoard: 'Group leaderboard', boardToday: 'Today’s leaderboard',
    colPortals: 'Portals', colTime: 'Time',
    dailyDate: '{date}. Everyone runs the same route today. Your best time counts.',
    dailyMine: 'Your best time today: {time} with {portals}.', dailyDown: 'The daily speedrun is not available right now.',
    boardEmpty: 'Nobody has reached the goal yet. Be the first.',
    language: 'Language', fine: 'Texts from Wikipedia (CC BY-SA 4.0), images from Wikimedia Commons.',
    mapTitle: 'Map (M)', portals1: '{n} portal', portalsN: '{n} portals', menu: 'Menu',
    resGoal: 'Goal reached', time: 'Time', portalsLabel: 'Portals', yourPath: 'Your path', result: 'Result',
    keepExploring: 'Keep exploring', puzzleSolved: 'Puzzle solved!', raceFinished: 'Finish line reached!', mainMenu: 'Main menu',
    pause: 'Paused', wing: 'Wing', racing: 'Race in progress', resume: 'Resume', enterWing: 'Enter',
    abort: 'Abort run', floorplan: 'Floor plan', articleOnWiki: 'Article on Wikipedia',
    kWalk: 'walk', kRun: 'run', kSpace: 'Space', kJump: 'jump', kClick: 'Click / E', kLook: 'view, open portal',
    kEmotes: 'wave, thumbs up, dance, jump, nod, shake head', kMenu: 'this menu',
    bigmapHint: 'Scroll to zoom, drag to move. Click a room to go there. Close with M or Esc.',
    close: 'Close', closeEsc: 'Close (Esc)',
    people1: '1 other visitor in this wing', peopleN: '{n} other visitors in this wing',
    inBackground: 'In the background', opening: 'Opening the wing “{title}” …', loadFail: '“{title}” could not be loaded: {err}',
    nextTo: 'Continue to', facts: 'Fact sheet', imagePage: 'Image page with license and author', openOnWiki: 'Open article on Wikipedia',
    hall: 'Entrance hall', corridor: 'Corridor', gallery: 'Gallery of connections {n}',
    backTo: 'Back to', welcome: 'Welcome to the wing', furtherArticles: 'Further articles', intro: 'Introduction',
    partOf: 'Part {a} of {b}', readMore: 'Read more  →', open: 'Open  →', untitled: 'Untitled',
    needRoute: 'Please enter a start and a goal.', sameArticle: 'Start and goal are the same article.',
    noRandom: 'No random route found.', notPage: '“{q}” is not a Wikipedia page.',
    notPageCard: 'No Wikipedia page “{q}”', pickSuggestion: 'Choose one of the suggestions.',
    loginUnavailable: 'Sign-in is not available right now.', enterCode: 'Please enter the code.',
    noServer: 'No connection to the server. Try again in a moment.',
    notCounted: 'This run will not count: {reason}', serverDown: 'Server not reachable',
    modeDaily: 'Daily speedrun', modeDuo: 'Two-player race', modeSolo: 'Race',
    checking: 'Checking your path …', newBest: 'New best time for today. Rank {rank} of {total}.',
    keptBest: 'Your best time stays {time} with {portals}. Rank {rank} of {total}.',
    notAccepted: 'The server did not accept the run.', notRated: 'This run was not counted.',
    oppDone: '{name} reached the goal: {time}, {portals}', oppLeft: '{name} gave up', oppAt: 'at “{at}”',
    duoFirst: 'You reached the goal first. {names} is still running.', duoWon: 'You won.', duoLost: '{name} was faster.',
    backMark: 'back', dailyLangNote: 'The daily speedrun runs in English.',
    'err.login': 'Please sign in first.', 'err.run': 'Run not found.', 'err.server': 'Server error',
    'err.nolink': 'No link from “{from}” to “{to}”', 'err.unknown': 'Unknown article: {title}',
    'err.badback': 'Invalid way back', 'err.notarget': 'Goal not reached', 'err.invalid': 'Invalid path',
    'err.path': 'Run not counted: {reason}',
  },
  fr: {
    title: 'Wikiseum – le musée Wikipédia à parcourir',
    brandSub: 'Un musée construit à partir de Wikipédia. Chaque article est une aile, chaque lien un portail.',
    ask: 'Quelle aile veux-tu visiter ?', searchPh: 'Saisis un sujet', enter: 'Entrer',
    modes: 'Modes de jeu', race: 'Course', raceTeaser: 'Du départ à l’arrivée, uniquement par les portails.',
    daily: 'Speedrun du jour', dailyTeaser: 'Aujourd’hui le même parcours pour tous, avec classement.', dailyToday: 'Aujourd’hui : {start} → {target}',
    account: 'Compte', guest: 'Invité', signedIn: 'Connecté', name: 'Nom',
    accNoteGuest: 'C’est ainsi que les autres visiteurs te voient. Sans connexion tu es invité, ton nom reste enregistré dans ce navigateur.',
    accNoteUser: 'Ton nom est enregistré dans ton compte et identique sur tous tes appareils.',
    login: 'Se connecter par e-mail', logout: 'Se déconnecter', signIn: 'Se connecter',
    back: 'Retour',
    raceSub: 'Trouve le chemin du départ à l’arrivée, uniquement par les portails et les liens. Le temps et les portails comptent.',
    start: 'Départ', target: 'Arrivée', startPh: 'p. ex. Café', targetPh: 'p. ex. Lune', randomRoute: 'Parcours au hasard',
    solo: 'Seul', duo: 'À deux', go: 'Partez',
    duoNoteIn: 'L’un crée une salle, les autres la rejoignent avec le code. Pas besoin de compte, ton nom suffit.',
    duoNoteOut: 'À deux, vous avez besoin d’un compte tous les deux. Connecte-toi d’abord.',
    createRoom: 'Créer une salle', or: 'ou', code: 'Code', join: 'Rejoindre', room: 'Salle', leaveRoom: 'Quitter la salle',
    waitRoute: 'En attente du parcours …', you: 'toi', host: 'hôte', present: 'présent', connecting: 'Connexion …',
    lobbyAllHere: 'Tout le monde est là. C’est toi qui lances la course.', lobbyGiveCode: 'Donne le code {code} à ton partenaire.',
    lobbyHostStarts: 'L’hôte lance la course.', lobbyWaitHost: 'En attente de l’hôte …',
    dailyStart: 'Commencer', dailyLoginStart: 'Se connecter et commencer', inviteLink: 'Copier le lien d’invitation', inviteCopied: 'Lien copié.', invited: 'Tu es invité.', groupBoard: 'Classement du groupe', boardToday: 'Classement du jour',
    colPortals: 'Portails', colTime: 'Temps',
    dailyDate: '{date}. Tout le monde fait le même parcours aujourd’hui. Ton meilleur temps compte.',
    dailyMine: 'Ton meilleur temps aujourd’hui : {time} avec {portals}.', dailyDown: 'Le speedrun du jour n’est pas disponible pour le moment.',
    boardEmpty: 'Personne n’est encore arrivé. Sois le premier.',
    language: 'Langue', fine: 'Textes de Wikipédia (CC BY-SA 4.0), images de Wikimedia Commons.',
    mapTitle: 'Carte (M)', portals1: '{n} portail', portalsN: '{n} portails', menu: 'Menu',
    resGoal: 'Arrivé', time: 'Temps', portalsLabel: 'Portails', yourPath: 'Ton chemin', result: 'Résultat',
    keepExploring: 'Continuer à explorer', puzzleSolved: 'Énigme résolue !', raceFinished: 'Arrivée !', mainMenu: 'Menu principal',
    pause: 'Pause', wing: 'Aile', racing: 'Course en cours', resume: 'Reprendre', enterWing: 'Entrer',
    abort: 'Abandonner la course', floorplan: 'Plan', articleOnWiki: 'Article sur Wikipédia',
    kWalk: 'marcher', kRun: 'courir', kSpace: 'Espace', kJump: 'sauter', kClick: 'Clic / E', kLook: 'regarder, ouvrir un portail',
    kEmotes: 'saluer, pouce levé, danser, sauter, hocher la tête, secouer la tête', kMenu: 'ce menu',
    bigmapHint: 'Molette pour zoomer, glisser pour déplacer. Clique sur une salle pour t’y rendre. Fermer avec M ou Échap.',
    close: 'Fermer', closeEsc: 'Fermer (Échap)',
    people1: '1 autre visiteur dans cette aile', peopleN: '{n} autres visiteurs dans cette aile',
    inBackground: 'En arrière-plan', opening: 'Ouverture de l’aile « {title} » …', loadFail: '« {title} » n’a pas pu être chargé : {err}',
    nextTo: 'Continuer vers', facts: 'Fiche', imagePage: 'Page de l’image avec licence et auteur', openOnWiki: 'Ouvrir l’article sur Wikipédia',
    hall: 'Hall d’entrée', corridor: 'Couloir', gallery: 'Galerie des liens {n}',
    backTo: 'Retour à', welcome: 'Bienvenue dans l’aile', furtherArticles: 'Articles liés', intro: 'Introduction',
    partOf: 'Partie {a} sur {b}', readMore: 'Lire la suite  →', open: 'Ouvrir  →', untitled: 'Sans titre',
    needRoute: 'Saisis un départ et une arrivée.', sameArticle: 'Le départ et l’arrivée sont le même article.',
    noRandom: 'Aucun parcours trouvé au hasard.', notPage: '« {q} » n’est pas une page Wikipédia.',
    notPageCard: 'Aucune page Wikipédia « {q} »', pickSuggestion: 'Choisis une des suggestions.',
    loginUnavailable: 'La connexion n’est pas disponible pour le moment.', enterCode: 'Saisis le code.',
    noServer: 'Pas de connexion au serveur. Réessaie dans un instant.',
    notCounted: 'Cette course ne sera pas comptée : {reason}', serverDown: 'Serveur injoignable',
    modeDaily: 'Speedrun du jour', modeDuo: 'Course à deux', modeSolo: 'Course',
    checking: 'Vérification du chemin …', newBest: 'Nouveau meilleur temps du jour. Place {rank} sur {total}.',
    keptBest: 'Ton meilleur temps reste {time} avec {portals}. Place {rank} sur {total}.',
    notAccepted: 'Le serveur n’a pas accepté la course.', notRated: 'Cette course n’a pas été comptée.',
    oppDone: '{name} est arrivé : {time}, {portals}', oppLeft: '{name} a abandonné', oppAt: 'à « {at} »',
    duoFirst: 'Tu es arrivé en premier. {names} court encore.', duoWon: 'Tu as gagné.', duoLost: '{name} a été plus rapide.',
    backMark: 'retour', dailyLangNote: 'Le speedrun du jour se joue en anglais.',
    'err.login': 'Connecte-toi d’abord.', 'err.run': 'Course introuvable.', 'err.server': 'Erreur du serveur',
    'err.nolink': 'Pas de lien de « {from} » vers « {to} »', 'err.unknown': 'Article inconnu : {title}',
    'err.badback': 'Retour non valable', 'err.notarget': 'Arrivée non atteinte', 'err.invalid': 'Chemin non valable',
    'err.path': 'Course non comptée : {reason}',
  },
  es: {
    title: 'Wikiseum – el museo de Wikipedia para recorrer',
    brandSub: 'Un museo construido a partir de Wikipedia. Cada artículo es un ala, cada enlace un portal.',
    ask: '¿Qué ala quieres visitar?', searchPh: 'Escribe un tema', enter: 'Entrar',
    modes: 'Modos de juego', race: 'Carrera', raceTeaser: 'De la salida a la meta, solo a través de portales.',
    daily: 'Speedrun del día', dailyTeaser: 'Hoy la misma ruta para todos, con clasificación.', dailyToday: 'Hoy: {start} → {target}',
    account: 'Cuenta', guest: 'Invitado', signedIn: 'Conectado', name: 'Nombre',
    accNoteGuest: 'Así te ven los demás visitantes. Sin iniciar sesión eres invitado y tu nombre se guarda en este navegador.',
    accNoteUser: 'Tu nombre está guardado en tu cuenta y es el mismo en todos tus dispositivos.',
    login: 'Iniciar sesión con correo', logout: 'Cerrar sesión', signIn: 'Iniciar sesión',
    back: 'Volver',
    raceSub: 'Encuentra el camino de la salida a la meta, solo por portales y enlaces. Cuentan el tiempo y los portales.',
    start: 'Salida', target: 'Meta', startPh: 'p. ej. Café', targetPh: 'p. ej. Luna', randomRoute: 'Ruta aleatoria',
    solo: 'Solo', duo: 'De a dos', go: 'Ya',
    duoNoteIn: 'Uno crea una sala y los demás se unen con el código. No hace falta cuenta, basta tu nombre.',
    duoNoteOut: 'Para jugar de a dos, ambos necesitáis una cuenta. Inicia sesión primero.',
    createRoom: 'Crear sala', or: 'o', code: 'Código', join: 'Unirse', room: 'Sala', leaveRoom: 'Salir de la sala',
    waitRoute: 'Esperando la ruta …', you: 'tú', host: 'anfitrión', present: 'dentro', connecting: 'Conectando …',
    lobbyAllHere: 'Ya están todos. Tú empiezas la carrera.', lobbyGiveCode: 'Dale a tu compañero el código {code}.',
    lobbyHostStarts: 'El anfitrión empieza la carrera.', lobbyWaitHost: 'Esperando al anfitrión …',
    dailyStart: 'Empezar', dailyLoginStart: 'Iniciar sesión y empezar', inviteLink: 'Copiar enlace de invitación', inviteCopied: 'Enlace copiado.', invited: 'Te han invitado.', groupBoard: 'Clasificación del grupo', boardToday: 'Clasificación de hoy',
    colPortals: 'Portales', colTime: 'Tiempo',
    dailyDate: '{date}. Hoy todos hacen la misma ruta. Cuenta tu mejor tiempo.',
    dailyMine: 'Tu mejor tiempo hoy: {time} con {portals}.', dailyDown: 'El speedrun del día no está disponible ahora mismo.',
    boardEmpty: 'Nadie ha llegado a la meta todavía. Sé el primero.',
    language: 'Idioma', fine: 'Textos de Wikipedia (CC BY-SA 4.0), imágenes de Wikimedia Commons.',
    mapTitle: 'Mapa (M)', portals1: '{n} portal', portalsN: '{n} portales', menu: 'Menú',
    resGoal: 'En la meta', time: 'Tiempo', portalsLabel: 'Portales', yourPath: 'Tu camino', result: 'Resultado',
    keepExploring: 'Seguir explorando', puzzleSolved: '¡Acertaste!', raceFinished: '¡Meta alcanzada!', mainMenu: 'Menú principal',
    pause: 'Pausa', wing: 'Ala', racing: 'Carrera en curso', resume: 'Continuar', enterWing: 'Entrar',
    abort: 'Abandonar la carrera', floorplan: 'Plano', articleOnWiki: 'Artículo en Wikipedia',
    kWalk: 'caminar', kRun: 'correr', kSpace: 'Espacio', kJump: 'saltar', kClick: 'Clic / E', kLook: 'ver, abrir portal',
    kEmotes: 'saludar, pulgar arriba, bailar, saltar, asentir, negar', kMenu: 'este menú',
    bigmapHint: 'Rueda para zoom, arrastra para mover. Haz clic en una sala para ir allí. Cierra con M o Esc.',
    close: 'Cerrar', closeEsc: 'Cerrar (Esc)',
    people1: '1 visitante más en esta ala', peopleN: '{n} visitantes más en esta ala',
    inBackground: 'Al fondo', opening: 'Abriendo el ala «{title}» …', loadFail: 'No se pudo cargar «{title}»: {err}',
    nextTo: 'Seguir a', facts: 'Ficha', imagePage: 'Página de la imagen con licencia y autor', openOnWiki: 'Abrir el artículo en Wikipedia',
    hall: 'Vestíbulo', corridor: 'Pasillo', gallery: 'Galería de conexiones {n}',
    backTo: 'Volver a', welcome: 'Bienvenido al ala', furtherArticles: 'Artículos relacionados', intro: 'Introducción',
    partOf: 'Parte {a} de {b}', readMore: 'Seguir leyendo  →', open: 'Abrir  →', untitled: 'Sin título',
    needRoute: 'Escribe una salida y una meta.', sameArticle: 'La salida y la meta son el mismo artículo.',
    noRandom: 'No se encontró una ruta aleatoria.', notPage: '«{q}» no es una página de Wikipedia.',
    notPageCard: 'No hay página de Wikipedia «{q}»', pickSuggestion: 'Elige una de las sugerencias.',
    loginUnavailable: 'El inicio de sesión no está disponible ahora mismo.', enterCode: 'Escribe el código.',
    noServer: 'Sin conexión con el servidor. Inténtalo de nuevo en un momento.',
    notCounted: 'Esta carrera no contará: {reason}', serverDown: 'Servidor no disponible',
    modeDaily: 'Speedrun del día', modeDuo: 'Carrera de a dos', modeSolo: 'Carrera',
    checking: 'Comprobando el camino …', newBest: 'Nuevo mejor tiempo de hoy. Puesto {rank} de {total}.',
    keptBest: 'Tu mejor tiempo sigue siendo {time} con {portals}. Puesto {rank} de {total}.',
    notAccepted: 'El servidor no aceptó la carrera.', notRated: 'Esta carrera no se contó.',
    oppDone: '{name} llegó a la meta: {time}, {portals}', oppLeft: '{name} abandonó', oppAt: 'en «{at}»',
    duoFirst: 'Llegaste primero a la meta. {names} sigue corriendo.', duoWon: 'Has ganado.', duoLost: '{name} fue más rápido.',
    backMark: 'atrás', dailyLangNote: 'El speedrun del día se juega en inglés.',
    'err.login': 'Inicia sesión primero.', 'err.run': 'Carrera no encontrada.', 'err.server': 'Error del servidor',
    'err.nolink': 'No hay enlace de «{from}» a «{to}»', 'err.unknown': 'Artículo desconocido: {title}',
    'err.badback': 'Vuelta atrás no válida', 'err.notarget': 'No se alcanzó la meta', 'err.invalid': 'Camino no válido',
    'err.path': 'Carrera no contada: {reason}',
  },
  it: {
    title: 'Wikiseum – il museo di Wikipedia da percorrere',
    brandSub: 'Un museo costruito da Wikipedia. Ogni voce è un’ala, ogni collegamento un portale.',
    ask: 'Quale ala vuoi visitare?', searchPh: 'Inserisci un argomento', enter: 'Entra',
    modes: 'Modalità di gioco', race: 'Corsa', raceTeaser: 'Dalla partenza al traguardo, solo attraverso i portali.',
    daily: 'Speedrun del giorno', dailyTeaser: 'Oggi lo stesso percorso per tutti, con classifica.', dailyToday: 'Oggi: {start} → {target}',
    account: 'Account', guest: 'Ospite', signedIn: 'Connesso', name: 'Nome',
    accNoteGuest: 'Così ti vedono gli altri visitatori. Senza accesso sei ospite e il tuo nome resta salvato in questo browser.',
    accNoteUser: 'Il tuo nome è salvato nel tuo account ed è lo stesso su ogni dispositivo.',
    login: 'Accedi con e-mail', logout: 'Esci', signIn: 'Accedi',
    back: 'Indietro',
    raceSub: 'Trova la strada dalla partenza al traguardo, solo con portali e collegamenti. Contano il tempo e i portali.',
    start: 'Partenza', target: 'Traguardo', startPh: 'es. Caffè', targetPh: 'es. Luna', randomRoute: 'Percorso casuale',
    solo: 'Da solo', duo: 'In due', go: 'Via',
    duoNoteIn: 'Uno crea una stanza, gli altri entrano con il codice. Non serve un account, basta il tuo nome.',
    duoNoteOut: 'In due vi serve un account a entrambi. Prima accedi.',
    createRoom: 'Crea stanza', or: 'oppure', code: 'Codice', join: 'Entra', room: 'Stanza', leaveRoom: 'Lascia la stanza',
    waitRoute: 'In attesa del percorso …', you: 'tu', host: 'host', present: 'presente', connecting: 'Connessione …',
    lobbyAllHere: 'Ci siete tutti. Fai partire tu la corsa.', lobbyGiveCode: 'Dai al tuo compagno il codice {code}.',
    lobbyHostStarts: 'L’host fa partire la corsa.', lobbyWaitHost: 'In attesa dell’host …',
    dailyStart: 'Inizia', dailyLoginStart: 'Accedi e inizia', inviteLink: 'Copia link di invito', inviteCopied: 'Link copiato.', invited: 'Hai ricevuto un invito.', groupBoard: 'Classifica del gruppo', boardToday: 'Classifica di oggi',
    colPortals: 'Portali', colTime: 'Tempo',
    dailyDate: '{date}. Oggi tutti fanno lo stesso percorso. Conta il tuo tempo migliore.',
    dailyMine: 'Il tuo tempo migliore oggi: {time} con {portals}.', dailyDown: 'Lo speedrun del giorno al momento non è disponibile.',
    boardEmpty: 'Nessuno è ancora arrivato. Sii il primo.',
    language: 'Lingua', fine: 'Testi da Wikipedia (CC BY-SA 4.0), immagini da Wikimedia Commons.',
    mapTitle: 'Mappa (M)', portals1: '{n} portale', portalsN: '{n} portali', menu: 'Menu',
    resGoal: 'Al traguardo', time: 'Tempo', portalsLabel: 'Portali', yourPath: 'Il tuo percorso', result: 'Risultato',
    keepExploring: 'Continua a esplorare', puzzleSolved: 'Indovinato!', raceFinished: 'Traguardo raggiunto!', mainMenu: 'Menu principale',
    pause: 'Pausa', wing: 'Ala', racing: 'Corsa in corso', resume: 'Riprendi', enterWing: 'Entra',
    abort: 'Interrompi la corsa', floorplan: 'Pianta', articleOnWiki: 'Voce su Wikipedia',
    kWalk: 'camminare', kRun: 'correre', kSpace: 'Spazio', kJump: 'saltare', kClick: 'Clic / E', kLook: 'guardare, aprire portale',
    kEmotes: 'salutare, pollice in su, ballare, saltare, annuire, scuotere la testa', kMenu: 'questo menu',
    bigmapHint: 'Rotellina per lo zoom, trascina per spostare. Fai clic su una sala per andarci. Chiudi con M o Esc.',
    close: 'Chiudi', closeEsc: 'Chiudi (Esc)',
    people1: '1 altro visitatore in quest’ala', peopleN: 'altri {n} visitatori in quest’ala',
    inBackground: 'Sullo sfondo', opening: 'Apertura dell’ala «{title}» …', loadFail: 'Impossibile caricare «{title}»: {err}',
    nextTo: 'Prosegui verso', facts: 'Scheda', imagePage: 'Pagina dell’immagine con licenza e autore', openOnWiki: 'Apri la voce su Wikipedia',
    hall: 'Atrio', corridor: 'Corridoio', gallery: 'Galleria dei collegamenti {n}',
    backTo: 'Torna a', welcome: 'Benvenuto nell’ala', furtherArticles: 'Voci correlate', intro: 'Introduzione',
    partOf: 'Parte {a} di {b}', readMore: 'Continua a leggere  →', open: 'Apri  →', untitled: 'Senza titolo',
    needRoute: 'Inserisci partenza e traguardo.', sameArticle: 'Partenza e traguardo sono la stessa voce.',
    noRandom: 'Nessun percorso casuale trovato.', notPage: '«{q}» non è una pagina di Wikipedia.',
    notPageCard: 'Nessuna pagina di Wikipedia «{q}»', pickSuggestion: 'Scegli uno dei suggerimenti.',
    loginUnavailable: 'L’accesso al momento non è disponibile.', enterCode: 'Inserisci il codice.',
    noServer: 'Nessuna connessione al server. Riprova tra un attimo.',
    notCounted: 'Questa corsa non verrà conteggiata: {reason}', serverDown: 'Server non raggiungibile',
    modeDaily: 'Speedrun del giorno', modeDuo: 'Corsa in due', modeSolo: 'Corsa',
    checking: 'Controllo del percorso …', newBest: 'Nuovo record di oggi. Posizione {rank} su {total}.',
    keptBest: 'Il tuo tempo migliore resta {time} con {portals}. Posizione {rank} su {total}.',
    notAccepted: 'Il server non ha accettato la corsa.', notRated: 'Questa corsa non è stata conteggiata.',
    oppDone: '{name} è arrivato: {time}, {portals}', oppLeft: '{name} si è ritirato', oppAt: 'a «{at}»',
    duoFirst: 'Sei arrivato per primo. {names} sta ancora correndo.', duoWon: 'Hai vinto.', duoLost: '{name} è stato più veloce.',
    backMark: 'indietro', dailyLangNote: 'Lo speedrun del giorno si gioca in inglese.',
    'err.login': 'Prima accedi.', 'err.run': 'Corsa non trovata.', 'err.server': 'Errore del server',
    'err.nolink': 'Nessun collegamento da «{from}» a «{to}»', 'err.unknown': 'Voce sconosciuta: {title}',
    'err.badback': 'Ritorno non valido', 'err.notarget': 'Traguardo non raggiunto', 'err.invalid': 'Percorso non valido',
    'err.path': 'Corsa non conteggiata: {reason}',
  },
  nl: {
    title: 'Wikiseum – het beloopbare Wikipedia-museum',
    brandSub: 'Een museum gebouwd uit Wikipedia. Elk artikel is een vleugel, elke link een portaal.',
    ask: 'Welke vleugel wil je betreden?', searchPh: 'Voer een onderwerp in', enter: 'Betreden',
    modes: 'Spelmodi', race: 'Wedloop', raceTeaser: 'Van start naar finish, alleen via portalen.',
    daily: 'Dagelijkse speedrun', dailyTeaser: 'Vandaag voor iedereen dezelfde route, met ranglijst.', dailyToday: 'Vandaag: {start} → {target}',
    account: 'Account', guest: 'Gast', signedIn: 'Ingelogd', name: 'Naam',
    accNoteGuest: 'Zo zien andere bezoekers je. Zonder in te loggen ben je gast, je naam blijft in deze browser bewaard.',
    accNoteUser: 'Je naam is opgeslagen in je account en is op elk apparaat dezelfde.',
    login: 'Inloggen met e-mail', logout: 'Uitloggen', signIn: 'Inloggen',
    back: 'Terug',
    raceSub: 'Vind de weg van start naar finish, alleen via portalen en links. Tijd en portalen tellen.',
    start: 'Start', target: 'Finish', startPh: 'bijv. Koffie', targetPh: 'bijv. Maan', randomRoute: 'Willekeurige route',
    solo: 'Alleen', duo: 'Met z’n tweeën', go: 'Start',
    duoNoteIn: 'Eén maakt een kamer, de anderen doen mee met de code. Geen account nodig, je naam is genoeg.',
    duoNoteOut: 'Met z’n tweeën hebben jullie allebei een account nodig. Log eerst in.',
    createRoom: 'Kamer maken', or: 'of', code: 'Code', join: 'Meedoen', room: 'Kamer', leaveRoom: 'Kamer verlaten',
    waitRoute: 'Wachten op de route …', you: 'jij', host: 'gastheer', present: 'erbij', connecting: 'Verbinden …',
    lobbyAllHere: 'Iedereen is er. Jij start de wedloop.', lobbyGiveCode: 'Geef je medespeler de code {code}.',
    lobbyHostStarts: 'De gastheer start de wedloop.', lobbyWaitHost: 'Wachten op de gastheer …',
    dailyStart: 'Starten', dailyLoginStart: 'Inloggen en starten', inviteLink: 'Uitnodigingslink kopiëren', inviteCopied: 'Link gekopieerd.', invited: 'Je bent uitgenodigd.', groupBoard: 'Groepsranglijst', boardToday: 'Ranglijst van vandaag',
    colPortals: 'Portalen', colTime: 'Tijd',
    dailyDate: '{date}. Iedereen loopt vandaag dezelfde route. Je beste tijd telt.',
    dailyMine: 'Je beste tijd vandaag: {time} met {portals}.', dailyDown: 'De dagelijkse speedrun is nu niet beschikbaar.',
    boardEmpty: 'Nog niemand is gefinisht. Wees de eerste.',
    language: 'Taal', fine: 'Teksten van Wikipedia (CC BY-SA 4.0), afbeeldingen van Wikimedia Commons.',
    mapTitle: 'Kaart (M)', portals1: '{n} portaal', portalsN: '{n} portalen', menu: 'Menu',
    resGoal: 'Gefinisht', time: 'Tijd', portalsLabel: 'Portalen', yourPath: 'Jouw route', result: 'Uitslag',
    keepExploring: 'Verder verkennen', puzzleSolved: 'Raadsel opgelost!', raceFinished: 'Finish bereikt!', mainMenu: 'Hoofdmenu',
    pause: 'Pauze', wing: 'Vleugel', racing: 'Wedloop bezig', resume: 'Verder', enterWing: 'Betreden',
    abort: 'Wedloop afbreken', floorplan: 'Plattegrond', articleOnWiki: 'Artikel op Wikipedia',
    kWalk: 'lopen', kRun: 'rennen', kSpace: 'Spatie', kJump: 'springen', kClick: 'Klik / E', kLook: 'bekijken, portaal openen',
    kEmotes: 'zwaaien, duim omhoog, dansen, springen, knikken, nee schudden', kMenu: 'dit menu',
    bigmapHint: 'Scrollen om te zoomen, slepen om te verschuiven. Klik op een zaal om erheen te gaan. Sluiten met M of Esc.',
    close: 'Sluiten', closeEsc: 'Sluiten (Esc)',
    people1: '1 andere bezoeker in deze vleugel', peopleN: '{n} andere bezoekers in deze vleugel',
    inBackground: 'Op de achtergrond', opening: 'Vleugel „{title}” wordt geopend …', loadFail: '„{title}” kon niet worden geladen: {err}',
    nextTo: 'Verder naar', facts: 'Steekkaart', imagePage: 'Afbeeldingspagina met licentie en maker', openOnWiki: 'Artikel op Wikipedia openen',
    hall: 'Entreehal', corridor: 'Gang', gallery: 'Galerij van verbindingen {n}',
    backTo: 'Terug naar', welcome: 'Welkom in de vleugel', furtherArticles: 'Verwante artikelen', intro: 'Inleiding',
    partOf: 'Deel {a} van {b}', readMore: 'Verder lezen  →', open: 'Openen  →', untitled: 'Zonder titel',
    needRoute: 'Voer een start en een finish in.', sameArticle: 'Start en finish zijn hetzelfde artikel.',
    noRandom: 'Geen willekeurige route gevonden.', notPage: '„{q}” is geen Wikipedia-pagina.',
    notPageCard: 'Geen Wikipedia-pagina „{q}”', pickSuggestion: 'Kies een van de suggesties.',
    loginUnavailable: 'Inloggen is nu niet beschikbaar.', enterCode: 'Voer de code in.',
    noServer: 'Geen verbinding met de server. Probeer het zo opnieuw.',
    notCounted: 'Deze wedloop telt niet: {reason}', serverDown: 'Server niet bereikbaar',
    modeDaily: 'Dagelijkse speedrun', modeDuo: 'Wedloop met z’n tweeën', modeSolo: 'Wedloop',
    checking: 'Route wordt gecontroleerd …', newBest: 'Nieuwe beste tijd van vandaag. Plaats {rank} van {total}.',
    keptBest: 'Je beste tijd blijft {time} met {portals}. Plaats {rank} van {total}.',
    notAccepted: 'De server heeft de wedloop niet geaccepteerd.', notRated: 'Deze wedloop is niet geteld.',
    oppDone: '{name} is gefinisht: {time}, {portals}', oppLeft: '{name} heeft opgegeven', oppAt: 'bij „{at}”',
    duoFirst: 'Jij bent als eerste gefinisht. {names} loopt nog.', duoWon: 'Je hebt gewonnen.', duoLost: '{name} was sneller.',
    backMark: 'terug', dailyLangNote: 'De dagelijkse speedrun wordt in het Engels gespeeld.',
    'err.login': 'Log eerst in.', 'err.run': 'Wedloop niet gevonden.', 'err.server': 'Serverfout',
    'err.nolink': 'Geen link van „{from}” naar „{to}”', 'err.unknown': 'Onbekend artikel: {title}',
    'err.badback': 'Ongeldige weg terug', 'err.notarget': 'Finish niet bereikt', 'err.invalid': 'Ongeldige route',
    'err.path': 'Wedloop niet geteld: {reason}',
  },
};

// Admin-Texte
const ADMIN_T = {
 "de": {
  "admin": "Admin",
  "adminTeaser": "Admins verwalten, Tagesstrecke ändern.",
  "adminSub": "Hier legst du die Strecke des Tages-Speedruns fest und verwaltest die Admins.",
  "dailyRoutes": "Tagesstrecke heute",
  "admins": "Admins",
  "emailPh": "E-Mail-Adresse",
  "add": "Hinzufügen",
  "save": "Speichern",
  "remove": "Entfernen",
  "routeCustom": "von Hand festgelegt",
  "routeAuto": "automatisch",
  "routeReset": "Zurück zur automatischen Strecke ({start} → {target})",
  "routeSaved": "Tagesstrecke gespeichert.",
  "adminFixed": "fest",
  "adminRemoveAsk": "{email} als Admin entfernen?",
  "adminAdded": "{email} ist jetzt Admin, sobald sie oder er sich mit dieser Adresse anmeldet.",
  "err.forbidden": "Nur für Admins.",
  "err.email": "Ungültige E-Mail-Adresse.",
  "err.fixed": "Feste Admins können nicht entfernt werden.",
  "err.same": "Start und Ziel sind derselbe Artikel."
 },
 "en": {
  "admin": "Admin",
  "adminTeaser": "Manage admins, change the daily route.",
  "adminSub": "Set the route of the daily speedrun and manage the admins.",
  "dailyRoutes": "Today’s route",
  "admins": "Admins",
  "emailPh": "Email address",
  "add": "Add",
  "save": "Save",
  "remove": "Remove",
  "routeCustom": "set by hand",
  "routeAuto": "automatic",
  "routeReset": "Back to the automatic route ({start} → {target})",
  "routeSaved": "Daily route saved.",
  "adminFixed": "fixed",
  "adminRemoveAsk": "Remove {email} as admin?",
  "adminAdded": "{email} is now an admin once they sign in with this address.",
  "err.forbidden": "Admins only.",
  "err.email": "Invalid email address.",
  "err.fixed": "Fixed admins cannot be removed.",
  "err.same": "Start and goal are the same article."
 },
 "fr": {
  "admin": "Admin",
  "adminTeaser": "Gérer les admins, changer le parcours du jour.",
  "adminSub": "Définis ici le parcours du speedrun du jour et gère les admins.",
  "dailyRoutes": "Parcours du jour",
  "admins": "Admins",
  "emailPh": "Adresse e-mail",
  "add": "Ajouter",
  "save": "Enregistrer",
  "remove": "Retirer",
  "routeCustom": "défini à la main",
  "routeAuto": "automatique",
  "routeReset": "Revenir au parcours automatique ({start} → {target})",
  "routeSaved": "Parcours du jour enregistré.",
  "adminFixed": "fixe",
  "adminRemoveAsk": "Retirer {email} des admins ?",
  "adminAdded": "{email} sera admin dès sa connexion avec cette adresse.",
  "err.forbidden": "Réservé aux admins.",
  "err.email": "Adresse e-mail invalide.",
  "err.fixed": "Les admins fixes ne peuvent pas être retirés.",
  "err.same": "Le départ et l’arrivée sont le même article."
 },
 "es": {
  "admin": "Admin",
  "adminTeaser": "Gestionar admins, cambiar la ruta del día.",
  "adminSub": "Aquí fijas la ruta del speedrun diario y gestionas los admins.",
  "dailyRoutes": "Ruta de hoy",
  "admins": "Admins",
  "emailPh": "Correo electrónico",
  "add": "Añadir",
  "save": "Guardar",
  "remove": "Quitar",
  "routeCustom": "fijada a mano",
  "routeAuto": "automática",
  "routeReset": "Volver a la ruta automática ({start} → {target})",
  "routeSaved": "Ruta del día guardada.",
  "adminFixed": "fijo",
  "adminRemoveAsk": "¿Quitar a {email} como admin?",
  "adminAdded": "{email} será admin en cuanto inicie sesión con esta dirección.",
  "err.forbidden": "Solo para admins.",
  "err.email": "Correo electrónico no válido.",
  "err.fixed": "Los admins fijos no se pueden quitar.",
  "err.same": "El inicio y la meta son el mismo artículo."
 },
 "it": {
  "admin": "Admin",
  "adminTeaser": "Gestire gli admin, cambiare il percorso del giorno.",
  "adminSub": "Qui imposti il percorso dello speedrun del giorno e gestisci gli admin.",
  "dailyRoutes": "Percorso di oggi",
  "admins": "Admin",
  "emailPh": "Indirizzo e-mail",
  "add": "Aggiungi",
  "save": "Salva",
  "remove": "Rimuovi",
  "routeCustom": "impostato a mano",
  "routeAuto": "automatico",
  "routeReset": "Torna al percorso automatico ({start} → {target})",
  "routeSaved": "Percorso del giorno salvato.",
  "adminFixed": "fisso",
  "adminRemoveAsk": "Rimuovere {email} dagli admin?",
  "adminAdded": "{email} sarà admin appena accede con questo indirizzo.",
  "err.forbidden": "Solo per admin.",
  "err.email": "Indirizzo e-mail non valido.",
  "err.fixed": "Gli admin fissi non si possono rimuovere.",
  "err.same": "Partenza e arrivo sono lo stesso articolo."
 },
 "nl": {
  "admin": "Admin",
  "adminTeaser": "Admins beheren, dagroute wijzigen.",
  "adminSub": "Hier stel je de route van de dagelijkse speedrun in en beheer je de admins.",
  "dailyRoutes": "Route van vandaag",
  "admins": "Admins",
  "emailPh": "E-mailadres",
  "add": "Toevoegen",
  "save": "Opslaan",
  "remove": "Verwijderen",
  "routeCustom": "handmatig ingesteld",
  "routeAuto": "automatisch",
  "routeReset": "Terug naar de automatische route ({start} → {target})",
  "routeSaved": "Dagroute opgeslagen.",
  "adminFixed": "vast",
  "adminRemoveAsk": "{email} als admin verwijderen?",
  "adminAdded": "{email} is admin zodra die met dit adres inlogt.",
  "err.forbidden": "Alleen voor admins.",
  "err.email": "Ongeldig e-mailadres.",
  "err.fixed": "Vaste admins kunnen niet worden verwijderd.",
  "err.same": "Start en doel zijn hetzelfde artikel."
 }
};
for (const l of Object.keys(ADMIN_T)) Object.assign(T[l], ADMIN_T[l]);
const ROUTE_T = {
 "de": {
  "routeAll": "Für alle Sprachen",
  "routeAllNote": "Gespeichert wird die englische Strecke „{start} → {target}“. Jede Sprache spielt die passenden Seiten ihrer Wikipedia.",
  "err.noEnglish": "„{title}“ hat keine englische Wikipedia-Seite. Die Tagesstrecke braucht Seiten, die es in allen Sprachen gibt."
 },
 "en": {
  "routeAll": "For all languages",
  "routeAllNote": "Stored as the English route “{start} → {target}”. Each language plays the matching pages of its own Wikipedia.",
  "err.noEnglish": "“{title}” has no English Wikipedia page. The daily route needs pages that exist in every language."
 },
 "fr": {
  "routeAll": "Pour toutes les langues",
  "routeAllNote": "Enregistré comme parcours anglais « {start} → {target} ». Chaque langue joue les pages correspondantes de sa Wikipédia.",
  "err.noEnglish": "« {title} » n’a pas de page Wikipédia en anglais. Le parcours du jour doit exister dans toutes les langues."
 },
 "es": {
  "routeAll": "Para todos los idiomas",
  "routeAllNote": "Se guarda como la ruta inglesa «{start} → {target}». Cada idioma juega las páginas equivalentes de su Wikipedia.",
  "err.noEnglish": "«{title}» no tiene página en la Wikipedia inglesa. La ruta del día necesita páginas que existan en todos los idiomas."
 },
 "it": {
  "routeAll": "Per tutte le lingue",
  "routeAllNote": "Salvato come percorso inglese «{start} → {target}». Ogni lingua gioca le pagine corrispondenti della sua Wikipedia.",
  "err.noEnglish": "«{title}» non ha una pagina su Wikipedia in inglese. Il percorso del giorno richiede pagine presenti in tutte le lingue."
 },
 "nl": {
  "routeAll": "Voor alle talen",
  "routeAllNote": "Opgeslagen als de Engelse route ‘{start} → {target}’. Elke taal speelt de bijbehorende pagina’s van de eigen Wikipedia.",
  "err.noEnglish": "‘{title}’ heeft geen Engelse Wikipedia-pagina. De dagroute heeft pagina’s nodig die in alle talen bestaan."
 }
};
for (const l of Object.keys(ROUTE_T)) Object.assign(T[l], ROUTE_T[l]);
const FIND_T = {"de":"Suche Strecke …","en":"Finding a route …","fr":"Recherche d’un parcours …","es":"Buscando ruta …","it":"Cerco un percorso …","nl":"Route zoeken …"};
for (const l of Object.keys(FIND_T)) T[l].findingRoute = FIND_T[l];
const CONTACT_T = {"de":"Kontakt","en":"Contact","fr":"Contact","es":"Contacto","it":"Contatto","nl":"Contact"};
for (const l of Object.keys(CONTACT_T)) T[l].contact = CONTACT_T[l];
const CHAT_T = {"de":["Nachricht … (Enter senden, Esc abbrechen)","Chat"],"en":["Message … (Enter to send, Esc to cancel)","chat"],"fr":["Message … (Entrée pour envoyer, Échap pour annuler)","chat"],"es":["Mensaje … (Intro para enviar, Esc para cancelar)","chat"],"it":["Messaggio … (Invio per inviare, Esc per annullare)","chat"],"nl":["Bericht … (Enter om te sturen, Esc om te annuleren)","chat"]};
const MODES_T = {"de":{"race":"Wettlauf","raceTeaser":"Vom Start zum Ziel, nur über Portale.","duo":"Mit Freunden","pickDaily":"gegen alle","pickSolo":"eigene Strecke","pickDuo":"bis 20 Spieler","modeDuo":"Wettlauf mit Freunden","duoNoteIn":"Einer erstellt einen Raum, die anderen treten mit dem Code bei. Bis zu 20 Spieler, kein Konto nötig.","duoNoteOut":"Mit Freunden braucht jeder ein Konto. Melde dich zuerst an.","lobbyAllHere":"{n} Spieler da. Du startest den Lauf, sobald alle bereit sind.","lobbyGiveCode":"Gib den Code {code} an deine Freunde weiter.","playersOf":"{n} von {max} Spielern","morePlayers":"und {n} weitere","err.full":"Der Raum ist voll (20 Spieler)."},"en":{"race":"Race","raceTeaser":"From start to goal, only through portals.","duo":"With friends","pickDaily":"against everyone","pickSolo":"own route","pickDuo":"up to 20 players","modeDuo":"Race with friends","duoNoteIn":"One person creates a room, the others join with the code. Up to 20 players, no account needed.","duoNoteOut":"Playing with friends needs an account for everyone. Sign in first.","lobbyAllHere":"{n} players here. Start the race when everyone is ready.","lobbyGiveCode":"Share the code {code} with your friends.","playersOf":"{n} of {max} players","morePlayers":"and {n} more","err.full":"The room is full (20 players)."},"fr":{"race":"Course","raceTeaser":"Du départ à l’arrivée, uniquement par les portails.","duo":"Entre amis","pickDaily":"contre tous","pickSolo":"parcours libre","pickDuo":"jusqu’à 20 joueurs","modeDuo":"Course entre amis","duoNoteIn":"Une personne crée une salle, les autres la rejoignent avec le code. Jusqu’à 20 joueurs, sans compte.","duoNoteOut":"Entre amis, chacun a besoin d’un compte. Connecte-toi d’abord.","lobbyAllHere":"{n} joueurs présents. Lance la course quand tout le monde est prêt.","lobbyGiveCode":"Donne le code {code} à tes amis.","playersOf":"{n} joueurs sur {max}","morePlayers":"et {n} autres","err.full":"La salle est pleine (20 joueurs)."},"es":{"race":"Carrera","raceTeaser":"De la salida a la meta, solo por portales.","duo":"Con amigos","pickDaily":"contra todos","pickSolo":"ruta propia","pickDuo":"hasta 20 jugadores","modeDuo":"Carrera con amigos","duoNoteIn":"Una persona crea una sala y los demás entran con el código. Hasta 20 jugadores, sin cuenta.","duoNoteOut":"Con amigos, todos necesitan una cuenta. Inicia sesión primero.","lobbyAllHere":"{n} jugadores aquí. Empieza la carrera cuando todos estén listos.","lobbyGiveCode":"Pasa el código {code} a tus amigos.","playersOf":"{n} de {max} jugadores","morePlayers":"y {n} más","err.full":"La sala está llena (20 jugadores)."},"it":{"race":"Gara","raceTeaser":"Dalla partenza all’arrivo, solo attraverso i portali.","duo":"Con amici","pickDaily":"contro tutti","pickSolo":"percorso tuo","pickDuo":"fino a 20 giocatori","modeDuo":"Gara con amici","duoNoteIn":"Uno crea una stanza, gli altri entrano con il codice. Fino a 20 giocatori, senza account.","duoNoteOut":"Con amici serve un account per tutti. Accedi prima.","lobbyAllHere":"{n} giocatori presenti. Avvia la gara quando tutti sono pronti.","lobbyGiveCode":"Condividi il codice {code} con i tuoi amici.","playersOf":"{n} di {max} giocatori","morePlayers":"e altri {n}","err.full":"La stanza è piena (20 giocatori)."},"nl":{"race":"Wedstrijd","raceTeaser":"Van start naar doel, alleen via portalen.","duo":"Met vrienden","pickDaily":"tegen iedereen","pickSolo":"eigen route","pickDuo":"tot 20 spelers","modeDuo":"Wedstrijd met vrienden","duoNoteIn":"Eén persoon maakt een kamer, de anderen doen mee met de code. Tot 20 spelers, geen account nodig.","duoNoteOut":"Met vrienden heeft iedereen een account nodig. Log eerst in.","lobbyAllHere":"{n} spelers aanwezig. Start de wedstrijd zodra iedereen klaar is.","lobbyGiveCode":"Geef de code {code} aan je vrienden.","playersOf":"{n} van {max} spelers","morePlayers":"en nog {n}","err.full":"De kamer is vol (20 spelers)."}};
for (const l of Object.keys(MODES_T)) Object.assign(T[l], MODES_T[l]);
const PLACE_T = {"de":"Platz {rank} von {total}. Gewonnen hat {name}.","en":"Place {rank} of {total}. {name} won.","fr":"Place {rank} sur {total}. {name} a gagné.","es":"Puesto {rank} de {total}. Ganó {name}.","it":"Posto {rank} su {total}. Ha vinto {name}.","nl":"Plaats {rank} van {total}. {name} heeft gewonnen."};
const CODE_T = {"de":{"copyCode":"Code kopieren","showCode":"Code zeigen","hideCode":"Code verbergen","codeCopied":"Code kopiert.","lobbyGiveCode":"Klick auf den Code, um ihn zu kopieren, und schick ihn deinen Freunden."},"en":{"copyCode":"Copy code","showCode":"Show code","hideCode":"Hide code","codeCopied":"Code copied.","lobbyGiveCode":"Click the code to copy it and send it to your friends."},"fr":{"copyCode":"Copier le code","showCode":"Afficher le code","hideCode":"Masquer le code","codeCopied":"Code copié.","lobbyGiveCode":"Clique sur le code pour le copier et envoie-le à tes amis."},"es":{"copyCode":"Copiar código","showCode":"Mostrar código","hideCode":"Ocultar código","codeCopied":"Código copiado.","lobbyGiveCode":"Haz clic en el código para copiarlo y envíalo a tus amigos."},"it":{"copyCode":"Copia codice","showCode":"Mostra codice","hideCode":"Nascondi codice","codeCopied":"Codice copiato.","lobbyGiveCode":"Clicca sul codice per copiarlo e mandalo ai tuoi amici."},"nl":{"copyCode":"Code kopiëren","showCode":"Code tonen","hideCode":"Code verbergen","codeCopied":"Code gekopieerd.","lobbyGiveCode":"Klik op de code om hem te kopiëren en stuur hem naar je vrienden."}};
for (const l of Object.keys(CODE_T)) Object.assign(T[l], CODE_T[l]);
for (const l of Object.keys(PLACE_T)) T[l].duoPlace = PLACE_T[l];
for (const l of Object.keys(CHAT_T)) { T[l].chatPh = CHAT_T[l][0]; T[l].kChat = CHAT_T[l][1]; }

for (const [lang, text] of Object.entries({
  de: 'Kontoeinstellungen', en: 'Account settings', fr: 'Paramètres du compte',
  es: 'Ajustes de cuenta', it: 'Impostazioni account', nl: 'Accountinstellingen'
})) T[lang].accountSettings = text;

for (const [lang, [privacyPrompt, showDetails]] of Object.entries({
  de: ['Kontodaten wirklich öffnen? Deine E-Mail-Adresse und weitere persönliche Daten werden sichtbar.', 'Daten anzeigen'],
  en: ['Open account details? Your email address and other personal information will be visible.', 'Show details'],
  fr: ['Afficher les détails du compte ? Votre adresse e-mail et vos données personnelles seront visibles.', 'Afficher les données'],
  es: ['¿Mostrar los datos de la cuenta? Tu correo y otros datos personales serán visibles.', 'Mostrar datos'],
  it: ['Aprire i dati del tuo account? Il tuo indirizzo e-mail e altri dati personali saranno visibili.', 'Mostra dati'],
  nl: ['Accountgegevens openen? Je e-mailadres en andere persoonlijke gegevens worden zichtbaar.', 'Gegevens tonen']
})) Object.assign(T[lang], { privacyPrompt, showDetails });

export const LANGS = Object.keys(T);
const LOCALES = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES', it: 'it-IT', nl: 'nl-NL' };

function initialLang() {
  const saved = localStorage.getItem('wikiseum.lang');
  if (saved && T[saved]) return saved;
  const nav = (navigator.language || 'de').slice(0, 2).toLowerCase();
  return T[nav] ? nav : 'de';
}
let current = initialLang();
const listeners = [];

export const getLang = () => current;
export const locale = () => LOCALES[current] || 'de-DE';

export function t(key, vars) {
  let s = T[current]?.[key] ?? T.de[key] ?? key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (m, k) => (vars[k] ?? m));
  return s;
}
export const portalsText = (n) => t(n === 1 ? 'portals1' : 'portalsN', { n });

// Statische Texte im HTML setzen
export function applyStatic(root = document) {
  document.documentElement.lang = current;
  document.title = t('title');
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}

export function setLang(lang) {
  if (!T[lang] || lang === current) return;
  current = lang;
  localStorage.setItem('wikiseum.lang', lang);
  applyStatic();
  for (const f of listeners) f(lang);
}
export const onLangChange = (f) => listeners.push(f);

// Jugendschutz
const SAFE_T = {
  de: { blockedArticle: '„{title}“ ist im Wikiseum ausgeblendet.' },
  en: { blockedArticle: '“{title}” is hidden in the Wikiseum.' },
  fr: { blockedArticle: '« {title} » est masqué dans le Wikiseum.' },
  es: { blockedArticle: '«{title}» está oculto en el Wikiseum.' },
  it: { blockedArticle: '«{title}» è nascosto nel Wikiseum.' },
  nl: { blockedArticle: '“{title}” is verborgen in het Wikiseum.' },
};
for (const l of Object.keys(SAFE_T)) Object.assign(T[l], SAFE_T[l]);

// Grundriss im Wettlauf
const TP_T = {
  de: { noTeleport: 'Im Wettlauf kannst du nicht über den Grundriss springen.' },
  en: { noTeleport: 'You can’t jump via the floor plan during a race.' },
  fr: { noTeleport: 'Pendant une course, impossible de sauter via le plan.' },
  es: { noTeleport: 'Durante una carrera no puedes saltar con el plano.' },
  it: { noTeleport: 'Durante una gara non puoi saltare con la pianta.' },
  nl: { noTeleport: 'Tijdens een race kun je niet via de plattegrond springen.' },
};
for (const l of Object.keys(TP_T)) Object.assign(T[l], TP_T[l]);

// Einführung, Speicher-Hinweis, Datenschutz
const INTRO_T = {
  de: {
    introStep: '{n}/{of}', introNext: 'Weiter', introSkip: 'Überspringen', introDone: 'Los', introSearchT: 'Such ein Thema', introSearch: 'Jeder Wikipedia-Artikel ist ein Museum, durch das du laufen kannst.', introRaceT: 'Wettlauf', introRace: 'Komm nur über Portale zum Ziel. Wer schneller ist, gewinnt.', introMoreT: 'Erfolge', introMore: 'Manche Räume sind versteckt. Findest du sie?',
    cookieText: 'Wikiseum speichert nur, was die Seite zum Funktionieren braucht (z. B. Name, Sprache, Erfolge) und beim Anmelden ein Login-Cookie. Kein Tracking, keine Werbung.',
    cookieOk: 'Speichern erlauben', cookieNo: 'Ablehnen', privacy: 'Datenschutz',
  },
  en: {
    introStep: '{n}/{of}', introNext: 'Next', introSkip: 'Skip', introDone: 'Go', introSearchT: 'Search a topic', introSearch: 'Every Wikipedia article is a museum you can walk through.', introRaceT: 'Race', introRace: 'Reach the goal using only portals. Fastest wins.', introMoreT: 'Achievements', introMore: 'Some rooms are hidden. Can you find them?',
    cookieText: 'Wikiseum only stores what the site needs to work (e.g. name, language, achievements) and a login cookie when you sign in. No tracking, no ads.',
    cookieOk: 'Allow storage', cookieNo: 'Decline', privacy: 'Privacy',
  },
  fr: {
    introStep: '{n}/{of}', introNext: 'Suivant', introSkip: 'Passer', introDone: 'C’est parti', introSearchT: 'Cherche un sujet', introSearch: 'Chaque article de Wikipédia est un musée à visiter.', introRaceT: 'Course', introRace: 'Atteins le but seulement par les portails. Le plus rapide gagne.', introMoreT: 'Succès', introMore: 'Certaines salles sont cachées. Tu les trouves ?',
    cookieText: 'Wikiseum n’enregistre que ce dont le site a besoin (nom, langue, succès) et un cookie de connexion si tu te connectes. Pas de suivi, pas de publicité.',
    cookieOk: 'Autoriser', cookieNo: 'Refuser', privacy: 'Confidentialité',
  },
  es: {
    introStep: '{n}/{of}', introNext: 'Siguiente', introSkip: 'Saltar', introDone: 'Vamos', introSearchT: 'Busca un tema', introSearch: 'Cada artículo de Wikipedia es un museo que puedes recorrer.', introRaceT: 'Carrera', introRace: 'Llega a la meta solo por portales. Gana el más rápido.', introMoreT: 'Logros', introMore: 'Algunas salas están escondidas. ¿Las encuentras?',
    cookieText: 'Wikiseum solo guarda lo que la página necesita (nombre, idioma, logros) y una cookie de sesión al iniciar sesión. Sin rastreo ni publicidad.',
    cookieOk: 'Permitir', cookieNo: 'Rechazar', privacy: 'Privacidad',
  },
  it: {
    introStep: '{n}/{of}', introNext: 'Avanti', introSkip: 'Salta', introDone: 'Via', introSearchT: 'Cerca un argomento', introSearch: 'Ogni voce di Wikipedia è un museo da visitare.', introRaceT: 'Gara', introRace: 'Arriva alla meta solo con i portali. Vince il più veloce.', introMoreT: 'Obiettivi', introMore: 'Alcune sale sono nascoste. Le trovi?',
    cookieText: 'Wikiseum salva solo ciò che serve al sito (nome, lingua, obiettivi) e un cookie di accesso se accedi. Niente tracciamento, niente pubblicità.',
    cookieOk: 'Consenti', cookieNo: 'Rifiuta', privacy: 'Privacy',
  },
  nl: {
    introStep: '{n}/{of}', introNext: 'Verder', introSkip: 'Overslaan', introDone: 'Start', introSearchT: 'Zoek een onderwerp', introSearch: 'Elk Wikipedia-artikel is een museum waar je doorheen loopt.', introRaceT: 'Race', introRace: 'Kom alleen via portalen bij het doel. De snelste wint.', introMoreT: 'Prestaties', introMore: 'Sommige zalen zijn verborgen. Vind jij ze?',
    cookieText: 'Wikiseum bewaart alleen wat de site nodig heeft (naam, taal, prestaties) en een inlogcookie als je inlogt. Geen tracking, geen reclame.',
    cookieOk: 'Toestaan', cookieNo: 'Weigeren', privacy: 'Privacy',
  },
};
for (const l of Object.keys(INTRO_T)) Object.assign(T[l], INTRO_T[l]);

// Zuschauen
const SPEC_T = {
  de: { youAreHere: "Du bist hier", specKeys: "← → wechseln · F Kamera · X beenden", routeRandom: "Neu auswürfeln", routeRolling: "Neue Strecke wird gesucht … das dauert einen Moment.", 'err.noRoute': "Keine Strecke gefunden. Bitte noch einmal versuchen.", specPrev: 'Vorheriger', specNext: 'Nächster', watchTitle: 'Den anderen zuschauen', specWatching: 'Du schaust zu', specFollow: 'Fokus', specFree: 'Frei', specStop: 'Beenden',
    specUnknown: 'unterwegs', specDone: '{name} ist im Ziel.', specLeft: '{name} hat aufgegeben.' },
  en: { youAreHere: "You are here", specKeys: "← → switch · F camera · X stop", routeRandom: "Roll a new route", routeRolling: "Looking for a new route … this takes a moment.", 'err.noRoute': "No route found. Please try again.", specPrev: 'Previous', specNext: 'Next', watchTitle: 'Watch the others', specWatching: 'Watching', specFollow: 'Focus', specFree: 'Free', specStop: 'Stop',
    specUnknown: 'on the way', specDone: '{name} reached the goal.', specLeft: '{name} gave up.' },
  fr: { youAreHere: "Tu es ici", specKeys: "← → changer · F caméra · X arrêter", routeRandom: "Tirer un nouveau parcours", routeRolling: "Recherche d’un nouveau parcours … ça prend un instant.", 'err.noRoute': "Aucun parcours trouvé. Réessaie.", specPrev: 'Précédent', specNext: 'Suivant', watchTitle: 'Regarder les autres', specWatching: 'Tu regardes', specFollow: 'Focus', specFree: 'Libre', specStop: 'Arrêter',
    specUnknown: 'en route', specDone: '{name} est arrivé.', specLeft: '{name} a abandonné.' },
  es: { youAreHere: "Estás aquí", specKeys: "← → cambiar · F cámara · X salir", routeRandom: "Sortear otra ruta", routeRolling: "Buscando una ruta nueva … tarda un momento.", 'err.noRoute': "No se encontró ninguna ruta. Inténtalo otra vez.", specPrev: 'Anterior', specNext: 'Siguiente', watchTitle: 'Ver a los demás', specWatching: 'Estás viendo', specFollow: 'Enfoque', specFree: 'Libre', specStop: 'Terminar',
    specUnknown: 'en camino', specDone: '{name} ha llegado a la meta.', specLeft: '{name} se ha rendido.' },
  it: { youAreHere: "Sei qui", specKeys: "← → cambia · F camera · X esci", routeRandom: "Sorteggia un percorso", routeRolling: "Cerco un nuovo percorso … ci vuole un attimo.", 'err.noRoute': "Nessun percorso trovato. Riprova.", specPrev: 'Precedente', specNext: 'Successivo', watchTitle: 'Guarda gli altri', specWatching: 'Stai guardando', specFollow: 'Focus', specFree: 'Libera', specStop: 'Esci',
    specUnknown: 'in viaggio', specDone: '{name} è arrivato.', specLeft: '{name} ha abbandonato.' },
  nl: { youAreHere: "Je bent hier", specKeys: "← → wisselen · F camera · X stoppen", routeRandom: "Nieuwe route loten", routeRolling: "Nieuwe route zoeken … dit duurt even.", 'err.noRoute': "Geen route gevonden. Probeer het opnieuw.", specPrev: 'Vorige', specNext: 'Volgende', watchTitle: 'Kijk bij de anderen', specWatching: 'Je kijkt naar', specFollow: 'Focus', specFree: 'Vrij', specStop: 'Stoppen',
    specUnknown: 'onderweg', specDone: '{name} is bij het doel.', specLeft: '{name} heeft opgegeven.' },
};
for (const l of Object.keys(SPEC_T)) Object.assign(T[l], SPEC_T[l]);

// Museumsradio
const RADIO_T = {
  "de": {
    "radio": "Radio",
    "radioOn": "Radio an",
    "radioOff": "Radio aus",
    "radioSkip": "Nächstes Stück",
    "radioNow": "Radio: {name}",
    "kRadio": "Sender wechseln",
    "radio.lichthof": "Streicher und Harfe, hell",
    "radio.nachtwache": "dunkle Flächen, sehr langsam",
    "radio.fussnote": "Jazz-Trio mit Saxofon",
    "radio.depot": "elektronisch, treibend",
    "radio.tutti": "großes Orchester, episch",
    "radio.werkstatt": "Marimba und Akkordeon, verspielt"
  },
  "en": {
    "radio": "Radio",
    "radioOn": "Radio on",
    "radioOff": "Radio off",
    "radioSkip": "Next track",
    "radioNow": "Radio: {name}",
    "kRadio": "switch station",
    "radio.lichthof": "strings and harp, bright",
    "radio.nachtwache": "dark pads, very slow",
    "radio.fussnote": "jazz trio with sax",
    "radio.depot": "electronic, driving",
    "radio.tutti": "full orchestra, epic",
    "radio.werkstatt": "marimba and accordion, playful"
  },
  "fr": {
    "radio": "Radio",
    "radioOn": "Radio allumée",
    "radioOff": "Radio éteinte",
    "radioSkip": "Morceau suivant",
    "radioNow": "Radio : {name}",
    "kRadio": "changer de station",
    "radio.lichthof": "cordes et harpe, clair",
    "radio.nachtwache": "nappes sombres, très lent",
    "radio.fussnote": "trio jazz au saxophone",
    "radio.depot": "électronique, entraînant",
    "radio.tutti": "grand orchestre, épique",
    "radio.werkstatt": "marimba et accordéon, joueur"
  },
  "es": {
    "radio": "Radio",
    "radioOn": "Radio encendida",
    "radioOff": "Radio apagada",
    "radioSkip": "Siguiente pieza",
    "radioNow": "Radio: {name}",
    "kRadio": "cambiar emisora",
    "radio.lichthof": "cuerdas y arpa, luminoso",
    "radio.nachtwache": "capas oscuras, muy lento",
    "radio.fussnote": "trío de jazz con saxo",
    "radio.depot": "electrónico, marchoso",
    "radio.tutti": "gran orquesta, épico",
    "radio.werkstatt": "marimba y acordeón, juguetón"
  },
  "it": {
    "radio": "Radio",
    "radioOn": "Radio accesa",
    "radioOff": "Radio spenta",
    "radioSkip": "Brano successivo",
    "radioNow": "Radio: {name}",
    "kRadio": "cambia stazione",
    "radio.lichthof": "archi e arpa, luminoso",
    "radio.nachtwache": "tappeti scuri, molto lento",
    "radio.fussnote": "trio jazz con sax",
    "radio.depot": "elettronico, incalzante",
    "radio.tutti": "grande orchestra, epico",
    "radio.werkstatt": "marimba e fisarmonica, giocoso"
  },
  "nl": {
    "radio": "Radio",
    "radioOn": "Radio aan",
    "radioOff": "Radio uit",
    "radioSkip": "Volgend nummer",
    "radioNow": "Radio: {name}",
    "kRadio": "zender wisselen",
    "radio.lichthof": "strijkers en harp, licht",
    "radio.nachtwache": "donkere vlakken, heel traag",
    "radio.fussnote": "jazztrio met sax",
    "radio.depot": "elektronisch, stuwend",
    "radio.tutti": "groot orkest, episch",
    "radio.werkstatt": "marimba en accordeon, speels"
  }
};
for (const l of Object.keys(RADIO_T)) Object.assign(T[l], RADIO_T[l]);

// Radio-Bedienung
const RADIO2_T = {
  de: { radioQuieter: "Leiser", radioLouder: "Lauter", radioPause: "Pause", radioPrev: "Sender zurück", radioNext: "Sender vor" },
  en: { radioQuieter: "Quieter", radioLouder: "Louder", radioPause: "Pause", radioPrev: "Previous station", radioNext: "Next station" },
  fr: { radioQuieter: "Moins fort", radioLouder: "Plus fort", radioPause: "Pause", radioPrev: "Station précédente", radioNext: "Station suivante" },
  es: { radioQuieter: "Más bajo", radioLouder: "Más alto", radioPause: "Pausa", radioPrev: "Emisora anterior", radioNext: "Emisora siguiente" },
  it: { radioQuieter: "Più piano", radioLouder: "Più forte", radioPause: "Pausa", radioPrev: "Stazione precedente", radioNext: "Stazione successiva" },
  nl: { radioQuieter: "Zachter", radioLouder: "Harder", radioPause: "Pauze", radioPrev: "Vorige zender", radioNext: "Volgende zender" },
};
for (const l of Object.keys(RADIO2_T)) Object.assign(T[l], RADIO2_T[l]);

const RADIO3_T = {
  de: { radioPlays: "läuft", radioPaused: "Pause", radioCollapse: "Einklappen" },
  en: { radioPlays: "playing", radioPaused: "paused", radioCollapse: "Collapse" },
  fr: { radioPlays: "en cours", radioPaused: "en pause", radioCollapse: "Replier" },
  es: { radioPlays: "sonando", radioPaused: "en pausa", radioCollapse: "Plegar" },
  it: { radioPlays: "in riproduzione", radioPaused: "in pausa", radioCollapse: "Richiudi" },
  nl: { radioPlays: "speelt", radioPaused: "gepauzeerd", radioCollapse: "Inklappen" },
};
for (const l of Object.keys(RADIO3_T)) Object.assign(T[l], RADIO3_T[l]);

const RADIO4_T = {"de":{"radioExpand":"Radio öffnen"},"en":{"radioExpand":"Open radio"},"fr":{"radioExpand":"Ouvrir la radio"},"es":{"radioExpand":"Abrir la radio"},"it":{"radioExpand":"Apri la radio"},"nl":{"radioExpand":"Radio openen"}};
for (const l of Object.keys(RADIO4_T)) Object.assign(T[l], RADIO4_T[l]);
