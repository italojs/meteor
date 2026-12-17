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

## Isolating costs

The original 20 cases cover common operations. Another 25 use the same seeded
data generator to separate costs that can overlap in a full query or message.

| File | Cases | Workloads |
|------|------:|-----------|
| `query-shapes.bench.js` | 6 | Dotted fields, implicit and explicit array lookups, 4 vs 100 IDs in `$in`, and a compound multikey sort |
| `ordered-diffs.bench.js` | 5 | Shared references, independent copies, five changes, a single move and a half rotation |
| `serialization.bench.js` | 8 | Plain JSON data, binary clone and comparison, and Base64 encoding and decoding at two sizes |
| `ddp.bench.js` | 4 | DDP `added` and `changed` wire messages, including cleared fields and dates |
| `check.bench.js` | 2 | Successful validation of nested inputs and a late failure in `Match.test` |

Run a focused group with `npm run bench -- ordered-diffs --reporter=verbose`.
For local timings across files, use
`npm run bench -- --reporter=verbose --no-file-parallelism`. These timings
include Vitest module access overhead. Confirm promising changes on the target
Node version and compare the same benchmark IDs in CodSpeed.

Keep fixture creation, selector compilation (for scans), and correctness
checks outside the measured callbacks. DDP measures serialization only.
The ordered cases use the default projection and count changes and moves
before timing. A rotation exercises a long search through previous positions
without changing the documents.

The first run of a new case establishes a measurement. Once a case runs
on the base branch, compare implementation changes in a separate PR.
To repeat a run on an existing branch, use **Actions → CodSpeed Benchmarks
→ Run workflow** and select the branch.
