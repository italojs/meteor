import assert from "node:assert/strict";
import { test } from "vitest";
import { makeDocs } from "./fixtures.js";
import { measure } from "./measure.js";

const docs = makeDocs(1000, 23);

function scan(matcher, records) {
  let hits = 0;
  for (const doc of records) {
    if (matcher.documentMatches(doc).result) hits++;
  }
  return hits;
}

test("Selector shapes", async ({ bench }) => {
  const ids = docs.filter((_, i) => i % 10 === 0).map(doc => doc._id);
  const queries = [
    ["dotted field", { "author.address.city": "Lisbon" },
      doc => doc.author.address.city === "Lisbon"],
    ["array of subdocuments", { "comments.votes": { $gt: 20 } },
      doc => doc.comments.some(comment => comment.votes > 20)],
    ["explicit array index", { "comments.0.votes": { $gt: 20 } },
      doc => doc.comments[0]?.votes > 20],
    ["$in with 4 ids", { _id: { $in: ids.slice(0, 4) } },
      (_, i) => i < 40 && i % 10 === 0],
    ["$in with 100 ids", { _id: { $in: ids } }, (_, i) => i % 10 === 0],
  ];

  for (const [name, selector, matches] of queries) {
    const matcher = new Minimongo.Matcher(selector);
    const expected = docs.filter(matches);
    assert.deepEqual(docs.filter(doc => matcher.documentMatches(doc).result), expected, name);
    const hits = await measure(bench, `match ${name} in 1000 docs`, () => scan(matcher, docs));
    assert.equal(hits, expected.length);
  }
});

test("Membership at 10% selectivity", async ({ bench }) => {
  // 40 owners, 25 documents each. Keep the same 100 hits and equal-length
  // strings at every list size. Space the four real owners across the list.
  const owner = n => `owner${String(n).padStart(3, "0")}`;
  const records = docs.map((doc, i) => ({ ...doc, ownerId: owner(i % 40) }));
  const expected = records.filter((_, i) => i % 40 < 4);
  const collection = new LocalCollection();
  for (const doc of records) collection.insert(doc);

  for (const size of [4, 16, 100]) {
    const stride = size / 4;
    const values = Array.from({ length: size }, (_, i) =>
      owner(i % stride === 0 ? i / stride : 100 + i),
    );
    const selector = { ownerId: { $in: values } };
    const label = `$in with ${size} owners`;
    const matcher = await measure(bench, `compile ${label}`, () => new Minimongo.Matcher(selector));
    assert.deepEqual(records.filter(doc => matcher.documentMatches(doc).result), expected);

    const hits = await measure(bench, `scan 1000 docs for ${label}`, () => scan(matcher, records));
    assert.equal(hits, 100);

    // Include compilation and result cloning, exclude collection population.
    const found = await measure(bench, `find and fetch 100 of 1000 docs for ${label}`,
      () => collection.find(selector).fetch());
    assert.deepEqual(found, expected);
  }
});

test("Multikey sort", async ({ bench }) => {
  const compare = new Minimongo.Sorter({
    "comments.votes": -1,
    "comments.authorId": 1,
  }).getComparator();
  const input = docs.slice(0, 250);
  // The winning vote and author must belong to the same comment. Stable
  // ties retain input order and posts with no comments sort last.
  const byComment = (a, b) => b.votes - a.votes ||
    Number(a.authorId > b.authorId) - Number(a.authorId < b.authorId);
  const expected = input
    .map(doc => ({ doc, key: doc.comments.toSorted(byComment)[0] }))
    .sort((a, b) => a.key && b.key ? byComment(a.key, b.key) : Number(!a.key) - Number(!b.key))
    .map(({ doc }) => doc._id);

  let batch;
  await bench("sort 250 docs by two fields on the same array", {
    beforeEach() { batch = input.slice(); },
  }, () => { batch.sort(compare); }).run();
  assert.deepEqual(batch.map(doc => doc._id), expected);
});
