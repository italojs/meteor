import { test } from "vitest";
import { makeDocs } from "./fixtures.js";

const docs = makeDocs(500, 29);
const copies = EJSON.clone(docs);
const changed = docs.map((doc, i) =>
  i % 100 === 0 ? { ...doc, score: doc.score + 1 } : doc,
);
// Rotating two sorted halves stresses the backwards search for a common
// subsequence. Reversing the whole list would keep that subsequence short.
const rotated = docs.slice(250).concat(docs.slice(0, 250));
const moved = docs.slice();
moved.unshift(moved.pop());

test("Ordered diffs", async ({ bench, expect }) => {
  const cases = [
    ["same document references", docs.slice(), 0, 0],
    ["equal independent copies", copies, 0, 0],
    ["five score updates", changed, 5, 0],
    ["move last document to front", moved, 0, 1],
    ["rotate by half", rotated, 0, 250],
  ];
  for (const [name, next, changes, moves] of cases) {
    let changedCount = 0;
    let movedCount = 0;
    DiffSequence.diffQueryOrderedChanges(docs, next, {
      changed() { changedCount++; },
      movedBefore() { movedCount++; },
    });
    expect([changedCount, movedCount]).toEqual([changes, moves]);

    const observer = { changed() {}, movedBefore() {} };
    await bench(`${name} in 500 docs`, () => {
      DiffSequence.diffQueryOrderedChanges(docs, next, observer);
    }).run();
  }
});
