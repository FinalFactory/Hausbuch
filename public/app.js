(() => {
  'use strict';

  const STORAGE_BUNDLE_KEY = 'hausbuch_offline_bundle_v1';
  const STORAGE_PROGRESS_PREFIX = 'hausbuch_progress_';
  const STORAGE_MANAGE_KEY = 'hausbuch_manage_mode';
  const STORAGE_THEME_KEY = 'hausbuch_theme';

  const I18N = {
    en: {
      locale: 'en-US',
      pageTitle: 'Hausbuch – Home Guides & Emergency Chain',
      brandSubtitle: 'Step-by-step home manual',
      navGuides: 'Guides',
      navEmergency: 'Emergency',
      loading: 'Loading Hausbuch …',
      unknownDate: 'unknown',
      refreshNow: 'Refresh now',
      refreshTitle: 'Refresh all guides and images for offline use',
      toggleDark: 'Switch to dark mode',
      toggleLight: 'Switch to light mode',
      offlineBannerSynced: (t) => `Offline mode – all guides & images available locally (synced: ${t}).`,
      offlineBannerFallback: 'Offline mode – showing cached content.',
      syncOfflineReady: (t) => `Offline ready · Synced: ${t}`,
      syncOfflineNoServer: 'Offline (cannot reach server)',
      syncUpdating: 'Updating offline cache …',
      syncOnlineReady: (t) => `Offline ready ✓ · Updated: ${t}`,
      syncOnline: 'Online',
      toastOfflineSaved: 'All guides & images are now saved for offline use.',
      toastOfflineFailed: 'Server unreachable – keeping cached offline copy.',
      manageOn: '✏️ Edit mode: On',
      manageOff: '✏️ Edit mode: Off',
      manageToolbarText: 'Edit mode active – create guides, paste screenshots, or edit the emergency chain.',
      gitAutoPushOn: 'Git Auto-Push: On',
      gitAutoPushOff: 'Git Auto-Push: Off (local only)',
      btnNewGuide: '+ New Guide',
      btnEditEmergency: 'Edit Emergency Chain',
      allCategory: 'All',
      defaultCategory: 'General',
      heroTitle: 'Home Manual – calm & step by step',
      heroCopy: 'When something freezes, blinks, or stops working: pick the matching guide and walk through it calmly step by step. Everything works offline too.',
      heroEmergencyTitle: 'Urgent Emergency?',
      heroEmergencySubtitle: 'Open emergency chain, key numbers & quick actions →',
      searchPlaceholder: 'What are you looking for? e.g. Wi-Fi, router, breaker, heating, TV …',
      searchClear: 'Clear search',
      categoriesLabel: 'Categories',
      emptyNoMatchTitle: 'No matching guide found.',
      emptyNoMatchBody: 'Try another keyword or check the',
      emptyNoMatchLink: 'emergency chain',
      emptyNoGuidesTitle: 'No guides yet.',
      emptyNoGuidesBody: 'Turn on Edit mode in the footer to create your first guide, or mount/sync a content repository.',
      stepSingular: 'step',
      stepsPlural: 'steps',
      overview: 'Overview',
      openCta: 'Open →',
      editBtn: '✏️ Edit',
      deleteBtn: 'Delete',
      confirmDeleteGuide: (title) => `Delete guide “${title}”?`,
      deleteFailed: 'Delete failed',
      guideDeleted: 'Guide deleted.',
      deleteOfflineErr: 'Could not delete (offline?).',
      notFoundTitle: 'Guide not found',
      notFoundBody: 'This guide does not exist or has not been cached offline yet.',
      backToOverview: '← Back to overview',
      backAllGuides: '← All guides',
      printBtn: '🖨️ Print',
      progressLabel: (done, total) => `Progress: ${done} of ${total} done`,
      resetBtn: 'Reset',
      viewModeLabel: 'View mode',
      modeAllSteps: 'All steps',
      modeSingleStep: 'Single step',
      stepDone: '✓ Done',
      stepMarkDone: 'Mark as done',
      prevStep: '← Previous step',
      nextStep: 'Next step →',
      stepIndicator: (cur, total) => `Step ${cur} of ${total}`,
      helpTitle: 'Still stuck or unsure?',
      helpBody: 'No worries — the emergency chain has the right numbers ready right away.',
      helpBtn: '🚨 Open Emergency Chain',
      printEmergencyBtn: '🖨️ Print emergency sheet',
      editEmergencyBtn: '✏️ Edit emergency chain',
      emergencyDefaultTitle: 'Emergency Chain & Key Numbers',
      emergencyDefaultSubtitle: 'Take a deep breath — tap any number below to call right away.',
      emergencyHotlinesHeading: '📞 Emergency Hotlines (Immediate danger)',
      emergencyChainHeading: '🔗 Contact Chain – Who to call first',
      callBtn: '📞 Call',
      copyBtn: '📋 Copy',
      copyTitle: 'Copy to clipboard',
      copiedToast: (val) => `Copied: ${val}`,
      copyFailedToast: 'Could not copy to clipboard.',
      emergencyScenariosHeading: '⚡ What to do when … (Quick checklists)',
      whereLabel: '📍 Where:',
      fullGuideBtn: '📘 Full guide',
      emergencyHouseDataHeading: '🏠 Key Household Info (for calls / emergencies)',
      offlineNoEditTitle: 'Editing unavailable offline',
      offlineNoEditGuide: 'Once the connection to the server is back, you can edit guides and upload screenshots.',
      offlineNoEditEmergency: 'Please reconnect to the server to edit the emergency chain.',
      backToEmergency: '← Back to emergency chain',
      cancelBtn: '← Cancel',
      newGuideHeading: 'Create New Guide',
      editGuideHeading: (t) => `Edit Guide: ${t}`,
      saveBtn: '💾 Save',
      fieldTitle: 'Title *',
      fieldTitlePlaceholder: 'e.g. Restart Wi-Fi & Router',
      fieldCategory: 'Category',
      fieldCategoryPlaceholder: 'e.g. Tech & Wi-Fi, Heating, Kitchen',
      fieldIcon: 'Icon (Emoji)',
      fieldDuration: 'Approx. duration',
      fieldDurationPlaceholder: 'e.g. ~3 min',
      fieldSummary: 'Short summary (shown on the card)',
      fieldSummaryPlaceholder: 'When does this guide help?',
      fieldTags: 'Search keywords (comma-separated)',
      fieldTagsPlaceholder: 'wifi, router, internet, offline',
      fieldPinEmergency: 'Pin as important / emergency guide at top',
      dropzoneHtml: '<strong>📷 Add screenshots easily:</strong> Drag &amp; drop an image here, pick a file, or press <strong>Ctrl+V</strong> directly inside the text box.',
      pickImageBtn: 'Choose image from device',
      tabWrite: 'Write (Markdown)',
      tabPreview: 'Preview',
      insertStepBtn: '+ Step',
      insertStepTpl: '\n\n## Next step\nDescribe what to do here.\n',
      insertTipBtn: '+ Tip box',
      insertTipTpl: '\n\n> [!TIP]\n> Helpful tip here.\n',
      insertImportantBtn: '+ Important box',
      insertImportantTpl: '\n\n> [!IMPORTANT]\n> Important note here.\n',
      insertWarningBtn: '+ Warning box',
      insertWarningTpl: '\n\n> [!WARNING]\n> Warning or caution note here.\n',
      markdownPlaceholder: '## 1. First step\nText …',
      markdownTipHtml: 'Tip: Every heading starting with <code>## Title</code> automatically becomes a numbered checkable step card.',
      defaultGuideMarkdown: '> [!TIP]\n> Short reassuring note up front.\n\n## 1. Check the first step\nDescribe the first step clearly and simply.\n\n## 2. Carry out the second step\nPress **Ctrl+V** here to paste a screenshot directly, or drag & drop an image above.\n',
      titleRequiredForUpload: 'Please enter a title above before adding screenshots.',
      insertBtn: 'Insert',
      confirmRemoveImage: (name) => `Remove image “${name}”?`,
      imageDeleteFailed: 'Could not delete image',
      imageRemoved: 'Image removed.',
      uploadFailed: 'Upload failed',
      imageUploaded: (name) => `Screenshot “${name}” saved & inserted!`,
      previewLoading: 'Generating preview …',
      previewEmpty: 'No steps yet.',
      previewError: 'Could not load preview.',
      titleRequired: 'Please enter a title.',
      saveFailed: 'Save failed',
      guideSaved: 'Guide saved!',
      guideSavedAndPushed: (sha) => `Guide saved & pushed to Git (${sha})!`,
      guideSavedPushFailed: (err) => `Saved locally, but Git push failed: ${err}`,
      emergencyEditHeading: (file) => `Edit Emergency Chain (${file})`,
      emergencyEditDesc: (file) => `Changes are saved directly to <code>content/${file}</code> and synced for offline use on next visit.`,
      emergencySaved: 'Emergency chain saved!',
      emergencySavedAndPushed: (sha) => `Emergency chain saved & pushed to Git (${sha})!`,
      emergencySavedPushFailed: (err) => `Saved locally, but Git push failed: ${err}`,
      deletedAndPushed: (sha) => `Guide deleted & pushed to Git (${sha}).`,
      imageAltPlaceholder: 'Description',
    },
    de: {
      locale: 'de-DE',
      pageTitle: 'Hausbuch – Anleitungen & Notfallkette',
      brandSubtitle: 'Schritt-für-Schritt für Zuhause',
      navGuides: 'Anleitungen',
      navEmergency: 'Notfallkette',
      loading: 'Hausbuch wird geladen …',
      unknownDate: 'unbekannt',
      refreshNow: 'Jetzt aktualisieren',
      refreshTitle: 'Alle Anleitungen und Bilder jetzt für den Offline-Notfall neu speichern',
      toggleDark: 'Zum Dunkelmodus wechseln',
      toggleLight: 'Zum Hellmodus wechseln',
      offlineBannerSynced: (t) => `Offline-Modus – alle Anleitungen & Bilder lokal verfügbar (Stand: ${t}).`,
      offlineBannerFallback: 'Offline-Modus – es werden zwischengespeicherte Inhalte angezeigt.',
      syncOfflineReady: (t) => `Offline bereit · Stand: ${t}`,
      syncOfflineNoServer: 'Offline (keine Verbindung zum Server)',
      syncUpdating: 'Aktualisiere Offline-Speicher …',
      syncOnlineReady: (t) => `Offline bereit ✓ · Aktualisiert: ${t}`,
      syncOnline: 'Online verbunden',
      toastOfflineSaved: 'Alle Anleitungen & Bilder sind jetzt offline gespeichert.',
      toastOfflineFailed: 'Server nicht erreichbar – Offline-Stand bleibt aktiv.',
      manageOn: '✏️ Bearbeiten-Modus: An',
      manageOff: '✏️ Bearbeiten-Modus: Aus',
      manageToolbarText: 'Bearbeiten-Modus aktiv – du kannst Anleitungen schreiben, Screenshots einfügen oder die Notfallkette ändern.',
      gitAutoPushOn: 'Git Auto-Push: An',
      gitAutoPushOff: 'Git Auto-Push: Aus (nur lokal)',
      btnNewGuide: '+ Neue Anleitung',
      btnEditEmergency: 'Notfallkette bearbeiten',
      allCategory: 'Alle',
      defaultCategory: 'Allgemein',
      heroTitle: 'Alles für Zuhause – ruhig & Schritt für Schritt',
      heroCopy: 'Wenn etwas hängt, blinkt oder ausfällt: Einfach die passende Anleitung auswählen und in Ruhe Punkt für Punkt durchgehen. Alles funktioniert auch ohne Internet.',
      heroEmergencyTitle: 'Dringender Notfall?',
      heroEmergencySubtitle: 'Notfallkette, wichtige Nummern & Soforthilfe öffnen →',
      searchPlaceholder: 'Wonach suchst du? z. B. WLAN, Router, Sicherung, Heizung, Fernseher …',
      searchClear: 'Suche leeren',
      categoriesLabel: 'Kategorien',
      emptyNoMatchTitle: 'Keine passende Anleitung gefunden.',
      emptyNoMatchBody: 'Versuche ein anderes Stichwort oder schau direkt in die',
      emptyNoMatchLink: 'Notfallkette',
      emptyNoGuidesTitle: 'Noch keine Anleitungen vorhanden.',
      emptyNoGuidesBody: 'Aktiviere unten den Bearbeiten-Modus für deine erste Anleitung oder verbinde dein privates Inhalts-Repository.',
      stepSingular: 'Schritt',
      stepsPlural: 'Schritte',
      overview: 'Übersicht',
      openCta: 'Öffnen →',
      editBtn: '✏️ Bearbeiten',
      deleteBtn: 'Löschen',
      confirmDeleteGuide: (title) => `Anleitung „${title}“ wirklich löschen?`,
      deleteFailed: 'Löschen fehlgeschlagen',
      guideDeleted: 'Anleitung wurde gelöscht.',
      deleteOfflineErr: 'Konnte nicht gelöscht werden (offline?).',
      notFoundTitle: 'Anleitung nicht gefunden',
      notFoundBody: 'Diese Anleitung existiert nicht oder wurde noch nicht offline gespeichert.',
      backToOverview: '← Zurück zur Übersicht',
      backAllGuides: '← Alle Anleitungen',
      printBtn: '🖨️ Drucken',
      progressLabel: (done, total) => `Fortschritt: ${done} von ${total} erledigt`,
      resetBtn: 'Zurücksetzen',
      viewModeLabel: 'Ansichtsmodus',
      modeAllSteps: 'Alle Schritte',
      modeSingleStep: 'Einzelschritt',
      stepDone: '✓ Erledigt',
      stepMarkDone: 'Als erledigt abhaken',
      prevStep: '← Vorheriger Schritt',
      nextStep: 'Nächster Schritt →',
      stepIndicator: (cur, total) => `Schritt ${cur} von ${total}`,
      helpTitle: 'Hat es nicht geklappt oder bist du unsicher?',
      helpBody: 'Kein Problem – in der Notfallkette findest du sofort die richtige Nummer.',
      helpBtn: '🚨 Notfallkette öffnen',
      printEmergencyBtn: '🖨️ Notfallblatt drucken',
      editEmergencyBtn: '✏️ Notfallkette bearbeiten',
      emergencyDefaultTitle: 'Notfallkette & Wichtige Nummern',
      emergencyDefaultSubtitle: 'Ruhe bewahren – tippe einfach auf eine Nummer, um direkt anzurufen.',
      emergencyHotlinesHeading: '📞 Sofort-Notruf (Bei akuter Gefahr)',
      emergencyChainHeading: '🔗 Unsere Notfallkette – Wen zuerst anrufen?',
      callBtn: '📞 Anrufen',
      copyBtn: '📋 Kopieren',
      copyTitle: 'In Zwischenablage kopieren',
      copiedToast: (val) => `Kopiert: ${val}`,
      copyFailedToast: 'Konnte nicht kopiert werden.',
      emergencyScenariosHeading: '⚡ Was tun wenn …? (Sofort-Checklisten)',
      whereLabel: '📍 Wo:',
      fullGuideBtn: '📘 Ausführliche Anleitung',
      emergencyHouseDataHeading: '🏠 Wichtige Hausdaten (für Telefonate / Notruf)',
      offlineNoEditTitle: 'Im Offline-Modus nicht bearbeitbar',
      offlineNoEditGuide: 'Sobald wieder eine Verbindung zum Server besteht, kannst du Anleitungen bearbeiten und neue Screenshots hochladen.',
      offlineNoEditEmergency: 'Bitte verbinde dich mit dem Server, um die Notfallkette zu ändern.',
      backToEmergency: '← Zurück zur Notfallkette',
      cancelBtn: '← Abbrechen',
      newGuideHeading: 'Neue Anleitung erstellen',
      editGuideHeading: (t) => `Anleitung bearbeiten: ${t}`,
      saveBtn: '💾 Speichern',
      fieldTitle: 'Titel *',
      fieldTitlePlaceholder: 'z. B. WLAN & Router neu starten',
      fieldCategory: 'Kategorie',
      fieldCategoryPlaceholder: 'z. B. Technik & WLAN, Haus & Heizung, Küche',
      fieldIcon: 'Symbol (Emoji)',
      fieldDuration: 'Ungefähre Dauer',
      fieldDurationPlaceholder: 'z. B. ca. 3 Min.',
      fieldSummary: 'Kurzbeschreibung (erscheint auf der Karte)',
      fieldSummaryPlaceholder: 'Wann hilft diese Anleitung?',
      fieldTags: 'Such-Stichworte (mit Komma trennen)',
      fieldTagsPlaceholder: 'wlan, fritzbox, internet, offline',
      fieldPinEmergency: 'Als wichtig / Notfall-Anleitung oben anpinnen',
      dropzoneHtml: '<strong>📷 Screenshots einfach einfügen:</strong> Bild hier hineinziehen, auswählen oder direkt im Textfeld mit <strong>Strg+V</strong> aus der Zwischenablage einfügen.',
      pickImageBtn: 'Bild vom Gerät wählen',
      tabWrite: 'Schreiben (Markdown)',
      tabPreview: 'Vorschau ansehen',
      insertStepBtn: '+ Schritt',
      insertStepTpl: '\n\n## Nächster Schritt\nBeschreibe hier, was zu tun ist.\n',
      insertTipBtn: '+ Tipp-Box',
      insertTipTpl: '\n\n> [!TIPP]\n> Hilfreicher Tipp hier.\n',
      insertImportantBtn: '+ Wichtig-Box',
      insertImportantTpl: '\n\n> [!WICHTIG]\n> Wichtiger Hinweis hier.\n',
      insertWarningBtn: '+ Achtung-Box',
      insertWarningTpl: '\n\n> [!ACHTUNG]\n> Warnung oder Vorsichtshinweis hier.\n',
      markdownPlaceholder: '## 1. Erster Schritt\nText …',
      markdownTipHtml: 'Tipp: Jede Überschrift mit <code>## Titel</code> wird automatisch als eigene nummerierte Schritt-Karte zum Abhaken dargestellt.',
      defaultGuideMarkdown: '> [!TIPP]\n> Kurzer beruhigender Hinweis vorab.\n\n## 1. Ersten Schritt prüfen\nBeschreibe hier ganz einfach den ersten Schritt.\n\n## 2. Zweiten Schritt ausführen\nHier kannst du per **Strg+V** direkt einen Screenshot einfügen oder ein Bild per Drag & Drop hineinziehen.\n',
      titleRequiredForUpload: 'Bitte gib zuerst oben einen Titel ein, bevor du Screenshots einfügst.',
      insertBtn: 'Einfügen',
      confirmRemoveImage: (name) => `Bild „${name}“ wirklich entfernen?`,
      imageDeleteFailed: 'Bild konnte nicht gelöscht werden',
      imageRemoved: 'Bild entfernt.',
      uploadFailed: 'Upload fehlgeschlagen',
      imageUploaded: (name) => `Screenshot „${name}“ gespeichert & eingefügt!`,
      previewLoading: 'Vorschau wird erstellt …',
      previewEmpty: 'Noch keine Schritte vorhanden.',
      previewError: 'Vorschau konnte nicht geladen werden.',
      titleRequired: 'Bitte gib einen Titel ein.',
      saveFailed: 'Speichern fehlgeschlagen',
      guideSaved: 'Anleitung gespeichert!',
      guideSavedAndPushed: (sha) => `Anleitung gespeichert & zu Git gepusht (${sha})!`,
      guideSavedPushFailed: (err) => `Lokal gespeichert, aber Git-Push fehlgeschlagen: ${err}`,
      emergencyEditHeading: (file) => `Notfallkette bearbeiten (${file})`,
      emergencyEditDesc: (file) => `Änderungen werden direkt in <code>content/${file}</code> gespeichert und beim nächsten Öffnen automatisch offline synchronisiert.`,
      emergencySaved: 'Notfallkette gespeichert!',
      emergencySavedAndPushed: (sha) => `Notfallkette gespeichert & zu Git gepusht (${sha})!`,
      emergencySavedPushFailed: (err) => `Lokal gespeichert, aber Git-Push fehlgeschlagen: ${err}`,
      deletedAndPushed: (sha) => `Anleitung gelöscht & zu Git gepusht (${sha}).`,
      imageAltPlaceholder: 'Beschreibung',
    },
  };

  const state = {
    config: {
      lang: 'en',
      title: 'Hausbuch',
      subtitle: '',
      gitSyncEnabled: false,
      gitAutoPush: false,
    },
    guides: [],
    guideDetails: {},
    emergency: null,
    syncedAt: null,
    isOffline: !navigator.onLine,
    isSyncing: false,
    manageMode: localStorage.getItem(STORAGE_MANAGE_KEY) === '1',
    searchQuery: '',
    selectedCategory: '__ALL__',
    focusMode: false,
    focusStepIndex: 0,
    currentRoute: '',
  };

  const els = {
    main: document.getElementById('app-main'),
    brandTitle: document.getElementById('brand-title'),
    brandSubtitle: document.getElementById('brand-subtitle'),
    navGuidesLabel: document.getElementById('nav-guides-label'),
    navEmergencyLabel: document.getElementById('nav-emergency-label'),
    btnToggleTheme: document.getElementById('btn-toggle-theme'),
    themeIcon: document.getElementById('theme-icon'),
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

  function tr() {
    return I18N[state.config.lang === 'de' ? 'de' : 'en'];
  }

  function applyConfigChrome() {
    const t = tr();
    document.documentElement.lang = state.config.lang === 'de' ? 'de' : 'en';
    const appTitle = state.config.title || 'Hausbuch';
    document.title = appTitle === 'Hausbuch' ? t.pageTitle : `${appTitle} – ${t.navGuides} & ${t.navEmergency}`;
    if (els.brandTitle) els.brandTitle.textContent = appTitle;
    if (els.brandSubtitle) els.brandSubtitle.textContent = state.config.subtitle || t.brandSubtitle;
    if (els.navGuidesLabel) els.navGuidesLabel.textContent = t.navGuides;
    if (els.navEmergencyLabel) els.navEmergencyLabel.textContent = t.navEmergency;
    if (els.btnSyncNow) {
      els.btnSyncNow.textContent = t.refreshNow;
      els.btnSyncNow.title = t.refreshTitle;
    }
    updateManageButton();
    updateThemeUI();
    updateOfflineUI();
  }

  // ---- Theme (Light / Dark) ----

  function getActiveTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme, persist = false) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    if (persist) {
      try {
        localStorage.setItem(STORAGE_THEME_KEY, next);
      } catch (_e) {}
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', next === 'dark' ? '#17201D' : '#1F5C4D');
    }
    updateThemeUI();
  }

  function updateThemeUI() {
    const isDark = getActiveTheme() === 'dark';
    const t = tr();
    if (els.themeIcon) els.themeIcon.textContent = isDark ? '☀️' : '🌙';
    if (els.btnToggleTheme) {
      const label = isDark ? t.toggleLight : t.toggleDark;
      els.btnToggleTheme.setAttribute('aria-label', label);
      els.btnToggleTheme.title = label;
    }
  }

  // ---- Helpers ----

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
    }, 3600);
  }

  function formatDate(isoString) {
    const t = tr();
    if (!isoString) return t.unknownDate;
    try {
      const d = new Date(isoString);
      return d.toLocaleString(t.locale, {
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

  function showSaveToast(gitPush, kind) {
    const t = tr();
    if (gitPush && gitPush.pushed && gitPush.commit) {
      if (kind === 'emergency') showToast(t.emergencySavedAndPushed(gitPush.commit));
      else if (kind === 'delete') showToast(t.deletedAndPushed(gitPush.commit));
      else showToast(t.guideSavedAndPushed(gitPush.commit));
    } else if (gitPush && gitPush.error) {
      if (kind === 'emergency') showToast(t.emergencySavedPushFailed(gitPush.error), 'error');
      else showToast(t.guideSavedPushFailed(gitPush.error), 'error');
    } else {
      if (kind === 'emergency') showToast(t.emergencySaved);
      else if (kind === 'delete') showToast(t.guideDeleted);
      else showToast(t.guideSaved);
    }
  }

  // ---- Offline Cache & PWA Sync ----

  function loadBundleFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_BUNDLE_KEY);
      if (!raw) return false;
      const bundle = JSON.parse(raw);
      if (bundle && Array.isArray(bundle.guides)) {
        if (bundle.config) state.config = { ...state.config, ...bundle.config };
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
        const cache = await caches.open('hausbuch-media-v3');
        await Promise.all(
          mediaUrls.map(async (url) => {
            try {
              const res = await fetch(url, { cache: 'no-cache' });
              if (res.ok) await cache.put(url, res.clone());
            } catch (_e) {}
          })
        );
      } catch (_e) {}
    }
  }

  function updateOfflineUI() {
    const t = tr();
    const syncTime = state.syncedAt ? formatDate(state.syncedAt) : null;

    if (state.isOffline) {
      els.offlineBanner.classList.remove('hidden');
      els.offlineBannerText.textContent = syncTime ? t.offlineBannerSynced(syncTime) : t.offlineBannerFallback;
      els.syncStatusPill.classList.add('is-offline');
      els.syncStatusPill.classList.remove('is-syncing');
      els.syncStatusText.textContent = syncTime ? t.syncOfflineReady(syncTime) : t.syncOfflineNoServer;
    } else if (state.isSyncing) {
      els.offlineBanner.classList.add('hidden');
      els.syncStatusPill.classList.remove('is-offline');
      els.syncStatusPill.classList.add('is-syncing');
      els.syncStatusText.textContent = t.syncUpdating;
    } else {
      els.offlineBanner.classList.add('hidden');
      els.syncStatusPill.classList.remove('is-offline', 'is-syncing');
      els.syncStatusText.textContent = syncTime ? t.syncOnlineReady(syncTime) : t.syncOnline;
    }
  }

  async function syncOfflineBundle({ silent = true } = {}) {
    state.isSyncing = true;
    updateOfflineUI();

    try {
      const res = await fetch('/api/offline-bundle', { cache: 'no-store' });
      if (!res.ok) throw new Error('Server did not respond');
      const bundle = await res.json();

      if (bundle.config) {
        state.config = { ...state.config, ...bundle.config };
        applyConfigChrome();
      }
      state.guides = bundle.guides || [];
      state.guideDetails = bundle.guideDetails || {};
      state.emergency = bundle.emergency || null;
      state.syncedAt = bundle.syncedAt || new Date().toISOString();
      state.isOffline = false;

      saveBundleToLocalStorage(bundle);
      await prefetchMediaInBrowser(bundle.mediaUrls || []);

      if (!silent) {
        showToast(tr().toastOfflineSaved);
      }
      return true;
    } catch (_err) {
      state.isOffline = true;
      if (!silent) {
        showToast(tr().toastOfflineFailed, 'error');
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
      } catch (_e) {}
    }
    if ('serviceWorker' in navigator) {
      try {
        await navigator.serviceWorker.register('/sw.js');
      } catch (_err) {}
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
    } catch (_e) {}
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
    const t = tr();
    els.btnToggleManage.classList.toggle('active', state.manageMode);
    els.btnToggleManage.setAttribute('aria-pressed', state.manageMode ? 'true' : 'false');
    els.btnToggleManage.textContent = state.manageMode ? t.manageOn : t.manageOff;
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
    const t = tr();
    const categories = ['__ALL__'];
    const seenCat = new Set();
    for (const g of state.guides) {
      if (g.kategorie && !seenCat.has(g.kategorie)) {
        seenCat.add(g.kategorie);
        categories.push(g.kategorie);
      }
    }
    if (!categories.includes(state.selectedCategory)) {
      state.selectedCategory = '__ALL__';
    }

    const q = state.searchQuery.trim().toLowerCase();
    const filtered = state.guides.filter((g) => {
      if (state.selectedCategory !== '__ALL__' && g.kategorie !== state.selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (g.suchtext || '').includes(q);
    });

    const gitPushBadge = state.config.gitSyncEnabled
      ? `<span class="git-push-pill ${state.config.gitAutoPush ? 'is-enabled' : ''}">${
          state.config.gitAutoPush ? '🔄 ' + escapeHtml(t.gitAutoPushOn) : '💾 ' + escapeHtml(t.gitAutoPushOff)
        }</span>`
      : '';

    const manageBar = state.manageMode
      ? `
        <div class="manage-toolbar">
          <span class="manage-toolbar-text">${escapeHtml(t.manageToolbarText)}</span>
          ${gitPushBadge}
          <a href="#/bearbeiten" class="btn btn-primary btn-sm">${escapeHtml(t.btnNewGuide)}</a>
          <a href="#/notfall-bearbeiten" class="btn btn-sm">${escapeHtml(t.btnEditEmergency)}</a>
        </div>
      `
      : '';

    const cardsHtml =
      state.guides.length === 0
        ? `
          <div class="empty-state">
            <p style="font-size: 2rem; margin: 0 0 8px;">📘</p>
            <p><strong>${escapeHtml(t.emptyNoGuidesTitle)}</strong></p>
            <p>${escapeHtml(t.emptyNoGuidesBody)}</p>
          </div>
        `
        : filtered.length === 0
        ? `
          <div class="empty-state">
            <p style="font-size: 2rem; margin: 0 0 8px;">🔎</p>
            <p><strong>${escapeHtml(t.emptyNoMatchTitle)}</strong></p>
            <p>${escapeHtml(t.emptyNoMatchBody)} <a href="#/notfall">${escapeHtml(t.emptyNoMatchLink)}</a>.</p>
          </div>
        `
        : `<div class="guide-grid">${filtered.map(renderGuideCard).join('')}</div>`;

    els.main.innerHTML = `
      <section class="hero-card">
        <div class="hero-top">
          <div class="hero-copy">
            <h1>${escapeHtml(t.heroTitle)}</h1>
            <p>${escapeHtml(t.heroCopy)}</p>
          </div>
          <a href="#/notfall" class="hero-emergency-box">
            <span class="hero-emergency-icon" aria-hidden="true">🚨</span>
            <div>
              <strong>${escapeHtml(t.heroEmergencyTitle)}</strong>
              <span>${escapeHtml(t.heroEmergencySubtitle)}</span>
            </div>
          </a>
        </div>

        <div class="search-bar-wrap">
          <span class="search-icon" aria-hidden="true">🔍</span>
          <input
            type="search"
            id="search-input"
            class="search-input"
            placeholder="${escapeHtml(t.searchPlaceholder)}"
            value="${escapeHtml(state.searchQuery)}"
            autocomplete="off"
          />
          ${
            state.searchQuery
              ? `<button type="button" id="search-clear" class="search-clear" aria-label="${escapeHtml(t.searchClear)}">✕</button>`
              : ''
          }
        </div>
      </section>

      ${manageBar}

      ${
        categories.length > 1
          ? `
        <div class="filter-row">
          <div class="category-pills" role="tablist" aria-label="${escapeHtml(t.categoriesLabel)}">
            ${categories
              .map(
                (cat) => `
                <button
                  type="button"
                  class="pill-btn ${state.selectedCategory === cat ? 'active' : ''}"
                  data-category="${escapeHtml(cat)}"
                >${escapeHtml(cat === '__ALL__' ? t.allCategory : cat)}</button>
              `
              )
              .join('')}
          </div>
        </div>
      `
          : ''
      }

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
          } catch (_err) {}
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
        if (!confirm(t.confirmDeleteGuide(title))) return;
        try {
          const res = await fetch(`/api/guides/${encodeURIComponent(slug)}`, { method: 'DELETE' });
          const data = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(data.error || t.deleteFailed);
          showSaveToast(data.gitPush, 'delete');
          await syncOfflineBundle({ silent: true });
          renderHome();
        } catch (err) {
          showToast(err.message || t.deleteOfflineErr, 'error');
        }
      });
    });
  }

  function renderGuideCard(guide) {
    const t = tr();
    const thumbHtml = guide.vorschaubild
      ? `<div class="guide-card-thumb"><img src="${escapeHtml(guide.vorschaubild)}" alt="${escapeHtml(guide.titel)}" loading="lazy" /></div>`
      : `<div class="guide-card-thumb placeholder" aria-hidden="true">${escapeHtml(guide.icon || '📘')}</div>`;

    const stepLabel =
      guide.schritteAnzahl > 0
        ? `${guide.schritteAnzahl} ${guide.schritteAnzahl === 1 ? t.stepSingular : t.stepsPlural}`
        : t.overview;
    const metaInfo = [stepLabel, guide.dauer].filter(Boolean).join(' · ');

    const editStrip = state.manageMode
      ? `
        <div class="card-edit-overlay">
          <a href="#/bearbeiten/${encodeURIComponent(guide.slug)}" class="btn btn-sm" style="flex:1;">${escapeHtml(t.editBtn)}</a>
          <button type="button" class="btn btn-sm btn-soft-danger" data-delete-guide="${escapeHtml(guide.slug)}" data-delete-title="${escapeHtml(guide.titel)}">${escapeHtml(t.deleteBtn)}</button>
        </div>
      `
      : '';

    const emergencyBadge = state.config.lang === 'de' ? 'Wichtig' : 'Important';

    return `
      <article class="guide-card ${guide.notfall ? 'is-emergency' : ''}">
        <a href="#/anleitung/${encodeURIComponent(guide.slug)}" style="display:flex;flex-direction:column;flex:1;color:inherit;text-decoration:none;">
          ${thumbHtml}
          <div class="guide-card-body">
            <div class="guide-card-meta-top">
              <span class="category-badge">${escapeHtml(guide.icon || '📘')} ${escapeHtml(guide.kategorie || t.defaultCategory)}</span>
              ${guide.notfall ? `<span class="category-badge badge-emergency">${emergencyBadge}</span>` : ''}
            </div>
            <h2>${escapeHtml(guide.titel)}</h2>
            <p>${escapeHtml(guide.kurzbeschreibung || '')}</p>
            <div class="guide-card-footer">
              <span>${escapeHtml(metaInfo)}</span>
              <span class="guide-card-cta">${escapeHtml(t.openCta)}</span>
            </div>
          </div>
        </a>
        ${editStrip}
      </article>
    `;
  }

  async function renderGuideDetail(slug) {
    const t = tr();
    let guide = state.guideDetails[slug] || null;

    if (!state.isOffline) {
      try {
        const res = await fetch(`/api/guides/${encodeURIComponent(slug)}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          guide = data.guide;
          state.guideDetails[slug] = guide;
        }
      } catch (_err) {}
    }

    if (!guide) {
      els.main.innerHTML = `
        <div class="empty-state">
          <p style="font-size: 2rem; margin: 0 0 8px;">📘</p>
          <h2>${escapeHtml(t.notFoundTitle)}</h2>
          <p>${escapeHtml(t.notFoundBody)}</p>
          <a href="#/" class="btn btn-primary" style="margin-top: 12px;">${escapeHtml(t.backToOverview)}</a>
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
                        <span>${escapeHtml(isDone ? t.stepDone : t.stepMarkDone)}</span>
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
                  <button type="button" class="btn btn-lg" id="btn-focus-prev" ${state.focusStepIndex === 0 ? 'disabled' : ''}>${escapeHtml(t.prevStep)}</button>
                  <span class="focus-indicator">${escapeHtml(t.stepIndicator(state.focusStepIndex + 1, steps.length))}</span>
                  <button type="button" class="btn btn-primary btn-lg" id="btn-focus-next" ${state.focusStepIndex >= steps.length - 1 ? 'disabled' : ''}>${escapeHtml(t.nextStep)}</button>
                </div>
              `
              : ''
          }
        `
        : '';

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="#/" class="back-link">${escapeHtml(t.backAllGuides)}</a>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="btn-print-guide">${escapeHtml(t.printBtn)}</button>
          ${
            state.manageMode
              ? `<a href="#/bearbeiten/${encodeURIComponent(slug)}" class="btn btn-primary btn-sm">${escapeHtml(t.editBtn)}</a>`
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
            <span class="meta-chip">📂 ${escapeHtml(guide.kategorie || t.defaultCategory)}</span>
            ${steps.length > 0 ? `<span class="meta-chip">✅ ${steps.length} ${steps.length === 1 ? t.stepSingular : t.stepsPlural}</span>` : ''}
            ${guide.dauer ? `<span class="meta-chip">⏱️ ${escapeHtml(guide.dauer)}</span>` : ''}
            ${guide.schwierigkeit ? `<span class="meta-chip">⭐ ${escapeHtml(guide.schwierigkeit)}</span>` : ''}
          </div>

          ${
            steps.length > 0
              ? `
                <div class="guide-controls">
                  <div class="progress-block">
                    <div class="progress-label-row">
                      <span>${escapeHtml(t.progressLabel(doneCount, steps.length))}</span>
                      ${
                        doneCount > 0
                          ? `<button type="button" id="btn-reset-progress" class="footer-link-btn">${escapeHtml(t.resetBtn)}</button>`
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
                        <div class="mode-switch" role="group" aria-label="${escapeHtml(t.viewModeLabel)}">
                          <button type="button" class="mode-btn ${!state.focusMode ? 'active' : ''}" data-mode="all">${escapeHtml(t.modeAllSteps)}</button>
                          <button type="button" class="mode-btn ${state.focusMode ? 'active' : ''}" data-mode="focus">${escapeHtml(t.modeSingleStep)}</button>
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
            <h3>${escapeHtml(t.helpTitle)}</h3>
            <p>${escapeHtml(t.helpBody)}</p>
          </div>
          <a href="#/notfall" class="btn btn-danger">${escapeHtml(t.helpBtn)}</a>
        </div>
      </article>
    `;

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
    const t = tr();
    let emergency = state.emergency;
    if (!state.isOffline) {
      try {
        const res = await fetch('/api/emergency', { cache: 'no-store' });
        if (res.ok) {
          emergency = await res.json();
          state.emergency = emergency;
        }
      } catch (_err) {}
    }

    const data = emergency?.data || {};
    const notrufe = Array.isArray(data.notrufe) ? data.notrufe : [];
    const kontaktkette = Array.isArray(data.kontaktkette) ? data.kontaktkette : [];
    const szenarien = Array.isArray(data.szenarien) ? data.szenarien : [];
    const hausdaten = Array.isArray(data.hausdaten) ? data.hausdaten : [];

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="#/" class="back-link">${escapeHtml(t.backAllGuides)}</a>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-sm" id="btn-print-emergency">${escapeHtml(t.printEmergencyBtn)}</button>
          ${
            state.manageMode
              ? `<a href="#/notfall-bearbeiten" class="btn btn-primary btn-sm">${escapeHtml(t.editEmergencyBtn)}</a>`
              : ''
          }
        </div>
      </div>

      <section class="emergency-hero">
        <h1>🚨 ${escapeHtml(data.titel || t.emergencyDefaultTitle)}</h1>
        <p>${escapeHtml(data.untertitel || t.emergencyDefaultSubtitle)}</p>
      </section>

      ${
        notrufe.length > 0
          ? `
            <h2 class="section-heading">${escapeHtml(t.emergencyHotlinesHeading)}</h2>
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
            <h2 class="section-heading">${escapeHtml(t.emergencyChainHeading)}</h2>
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
                          ? `<a href="${formatTelHref(person.telefon)}" class="btn btn-primary btn-sm">${escapeHtml(t.callBtn)}</a>`
                          : ''
                      }
                      ${
                        person.telefon
                          ? `<button type="button" class="btn btn-sm" data-copy="${escapeHtml(person.telefon)}">${escapeHtml(t.copyBtn)}</button>`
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
            <h2 class="section-heading">${escapeHtml(t.emergencyScenariosHeading)}</h2>
            <div class="scenario-grid">
              ${szenarien
                .map(
                  (sz) => `
                  <article class="scenario-card">
                    <h3><span aria-hidden="true">${escapeHtml(sz.icon || '⚡')}</span> ${escapeHtml(sz.titel)}</h3>
                    ${sz.ort ? `<div class="scenario-location"><strong>${escapeHtml(t.whereLabel)}</strong> ${escapeHtml(sz.ort)}</div>` : ''}
                    ${
                      Array.isArray(sz.schritte) && sz.schritte.length > 0
                        ? `<ol class="scenario-steps">${sz.schritte.map((st) => `<li>${escapeHtml(st)}</li>`).join('')}</ol>`
                        : ''
                    }
                    <div class="scenario-links">
                      ${
                        sz.anleitung_slug
                          ? `<a href="#/anleitung/${encodeURIComponent(sz.anleitung_slug)}" class="btn btn-primary btn-sm">${escapeHtml(t.fullGuideBtn)}</a>`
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
            <h2 class="section-heading">${escapeHtml(t.emergencyHouseDataHeading)}</h2>
            <div class="house-data-grid">
              ${hausdaten
                .map(
                  (row) => `
                  <div class="house-data-card">
                    <div>
                      <div class="house-data-label">${escapeHtml(row.bezeichnung)}</div>
                      <div class="house-data-value">${escapeHtml(row.wert)}</div>
                    </div>
                    <button type="button" class="btn btn-sm" data-copy="${escapeHtml(row.wert)}" title="${escapeHtml(t.copyTitle)}">📋</button>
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
          showToast(t.copiedToast(val));
        } catch (_e) {
          showToast(t.copyFailedToast, 'error');
        }
      });
    });
  }

  // ---- Guide Editor (Markdown + Screenshot Paste/Drop) ----

  async function renderGuideEditor(existingSlug) {
    const t = tr();
    if (state.isOffline) {
      els.main.innerHTML = `
        <div class="empty-state">
          <h2>${escapeHtml(t.offlineNoEditTitle)}</h2>
          <p>${escapeHtml(t.offlineNoEditGuide)}</p>
          <a href="#/" class="btn btn-primary" style="margin-top:12px;">${escapeHtml(t.backToOverview)}</a>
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
      } catch (_err) {}
    }

    const isNew = !guide;
    let currentSlug = guide ? guide.slug : '';
    let currentImages = guide ? [...(guide.images || [])] : [];
    const defaultMarkdown = isNew ? t.defaultGuideMarkdown : guide.rawBody;

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="${guide ? `#/anleitung/${encodeURIComponent(guide.slug)}` : '#/'}" class="back-link">${escapeHtml(t.cancelBtn)}</a>
      </div>

      <section class="editor-card">
        <div class="editor-header">
          <h1>${escapeHtml(isNew ? t.newGuideHeading : t.editGuideHeading(guide.titel))}</h1>
          <div style="display:flex;gap:8px;align-items:center;">
            ${
              state.config.gitSyncEnabled
                ? `<span class="git-push-pill ${state.config.gitAutoPush ? 'is-enabled' : ''}">${
                    state.config.gitAutoPush ? '🔄 ' + escapeHtml(t.gitAutoPushOn) : '💾 ' + escapeHtml(t.gitAutoPushOff)
                  }</span>`
                : ''
            }
            <button type="button" class="btn btn-primary" id="btn-save-guide">${escapeHtml(t.saveBtn)}</button>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-field">
            <label for="ed-titel">${escapeHtml(t.fieldTitle)}</label>
            <input id="ed-titel" class="form-input" type="text" placeholder="${escapeHtml(t.fieldTitlePlaceholder)}" value="${escapeHtml(guide?.titel || '')}" />
          </div>

          <div class="form-field">
            <label for="ed-kategorie">${escapeHtml(t.fieldCategory)}</label>
            <input id="ed-kategorie" class="form-input" type="text" placeholder="${escapeHtml(t.fieldCategoryPlaceholder)}" value="${escapeHtml(guide?.kategorie || t.defaultCategory)}" />
          </div>

          <div class="form-field">
            <label for="ed-icon">${escapeHtml(t.fieldIcon)}</label>
            <input id="ed-icon" class="form-input" type="text" placeholder="📶" value="${escapeHtml(guide?.icon || '📘')}" />
          </div>

          <div class="form-field">
            <label for="ed-dauer">${escapeHtml(t.fieldDuration)}</label>
            <input id="ed-dauer" class="form-input" type="text" placeholder="${escapeHtml(t.fieldDurationPlaceholder)}" value="${escapeHtml(guide?.dauer || '')}" />
          </div>

          <div class="form-field full">
            <label for="ed-kurz">${escapeHtml(t.fieldSummary)}</label>
            <input id="ed-kurz" class="form-input" type="text" placeholder="${escapeHtml(t.fieldSummaryPlaceholder)}" value="${escapeHtml(guide?.kurzbeschreibung || '')}" />
          </div>

          <div class="form-field">
            <label for="ed-stichworte">${escapeHtml(t.fieldTags)}</label>
            <input id="ed-stichworte" class="form-input" type="text" placeholder="${escapeHtml(t.fieldTagsPlaceholder)}" value="${escapeHtml((guide?.stichworte || []).join(', '))}" />
          </div>

          <div class="form-field" style="justify-content:flex-end;">
            <label class="form-checkbox-row">
              <input id="ed-notfall" type="checkbox" ${guide?.notfall ? 'checked' : ''} />
              <span>${escapeHtml(t.fieldPinEmergency)}</span>
            </label>
          </div>
        </div>

        <div class="dropzone" id="image-dropzone">
          <p>${t.dropzoneHtml}</p>
          <input type="file" id="image-file-input" accept="image/*" multiple class="hidden" />
          <button type="button" class="btn btn-sm" id="btn-pick-image">${escapeHtml(t.pickImageBtn)}</button>
        </div>

        <div id="editor-image-gallery" class="image-gallery"></div>

        <div class="editor-tabs">
          <button type="button" class="mode-btn active" data-ed-tab="write">${escapeHtml(t.tabWrite)}</button>
          <button type="button" class="mode-btn" data-ed-tab="preview">${escapeHtml(t.tabPreview)}</button>
        </div>

        <div id="ed-write-pane">
          <div class="editor-toolbar">
            <button type="button" class="btn btn-sm" data-insert="${escapeHtml(t.insertStepTpl)}">${escapeHtml(t.insertStepBtn)}</button>
            <button type="button" class="btn btn-sm" data-insert="${escapeHtml(t.insertTipTpl)}">${escapeHtml(t.insertTipBtn)}</button>
            <button type="button" class="btn btn-sm" data-insert="${escapeHtml(t.insertImportantTpl)}">${escapeHtml(t.insertImportantBtn)}</button>
            <button type="button" class="btn btn-sm" data-insert="${escapeHtml(t.insertWarningTpl)}">${escapeHtml(t.insertWarningBtn)}</button>
          </div>
          <textarea id="ed-markdown" class="form-textarea" placeholder="${escapeHtml(t.markdownPlaceholder)}">${escapeHtml(defaultMarkdown)}</textarea>
          <p style="font-size:0.83rem;color:var(--text-muted);margin:8px 0 0;">${t.markdownTipHtml}</p>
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
        showToast(t.titleRequiredForUpload, 'error');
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
                <button type="button" class="btn btn-sm" style="flex:1;padding:4px 6px;font-size:0.76rem;" data-insert-img="${escapeHtml(img.name)}">${escapeHtml(t.insertBtn)}</button>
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
          insertAtCursor(`\n\n![${t.imageAltPlaceholder}](${name})\n`);
        });
      });

      galleryEl.querySelectorAll('[data-remove-img]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const name = btn.getAttribute('data-remove-img');
          if (!currentSlug) return;
          if (!confirm(t.confirmRemoveImage(name))) return;
          try {
            const res = await fetch(
              `/api/guides/${encodeURIComponent(currentSlug)}/images/${encodeURIComponent(name)}`,
              { method: 'DELETE' }
            );
            if (!res.ok) throw new Error(t.imageDeleteFailed);
            const data = await res.json();
            currentImages = data.images || [];
            renderGallery();
            showToast(t.imageRemoved);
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
          if (!res.ok) throw new Error(data.error || t.uploadFailed);
          currentImages = data.images || currentImages;
          renderGallery();
          insertAtCursor(`\n\n${data.image.markdown}\n`);
          showToast(t.imageUploaded(data.image.name));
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
          previewPane.innerHTML = `<p style="color:var(--text-muted);">${escapeHtml(t.previewLoading)}</p>`;
          try {
            const res = await fetch('/api/preview', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                slug: currentSlug || slugify(titleInput.value) || 'preview',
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
            previewPane.innerHTML = `${data.introHtml ? `<div class="guide-intro">${data.introHtml}</div>` : ''}${stepsPreview || `<p style="color:var(--text-muted);">${escapeHtml(t.previewEmpty)}</p>`}`;
            bindLightboxButtons();
          } catch (_err) {
            previewPane.innerHTML = `<p>${escapeHtml(t.previewError)}</p>`;
          }
        }
      });
    });

    document.getElementById('btn-save-guide').addEventListener('click', async () => {
      const titel = titleInput.value.trim();
      if (!titel) {
        showToast(t.titleRequired, 'error');
        titleInput.focus();
        return;
      }

      const payload = {
        slug: currentSlug || slugify(titel),
        frontmatter: {
          titel,
          kategorie: document.getElementById('ed-kategorie').value.trim() || t.defaultCategory,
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
        if (!res.ok) throw new Error(data.error || t.saveFailed);
        showSaveToast(data.gitPush, 'guide');
        await syncOfflineBundle({ silent: true });
        location.hash = `#/anleitung/${encodeURIComponent(data.guide.slug)}`;
      } catch (err) {
        showToast(err.message, 'error');
      }
    });
  }

  // ---- Emergency Chain Editor (YAML) ----

  async function renderEmergencyEditor() {
    const t = tr();
    if (state.isOffline) {
      els.main.innerHTML = `
        <div class="empty-state">
          <h2>${escapeHtml(t.offlineNoEditTitle)}</h2>
          <p>${escapeHtml(t.offlineNoEditEmergency)}</p>
          <a href="#/notfall" class="btn btn-primary" style="margin-top:12px;">${escapeHtml(t.backToEmergency)}</a>
        </div>
      `;
      return;
    }

    let rawYaml = state.emergency?.rawYaml || '';
    let fileName = state.emergency?.fileName || (state.config.lang === 'de' ? 'notfallkette.yaml' : 'emergency.yaml');
    try {
      const res = await fetch('/api/emergency', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        rawYaml = data.rawYaml || '';
        if (data.fileName) fileName = data.fileName;
      }
    } catch (_err) {}

    els.main.innerHTML = `
      <div class="back-bar">
        <a href="#/notfall" class="back-link">${escapeHtml(t.backToEmergency)}</a>
      </div>

      <section class="editor-card">
        <div class="editor-header">
          <h1>${escapeHtml(t.emergencyEditHeading(fileName))}</h1>
          <div style="display:flex;gap:8px;align-items:center;">
            ${
              state.config.gitSyncEnabled
                ? `<span class="git-push-pill ${state.config.gitAutoPush ? 'is-enabled' : ''}">${
                    state.config.gitAutoPush ? '🔄 ' + escapeHtml(t.gitAutoPushOn) : '💾 ' + escapeHtml(t.gitAutoPushOff)
                  }</span>`
                : ''
            }
            <button type="button" class="btn btn-primary" id="btn-save-emergency">${escapeHtml(t.saveBtn)}</button>
          </div>
        </div>
        <p style="margin-top:0;color:var(--text-secondary);font-size:0.93rem;">
          ${t.emergencyEditDesc(escapeHtml(fileName))}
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
        if (!res.ok) throw new Error(data.error || t.saveFailed);
        state.emergency = data;
        showSaveToast(data.gitPush, 'emergency');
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

    if (rawHash === '/notfall' || rawHash === '/emergency') {
      await renderEmergency();
      return;
    }

    if (rawHash === '/notfall-bearbeiten' || rawHash === '/emergency-edit') {
      await renderEmergencyEditor();
      return;
    }

    if (rawHash === '/bearbeiten' || rawHash === '/edit') {
      await renderGuideEditor(null);
      return;
    }

    if (rawHash.startsWith('/bearbeiten/')) {
      const slug = decodeURIComponent(rawHash.slice('/bearbeiten/'.length));
      await renderGuideEditor(slug);
      return;
    }

    if (rawHash.startsWith('/edit/')) {
      const slug = decodeURIComponent(rawHash.slice('/edit/'.length));
      await renderGuideEditor(slug);
      return;
    }

    if (rawHash.startsWith('/anleitung/')) {
      const slug = decodeURIComponent(rawHash.slice('/anleitung/'.length));
      await renderGuideDetail(slug);
      return;
    }

    if (rawHash.startsWith('/guide/')) {
      const slug = decodeURIComponent(rawHash.slice('/guide/'.length));
      await renderGuideDetail(slug);
      return;
    }

    renderHome();
  }

  // ---- Global Listeners & Bootstrap ----

  if (els.btnToggleTheme) {
    els.btnToggleTheme.addEventListener('click', () => {
      applyTheme(getActiveTheme() === 'dark' ? 'light' : 'dark', true);
    });
  }

  if (window.matchMedia) {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemThemeChange = (e) => {
      if (!localStorage.getItem(STORAGE_THEME_KEY)) {
        applyTheme(e.matches ? 'dark' : 'light', false);
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onSystemThemeChange);
  }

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

  let lastVisibilitySync = 0;
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible') return;
    if (
      state.currentRoute.startsWith('/bearbeiten') ||
      state.currentRoute.startsWith('/edit') ||
      state.currentRoute === '/notfall-bearbeiten' ||
      state.currentRoute === '/emergency-edit'
    ) {
      return;
    }
    const now = Date.now();
    if (now - lastVisibilitySync < 10000) return;
    lastVisibilitySync = now;
    const updated = await syncOfflineBundle({ silent: true });
    if (updated) {
      await renderRoute();
    }
  });

  async function init() {
    registerServiceWorker();

    const hadCache = loadBundleFromLocalStorage();
    applyConfigChrome();
    if (hadCache) {
      await renderRoute();
    }

    await syncOfflineBundle({ silent: true });
    await renderRoute();
  }

  init();
})();
