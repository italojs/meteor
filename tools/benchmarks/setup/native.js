import { registerHooks } from "node:module";
import { extname } from "node:path";
import { aliases } from "./aliases.js";

// Resolve only imports originating in Meteor's source tree. Vitest and its
// dependencies keep Node's own resolution rules.
const packages = new URL("../../../packages/", import.meta.url).href;
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.startsWith(packages)) {
      if (Object.hasOwn(aliases, specifier)) {
        specifier = aliases[specifier].href;
      } else if (specifier.startsWith(".") && !extname(specifier)) {
        specifier += ".js";
      }
    }
    const resolved = nextResolve(specifier, context);
    // The repository mixes ESM and CommonJS. Package sources imported here
    // are ES modules. Preserve require() for legacy code such as geojson-utils.
    if (resolved.url.startsWith(packages) && resolved.url.endsWith(".js") &&
        context.conditions.includes("import")) {
      return { ...resolved, format: "module" };
    }
    return resolved;
  },
});

await import("./globals.js");
