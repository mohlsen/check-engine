# Working on check-engine

check-engine is a Node.js CLI and CommonJS library that checks installed tools against a project's `package.json#engines`.
It reports mismatches; it does not install tools or repair the environment.

- **Using it in another project:** see the [preflight skill](.agents/skills/use-check-engine/SKILL.md).
- **Changing the implementation:** read [architecture](docs/architecture.md) and [known issues](docs/known-issues.md).
- **Adding a tool:** follow the [validator guide](docs/adding-a-validator.md).
- **Planning breaking changes:** see the [v2 plan](docs/v2-plan.md).

Use Node.js 22.13.0 or newer. Run `npm ci`, `npm test`, `npm run lint`, and `npm start`. Use a real CLI run as
well as stubs when changing subprocess behavior. Run `npm audit --audit-level=high` for dependency changes.

Keep CLI flags, text, exit codes and the programmatic result compatible unless the change is explicitly for a new major.
Use fixed, read-only version commands; don't interpolate manifest values into shell commands. Don't assume rule output order.
When changing a validator, use realistic version output in tests and update the README. Publishing and tagging are maintainer actions.
