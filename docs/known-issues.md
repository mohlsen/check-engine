# Known issues and compatibility constraints

These behaviors are kept in the maintenance line. See the [v2 plan](v2-plan.md) for proposed changes.

- **The API status is not a validation verdict.** `status` stays 0 after a mismatch. Read `message.type`.
- **Detected versions are inconsistent.** `foundVersion` echoes the requirement on success and holds raw
  stdout on a mismatch. Output order depends on how long each probe takes.
- **Fatal errors look alike.** A missing or malformed manifest produces the same “not found” message and
  CLI exit 255. An absent `engines` field also exits 255. `--ignore` only suppresses engine failures.
- **Unknown keys are warnings that fail the run.** A warning does not imply a successful exit.
- **Most rules rely on the first version-like token.** If stdout contains no usable version, Semver coercion
  returns null, and the result contains a predicate error rather than a clear no-version diagnostic.
- **Some probes are platform-specific or global-only.** Several use Homebrew or `grep`; the `windows` probe
  expects `cmd.exe`; `java` probes the JDK via `javac`. The global npm probes do not see local packages.
- **Some tools are legacy.** Bower, JXCore, and NSP remain present for compatibility.
