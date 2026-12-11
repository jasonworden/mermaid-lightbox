import { createLightbox } from './lightbox';
import type { Size } from './scale';

export interface ImageText {
  /** Accessible name of an image's Enlarge button, given its alt text. */
  enlarge: (alt: string) => string;
  /** Accessible name of the dialog, given the image's alt text. */
  enlarged: (alt: string) => string;
  /** Accessible name of the dialog's close button. */
  close: string;
}

export interface ImageOptions {
  /**
   * Selects the images to enlarge. Images inside a link or a Mermaid diagram,
   * and in either dialog, are skipped, and so is any image under a `data-mermaid-lightbox="off"` attribute, unless a nearer
   * one says `"on"`.
   * @default 'img'
   */
  selector?: string;
  /**
   * Where to look for images.
   * @default document
   */
  root?: Document | Element;
  /** Names of events on `document` that close the dialog. */
  closeOn?: readonly string[];
  /**
   * Open the dialog when the image itself is clicked.
   * @default true
   */
  openOnImageClick?: boolean;
  /**
   * Watch for images added later.
   * @default true
   */
  observe?: boolean;
  /**
   * Smallest scale an image is shown at; one that needs to be smaller to fit
   * scrolls instead. The default always fits it.
   * @default 0
   */
  minScale?: number;
  /**
   * Largest scale an image is shown at. Above 1 it would blur.
   * @default 1
   */
  maxScale?: number;
  /** Replacement text for accessible names, for example to translate them. */
  text?: Partial<ImageText>;
}

export interface ImageLightboxHandle {
  /** The dialog element, for styling or tests. */
  readonly dialog: HTMLDialogElement;
  /** Look for images again, such as after changing a `data-mermaid-lightbox` attribute. */
  refresh(): void;
  /** Open the dialog for an image. */
  open(img: HTMLImageElement): void;
  close(): void;
  /** Remove the dialog and everything this call added to the page. */
  destroy(): void;
}

const WRAP_CLASS = 'mermaid-lightbox-image';
const CLICKABLE_CLASS = 'mermaid-lightbox-clickable';
const BUTTON_CLASS = 'mermaid-enlarge';
/** Turns enlarging on or off for an image or everything inside an element. */
const ATTR = 'data-mermaid-lightbox';
const CREATED = 'data-mermaid-lightbox-created';
const HIDDEN_TAB_DELAY = 100;
/** Images that are never enlarged on their own. */
const SKIP = 'a, svg, .mermaid, .mermaid-figure, .mermaid-lightbox-host, .mermaid-lightbox';

const DEFAULT_TEXT: ImageText = {
  enlarge: (alt) => (alt ? `Enlarge image: ${alt}` : 'Enlarge image'),
  enlarged: (alt) => (alt ? `Enlarged image: ${alt}` : 'Enlarged image'),
  close: 'Close enlarged image',
};

/**
 * An image's full size. A responsive image's natural size is only that of the
 * candidate the browser picked for the page, so take the widest its `srcset`
 * offers. Null until the image has loaded.
 */
function fullSize(img: HTMLImageElement): Size | null {
  const { naturalWidth, naturalHeight } = img;
  if (!naturalWidth || !naturalHeight) return null;
  const widths = [...img.srcset.matchAll(/\s(\d+)w/g)].map((match) => Number(match[1]));
  const width = Math.max(naturalWidth, ...widths);
  return { width, height: (width * naturalHeight) / naturalWidth };
}

/**
 * Give every image that matches `selector` an Enlarge button that opens it in
 * the same modal dialog `enhanceMermaid()` uses. Nothing happens to images
 * until this is called.
 */
export function enhanceImages(options: ImageOptions = {}): ImageLightboxHandle {
  const {
    selector = 'img',
    root = document,
    closeOn = [],
    openOnImageClick = true,
    observe = true,
    minScale = 0,
    maxScale = 1,
  } = options;
  const text = { ...DEFAULT_TEXT, ...options.text };
  const doc = root.nodeType === Node.DOCUMENT_NODE ? (root as Document) : root.ownerDocument!;
  const lightbox = createLightbox(doc, closeOn, text.close);

  const wrapOf = (img: Element) => img.closest(`.${WRAP_CLASS}`);
  const buttonOf = (wrap: Element | null) =>
    wrap &&
    [...wrap.children].find((child): child is HTMLElement =>
      child.classList.contains(BUTTON_CLASS),
    );

  const wanted = (img: Element) => {
    // Not an image in a link, nor one that is part of a diagram (Mermaid can
    // draw <img> into its labels) or of either kind of enlarged copy.
    if (img.tagName !== 'IMG' || img.closest(SKIP)) return false;
    const scope = img.closest(`[${ATTR}]`);
    return !scope || !/^(off|false)$/.test(scope.getAttribute(ATTR)!);
  };

  const unwrap = (wrap: Element) => {
    buttonOf(wrap)?.remove();
    wrap.replaceWith(...wrap.childNodes);
  };

  const scan = () => {
    cancelPending();
    for (const img of root.querySelectorAll(selector)) {
      let wrap = wrapOf(img);
      if (!wanted(img)) {
        if (wrap?.hasAttribute(CREATED)) unwrap(wrap);
        continue;
      }
      if (!wrap) {
        // A <picture> chooses its image's source, so it stays whole.
        const parent = img.parentElement;
        const target = parent?.tagName === 'PICTURE' ? parent : img;
        wrap = doc.createElement('span');
        wrap.className = WRAP_CLASS;
        wrap.setAttribute(CREATED, '');
        target.before(wrap);
        wrap.append(target);
      }
      let button = buttonOf(wrap);
      if (!button) {
        button = doc.createElement('button');
        button.setAttribute('type', 'button');
        button.className = BUTTON_CLASS;
        button.setAttribute('aria-haspopup', 'dialog');
        wrap.append(button);
      }
      const name = text.enlarge((img as HTMLImageElement).alt);
      if (button.getAttribute('aria-label') !== name) {
        button.setAttribute('aria-label', name);
        button.title = name;
      }
      wrap.classList.toggle(CLICKABLE_CLASS, openOnImageClick);
    }
    // A wrapper whose image has gone.
    for (const wrap of root.querySelectorAll(`.${WRAP_CLASS}[${CREATED}]`)) {
      if (!wrap.querySelector('img')) wrap.remove();
    }
    observer?.takeRecords();
  };

  const open = (img: HTMLImageElement) => {
    const natural = fullSize(img);
    if (!natural) return;
    const copy = doc.createElement('img');
    copy.alt = img.alt;
    // Ask for the widest candidate, not the one sized for the page.
    if (img.srcset) {
      copy.srcset = img.srcset;
      copy.sizes = `${natural.width}px`;
    }
    copy.src = img.currentSrc || img.src;
    lightbox.open(
      {
        node: copy,
        natural,
        limits: { min: minScale, max: maxScale },
        name: text.enlarged(img.alt),
        close: text.close,
      },
      buttonOf(wrapOf(img)) ?? null,
    );
  };

  const onClick = (event: Event) => {
    const target = event.target as Element | null;
    if (!target?.closest) return;
    const button = target.closest(`.${WRAP_CLASS} > .${BUTTON_CLASS}`);
    const img = button
      ? button.parentElement!.querySelector('img')
      : openOnImageClick
        ? target.closest<HTMLImageElement>(`.${WRAP_CLASS} img`)
        : null;
    if (img && root.contains(img) && img.matches(selector)) open(img);
  };
  doc.addEventListener('click', onClick);

  // Scan at most once a frame; a hidden tab runs no frames, so a timer stands in.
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
        const changed = records.some(
          ({ target, addedNodes, removedNodes }) =>
            !lightbox.element.contains(target) &&
            [...addedNodes, ...removedNodes].some((node) => node.nodeType === Node.ELEMENT_NODE),
        );
        if (changed && pending === null) {
          pending = {
            frame: view.requestAnimationFrame(() => scan()),
            timer: view.setTimeout(() => scan(), HIDDEN_TAB_DELAY),
          };
        }
      })
    : null;
  observer?.observe(root === doc ? doc.body : root, { childList: true, subtree: true });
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
      for (const wrap of root.querySelectorAll(`.${WRAP_CLASS}[${CREATED}]`)) unwrap(wrap);
    },
  };
}
