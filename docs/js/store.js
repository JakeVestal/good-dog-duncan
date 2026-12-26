import { firebaseConfig } from '../config.js';
import { withDefaults, dayAt, dayKey } from './logic.js';

export const HISTORY_DAYS = 31;
const params = new URLSearchParams(location.search);
const isLocalhost = ['localhost', '127.0.0.1'].includes(location.hostname);
const emulator = isLocalhost && params.has('emulator');
export const demo = params.has('demo');

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => {
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isObj(v) && isObj(out[k]) ? merge(out[k], v) : v;
  return out;
};
export const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => b.toString(36).padStart(2, '0')).join('');

/*
 * state = { ready, user, settings, duty, days, events[], growth[], pending }
 * Both back ends expose: put(coll, id, data), patch(coll, id, data), remove(coll, id), signIn, signOut
 */
export async function createStore(onChange, onError) {
  if (demo) return localStore(onChange, (await import('./demo.js')).sample());
  if (firebaseConfig || emulator) return cloudStore(onChange, onError);
  return localStore(onChange, null);
}

function localStore(onChange, seed) {
  const KEY = 'duncan.data';
  let db = seed || JSON.parse(localStorage.getItem(KEY) || 'null') || { events: {}, growth: {}, days: {}, meta: {} };
  const list = (c) => Object.entries(db[c]).map(([id, v]) => ({ id, ...v }));
  const emit = () => onChange({
    ready: true, user: { local: true }, pending: false,
    settings: withDefaults(db.meta.settings), duty: db.meta.duty || null, days: db.days,
    events: list('events'), growth: list('growth'),
  });
  const save = () => {
    if (!seed) localStorage.setItem(KEY, JSON.stringify(db));
    emit();
  };
  if (!seed) addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { db = JSON.parse(e.newValue); emit(); } });
  queueMicrotask(emit);
  return {
    mode: seed ? 'demo' : 'local',
    put: (c, id, data) => { db[c][id] = data; save(); },
    patch: (c, id, data) => { db[c][id] = merge(db[c][id] || {}, data); save(); },
    remove: (c, id) => { delete db[c][id]; save(); },
    signOut() {},
  };
}

async function cloudStore(onChange, onError) {
  const [A, U, F] = await Promise.all([
    import('../vendor/firebase/firebase-app.js'),
    import('../vendor/firebase/firebase-auth.js'),
    import('../vendor/firebase/firebase-firestore.js'),
  ]);
  const app = A.initializeApp(emulator ? { apiKey: 'demo', projectId: 'demo-duncan' } : firebaseConfig);
  // No popup support is loaded: email and password is the only sign-in that
  // works reliably inside an installed iPhone web app.
  const auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence] });
  // The saved cache lets logs made without a signal wait on the phone and send later.
  const db = F.initializeFirestore(app, {
    localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }),
  });
  if (emulator) {
    U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  }

  const blank = () => ({ ready: false, user: null, settings: null, duty: null, days: {}, events: [], growth: [], pending: false });
  let state = blank();
  let stops = [];
  let pend = {};
  const set = (p) => { state = { ...state, ...p }; onChange(state); };

  const watch = (name, ref, apply) =>
    stops.push(F.onSnapshot(ref, { includeMetadataChanges: true }, (snap) => {
      pend[name] = snap.metadata.hasPendingWrites;
      set({ ...apply(snap), pending: Object.values(pend).some(Boolean) });
    }, onError));
  const rows = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  U.onAuthStateChanged(auth, (user) => {
    stops.forEach((f) => f());
    stops = [];
    pend = {};
    state = blank();
    if (!user) return set({ ready: true });
    set({ user: { email: user.email } });
    const now = Date.now();
    watch('settings', F.doc(db, 'meta/settings'), (s) => {
      // An empty cache is not proof that setup was never done. Wait for the server.
      if (!s.exists() && s.metadata.fromCache) return {};
      return { ready: true, settings: withDefaults(s.data()) };
    });
    watch('duty', F.doc(db, 'meta/duty'), (s) => ({ duty: s.data() || null }));
    watch('events', F.query(F.collection(db, 'events'), F.where('at', '>=', dayAt(now, -HISTORY_DAYS))), (s) => ({ events: rows(s) }));
    watch('growth', F.collection(db, 'growth'), (s) => ({ growth: rows(s) }));
    watch('days', F.query(F.collection(db, 'days'), F.where(F.documentId(), '>=', dayKey(dayAt(now, -8)))), (s) => ({
      days: Object.fromEntries(s.docs.map((d) => [d.id, d.data()])),
    }));
  });

  // Writes show up through the listeners at once. Their promises settle only
  // when the server answers, so they are not awaited.
  const ref = (c, id) => F.doc(db, c, id);
  return {
    mode: 'cloud',
    put: (c, id, data) => { F.setDoc(ref(c, id), data).catch(onError); },
    patch: (c, id, data) => { F.setDoc(ref(c, id), data, { merge: true }).catch(onError); },
    remove: (c, id) => { F.deleteDoc(ref(c, id)).catch(onError); },
    signIn: (email, pw) => U.signInWithEmailAndPassword(auth, email, pw),
    signOut: () => U.signOut(auth),
  };
}
