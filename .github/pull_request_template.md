## What and why

<!-- What changes for someone using the library, and why. Link the issue it closes. -->

## Checklist

- [ ] Tests cover the change: unit tests in `test/`, browser tests in `e2e/` for behaviour in the browser.
- [ ] `pnpm verify` passes, and `pnpm test:e2e` if the change affects the browser.
- [ ] `CHANGELOG.md` has a line for the change, if a user of the library would notice it.
- [ ] If the change affects what ships, the version is bumped as [AGENTS.md](https://github.com/jasonworden/mermaid-lightbox/blob/main/AGENTS.md#conventions) describes (in a stack, only on the top PR). Merging a bump publishes to npm.
- [ ] For a performance change, the PR description has `pnpm bench` numbers from before and after.
