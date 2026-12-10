# Contributing

Bug reports and pull requests are welcome.

## Reporting a bug

Use the bug report form when you open an issue. It asks for the smallest diagram that shows the problem, and for the Mermaid version, browser and framework.

## Making a change

1. Install with `pnpm install`. The project needs Node 26.
2. Add or update a test. Unit tests are in `test/` and browser tests are in `e2e/`.
3. Run `pnpm verify`, then `pnpm test:e2e` if the change affects behaviour in the browser.
4. Add a line to `CHANGELOG.md` under "Unreleased".
5. If the change affects what ships, bump the version in the same PR, as [AGENTS.md](AGENTS.md#conventions) describes.

Keep the library dependency-free and inside the size budgets in `scripts/check-size.mjs`.
