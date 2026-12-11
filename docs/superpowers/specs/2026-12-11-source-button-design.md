# Source button and button gutter

## Intent

Teaching pages want a diagram's Mermaid source one click away, without a code
block beside every diagram. The buttons should also stop covering a corner of
the diagram.

## Goals

- A `</>` button beside Enlarge that shows and hides the source under the
  diagram.
- On by default. Off for the whole site (`source: false`), a page or section
  (`data-mermaid-source="off"` on an ancestor) or one diagram (the same
  attribute on it). The nearest attribute wins; `"on"` turns it back on.
- Buttons sit in a gutter above the diagram, with the same space below.

## Non-goals

- Copy to clipboard and syntax highlighting.
- Showing the source in the dialog.

## Constraints

- Mermaid keeps no copy of the source and empties the element as soon as
  `run()` is called. The library reads the text at scan time, from the
  element when a mutation leaves it holding text, and from the text nodes a
  mutation removed. `data-mermaid-source-text` covers the rest. No source, no
  button.
- No dependencies. The size budgets rise by 500 B each for the JavaScript.

## Approaches

1. A `<details>` line under every diagram. Native, but default-on adds a line
   of height under every existing diagram.
2. **A `</>` toggle button beside Enlarge (chosen).** Adds nothing under a
   diagram until it's used.

## Decided

- The panel is a `<pre><code>` placed after the figure, for both placements,
  so Mermaid redrawing a diagram leaves it alone and it stays open through a
  redraw.
- A `.mermaid-source` element that came with the page, in the figure or right
  after it, is used in place of the built block, so a site can render the
  source with its own highlighter. Its contents and look are left alone.
- The button is a toggle with `aria-expanded` and one name, "Show flowchart
  source".
- The gutter is `--mermaid-lightbox-gutter`, 2.5rem; `0` restores the overlay.
- Released as 0.4.0: a feature, and a change in layout.
