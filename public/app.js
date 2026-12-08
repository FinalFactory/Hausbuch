(() => {
  'use strict';

  const STORAGE_BUNDLE_KEY = 'hausbuch_offline_bundle_v1';
  const STORAGE_PROGRESS_PREFIX = 'hausbuch_progress_';
  const STORAGE_MANAGE_KEY = 'hausbuch_manage_mode';

  const state = {
    guides: [],
    guideDetails: {},
    emergency: null,
    syncedAt: null,
    isOffline: !navigator.onLine,
    isSyncing: false,
    manageMode: localStorage.getItem(STORAGE_MANAGE_KEY) === '1',
    searchQuery: '',
    selectedCategory: 'Alle',
    focusMode: false,
    focusStepIndex: 0,
    currentRoute: '',
  };

  const els = {
    main: document.getElementById('app-main'),
    offlineBanner: document.getElementById('offline-banner'),
    offlineBannerText: document.getElementById('offline-banner-text'),
    syncStatusPill: document.getElementById('sync-status-pill'),
    syncStatusText: document.getElementById('sync-status-text'),
    btnSyncNow: document.getElementById('btn-sync-now'),
    btnToggleManage: document.getElementById('btn-toggle-manage'),
    lightbox: document.getElementById('lightbox'),
    lightboxImg: document.getElementById('lightbox-img'),
    lightboxCaption: document.getElementById('lightbox-caption'),
    lightboxClose: document.getElementById('lightbox-close'),
    toastContainer: document.getElementById('toast-container'),
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.textContent = message;
    els.toastContainer.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 3200);
  }

  function formatDateDe(isoString) {
    if (!isoString) return 'unbekannt';
    try {
      const d = new Date(isoString);
      return d.toLocaleString('de-DE', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (_e) {
      return isoString;
    }
  }

  function formatTelHref(phone) {
    const cleaned = String(phone || '').replace(/[^\d+]/g, '');
    return cleaned ? `tel:${cleaned}` : '#';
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

  // ---- Offline Cache & PWA Sync ----

  function loadBundleFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_BUNDLE_KEY);
      if (!raw) return false;
      const bundle = JSON.parse(raw);
      if (bundle && Array.isArray(bundle.guides)) {
        state.guides = bundle.guides;
        state.guideDetails = bundle.guideDetails || {};
        state.emergency = bundle.emergency || null;
        state.syncedAt = bundle.syncedAt || null;
        return true;
      }
    } catch (_err) {
      // Ignore corrupt cache
    }
    return false;
  }

  function saveBundleToLocalStorage(bundle) {
    try {
      localStorage.setItem(STORAGE_BUNDLE_KEY, JSON.stringify(bundle));
    } catch (_err) {
      // Storage quota fallback: still works via Service Worker cache
    }
  }

  async function prefetchMediaInBrowser(mediaUrls) {
    if (!Array.isArray(mediaUrls) || mediaUrls.length === 0) return;

    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'PREFETCH_MEDIA',
        urls: mediaUrls,
      });
    }

    if ('caches' in window) {
      try {
        const cache = await caches.open('hausbuch-media-v1');
        await Promise.all(
          mediaUrls.map(async (url) => {
            try {
              const res = await fetch(url, { cache: 'no-cache' });
              if (res.ok) await cache.put(url, res.clone());
            } catch (_e) {
              // Ignore single media failure
            }
          })
        );
      } catch (_e) {
        // Cache API unavailable on non-HTTPS LAN IP
      }
    }
  }

  function updateOfflineUI() {
    const syncTime = state.syncedAt ? formatDateDe(state.syncedAt) : null;

    if (state.isOffline) {
      els.offlineBanner.classList.remove('hidden');
      els.offlineBannerText.textContent = syncTime
        ? `Offline-Modus – alle Anleitungen & Bilder lokal verfügbar (Stand: ${syncTime}).`
        : 'Offline-Modus – es werden zwischengespeicherte Inhalte angezeigt.';
      els.syncStatusPill.classList.add('is-offline');
      els.syncStatusPill.classList.remove('is-syncing');
      els.syncStatusText.textContent = syncTime
        ? `Offline bereit · Stand: ${syncTime}`
        : 'Offline (keine Verbindung zum Server)';
    } else if (state.isSyncing) {
      els.offlineBanner.classList.add('hidden');
      els.syncStatusPill.classList.remove('is-offline');
      els.syncStatusPill.classList.add('is-syncing');
      els.syncStatusText.textContent = 'Aktualisiere Offline-Speicher …';
    } else {
      els.offlineBanner.classList.add('hidden');
      els.syncStatusPill.classList.remove('is-offline', 'is-syncing');
      els.syncStatusText.textContent = syncTime
        ? `Offline bereit ✓ · Aktualisiert: ${syncTime}`
        : 'Online verbunden';
    }
  }

  async function syncOfflineBundle({ silent = true } = {}) {
    state.isSyncing = true;
    updateOfflineUI();

    try {
      const res = await fetch('/api/offline-bundle', { cache: 'no-store' });
      if (!res.ok) throw new Error('Server antwortet nicht');
      const bundle = await res.json();

      state.guides = bundle.guides || [];
      state.guideDetails = bundle.guideDetails || {};
      state.emergency = bundle.emergency || null;
      state.syncedAt = bundle.syncedAt || new Date().toISOString();
      state.isOffline = false;

      saveBundleToLocalStorage(bundle);
      await prefetchMediaInBrowser(bundle.mediaUrls || []);

      if (!silent) {
        showToast('Alle Anleitungen & Bilder sind jetzt offline gespeichert.');
      }
      return true;
    } catch (_err) {
      state.isOffline = true;
      if (!silent) {
        showToast('Server nicht erreichbar – Offline-Stand bleibt aktiv.', 'error');
      }
      return false;
    } finally {
      state.isSyncing = false;
      updateOfflineUI();
    }
  }

  async function registerServiceWorker() {
    if ('storage' in navigator && typeof navigator.storage.persist === 'function') {
      try {
        await navigator.storage.persist();
      } catch (_e) {
        // Optional
      }
    }
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/sw.js');
      } catch (_err) {
        // Läuft z. B. über unverschlüsseltes LAN-HTTP weiter mit localStorage-Fallback
      }
    }
  }

  // ---- Step Progress (localStorage) ----

  function getStepProgress(slug) {
    try {
      const raw = localStorage.getItem(STORAGE_PROGRESS_PREFIX + slug);
      const parsed = JSON.parse(raw || '[]');
      return new Set(Array.isArray(parsed) ? parsed : []);
    } catch (_e) {
      return new Set();
    }
  }

  function saveStepProgress(slug, doneSet) {
    try {
      localStorage.setItem(STORAGE_PROGRESS_PREFIX + slug, JSON.stringify(Array.from(doneSet)));
    } catch (_e) {
      // Ignore
    }
  }

  // ---- Lightbox ----

  function openLightbox(src, caption) {
    els.lightboxImg.src = src;
    els.lightboxImg.alt = caption || 'Screenshot';
    els.lightboxCaption.textContent = caption || '';
    els.lightbox.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    els.lightbox.classList.add('hidden');
    els.lightboxImg.src = '';
    document.body.style.overflow = '';
  }

  // ---- Manage Mode ----

  function updateManageButton() {
    els.btnToggleManage.classList.toggle('active', state.manageMode);
    els.btnToggleManage.setAttribute('aria-pressed', state.manageMode ? 'true' : 'false');
    els.btnToggleManage.textContent = state.manageMode
      ? '✏️ Bearbeiten-Modus: An'
      : '✏️ Bearbeiten-Modus: Aus';
  }

  // ---- Navigation Highlight ----

  function updateNavActive(route) {
    document.querySelectorAll('[data-nav]').forEach((el) => {
      const target = el.getAttribute('data-nav');
      const isActive =
        (target === 'home' && (route === '' || route === '/' || route.startsWith('/anleitung'))) ||
        (target === 'notfall' && route.startsWith('/notfall'));
      el.classList.toggle('active', isActive);
    });
  }

  // ---- Views ----

  function renderHome() {
    const categories = ['Alle'];
    const seenCat = new Set();
    for (const g of state.guides) {
      if (g.kategorie && !seenCat.has(g.kategorie)) {
        seenCat.add(g.kategorie);
        categories.push(g.kategorie);
      }
    }
    if (!categories.includes(state.selectedCategory)) {
      state.selectedCategory = 'Alle';
    }

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.guides.filter((g) => {
      if (state.selectedCategory !== 'Alle' && g.kategorie !== state.selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (g.suchtext || '').includes(q);
    });

    const manageBar = state.manageMode
      ? `
        <div class="manage-toolbar">
          <span class="manage-toolbar-text">Bearbeiten-Modus aktiv – du kannst Anleitungen schreiben, Screenshots einfügen oder die Notfallkette ändern.</span>
          <a href="#/bearbeiten" class="btn btn-primary btn-sm">+ Neue Anleitung</a>
          <a href="#/notfall-bearbeiten" class="btn btn-sm">Notfallkette bearbeiten</a>
        </div>
      `
      : '';

    const cardsHtml =
      filtered.length === 0
        ? `
          <div class="empty-state">
            <p style="font-size: 2rem; margin: 0 0 8px;">🔎</p>
            <p><strong>Keine passende Anleitung gefunden.</strong></p>
            <p>Versuche ein anderes Stichwort oder schau direkt in die <a href="#/notfall">Notfallkette</a>.</p>
          </div>
        `
        : `<div class="guide-grid">${filtered.map(renderGuideCard).join('')}</div>`;

    els.main.innerHTML = `
      <section class="hero-card">
        <div class="hero-top">
          <div class="hero-copy">
            <h1>Alles für Zuhause – ruhig &amp; Schritt für Schritt</h1>
            <p>Wenn etwas hängt, blinkt oder ausfällt: Einfach die passende Anleitung auswählen und in Ruhe Punkt für Punkt durchgehen. Alles funktioniert auch ohne Internet.</p>
          </div>
          <a href="#/notfall" class="hero-emergency-box">
            <span class="hero-emergency-icon" aria-hidden="true">🚨</span>
            <div>
              <strong>Dringender Notfall?</strong>
              <span>Notfallkette, wichtige Nummern &amp; Soforthilfe öffnen →</span>
            </div>
          </a>
        </div>

        <div class="search-bar-wrap">
          <span class="search-icon" aria-hidden="true">🔍</span>
          <input
            type="search"
            id="search-input"
            class="search-input"
            placeholder="Wonach suchst du? z. B. WLAN, Router, Sicherung, Heizung, Fernseher …"
            value="${escapeHtml(state.searchQuery)}"
            autocomplete="off"
          />
          ${
            state.searchQuery
              ? '<button type="button" id="search-clear" class="search-clear" aria-label="Suche leeren">✕</button>'
              : ''
          }
        </div>
      </section>

      ${manageBar}

      <div class="filter-row">
        <div class="category-pills" role="tablist" aria-label="Kategorien">
          ${categories
            .map(
              (cat) => `
              <button
                type="button"
                class="pill-btn ${state.selectedCategory === cat ? 'active' : ''}"
                data-category="${escapeHtml(cat)}"
              >${escapeHtml(cat)}</button>
            `
            )
            .join('')}
        </div>
      </div>

      ${cardsHtml}
    `;

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        state.searchQuery = e.target.value;
        const pos = e.target.selectionStart;
        renderHome();
        const nextInput = document.getElementById('search-input');
        if (nextInput) {
          nextInput.focus();
          try {
            nextInput.setSelectionRange(pos, pos);
          } catch (_err) {
            // Ignore
          }
        }
      });
    }

    const searchClear = document.getElementById('search-clear');
    if (searchClear) {
      searchClear.addEventListener('click', () => {
        state.searchQuery = '';
        renderHome();
      });
    }

    document.querySelectorAll('[data-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.selectedCategory = btn.getAttribute('data-category');
        renderHome();
      });
    });

    document.querySelectorAll('[data-delete-guide]').forEach((btn) => {
      btn.addEventListener('click', async (e) => {
        e.preventDefault();
        e.stopPropagation();
        const slug = btn.getAttribute('data-delete-guide');
        const title = btn.getAttribute('data-delete-title');
        if (!confirm(`Anleitung „${title}“ wirklich löschen?`)) return;
        try {
          const res = await fetch(`/api/guides/${encodeURIComponent(slug)}`, { method: 'DELETE' });
          if (!res.ok) throw new Error('Löschen fehlgeschlagen');
          showToast('Anleitung wurde gelöscht.');
          await syncOfflineBundle({ silent: true });
          renderHome();
        } catch (err) {
          showToast(err.message || 'Konnte nicht gelöscht werden (offline?).', 'error');
        }
      });
    });
  }

  function renderGuideCard(guide) {
    const thumbHtml = guide.vorschaubild
      ? `<div class="guide-card-thumb"><img src="${escapeHtml(guide.vorschaubild)}" alt="${escapeHtml(guide.titel)}" loading="lazy" /></div>`
      : `<div class="guide-card-thumb placeholder" aria-hidden="true">${escapeHtml(guide.icon || '📘')}</div>`;

    const stepLabel =
      guide.schritteAnzahl > 0
        ? `${guide.schritteAnzahl} ${guide.schritteAnzahl === 1 ? 'Schritt' : 'Schritte'}`
        : 'Übersicht';
    const metaInfo = [stepLabel, guide.dauer].filter(Boolean).join(' · ');

    const editStrip = state.manageMode
      ? `
        <div class="card-edit-overlay">
          <a href="#/bearbeiten/${encodeURIComponent(guide.slug)}" class="btn btn-sm" style="flex:1;">✏️ Bearbeiten</a>
          <button type="button" class="btn btn-sm btn-soft-danger" data-delete-guide="${escapeHtml(guide.slug)}" data-delete-title="${escapeHtml(guide.titel)}">Löschen</button>
        </div>
      `
      : '';

    return `
      <article class="guide-card ${guide.notfall ? 'is-emergency' : ''}">
        <a href="#/anleitung/${encodeURIComponent(guide.slug)}" style="display:flex;flex-direction:column;flex:1;color:inherit;text-decoration:none;">
          ${thumbHtml}
          <div class="guide-card-body">
            <div class="guide-card-meta-top">
              <span class="category-badge">${escapeHtml(guide.icon || '📘')} ${escapeHtml(guide.kategorie || 'Allgemein')}</span>
              ${guide.notfall ? '<span class="category-badge badge-emergency">Wichtig</span>' : ''}
            </div>
            <h2>${escapeHtml(guide.titel)}</h2>
            <p>${escapeHtml(guide.kurzbeschreibung || '')}</p>
            <div class="guide-card-footer">
              <span>${escapeHtml(metaInfo)}</span>
              <span class="guide-card-cta">Öffnen →</span>
            </div>
          </div>
        </a>
        ${editStrip}
      </article>
    `;
  }

  async function renderGuideDetail(slug) {
    let guide = state.guideDetails[slug] || null;

    if (!state.isOffline) {
      try {
        const res = await fetch(`/api/guides/${encodeURIComponent(slug)}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          guide = data.guide;
          state.guideDetails[slug] = guide;
        }
      } catch (_err) {
        // Fallback auf Offline-Cache
      }
    }

    if (!guide) {
      els.main.innerHTML = `
        <div class="empty-state">
          <p style="font-size: 2rem; margin: 0 0 8px;">📘</p>
          <h2>Anleitung nicht gefunden</h2>
          <p>Diese Anleitung existiert nicht oder wurde noch nicht offline gespeichert.</p>
          <a href="#/" class="btn btn-primary" style="margin-top: 12px;">← Zurück zur Übersicht</a>
        </div>
      `;
      return;
    }

    const steps = guide.steps || [];
    const doneSet = getStepProgress(slug);
    const doneCount = steps.filter((s) => doneSet.has(s.number)).length;
    const progressPct = steps.length > 0 ? Math.round((doneCount / steps.length) * 100) : 0;

    if (state.focusStepIndex >= steps.length) {
      state.focusStepIndex = Math.max(0, steps.length - 1);
    }

    const visibleSteps = state.focusMode && steps.length > 0 ? [steps[state.focusStepIndex]] : steps;

    const stepsHtml =
      steps.length > 0
        ? `
          <div class="steps-list">
            ${visibleSteps
              .map((step) => {
                const isDone = doneSet.has(step.number);
                return `
                  <section class="step-card ${isDone ? 'is-done' : ''}" data-step-card="${step.number}">
                    <div class="step-header">
                      <div class="step-title-group">
                        <span class="step-number">${isDone ? '✓' : step.number}</span>
                        <h2 class="step-title">${escapeHtml(step.title)}</h2>
                      </div>
                      <button type="button" class="step-check-btn" data-toggle-step="${step.number}">
                        <span>${isDone ? '✓ Erledigt' : 'Als erledigt abhaken'}</span>
                      </button>
                    </div>
                    <div class="step-body">${step.html}</div>
                  </section>
                `;
              })
              .join('')}
          </div>
          ${
            state.focusMode && steps.length > 1
              ? `
                <div class="focus-nav">
                  <button type="button" class="btn btn-lg" id="btn-focus-prev" ${state.focusStepIndex === 0 ? 'disabled' : ''}>← Vorheriger Schritt</button>
                  <span class="focus-indicator">Schritt ${state.focusStepIndex + 1} von ${steps.length}</span>
                  <button type="button" class="btn btn-primary btn-lg" id="btn-focus-next" ${state.focusStepIndex >= steps.length - 1 ? 'disabled' : ''}>Nächster Schritt →</button>
                </div>
              `
              : ''
          }
        `
        : '';

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="#/" class="back-link">← Alle Anleitungen</a>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="btn-print-guide">🖨️ Drucken</button>
          ${
            state.manageMode
              ? `<a href="#/bearbeiten/${encodeURIComponent(slug)}" class="btn btn-primary btn-sm">✏️ Bearbeiten</a>`
              : ''
          }
        </div>
      </div>

      <article>
        <header class="guide-header-card">
          <div class="guide-header-top">
            <div class="guide-big-icon" aria-hidden="true">${escapeHtml(guide.icon || '📘')}</div>
            <div>
              <h1>${escapeHtml(guide.titel)}</h1>
              ${guide.kurzbeschreibung ? `<p class="guide-subtitle">${escapeHtml(guide.kurzbeschreibung)}</p>` : ''}
            </div>
          </div>

          <div class="guide-meta-strip">
            <span class="meta-chip">📂 ${escapeHtml(guide.kategorie || 'Allgemein')}</span>
            ${steps.length > 0 ? `<span class="meta-chip">✅ ${steps.length} ${steps.length === 1 ? 'Schritt' : 'Schritte'}</span>` : ''}
            ${guide.dauer ? `<span class="meta-chip">⏱️ ${escapeHtml(guide.dauer)}</span>` : ''}
            ${guide.schwierigkeit ? `<span class="meta-chip">⭐ ${escapeHtml(guide.schwierigkeit)}</span>` : ''}
          </div>

          ${
            steps.length > 0
              ? `
                <div class="guide-controls">
                  <div class="progress-block">
                    <div class="progress-label-row">
                      <span>Fortschritt: ${doneCount} von ${steps.length} erledigt</span>
                      ${
                        doneCount > 0
                          ? '<button type="button" id="btn-reset-progress" class="footer-link-btn">Zurücksetzen</button>'
                          : ''
                      }
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${progressPct}%"></div>
                    </div>
                  </div>

                  ${
                    steps.length > 1
                      ? `
                        <div class="mode-switch" role="group" aria-label="Ansichtsmodus">
                          <button type="button" class="mode-btn ${!state.focusMode ? 'active' : ''}" data-mode="all">Alle Schritte</button>
                          <button type="button" class="mode-btn ${state.focusMode ? 'active' : ''}" data-mode="focus">Einzelschritt</button>
                        </div>
                      `
                      : ''
                  }
                </div>
              `
              : ''
          }
        </header>

        ${guide.introHtml ? `<div class="guide-intro">${guide.introHtml}</div>` : ''}

        ${stepsHtml}

        <div class="guide-help-footer">
          <div>
            <h3>Hat es nicht geklappt oder bist du unsicher?</h3>
            <p>Kein Problem – in der Notfallkette findest du sofort die richtige Nummer.</p>
          </div>
          <a href="#/notfall" class="btn btn-danger">🚨 Notfallkette öffnen</a>
        </div>
      </article>
    `;

    // Events
    document.getElementById('btn-print-guide')?.addEventListener('click', () => window.print());

    document.getElementById('btn-reset-progress')?.addEventListener('click', () => {
      saveStepProgress(slug, new Set());
      renderGuideDetail(slug);
    });

    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.focusMode = btn.getAttribute('data-mode') === 'focus';
        renderGuideDetail(slug);
      });
    });

    document.querySelectorAll('[data-toggle-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const num = Number(btn.getAttribute('data-toggle-step'));
        const nextSet = getStepProgress(slug);
        if (nextSet.has(num)) {
          nextSet.delete(num);
        } else {
          nextSet.add(num);
          if (state.focusMode && state.focusStepIndex < steps.length - 1) {
            state.focusStepIndex += 1;
          }
        }
        saveStepProgress(slug, nextSet);
        renderGuideDetail(slug);
      });
    });

    document.getElementById('btn-focus-prev')?.addEventListener('click', () => {
      if (state.focusStepIndex > 0) {
        state.focusStepIndex -= 1;
        renderGuideDetail(slug);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    document.getElementById('btn-focus-next')?.addEventListener('click', () => {
      if (state.focusStepIndex < steps.length - 1) {
        state.focusStepIndex += 1;
        renderGuideDetail(slug);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });

    bindLightboxButtons();
  }

  function bindLightboxButtons() {
    document.querySelectorAll('[data-lightbox-src]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLightbox(
          btn.getAttribute('data-lightbox-src'),
          btn.getAttribute('data-lightbox-caption') || ''
        );
      });
    });
  }

  async function renderEmergency() {
    let emergency = state.emergency;
    if (!state.isOffline) {
      try {
        const res = await fetch('/api/emergency', { cache: 'no-store' });
        if (res.ok) {
          emergency = await res.json();
          state.emergency = emergency;
        }
      } catch (_err) {
        // Offline fallback
      }
    }

    const data = emergency?.data || {};
    const notrufe = Array.isArray(data.notrufe) ? data.notrufe : [];
    const kontaktkette = Array.isArray(data.kontaktkette) ? data.kontaktkette : [];
    const szenarien = Array.isArray(data.szenarien) ? data.szenarien : [];
    const hausdaten = Array.isArray(data.hausdaten) ? data.hausdaten : [];

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="#/" class="back-link">← Alle Anleitungen</a>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="btn-print-emergency">🖨️ Notfallblatt drucken</button>
          ${
            state.manageMode
              ? '<a href="#/notfall-bearbeiten" class="btn btn-primary btn-sm">✏️ Notfallkette bearbeiten</a>'
              : ''
          }
        </div>
      </div>

      <section class="emergency-hero">
        <h1>🚨 ${escapeHtml(data.titel || 'Notfallkette & Wichtige Nummern')}</h1>
        <p>${escapeHtml(data.untertitel || 'Ruhe bewahren – tippe einfach auf eine Nummer, um direkt anzurufen.')}</p>
      </section>

      ${
        notrufe.length > 0
          ? `
            <h2 class="section-heading">📞 Sofort-Notruf (Bei akuter Gefahr)</h2>
            <div class="hotline-grid">
              ${notrufe
                .map(
                  (item) => `
                  <a href="${formatTelHref(item.nummer)}" class="hotline-card">
                    <span class="hotline-number">${escapeHtml(item.nummer)}</span>
                    <span class="hotline-name">${escapeHtml(item.name)}</span>
                    <span class="hotline-desc">${escapeHtml(item.beschreibung || '')}</span>
                  </a>
                `
                )
                .join('')}
            </div>
          `
          : ''
      }

      ${
        kontaktkette.length > 0
          ? `
            <h2 class="section-heading">🔗 Unsere Notfallkette – Wen zuerst anrufen?</h2>
            <div class="chain-list">
              ${kontaktkette
                .map(
                  (person, idx) => `
                  <div class="chain-card priority-${person.stufe || idx + 1}">
                    <div class="chain-step-badge">${escapeHtml(person.stufe || idx + 1)}</div>
                    <div class="chain-info">
                      ${person.rolle ? `<span class="chain-role">${escapeHtml(person.rolle)}</span>` : ''}
                      <h3>${escapeHtml(person.name)}</h3>
                      <div class="chain-phone-text">${escapeHtml(person.telefon || '')}</div>
                      ${person.hinweis ? `<p class="chain-note">${escapeHtml(person.hinweis)}</p>` : ''}
                    </div>
                    <div class="chain-actions">
                      ${
                        person.telefon
                          ? `<a href="${formatTelHref(person.telefon)}" class="btn btn-primary btn-sm">📞 Anrufen</a>`
                          : ''
                      }
                      ${
                        person.telefon
                          ? `<button type="button" class="btn btn-sm" data-copy="${escapeHtml(person.telefon)}">📋 Kopieren</button>`
                          : ''
                      }
                    </div>
                  </div>
                `
                )
                .join('')}
            </div>
          `
          : ''
      }

      ${
        szenarien.length > 0
          ? `
            <h2 class="section-heading">⚡ Was tun wenn …? (Sofort-Checklisten)</h2>
            <div class="scenario-grid">
              ${szenarien
                .map(
                  (sz) => `
                  <article class="scenario-card">
                    <h3><span aria-hidden="true">${escapeHtml(sz.icon || '⚡')}</span> ${escapeHtml(sz.titel)}</h3>
                    ${sz.ort ? `<div class="scenario-location"><strong>📍 Wo:</strong> ${escapeHtml(sz.ort)}</div>` : ''}
                    ${
                      Array.isArray(sz.schritte) && sz.schritte.length > 0
                        ? `<ol class="scenario-steps">${sz.schritte.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>`
                        : ''
                    }
                    <div class="scenario-links">
                      ${
                        sz.anleitung_slug
                          ? `<a href="#/anleitung/${encodeURIComponent(sz.anleitung_slug)}" class="btn btn-primary btn-sm">📘 Ausführliche Anleitung</a>`
                          : ''
                      }
                      ${
                        sz.notruf
                          ? `<a href="${formatTelHref(sz.notruf)}" class="btn btn-soft-danger btn-sm">📞 ${escapeHtml(sz.notruf_label || sz.notruf)}</a>`
                          : ''
                      }
                    </div>
                  </article>
                `
                )
                .join('')}
            </div>
          `
          : ''
      }

      ${
        hausdaten.length > 0
          ? `
            <h2 class="section-heading">🏠 Wichtige Hausdaten (für Telefonate / Notruf)</h2>
            <div class="house-data-grid">
              ${hausdaten
                .map(
                  (row) => `
                  <div class="house-data-card">
                    <div>
                      <div class="house-data-label">${escapeHtml(row.bezeichnung)}</div>
                      <div class="house-data-value">${escapeHtml(row.wert)}</div>
                    </div>
                    <button type="button" class="btn btn-sm" data-copy="${escapeHtml(row.wert)}" title="In Zwischenablage kopieren">📋</button>
                  </div>
                `
                )
                .join('')}
            </div>
          `
          : ''
      }
    `;

    document.getElementById('btn-print-emergency')?.addEventListener('click', () => window.print());

    document.querySelectorAll('[data-copy]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const val = btn.getAttribute('data-copy');
        try {
          await navigator.clipboard.writeText(val);
          showToast(`Kopiert: ${val}`);
        } catch (_e) {
          showToast('Konnte nicht kopiert werden.', 'error');
        }
      });
    });
  }

  // ---- Guide Editor (Markdown + Screenshot Paste/Drop) ----

  async function renderGuideEditor(existingSlug) {
    if (state.isOffline) {
      els.main.innerHTML = `
        <div class="empty-state">
          <h2>Im Offline-Modus nicht bearbeitbar</h2>
          <p>Sobald wieder eine Verbindung zum Server besteht, kannst du Anleitungen bearbeiten und neue Screenshots hochladen.</p>
          <a href="#/" class="btn btn-primary" style="margin-top:12px;">← Zurück zur Übersicht</a>
        </div>
      `;
      return;
    }

    let guide = null;
    if (existingSlug) {
      try {
        const res = await fetch(`/api/guides/${encodeURIComponent(existingSlug)}`, { cache: 'no-store' });
        if (res.ok) {
          guide = (await res.json()).guide;
        }
      } catch (_err) {
        // Handle below
      }
    }

    const isNew = !guide;
    let currentSlug = guide ? guide.slug : '';
    let currentImages = guide ? [...(guide.images || [])] : [];

    const defaultMarkdown = isNew
      ? `> [!TIPP]\n> Kurzer beruhigender Hinweis vorab.\n\n## 1. Ersten Schritt prüfen\nBeschreibe hier ganz einfach den ersten Schritt.\n\n## 2. Zweiten Schritt ausführen\nHier kannst du per **Strg+V** direkt einen Screenshot einfügen oder ein Bild per Drag & Drop hineinziehen.\n`
      : guide.rawBody;

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="${guide ? `#/anleitung/${encodeURIComponent(guide.slug)}` : '#/'}" class="back-link">← Abbrechen</a>
      </div>

      <section class="editor-card">
        <div class="editor-header">
          <h1>${isNew ? 'Neue Anleitung erstellen' : `Anleitung bearbeiten: ${escapeHtml(guide.titel)}`}</h1>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-primary" id="btn-save-guide">💾 Speichern</button>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="ed-titel">Titel *</label>
            <input id="ed-titel" class="form-input" type="text" placeholder="z. B. WLAN & Router neu starten" value="${escapeHtml(guide?.titel || '')}" />
          </div>

          <div class="form-field">
            <label for="ed-kategorie">Kategorie</label>
            <input id="ed-kategorie" class="form-input" type="text" placeholder="z. B. Technik & WLAN, Haus & Heizung, Küche" value="${escapeHtml(guide?.kategorie || 'Technik & WLAN')}" />
          </div>

          <div class="form-field">
            <label for="ed-icon">Symbol (Emoji)</label>
            <input id="ed-icon" class="form-input" type="text" placeholder="📶" value="${escapeHtml(guide?.icon || '📘')}" />
          </div>

          <div class="form-field">
            <label for="ed-dauer">Ungefähre Dauer</label>
            <input id="ed-dauer" class="form-input" type="text" placeholder="z. B. ca. 3 Min." value="${escapeHtml(guide?.dauer || 'ca. 3 Min.')}" />
          </div>

          <div class="form-field full">
            <label for="ed-kurz">Kurzbeschreibung (erscheint auf der Karte)</label>
            <input id="ed-kurz" class="form-input" type="text" placeholder="Wann hilft diese Anleitung?" value="${escapeHtml(guide?.kurzbeschreibung || '')}" />
          </div>

          <div class="form-field">
            <label for="ed-stichworte">Such-Stichworte (mit Komma trennen)</label>
            <input id="ed-stichworte" class="form-input" type="text" placeholder="wlan, fritzbox, internet, offline" value="${escapeHtml((guide?.stichworte || []).join(', '))}" />
          </div>

          <div class="form-field" style="justify-content:flex-end;">
            <label class="form-checkbox-row">
              <input id="ed-notfall" type="checkbox" ${guide?.notfall ? 'checked' : ''} />
              <span>Als wichtig / Notfall-Anleitung oben anpinnen</span>
            </label>
          </div>
        </div>

        <div class="dropzone" id="image-dropzone">
          <p><strong>📷 Screenshots einfach einfügen:</strong> Bild hier hineinziehen, auswählen oder direkt im Textfeld mit <strong>Strg+V</strong> aus der Zwischenablage einfügen.</p>
          <input type="file" id="image-file-input" accept="image/*" multiple class="hidden" />
          <button type="button" class="btn btn-sm" id="btn-pick-image">Bild vom Gerät wählen</button>
        </div>

        <div id="editor-image-gallery" class="image-gallery"></div>

        <div class="editor-tabs">
          <button type="button" class="mode-btn active" data-ed-tab="write">Schreiben (Markdown)</button>
          <button type="button" class="mode-btn" data-ed-tab="preview">Vorschau ansehen</button>
        </div>

        <div id="ed-write-pane">
          <div class="editor-toolbar">
            <button type="button" class="btn btn-sm" data-insert="\n\n## Nächster Schritt\nBeschreibe hier, was zu tun ist.\n">+ Schritt</button>
            <button type="button" class="btn btn-sm" data-insert="\n\n> [!TIPP]\n> Hilfreicher Tipp hier.\n">+ Tipp-Box</button>
            <button type="button" class="btn btn-sm" data-insert="\n\n> [!WICHTIG]\n> Wichtiger Hinweis hier.\n">+ Wichtig-Box</button>
            <button type="button" class="btn btn-sm" data-insert="\n\n> [!ACHTUNG]\n> Warnung oder Vorsichtshinweis hier.\n">+ Achtung-Box</button>
          </div>
          <textarea id="ed-markdown" class="form-textarea" placeholder="## 1. Erster Schritt&#10;Text …">${escapeHtml(defaultMarkdown)}</textarea>
          <p style="font-size:0.83rem;color:var(--text-muted);margin:8px 0 0;">
            Tipp: Jede Überschrift mit <code>## Titel</code> wird automatisch als eigene nummerierte Schritt-Karte zum Abhaken dargestellt.
          </p>
        </div>

        <div id="ed-preview-pane" class="preview-pane hidden"></div>
      </section>
    `;

    const titleInput = document.getElementById('ed-titel');
    const mdTextarea = document.getElementById('ed-markdown');
    const galleryEl = document.getElementById('editor-image-gallery');
    const dropzone = document.getElementById('image-dropzone');
    const fileInput = document.getElementById('image-file-input');

    function ensureSlugForUpload() {
      if (currentSlug) return currentSlug;
      const derived = slugify(titleInput.value);
      if (!derived) {
        showToast('Bitte gib zuerst oben einen Titel ein, bevor du Screenshots einfügst.', 'error');
        titleInput.focus();
        return null;
      }
      currentSlug = derived;
      return currentSlug;
    }

    function insertAtCursor(text) {
      const start = mdTextarea.selectionStart;
      const end = mdTextarea.selectionEnd;
      const val = mdTextarea.value;
      mdTextarea.value = val.slice(0, start) + text + val.slice(end);
      const nextPos = start + text.length;
      mdTextarea.focus();
      mdTextarea.setSelectionRange(nextPos, nextPos);
    }

    function renderGallery() {
      if (currentImages.length === 0) {
        galleryEl.innerHTML = '';
        return;
      }
      galleryEl.innerHTML = currentImages
        .map(
          (img) => `
          <div class="image-tile">
            <img src="${escapeHtml(img.url)}" alt="${escapeHtml(img.name)}" />
            <div class="image-tile-meta">
              <span class="image-tile-name" title="${escapeHtml(img.name)}">${escapeHtml(img.name)}</span>
              <div class="image-tile-actions">
                <button type="button" class="btn btn-sm" style="flex:1;padding:4px 6px;font-size:0.76rem;" data-insert-img="${escapeHtml(img.name)}">Einfügen</button>
                <button type="button" class="btn btn-sm btn-soft-danger" style="padding:4px 7px;font-size:0.76rem;" data-remove-img="${escapeHtml(img.name)}">✕</button>
              </div>
            </div>
          </div>
        `
        )
        .join('');

      galleryEl.querySelectorAll('[data-insert-img]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const name = btn.getAttribute('data-insert-img');
          insertAtCursor(`\n\n![Beschreibung](${name})\n`);
        });
      });

      galleryEl.querySelectorAll('[data-remove-img]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const name = btn.getAttribute('data-remove-img');
          if (!currentSlug) return;
          if (!confirm(`Bild „${name}“ wirklich entfernen?`)) return;
          try {
            const res = await fetch(
              `/api/guides/${encodeURIComponent(currentSlug)}/images/${encodeURIComponent(name)}`,
              { method: 'DELETE' }
            );
            if (!res.ok) throw new Error('Bild konnte nicht gelöscht werden');
            const data = await res.json();
            currentImages = data.images || [];
            renderGallery();
            showToast('Bild entfernt.');
          } catch (err) {
            showToast(err.message, 'error');
          }
        });
      });
    }

    async function uploadImageFiles(files) {
      const slug = ensureSlugForUpload();
      if (!slug) return;
      for (const file of files) {
        if (!file.type.startsWith('image/')) continue;
        const formData = new FormData();
        const name = file.name && file.name !== 'image.png' ? file.name : `screenshot-${Date.now().toString().slice(-5)}.png`;
        formData.append('image', file, name);

        try {
          const res = await fetch(`/api/guides/${encodeURIComponent(slug)}/images`, {
            method: 'POST',
            body: formData,
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'Upload fehlgeschlagen');
          currentImages = data.images || currentImages;
          renderGallery();
          insertAtCursor(`\n\n${data.image.markdown}\n`);
          showToast(`Screenshot „${data.image.name}“ gespeichert & eingefügt!`);
        } catch (err) {
          showToast(err.message, 'error');
        }
      }
    }

    renderGallery();

    document.querySelectorAll('[data-insert]').forEach((btn) => {
      btn.addEventListener('click', () => insertAtCursor(btn.getAttribute('data-insert')));
    });

    document.getElementById('btn-pick-image').addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      if (fileInput.files && fileInput.files.length > 0) {
        uploadImageFiles(Array.from(fileInput.files));
        fileInput.value = '';
      }
    });

    dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('drag-over');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('drag-over'));
    dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('drag-over');
      const files = Array.from(e.dataTransfer?.files || []);
      if (files.length > 0) uploadImageFiles(files);
    });

    mdTextarea.addEventListener('paste', (e) => {
      const items = Array.from(e.clipboardData?.items || []);
      const imageFiles = items
        .filter((item) => item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter(Boolean);
      if (imageFiles.length > 0) {
        e.preventDefault();
        uploadImageFiles(imageFiles);
      }
    });

    // Tabs (Schreiben / Vorschau)
    const writePane = document.getElementById('ed-write-pane');
    const previewPane = document.getElementById('ed-preview-pane');
    document.querySelectorAll('[data-ed-tab]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const tab = btn.getAttribute('data-ed-tab');
        document.querySelectorAll('[data-ed-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        if (tab === 'write') {
          writePane.classList.remove('hidden');
          previewPane.classList.add('hidden');
        } else {
          writePane.classList.add('hidden');
          previewPane.classList.remove('hidden');
          previewPane.innerHTML = '<p style="color:var(--text-muted);">Vorschau wird erstellt …</p>';
          try {
            const res = await fetch('/api/preview', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                slug: currentSlug || slugify(titleInput.value) || 'vorschau',
                markdown: mdTextarea.value,
              }),
            });
            const data = await res.json();
            const stepsPreview = (data.steps || [])
              .map(
                (st) => `
                  <div class="step-card" style="margin-bottom:14px;">
                    <div class="step-header">
                      <div class="step-title-group">
                        <span class="step-number">${st.number}</span>
                        <h3 class="step-title">${escapeHtml(st.title)}</h3>
                      </div>
                    </div>
                    <div class="step-body">${st.html}</div>
                  </div>
                `
              )
              .join('');
            previewPane.innerHTML = `${data.introHtml ? `<div class="guide-intro">${data.introHtml}</div>` : ''}${stepsPreview || '<p style="color:var(--text-muted);">Noch keine Schritte vorhanden.</p>'}`;
            bindLightboxButtons();
          } catch (_err) {
            previewPane.innerHTML = '<p>Vorschau konnte nicht geladen werden.</p>';
          }
        }
      });
    });

    // Save
    document.getElementById('btn-save-guide').addEventListener('click', async () => {
      const titel = titleInput.value.trim();
      if (!titel) {
        showToast('Bitte gib einen Titel ein.', 'error');
        titleInput.focus();
        return;
      }

      const payload = {
        slug: currentSlug || slugify(titel),
        frontmatter: {
          titel,
          kategorie: document.getElementById('ed-kategorie').value.trim() || 'Allgemein',
          icon: document.getElementById('ed-icon').value.trim() || '📘',
          dauer: document.getElementById('ed-dauer').value.trim(),
          kurzbeschreibung: document.getElementById('ed-kurz').value.trim(),
          stichworte: document.getElementById('ed-stichworte').value,
          notfall: document.getElementById('ed-notfall').checked,
        },
        markdown: mdTextarea.value,
      };

      const targetSlug = isNew ? null : guide.slug;
      const url = targetSlug ? `/api/guides/${encodeURIComponent(targetSlug)}` : '/api/guides';
      const method = targetSlug ? 'PUT' : 'POST';

      try {
        const res = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Speichern fehlgeschlagen');
        showToast('Anleitung gespeichert!');
        await syncOfflineBundle({ silent: true });
        location.hash = `#/anleitung/${encodeURIComponent(data.guide.slug)}`;
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // ---- Emergency Chain Editor (YAML) ----

  async function renderEmergencyEditor() {
    if (state.isOffline) {
      els.main.innerHTML = `
        <div class="empty-state">
          <h2>Im Offline-Modus nicht bearbeitbar</h2>
          <p>Bitte verbinde dich mit dem Server, um die Notfallkette zu ändern.</p>
          <a href="#/notfall" class="btn btn-primary" style="margin-top:12px;">← Zurück zur Notfallkette</a>
        </div>
      `;
      return;
    }

    let rawYaml = state.emergency?.rawYaml || '';
    try {
      const res = await fetch('/api/emergency', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        rawYaml = data.rawYaml || '';
      }
    } catch (_err) {
      // Fallback
    }

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="#/notfall" class="back-link">← Zurück zur Notfallkette</a>
      </div>

      <section class="editor-card">
        <div class="editor-header">
          <h1>Notfallkette bearbeiten (notfallkette.yaml)</h1>
          <button type="button" class="btn btn-primary" id="btn-save-emergency">💾 Speichern</button>
        </div>
        <p style="margin-top:0;color:var(--text-secondary);font-size:0.93rem;">
          Änderungen werden direkt in <code>content/notfallkette.yaml</code> gespeichert und beim nächsten Öffnen automatisch offline synchronisiert.
        </p>
        <textarea id="ed-emergency-yaml" class="form-textarea" style="min-height:460px;">${escapeHtml(rawYaml)}</textarea>
      </section>
    `;

    document.getElementById('btn-save-emergency').addEventListener('click', async () => {
      const nextYaml = document.getElementById('ed-emergency-yaml').value;
      try {
        const res = await fetch('/api/emergency', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rawYaml: nextYaml }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Speichern fehlgeschlagen');
        state.emergency = data;
        showToast('Notfallkette gespeichert!');
        await syncOfflineBundle({ silent: true });
        location.hash = '#/notfall';
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // ---- Router ----

  async function renderRoute() {
    const rawHash = location.hash.replace(/^#/, '') || '/';
    state.currentRoute = rawHash;
    updateNavActive(rawHash);

    if (rawHash === '/' || rawHash === '') {
      state.focusMode = false;
      state.focusStepIndex = 0;
      renderHome();
      return;
    }

    if (rawHash === '/notfall') {
      await renderEmergency();
      return;
    }

    if (rawHash === '/notfall-bearbeiten') {
      await renderEmergencyEditor();
      return;
    }

    if (rawHash === '/bearbeiten') {
      await renderGuideEditor(null);
      return;
    }

    if (rawHash.startsWith('/bearbeiten/')) {
      const slug = decodeURIComponent(rawHash.slice('/bearbeiten/'.length));
      await renderGuideEditor(slug);
      return;
    }

    if (rawHash.startsWith('/anleitung/')) {
      const slug = decodeURIComponent(rawHash.slice('/anleitung/'.length));
      await renderGuideDetail(slug);
      return;
    }

    renderHome();
  }

  // ---- Global Listeners & Bootstrap ----

  els.btnToggleManage.addEventListener('click', () => {
    state.manageMode = !state.manageMode;
    localStorage.setItem(STORAGE_MANAGE_KEY, state.manageMode ? '1' : '0');
    updateManageButton();
    renderRoute();
  });

  els.btnSyncNow.addEventListener('click', async () => {
    await syncOfflineBundle({ silent: false });
    renderRoute();
  });

  els.lightboxClose.addEventListener('click', closeLightbox);
  els.lightbox.addEventListener('click', (e) => {
    if (e.target === els.lightbox) closeLightbox();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !els.lightbox.classList.contains('hidden')) {
      closeLightbox();
    }
  });

  window.addEventListener('hashchange', () => {
    state.focusMode = false;
    state.focusStepIndex = 0;
    renderRoute();
    window.scrollTo({ top: 0 });
  });

  window.addEventListener('online', async () => {
    state.isOffline = false;
    await syncOfflineBundle({ silent: true });
    renderRoute();
  });

  window.addEventListener('offline', () => {
    state.isOffline = true;
    updateOfflineUI();
  });

  // Wenn man zum offenen Tab zurückwechselt, im Hintergrund kurz auf neue Anleitungen prüfen (max. alle 10s)
  let lastVisibilitySync = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    if (state.currentRoute.startsWith('/bearbeiten') || state.currentRoute === '/notfall-bearbeiten') return;
    const now = Date.now();
    if (now - lastVisibilitySync < 10000) return;
    lastVisibilitySync = now;
    const updated = await syncOfflineBundle({ silent: true });
    if (updated) {
      await renderRoute();
    }
  });

  async function init() {
    updateManageButton();
    registerServiceWorker();

    // Sofort aus lokalem Cache rendern, falls vorhanden (0 ms Wartezeit & sofort offline-fähig!)
    const hadCache = loadBundleFromLocalStorage();
    updateOfflineUI();
    if (hadCache) {
      await renderRoute();
    }

    // Im Hintergrund (oder beim ersten Besuch) frisches Komplettpaket inkl. aller Bilder laden
    await syncOfflineBundle({ silent: true });
    await renderRoute();
  }

  init();
})();
