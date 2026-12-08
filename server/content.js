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

const FALLBACK_CONTENT_DIR = resolveDefaultContentDir();
const CONTENT_DIR = gitSync.getEffectiveContentDir(FALLBACK_CONTENT_DIR);
const GUIDES_DIR = path.join(CONTENT_DIR, 'anleitungen');
const IMAGES_DIR = path.join(CONTENT_DIR, 'bilder');
const EMERGENCY_FILE = path.join(CONTENT_DIR, 'notfallkette.yaml');
const SEED_DIR = path.resolve(process.env.SEED_DIR || path.join(__dirname, '..', 'content-seed'));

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

  const isEmpty =
    !fs.existsSync(GUIDES_DIR) &&
    !fs.existsSync(EMERGENCY_FILE) &&
    fs.existsSync(SEED_DIR) &&
    process.env.SEED_EXAMPLE_CONTENT !== 'false';

  if (isEmpty) {
    copyRecursiveSync(SEED_DIR, CONTENT_DIR);
  }

  fs.mkdirSync(GUIDES_DIR, { recursive: true });
  fs.mkdirSync(IMAGES_DIR, { recursive: true });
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
  const folderPath = assertInside(GUIDES_DIR, path.join(GUIDES_DIR, slug));
  const folderIndex = path.join(folderPath, 'index.md');
  if (fs.existsSync(folderIndex) && fs.statSync(folderIndex).isFile()) {
    return { type: 'folder', slug, dir: folderPath, filePath: folderIndex };
  }
  const flatFile = assertInside(GUIDES_DIR, path.join(GUIDES_DIR, `${slug}.md`));
  if (fs.existsSync(flatFile) && fs.statSync(flatFile).isFile()) {
    return { type: 'flat', slug, dir: GUIDES_DIR, filePath: flatFile };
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
  const cleanRel = trimmed.replace(/^\.\//, '');
  if (cleanRel.includes('..')) {
    return '';
  }
  const encodedParts = cleanRel.split('/').map((part) => encodeURIComponent(part)).join('/');
  if (guideType === 'folder') {
    return `/media/anleitungen/${encodeURIComponent(slug)}/${encodedParts}`;
  }
  return `/media/anleitungen/${encodedParts}`;
}

function preprocessCallouts(markdown) {
  const lines = String(markdown || '').split(/\r?\n/);
  const out = [];
  const calloutMap = {
    TIPP: { cls: 'tipp', label: 'Tipp', icon: '💡' },
    TIP: { cls: 'tipp', label: 'Tipp', icon: '💡' },
    HINWEIS: { cls: 'hinweis', label: 'Hinweis', icon: 'ℹ️' },
    NOTE: { cls: 'hinweis', label: 'Hinweis', icon: 'ℹ️' },
    WICHTIG: { cls: 'wichtig', label: 'Wichtig', icon: '⚠️' },
    IMPORTANT: { cls: 'wichtig', label: 'Wichtig', icon: '⚠️' },
    ACHTUNG: { cls: 'achtung', label: 'Achtung', icon: '🚨' },
    WARNUNG: { cls: 'achtung', label: 'Warnung', icon: '🚨' },
    WARNING: { cls: 'achtung', label: 'Achtung', icon: '🚨' },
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
    return `<figure class="guide-figure"><button type="button" class="guide-image-btn" data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-caption="${caption}" aria-label="Bild vergrößern: ${alt}"><img src="${escapeHtml(resolved)}" alt="${alt}" loading="lazy" /><span class="zoom-badge">🔍 Vergrößern</span></button>${text ? `<figcaption>${alt}</figcaption>` : ''}</figure>`;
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
      const cleanedTitle = rawTitle.replace(/^(?:Schritt\s+)?\d+[\.\:\-\)]\s*/i, '').trim() || rawTitle;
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
  const folderPath = assertInside(GUIDES_DIR, path.join(GUIDES_DIR, slug));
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
        url: `/media/anleitungen/${encodeURIComponent(slug)}/${encodeURIComponent(name)}`,
        size: stat.size,
        modified: stat.mtime.toISOString(),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'de'));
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

  return {
    titel: String(data.titel || data.title || slug).trim(),
    kategorie: String(data.kategorie || data.category || 'Allgemein').trim(),
    icon: String(data.icon || '📘').trim(),
    kurzbeschreibung: String(data.kurzbeschreibung || data.summary || fallbackSummary).trim(),
    dauer: String(data.dauer || data.duration || '').trim(),
    schwierigkeit: String(data.schwierigkeit || '').trim(),
    stichworte,
    notfall: Boolean(data.notfall || data.emergency),
    reihenfolge: Number.isFinite(Number(data.reihenfolge)) ? Number(data.reihenfolge) : 999,
    vorschaubild: data.vorschaubild ? String(data.vorschaubild).trim() : '',
  };
}

function listGuides() {
  ensureContentDirectories();
  const entries = fs.readdirSync(GUIDES_DIR, { withFileTypes: true });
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
    const folderPath = assertInside(GUIDES_DIR, path.join(GUIDES_DIR, slug));
    fs.mkdirSync(folderPath, { recursive: true });
    targetFile = path.join(folderPath, 'index.md');
  }

  const stichworte = Array.isArray(frontmatterInput.stichworte)
    ? frontmatterInput.stichworte.map((s) => String(s).trim()).filter(Boolean)
    : String(frontmatterInput.stichworte || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

  const cleanFm = {
    titel,
    kategorie: String(frontmatterInput.kategorie || 'Allgemein').trim() || 'Allgemein',
    icon: String(frontmatterInput.icon || '📘').trim() || '📘',
    kurzbeschreibung: String(frontmatterInput.kurzbeschreibung || '').trim(),
    dauer: String(frontmatterInput.dauer || '').trim(),
    schwierigkeit: String(frontmatterInput.schwierigkeit || '').trim(),
    stichworte,
    notfall: Boolean(frontmatterInput.notfall),
  };

  if (Number.isFinite(Number(frontmatterInput.reihenfolge)) && Number(frontmatterInput.reihenfolge) !== 999) {
    cleanFm.reihenfolge = Number(frontmatterInput.reihenfolge);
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

  const folderPath = assertInside(GUIDES_DIR, path.join(GUIDES_DIR, slug));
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
  return {
    name: fileName,
    url: `/media/anleitungen/${encodeURIComponent(slug)}/${encodeURIComponent(fileName)}`,
    markdown: `![Beschreibung hier ergänzen](${fileName})`,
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
  const folderPath = assertInside(GUIDES_DIR, path.join(GUIDES_DIR, slug));
  const targetPath = assertInside(folderPath, path.join(folderPath, safeName));
  if (!fs.existsSync(targetPath)) return false;
  fs.unlinkSync(targetPath);
  return true;
}

function getEmergencyChain() {
  ensureContentDirectories();
  if (!fs.existsSync(EMERGENCY_FILE)) {
    return {
      data: {
        titel: 'Notfallkette & Wichtige Nummern',
        untertitel: 'Ruhe bewahren – hier steht Schritt für Schritt, wen du anrufen kannst.',
        notrufe: [],
        kontaktkette: [],
        szenarien: [],
        hausdaten: [],
      },
      rawYaml: '',
    };
  }
  const rawYaml = fs.readFileSync(EMERGENCY_FILE, 'utf8');
  const data = yaml.load(rawYaml) || {};
  return { data, rawYaml };
}

function saveEmergencyChain(rawYaml) {
  ensureContentDirectories();
  const parsed = yaml.load(String(rawYaml || ''));
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Die YAML-Struktur für die Notfallkette ist leer oder ungültig.');
  }
  fs.writeFileSync(EMERGENCY_FILE, String(rawYaml), 'utf8');
  return { data: parsed, rawYaml: String(rawYaml) };
}

module.exports = {
  CONTENT_DIR,
  GUIDES_DIR,
  IMAGES_DIR,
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
