<!-- The title is the squash commit on main, so it needs a Conventional Commits type, such as
`feat:`, `fix:` or `chore(ci):`. See CONTRIBUTING.md. -->

## What and why

<!-- What changes for someone using the library, and why. Link the issue it closes. -->

## Checklist

- [ ] Tests cover the change: unit tests in `test/`, browser tests in `e2e/` for behaviour in the browser.
- [ ] The title starts with a Conventional Commits type (`feat:`, `fix:`, `docs:`, `chore:`…); a scope is optional.
- [ ] `pnpm verify` passes (`brew bundle` installs typos, actionlint and zizmor), and `pnpm test:e2e` if the change affects the browser.
- [ ] `CHANGELOG.md` has a line for the change, if a user of the library would notice it.
- [ ] If the change affects what ships, the version is bumped as [AGENTS.md](https://github.com/jasonworden/mermaid-lightbox/blob/main/AGENTS.md#conventions) describes (in a stack, only on the top PR). Merging a bump publishes to npm.
- [ ] For a performance change, the PR description has `pnpm bench` numbers from before and after.
