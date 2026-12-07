# CLAUDE.md

## Changelog

Every PR updates `CHANGELOG.md` in its own commits. The **Changelog** check on PRs fails without it.

- Add bullets under `## Unreleased`, grouped under `### Added`, `### Changed` or `### Fixed` (create the heading if it's missing).
- Write for people using the calc: what they'll notice, not which files changed.
- A PR with nothing worth a changelog line (typo fixes, CI tweaks) gets the `skip-changelog` label instead.
- `src/js/data/changelog.js` is upstream's in-app version history. Don't add to it unless asked.
