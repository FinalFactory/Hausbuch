<div align="center">

<img src="public/icon.png" alt="Hausbuch Icon" width="112" height="112" />

# Hausbuch

**A calm, offline-ready, login-free web manual for step-by-step home guides and an emergency chain.**

[![Docker Image](https://img.shields.io/github/actions/workflow/status/FinalFactory/Hausbuch/docker-publish.yml?branch=main&style=flat-square&label=Docker)](https://github.com/FinalFactory/Hausbuch/actions/workflows/docker-publish.yml)
[![GHCR](https://img.shields.io/badge/ghcr.io-finalfactory%2Fhausbuch-1F5C4D?style=flat-square&logo=docker&logoColor=white)](https://github.com/FinalFactory/Hausbuch/pkgs/container/hausbuch)
[![Node](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)](package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B?style=flat-square)](LICENSE)
[![Ko-fi](https://img.shields.io/badge/Support-Ko--fi-FF5E5B?style=flat-square&logo=ko-fi&logoColor=white)](https://ko-fi.com/finalfactory)

[Screenshots](#screenshots) · [Features](#features) · [Quick Start](#quick-start) · [Hosting](#hosting) · [Edit Mode & Git Sync](#edit-mode--git-sync) · [Configuration](#environment-variables) · [Content Format](#content-structure)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/home-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/home-light.png" />
  <img src="docs/screenshots/home-light.png" alt="Hausbuch Home Overview" width="100%" />
</picture>

</div>

---

> [!NOTE]
> **Privacy by design:** This repository contains only the open-source application framework — **zero personal data**. Keep your own household guides, photos/screenshots, and emergency phone numbers in a private Git repository (synced via webhook) or a local mounted `content/` folder.

## Why Hausbuch?

When the Wi-Fi drops, a circuit breaker trips, or the boiler shows an error code while someone else is home alone, digging through chat histories or locked note apps is the last thing anyone needs.

**Hausbuch** turns plain Markdown files and a single YAML emergency sheet into a calm, legible, installable **offline PWA** that anyone in your household can open without a login — even when the internet is down.

---

## Screenshots

<table>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/guide-steps.png">
        <img src="docs/screenshots/guide-steps.png" alt="Interactive Step-by-Step Guide" />
      </a>
      <p align="center"><strong>Step-by-Step Guides &amp; Progress</strong><br /><sub>Every <code>##</code> heading becomes a checkable card with progress tracking &amp; lightbox zoom.</sub></p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/guide-focus-dark.png">
        <img src="docs/screenshots/guide-focus-dark.png" alt="Single-Step Focus Mode in Dark Mode" />
      </a>
      <p align="center"><strong>Single-Step Focus &amp; Dark Mode</strong><br /><sub>One calm card at a time with automatic OS theme detection and a header toggle.</sub></p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <a href="docs/screenshots/emergency-chain.png">
        <img src="docs/screenshots/emergency-chain.png" alt="Emergency Chain and Key Numbers" />
      </a>
      <p align="center"><strong>Emergency Chain &amp; One-Tap Call</strong><br /><sub>Tap-to-call hotlines, prioritized contacts, quick checklists, copyable house info &amp; print view.</sub></p>
    </td>
    <td width="50%" valign="top">
      <a href="docs/screenshots/edit-mode.png">
        <img src="docs/screenshots/edit-mode.png" alt="Built-in Markdown and Screenshot Editor" />
      </a>
      <p align="center"><strong>Built-in Editor &amp; <code>Ctrl+V</code> Screenshots</strong><br /><sub>Quietly toggled in the footer — live preview, drag &amp; drop uploads, and optional Git Auto-Push.</sub></p>
    </td>
  </tr>
</table>

<details>
<summary><strong>Compare Light &amp; Dark Mode side by side</strong></summary>
<br />
<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/home-light.png" alt="Hausbuch Light Mode" />
      <p align="center"><sub>Light Mode</sub></p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/home-dark.png" alt="Hausbuch Dark Mode" />
      <p align="center"><sub>Dark Mode</sub></p>
    </td>
  </tr>
</table>
</details>

---

## Features

- **Calm, distraction-free UX (no login):** Instant live search, category pills, pinned emergency guides, large legible typography, and zero external CDNs.
- **Interactive step-by-step guides:** Every `##` Markdown heading automatically becomes a numbered, checkable step card with a progress bar, **Single-Step Focus Mode**, and **Lightbox zoom** for diagrams and photos.
- **Emergency Chain (`emergency.yaml` / `notfallkette.yaml`):** Tap-to-call hotlines (`tel:`), prioritized contact chain, quick-action checklists with physical locations, one-click copyable household data, and a clean print view.
- **True Offline PWA:** Visiting the page automatically caches all guides, screenshots, and the emergency chain into the browser so everything keeps working during an internet or router outage.
- **Light & Dark Mode + Print-ready:** Follows your OS theme automatically with a manual header toggle (`🌙` / `☀️`) persisted per browser. Guides and emergency sheets always print cleanly on white paper.
- **Bilingual out of the box (`en` / `de`):** Defaults to English (`APP_LANG=en`); set `APP_LANG=de` for a 100% German UI. Both English (`guides/`, `emergency.yaml`) and German (`anleitungen/`, `notfallkette.yaml`) content conventions work automatically.
- **Built-in Edit Mode with Screenshot Paste:** Toggle editing quietly in the footer — write Markdown with live preview, paste screenshots via `Ctrl+V` or drag & drop, edit the emergency YAML, and optionally **Git Auto-Push** straight back to your private repo.
- **~1-second Git Webhook Sync:** Push a new guide or edit to Gitea or GitHub and the running container pulls it cleanly via `POST /api/webhook/gitea` with zero restart.

---

## Quick Start

Try Hausbuch locally in seconds using a mounted `content/` directory:

```bash
docker run -d \
  --name hausbuch \
  -p 8080:3000 \
  -v "$(pwd)/content:/app/content" \
  ghcr.io/finalfactory/hausbuch:latest
```

Open **http://localhost:8080**, toggle **✏️ Edit mode** in the footer, and create your first guide (or drop Markdown files into `./content/guides/`).

---

## Hosting

Pre-built multi-arch images (`linux/amd64` + `linux/arm64`) are published to GitHub Container Registry:

```text
ghcr.io/finalfactory/hausbuch:latest
```

### Docker Compose (Linux / NAS / Raspberry Pi)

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

### Other Platforms

<details>
<summary><strong>Docker Swarm / Portainer Stack</strong></summary>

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

</details>

<details>
<summary><strong>Unraid (Compose Manager)</strong></summary>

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

</details>

<details>
<summary><strong>Proxmox LXC Container (Debian 12 / 13)</strong></summary>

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

Hausbuch is now reachable at `http://<lxc-ip>:3000`. Put Caddy, Nginx, or Traefik in front for HTTPS + PWA Service Worker caching.

</details>

<details>
<summary><strong>Local / Bare Metal (Node.js 20+)</strong></summary>

```bash
git clone https://github.com/FinalFactory/Hausbuch.git
cd Hausbuch
npm install
CONTENT_DIR=./my-content npm start
```

</details>

---

## Edit Mode & Git Sync

Toggle **✏️ Edit mode** in the footer at any time to create guides, paste screenshots (`Ctrl+V`), or update your emergency YAML directly in the browser.

How saving behaves depends on your storage mode:

| Mode | What happens when you click **Save** in the Web UI |
| --- | --- |
| **Local folder (`CONTENT_DIR`)** | Saved directly to disk inside your mounted `content/` directory. |
| **Git sync with `GIT_AUTO_PUSH=false`** *(default)* | Saved locally in `/app/repo-sync`, **not** pushed to Git. The next incoming webhook pull (`git reset --hard`) will overwrite unpushed web edits. |
| **Git sync with `GIT_AUTO_PUSH=true`** | Automatically runs `git add`, `git commit`, and `git push` straight back to your private Gitea/GitHub repo (retrying once with `git pull --rebase` if needed). |

> [!TIP]
> **Template + Secrets workflow:** Set `GIT_AUTO_PUSH=true` (with a read+write Git token) if you like drafting guide templates or emergency layouts in Git/AI and filling in sensitive details like phone numbers, alarm codes, or Wi-Fi passwords directly in the private Web UI — your edits are immediately committed & pushed to your private repo so nothing is ever lost on the next sync.

### Webhook Setup (Gitea / GitHub)

In your private content repository → **Settings → Webhooks → Add Webhook**:

- **Target URL:** `https://<your-hausbuch-domain>/api/webhook/gitea`
- **Content Type:** `application/json`
- **Secret:** your `WEBHOOK_SECRET`
- **Trigger:** Push events

Check sync status anytime at `GET /api/health` (or trigger a manual pull with `POST /api/sync`).

---

## Environment Variables

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3000` | Internal HTTP port |
| `HOST` | `0.0.0.0` | Bind address |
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

Both English and German folder/file names (and frontmatter/YAML keys) are detected automatically:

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

<details>
<summary><strong>Example Emergency Chain (<code>content/emergency.yaml</code>)</strong></summary>

```yaml
title: Emergency Chain & Key Numbers
subtitle: Take a deep breath — tap any number below to call right away.

hotlines:
  - number: "112"
    name: Fire & Medical Emergency
    description: Fire, smoke, medical emergency, or immediate danger.
  - number: "110"
    name: Police
    description: Break-in, threat, or urgent police assistance.

contacts:
  - priority: 1
    role: Call first
    name: Alex Morgan
    phone: "+1 555-0142"
    note: Call twice in a row to bypass Focus / Do Not Disturb mode.
  - priority: 2
    role: Next-door Neighbor (Spare Key)
    name: Sam & Jordan Lee
    phone: "+1 555-0188"
    note: "House #44 — keeps our spare front-door keys."

scenarios:
  - icon: "⚡"
    title: Power out in one room or the whole house
    location: Hallway cabinet next to the front door
    steps:
      - Unplug the last appliance you used.
      - Flip the RCD safety switch back UP, then the room breaker.
    guide_slug: power-outage-breaker-box

house_data:
  - label: Home Address
    value: 42 Maple Lane, Springfield, OR 97477
  - label: Main Water Shut-Off
    value: Basement utility room — red wheel on left wall
```

</details>

---

<div align="center">

[Report an issue](https://github.com/FinalFactory/Hausbuch/issues) · [MIT License](LICENSE) · [Support on Ko-fi](https://ko-fi.com/finalfactory)

</div>
