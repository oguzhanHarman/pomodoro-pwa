// Basit global store (publish/subscribe)
export function createStore(initial) {
  let state = Object.freeze({ ...initial });
  const subs = new Set();
  const getState = () => state;
  const setState = (updater) => {
    const next = typeof updater === 'function' ? updater(state) : updater;
    state = Object.freeze({ ...state, ...next });
    subs.forEach((fn) => fn(state));
  };
  const subscribe = (fn) => {
    subs.add(fn);
    return () => subs.delete(fn);
  };
  return { getState, setState, subscribe };
}

// Yerel ayarlar için basit persist
export const persist = {
  load(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  },
  save(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  },
};

