// Benchmarks for minimongo: the in-memory MongoDB implementation behind
// client-side collections, and the selector/sort/modifier engine the server
// uses to match oplog entries and publish query results.
import { test } from "vitest";
import { makeDocs } from "./fixtures.js";

const docs = makeDocs(1000);

const SIMPLE_SELECTOR = { status: "published" };
const COMPLEX_SELECTOR = {
  $or: [
    { status: { $in: ["published", "review"] }, score: { $gte: 250, $lt: 900 } },
    { tags: "meteor", "author.address.city": { $ne: "Paris" } },
  ],
  archived: { $ne: true },
  comments: { $elemMatch: { votes: { $gt: 20 } } },
};
const REGEX_SELECTOR = { title: { $regex: "number 1[0-9]*5$" } };

function countMatches(matcher) {
  let count = 0;
  for (const doc of docs) {
    if (matcher.documentMatches(doc).result) count++;
  }
  return count;
}

test("Matcher", async ({ bench }) => {
  await bench("compile complex selector", () => {
    new Minimongo.Matcher(COMPLEX_SELECTOR);
  }).run();

  const simple = new Minimongo.Matcher(SIMPLE_SELECTOR);
  await bench("documentMatches simple selector x1000", () => {
    countMatches(simple);
  }).run();

  const complex = new Minimongo.Matcher(COMPLEX_SELECTOR);
  await bench("documentMatches complex selector x1000", () => {
    countMatches(complex);
  }).run();

  const regex = new Minimongo.Matcher(REGEX_SELECTOR);
  await bench("documentMatches $regex x1000", () => {
    countMatches(regex);
  }).run();
});

test("Sorter", async ({ bench }) => {
  const comparator = new Minimongo.Sorter({
    status: 1,
    "author.address.city": -1,
    score: -1,
  }).getComparator();

  await bench("sort 1000 docs on 3 keys", () => {
    docs.slice().sort(comparator);
  }).run();
});

test("modify", async ({ bench }) => {
  const doc = structuredClone(docs[0]);
  // Idempotent modifier, so the document keeps the same shape between
  // iterations.
  const modifier = {
    $set: { status: "published", "author.address.city": "Lisbon", "comments.0.votes": 3 },
    $max: { score: 10 },
    $addToSet: { tags: "meteor" },
    $unset: { missingField: "" },
  };

  await bench("_modify with $set/$max/$addToSet/$unset", () => {
    LocalCollection._modify(doc, modifier);
  }).run();
});

test("LocalCollection", async ({ bench }) => {
  const docs200 = docs.slice(0, 200);

  await bench("insert 200 docs", () => {
    const collection = new LocalCollection();
    for (const doc of docs200) collection.insert(doc);
  }).run();

  const collection = new LocalCollection();
  for (const doc of docs) collection.insert(doc);

  await bench("find with selector, sort and limit in 1000 docs", () => {
    collection
      .find(
        { status: { $in: ["published", "review"] }, score: { $gt: 100 } },
        { sort: { score: -1, _id: 1 }, limit: 20 },
      )
      .fetch();
  }).run();

  await bench("find with field projection in 1000 docs", () => {
    collection
      .find({ tags: "meteor" }, { fields: { title: 1, "author.name": 1, score: 1 } })
      .fetch();
  }).run();

  await bench("findOne by _id x100", () => {
    for (let i = 0; i < 100; i++) {
      collection.findOne(docs[i * 10]._id);
    }
  }).run();

  await bench("update multi in 200 docs", () => {
    const c = new LocalCollection();
    for (const doc of docs200) c.insert(doc);
    c.update({ status: "draft" }, { $inc: { score: 1 }, $set: { archived: false } }, { multi: true });
  }).run();

  await bench("observeChanges sorted query while inserting 200 docs", () => {
    const c = new LocalCollection();
    let events = 0;
    const handle = c
      .find({ archived: false }, { sort: { score: -1 } })
      .observeChanges({
        addedBefore() {
          events++;
        },
        changed() {
          events++;
        },
        movedBefore() {
          events++;
        },
        removed() {
          events++;
        },
      });
    for (const doc of docs200) c.insert(doc);
    c.update({ status: "review" }, { $inc: { score: 50 } }, { multi: true });
    c.remove({ status: "archived" });
    handle.stop();
    return events;
  }).run();
});
