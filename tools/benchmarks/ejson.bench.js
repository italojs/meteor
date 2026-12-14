// Benchmarks for EJSON: the serialization layer of every DDP message and
// method call, and the clone/equals helpers used throughout the data layer.
import { test } from "vitest";
import { createRng, makeDocs } from "./fixtures.js";

const rng = createRng(7);
const bytes = new Uint8Array(256);
for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(rng() * 256);

// A batch of documents like the ones a publication sends to a client, with
// EJSON-only types (Date, binary, ObjectID) inside.
const payload = makeDocs(100, 7).map((doc, i) => ({
  ...doc,
  ownerId: new MongoID.ObjectID(i.toString(16).padStart(24, "0")),
  avatar: i % 10 === 0 ? bytes : null,
  updatedAt: new Date(Date.UTC(2025, 5, 1) + i * 60_000),
}));
const payloadString = EJSON.stringify(payload);
const payloadCopy = EJSON.clone(payload);

test("EJSON", async ({ bench }) => {
  await bench("stringify 100 docs", () => {
    EJSON.stringify(payload);
  }).run();

  await bench("stringify 100 docs canonical", () => {
    EJSON.stringify(payload, { canonical: true });
  }).run();

  await bench("parse 100 docs", () => {
    EJSON.parse(payloadString);
  }).run();

  await bench("clone 100 docs", () => {
    EJSON.clone(payload);
  }).run();

  await bench("equals 100 docs", () => {
    EJSON.equals(payload, payloadCopy);
  }).run();
});
