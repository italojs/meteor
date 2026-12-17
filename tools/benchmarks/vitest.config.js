import { fileURLToPath } from "node:url";
import codspeedPlugin from "@codspeed/vitest-plugin";
import { defineConfig } from "vitest/config";
import { aliases } from "./setup/aliases.js";

// Keep the runner used to record the original 20 baselines. Switching them
// to native ESM would attribute the cost of removing Vite getters to Meteor.
const historical = ["minimongo.bench.js", "ejson.bench.js", "diff-sequence.bench.js"];

export default defineConfig({
  test: {
    root: fileURLToPath(new URL(".", import.meta.url)),
    // Register the provider per project so both report measurements in CI.
    projects: [
      {
        plugins: [codspeedPlugin()],
        resolve: {
          alias: Object.fromEntries(
            Object.entries(aliases).map(([name, url]) => [name, fileURLToPath(url)]),
          ),
        },
        test: {
          name: "historical",
          setupFiles: ["./setup/globals.js"],
          benchmark: { include: historical },
        },
      },
      {
        plugins: [codspeedPlugin()],
        test: {
          name: "native",
          experimental: { viteModuleRunner: false },
          setupFiles: ["./setup/native.js"],
          benchmark: {
            include: ["**/*.bench.js"],
            exclude: ["**/node_modules/**", ...historical],
          },
        },
      },
    ],
  },
});
