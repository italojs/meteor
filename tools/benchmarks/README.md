# Benchmarks

Performance benchmarks for Meteor's data-layer packages, measured with [CodSpeed](https://codspeed.io) on every pull request.

| File | Package | What it measures |
|------|---------|------------------|
| `minimongo.bench.js` | `minimongo` | Selector compile and matching, sorting, modifiers, `LocalCollection` insert/find/update and `observeChanges` |
| `ejson.bench.js` | `ejson` | `stringify`, `parse`, `clone` and `equals` on publication-like payloads |
| `diff-sequence.bench.js` | `diff-sequence` | Ordered and unordered result diffs used by observers |

The benchmarks load the package sources from `packages/` directly in Node, through [vitest](https://vitest.dev) and `@codspeed/vitest-plugin`. `setup/globals.js` sets up the globals that Meteor's build system normally provides (`Meteor`, `EJSON`, `LocalCollection`, ...), and `vitest.config.js` maps `meteor/<package>` imports to the package sources. If a benchmarked package starts to use a new `Meteor.*` helper or a new package global, add it there.

Like `tools/unit-tests`, this folder has its own `package.json`, so its dependencies never end up in the dev bundle.

All commands below run from the repo root:

```sh
# Install dependencies (first time)
npm run install:bench

# Run all benchmarks (plain vitest timings locally)
npm run bench

# Run one file
npm run bench -- minimongo

# Measure with CodSpeed, as CI does
codspeed run -m simulation -- npm run bench
```

CI runs them in `.github/workflows/codspeed.yml`.
