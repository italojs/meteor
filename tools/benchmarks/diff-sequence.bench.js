// Benchmarks for DiffSequence: computes the added/changed/moved/removed
// messages between two versions of a query result, as observers and
// publications do when results change.
import { test } from "vitest";
import { createRng, makeDocs } from "./fixtures.js";

const oldDocs = makeDocs(500, 11);

// The new result set drops some documents, changes some, adds new ones and
// reorders the rest.
const rng = createRng(13);
const newDocs = [];
oldDocs.forEach((doc, i) => {
  if (i % 17 === 0) return;
  if (i % 5 === 0) {
    newDocs.push({ ...doc, score: doc.score + 1, status: "published" });
  } else {
    newDocs.push(doc);
  }
});
newDocs.push(...makeDocs(560, 11).slice(500));
for (let i = newDocs.length - 1; i > 0; i -= 7) {
  const j = Math.floor(rng() * (i + 1));
  [newDocs[i], newDocs[j]] = [newDocs[j], newDocs[i]];
}

function toMap(list) {
  const map = new IdMap();
  for (const doc of list) map.set(doc._id, doc);
  return map;
}
const oldMap = toMap(oldDocs);
const newMap = toMap(newDocs);

const noop = () => {};
const orderedObserver = {
  addedBefore: noop,
  movedBefore: noop,
  changed: noop,
  removed: noop,
};
const unorderedObserver = { added: noop, changed: noop, removed: noop };

test("DiffSequence", async ({ bench }) => {
  await bench("diffQueryOrderedChanges 500 docs", () => {
    DiffSequence.diffQueryOrderedChanges(oldDocs, newDocs, orderedObserver);
  }).run();

  await bench("diffQueryUnorderedChanges 500 docs", () => {
    DiffSequence.diffQueryUnorderedChanges(oldMap, newMap, unorderedObserver);
  }).run();

  await bench("makeChangedFields x100", () => {
    for (let i = 0; i < 100; i++) {
      DiffSequence.makeChangedFields(newDocs[i], oldMap.get(newDocs[i]._id) || {});
    }
  }).run();
});
