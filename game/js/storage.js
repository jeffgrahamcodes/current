// Saves progress to localStorage, or to memory when storage is blocked (spec 5.4).
// Every read and write sits in try/catch, including the read of window.localStorage
// itself, which throws in some browsers (risk 13).

export const STORAGE_KEY = "current.v1";
export const KEY_PREFIX = "current.";
export const WRITE_DELAY_MS = 500;

export function createStore({
  getStorage = () => globalThis.localStorage,
  delay = WRITE_DELAY_MS,
  onBlocked = () => {},
} = {}) {
  let storage = null;
  let blocked = false;
  let memory = null;
  let timer = null;

  function block() {
    if (blocked) return;
    blocked = true;
    storage = null;
    onBlocked();
  }

  try {
    storage = getStorage();
    if (!storage) block();
  } catch {
    block();
  }

  function cancel() {
    clearTimeout(timer);
    timer = null;
  }

  return {
    get blocked() {
      return blocked;
    },

    load() {
      if (blocked) return memory;
      let raw;
      try {
        raw = storage.getItem(STORAGE_KEY);
      } catch {
        block();
        return memory;
      }
      if (raw == null) return memory;
      try {
        return JSON.parse(raw);
      } catch {
        return memory;
      }
    },

    // Keeps the state in memory at once, and writes it half a second after the last change.
    save(state) {
      memory = state;
      cancel();
      timer = setTimeout(() => this.flush(), delay);
    },

    flush() {
      cancel();
      if (blocked || memory == null) return;
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(memory));
      } catch {
        block();
      }
    },

    // Start fresh: removes every key that starts with "current." (R-27).
    clearAll() {
      cancel();
      memory = null;
      if (blocked) return;
      try {
        const keys = [];
        for (let index = 0; index < storage.length; index++) keys.push(storage.key(index));
        for (const key of keys) if (key?.startsWith(KEY_PREFIX)) storage.removeItem(key);
      } catch {
        block();
      }
    },
  };
}
