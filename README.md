<div align="center">

<img src="public/icon.png" alt="Hausbuch Icon" width="128" height="128" />

# Hausbuch

**A calm, offline-ready, login-free web manual for step-by-step home guides and an emergency chain.**

[![Docker Image](https://img.shields.io/github/actions/workflow/status/FinalFactory/Hausbuch/docker-publish.yml?branch=main&style=flat-square&label=Docker)](https://github.com/FinalFactory/Hausbuch/actions/workflows/docker-publish.yml)
[![GHCR](https://img.shields.io/badge/ghcr.io-finalfactory%2Fhausbuch-1F5C4D?style=flat-square&logo=docker&logoColor=white)](https://github.com/FinalFactory/Hausbuch/pkgs/container/hausbuch)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](LICENSE)
[![Ko-fi](https://img.shields.io/badge/Support-Ko--fi-FF5E5B?style=flat-square&logo=ko-fi&logoColor=white)](https://ko-fi.com/finalfactory)

[Features](#features) · [Hosting](#hosting) · [Edit Mode & Git Push](#edit-mode--git-auto-push) · [Configuration](#environment-variables) · [Content Format](#content-structure)

</div>

---

> **Note:** This repository contains only the open-source application framework — zero personal data. Keep your household guides, photos/screenshots, and emergency phone numbers in your own private Git repository (synced via webhook) or a local mounted `content/` folder.

## Features

- **Calm, distraction-free UX (no login):** Designed for stressed moments when the Wi-Fi, heating, breaker, or TV acts up. Live search, category pills, large legible typography, zero external CDNs.
- **Light & Dark Mode:** Follows your OS theme automatically with a manual header toggle (`🌙` / `☀️`) persisted per browser. Always prints cleanly on white paper.
- **English by default (+ German built in):** Defaults to English (`APP_LANG=en`); set `APP_LANG=de` for a 100% German UI. Both English (`guides/`, `emergency.yaml`) and German (`anleitungen/`, `notfallkette.yaml`) content conventions work out of the box.
- **Interactive step-by-step guides:** Every `##` heading in Markdown automatically becomes a checkable step card with a progress bar, **Single-Step Focus Mode**, and **Lightbox zoom** for screenshots.
- **Emergency Chain (`emergency.yaml` / `notfallkette.yaml`):** Tap-to-call hotlines (`tel:`), prioritized contact chain, quick-action checklists with locations, one-click copyable household data, and a clean print view.
- **True Offline PWA:** Opening the page automatically caches all guides, screenshots, and the emergency chain into the browser so everything keeps working during an internet or router outage.
- **Built-in Edit Mode with Screenshot Paste:** Quietly toggled in the footer — live Markdown preview, drag & drop or `Ctrl+V` clipboard screenshot upload, YAML emergency editor, and optional **Git Auto-Push** back to your private repo.
- **~1-second Git Webhook Sync:** Push a new guide or update from your editor/AI assistant to Gitea or GitHub and the running container pulls it cleanly via `POST /api/webhook/gitea` with zero restart.

---

## Hosting

Pre-built multi-arch images (`linux/amd64` + `linux/arm64`) are published to:

```text
ghcr.io/finalfactory/hausbuch:latest
```

### 1. Docker Compose (Linux / NAS / Raspberry Pi)

**Option A — Sync from a private Git repo (recommended):**

```yaml
services:
  hausbuch:
    image: ghcr.io/finalfactory/hausbuch:latest
    container_name: hausbuch
    restart: unless-stopped
    ports:
      - "${HAUSBUCH_PORT:-8080}:3000"
    environment:
      APP_LANG: en # or "de" for German UI
      TZ: Europe/Berlin
      GIT_REPO_URL: https://git.example.com/you/hausbuch-content.git
      GIT_BRANCH: main
      GIT_CONTENT_SUBPATH: content
      GIT_TOKEN: ${GIT_TOKEN}
      GIT_AUTO_PUSH: "false" # set to "true" to push Web UI edits back to Git
      WEBHOOK_SECRET: ${WEBHOOK_SECRET}
    volumes:
      - hausbuch_repo:/app/repo-sync

volumes:
  hausbuch_repo:
```

**Option B — Mount a local `content/` folder (no Git required):**

```yaml
services:
  hausbuch:
    image: ghcr.io/finalfactory/hausbuch:latest
    container_name: hausbuch
    restart: unless-stopped
    ports:
      - "8080:3000"
    environment:
      APP_LANG: en
    volumes:
      - ./content:/app/content
```

### 2. Docker Swarm / Portainer Stack

```yaml
services:
  hausbuch:
    image: ghcr.io/finalfactory/hausbuch:latest
    ports:
      - "8080:3000"
    environment:
      APP_LANG: en
      TZ: Europe/Berlin
      GIT_REPO_URL: https://git.example.com/you/hausbuch-content.git
      GIT_BRANCH: main
      GIT_CONTENT_SUBPATH: content
      GIT_TOKEN: ${GIT_TOKEN}
      GIT_AUTO_PUSH: "false"
      WEBHOOK_SECRET: ${WEBHOOK_SECRET}
    volumes:
      - hausbuch_repo:/app/repo-sync
    deploy:
      replicas: 1
      restart_policy:
        condition: on-failure
      update_config:
        order: start-first

volumes:
  hausbuch_repo:
```

### 3. Unraid (Compose Manager)

```yaml
services:
  hausbuch:
    image: ghcr.io/finalfactory/hausbuch:latest
    container_name: hausbuch
    restart: unless-stopped
    ports:
      - "${HAUSBUCH_PORT:-8080}:3000"
    environment:
      - APP_LANG=en
      - TZ=Europe/Berlin
      - GIT_REPO_URL=https://git.example.com/you/hausbuch-content.git
      - GIT_BRANCH=main
      - GIT_CONTENT_SUBPATH=content
      - GIT_TOKEN=${GIT_TOKEN}
      - GIT_AUTO_PUSH=${GIT_AUTO_PUSH:-false}
      - WEBHOOK_SECRET=${WEBHOOK_SECRET}
    volumes:
      - /mnt/user/appdata/hausbuch/repo-sync:/app/repo-sync
    labels:
      - "net.unraid.docker.managed=composeman"
      - "net.unraid.docker.icon=https://raw.githubusercontent.com/FinalFactory/Hausbuch/main/public/icon.png"
      - "net.unraid.docker.webui=http://[IP]:[PORT:3000]/"
```

### 4. Proxmox LXC Container (Debian 12 / 13)

Create an unprivileged Debian 12/13 LXC (1 vCPU, 256–512 MB RAM, 2 GB disk is plenty), then run inside the LXC shell:

```bash
# 1. Install Node.js 22 & git
apt update && apt install -y curl git ca-certificates
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs

# 2. Clone Hausbuch and install production dependencies
git clone https://github.com/FinalFactory/Hausbuch.git /opt/hausbuch
cd /opt/hausbuch
npm ci --omit=dev

# 3. Create environment file
cat <<'EOF' > /opt/hausbuch/.env
PORT=3000
APP_LANG=en
TZ=Europe/Berlin
CONTENT_DIR=/opt/hausbuch/content
# Optional: enable Git sync instead of local CONTENT_DIR
# GIT_REPO_URL=https://git.example.com/you/hausbuch-content.git
# GIT_BRANCH=main
# GIT_CONTENT_SUBPATH=content
# GIT_SYNC_DIR=/opt/hausbuch/repo-sync
# GIT_TOKEN=your-token
# GIT_AUTO_PUSH=false
# WEBHOOK_SECRET=your-secret
EOF
chmod 600 /opt/hausbuch/.env

# 4. Create systemd service
cat <<'EOF' > /etc/systemd/system/hausbuch.service
[Unit]
Description=Hausbuch Home Manual
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
WorkingDirectory=/opt/hausbuch
EnvironmentFile=/opt/hausbuch/.env
ExecStart=/usr/bin/node /opt/hausbuch/server/index.js
Restart=on-failure
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now hausbuch
```

Hausbuch is now reachable at `http://<lxc-ip>:3000` (put Caddy, Nginx, or Traefik in front for HTTPS + PWA Service Worker caching).

### 5. Local / Bare Metal

```bash
git clone https://github.com/FinalFactory/Hausbuch.git
cd Hausbuch
npm install
CONTENT_DIR=./my-content npm start
```

---

## Edit Mode & Git Auto-Push

You can toggle **Edit mode** in the footer at any time to write guides, paste screenshots (`Ctrl+V`), or update your emergency YAML directly in the browser.

How saving behaves depends on your storage mode:

| Mode | What happens when you click **Save** in the Web UI |
| --- | --- |
| **Local folder (`CONTENT_DIR`)** | Saved directly to disk inside your mounted `content/` directory. |
| **Git sync with `GIT_AUTO_PUSH=false`** *(default)* | Saved locally in `/app/repo-sync`, **not** pushed to Git. The next incoming webhook pull (`git reset --hard`) will overwrite unpushed web edits. |
| **Git sync with `GIT_AUTO_PUSH=true`** | Automatically runs `git add`, `git commit`, and `git push` straight back to your private Gitea/GitHub repo (retrying once with `git pull --rebase` if needed). |

> **Template + Secrets workflow:** Set `GIT_AUTO_PUSH=true` (with a read+write Git token) if you like drafting guide templates or emergency layouts in Git/AI and filling in sensitive details like phone numbers, alarm codes, or Wi-Fi passwords directly in the private Web UI — your edits are immediately committed & pushed to your private repo so nothing is ever lost on the next sync.

### Webhook Setup (Gitea / GitHub)

In your private content repository → **Settings → Webhooks → Add Webhook**:

- **Target URL:** `https://<your-hausbuch-domain>/api/webhook/gitea`
- **Secret:** your `WEBHOOK_SECRET`
- **Trigger:** Push events

Check sync status anytime at `GET /api/health`.

---

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Internal HTTP port |
| `APP_LANG` | `en` | UI language (`en` or `de`) |
| `APP_TITLE` | `Hausbuch` | Brand title shown in header & page title |
| `APP_SUBTITLE` | *(localized)* | Optional subtitle under the brand title |
| `CONTENT_DIR` | `/app/content` | Content directory when `GIT_REPO_URL` is not set |
| `GIT_REPO_URL` | *(empty)* | HTTPS URL of your private content repository |
| `GIT_BRANCH` | `main` | Branch to sync from / push to |
| `GIT_USERNAME` | `x-access-token` | HTTP Basic auth username used with `GIT_TOKEN` |
| `GIT_TOKEN` | *(empty)* | Personal access token (read-only, or read+write for `GIT_AUTO_PUSH=true`) |
| `GIT_SYNC_DIR` | `/app/repo-sync` | Local clone directory inside the container |
| `GIT_CONTENT_SUBPATH` | `content` | Subfolder inside the Git repo containing your content |
| `GIT_AUTO_PUSH` | `false` | Set `true` to commit & push Web UI edits back to Git |
| `GIT_AUTHOR_NAME` | `Hausbuch Web` | Git commit author name for Web UI edits |
| `GIT_AUTHOR_EMAIL` | `hausbuch@local` | Git commit author email for Web UI edits |
| `WEBHOOK_SECRET` | *(empty)* | HMAC-SHA256 secret for `POST /api/webhook/gitea` and `POST /api/sync` |
| `TZ` | `UTC` | Timezone for timestamps |

---

## Content Structure

Both English and German folder/file names are detected automatically:

```text
content/
├── emergency.yaml            # (or notfallkette.yaml)
└── guides/                   # (or anleitungen/)
    └── restart-wifi-router/
        ├── index.md
        └── router-leds.png
```

### Example Guide (`content/guides/restart-wifi-router/index.md`)

```markdown
---
title: Restart Wi-Fi & Router
category: Tech & Wi-Fi
icon: 📶
summary: When the internet is slow or devices cannot connect.
duration: ~3 min
tags: [wifi, router, internet, offline]
emergency: false
---

> [!TIP]
> Don't worry — you cannot break anything by restarting the router.

## 1. Check the router lights
Look at the front panel of the router in the hallway.

![Router status lights](router-leds.png)

## 2. Power cycle the router
Unplug the power cable, wait **30 seconds**, and plug it back in.
```

Supported Markdown callouts: `> [!TIP]`, `> [!NOTE]`, `> [!IMPORTANT]`, `> [!WARNING]` (and German aliases `TIPP`, `HINWEIS`, `WICHTIG`, `ACHTUNG`).

---

<div align="center">

[Report an issue](https://github.com/FinalFactory/Hausbuch/issues) · [MIT License](LICENSE) · [Support on Ko-fi](https://ko-fi.com/finalfactory)

</div>
