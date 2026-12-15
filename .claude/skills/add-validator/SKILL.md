---
name: add-validator
description: Add or update an engines key in check-engine with real version output, tests, and documentation.
---

# Add a validator

Follow [the validator guide](../../../docs/adding-a-validator.md).

1. Check the engine key in `lib/validatorRules.js`. Capture exact output from the tool's read-only version
   command, or cite official documentation when the tool isn't installed.
2. Confirm the version token is unambiguous. Use the shared Semver rule when possible; otherwise extract
   the tool version first. Account for platform, stderr and banners.
3. Add the rule and test passing and mismatched versions with the captured output in `lib/validatorRules.spec.js`.
   Keep manifest values out of command strings.
4. Update the README supported tools list; run `npm test`, `npm run lint`, and a real probe when available.
5. Report the command, sample output, and any platform limits.
