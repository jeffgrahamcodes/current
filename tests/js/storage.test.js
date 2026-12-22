// INT-06: saving to localStorage, the memory fallback, and Start fresh (spec 5.4).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isValidState } from "../../game/js/savecode.js";
import { STORAGE_KEY, WRITE_DELAY_MS, createStore } from "../../game/js/storage.js";
import { OLD_FINISHED_STATE, OLD_IN_PROGRESS_STATE } from "./fixtures.js";

class FakeStorage {
  constructor(entries = {}) {
    this.map = new Map(Object.entries(entries));
  }
  get length() {
    return this.map.size;
  }
  key(index) {
    return [...this.map.keys()][index] ?? null;
  }
  getItem(key) {
    return this.map.has(key) ? this.map.get(key) : null;
  }
  setItem(key, value) {
    this.map.set(key, String(value));
  }
  removeItem(key) {
    this.map.delete(key);
  }
}

const STATE = {
  format: 1,
  theme: "dark",
  chapters: { ch1: { lessonsDone: ["l1"], editors: {}, checkpoints: {}, journal: {} } },
};

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("saving and loading (R-24)", () => {
  it("saves state and loads it back", () => {
    const storage = new FakeStorage();
    const store = createStore({ getStorage: () => storage });
    store.save(STATE);
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    expect(JSON.parse(storage.getItem(STORAGE_KEY))).toEqual(STATE);
    expect(createStore({ getStorage: () => storage }).load()).toEqual(STATE);
  });

  it("uses the one key current.v1", () => {
    expect(STORAGE_KEY).toBe("current.v1");
  });

  it("writes wait half a second after the last change", () => {
    const storage = new FakeStorage();
    const store = createStore({ getStorage: () => storage });
    expect(WRITE_DELAY_MS).toBe(500);
    store.save({ ...STATE, n: 1 });
    vi.advanceTimersByTime(400);
    store.save({ ...STATE, n: 2 });
    vi.advanceTimersByTime(400);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
    vi.advanceTimersByTime(100);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)).n).toBe(2);
  });

  it("flush writes at once, for when the page is closing", () => {
    const storage = new FakeStorage();
    const store = createStore({ getStorage: () => storage });
    store.save(STATE);
    store.flush();
    expect(JSON.parse(storage.getItem(STORAGE_KEY))).toEqual(STATE);
  });

  it("loads nothing from an empty device, or from unreadable saved text", () => {
    expect(createStore({ getStorage: () => new FakeStorage() }).load()).toBeNull();
    const store = createStore({ getStorage: () => new FakeStorage({ [STORAGE_KEY]: "{not json" }) });
    expect(store.load()).toBeNull();
    expect(store.blocked).toBe(false);
  });
});

describe("progress saved by the three-lesson Chapter 1 (R-45)", () => {
  for (const [name, old] of [
    ["in progress", OLD_IN_PROGRESS_STATE],
    ["finished", OLD_FINISHED_STATE],
  ]) {
    it(`loads ${name} progress unchanged, with a shape the game accepts`, () => {
      const storage = new FakeStorage({ [STORAGE_KEY]: JSON.stringify(old) });
      const loaded = createStore({ getStorage: () => storage }).load();
      expect(loaded).toEqual(old);
      expect(isValidState(loaded)).toBe(true);
    });
  }
});

describe("blocked storage falls back to memory (R-28)", () => {
  it("when reading localStorage itself throws (risk 13)", () => {
    const onBlocked = vi.fn();
    const store = createStore({
      getStorage: () => {
        throw new DOMException("The operation is insecure.", "SecurityError");
      },
      onBlocked,
    });
    expect(store.blocked).toBe(true);
    expect(store.load()).toBeNull();
    store.save(STATE);
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    expect(store.load()).toEqual(STATE);
    expect(onBlocked).toHaveBeenCalledTimes(1);
  });

  it("when getItem throws", () => {
    const storage = new FakeStorage();
    storage.getItem = () => {
      throw new Error("blocked");
    };
    const onBlocked = vi.fn();
    const store = createStore({ getStorage: () => storage, onBlocked });
    expect(store.load()).toBeNull();
    expect(store.blocked).toBe(true);
    expect(onBlocked).toHaveBeenCalledTimes(1);
  });

  it("when setItem throws, the game keeps going from memory and raises the note once", () => {
    const storage = new FakeStorage();
    storage.setItem = () => {
      throw new DOMException("Quota exceeded", "QuotaExceededError");
    };
    const onBlocked = vi.fn();
    const store = createStore({ getStorage: () => storage, onBlocked });
    store.save(STATE);
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    store.save({ ...STATE, n: 2 });
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    expect(store.blocked).toBe(true);
    expect(store.load()).toEqual({ ...STATE, n: 2 });
    expect(onBlocked).toHaveBeenCalledTimes(1);
  });

  it("when there is no localStorage at all", () => {
    const onBlocked = vi.fn();
    const store = createStore({ getStorage: () => undefined, onBlocked });
    expect(store.blocked).toBe(true);
    expect(onBlocked).toHaveBeenCalledTimes(1);
  });
});

describe("Start fresh (R-27)", () => {
  it("removes every key that starts with current. and nothing else", () => {
    const storage = new FakeStorage({
      [STORAGE_KEY]: JSON.stringify(STATE),
      "current.v0": "old",
      "current.theme": "dark",
      "currently-other-app": "keep",
      "other.current.v1": "keep",
      unrelated: "keep",
    });
    const store = createStore({ getStorage: () => storage });
    store.clearAll();
    expect([...storage.map.keys()].sort()).toEqual(["currently-other-app", "other.current.v1", "unrelated"]);
    expect(store.load()).toBeNull();
  });

  it("cancels a write that was waiting", () => {
    const storage = new FakeStorage();
    const store = createStore({ getStorage: () => storage });
    store.save(STATE);
    store.clearAll();
    vi.advanceTimersByTime(WRITE_DELAY_MS);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("clears memory too when storage is blocked", () => {
    const store = createStore({ getStorage: () => undefined });
    store.save(STATE);
    store.clearAll();
    expect(store.load()).toBeNull();
  });
});
