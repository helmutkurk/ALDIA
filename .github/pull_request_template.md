## What and why

<!-- In 1–3 sentences, explain what changed and why. Link the task: Closes #123 or a Notion link. -->

## Area

- [ ] app
- [ ] portal
- [ ] website
- [ ] backend/api
- [ ] backend/verifier
- [ ] documentation
- [ ] infra / CI

## Changes

<!-- List the notable changes as bullets. -->

-

## How to test

<!-- Commands and steps to reproduce or test. Examples: `make check`, `cd website && npm run check`. -->

## Verification

<!-- State only what you actually checked and the result: CI, local commands, devices/browsers and viewport sizes. Write "not checked" otherwise. -->

## Screenshots

<!-- For UI changes, include before/after screenshots. Use synthetic or consented photos only. -->

## Risk and rollback

<!-- What could break? How can it be reverted (usually revert the merge commit)? Note any migrations or config needed. -->

## Checklist

- [ ] Branch started from `develop` and this PR targets `develop`
- [ ] `make check` passes for the areas I touched
- [ ] Tests added or updated for new behavior
- [ ] `documentation/api-contract.md` updated if the API changed (and all affected codebases)
- [ ] No secrets, environment files or real photos of people
- [ ] UI text in Spanish; code and docs in English
- [ ] Documentation updated: area README, `documentation/`, and `GLOSSARY.md` if a term changed
- [ ] Decision recorded in `documentation/decisions/` if one was taken
- [ ] New dependencies approved by the team
- [ ] PR title follows Conventional Commits (checked by the PR rules workflow)
