# Agent Notes

## Repo shape

This repo is a single Pi package, similar to `agent-stuff`.

- Extensions live in `./extensions`
- Skills live in `./skills`
- Do not reintroduce a monorepo/package-per-feature layout here
- If an extension should become independently installable, move it to its own repo

## Development

- Prefer minimal changes
- Keep placeholder extensions tiny until real behavior is needed
- Update `README.md` when adding new extensions or skills

## Releases

- Use npm trusted publishing via GitHub Actions
- Keep `CHANGELOG.md` current
- Run `npm pack --dry-run` before tagging
- Run `npm version <patch|minor|major>`
- Push commit and tag to trigger publish
- See `RELEASE.md`
