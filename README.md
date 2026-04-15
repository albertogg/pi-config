# pi-config

Personal Pi package for Albert's extensions and skills.

This repo follows the same single-package shape as [`agent-stuff`](https://github.com/mitsuhiko/agent-stuff): keep your personal Pi resources in one publishable package, install it locally during development, and publish it to npm when ready.

## Goals

- Publishable to npm
- Installable from a local path
- Friendly for local iteration with `/reload`
- Easy to compose with third-party and local packages via `settings.json`

## Install

### Local development

Install directly from this repo:

```bash
pi install /absolute/path/to/pi-config
```

After editing files in this repo, run:

```text
/reload
```

Pi reloads extensions, skills, prompts, and themes from the same local path.

For one-off testing, you can also run:

```bash
pi -e /absolute/path/to/pi-config
```

### Published package

```bash
pi install npm:@albertogg/pi-config
```

## Project settings

This repo includes a committed project-local settings file at `.pi/settings.json` based on your current Pi setup.

```json
{
  "defaultProvider": "openai-codex",
  "defaultModel": "gpt-5.4",
  "packages": [
    "npm:@albertogg/pi-config",
    "npm:@juanibiapina/pi-tokyonight",
    "npm:@sherif-fanous/pi-rtk"
  ],
  "theme": "tokyonight-moon",
  "hideThinkingBlock": true,
  "defaultThinkingLevel": "medium"
}
```

Use this as the base package composition, then add more packages as needed.

## Compose with third-party or local packages

Use `settings.json` to combine this package with others.

Example:

```json
{
  "packages": [
    "npm:@albertogg/pi-config",
    "npm:some-third-party-package",
    "/absolute/path/to/local-pi-package"
  ]
}
```

Recommended workflow:

- Keep personal default extensions and skills in this repo
- Add third-party Pi packages in `settings.json`
- Add in-progress local Pi packages by absolute path in `settings.json`
- Edit local packages in place, then run `/reload`

## Repo layout

```text
extensions/
skills/
.pi/settings.json
```

- `extensions/` — personal Pi extensions
- `skills/` — personal Pi skills
- `.pi/settings.json` — project-local package composition

## Included skills

## Included extensions

Current bundled extensions:

- `attention-notify` — terminal/system notifications when Pi finishes a run
- `review` — OpenCode-style `/review` command for reviewing local changes, commits, branches, and PRs

## Review extension

The `review` extension adds a `/review` slash command that prepares review context with `git` and `gh`, then asks Pi to perform a focused code review.

See also: [`extensions/review.md`](./extensions/review.md)

### What it reviews

`/review` supports four modes:

- `/review` — review all uncommitted changes in the current repo
- `/review <commit>` — review a specific commit via `git show`
- `/review <branch>` — review the diff from `<branch>...HEAD`
- `/review <pr-number-or-url>` — review a GitHub PR via `gh pr view` and `gh pr diff`

### How it works

The command does the deterministic setup work first, then queues a normal Pi turn with a review prompt.

- For uncommitted changes it gathers:
  - `git status --short`
  - `git diff`
  - `git diff --cached`
  - untracked file paths
- For commits it gathers:
  - `git show --stat=200,200 <commit>`
- For branches it gathers:
  - `git diff --stat=200,200 <branch>...HEAD`
  - `git diff <branch>...HEAD`
- For PRs it gathers:
  - `gh pr view <pr>`
  - `gh pr diff <pr>`

Pi is then prompted to focus on concrete defects in the changed code:

- correctness bugs and regressions
- security issues
- reliability or data-loss risks
- meaningful performance problems
- risky missing tests

It explicitly avoids style-only nitpicks unless they point to a real defect.

### Examples

```text
/review
/review main
/review 1a2b3c4
/review 123
/review https://github.com/owner/repo/pull/123
```

### Notes

- `/review` must be run inside a git repository.
- PR review requires the GitHub CLI (`gh`) to be installed and authenticated.
- For large diffs, the captured review input is truncated before being queued to Pi.
- Pi can still use read-only tools to inspect nearby code or untracked files when needed.

## Included skills

Current bundled skills:

- `apple-mail`
- `commit`
- `find-skills`
- `git-commit`
- `github`
- `grill-me`
- `improve-codebase-architecture`
- `native-web-search`
- `openscad`
- `prd-to-issues`
- `request-refactor-plan`
- `skill-creator`
- `tdd`
- `triage-issue`
- `write-a-prd`

Sources:

- `~/.agents/skills`
- `~/.dotfiles/config/.config/opencode/skills`
- `https://github.com/mattpocock/skills`
- `https://github.com/mitsuhiko/agent-stuff/tree/main/skills`

## Development notes

- Keep changes minimal
- Prefer small personal extensions over complex architecture
- Do not reintroduce a monorepo layout here
- Update this README when adding extensions, skills, or documented package dependencies

## Release

This repo publishes with npm trusted publishing via GitHub Actions.

1. Update `CHANGELOG.md`
2. Dry-run the package:
   ```bash
   npm pack --dry-run
   ```
3. Bump version:
   ```bash
   npm version <patch|minor|major>
   ```
4. Push commit and tag:
   ```bash
   git push && git push --tags
   ```

See [`RELEASE.md`](./RELEASE.md) for details.
