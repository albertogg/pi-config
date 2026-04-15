# Changelog

All notable changes to this package will be documented in this file.

## [Unreleased]

### Changed

- Reset repo to a fresh `agent-stuff`-style personal Pi package baseline
- Removed sample extensions and sample skills
- Rewrote README around local installs, npm installs, `/reload`, and package composition
- Removed the repo-local `.pi/settings.json` and updated docs to point at the user's Pi `settings.json`
- Bundled personal skills from `~/.agents/skills` and `~/.dotfiles/config/.config/opencode/skills`
- Added personal `attention-notify` extension from `~/.pi/agent/extensions`

## [0.1.0] - 2026-04-12

### Added

- Initial single-package Pi config layout
- Root-level `extensions/` directory
- Root-level `skills/` directory
- `review-checklist` skill
- npm publish workflow for `@albertogg/pi-config`
