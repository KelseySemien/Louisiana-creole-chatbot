import test from "node:test";
import assert from "node:assert/strict";
import { createProgress } from "../js/progress.js";

function fakeStorage() {
  const map = new Map();
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
  };
}

test("progress survives a reload, and reset clears it", () => {
  const storage = fakeStorage();
  createProgress(() => storage).update("unit-1", { passed: true, best: 0.9 });
  const reloaded = createProgress(() => storage);
  assert.equal(reloaded.unit("unit-1").passed, true);
  reloaded.reset();
  assert.equal(createProgress(() => storage).unit("unit-1").passed, false);
});

test("works in memory when storage is blocked", () => {
  const progress = createProgress(() => { throw new Error("blocked"); });
  assert.equal(progress.isSaved, false);
  progress.update("unit-1", { passed: true });
  assert.equal(progress.unit("unit-1").passed, true);
  progress.reset();
  assert.equal(progress.unit("unit-1").passed, false);
});

test("works when storage fills up later", () => {
  const storage = fakeStorage();
  const progress = createProgress(() => storage);
  storage.setItem = () => { throw new Error("full"); };
  progress.update("unit-1", { best: 0.5 });
  assert.equal(progress.unit("unit-1").best, 0.5);
  assert.equal(progress.isSaved, false);
});

test("damaged saved data doesn't break the app", () => {
  for (const bad of ["not json", "null", "[]", '{"units":{"unit-1":null}}', '{"units":{"unit-1":{"known":5,"best":"x"}}}']) {
    const storage = fakeStorage();
    storage.setItem("kouri-vini-progress-v1", bad);
    assert.deepEqual(createProgress(() => storage).unit("unit-1"), { partsDone: [], known: [], best: null, passed: false }, bad);
  }
});
