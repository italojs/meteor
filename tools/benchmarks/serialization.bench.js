import assert from "node:assert/strict";
import { test } from "vitest";
import { createRng, makeDocs } from "./fixtures.js";
import { measure } from "./measure.js";

const rng = createRng(31);
const bytes = Uint8Array.from({ length: 65536 }, () => Math.floor(rng() * 256));

test("Base64", async ({ bench }) => {
  for (const size of [256, 65536]) {
    const data = bytes.subarray(0, size);
    // Use an independent codec so complementary bugs cannot cancel out.
    const encoded = Buffer.from(data).toString("base64");
    const text = await measure(bench, `encode ${size} bytes`, () => Base64.encode(data));
    assert.equal(text, encoded);
    const decoded = await measure(bench, `decode ${size} bytes`, () => Base64.decode(encoded));
    assert.deepEqual(decoded, data);
  }
});

test("EJSON binary", async ({ bench }) => {
  const clone = await measure(bench, "clone 64 KiB", () => EJSON.clone(bytes));
  assert.deepEqual(clone, bytes);
  assert.notEqual(clone.buffer, bytes.buffer);

  const first = bytes.slice();
  const last = bytes.slice();
  first[0] ^= 1;
  last[last.length - 1] ^= 1;
  for (const [name, other, expected] of [
    ["compare 64 KiB equal copies", bytes.slice(), true],
    ["compare 64 KiB differing at the first byte", first, false],
    ["compare 64 KiB differing at the last byte", last, false],
  ]) {
    const equal = await measure(bench, name, () => EJSON.equals(bytes, other));
    assert.equal(equal, expected, name);
  }
});

test("EJSON plain data", async ({ bench }) => {
  // Strip Date instances before timing, keeping the nested objects and arrays.
  const json = JSON.stringify(makeDocs(100, 37));
  const payload = JSON.parse(json);
  const text = await measure(bench, "stringify 100 plain docs", () => EJSON.stringify(payload));
  assert.deepEqual(JSON.parse(text), payload);
  const parsed = await measure(bench, "parse 100 plain docs", () => EJSON.parse(json));
  assert.deepEqual(parsed, payload);
});
