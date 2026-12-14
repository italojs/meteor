// Minimal `Meteor` global, enough for the data-layer packages benchmarked here
// (minimongo, ejson, diff-sequence, mongo-id, random, tracker) to load outside
// of a Meteor app. It mimics the client environment, where these packages run
// synchronously; the real helpers from packages/meteor are loaded on top of it
// in setup/globals.js.
if (!globalThis.Meteor) {
  globalThis.Meteor = {
    isClient: true,
    isServer: false,
    isCordova: false,
    isDevelopment: false,
    isProduction: true,
    isTest: false,
    _debug(...args) {
      console.error(...args);
    },
    _setImmediate(fn) {
      return setTimeout(fn, 0);
    },
    defer(fn) {
      setTimeout(fn, 0);
    },
    _suppressed_log_expected() {
      return false;
    },
  };
}

export const Meteor = globalThis.Meteor;
