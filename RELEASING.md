# Releasing

Releases are automated. Pushing a `v*` git tag (or running the **Release** workflow manually) builds, tests, publishes both packages to npm with [provenance](https://docs.npmjs.com/generating-provenance-statements), and creates a GitHub Release with the matching CHANGELOG section as its body.

## One-time setup

1. **Create an npm automation token** at <https://www.npmjs.com/settings/hidetodong/tokens/new>:
   - Type: **Automation** (bypasses 2FA so CI can publish unattended)
   - Scope: scoped to `@hidetoxic/*` if your token UI supports it; otherwise full publish.

2. **Add the token to GitHub** at <https://github.com/hidetodong/inspirer/settings/secrets/actions/new>:
   - Name: `NPM_TOKEN`
   - Value: the token from step 1
   - Save.

3. **(Optional) Migrate to Trusted Publishers later.** Once both packages exist on npm, you can configure each at <https://www.npmjs.com/package/@hidetoxic/inspirer-core/access> → "Publishing access" → add a GitHub Actions trusted publisher (org `hidetodong`, repo `inspirer`, workflow `.github/workflows/release.yml`). After both packages are configured, delete the `NPM_TOKEN` secret and remove the `NODE_AUTH_TOKEN` env in `release.yml`. The `id-token: write` permission already in the workflow is what powers OIDC.

## Cutting a release

1. **Bump versions in lockstep.** `packages/core/package.json` and `packages/tui/package.json` must have the same version. The workflow refuses to publish if they don't match the tag.

   ```bash
   # Example: 0.1.0 → 0.1.1
   pnpm --filter @hidetoxic/inspirer-core exec npm version 0.1.1 --no-git-tag-version
   pnpm --filter @hidetoxic/inspirer       exec npm version 0.1.1 --no-git-tag-version
   ```

2. **Update `CHANGELOG.md`.** Move items from `[Unreleased]` into a new `[0.1.1] — YYYY-MM-DD` section, and add a fresh empty `[Unreleased]` at the top. The release workflow extracts the section whose header matches `## [<version>]` and uses it as the GitHub Release body.

3. **Commit.**

   ```bash
   git add packages/*/package.json CHANGELOG.md
   git commit -m "chore: release v0.1.1"
   git push
   ```

4. **Tag and push.** This is the trigger.

   ```bash
   git tag v0.1.1
   git push origin v0.1.1
   ```

   Watch the run at <https://github.com/hidetodong/inspirer/actions/workflows/release.yml>.

5. **Verify.**

   ```bash
   npm view @hidetoxic/inspirer-core version
   npm view @hidetoxic/inspirer version
   ```

   Both should print the new version. The GitHub Release page should show the CHANGELOG section as its description.

## Manual fallback

If the tag-push trigger doesn't fire (e.g. you forgot to push the tag, or the previous run failed mid-publish and you want to retry), use **Run workflow** on the Actions page and enter the version. The workflow will create the tag at `HEAD` if it doesn't already exist.

## What the workflow does

1. Resolves the target version from the tag (or workflow input)
2. Verifies both `packages/*/package.json` have that version
3. Verifies `NPM_TOKEN` is configured (fails fast if missing)
4. Installs deps with `--frozen-lockfile`
5. Runs `pnpm -r typecheck && build && test`
6. Publishes both packages with `pnpm -r publish --access public --provenance` (topological order: `@hidetoxic/inspirer-core` first, then `@hidetoxic/inspirer`)
7. Extracts the matching `CHANGELOG.md` section
8. Calls `gh release create` with the extracted notes

## Recovering from a half-done release

If `core` published but `tui` failed:

1. Fix the underlying issue (look at the workflow logs).
2. Re-running the workflow as-is will fail at the `core` step because that version already exists on npm. So **publish only the remaining package manually** from your laptop:

   ```bash
   pnpm install
   pnpm --filter @hidetoxic/inspirer build
   pnpm --filter @hidetoxic/inspirer publish --access public --no-git-checks
   ```

   (Provenance only attaches when publishing from GitHub Actions, so local re-publish gets no provenance attestation. Acceptable for a recovery; bump the patch and re-run the workflow if you want a fully attested release.)

3. Manually create the GitHub Release at <https://github.com/hidetodong/inspirer/releases/new> if step 2 of the workflow didn't reach it.

If you need a real code change to `core` after it already published, **you must bump to a new patch version**. npm forbids re-publishing the same version, even after unpublish.
