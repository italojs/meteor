import path from "node:path";
import { fileURLToPath } from "node:url";
import codspeedPlugin from "@codspeed/vitest-plugin";
import { defineConfig } from "vitest/config";

const benchDir = path.dirname(fileURLToPath(import.meta.url));
const packagesDir = path.resolve(benchDir, "../../packages");

export default defineConfig({
  plugins: [codspeedPlugin()],
  resolve: {
    // Meteor resolves `meteor/<package>` imports through its own build system.
    // Point them at the package sources so they run unbundled in Node.
    alias: {
      "meteor/meteor": path.join(benchDir, "setup/meteor.js"),
      "meteor/ejson": path.join(packagesDir, "ejson/ejson.js"),
      "meteor/random": path.join(packagesDir, "random/main_server.js"),
    },
  },
  test: {
    root: benchDir,
    setupFiles: [path.join(benchDir, "setup/globals.js")],
    benchmark: {
      include: ["**/*.bench.js"],
      exclude: ["**/node_modules/**"],
    },
  },
});
