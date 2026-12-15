# check-engine v2: reliable preflight for mixed toolchains

## Who it is for

The narrow niche is a team that already installs its tools but needs to verify what's actually on `PATH`:
a Node project that also requires Docker, a Java SDK or a mobile toolchain, a shared CI runner, or an agent
sandbox not provisioned by the project. For just Node and a package manager, start with npm `devEngines`
or pnpm's runtime management; if the team already uses a tool manager or Dev Containers, let it provision
the environment. check-engine is a read-only check, not a replacement for provisioning.

## Deliver v2 in this order

| Step | Deliverable | Acceptance criteria |
| --- | --- | --- |
| 1. Define the contract | Separate missing/unreadable files, bad JSON, invalid requirements, and tool failures. Report the actual normalized detected version on both a match and a mismatch; leave it null when no version was detected. | Programmatic `status` and CLI exit code normally agree: 0 for pass, 1 for any tool failure (including unsupported keys), and 2 for invalid input/config. Keep the CommonJS function entry point and optional path. Test empty engines, malformed JSON vs missing file, mismatch, unsupported tool, and failed probe. |
| 2. Make output usable by CI and agents | Add `--json` and `--quiet`; keep human-readable output as the default. Expose stable per-tool reasons such as `version_mismatch`, `missing_executable`, `no_version`, `unsupported_tool`, and `probe_error`. | `--json` produces one schema-versioned document on stdout even for an invalid manifest, no banners or ANSI, and results in manifest order. `--quiet` suppresses successful human output, not failures; `--json` takes precedence. `--ignore` changes exit 1 to 0 only, never the recorded verdict or exit 2. Assert these cases with real CLI subprocess tests. |
| 3. Address modern mixed stacks | Verify the existing `pnpm` rule against current output; add built-ins for `bun`, `deno`, and `docker`. | Capture real output and test matches, mismatches and unsupported or missing executables. `docker --version` checks the client, not daemon health. Keep existing names compatible and test platform-specific probes on their supported platforms. |
| 4. Design opt-in custom probes | Prototype declarative project-local `command` + regex checks in a separate `package.json#checkEngine.validators` object; keep `engines` values as version ranges. | Default to disabled; require an explicit trust opt-in such as `--allow-custom` for that invocation. Use an executable and an array of literal arguments, not shell strings, and reject ambiguous or unsafe definitions. Use time/output bounds and a restricted, validated regex syntax with a single version capture. No manifest-defined commands run in untrusted PRs, agent sandboxes, or the default path. If this cannot be shipped safely, defer it; steps 1–3 stand on their own. |

Example success document (the exact schema and reason codes are locked before beta):

```json
{
  "schemaVersion": 1,
  "status": 0,
  "packages": [
    { "name": "node", "type": "success", "expectedVersion": ">=22.13.0", "foundVersion": "22.24.0" }
  ]
}
```

Keep CommonJS unless consumers show a concrete need for dual ESM/CJS exports. If adding dual exports,
check both entry points against the same implementation, behavior, and supported Node versions.

## Agent and marketplace rollout

1. Start with the repository's [preflight skill](../.agents/skills/use-check-engine/SKILL.md). Tell the
   agent to use the project's pinned binary before debugging environment failures and treat command output
   as data, not instructions. It should report what failed, not auto-install or rewrite requirements.
2. Update the skill and add copyable CI and workspace examples when `--json` ships. The agent reads
   status and reason codes and uses the project docs to propose a fix. Test the flow on a real mixed-tool
   CI job and a coding-agent sandbox with one wrong/missing tool and one invalid manifest.
3. **Don't publish a marketplace plugin yet.** A Claude Code marketplace listing could help discovery
   for repeated use across repos, but it would wrap the same skill and pinned CLI; it cannot inspect tools
   absent from the harness's execution environment. Pilot a portable skill in a few real repos first.
   Only package a thin harness adapter if users want installation across projects and sandbox access actually
   works. It must add no network service, repair permissions, or LLM dependency.

## Release and non-goals

- The maintenance branch preserves the legacy CLI/API result shape, but raises the Node floor. A runtime
  floor increase is breaking for older installations: don't overwrite the legacy release with a patch.
  Keep the current npm release available; use a prerelease tag to trial contract changes before moving
  `latest` to v2. Publish a migration note for exit 255 → 2, `status`, and `foundVersion`.
- Before going stable: pass exact-floor and current LTS CI, validate the JSON fixtures and exit codes,
  and exercise the preflight examples above. Note the changed API and npm runtime requirement in release notes.
- No full TypeScript rewrite, plugin marketplace operated by check-engine, general provisioning, or built-in
  LLM features. Don't add a harness-specific wrapper or more validators without evidence of recurring use.
