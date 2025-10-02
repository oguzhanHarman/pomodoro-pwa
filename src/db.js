// Basit IndexedDB yardımcıları (fallback localStorage)
const DB_NAME = 'pomodoro-db';
const DB_VERSION = 1;
let dbPromise = null;

function openDB() {
  if (!('indexedDB' in window)) return null;
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tasks')) {
        db.createObjectStore('tasks', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('sessions')) {
        db.createObjectStore('sessions', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function withStore(storeName, mode, fn) {
  if (!dbPromise) dbPromise = openDB();
  if (!dbPromise) return Promise.resolve(fn(null, null));
  return dbPromise.then((db) =>
    new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const store = tx.objectStore(storeName);
      const res = fn(store, tx);
      tx.oncomplete = () => resolve(res);
      tx.onerror = () => reject(tx.error);
    })
  );
}

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

// Tasks
export const tasksRepo = {
  async list() {
    return withStore('tasks', 'readonly', (store) =>
      new Promise((resolve) => {
        if (!store) return resolve(loadLS('tasks', []));
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      })
    );
  },
  async add(title) {
    const t = { id: uid(), title, totalMs: 0, createdAt: Date.now(), archived: false };
    return withStore('tasks', 'readwrite', (store) => {
      if (!store) {
        const all = loadLS('tasks', []);
        all.push(t);
        saveLS('tasks', all);
        return t;
      }
      store.put(t);
      return t;
    });
  },
  async update(task) {
    return withStore('tasks', 'readwrite', (store) => {
      if (!store) {
        const all = loadLS('tasks', []);
        const i = all.findIndex((x) => x.id === task.id);
        if (i >= 0) all[i] = task;
        saveLS('tasks', all);
        return task;
      }
      store.put(task);
      return task;
    });
  },
  async remove(id) {
    return withStore('tasks', 'readwrite', (store) => {
      if (!store) {
        const all = loadLS('tasks', []);
        saveLS('tasks', all.filter((x) => x.id !== id));
        return true;
      }
      store.delete(id);
      return true;
    });
  },
};

// Sessions
export const sessionsRepo = {
  async add(s) {
    const v = { ...s, id: uid() };
    return withStore('sessions', 'readwrite', (store) => {
      if (!store) {
        const all = loadLS('sessions', []);
        all.push(v);
        saveLS('sessions', all);
        return v;
      }
      store.put(v);
      return v;
    });
  },
  async todayAgg() {
    const key = new Date().toISOString().slice(0, 10);
    const list = await withStore('sessions', 'readonly', (store) =>
      new Promise((resolve) => {
        if (!store) return resolve(loadLS('sessions', []));
        const req = store.getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => resolve([]);
      })
    );
    let totalMs = 0;
    let count = 0;
    list.forEach((s) => {
      const day = new Date(s.startAt).toISOString().slice(0, 10);
      if (day === key && s.type === 'focus') {
        totalMs += s.durationMs || 0;
        count += 1;
      }
    });
    return { totalMs, count };
  },
};

// localStorage fallback helpers
function loadLS(k, fallback) {
  try { return JSON.parse(localStorage.getItem(`db:${k}`) || 'null') ?? fallback; } catch { return fallback; }
}
function saveLS(k, v) {
  try { localStorage.setItem(`db:${k}`, JSON.stringify(v)); } catch {}
}

