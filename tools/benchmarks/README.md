# Meteor data-layer benchmarks

Run the suite from the repository root with Node 22.23.2 (tested locally) or
a current Node 26 release. The [workflow](../../.github/workflows/codspeed.yml)
runs on Node 22.x. Dependencies are isolated from the Meteor dev bundle.

```sh
npm run install:bench
npm run bench -- --reporter=verbose
npm run bench -- query-shapes -t 'Membership' --reporter=verbose
# Vitest appends " (bench)" to the project name.
npm run bench -- --project 'native*'
```

For a [CodSpeed](https://codspeed.io/docs/benchmarks/nodejs/vitest) simulation,
use an eligible PR, a push to `devel`, or **Actions → CodSpeed Benchmarks →
Run workflow**. With the CodSpeed CLI installed locally, run
`codspeed run -m simulation -- npm run bench`.

## What one sample measures

There are 60 workloads in eight files. Vitest reports *test groups*. CodSpeed
reports each named operation inside those groups.

| File | Cases | Work per sample |
| --- | ---: | --- |
| `minimongo.bench.js` | 12 | Existing selectors, sort, modifiers, collection operations and observer updates |
| `ejson.bench.js` | 5 | Serialize, parse, clone or compare a batch of 100 documents with special types |
| `diff-sequence.bench.js` | 3 | Mixed ordered/unordered diffs and changed fields |
| `query-shapes.bench.js` | 15 | Five precompiled scans of 1,000 docs, nine fixed-selectivity operations and one 250-doc multikey sort |
| `ordered-diffs.bench.js` | 7 | One diff of 500 documents with shared or copied records, five edits, one move or a half rotation. Two cases use a score-only projection |
| `serialization.bench.js` | 10 | Base64 encode/decode at 256 B and 64 KiB, binary clone/compare at 64 KiB and plain JSON batches of 100 docs |
| `ddp.bench.js` | 4 | Encode or parse 100 added/changed messages with dates and field clearing. Excludes transport |
| `check.bench.js` | 4 | Validate 100 nested inputs or fail on the first/last invalid ZIP code |

## How to read the results

- **Membership.** The two `_id` scans have 4 and 100 hits. To isolate list
  length, use the separate `ownerId` series. It returns the same 100 of 1,000
  documents for 4, 16 and 100 equal-length strings. Four real owners are
  spaced across each list. Measure selector construction, a precompiled scan,
  and a full `find().fetch()` separately. The full query includes compilation
  and result copying. Collection population is outside the measurement.
- **Sorting and diffs.** The multikey sort starts from a fresh unsorted copy
  prepared in `beforeEach`. Compare each default diff with its corresponding
  projected case to see how much projection matters. Replaying edits and
  checking the resulting order happen outside timing. The timed observer
  only counts callbacks.
- **Early exits.** Compare equal binary copies with mismatches at either end.
  Compare validation failures using `Match.test` for both positions. A
  failure in the first element does less work than one in the last.
- **Scope.** These are CPU workloads on seeded data in a minimal Meteor
  environment. They do not include network, database or UI latency. Compare
  the same identifier, runner, workload and Node version across commits.
  Local Vitest times and CodSpeed simulation times use different scales.
  A new benchmark needs a run on the base branch before a PR can show a
  speedup. Confirm a promising result with the full operation and package
  tests before changing production code.

## Keeping measurements comparable

The `historical` project retains the original 20 workloads and Vite loader.
Vitest may warn about [module access overhead](https://vitest.dev/guide/benchmarking#module-runner-overhead)
in those files. Changing that loader would change the baseline.

The `native` project automatically includes other `*.bench.js` files. It uses
native Node ESM and a scoped resolver in `setup/native.js` for Meteor aliases
and extensionless imports. Both projects load `setup/globals.js` and register
the CodSpeed provider. The source under `packages/` is used directly.

For new cases, use a fixed seed and name the batch size. Build inputs and
independent expectations before timing. Use `measure` for synchronous
functions whose final result can be checked afterwards. For mutable inputs,
reset them in a per-iteration hook. Keep validation outside the timed
callback. Examples include checking Base64 against Node's Buffer, replaying
ordered edits, and constructing DDP wire inputs independently of the encoder.
Use a new name when the unit of work or the input distribution changes.
