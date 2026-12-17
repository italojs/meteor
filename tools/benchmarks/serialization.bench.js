import { test } from "vitest";
import { createRng, makeDocs } from "./fixtures.js";

const rng = createRng(31);
const bytes = Uint8Array.from({ length: 65536 }, () => Math.floor(rng() * 256));

test("Base64", async ({ bench, expect }) => {
  for (const size of [256, 65536]) {
    const data = bytes.subarray(0, size);
    const encoded = Base64.encode(data);
    expect(EJSON.equals(Base64.decode(encoded), data)).toBe(true);

    await bench(`encode ${size} bytes`, () => Base64.encode(data)).run();
    await bench(`decode ${size} bytes`, () => Base64.decode(encoded)).run();
  }
});

test("EJSON binary", async ({ bench }) => {
  const different = bytes.slice();
  different[different.length - 1] ^= 1;
  await bench("clone 64 KiB", () => EJSON.clone(bytes)).run();
  await bench("compare 64 KiB differing at the last byte", () => {
    return EJSON.equals(bytes, different);
  }).run();
});

test("EJSON plain data", async ({ bench }) => {
  // Strip Date instances before timing, keeping the nested objects and arrays.
  const json = JSON.stringify(makeDocs(100, 37));
  const payload = JSON.parse(json);
  await bench("stringify 100 plain docs", () => EJSON.stringify(payload)).run();
  await bench("parse 100 plain docs", () => EJSON.parse(json)).run();
});
