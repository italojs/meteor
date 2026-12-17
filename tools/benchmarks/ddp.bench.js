// Load the same namespace and wire helpers used by ddp-client and ddp-server.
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

test("DDP", async ({ bench, expect }) => {
  for (const [name, messages] of [["added", added], ["changed", changed]]) {
    const wire = messages.map(message => DDPCommon.stringifyDDP(message));
    expect(DDPCommon.parseDDP(wire[0])).toStrictEqual(messages[0]);

    await bench(`stringify 100 ${name} messages`, () => {
      for (const message of messages) DDPCommon.stringifyDDP(message);
    }).run();
    await bench(`parse 100 ${name} messages`, () => {
      for (const text of wire) DDPCommon.parseDDP(text);
    }).run();
  }
});
