const express = require('express');
const path = require('path');
const multer = require('multer');
const content = require('./content');
const gitSync = require('./git-sync');

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';

app.disable('x-powered-by');
app.use(
  express.json({
    limit: '5mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf;
    },
  })
);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB pro Screenshot/Foto
  },
});

// Healthcheck für Docker / Swarm / Reverse Proxy
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    zeit: new Date().toISOString(),
    gitSync: gitSync.getSyncState(),
  });
});

// Gitea Webhook für sofortiges git pull (~1 Sekunde nach git push)
app.post('/api/webhook/gitea', async (req, res) => {
  const auth = gitSync.verifyGiteaSignature(req.rawBody, req.headers, req.query.secret);
  if (!auth.ok) {
    return res.status(401).json({ error: auth.reason || 'Nicht autorisiert' });
  }

  const event = String(req.headers['x-gitea-event'] || req.headers['x-github-event'] || 'push').toLowerCase();
  if (event === 'ping') {
    return res.json({ ok: true, pong: true, gitSync: gitSync.getSyncState() });
  }

  const ref = String(req.body?.ref || '');
  const expectedRef = `refs/heads/${gitSync.GIT_BRANCH}`;
  if (ref && ref !== expectedRef) {
    return res.json({ ok: true, skipped: true, reason: `Branch ${ref} ignoriert (erwartet ${expectedRef})` });
  }

  try {
    const result = await gitSync.syncFromGit();
    content.ensureContentDirectories();
    console.log('Gitea Webhook Sync erfolgreich:', JSON.stringify(result));
    return res.json({ ok: true, ...result });
  } catch (err) {
    console.error('Gitea Webhook Sync fehlgeschlagen:', err.message);
    return res.status(500).json({ error: err.message || 'Git-Sync fehlgeschlagen.' });
  }
});

// Manueller Sync-Trigger (optional per Secret geschützt, wenn WEBHOOK_SECRET gesetzt ist)
app.post('/api/sync', async (req, res) => {
  const auth = gitSync.verifyGiteaSignature(req.rawBody, req.headers, req.query.secret);
  if (!auth.ok) {
    return res.status(401).json({ error: auth.reason || 'Nicht autorisiert' });
  }
  try {
    const result = await gitSync.syncFromGit();
    content.ensureContentDirectories();
    return res.json({ ok: true, ...result });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Git-Sync fehlgeschlagen.' });
  }
});

// Komplettpaket für den Offline-Cache im Browser (alle Anleitungen, Bilder-URLs & Notfallkette)
app.get('/api/offline-bundle', (_req, res) => {
  try {
    const guides = content.listGuides();
    const guideDetails = {};
    const mediaSet = new Set();

    for (const summary of guides) {
      const full = content.getGuide(summary.slug);
      if (full) {
        guideDetails[summary.slug] = full;
        if (summary.vorschaubild && summary.vorschaubild.startsWith('/media/')) {
          mediaSet.add(summary.vorschaubild);
        }
        for (const img of full.images || []) {
          if (img.url) mediaSet.add(img.url);
        }
      }
    }

    const emergency = content.getEmergencyChain();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      syncedAt: new Date().toISOString(),
      guides,
      guideDetails,
      emergency,
      mediaUrls: Array.from(mediaSet),
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Offline-Paket konnte nicht erstellt werden.' });
  }
});

// Alle Anleitungen auflisten
app.get('/api/guides', (_req, res) => {
  try {
    const guides = content.listGuides();
    res.json({ guides });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Anleitungen konnten nicht geladen werden.' });
  }
});

// Einzelne Anleitung abrufen
app.get('/api/guides/:slug', (req, res) => {
  try {
    const guide = content.getGuide(req.params.slug);
    if (!guide) {
      return res.status(404).json({ error: 'Anleitung wurde nicht gefunden.' });
    }
    res.json({ guide });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Fehler beim Laden der Anleitung.' });
  }
});

// Neue Anleitung erstellen
app.post('/api/guides', async (req, res) => {
  try {
    const requestedSlug = req.body.slug || content.slugify(req.body.frontmatter?.titel || '');
    const guide = content.saveGuide(requestedSlug, req.body);
    await gitSync.commitAndPushIfEnabled(`Anleitung erstellt: ${guide.titel}`);
    res.status(201).json({ guide });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Anleitung konnte nicht gespeichert werden.' });
  }
});

// Bestehende Anleitung aktualisieren
app.put('/api/guides/:slug', async (req, res) => {
  try {
    const guide = content.saveGuide(req.params.slug, req.body);
    await gitSync.commitAndPushIfEnabled(`Anleitung aktualisiert: ${guide.titel}`);
    res.json({ guide });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Anleitung konnte nicht aktualisiert werden.' });
  }
});

// Anleitung löschen
app.delete('/api/guides/:slug', async (req, res) => {
  try {
    const deleted = content.deleteGuide(req.params.slug);
    if (!deleted) {
      return res.status(404).json({ error: 'Anleitung wurde nicht gefunden.' });
    }
    await gitSync.commitAndPushIfEnabled(`Anleitung gelöscht: ${req.params.slug}`);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Anleitung konnte nicht gelöscht werden.' });
  }
});

// Live-Vorschau im Editor rendern
app.post('/api/preview', (req, res) => {
  try {
    const slug = content.isValidSlug(req.body.slug) ? req.body.slug : 'vorschau';
    const split = content.splitMarkdownIntoSteps(req.body.markdown || '');
    const introHtml = content.renderMarkdownFragment(split.introMd, slug, 'folder');
    const steps = split.steps.map((s) => ({
      index: s.index,
      number: s.number,
      title: s.title,
      html: content.renderMarkdownFragment(s.markdown, slug, 'folder'),
    }));
    res.json({ introHtml, steps });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Vorschau konnte nicht erstellt werden.' });
  }
});

// Screenshot / Bild für eine Anleitung hochladen (Drag & Drop oder Strg+V)
app.post('/api/guides/:slug/images', upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Keine Bilddatei empfangen.' });
    }
    const saved = content.saveGuideImage(req.params.slug, req.file.originalname, req.file.buffer);
    res.status(201).json({ image: saved, images: content.listGuideImages(req.params.slug) });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Bild konnte nicht gespeichert werden.' });
  }
});

// Bild einer Anleitung löschen
app.delete('/api/guides/:slug/images/:filename', (req, res) => {
  try {
    const ok = content.deleteGuideImage(req.params.slug, req.params.filename);
    if (!ok) {
      return res.status(404).json({ error: 'Bild wurde nicht gefunden.' });
    }
    res.json({ ok: true, images: content.listGuideImages(req.params.slug) });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Bild konnte nicht gelöscht werden.' });
  }
});

// Notfallkette laden
app.get('/api/emergency', (_req, res) => {
  try {
    const result = content.getEmergencyChain();
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Notfallkette konnte nicht geladen werden.' });
  }
});

// Notfallkette speichern (YAML)
app.put('/api/emergency', async (req, res) => {
  try {
    const result = content.saveEmergencyChain(req.body.rawYaml);
    await gitSync.commitAndPushIfEnabled('Notfallkette aktualisiert');
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Notfallkette konnte nicht gespeichert werden.' });
  }
});

// Medien (Screenshots/Fotos) direkt aus dem gemounteten content-Ordner ausliefern
app.use(
  '/media',
  express.static(content.CONTENT_DIR, {
    index: false,
    dotfiles: 'ignore',
    maxAge: '1h',
    setHeaders: (res, filePath) => {
      if (filePath.toLowerCase().endsWith('.svg')) {
        res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'");
      }
    },
  })
);

// Frontend ausliefern
const PUBLIC_DIR = path.join(__dirname, '..', 'public');
app.use(express.static(PUBLIC_DIR));

// SPA-Fallback für direkte Links (# oder /anleitung/... oder /notfall)
app.get('*', (req, res) => {
  if (req.path.startsWith('/api/') || req.path.startsWith('/media/')) {
    return res.status(404).json({ error: 'Nicht gefunden.' });
  }
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

async function startServer() {
  if (gitSync.isGitSyncEnabled()) {
    try {
      const result = await gitSync.syncFromGit();
      console.log('Initialer Git-Sync abgeschlossen:', JSON.stringify(result));
    } catch (err) {
      console.error('Initialer Git-Sync fehlgeschlagen (Fallback auf lokalen Stand):', err.message);
    }
  }

  content.ensureContentDirectories();

  app.listen(PORT, HOST, () => {
    console.log(`Hausbuch läuft auf http://${HOST}:${PORT}`);
    console.log(`Inhaltsverzeichnis: ${content.CONTENT_DIR}`);
    console.log(`Git-Webhook-Sync: ${gitSync.isGitSyncEnabled() ? 'AKTIV' : 'aus (lokaler Ordner)'}`);
  });
}

startServer();
