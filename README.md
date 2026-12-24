# Wikiseum – ein begehbares 3D-Museum aus Wikipedia

## Starten
Doppelklick auf `start.bat` (oder `node server.js`) und dann http://localhost:8080 öffnen.
Ein Server ist nötig, weil Browser JavaScript-Module nicht direkt von `file://` laden.
Du kannst den Ordner aber auch auf jeden statischen Webspace laden (GitHub Pages, Netlify, Vercel …), denn es gibt kein Backend.

## Wie es funktioniert
- **Daten:** Die offene MediaWiki-API (`action=parse`) liefert den Artikel. Man braucht keinen Schlüssel.
  `js/wiki.js` zerlegt ihn in Abschnitte, Absätze, Bilder, Links und einen Steckbrief.
- **Grundriss:** In `js/layout.js` wird jeder Artikel zu einem eigenen Flügel auf einem 12-m-Raster. Dazu gehören:
  - die Eingangshalle (Einleitung, Steckbrief, Stele),
  - ein Raum pro Abschnitt (Unterabschnitte hängen an ihrem Oberabschnitt),
  - zufällige Gänge, Rundwege und eine „Galerie der Verbindungen“ für weitere Links.
  Der Zufall kommt aus einem festen Seed plus Sprache und Titel. Damit ist jeder Flügel für alle Besucher immer gleich aufgebaut.
- **3D:** `js/world.js` baut die Räume mit Three.js. Exponate sind Texttafeln, gerahmte Bilder und Türen zu verlinkten Artikeln.
- **Verlinkt:** Jede blaue Tür öffnet den Flügel des verlinkten Artikels. „Zurück“ bringt dich in den vorigen Flügel.
  Die URL (`#de/Eiffelturm`) kann man teilen.

## 3D-Modelle (Blender)
Die Modelle in `models/` (Portal, Bank, Sockel, Strahler, Pflanze) erzeugt das Skript `blender/build_models.py`.
Neu bauen:
```
blender-launcher --background --factory-startup --python blender/build_models.py
```
Dabei entsteht auch ein Vorschaubild `models/_preview.png`.

## Steuerung
WASD/Pfeiltasten zum Gehen · Maus zum Schauen · Klick zum Ansehen/Tür öffnen · Shift zum Rennen · M für die Karte (Klick auf einen Raum = dorthin gehen) · Esc gibt die Maus frei.
Auf dem Handy: links ziehen zum Gehen, rechts ziehen zum Schauen, tippen zum Ansehen.

Inhalte: Wikipedia (CC BY-SA 4.0), Bilder: Wikimedia Commons (jeweilige Lizenz, auf der Bildseite verlinkt).

## Mehrspieler

Besucher im selben Flügel (gleicher Artikel, gleiche Sprache) sehen sich gegenseitig als animierte Figuren mit Namen. Den Namen stellt man auf der Startseite ein.

- **Leertaste**: springen. Andere Besucher haben eine Hitbox, man läuft nicht durch sie hindurch.
- Tasten **1–6**: winken, Daumen hoch, tanzen, springen, nicken, Kopf schütteln (die anderen sehen es).
- Figur: „RobotExpressive“ von Tomás Laulhé (Quaternius), CC0 1.0, geladen aus dem three.js-Repository. Jeder Besucher bekommt eine eigene Farbe.
- Server: `lib/hub.js` (WebSocket). Lokal läuft er in `server.js`, auf Vercel als Function `api/ws.js`.
- Auf Vercel laufen mehrere Instanzen. Damit sich alle sicher sehen, eine Redis-Datenbank aus dem Vercel Marketplace verbinden (setzt `REDIS_URL`). Ohne Redis sehen sich nur Besucher, die auf derselben Instanz gelandet sind.

## Radio

Die Musik stammt aus der eigenen MusicEngine (C:/Users/hanne/Cpp/MusicEngine) und ist damit frei zum Streamen.
Sechs Sender mit je drei Stücken liegen als `audio/<sender>-<n>.m4a` im Projekt.

Neue Stücke erzeugen:

1. Renderer bauen: `cmake --build build --config Release --target MusicRender` (im MusicEngine-Ordner)
2. `MusicRender.exe --out song.wav --seed 42 --len 150 --mel Saxofon --chord E-Piano --bass Kontrabass --drums 6 --swing 0.6`
   (`--help` zeigt alle Regler, `--instruments` alle Instrumente)
3. Umwandeln: `ffmpeg -i song.wav -af loudnorm=I=-19:TP=-1.5:LRA=11 -c:a aac -b:a 96k audio/sender-1.m4a`

Die Sender stehen in `js/radio.js`; dort sagt `n`, wie viele Stücke ein Sender hat.
Bedienung: Pausenmenü oder Startmenü, Taste R wechselt den Sender.

## Spielmodi

- **Wettlauf:** Start und Ziel eingeben, dann nur über Portale und Links zum Ziel. Gezählt werden Zeit und Portale (auch das Zurück-Portal zählt als Schritt).
  - **Allein:** ohne Konto.
  - **Zu zweit:** beide angemeldet. Einer erstellt einen Raum, der andere tritt mit dem 5-stelligen Code bei. Der Gastgeber startet, beide sehen den Fortschritt des anderen.
- **Tages-Speedrun:** jeden Tag (deutsche Zeit) eine Strecke für alle, aus [lib/daily.js](lib/daily.js). Nur angemeldet. Der Server misst die Zeit, prüft jeden Schritt bei Wikipedia ([lib/wikicheck.js](lib/wikicheck.js)) und trägt die beste Zeit pro Person in die Bestenliste ein ([api/game.js](api/game.js)). Sortiert wird nach Zeit, bei Gleichstand nach Portalen.
- Die Bestenliste braucht Redis (`REDIS_URL`) für dauerhafte Speicherung. Ohne Redis liegt sie nur im Arbeitsspeicher (lokal zum Testen).

## Admins

Feste Admins stehen in der Umgebungsvariable `ADMIN_EMAILS` (kommagetrennt, in Vercel und lokal in `.env.local`).
Wer mit einer dieser bestätigten E-Mail-Adressen angemeldet ist, sieht im Startmenü den Punkt „Admin“:
Dort lässt sich die Strecke des Tages-Speedruns ändern, und weitere Admins werden hinzugefügt oder entfernt (gespeichert in Redis).
Admins tragen einen goldenen Stern am Namen: über der Figur, in der Bestenliste und in der Wettlauf-Lobby.
