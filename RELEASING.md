# Releasing

`mermaid-lightbox` is published to npm by [`.github/workflows/release.yml`](.github/workflows/release.yml). There is no npm token: the workflow uses npm trusted publishing (GitHub Actions OIDC), which also attaches a provenance attestation.

## Cut a release

A PR that changes what ships carries its own version bump, so merging it is the release. [AGENTS.md](AGENTS.md#conventions) says which changes count, how big a bump each needs, and how a stack of PRs bumps once. In that PR:

1. Bump `version` in `package.json`: minor for a feature or a change in behaviour, patch for a fix or a performance change.
2. In `CHANGELOG.md`, rename "Unreleased" to the new version and start a new empty "Unreleased" section.
3. Update the version placeholder in `.github/ISSUE_TEMPLATE/bug_report.yml`.

To release changes that are already on `main` under "Unreleased", open a PR with only those three steps.

The workflow runs when `package.json` changes on `main`. If that version is not on npm yet, it runs `pnpm verify:node` (every check in `pnpm verify` except typos, actionlint and zizmor, which aren't installed there), publishes, then creates the `vX.Y.Z` tag and a GitHub Release with generated notes.

```mermaid
flowchart TD
  merge["PR with a version bump merges to main"] --> run["release.yml runs"]
  run --> onNpm{"Is this version on npm?"}
  onNpm -->|No| verify["pnpm verify:node"]
  verify --> publish["Publish with trusted publishing (OIDC) and provenance"]
  publish --> tag["Create the vX.Y.Z tag and GitHub Release"]
  onNpm -->|Yes| tag
```

Check the result:

```bash
npm view @merfolk-js/mermaid-lightbox version --registry=https://registry.npmjs.org/
```

If the publish succeeded but the tag or GitHub Release failed, rerun `release.yml` from the Actions tab. It sees the version on npm, skips the publish and adds what is missing.

## How the workflow authenticates

Three things have to hold, and npm checks none of them until a publish is attempted:

1. **The package has a trusted publisher on npmjs.com,** under _Package → Settings → Trusted publishing → GitHub Actions_:

   | Field                | Value                   |
   | -------------------- | ----------------------- |
   | Organization or user | `merfolk-js`            |
   | Repository           | `mermaid-lightbox`      |
   | Workflow filename    | `release.yml`           |
   | Environment name     | _(leave empty)_         |
   | Allowed actions      | allow **`npm publish`** |

   Every field is case-sensitive, and the filename is the bare name, not a path. With npm 11.15 or newer the same can be done from a terminal (it asks for 2FA):

   ```bash
   npm trust github @merfolk-js/mermaid-lightbox --file release.yml --repo merfolk-js/mermaid-lightbox --allow-publish
   ```

2. **`package.json` has a `repository.url` naming this repository.** npm compares it with the repository in the OIDC token.
3. **The workflow keeps `id-token: write`, its filename and a GitHub-hosted runner.** A trusted publisher cannot be edited, only deleted and recreated, so don't rename `release.yml` or move the publish step to another workflow.

A new trusted publisher expires after 2 days unless a publish uses it.

When authentication fails, npm does not say so. The publish goes out unauthenticated and ends in `E404 … could not be found or you do not have permission to access it` or `ENEEDAUTH`. Check the three points above.

## The first release

A trusted publisher can only be attached to a package that already exists on npm, so the first version is published by hand, once, from a clean checkout of the commit being released:

```bash
npm login
```

```bash
pnpm install --frozen-lockfile && pnpm publish --access public
```

`pnpm publish` runs `pnpm verify:node` first (the `prepublishOnly` script) and asks for 2FA. Use `pnpm publish`, not `npm publish`: only pnpm applies `publishConfig.exports`, which points the package at `dist/`.

Then add the trusted publisher (step 1 above) and run `release.yml` from the Actions tab. It finds the version on npm and only creates the tag and GitHub Release. Every later release goes through the workflow.
