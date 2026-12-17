import { test } from "vitest";
import { makeDocs } from "./fixtures.js";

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
const invalid = structuredClone(posts);
invalid[invalid.length - 1].author.address.zip = "invalid";

test("Argument validation", async ({ bench, expect }) => {
  expect(Match.test(posts, pattern)).toBe(true);
  expect(Match.test(invalid, pattern)).toBe(false);
  await bench("check 100 nested inputs", () => check(posts, pattern)).run();
  await bench("Match.test invalid last input of 100", () => {
    return Match.test(invalid, pattern);
  }).run();
});
