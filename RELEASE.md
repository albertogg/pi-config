# Release

This repo uses npm trusted publishing via GitHub Actions.

## One-time setup

1. Create the npm package `@albertogg/pi-config` if it does not exist yet.
2. In npm package settings, configure **Trusted Publishers** for this GitHub repo.
3. Grant the workflow permission to request an OIDC token.
4. Ensure the workflow file is present at `.github/workflows/npm-publish.yml`.

## Release steps

1. Update `CHANGELOG.md`.
2. Dry-run and bump version:
   ```bash
   ./scripts/release.sh patch
   ```
   Or use `minor`, `major`, or an explicit version.
3. Push commit and tag:
   ```bash
   git push && git push --tags
   ```
4. GitHub Actions publishes automatically when the semver tag is pushed.

## Verification

Dry-run the package locally before tagging:

```bash
npm pack --dry-run
```

After publish, verify install:

```bash
pi install npm:@albertogg/pi-config
```
