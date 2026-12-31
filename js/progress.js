// Saves progress in the browser. If storage is blocked or full, progress is
// kept in memory instead, so the app works until the page is closed.

const KEY = "kouri-vini-progress-v1";

const strings = (value) => (Array.isArray(value) ? value.filter((v) => typeof v === "string") : []);

// Saved data could be damaged or edited, so rebuild it field by field.
function clean(saved) {
  const units = {};
  for (const [id, unit] of Object.entries(saved?.units ?? {})) {
    units[id] = {
      partsDone: Array.isArray(unit?.partsDone) ? unit.partsDone.filter(Number.isInteger) : [],
      known: strings(unit?.known),
      best: Number.isFinite(unit?.best) ? Math.min(1, Math.max(0, unit.best)) : null,
      passed: unit?.passed === true,
    };
  }
  return { units };
}

// getStorage is a function because just reading window.localStorage can fail.
export function createProgress(getStorage) {
  let storage = null;
  let state = { units: {} };
  try {
    storage = getStorage();
    storage.setItem(`${KEY}-test`, "1");
    storage.removeItem(`${KEY}-test`);
  } catch {
    storage = null;
  }
  try {
    state = clean(JSON.parse(storage?.getItem(KEY) ?? "{}"));
  } catch {
    // Unreadable data: start fresh.
  }

  return {
    get state() { return state; },
    get isSaved() { return storage !== null; },
    unit(id) {
      return state.units[id] ?? { partsDone: [], known: [], best: null, passed: false };
    },
    update(id, changes) {
      state.units[id] = { ...this.unit(id), ...changes };
      try {
        storage?.setItem(KEY, JSON.stringify(state));
      } catch {
        storage = null;
      }
    },
    reset() {
      state = { units: {} };
      try {
        storage?.removeItem(KEY);
      } catch {
        storage = null;
      }
    },
  };
}
