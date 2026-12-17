import assert from "node:assert/strict";
import { test } from "vitest";
import { makeDocs } from "./fixtures.js";

globalThis.DDPCommon = undefined;
await import("../../packages/ddp-common/namespace.js");
await import("../../packages/ddp-common/utils.js");

const docs = makeDocs(100, 41);
const added = docs.map(({ _id, ...fields }) => ({
  msg: "added", collection: "posts", id: _id, fields,
}));
const changed = docs.map(({ _id, score, createdAt }) => ({
  msg: "changed", collection: "posts", id: _id,
  fields: { score, updatedAt: createdAt, draft: undefined },
}));

// Construct the wire input independently so a change to stringifyDDP cannot
// silently change the workload or expected output of parseDDP.
function wireMessage({ msg, collection, id, fields }) {
  if (msg === "added") {
    return { msg, collection, id, fields: {
      ...fields, createdAt: { $date: fields.createdAt.getTime() },
    } };
  }
  return {
    msg, collection, id,
    fields: { score: fields.score, updatedAt: { $date: fields.updatedAt.getTime() } },
    cleared: ["draft"],
  };
}

test("DDP", async ({ bench }) => {
  for (const [name, messages] of [["added", added], ["changed", changed]]) {
    const expected = messages.map(wireMessage);
    const wire = expected.map(message => JSON.stringify(message));
    const encoded = new Array(messages.length);
    const parsed = new Array(messages.length);

    await bench(`stringify 100 ${name} messages`, () => {
      for (let i = 0; i < messages.length; i++) {
        encoded[i] = DDPCommon.stringifyDDP(messages[i]);
      }
    }).run();
    assert.deepEqual(encoded.map(text => JSON.parse(text)), expected);

    await bench(`parse 100 ${name} messages`, () => {
      for (let i = 0; i < wire.length; i++) parsed[i] = DDPCommon.parseDDP(wire[i]);
    }).run();
    assert.deepEqual(parsed, messages);
  }
});
