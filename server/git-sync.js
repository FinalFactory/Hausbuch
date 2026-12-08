const { execFile } = require('child_process');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const GIT_REPO_URL = (process.env.GIT_REPO_URL || '').trim();
const GIT_BRANCH = (process.env.GIT_BRANCH || 'main').trim();
const GIT_USERNAME = (process.env.GIT_USERNAME || 'x-access-token').trim();
const GIT_TOKEN = (process.env.GIT_TOKEN || '').trim();
const GIT_SYNC_DIR = path.resolve(process.env.GIT_SYNC_DIR || path.join(__dirname, '..', 'repo-sync'));
const GIT_CONTENT_SUBPATH = (process.env.GIT_CONTENT_SUBPATH || 'content').trim();
const GIT_AUTO_PUSH = process.env.GIT_AUTO_PUSH === 'true';
const GIT_AUTHOR_NAME = (process.env.GIT_AUTHOR_NAME || 'Hausbuch Web').trim();
const GIT_AUTHOR_EMAIL = (process.env.GIT_AUTHOR_EMAIL || 'hausbuch@local').trim();
const WEBHOOK_SECRET = (process.env.WEBHOOK_SECRET || '').trim();

let syncInFlight = null;
let syncQueued = false;
const syncState = {
  enabled: Boolean(GIT_REPO_URL),
  branch: GIT_BRANCH,
  lastSyncAt: null,
  lastCommit: null,
  lastDurationMs: null,
  lastError: null,
};

function isGitSyncEnabled() {
  return Boolean(GIT_REPO_URL);
}

function getEffectiveContentDir(fallbackDir) {
  if (!isGitSyncEnabled()) return fallbackDir;
  return path.join(GIT_SYNC_DIR, GIT_CONTENT_SUBPATH);
}

function buildGitAuthArgs() {
  const baseArgs = ['-c', `safe.directory=${GIT_SYNC_DIR}`, '-c', 'safe.directory=*'];
  if (!GIT_TOKEN) return baseArgs;
  // Basic auth header with Gitea/GitHub token (never written to .git/config or logs)
  const encoded = Buffer.from(`${GIT_USERNAME}:${GIT_TOKEN}`, 'utf8').toString('base64');
  return [...baseArgs, '-c', `http.extraHeader=Authorization: Basic ${encoded}`];
}

function runGit(args, cwd) {
  return new Promise((resolve, reject) => {
    const fullArgs = [...buildGitAuthArgs(), ...args];
    execFile(
      'git',
      fullArgs,
      {
        cwd,
        timeout: 30000,
        env: {
          ...process.env,
          GIT_TERMINAL_PROMPT: '0',
        },
      },
      (err, stdout, stderr) => {
        if (err) {
          // Redact token if it ever appears in an error message
          const safeMsg = String(stderr || err.message || 'Git-Fehler').replace(
            GIT_TOKEN ? new RegExp(GIT_TOKEN.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g') : /$^/,
            '***'
          );
          return reject(new Error(safeMsg.trim()));
        }
        resolve(String(stdout || '').trim());
      }
    );
  });
}

function emptyDirectoryContents(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, entry), { recursive: true, force: true });
  }
}

async function performSyncOnce() {
  if (!isGitSyncEnabled()) {
    return { skipped: true, reason: 'GIT_REPO_URL nicht gesetzt' };
  }

  const startedAt = Date.now();
  const gitDirMarker = path.join(GIT_SYNC_DIR, '.git');

  try {
    if (!fs.existsSync(gitDirMarker)) {
      // Never rmdir GIT_SYNC_DIR itself — in Docker/Unraid it is a mount point (rmdir throws EBUSY).
      fs.mkdirSync(GIT_SYNC_DIR, { recursive: true });
      emptyDirectoryContents(GIT_SYNC_DIR);
      await runGit(
        [
          'clone',
          '--depth',
          '1',
          '--branch',
          GIT_BRANCH,
          '--single-branch',
          '--no-recurse-submodules',
          GIT_REPO_URL,
          '.',
        ],
        GIT_SYNC_DIR
      );
    } else {
      await runGit(['fetch', '--depth', '1', '--no-recurse-submodules', 'origin', GIT_BRANCH], GIT_SYNC_DIR);
      await runGit(['reset', '--hard', `origin/${GIT_BRANCH}`], GIT_SYNC_DIR);
      await runGit(['clean', '-fd'], GIT_SYNC_DIR);
    }

    const commit = await runGit(['rev-parse', '--short', 'HEAD'], GIT_SYNC_DIR);
    const durationMs = Date.now() - startedAt;

    syncState.lastSyncAt = new Date().toISOString();
    syncState.lastCommit = commit;
    syncState.lastDurationMs = durationMs;
    syncState.lastError = null;

    return {
      ok: true,
      commit,
      branch: GIT_BRANCH,
      durationMs,
      syncedAt: syncState.lastSyncAt,
    };
  } catch (err) {
    syncState.lastError = err.message;
    throw err;
  }
}

async function syncFromGit() {
  if (!isGitSyncEnabled()) {
    return { skipped: true, reason: 'GIT_REPO_URL nicht gesetzt' };
  }

  if (syncInFlight) {
    syncQueued = true;
    return syncInFlight;
  }

  syncInFlight = (async () => {
    let result = await performSyncOnce();
    while (syncQueued) {
      syncQueued = false;
      result = await performSyncOnce();
    }
    return result;
  })();

  try {
    return await syncInFlight;
  } finally {
    syncInFlight = null;
  }
}

async function commitAndPushIfEnabled(message) {
  if (!isGitSyncEnabled() || !GIT_AUTO_PUSH) {
    return { enabled: GIT_AUTO_PUSH, pushed: false };
  }
  const gitDirMarker = path.join(GIT_SYNC_DIR, '.git');
  if (!fs.existsSync(gitDirMarker)) {
    return { enabled: true, pushed: false, error: 'Git repository is not initialized yet.' };
  }

  try {
    await runGit(['add', '-A', GIT_CONTENT_SUBPATH], GIT_SYNC_DIR);
    const status = await runGit(['status', '--porcelain', '--', GIT_CONTENT_SUBPATH], GIT_SYNC_DIR);
    if (!status) {
      return { enabled: true, pushed: false, reason: 'No changes to commit' };
    }
    await runGit(
      [
        '-c',
        `user.name=${GIT_AUTHOR_NAME}`,
        '-c',
        `user.email=${GIT_AUTHOR_EMAIL}`,
        'commit',
        '-m',
        message || 'Update content via Hausbuch web editor',
      ],
      GIT_SYNC_DIR
    );
    try {
      await runGit(['push', 'origin', GIT_BRANCH], GIT_SYNC_DIR);
    } catch (_firstPushErr) {
      // Retry once after rebasing onto remote in case another commit landed first
      await runGit(['pull', '--rebase', '--no-recurse-submodules', 'origin', GIT_BRANCH], GIT_SYNC_DIR);
      await runGit(['push', 'origin', GIT_BRANCH], GIT_SYNC_DIR);
    }
    const commit = await runGit(['rev-parse', '--short', 'HEAD'], GIT_SYNC_DIR);
    syncState.lastSyncAt = new Date().toISOString();
    syncState.lastCommit = commit;
    syncState.lastError = null;
    return { enabled: true, pushed: true, commit };
  } catch (err) {
    console.error('Git Auto-Push failed:', err.message);
    return { enabled: true, pushed: false, error: err.message };
  }
}

function verifyGiteaSignature(rawBodyBuffer, headers, querySecret) {
  if (!WEBHOOK_SECRET) {
    return { ok: true, mode: 'no-secret-configured' };
  }

  // 1. Gitea native HMAC-SHA256 signature header (X-Gitea-Signature / X-Hub-Signature-256)
  const giteaSig = String(headers['x-gitea-signature'] || '').trim();
  const hubSig = String(headers['x-hub-signature-256'] || '')
    .trim()
    .replace(/^sha256=/i, '');
  const providedHmac = giteaSig || hubSig;

  if (providedHmac) {
    const expectedHmac = crypto
      .createHmac('sha256', WEBHOOK_SECRET)
      .update(rawBodyBuffer || Buffer.alloc(0))
      .digest('hex');

    const a = Buffer.from(providedHmac, 'utf8');
    const b = Buffer.from(expectedHmac, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { ok: true, mode: 'hmac-sha256' };
    }
    return { ok: false, reason: 'Ungültige Gitea-Signatur' };
  }

  // 2. Direkter Secret-Header oder Query-Parameter für manuelle Auslösung
  const directSecret = String(headers['x-webhook-secret'] || querySecret || '').trim();
  if (directSecret) {
    const a = Buffer.from(directSecret, 'utf8');
    const b = Buffer.from(WEBHOOK_SECRET, 'utf8');
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return { ok: true, mode: 'direct-secret' };
    }
    return { ok: false, reason: 'Ungültiges Webhook-Secret' };
  }

  return { ok: false, reason: 'Webhook-Signatur fehlt' };
}

function getSyncState() {
  return {
    ...syncState,
    autoPush: GIT_AUTO_PUSH,
  };
}

module.exports = {
  isGitSyncEnabled,
  getEffectiveContentDir,
  syncFromGit,
  commitAndPushIfEnabled,
  verifyGiteaSignature,
  getSyncState,
  GIT_BRANCH,
  GIT_AUTO_PUSH,
};
