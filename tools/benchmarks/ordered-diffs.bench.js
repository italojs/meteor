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

// Replay the actual edits once outside timing. Counting callbacks alone
// cannot detect a move to the wrong position or a change to the wrong field.
function verifyDiff(next, options, changes, moves) {
  const replay = docs.slice();
  const indexOf = id => {
    const index = replay.findIndex(doc => doc._id === id);
    assert.notEqual(index, -1);
    return index;
  };
  let changedCount = 0;
  let movedCount = 0;
  DiffSequence.diffQueryOrderedChanges(docs, next, {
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
  ];
  for (const [name, next, changes, moves, options] of cases) {
    verifyDiff(next, options, changes, moves);

    let events;
    const observer = {
      changed() { events++; },
      movedBefore() { events++; },
    };
    await bench(`${name} in 500 docs`, () => {
      events = 0;
      DiffSequence.diffQueryOrderedChanges(docs, next, observer, options);
    }).run();
    assert.equal(events, changes + moves);
  }
});
