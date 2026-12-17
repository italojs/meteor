import assert from "node:assert/strict";
import { test } from "vitest";
import { makeDocs } from "./fixtures.js";
import { measure } from "./measure.js";

await import("../../packages/meteor/helpers.js");
await import("../../packages/meteor/dynamics_browser.js");
await import("../../packages/meteor/errors.js");
const { check, Match } = await import("../../packages/check/match.js");

const posts = makeDocs(100, 43).map(({ _id, title, tags, author }) => ({
  _id, title, tags, author,
}));
const pattern = [{
  _id: String,
  title: String,
  tags: [String],
  author: { name: String, address: { city: String, zip: Match.Integer } },
}];

test("Argument validation", async ({ bench }) => {
  // check throws on failure. Compare early vs late failure using the same
  // non-throwing API and the same invalid field.
  await bench("check 100 nested inputs", () => check(posts, pattern)).run();
  const first = structuredClone(posts);
  const last = structuredClone(posts);
  first[0].author.address.zip = "invalid";
  last[last.length - 1].author.address.zip = "invalid";

  for (const [name, input, expected] of [
    ["Match.test 100 valid inputs", posts, true],
    ["Match.test invalid first input of 100", first, false],
    ["Match.test invalid last input of 100", last, false],
  ]) {
    const valid = await measure(bench, name, () => Match.test(input, pattern));
    assert.equal(valid, expected, name);
  }
});
