// Meteor normally resolves these package imports at build time.
export const aliases = {
  "meteor/meteor": new URL("./meteor.js", import.meta.url),
  "meteor/ejson": new URL("../../../packages/ejson/ejson.js", import.meta.url),
  "meteor/random": new URL("../../../packages/random/main_server.js", import.meta.url),
};
