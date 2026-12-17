import assert from "node:assert/strict";
import { test } from "vitest";
import { makeDocs } from "./fixtures.js";

const docs = makeDocs(500, 29);
const changed = docs.map((doc, i) =>
  i % 100 === 0 ? { ...doc, score: doc.score + 1 } : doc,
);
// Rotating two sorted halves stresses the backwards search for a common
// subsequence. Reversing the whole list would keep that subsequence short.
const rotated = docs.slice(250).concat(docs.slice(0, 250));
const moved = docs.slice();
moved.unshift(moved.pop());
const scoresOnly = { projectionFn: LocalCollection._compileProjection({ score: 1 }) };

// Many short moves stress the cost of finding a nearby insertion point.
// Keep the records small so projection work does not hide that cost.
const pairs = Array.from({ length: 5000 }, (_, i) => ({
  _id: "doc-" + i, score: i, group: "A",
}));
const swapped = pairs.map((_, i) => pairs[i % 2 === 0 ? i + 1 : i - 1]);

// Replay the actual edits once outside timing. Counting callbacks alone
// cannot detect a move to the wrong position or a change to the wrong field.
function verifyDiff(previous, next, options, changes, moves) {
  const replay = previous.slice();
  const indexOf = id => {
    const index = replay.findIndex(doc => doc._id === id);
    assert.notEqual(index, -1);
    return index;
  };
  let changedCount = 0;
  let movedCount = 0;
  DiffSequence.diffQueryOrderedChanges(previous, next, {
    addedBefore() { assert.fail("Unexpected insertion"); },
    removed() { assert.fail("Unexpected removal"); },
    changed(id, fields) {
      const index = indexOf(id);
      replay[index] = { ...replay[index], ...fields };
      changedCount++;
    },
    movedBefore(id, before) {
      const [item] = replay.splice(indexOf(id), 1);
      replay.splice(before === null ? replay.length : indexOf(before), 0, item);
      movedCount++;
    },
  }, options);
  assert.equal(changedCount, changes);
  assert.equal(movedCount, moves);
  assert.deepEqual(replay, next);
}

test("Ordered diffs", async ({ bench }) => {
  const cases = [
    ["same document references", docs.slice(), 0, 0],
    ["equal independent copies", structuredClone(docs), 0, 0],
    ["five score updates", changed, 5, 0],
    ["move last document to front", moved, 0, 1],
    ["rotate by half", rotated, 0, 250],
    ["five score updates with score projection", changed, 5, 0, scoresOnly],
    ["rotate by half with score projection", rotated, 0, 250, scoresOnly],
    ["swap adjacent pairs", swapped, 0, 2500, undefined, pairs],
    ["swap adjacent pairs with score projection", swapped, 0, 2500, scoresOnly, pairs],
  ];
  for (const [name, next, changes, moves, options, previous = docs] of cases) {
    verifyDiff(previous, next, options, changes, moves);

    let events;
    const observer = {
      changed() { events++; },
      movedBefore() { events++; },
    };
    await bench(`${name} in ${previous.length} docs`, () => {
      events = 0;
      DiffSequence.diffQueryOrderedChanges(previous, next, observer, options);
    }).run();
    assert.equal(events, changes + moves);
  }
});
