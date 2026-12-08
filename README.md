<p align="center">
  <img src="public/icon.png" alt="Hausbuch Icon" width="128" height="128" />
</p>

# Hausbuch (Framework)

Ein ruhiges, deutschsprachiges, komplett offline-fähiges Web-Handbuch für Schritt-für-Schritt-Anleitungen und eine Notfallkette – ohne Login, direkt aus Markdown-Dateien & YAML gespeist und per Docker + Git-Webhook in ~1 Sekunde aktualisierbar.

> **Hinweis:** Dieses Repository enthält ausschließlich das allgemeine Framework ohne persönliche Inhalte. Eigene Anleitungen, Screenshots und die `notfallkette.yaml` werden in einem separaten privaten Inhalts-Repository (oder gemounteten `content/`-Ordner) gepflegt.

## Features

- **100 % Deutsch & auf maximale Einfachheit optimiert**: Live-Suche, Kategorien, große Schrift, ruhiges Design, keine externen CDNs.
- **Interaktive Schritt-für-Schritt-Ansicht**: Jede `##`-Überschrift wird automatisch eine abhakbare Schritt-Karte inkl. Fortschrittsbalken, **Einzelschritt-Fokusmodus** und **Lightbox-Zoom** für Screenshots.
- **Notfallkette (`notfallkette.yaml`)**: Sofort-Notrufe (`tel:`), priorisierte Kontaktkette, Sofort-Checklisten, Hausdaten zum Kopieren und Druckansicht („Notfallblatt drucken“).
- **Offline-PWA & Auto-Sync**: Beim Öffnen im Browser werden automatisch alle Anleitungen, Screenshots und die Notfallkette für den Offline-Notfall (z. B. Router-/Internetausfall) zwischengespeichert.
- **Integrierter Bearbeiten-Modus**: Unauffällig im Footer umschaltbar – inkl. Markdown-Vorschau, Drag & Drop und `Strg+V`-Screenshot-Einfügen aus der Zwischenablage.
- **Sofort-Update per Gitea/GitHub Webhook (`POST /api/webhook/gitea`)**: Zieht Änderungen aus einem privaten Inhalts-Repository in ~1 Sekunde per `--no-recurse-submodules` ohne Container-Neustart.

## Schnellstart (Lokal)

```bash
npm install
CONTENT_DIR=./mein-content npm start
```

## Docker-Nutzung

```yaml
services:
  hausbuch:
    image: ghcr.io/finalfactory/hausbuch:latest
    ports:
      - "8080:3000"
    environment:
      TZ: Europe/Berlin
      # Option A: Privates Git-Repo per Webhook in ~1 Sekunde synchronisieren
      # GIT_REPO_URL: https://git.example.com/user/hausbuch-content.git
      # GIT_TOKEN: <read-only-token>
      # GIT_BRANCH: main
      # GIT_CONTENT_SUBPATH: content
      # WEBHOOK_SECRET: <geheimes-webhook-secret>
    volumes:
      # Option B: Lokalen Inhaltsordner direkt mounten
      - ./content:/app/content
```

## Inhaltsstruktur (`content/`)

```text
content/
├── notfallkette.yaml
└── anleitungen/
    └── beispiel-anleitung/
        ├── index.md
        └── screenshot1.png
```

Unterstützte Callouts in Markdown: `> [!TIPP]`, `> [!HINWEIS]`, `> [!WICHTIG]`, `> [!ACHTUNG]`.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
