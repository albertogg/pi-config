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

This repo includes a starter project-local settings file at `.pi/settings.json`:

```json
{
  "packages": [
    "npm:@albertogg/pi-config"
  ]
}
```

Use this as the base package, then add more packages as needed.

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

## Included skills

Current bundled skills:

- `apple-mail`
- `commit`
- `find-skills`
- `git-commit`
- `grill-me`
- `improve-codebase-architecture`
- `native-web-search`
- `prd-to-issues`
- `request-refactor-plan`
- `skill-creator`
- `tdd`
- `triage-issue`
- `write-a-prd`

Sources:

- `~/.agents/skills`
- `~/.dotfiles/config/.config/opencode/skills`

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
