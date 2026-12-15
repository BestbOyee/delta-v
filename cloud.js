// ══════════════════════════════════════════
//  PLAYER ACCOUNTS (username and password, no email)
// ══════════════════════════════════════════
// No server and no account setup is needed.
// Each account keeps a local copy in this browser, and a copy on the public
// MQTT brokers that the game already uses. The copy on the broker is locked
// with a key made from the password (AES-GCM), so the password is never sent.
// The same username and password load the account on any device.

const CLOUD = (function () {
  const ACCOUNTS_KEY = 'deltav_accounts_v1';
  const SESSION_KEY = 'deltav_account_v1';
  const NAME_RULE = /^[a-zA-Z0-9_]{3,16}$/;
  const PASS_MIN = 6;
  const TOPIC_PREFIX = 'deltav/accounts/v1/';
  const PBKDF2_ITER = 150000;
  // Public brokers that keep retained messages. No sign-up is needed.
  const SYNC_BROKERS = [
    { url: 'wss://public.cloud.shiftr.io:443', username: 'public', password: 'public' },
    { url: 'wss://broker.hivemq.com:8884/mqtt' },
    { url: 'wss://test.mosquitto.org:8081/mqtt' }
  ];

  const textEnc = new TextEncoder();
  const textDec = new TextDecoder();
  const HAS_SUBTLE = typeof crypto !== 'undefined' && !!crypto.subtle
    && typeof crypto.subtle.importKey === 'function';
  const SYNC_AVAILABLE = HAS_SUBTLE && typeof MqttLite !== 'undefined';

  let session = null;      // { name, salt, key } key = base64 AES key for this session
  let keyCache = null;     // CryptoKey used to lock and open the broker copy
  let busy = false;
  let pushTimer = 0;
  let syncing = false;
  let applying = false;    // true while account data is written into the game globals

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

  function keyOf(name) { return String(name || '').toLowerCase(); }

  function parseJson(text) {
    if (typeof text !== 'string' || !text) return null;
    try { return JSON.parse(text); } catch (e) { return null; }
  }

  // ── Crypto helpers ──
  function bytesToHex(bytes) {
    return Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  function hexToBytes(hex) {
    const out = new Uint8Array(hex.length / 2);
    for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
    return out;
  }

  function bytesToB64(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }

  function b64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function randomBytes(n) {
    const b = new Uint8Array(n);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b);
    else for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
    return b;
  }

  function randomSalt() { return bytesToHex(randomBytes(16)); }

  function fallbackHash(text) {
    let h1 = 0x811c9dc5, h2 = 0x01000193;
    for (let i = 0; i < text.length; i++) {
      const c = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
      h2 = Math.imul(h2 + c, 2654435761) >>> 0;
    }
    return (h1.toString(16) + h2.toString(16)).padStart(16, '0');
  }

  // Short check hash for local sign-in when there is no connection.
  function hashPass(pass, salt) {
    const text = salt + ':' + pass;
    if (HAS_SUBTLE) {
      return crypto.subtle.digest('SHA-256', textEnc.encode(text)).then(function (buf) {
        return bytesToHex(new Uint8Array(buf));
      }, function () { return fallbackHash(text); });
    }
    return Promise.resolve(fallbackHash(text));
  }

  function deriveKeyBytes(pass, salt) {
    return crypto.subtle.importKey('raw', textEnc.encode(pass), 'PBKDF2', false, ['deriveBits'])
      .then(function (base) {
        return crypto.subtle.deriveBits({
          name: 'PBKDF2', salt: hexToBytes(salt), iterations: PBKDF2_ITER, hash: 'SHA-256'
        }, base, 256);
      })
      .then(function (bits) { return new Uint8Array(bits); });
  }

  function importAesKey(bytes) {
    return crypto.subtle.importKey('raw', bytes, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }

  function encryptBlob(keyObj, keyName, salt, payload) {
    const iv = randomBytes(12);
    return crypto.subtle.encrypt({
      name: 'AES-GCM', iv: iv, additionalData: textEnc.encode('deltav:' + keyName)
    }, keyObj, textEnc.encode(JSON.stringify(payload))).then(function (ct) {
      return JSON.stringify({
        v: 1,
        u: keyName,
        n: payload.name || keyName,
        salt: salt,
        iv: bytesToB64(iv),
        data: bytesToB64(new Uint8Array(ct)),
        updated: payload.updated
      });
    });
  }

  function decryptBlob(keyObj, keyName, blob) {
    try {
      if (!blob || blob.v !== 1 || blob.u !== keyName || !blob.salt || !blob.iv || !blob.data) {
        return Promise.resolve(null);
      }
      const iv = b64ToBytes(blob.iv);
      return crypto.subtle.decrypt({
        name: 'AES-GCM', iv: iv, additionalData: textEnc.encode('deltav:' + keyName)
      }, keyObj, b64ToBytes(blob.data)).then(function (buf) {
        const data = parseJson(textDec.decode(buf));
        return data && typeof data === 'object' ? data : null;
      }, function () { return null; });
    } catch (e) { return Promise.resolve(null); }
  }

  // ── Sync over public MQTT brokers ──
  function topicFor(name) { return TOPIC_PREFIX + keyOf(name); }

  function newSyncClient(broker) {
    return new MqttLite({
      url: broker.url,
      username: broker.username || '',
      password: broker.password || '',
      keepalive: 20,
      clientId: 'dv-sync-' + Math.random().toString(36).slice(2, 10)
    });
  }

  // Read the locked account copy from all brokers. Resolves { ok, blobs }.
  function fetchRemote(name) {
    if (!SYNC_AVAILABLE) return Promise.resolve({ ok: false, blobs: [] });
    const topic = topicFor(name);
    const keyName = keyOf(name);
    return new Promise(function (resolve) {
      const clients = [];
      const blobs = [];
      let connectedAny = false;
      let pending = SYNC_BROKERS.length;
      let finished = false;
      let graceTimer = 0;
      const hardTimer = setTimeout(finish, 8000);

      function finish() {
        if (finished) return;
        finished = true;
        clearTimeout(hardTimer);
        clearTimeout(graceTimer);
        clients.forEach(function (m) { try { m.end(); } catch (e) { /* ignore */ } });
        const seen = {};
        const unique = blobs.filter(function (b) {
          const k = String(b.updated) + '|' + b.iv;
          if (seen[k]) return false;
          seen[k] = true;
          return true;
        });
        unique.sort(function (a, b) { return (Number(b.updated) || 0) - (Number(a.updated) || 0); });
        resolve({ ok: connectedAny, blobs: unique });
      }

      function settled() {
        pending--;
        if (pending > 0) return;
        if (!connectedAny) { finish(); return; }
        graceTimer = setTimeout(finish, 800);
      }

      SYNC_BROKERS.forEach(function (broker) {
        let done = false;
        let m;
        try { m = newSyncClient(broker); } catch (e) { done = true; pending--; if (pending <= 0) finish(); return; }
        clients.push(m);
        m.onConnect = function () {
          if (done) return;
          done = true;
          connectedAny = true;
          m.subscribe(topic);
          settled();
        };
        m.onMessage = function (tp, text) {
          if (tp !== topic) return;
          const blob = parseJson(text);
          if (blob && blob.v === 1 && blob.u === keyName && typeof blob.data === 'string') blobs.push(blob);
        };
        m.onClose = function () {
          if (done) return;
          done = true;
          settled();
        };
        m.onError = function () {};
        m.connect();
      });
    });
  }

  // Save the locked account copy as a retained message on all brokers.
  // Resolves true when at least one broker took it.
  function publishRaw(name, text) {
    if (!SYNC_AVAILABLE) return Promise.resolve(false);
    const topic = topicFor(name);
    return new Promise(function (resolve) {
      const clients = [];
      let sent = false;
      let pending = SYNC_BROKERS.length;
      let finished = false;
      const timer = setTimeout(finish, 9000);

      function finish() {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        clients.forEach(function (m) { try { m.end(); } catch (e) { /* ignore */ } });
        resolve(sent);
      }

      function settle() { pending--; if (pending <= 0) finish(); }

      SYNC_BROKERS.forEach(function (broker) {
        let done = false;
        let m;
        try { m = newSyncClient(broker); } catch (e) { settle(); return; }
        clients.push(m);
        function leave() {
          if (done) return;
          done = true;
          try { m.end(); } catch (e) { /* ignore */ }
          settle();
        }
        m.onConnect = function () {
          if (m.publish(topic, text, { retain: true })) sent = true;
          setTimeout(leave, 500);
        };
        m.onClose = function () { if (!done) { done = true; settle(); } };
        m.onError = function () {};
        m.connect();
      });
    });
  }

  // ── Account store on this device ──
  function readAccounts() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      const data = raw ? parseJson(raw) : null;
      return data && typeof data === 'object' ? data : {};
    } catch (e) { return {}; }
  }

  function writeAccounts(accounts) {
    try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); return true; }
    catch (e) { return false; }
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
      const s = parseJson(raw);
      if (!s || !s.name) return null;
      return { name: String(s.name), salt: String(s.salt || ''), key: String(s.key || '') };
    } catch (e) { return null; }
  }

  // ── Data in and out of the game ──
  function mergeProfile(saved) {
    if (!saved || typeof saved !== 'object') return;
    const next = Object.assign({}, userProfile);
    Object.keys(next).forEach(function (k) {
      const c = saved[k], l = next[k];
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

  function mergeSettings(saved) {
    if (!saved || typeof saved !== 'object') return;
    Object.assign(gameSettings, saved);
    applying = true;
    try {
      saveSettings();
      if (typeof refreshSettingsUi === 'function') refreshSettingsUi();
      if (typeof applyAccessibilityClasses === 'function') applyAccessibilityClasses();
    } finally { applying = false; }
  }

  function mergeBindings(saved) {
    if (!saved || typeof saved !== 'object') return;
    if (saved.solo && controlBindings.solo) Object.assign(controlBindings.solo, saved.solo);
    if (saved.coop && controlBindings.coop) {
      if (saved.coop.p1 && controlBindings.coop.p1) Object.assign(controlBindings.coop.p1, saved.coop.p1);
      if (saved.coop.p2 && controlBindings.coop.p2) Object.assign(controlBindings.coop.p2, saved.coop.p2);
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

  function applyRecord(rec) {
    if (!rec) return;
    mergeProfile(rec.profile);
    mergeSettings(rec.settings);
    mergeBindings(rec.bindings);
  }

  function snapshot(name) {
    return {
      name: name || '',
      profile: JSON.parse(JSON.stringify(userProfile)),
      settings: JSON.parse(JSON.stringify(gameSettings)),
      bindings: JSON.parse(JSON.stringify(controlBindings)),
      updated: Date.now()
    };
  }

  // Write the current game data into the local record of the signed-in account.
  function saveLocalSnapshot() {
    if (!session) return;
    const accounts = readAccounts();
    const key = keyOf(session.name);
    const rec = accounts[key];
    if (!rec) return;
    const data = snapshot(session.name);
    rec.profile = data.profile;
    rec.settings = data.settings;
    rec.bindings = data.bindings;
    rec.updated = data.updated;
    accounts[key] = rec;
    setSync(writeAccounts(accounts) ? 'SAVED' : 'NOT SAVED');
  }

  // Lock the current game data with the session key and store it on the brokers.
  function publishRemote() {
    if (!session || !keyCache || !SYNC_AVAILABLE) return Promise.resolve(false);
    const keyName = keyOf(session.name);
    const salt = session.salt;
    const payload = snapshot(session.name);
    return encryptBlob(keyCache, keyName, salt, payload).then(function (blobText) {
      return publishRaw(keyName, blobText);
    }).then(function (sent) {
      setSync(sent ? 'SYNCED' : 'NOT SYNCED');
      return sent;
    }).catch(function () {
      setSync('NOT SYNCED');
      return false;
    });
  }

  function push() {
    if (!session || applying) return Promise.resolve();
    saveLocalSnapshot();
    return publishRemote();
  }

  // Called by game save functions. Saves on this device at once and syncs soon.
  function touch() {
    if (!session || applying) return;
    saveLocalSnapshot();
    if (!SYNC_AVAILABLE || !keyCache) return;
    clearTimeout(pushTimer);
    setSync('...');
    pushTimer = setTimeout(function () { publishRemote(); }, 1600);
  }

  // Read the broker copy, merge it, and send the merged result back.
  function syncFromRemote() {
    if (!session || !keyCache || syncing) return Promise.resolve();
    syncing = true;
    const name = session.name;
    const keyName = keyOf(name);
    const keyObj = keyCache;
    setSync('...');

    return fetchRemote(name).then(function (remote) {
      if (!session || keyOf(session.name) !== keyName) return;
      if (!remote.blobs.length) {
        if (remote.ok) return publishRemote().then(function () {});
        setSync('NOT SYNCED');
        return;
      }
      let i = 0;
      function next() {
        if (i >= remote.blobs.length) return Promise.resolve(null);
        return decryptBlob(keyObj, keyName, remote.blobs[i++]).then(function (payload) {
          return payload || next();
        });
      }
      return next().then(function (payload) {
        if (!session || keyOf(session.name) !== keyName) return;
        if (!payload) { setSync('NOT SYNCED'); return; }
        const rec = readAccounts()[keyName];
        const localUpdated = rec ? (Number(rec.updated) || 0) : 0;
        if ((Number(payload.updated) || 0) > localUpdated) {
          applyRecord(payload);
          saveLocalSnapshot();
        }
        return publishRemote().then(function () {});
      });
    }).then(function () {
      syncing = false;
    }, function () {
      syncing = false;
      setSync('NOT SYNCED');
    });
  }

  // ── Account actions ──
  function readForm() {
    const name = (byId('accountUser').value || '').trim();
    const pass = byId('accountPass').value || '';
    if (!NAME_RULE.test(name)) return { error: 'Username: 3 to 16 letters, numbers or _. No spaces.' };
    if (pass.length < PASS_MIN) return { error: 'Password must be at least ' + PASS_MIN + ' characters.' };
    return { name: name, pass: pass };
  }

  function setBusy(on) {
    busy = on;
    ['accountUser', 'accountPass', 'accountSignInBtn', 'accountSignUpBtn'].forEach(function (id) {
      const el = byId(id);
      if (el) el.disabled = on;
    });
  }

  function finishLocalCreate(form, accounts, key, salt, hash, keyBytes, trySync) {
    const data = snapshot(form.name);
    accounts[key] = {
      name: form.name,
      salt: salt,
      hash: hash,
      profile: data.profile,
      settings: data.settings,
      bindings: data.bindings,
      created: data.updated,
      updated: data.updated
    };
    if (!writeAccounts(accounts)) return Promise.reject(new Error('FULL'));
    session = { name: form.name, salt: salt, key: keyBytes ? bytesToB64(keyBytes) : '' };
    saveSession();
    applyPilotName(form.name);
    if (!keyBytes) {
      refreshUi();
      setSync('NOT SYNCED');
      return Promise.resolve({ synced: false });
    }
    return importAesKey(keyBytes).then(function (keyObj) {
      keyCache = keyObj;
      refreshUi();
      if (!trySync) { setSync('NOT SYNCED'); return { synced: false }; }
      return publishRemote().then(function (sent) { return { synced: sent }; });
    });
  }

  function signUp(form) {
    const accounts = readAccounts();
    const key = keyOf(form.name);
    if (accounts[key]) return Promise.reject(new Error('TAKEN'));
    const salt = randomSalt();
    const base = hashPass(form.pass, salt);
    if (!SYNC_AVAILABLE) {
      return base.then(function (hash) {
        return finishLocalCreate(form, accounts, key, salt, hash, null, false);
      });
    }
    return fetchRemote(form.name).then(function (remote) {
      if (remote.blobs.length) throw new Error('TAKEN');
      return Promise.all([base, deriveKeyBytes(form.pass, salt)]).then(function (res) {
        return finishLocalCreate(form, accounts, key, salt, res[0], res[1], remote.ok);
      });
    });
  }

  function afterRemoteSignIn(form, key, hit) {
    const blob = hit.blob;
    const payload = hit.payload;
    const display = String(payload.name || blob.n || key);
    return hashPass(form.pass, blob.salt).then(function (hash) {
      const accounts = readAccounts();
      const old = accounts[key] || {};
      const now = Date.now();
      session = { name: display, salt: blob.salt, key: bytesToB64(hit.keyBytes) };
      keyCache = hit.keyObj;
      saveSession();
      applyPilotName(display);
      applyRecord(payload);
      const data = snapshot(display);
      accounts[key] = {
        name: display,
        salt: blob.salt,
        hash: hash,
        profile: data.profile,
        settings: data.settings,
        bindings: data.bindings,
        created: old.created || now,
        updated: (Number(payload.updated) || now)
      };
      writeAccounts(accounts);
      refreshUi();
      return publishRemote().then(function (sent) {
        return { synced: sent, name: display };
      });
    });
  }

  function signInWithoutRemote(form, key, remoteOk) {
    const rec = readAccounts()[key];
    if (!rec) return Promise.reject(new Error(remoteOk ? 'MISSING' : 'OFFLINE'));
    return hashPass(form.pass, rec.salt).then(function (hash) {
      if (hash !== rec.hash) throw new Error('WRONG');
      session = { name: rec.name, salt: rec.salt, key: '' };
      saveSession();
      applyPilotName(rec.name);
      applyRecord(rec);
      refreshUi();
      if (!SYNC_AVAILABLE || !remoteOk) {
        setSync('NOT SYNCED');
        return { synced: false, offline: !remoteOk, name: rec.name };
      }
      // Made on this device while offline: send it up now.
      return deriveKeyBytes(form.pass, rec.salt).then(function (keyBytes) {
        return importAesKey(keyBytes).then(function (keyObj) {
          session.key = bytesToB64(keyBytes);
          saveSession();
          keyCache = keyObj;
          return publishRemote().then(function (sent) {
            return { synced: sent, name: rec.name };
          });
        });
      });
    });
  }

  function signIn(form) {
    const key = keyOf(form.name);
    return fetchRemote(form.name).then(function (remote) {
      if (!remote.blobs.length) return signInWithoutRemote(form, key, remote.ok);
      let i = 0;
      function next() {
        if (i >= remote.blobs.length) return Promise.resolve(null);
        const blob = remote.blobs[i++];
        if (!blob.salt) return next();
        return deriveKeyBytes(form.pass, blob.salt).then(function (keyBytes) {
          return importAesKey(keyBytes).then(function (keyObj) {
            return decryptBlob(keyObj, key, blob).then(function (payload) {
              if (payload) return { blob: blob, payload: payload, keyBytes: keyBytes, keyObj: keyObj };
              return next();
            });
          });
        }).catch(function () { return next(); });
      }
      return next().then(function (hit) {
        if (!hit) throw new Error('WRONG');
        return afterRemoteSignIn(form, key, hit);
      });
    });
  }

  function errText(code) {
    if (code === 'TAKEN') return 'That username is taken. Pick another one.';
    if (code === 'WRONG') return 'Wrong username or password.';
    if (code === 'MISSING') return 'No account with that name yet. Create it first.';
    if (code === 'OFFLINE') return 'No connection to sync. Check your internet and try again.';
    if (code === 'FULL') return 'This browser is out of space. Could not save the account.';
    return 'Could not use the account. Try again.';
  }

  function afterSignIn(which, result) {
    if (!session) return;
    const passEl = byId('accountPass');
    if (passEl) passEl.value = '';
    refreshUi();
    if (which === 'up') {
      if (result.synced) setStatus('Account made. Sign in with the same name on any device.', 'ok');
      else setStatus('Account made on this device only. Sign in again when online to sync it.', 'warn');
      return;
    }
    if (result.offline) setStatus('Signed in offline. Sync will start when the connection is back.', 'warn');
    else if (!result.synced) setStatus('Signed in. Could not reach sync. This device uses its local save for now.', 'warn');
    else setStatus('Signed in. Your profile syncs with this account.', 'ok');
  }

  function onSubmit(which) {
    if (busy) return;
    const form = readForm();
    if (form.error) { setStatus(form.error, 'warn'); return; }
    setBusy(true);
    setStatus(which === 'up' ? 'Making your account...' : 'Checking your account...');
    const job = which === 'up' ? signUp(form) : signIn(form);
    job.then(function (result) {
      setBusy(false);
      afterSignIn(which, result || {});
    }).catch(function (err) {
      setBusy(false);
      setStatus(errText(String(err && err.message || '')), 'warn');
    });
  }

  function signOut() {
    if (!session) return;
    clearTimeout(pushTimer);
    if (keyCache) publishRemote();
    session = null;
    keyCache = null;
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
      const syncEl = byId('accountSync');
      if (!syncEl || !syncEl.textContent) setSync('SAVED');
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
    refreshUi();
    const saved = loadSession();
    if (!saved) return;
    const rec = readAccounts()[keyOf(saved.name)];
    if (!rec) { saveSession(); return; }
    session = { name: rec.name, salt: saved.salt || rec.salt, key: saved.key || '' };
    applyPilotName(rec.name);
    applyRecord(rec);
    refreshUi();
    setStatus('Signed in. Your profile syncs with this account.', '');
    if (!SYNC_AVAILABLE || !session.key) { setSync('NOT SYNCED'); return; }
    importAesKey(b64ToBytes(session.key)).then(function (keyObj) {
      keyCache = keyObj;
      return syncFromRemote();
    }).catch(function () { setSync('NOT SYNCED'); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return {
    enabled: true,
    state: function () { return session ? 'signed-in' : 'signed-out'; },
    name: function () { return session ? session.name : ''; },
    uid: function () { return session ? 'local_' + keyOf(session.name) : ''; },
    touch: touch,
    push: push
  };
})();

window.CLOUD = CLOUD;
