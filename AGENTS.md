# AGENTS.md: emvb-daisyui

daisyUI components for EmVB, built on the Extensions API. Each component is a catalog entry plus its
compiled CSS; the package is ours, MIT, and is published only after EmVB 1.5.0 ships and the
package passes on it.

## Rules

### Before opening or pushing an upstream PR

Applies to every PR sent to PerkyZZ999/EmVB, including PRs prepared from this repo.

1. Fetch the upstream first: `git fetch upstream`.
2. Record the upstream `main` SHA and confirm the PR branch is based on it:
   `git rev-list --count <branch>..upstream/main` must be `0`, and the branch's merge-base with
   `upstream/main` must be that SHA. If upstream has moved, rebase onto it before anything else.
3. Fetch and re-check again immediately before `gh pr create` or `git push`. A check made earlier in
   the session does not count.
4. After opening, compare the PR's `baseRefOid` with the SHA from step 2. If they differ, stop and
   report.
5. Never open a PR on a stale or unverified base. Report the SHA checked in the reply.

### Other

- Write new catalog entries with their official daisyUI variant list checked against the skill
  files, and run the daisyUI test suite before a deploy.
- Visual checks happen in the real EmVB editor on a fresh draft page, never on an existing page.
  See the daisyui-editor-verification steering file.
- No publish, PR, comment or deploy on the owner's repo or on production without the user's
  explicit approval.

## Publishing to npm (trusted publishing, no token)

- Publishing runs ONLY in GitHub Actions: `.github/workflows/publish.yml`, triggered by pushing a `v*` tag. A GitHub
  release with a new tag counts, since creating it pushes the tag. No npm token exists anywhere; npm trusts this
  workflow through OIDC (npmjs.com, package Settings, Trusted Publisher: `theweekendprojects/emvb-daisyui`, `publish.yml`,
  "Allow npm publish" on). Set up 2026-12-31.
- Release: `npm version patch && git push --follow-tags`. The tag must equal `v` + `package.json` `version` and
  that bump must already be on `main`, or the job fails before publishing.
- Node 24 on purpose: trusted publishing needs npm >= 11.5.1 and Node 22 ships npm 10, which fails with a
  misleading `404 Not Found - PUT`. Do not drop it to Node 22.
- The workflow filename, repo name and `repository.url` in `package.json` must match the npm config exactly.
  Renaming the workflow or the repo breaks publishing until the trusted publisher is deleted and re-added.
- A new or re-added trusted publisher expires if its first publish does not succeed within 2 days.
- Publishing by hand still works: `npm login` (browser + security key; the account uses security keys, so there is
  no OTP code), then `npm publish`. Prefer the workflow, which adds provenance.

## Repo automation (GitHub)

- **Dependabot** (`.github/dependabot.yml`): weekly grouped update PRs for packages and GitHub Actions, plus security
  alerts and security-fix PRs (repo settings). A security fix for a deep transitive package often fails with
  `update_not_possible` when its parent pins it; that is expected, not a broken setup.
- **Auto-merge** (`.github/workflows/dependabot-auto-merge.yml`): patch updates, and minor updates of dev
  dependencies, merge by themselves once the required checks on `main` pass. Majors, runtime/peer minors and
  Actions minors wait for a human. Branch protection on `main` lists the required checks; if a CI job is renamed
  (or a matrix value changes), update that list or auto-merge waits forever.
- **CodeQL** (GitHub default setup, no file) and **zizmor** (`.github/workflows/zizmor.yml`, workflow security):
  findings land in the Security tab and on PRs. Neither blocks a merge.
