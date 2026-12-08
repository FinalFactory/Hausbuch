const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const yaml = require('js-yaml');
const { marked } = require('marked');
const sanitizeHtml = require('sanitize-html');
const gitSync = require('./git-sync');

function resolveDefaultContentDir() {
  if (process.env.CONTENT_DIR) return path.resolve(process.env.CONTENT_DIR);
  const localContent = path.join(__dirname, '..', 'content');
  const parentContent = path.join(__dirname, '..', '..', 'content');
  if (!fs.existsSync(localContent) && fs.existsSync(parentContent)) {
    return path.resolve(parentContent);
  }
  return path.resolve(localContent);
}

const APP_LANG = (process.env.APP_LANG || 'en').trim().toLowerCase().startsWith('de') ? 'de' : 'en';

const FALLBACK_CONTENT_DIR = resolveDefaultContentDir();
const CONTENT_DIR = gitSync.getEffectiveContentDir(FALLBACK_CONTENT_DIR);
const SEED_DIR = path.resolve(process.env.SEED_DIR || path.join(__dirname, '..', 'content-seed'));

function getGuidesDirName() {
  const deDir = path.join(CONTENT_DIR, 'anleitungen');
  const enDir = path.join(CONTENT_DIR, 'guides');
  if (fs.existsSync(deDir)) return 'anleitungen';
  if (fs.existsSync(enDir)) return 'guides';
  return APP_LANG === 'de' ? 'anleitungen' : 'guides';
}

function getGuidesDir() {
  return path.join(CONTENT_DIR, getGuidesDirName());
}

function getImagesDirName() {
  const deDir = path.join(CONTENT_DIR, 'bilder');
  const enDir = path.join(CONTENT_DIR, 'images');
  if (fs.existsSync(deDir)) return 'bilder';
  if (fs.existsSync(enDir)) return 'images';
  return APP_LANG === 'de' ? 'bilder' : 'images';
}

function getImagesDir() {
  return path.join(CONTENT_DIR, getImagesDirName());
}

function getEmergencyFile() {
  const deFile = path.join(CONTENT_DIR, 'notfallkette.yaml');
  const enFile = path.join(CONTENT_DIR, 'emergency.yaml');
  if (fs.existsSync(deFile)) return deFile;
  if (fs.existsSync(enFile)) return enFile;
  return APP_LANG === 'de' ? deFile : enFile;
}

const ALLOWED_IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg']);

function copyRecursiveSync(src, dest) {
  if (!fs.existsSync(src)) return;
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursiveSync(path.join(src, entry), path.join(dest, entry));
    }
  } else {
    fs.copyFileSync(src, dest);
  }
}

function ensureContentDirectories() {
  fs.mkdirSync(CONTENT_DIR, { recursive: true });

  const guidesDir = getGuidesDir();
  const emergencyFile = getEmergencyFile();
  const isEmpty =
    !fs.existsSync(guidesDir) &&
    !fs.existsSync(emergencyFile) &&
    fs.existsSync(SEED_DIR) &&
    process.env.SEED_EXAMPLE_CONTENT !== 'false';

  if (isEmpty) {
    copyRecursiveSync(SEED_DIR, CONTENT_DIR);
  }

  fs.mkdirSync(getGuidesDir(), { recursive: true });
  fs.mkdirSync(getImagesDir(), { recursive: true });
}

function slugify(input) {
  return String(input || '')
    .toLowerCase()
    .trim()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function isValidSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(slug);
}

function assertInside(baseDir, targetPath) {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(targetPath);
  if (resolvedTarget !== resolvedBase && !resolvedTarget.startsWith(resolvedBase + path.sep)) {
    throw new Error('Ungültiger Dateipfad');
  }
  return resolvedTarget;
}

function resolveGuideFile(slug) {
  if (!isValidSlug(slug)) return null;
  const guidesDir = getGuidesDir();
  const folderPath = assertInside(guidesDir, path.join(guidesDir, slug));
  const folderIndex = path.join(folderPath, 'index.md');
  if (fs.existsSync(folderIndex) && fs.statSync(folderIndex).isFile()) {
    return { type: 'folder', slug, dir: folderPath, filePath: folderIndex };
  }
  const flatFile = assertInside(guidesDir, path.join(guidesDir, `${slug}.md`));
  if (fs.existsSync(flatFile) && fs.statSync(flatFile).isFile()) {
    return { type: 'flat', slug, dir: guidesDir, filePath: flatFile };
  }
  return null;
}

function rewriteRelativeImageUrl(href, slug, guideType) {
  if (!href) return href;
  const trimmed = String(href).trim();
  if (/^(https?:|data:|\/)/i.test(trimmed)) {
    return trimmed;
  }
  if (trimmed.startsWith('../bilder/')) {
    return `/media/bilder/${encodeURIComponent(path.basename(trimmed))}`;
  }
  if (trimmed.startsWith('../images/')) {
    return `/media/images/${encodeURIComponent(path.basename(trimmed))}`;
  }
  const cleanRel = trimmed.replace(/^\.\//, '');
  if (cleanRel.includes('..')) {
    return '';
  }
  const encodedParts = cleanRel.split('/').map((part) => encodeURIComponent(part)).join('/');
  const guidesDirName = encodeURIComponent(getGuidesDirName());
  if (guideType === 'folder') {
    return `/media/${guidesDirName}/${encodeURIComponent(slug)}/${encodedParts}`;
  }
  return `/media/${guidesDirName}/${encodedParts}`;
}

function preprocessCallouts(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const out = [];
  const isDe = APP_LANG === 'de';
  const calloutMap = {
    TIPP: { cls: 'tipp', label: 'Tipp', icon: '💡' },
    TIP: { cls: 'tipp', label: isDe ? 'Tipp' : 'Tip', icon: '💡' },
    HINWEIS: { cls: 'hinweis', label: 'Hinweis', icon: 'ℹ️' },
    NOTE: { cls: 'hinweis', label: isDe ? 'Hinweis' : 'Note', icon: 'ℹ️' },
    WICHTIG: { cls: 'wichtig', label: 'Wichtig', icon: '⚠️' },
    IMPORTANT: { cls: 'wichtig', label: isDe ? 'Wichtig' : 'Important', icon: '⚠️' },
    ACHTUNG: { cls: 'achtung', label: 'Achtung', icon: '🚨' },
    WARNUNG: { cls: 'achtung', label: 'Warnung', icon: '🚨' },
    WARNING: { cls: 'achtung', label: isDe ? 'Achtung' : 'Warning', icon: '🚨' },
  };

  let i = 0;
  while (i < lines.length) {
    const match = lines[i].match(/^>\s*\[!([A-Za-z]+)\]\s*(.*)$/);
    if (match) {
      const key = match[1].toUpperCase();
      const cfg = calloutMap[key];
      if (cfg) {
        const customTitle = match[2] && match[2].trim() ? match[2].trim() : cfg.label;
        const bodyLines = [];
        i += 1;
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          bodyLines.push(lines[i].replace(/^>\s?/, ''));
          i += 1;
        }
        const innerHtml = marked.parse(bodyLines.join('\n'));
        out.push(
          `<div class="callout callout-${cfg.cls}"><div class="callout-title"><span class="callout-icon" aria-hidden="true">${cfg.icon}</span><span>${escapeHtml(customTitle)}</span></div><div class="callout-body">${innerHtml}</div></div>`
        );
        continue;
      }
    }
    out.push(lines[i]);
    i += 1;
  }
  return out.join('\n');
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderMarkdownFragment(md, slug, guideType) {
  if (!md || !md.trim()) return '';
  const withCallouts = preprocessCallouts(md);

  const renderer = new marked.Renderer();
  renderer.image = function ({ href, title, text }) {
    const resolved = rewriteRelativeImageUrl(href, slug, guideType);
    const alt = escapeHtml(text || 'Screenshot');
    const caption = title ? escapeHtml(title) : alt;
    const zoomLabel = APP_LANG === 'de' ? 'Vergrößern' : 'Zoom';
    const ariaPrefix = APP_LANG === 'de' ? 'Bild vergrößern' : 'Enlarge image';
    return `<figure class="guide-figure"><button type="button" class="guide-image-btn" data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-caption="${caption}" aria-label="${ariaPrefix}: ${alt}"><img src="${escapeHtml(resolved)}" alt="${alt}" loading="lazy" /><span class="zoom-badge">🔍 ${zoomLabel}</span></button>${text ? `<figcaption>${alt}</figcaption>` : ''}</figure>`;
  };
  renderer.link = function ({ href, title, tokens }) {
    const label = this.parser.parseInline(tokens);
    const safeHref = escapeHtml(href || '#');
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    const isExternal = /^https?:\/\//i.test(href || '');
    const extra = isExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${safeHref}"${titleAttr}${extra}>${label}</a>`;
  };

  const rawHtml = marked.parse(withCallouts, {
    renderer,
    gfm: true,
    breaks: true,
  });

  return sanitizeHtml(rawHtml, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      'img',
      'figure',
      'figcaption',
      'button',
      'span',
      'div',
      'h1',
      'h2',
      'h3',
      'h4',
      'details',
      'summary',
      'kbd',
      'mark',
    ]),
    allowedAttributes: {
      a: ['href', 'name', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'title', 'loading'],
      button: ['type', 'class', 'data-lightbox-src', 'data-lightbox-caption', 'aria-label'],
      div: ['class'],
      span: ['class', 'aria-hidden'],
      figure: ['class'],
      figcaption: ['class'],
      code: ['class'],
      pre: ['class'],
      th: ['align'],
      td: ['align'],
    },
    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: {
      img: ['http', 'https', 'data'],
    },
  });
}

function splitMarkdownIntoSteps(markdownBody) {
  const lines = String(markdownBody || '').split(/\r?\n/);
  const introLines = [];
  const steps = [];
  let currentStep = null;
  let inCodeFence = false;

  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inCodeFence = !inCodeFence;
    }
    const h2Match = !inCodeFence && line.match(/^##\s+(.+?)\s*$/);
    if (h2Match) {
      if (currentStep) {
        steps.push(currentStep);
      }
      const rawTitle = h2Match[1].trim();
      const cleanedTitle = rawTitle.replace(/^(?:(?:Schritt|Step)\s+)?\d+[\.\:\-\)]\s*/i, '').trim() || rawTitle;
      currentStep = {
        rawTitle,
        title: cleanedTitle,
        lines: [],
      };
    } else if (currentStep) {
      currentStep.lines.push(line);
    } else {
      introLines.push(line);
    }
  }
  if (currentStep) {
    steps.push(currentStep);
  }

  return {
    introMd: introLines.join('\n').trim(),
    steps: steps.map((s, idx) => ({
      index: idx,
      number: idx + 1,
      title: s.title,
      rawTitle: s.rawTitle,
      markdown: s.lines.join('\n').trim(),
    })),
  };
}

function extractFirstImage(markdownBody, slug, guideType) {
  const match = String(markdownBody || '').match(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/);
  if (!match) return null;
  return rewriteRelativeImageUrl(match[1], slug, guideType);
}

function stripMarkdownForSearch(md) {
  return String(md || '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, ' $1 ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, ' $1 ')
    .replace(/[#>*_`~-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function listGuideImages(slug) {
  if (!isValidSlug(slug)) return [];
  const guidesDir = getGuidesDir();
  const guidesDirName = encodeURIComponent(getGuidesDirName());
  const folderPath = assertInside(guidesDir, path.join(guidesDir, slug));
  if (!fs.existsSync(folderPath) || !fs.statSync(folderPath).isDirectory()) {
    return [];
  }
  return fs
    .readdirSync(folderPath)
    .filter((name) => ALLOWED_IMAGE_EXTS.has(path.extname(name).toLowerCase()))
    .map((name) => {
      const fullPath = path.join(folderPath, name);
      const stat = fs.statSync(fullPath);
      return {
        name,
        url: `/media/${guidesDirName}/${encodeURIComponent(slug)}/${encodeURIComponent(name)}`,
        size: stat.size,
        modified: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, APP_LANG));
}

function normalizeFrontmatter(data, slug, body) {
  const stichworteRaw = data.stichworte || data.tags || [];
  const stichworte = Array.isArray(stichworteRaw)
    ? stichworteRaw.map((t) => String(t).trim()).filter(Boolean)
    : String(stichworteRaw)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean);

  const fallbackSummary = stripMarkdownForSearch(body).slice(0, 140);
  const defaultCategory = APP_LANG === 'de' ? 'Allgemein' : 'General';
  const orderVal = data.reihenfolge ?? data.order;

  return {
    titel: String(data.titel || data.title || slug).trim(),
    kategorie: String(data.kategorie || data.category || defaultCategory).trim(),
    icon: String(data.icon || '📘').trim(),
    kurzbeschreibung: String(data.kurzbeschreibung || data.summary || fallbackSummary).trim(),
    dauer: String(data.dauer || data.duration || '').trim(),
    schwierigkeit: String(data.schwierigkeit || data.difficulty || '').trim(),
    stichworte,
    notfall: Boolean(data.notfall || data.emergency),
    reihenfolge: Number.isFinite(Number(orderVal)) ? Number(orderVal) : 999,
    vorschaubild: data.vorschaubild || data.cover ? String(data.vorschaubild || data.cover).trim() : '',
  };
}

function listGuides() {
  ensureContentDirectories();
  const entries = fs.readdirSync(getGuidesDir(), { withFileTypes: true });
  const seen = new Set();
  const guides = [];

  for (const entry of entries) {
    let slug = null;
    if (entry.isDirectory()) {
      slug = entry.name;
    } else if (entry.isFile() && entry.name.endsWith('.md')) {
      slug = entry.name.slice(0, -3);
    }
    if (!slug || seen.has(slug) || !isValidSlug(slug)) continue;

    const resolved = resolveGuideFile(slug);
    if (!resolved) continue;
    seen.add(slug);

    try {
      const raw = fs.readFileSync(resolved.filePath, 'utf8');
      const parsed = matter(raw);
      const stat = fs.statSync(resolved.filePath);
      const fm = normalizeFrontmatter(parsed.data || {}, slug, parsed.content);
      const split = splitMarkdownIntoSteps(parsed.content);
      const cover = fm.vorschaubild
        ? rewriteRelativeImageUrl(fm.vorschaubild, slug, resolved.type)
        : extractFirstImage(parsed.content, slug, resolved.type);

      guides.push({
        slug,
        format: resolved.type,
        ...fm,
        vorschaubild: cover,
        schritteAnzahl: split.steps.length,
        aktualisiert: stat.mtime.toISOString(),
        suchtext: [
          fm.titel,
          fm.kategorie,
          fm.kurzbeschreibung,
          fm.stichworte.join(' '),
          stripMarkdownForSearch(parsed.content),
        ]
          .join(' ')
          .toLowerCase(),
      });
    } catch (err) {
      console.error(`Fehler beim Lesen von Anleitung "${slug}":`, err.message);
    }
  }

  guides.sort((a, b) => {
    if (a.notfall !== b.notfall) return a.notfall ? -1 : 1;
    if (a.reihenfolge !== b.reihenfolge) return a.reihenfolge - b.reihenfolge;
    return a.titel.localeCompare(b.titel, 'de');
  });

  return guides;
}

function getGuide(slug) {
  ensureContentDirectories();
  const resolved = resolveGuideFile(slug);
  if (!resolved) return null;

  const raw = fs.readFileSync(resolved.filePath, 'utf8');
  const parsed = matter(raw);
  const stat = fs.statSync(resolved.filePath);
  const fm = normalizeFrontmatter(parsed.data || {}, slug, parsed.content);
  const split = splitMarkdownIntoSteps(parsed.content);

  return {
    slug,
    format: resolved.type,
    ...fm,
    schritteAnzahl: split.steps.length,
    aktualisiert: stat.mtime.toISOString(),
    introHtml: renderMarkdownFragment(split.introMd, slug, resolved.type),
    steps: split.steps.map((step) => ({
      index: step.index,
      number: step.number,
      title: step.title,
      html: renderMarkdownFragment(step.markdown, slug, resolved.type),
    })),
    rawBody: parsed.content.trim(),
    images: listGuideImages(slug),
  };
}

function saveGuide(requestedSlug, payload) {
  ensureContentDirectories();
  const frontmatterInput = payload.frontmatter || {};
  const markdownBody = String(payload.markdown || '').trim();
  const titel = String(frontmatterInput.titel || '').trim();

  if (!titel) {
    throw new Error('Bitte gib einen Titel für die Anleitung ein.');
  }

  const slug = requestedSlug ? slugify(requestedSlug) : slugify(titel);
  if (!isValidSlug(slug)) {
    throw new Error('Ungültiger Name (Slug) für die Anleitung.');
  }

  const existing = resolveGuideFile(slug);
  let targetFile;
  if (existing && existing.type === 'flat') {
    targetFile = existing.filePath;
  } else {
    const guidesDir = getGuidesDir();
    const folderPath = assertInside(guidesDir, path.join(guidesDir, slug));
    fs.mkdirSync(folderPath, { recursive: true });
    targetFile = path.join(folderPath, 'index.md');
  }

  const stichworte = Array.isArray(frontmatterInput.stichworte)
    ? frontmatterInput.stichworte.map((s) => String(s).trim()).filter(Boolean)
    : String(frontmatterInput.stichworte || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const defaultCategory = APP_LANG === 'de' ? 'Allgemein' : 'General';
  const cleanFm = APP_LANG === 'de'
    ? {
        titel,
        kategorie: String(frontmatterInput.kategorie || defaultCategory).trim() || defaultCategory,
        icon: String(frontmatterInput.icon || '📘').trim() || '📘',
        kurzbeschreibung: String(frontmatterInput.kurzbeschreibung || '').trim(),
        dauer: String(frontmatterInput.dauer || '').trim(),
        schwierigkeit: String(frontmatterInput.schwierigkeit || '').trim(),
        stichworte,
        notfall: Boolean(frontmatterInput.notfall),
      }
    : {
        title: titel,
        category: String(frontmatterInput.kategorie || defaultCategory).trim() || defaultCategory,
        icon: String(frontmatterInput.icon || '📘').trim() || '📘',
        summary: String(frontmatterInput.kurzbeschreibung || '').trim(),
        duration: String(frontmatterInput.dauer || '').trim(),
        difficulty: String(frontmatterInput.schwierigkeit || '').trim(),
        tags: stichworte,
        emergency: Boolean(frontmatterInput.notfall),
      };

  if (Number.isFinite(Number(frontmatterInput.reihenfolge)) && Number(frontmatterInput.reihenfolge) !== 999) {
    cleanFm[APP_LANG === 'de' ? 'reihenfolge' : 'order'] = Number(frontmatterInput.reihenfolge);
  }

  const yamlBlock = yaml.dump(cleanFm, {
    lineWidth: 120,
    noRefs: true,
    quotingType: '"',
  });
  const fileContent = `---\n${yamlBlock}---\n\n${markdownBody}\n`;
  fs.writeFileSync(targetFile, fileContent, 'utf8');

  return getGuide(slug);
}

function deleteGuide(slug) {
  ensureContentDirectories();
  const resolved = resolveGuideFile(slug);
  if (!resolved) return false;
  if (resolved.type === 'folder') {
    fs.rmSync(resolved.dir, { recursive: true, force: true });
  } else {
    fs.unlinkSync(resolved.filePath);
  }
  return true;
}

function saveGuideImage(slug, originalName, buffer) {
  ensureContentDirectories();
  if (!isValidSlug(slug)) {
    throw new Error('Ungültiger Anleitungs-Slug.');
  }
  const ext = path.extname(originalName || '').toLowerCase() || '.png';
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    throw new Error('Nur Bilddateien (PNG, JPG, WEBP, GIF, SVG) sind erlaubt.');
  }

  const guidesDir = getGuidesDir();
  const guidesDirName = encodeURIComponent(getGuidesDirName());
  const folderPath = assertInside(guidesDir, path.join(guidesDir, slug));
  fs.mkdirSync(folderPath, { recursive: true });

  const baseRaw = path.basename(originalName || 'screenshot', ext);
  const safeBase = slugify(baseRaw) || 'screenshot';
  let fileName = `${safeBase}${ext}`;
  let targetPath = assertInside(folderPath, path.join(folderPath, fileName));

  if (fs.existsSync(targetPath)) {
    const stamp = Date.now().toString().slice(-5);
    fileName = `${safeBase}-${stamp}${ext}`;
    targetPath = assertInside(folderPath, path.join(folderPath, fileName));
  }

  fs.writeFileSync(targetPath, buffer);
  const altPlaceholder = APP_LANG === 'de' ? 'Beschreibung hier ergänzen' : 'Add description here';
  return {
    name: fileName,
    url: `/media/${guidesDirName}/${encodeURIComponent(slug)}/${encodeURIComponent(fileName)}`,
    markdown: `![${altPlaceholder}](${fileName})`,
  };
}

function deleteGuideImage(slug, filename) {
  ensureContentDirectories();
  if (!isValidSlug(slug)) {
    throw new Error('Ungültiger Anleitungs-Slug.');
  }
  const safeName = path.basename(filename || '');
  const ext = path.extname(safeName).toLowerCase();
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    throw new Error('Ungültiger Dateiname.');
  }
  const guidesDir = getGuidesDir();
  const folderPath = assertInside(guidesDir, path.join(guidesDir, slug));
  const targetPath = assertInside(folderPath, path.join(folderPath, safeName));
  if (!fs.existsSync(targetPath)) return false;
  fs.unlinkSync(targetPath);
  return true;
}

function normalizeEmergencyData(raw) {
  const d = raw && typeof raw === 'object' ? raw : {};
  const isDe = APP_LANG === 'de';
  const rawHotlines = d.notrufe || d.hotlines || [];
  const rawContacts = d.kontaktkette || d.contacts || [];
  const rawScenarios = d.szenarien || d.scenarios || [];
  const rawHouseData = d.hausdaten || d.house_data || d.houseData || [];

  return {
    titel: d.titel || d.title || (isDe ? 'Notfallkette & Wichtige Nummern' : 'Emergency Chain & Key Numbers'),
    untertitel:
      d.untertitel ||
      d.subtitle ||
      (isDe
        ? 'Ruhe bewahren – hier steht Schritt für Schritt, wen du anrufen kannst.'
        : 'Take a deep breath — tap any number below to call right away.'),
    notrufe: Array.isArray(rawHotlines)
      ? rawHotlines.map((item) => ({
          nummer: item.nummer || item.number || '',
          name: item.name || '',
          beschreibung: item.beschreibung || item.description || '',
        }))
      : [],
    kontaktkette: Array.isArray(rawContacts)
      ? rawContacts.map((p, idx) => ({
          stufe: p.stufe ?? p.priority ?? p.step ?? idx + 1,
          rolle: p.rolle || p.role || '',
          name: p.name || '',
          telefon: p.telefon || p.phone || '',
          hinweis: p.hinweis || p.note || '',
        }))
      : [],
    szenarien: Array.isArray(rawScenarios)
      ? rawScenarios.map((s) => ({
          icon: s.icon || '⚡',
          titel: s.titel || s.title || '',
          ort: s.ort || s.location || '',
          schritte: s.schritte || s.steps || [],
          anleitung_slug: s.anleitung_slug || s.guide_slug || s.guideSlug || '',
          notruf: s.notruf || s.hotline || '',
          notruf_label: s.notruf_label || s.hotline_label || '',
        }))
      : [],
    hausdaten: Array.isArray(rawHouseData)
      ? rawHouseData.map((r) => ({
          bezeichnung: r.bezeichnung || r.label || '',
          wert: r.wert || r.value || '',
        }))
      : [],
  };
}

function getEmergencyChain() {
  ensureContentDirectories();
  const emergencyFile = getEmergencyFile();
  const fileName = path.basename(emergencyFile);
  if (!fs.existsSync(emergencyFile)) {
    const starterYaml =
      APP_LANG === 'de'
        ? `titel: Notfallkette & Wichtige Nummern\nuntertitel: Ruhe bewahren – hier steht Schritt für Schritt, wen du anrufen kannst.\n\nnotrufe:\n  - nummer: "112"\n    name: Feuerwehr & Rettungsdienst\n    beschreibung: Bei Feuer, Rauch oder medizinischem Notfall.\n\nkontaktkette:\n  - stufe: 1\n    rolle: Zuerst anrufen\n    name: Hauptkontakt\n    telefon: "+49 170 0000000"\n    hinweis: Bei Bedarf zweimal anrufen.\n\nszenarien: []\nhausdaten: []\n`
        : `title: Emergency Chain & Key Numbers\nsubtitle: Take a deep breath — here is who to call and what to do step by step.\n\nhotlines:\n  - number: "112"\n    name: Emergency Services\n    description: Fire, medical emergency, or immediate danger (replace with 911 / 999 if needed).\n\ncontacts:\n  - priority: 1\n    role: Call first\n    name: Primary Contact\n    phone: "+1 555 0100"\n    note: Call twice in a row if silent mode is on.\n\nscenarios: []\nhouse_data: []\n`;
    return {
      data: normalizeEmergencyData({}),
      rawYaml: starterYaml,
      fileName,
    };
  }
  const rawYaml = fs.readFileSync(emergencyFile, 'utf8');
  const parsed = yaml.load(rawYaml) || {};
  return { data: normalizeEmergencyData(parsed), rawYaml, fileName };
}

function saveEmergencyChain(rawYaml) {
  ensureContentDirectories();
  const parsed = yaml.load(String(rawYaml || ''));
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(
      APP_LANG === 'de'
        ? 'Die YAML-Struktur für die Notfallkette ist leer oder ungültig.'
        : 'The emergency YAML structure is empty or invalid.'
    );
  }
  const emergencyFile = getEmergencyFile();
  fs.writeFileSync(emergencyFile, String(rawYaml), 'utf8');
  return {
    data: normalizeEmergencyData(parsed),
    rawYaml: String(rawYaml),
    fileName: path.basename(emergencyFile),
  };
}

module.exports = {
  APP_LANG,
  CONTENT_DIR,
  getGuidesDir,
  getImagesDir,
  getEmergencyFile,
  ensureContentDirectories,
  slugify,
  isValidSlug,
  listGuides,
  getGuide,
  saveGuide,
  deleteGuide,
  listGuideImages,
  saveGuideImage,
  deleteGuideImage,
  getEmergencyChain,
  saveEmergencyChain,
  renderMarkdownFragment,
  splitMarkdownIntoSteps,
};
