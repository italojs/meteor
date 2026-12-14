// Loads the Meteor packages under test from packages/ and exposes them as the
// globals that Meteor's package system would normally provide. The imports are
// dynamic so that each global exists before the next package reads it.
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);

await import("./meteor.js");
// Client helpers: Meteor._noYieldsAllowed, Meteor._SynchronousQueue,
// Meteor._isPromise, Meteor._runFresh.
await import("../../../packages/meteor/fiber_stubs_client.js");
await import("../../../packages/meteor/asl-helpers-client.js");

globalThis.Package = {};

const { Base64 } = await import("../../../packages/base64/base64.js");
globalThis.Base64 = Base64;

const { EJSON } = await import("../../../packages/ejson/ejson.js");
globalThis.EJSON = EJSON;

const { Random } = await import("../../../packages/random/main_server.js");
globalThis.Random = Random;

const { MongoID } = await import("../../../packages/mongo-id/id.js");
globalThis.MongoID = MongoID;

const { DiffSequence } = await import("../../../packages/diff-sequence/diff.js");
globalThis.DiffSequence = DiffSequence;

const { IdMap } = await import("../../../packages/id-map/id-map.js");
globalThis.IdMap = IdMap;

const { OrderedDict } = await import("../../../packages/ordered-dict/ordered_dict.js");
globalThis.OrderedDict = OrderedDict;

globalThis.GeoJSON = require("../../../packages/geojson-utils/geojson-utils.js");

globalThis.Tracker = undefined;
globalThis.Deps = undefined;
await import("../../../packages/tracker/tracker.js");

globalThis.LocalCollection = undefined;
globalThis.Minimongo = undefined;
globalThis.MinimongoTest = undefined;
globalThis.MinimongoError = undefined;
await import("../../../packages/minimongo/minimongo_common.js");
await import("../../../packages/minimongo/minimongo_server.js");
