# Architecture

## Data flow

1. [`bin/check-engine.js`](../bin/check-engine.js) parses the optional manifest path and flags with Yargs.
   Command-line-usage renders help; Node's `util.styleText` handles CLI color without prototype mutation.
2. [`lib/checkSystem.js`](../lib/checkSystem.js) reads `package.json#engines` with jsonfile. A missing, unreadable
   or unparseable file or missing `engines` returns a fatal result. An empty `engines` object passes.
3. [`lib/validatorRules.js`](../lib/validatorRules.js) maps each supported key to a fixed version command
   and predicate. The checker runs the command through `child_process.exec`, passes stdout to the predicate
   and collects all checks with native `Promise.allSettled`. Semver coerces the first version-like token
   and tests it against the required range. Missing validators are warnings that fail the overall check.
4. The CLI renders all results, then sets its exit code. An engine mismatch is not a fatal load failure.

## Result and exit contracts

`require('check-engine')(path?)` returns a promise for `{ status, message, packages }`. `status` is `-1`
only for a fatal manifest error and `0` otherwise. Use `message.type === 'success'` to determine whether
the environment passed. Package entries are in completion order and report `success`, `warn` or `error`.
On success `foundVersion` echoes `expectedVersion`; on a mismatch it holds trimmed stdout or `'missing'`.
A rejected command/predicate reports `commandError` and no `foundVersion`.

| CLI situation | Exit |
| --- | --- |
| All checks pass, help, or version | 0 |
| Any engine fails, errors, or has no validator | 1 |
| Engine failure with `--ignore` | 0 (still prints the failure) |
| Manifest load, parse, or missing engines error | 255 (not suppressed by `--ignore`) |

## Tests

`lib/checkSystem.spec.js` covers orchestration and `lib/validatorRules.spec.js` uses proxyquire to supply
captured probe output. `lib/cli.spec.js` starts the real CLI against temporary manifests with real Node
version detection, checking output and exit codes.
