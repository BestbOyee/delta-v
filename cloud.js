// ══════════════════════════════════════════
//  PLAYER ACCOUNTS (username and password, no email)
// ══════════════════════════════════════════
// Firebase holds the account and one profile document per player.
// This file talks to Firebase over plain HTTPS, so the game keeps no libraries.
// Signed out, the game still saves to this browser as before.

const CLOUD = (function () {
  const cfg = window.DELTAV_FIREBASE || {};
  const API_KEY = String(cfg.apiKey || '');
  const PROJECT = String(cfg.projectId || '');
  const ENABLED = !!API_KEY && !!PROJECT && !/^PASTE/.test(API_KEY) && !/^PASTE/.test(PROJECT);

  const AUTH_URL = 'https://identitytoolkit.googleapis.com/v1/accounts:';
  const TOKEN_URL = 'https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(API_KEY);
  const DOC_URL = 'https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(PROJECT)
    + '/databases/(default)/documents/users/';
  const SESSION_KEY = 'deltav_account_v1';
  const NAME_RULE = /^[a-zA-Z0-9_]{3,16}$/;
  const PASS_MIN = 6;
  const REQUEST_MS = 12000;
  const PUSH_DELAY_MS = 2500;

  let session = null;      // { uid, name, idToken, refreshToken, expiresAt }
  let busy = false;
  let pushTimer = 0;
  let pushing = false;
  let pushAgain = false;
  let applying = false;    // true while cloud data is written into the game globals

  function byId(id) { return document.getElementById(id); }

  function setStatus(text, kind) {
    const el = byId('accountStatus');
    if (!el) return;
    el.textContent = text || '';
    el.className = 'account-status' + (kind ? ' ' + kind : '');
  }

  function setSync(text) {
    const el = byId('accountSync');
    if (el) el.textContent = text;
  }

  function nameToEmail(name) { return name.toLowerCase() + '@deltav.local'; }

  function errText(code) {
    const c = String(code || '');
    if (c === 'EMAIL_EXISTS') return 'That username is taken. Pick another one.';
    if (c === 'EMAIL_NOT_FOUND' || c === 'INVALID_PASSWORD' || c === 'INVALID_LOGIN_CREDENTIALS' || c === 'INVALID_EMAIL') return 'Wrong username or password.';
    if (c === 'WEAK_PASSWORD' || c === 'PASSWORD_LENGTH') return 'Password must be at least ' + PASS_MIN + ' characters.';
    if (c === 'TOO_MANY_ATTEMPTS_TRY_LATER') return 'Too many tries. Wait a minute and try again.';
    if (c === 'USER_DISABLED') return 'This account is disabled.';
    if (c === 'OFFLINE' || c === 'NETWORK') return 'No connection. Check your internet and try again.';
    if (c === 'NOT_SETUP') return 'Accounts are not set up yet.';
    return 'Could not reach the account service. Try again.';
  }

  function parseJson(text) {
    if (typeof text !== 'string' || !text) return null;
    try { return JSON.parse(text); } catch (e) { return null; }
  }

  function validToken() {
    return new Promise(function (resolve, reject) {
      if (!session) { reject(new Error('NOT_SETUP')); return; }
      if (session.idToken && Date.now() < session.expiresAt - 60000) { resolve(session.idToken); return; }
      if (!session.refreshToken) { reject(new Error('EXPIRED')); return; }
      fetchJson(TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(session.refreshToken)
      }).then(function (data) {
        session.idToken = data.access_token;
        session.refreshToken = data.refresh_token || session.refreshToken;
        session.expiresAt = Date.now() + (Number(data.expires_in) || 3600) * 1000;
        saveSession();
        resolve(session.idToken);
      }).catch(reject);
    });
  }

  function fetchJson(url, opts) {
    opts = opts || {};
    let ctrl = null, timer = 0;
    if (typeof AbortController !== 'undefined') {
      ctrl = new AbortController();
      opts.signal = ctrl.signal;
      timer = setTimeout(function () { ctrl.abort(); }, REQUEST_MS);
    }
    return fetch(url, opts).then(function (res) {
      return res.text().then(function (text) {
        let data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) { data = null; }
        return { ok: res.ok, status: res.status, data: data };
      });
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      return r;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw new Error('OFFLINE');
    });
  }

  function authCall(endpoint, payload) {
    return fetchJson(AUTH_URL + endpoint + '?key=' + encodeURIComponent(API_KEY), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) {
        const msg = r.data && r.data.error && r.data.error.message;
        throw new Error(msg || 'NETWORK');
      }
      return r.data;
    });
  }

  function saveSession() {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch (e) { /* ignore */ }
  }

  function loadSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.uid || !s.refreshToken) return null;
      return s;
    } catch (e) { return null; }
  }

  // ── Data in and out of the game ──
  function mergeProfile(cloud) {
    if (!cloud || typeof cloud !== 'object') return;
    const next = Object.assign({}, userProfile);
    Object.keys(next).forEach(function (k) {
      const c = cloud[k], l = next[k];
      if (typeof l === 'number' && typeof c === 'number') next[k] = Math.max(l, c);
      else if (c !== undefined) next[k] = c;
    });
    ['achCompleted', 'achClaimed', 'codexSeen', 'leaderboard', 'contractArchive', 'dailyRuns'].forEach(function (k) {
      if (!Array.isArray(next[k])) next[k] = [];
    });
    if (!next.shipModules || typeof next.shipModules !== 'object') next.shipModules = {};
    if (!next.bossRushBest || typeof next.bossRushBest !== 'object') next.bossRushBest = {};
    if (!next.settingsChanged || typeof next.settingsChanged !== 'object') next.settingsChanged = {};
    userProfile = next;
    applying = true;
    try {
      saveProfile();
      if (typeof renderLauncherRecords === 'function') renderLauncherRecords();
      if (typeof updateAchBadge === 'function') updateAchBadge();
    } finally { applying = false; }
  }

  function mergeSettings(cloud) {
    if (!cloud || typeof cloud !== 'object') return;
    Object.assign(gameSettings, cloud);
    applying = true;
    try {
      saveSettings();
      if (typeof refreshSettingsUi === 'function') refreshSettingsUi();
      if (typeof applyAccessibilityClasses === 'function') applyAccessibilityClasses();
    } finally { applying = false; }
  }

  function mergeBindings(cloud) {
    if (!cloud || typeof cloud !== 'object') return;
    if (cloud.solo && controlBindings.solo) Object.assign(controlBindings.solo, cloud.solo);
    if (cloud.coop && controlBindings.coop) {
      if (cloud.coop.p1 && controlBindings.coop.p1) Object.assign(controlBindings.coop.p1, cloud.coop.p1);
      if (cloud.coop.p2 && controlBindings.coop.p2) Object.assign(controlBindings.coop.p2, cloud.coop.p2);
    }
    applying = true;
    try {
      saveBindings();
      if (typeof renderControlsConfig === 'function') renderControlsConfig();
    } finally { applying = false; }
  }

  function applyPilotName(name) {
    if (typeof brPrefs === 'undefined' || typeof brCleanName !== 'function') return;
    const clean = brCleanName(name);
    if (!clean) return;
    brPrefs.name = clean;
    if (typeof brSavePrefs === 'function') brSavePrefs();
    const input = byId('brNameInput');
    if (input) input.value = clean;
  }

  function buildDoc() {
    return {
      fields: {
        profile: { stringValue: JSON.stringify(userProfile) },
        settings: { stringValue: JSON.stringify(gameSettings) },
        bindings: { stringValue: JSON.stringify(controlBindings) }
      }
    };
  }

  function pull() {
    return validToken().then(function (token) {
      return fetchJson(DOC_URL + encodeURIComponent(session.uid), {
        headers: { Authorization: 'Bearer ' + token }
      });
    }).then(function (r) {
      if (r.status === 404) return false;
      if (!r.ok) throw new Error('READ_' + r.status);
      const f = (r.data && r.data.fields) || {};
      const profile = parseJson(f.profile && f.profile.stringValue);
      const settings = parseJson(f.settings && f.settings.stringValue);
      const bindings = parseJson(f.bindings && f.bindings.stringValue);
      mergeProfile(profile);
      mergeSettings(settings);
      mergeBindings(bindings);
      return true;
    });
  }

  function pushDoc() {
    return validToken().then(function (token) {
      return fetchJson(DOC_URL + encodeURIComponent(session.uid), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(buildDoc())
      });
    }).then(function (r) {
      if (!r.ok) throw new Error('WRITE_' + r.status);
    });
  }

  function push() {
    if (!session) return Promise.resolve();
    if (pushing) { pushAgain = true; return Promise.resolve(); }
    clearTimeout(pushTimer);
    pushing = true;
    setSync('SAVING...');
    return pushDoc().then(function () {
      setSync('SAVED');
    }, function (err) {
      setSync('NOT SAVED');
      const code = String(err && err.message || '');
      if (code === 'EXPIRED' || code === 'INVALID_REFRESH_TOKEN' || code === 'USER_NOT_FOUND') {
        dropSession('Session ended. Sign in again.');
      } else {
        setStatus('Could not save to your account. It will try again on your next game.', 'warn');
        pushTimer = setTimeout(function () { push(); }, 15000);
      }
    }).then(function () {
      pushing = false;
      if (pushAgain && session) { pushAgain = false; return push(); }
    });
  }

  // Called by game save functions. Waits a moment so a burst of saves is one upload.
  function touch() {
    if (!session || applying) return;
    clearTimeout(pushTimer);
    setSync('...');
    pushTimer = setTimeout(push, PUSH_DELAY_MS);
  }

  function dropSession(message) {
    session = null;
    saveSession();
    refreshUi();
    if (message) setStatus(message, 'warn');
  }

  // ── Account actions ──
  function readForm() {
    const name = (byId('accountUser').value || '').trim();
    const pass = byId('accountPass').value || '';
    if (!NAME_RULE.test(name)) return { error: 'Username: 3 to 16 letters, numbers or _. No spaces.' };
    if (pass.length < PASS_MIN) return { error: 'Password must be at least ' + PASS_MIN + ' characters.' };
    return { name: name, pass: pass };
  }

  function startSession(data, name) {
    session = {
      uid: data.localId,
      name: name,
      idToken: data.idToken,
      refreshToken: data.refreshToken,
      expiresAt: Date.now() + (Number(data.expiresIn) || 3600) * 1000
    };
    saveSession();
  }

  function setBusy(on) {
    busy = on;
    ['accountUser', 'accountPass', 'accountSignInBtn', 'accountSignUpBtn'].forEach(function (id) {
      const el = byId(id);
      if (el) el.disabled = on || !ENABLED;
    });
  }

  function signIn(name, pass) {
    return authCall('signInWithPassword', { email: nameToEmail(name), password: pass, returnSecureToken: true })
      .then(function (data) {
        startSession(data, name.toLowerCase());
        return pull();
      });
  }

  function signUp(name, pass) {
    return authCall('signUp', { email: nameToEmail(name), password: pass, returnSecureToken: true })
      .then(function (data) {
        startSession(data, name.toLowerCase());
        return pushDoc(); // first save: move this browser's profile up
      });
  }

  function afterSignIn(wasNew) {
    if (!session) return;
    applying = true;
    try { applyPilotName(session.name); } finally { applying = false; }
    const passEl = byId('accountPass');
    if (passEl) passEl.value = '';
    refreshUi();
    setStatus(wasNew ? 'Account made. Your profile now saves to this account.' : 'Signed in. Your profile loads on every device.', 'ok');
  }

  function onSubmit(which) {
    if (busy) return;
    if (!ENABLED) { setStatus(errText('NOT_SETUP'), 'warn'); return; }
    const form = readForm();
    if (form.error) { setStatus(form.error, 'warn'); return; }
    setBusy(true);
    setStatus(which === 'up' ? 'Making your account...' : 'Signing in...');
    const job = which === 'up' ? signUp(form.name, form.pass) : signIn(form.name, form.pass);
    job.then(function (found) {
      setBusy(false);
      afterSignIn(which === 'up');
      if (which === 'in' && found === false) setStatus('Signed in. This account is new, so this browser\'s profile was saved to it.', 'ok');
    }).catch(function (err) {
      setBusy(false);
      const code = String(err && err.message || '');
      if (code === 'EXPIRED' || code === 'INVALID_REFRESH_TOKEN') dropSession();
      if (session) dropSession();
      setStatus(errText(code), 'warn');
    });
  }

  function signOut() {
    if (!session) return;
    session = null;
    clearTimeout(pushTimer);
    saveSession();
    refreshUi();
    setStatus('Signed out. This browser still saves your profile.', '');
  }

  function refreshUi() {
    const inEl = byId('accountSignedIn');
    const outEl = byId('accountSignedOut');
    if (!inEl || !outEl) return;
    const signedIn = !!session;
    inEl.classList.toggle('hidden', !signedIn);
    outEl.classList.toggle('hidden', signedIn);
    if (signedIn) {
      byId('accountName').textContent = session.name;
      setSync('SAVED');
    } else {
      setSync('');
    }
  }

  function init() {
    const inEl = byId('accountSignedIn');
    const outEl = byId('accountSignedOut');
    if (!inEl || !outEl) return;
    byId('accountSignInBtn').addEventListener('click', function () { onSubmit('in'); });
    byId('accountSignUpBtn').addEventListener('click', function () { onSubmit('up'); });
    byId('accountSignOutBtn').addEventListener('click', signOut);
    ['accountUser', 'accountPass'].forEach(function (id) {
      byId(id).addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { e.preventDefault(); onSubmit('in'); }
      });
    });
    if (!ENABLED) {
      setBusy(false);
      refreshUi();
      setStatus('Accounts are not set up on this site yet. Local saves still work.', '');
      return;
    }
    refreshUi();
    const saved = loadSession();
    if (!saved) return;
    session = saved;
    setBusy(true);
    setStatus('Checking your account...');
    pull().then(function () {
      setBusy(false);
      afterSignIn(false);
      setSync('SAVED');
    }).catch(function (err) {
      setBusy(false);
      const code = String(err && err.message || '');
      dropSession();
      setStatus(code === 'OFFLINE' ? 'Offline. Sign in again when you have internet.' : errText(code === 'EXPIRED' ? 'NOT_SETUP' : code), 'warn');
    });
  }

  window.addEventListener('online', function () { if (session) push(); });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    enabled: ENABLED,
    state: function () { return session ? 'signed-in' : 'signed-out'; },
    name: function () { return session ? session.name : ''; },
    uid: function () { return session ? session.uid : ''; },
    touch: touch,
    push: push
  };
})();

window.CLOUD = CLOUD;
