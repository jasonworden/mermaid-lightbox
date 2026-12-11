import { diagramLabel } from './labels';
import { type LightboxText, createLightbox } from './lightbox';
import { MAX_SCALE, MIN_SCALE } from './scale';

export interface EnhanceText extends LightboxText {
  /** Accessible name of a diagram's Enlarge button, given the diagram's label. */
  enlarge: (label: string) => string;
}

export interface EnhanceOptions {
  /**
   * Selects the elements Mermaid renders diagrams into.
   * @default '.mermaid'
   */
  selector?: string;
  /**
   * Where to look for diagrams.
   * @default document
   */
  root?: Document | Element;
  /**
   * Where a created Enlarge button goes. `'wrap'` puts the diagram and the
   * button in a new `.mermaid-figure` element. `'inside'` adds the button to
   * the diagram's own element and moves nothing, which is safer where a
   * framework owns the diagram's place in the page.
   * @default 'wrap'
   */
  placement?: 'wrap' | 'inside';
  /**
   * Names of events on `document` that close the dialog, such as a theme
   * change after which the copy would show the old colours.
   */
  closeOn?: readonly string[];
  /**
   * Open the dialog when the diagram itself is clicked, except on a link.
   * @default true
   */
  openOnDiagramClick?: boolean;
  /**
   * Watch for diagrams that are drawn, redrawn or replaced later, and for
   * buttons a framework removes when it re-renders.
   * @default true
   */
  observe?: boolean;
  /**
   * Smallest scale a diagram is shown at; one that needs to be smaller to fit
   * scrolls instead.
   * @default 0.75
   */
  minScale?: number;
  /**
   * Largest scale a diagram is shown at.
   * @default 2
   */
  maxScale?: number;
  /** Extra diagram labels, keyed by the SVG's exact `aria-roledescription`. */
  labels?: Record<string, string>;
  /** Replacement text for accessible names, for example to translate them. */
  text?: Partial<EnhanceText>;
}

export interface LightboxHandle {
  /** The dialog element, for styling or tests. */
  readonly dialog: HTMLDialogElement;
  /** Look for diagrams again. Only needed with `observe: false`. */
  refresh(): void;
  /** Open the dialog for a diagram element that matches `selector`. */
  open(diagram: Element): void;
  close(): void;
  /** Remove the dialog and everything this call added to the page. */
  destroy(): void;
}

const FIGURE_CLASS = 'mermaid-figure';
const HOST_CLASS = 'mermaid-lightbox-host';
const CLICKABLE_CLASS = 'mermaid-lightbox-clickable';
const BUTTON_CLASS = 'mermaid-enlarge';
/** Set on a figure once its diagram is drawn; the stylesheet hides the button without it. */
const READY = 'data-mermaid-lightbox-ready';
/** Marks the elements this library created, so `destroy()` removes only those. */
const CREATED = 'data-mermaid-lightbox-created';
/** How long a scan waits for an animation frame before it runs anyway, as in a hidden tab. */
const HIDDEN_TAB_DELAY = 100;

const DEFAULT_TEXT: EnhanceText = {
  enlarge: (label) => `Enlarge ${label}`,
  enlarged: (label) => `Enlarged ${label}`,
  close: 'Close enlarged diagram',
};

const setAttribute = (el: Element, name: string, value: string) => {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value);
};

/**
 * Give every rendered Mermaid diagram an Enlarge button that opens it in a
 * modal dialog. Call it once, after or before `mermaid.run()`.
 *
 * A diagram that already sits in a `.mermaid-figure` with a `.mermaid-enlarge`
 * button keeps that markup; the button's `data-label` names the diagram.
 */
export function enhanceMermaid(options: EnhanceOptions = {}): LightboxHandle {
  const {
    selector = '.mermaid',
    root = document,
    placement = 'wrap',
    closeOn = [],
    openOnDiagramClick = true,
    observe = true,
    minScale = MIN_SCALE,
    maxScale = MAX_SCALE,
    labels = {},
  } = options;
  const text = { ...DEFAULT_TEXT, ...options.text };
  const doc = root.nodeType === Node.DOCUMENT_NODE ? (root as Document) : root.ownerDocument!;
  const lightbox = createLightbox(doc, {
    limits: { min: minScale, max: maxScale },
    text,
    closeOn,
  });

  /**
   * A diagram's SVG, once Mermaid has finished drawing it. Mermaid builds the
   * SVG inside the element, in a temporary `<div id="d…">`, and swaps in the
   * finished one at the end; a copy made before that is incomplete and has no
   * size.
   */
  const renderedSvg = (diagram: Element) => {
    const svg = diagram.querySelector<SVGSVGElement>('svg');
    const parent = svg?.parentElement;
    const drawing = parent !== diagram && !!svg?.id && parent?.id === `d${svg.id}`;
    return svg && !drawing ? svg : null;
  };

  /** The element that holds a diagram's Enlarge button, if it has one yet. */
  const figureOf = (diagram: Element): Element | null => {
    if (diagram.classList.contains(HOST_CLASS)) return diagram;
    const parent = diagram.parentElement;
    return parent?.classList.contains(FIGURE_CLASS) ? parent : null;
  };

  const buttonOf = (figure: Element) =>
    [...figure.children].find((child): child is HTMLElement =>
      child.classList.contains(BUTTON_CLASS),
    ) ?? null;

  const createFigure = (diagram: Element): Element => {
    if (placement === 'inside') {
      diagram.classList.add(HOST_CLASS);
      return diagram;
    }
    const figure = doc.createElement('div');
    figure.className = FIGURE_CLASS;
    figure.setAttribute(CREATED, '');
    diagram.before(figure);
    figure.append(diagram);
    return figure;
  };

  const createButton = (figure: Element): HTMLElement => {
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = BUTTON_CLASS;
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute(CREATED, '');
    figure.append(button);
    return button;
  };

  const scan = () => {
    cancelPending();
    for (const diagram of root.querySelectorAll(selector)) {
      if (lightbox.element.contains(diagram)) continue;
      const svg = renderedSvg(diagram);
      let figure = figureOf(diagram);
      if (!svg) {
        figure?.removeAttribute(READY);
        continue;
      }
      figure ??= createFigure(diagram);
      const button = buttonOf(figure) ?? createButton(figure);
      // A button that came with the page may already say what the diagram is.
      const label =
        (!button.hasAttribute(CREATED) && button.dataset.label) || diagramLabel(svg, labels);
      setAttribute(button, 'data-label', label);
      setAttribute(button, 'aria-label', text.enlarge(label));
      setAttribute(figure, READY, '');
      if (figure.classList.contains(CLICKABLE_CLASS) !== openOnDiagramClick) {
        figure.classList.toggle(CLICKABLE_CLASS, openOnDiagramClick);
      }
    }
    // A wrapper whose diagram a framework has since replaced.
    for (const figure of root.querySelectorAll(`.${FIGURE_CLASS}[${CREATED}]`)) {
      if (!figure.querySelector(selector)) figure.remove();
    }
    // The scan has seen the page as it is now, its own changes included.
    observer?.takeRecords();
  };

  const open = (diagram: Element) => {
    const svg = renderedSvg(diagram);
    if (!svg) return;
    // A diagram drawn since the last scan has no button yet for focus to return to.
    if (pending !== null) scan();
    const figure = figureOf(diagram);
    const button = figure && buttonOf(figure);
    lightbox.open(svg, button, button?.dataset.label ?? diagramLabel(svg, labels));
  };

  // Event delegation, so it works whenever Mermaid draws or redraws a diagram.
  // The Enlarge button is the keyboard and touch route; clicking anywhere on
  // the diagram also opens it, except on links inside the SVG.
  const onClick = (event: Event) => {
    const target = event.target as Element | null;
    if (!target?.closest) return;
    const button = target.closest(`.${BUTTON_CLASS}`);
    let diagram: Element | null = null;
    if (button) {
      const figure = button.parentElement;
      diagram = figure?.matches(selector) ? figure : (figure?.querySelector(selector) ?? null);
    } else if (openOnDiagramClick && !target.closest('a')) {
      diagram = target.closest(selector);
    }
    if (!diagram || !root.contains(diagram) || lightbox.element.contains(diagram)) return;
    open(diagram);
  };
  doc.addEventListener('click', onClick);

  /**
   * Whether a mutation could have undone what `scan()` set up. Besides added
   * and removed elements, that's a framework rewriting the `class` of a figure
   * or host, which drops the classes added here. Such a rewrite can be the only
   * change on the page, and it leaves the ready attribute alone.
   */
  const needsScan = (record: MutationRecord) => {
    const target = record.target as Element;
    // Opening the dialog changes the page too; there's nothing to find in it.
    if (lightbox.element.contains(target)) return false;
    if (record.type === 'attributes') return target.hasAttribute(READY);
    // A change inside a diagram or its figure: Mermaid drawing it, or a
    // framework replacing it or taking out its button.
    if (target.closest?.(diagramOrFigure)) return true;
    // Anywhere else, only a diagram arriving matters: one that leaves takes
    // its figure with it, or leaves the figure to the check above.
    return [...record.addedNodes].some(
      (node) =>
        node.nodeType === Node.ELEMENT_NODE &&
        ((node as Element).matches(diagramOrFigure) ||
          !!(node as Element).querySelector(diagramOrFigure)),
    );
  };
  const diagramOrFigure = `${selector}, .${FIGURE_CLASS}`;

  // Mermaid draws in several steps and a busy page changes often, so scan at
  // most once a frame, after the changes so far. A hidden tab runs no frames,
  // so a timer stands in for one there.
  const view = doc.defaultView ?? globalThis;
  let pending: { frame: number; timer: ReturnType<typeof setTimeout> } | null = null;
  const cancelPending = () => {
    if (pending === null) return;
    view.cancelAnimationFrame(pending.frame);
    view.clearTimeout(pending.timer);
    pending = null;
  };
  const observer = observe
    ? new MutationObserver((records) => {
        if (pending === null && records.some(needsScan)) {
          pending = {
            frame: view.requestAnimationFrame(() => scan()),
            timer: view.setTimeout(() => scan(), HIDDEN_TAB_DELAY),
          };
        }
      })
    : null;
  const observed = root === doc ? doc.body : root;
  observer?.observe(observed, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['class'],
  });
  scan();

  return {
    dialog: lightbox.element,
    refresh: scan,
    open,
    close: lightbox.close,
    destroy() {
      observer?.disconnect();
      cancelPending();
      doc.removeEventListener('click', onClick);
      lightbox.destroy();
      for (const button of root.querySelectorAll(`.${BUTTON_CLASS}[${CREATED}]`)) button.remove();
      for (const figure of root.querySelectorAll(`.${FIGURE_CLASS}[${CREATED}]`)) {
        figure.replaceWith(...figure.childNodes);
      }
      for (const figure of root.querySelectorAll(`[${READY}]`)) {
        figure.removeAttribute(READY);
        figure.classList.remove(HOST_CLASS, CLICKABLE_CLASS);
      }
    },
  };
}
