// Separate dotted traversal, membership and multikey sorting from the
// compound selector and scalar sort benchmarks.
import { test } from "vitest";
import { makeDocs } from "./fixtures.js";

const docs = makeDocs(1000, 23);
const ids = docs.filter((_, i) => i % 10 === 0).map(doc => doc._id);

test("Selector shapes", async ({ bench, expect }) => {
  const queries = [
    ["dotted field", { "author.address.city": "Lisbon" }],
    ["array of subdocuments", { "comments.votes": { $gt: 20 } }],
    ["explicit array index", { "comments.0.votes": { $gt: 20 } }],
    ["$in with 4 ids", { _id: { $in: ids.slice(0, 4) } }],
    ["$in with 100 ids", { _id: { $in: ids } }],
  ];

  for (const [name, selector] of queries) {
    const matcher = new Minimongo.Matcher(selector);
    const scan = () => {
      let hits = 0;
      for (const doc of docs) {
        if (matcher.documentMatches(doc).result) hits++;
      }
      return hits;
    };
    // Each scan includes both hits and misses. Exclude compilation.
    const hits = scan();
    expect(hits).toBeGreaterThan(0);
    expect(hits).toBeLessThan(docs.length);
    await bench(`match ${name} in 1000 docs`, scan).run();
  }
});

test("Multikey sort", async ({ bench }) => {
  const compare = new Minimongo.Sorter({
    "comments.votes": -1,
    "comments.authorId": 1,
  }).getComparator();
  await bench("sort 250 docs by two fields on the same array", () => {
    docs.slice(0, 250).sort(compare);
  }).run();
});
