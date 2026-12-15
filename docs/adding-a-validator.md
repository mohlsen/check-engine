# Adding a validator

1. **Capture actual version output** from the target platform, including headers and whether it goes to
   stdout or stderr. Prefer a fast, read-only command without prompts, network calls or shell pipelines.
2. **Add a rule** in `lib/validatorRules.js` with the canonical `engines` key and a fixed `versionCheck`.
   The shared `versionValidate` works when the first version-like output token is the tool's version.
   If the command prints a different version first, explicitly extract the tool's token; don't run shell
   fragments derived from manifests.
3. **Test the rule** in `lib/validatorRules.spec.js` with `setupChecker({ engines: { tool: "..." } }, stdout)`.
   Use real output for a matching and mismatching range; exercise missing output and relevant platform variants.
   Look up package entries by name when checking multiple tools.
4. **Document the tool** in the README's supported dependencies list. Note any required OS or installation layout.
5. **Verify** with `npm test`, `npm run lint`, and a real CLI run against the new key when the tool is installed.

See [architecture](architecture.md) for the result contract and [known issues](known-issues.md) for
existing limitations. Do not remove existing keys without an explicit compatibility decision.
