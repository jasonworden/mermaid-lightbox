import { cloneForLightbox } from './clone';
import { type ScaleLimits, lightboxScale, naturalSize } from './scale';

export interface LightboxText {
  /** Accessible name of the dialog, given the diagram's label. */
  enlarged: (label: string) => string;
  /** Accessible name of the dialog's close button. */
  close: string;
}

export interface LightboxConfig {
  limits: ScaleLimits;
  text: LightboxText;
  /** Names of events on `document` that close the dialog. */
  closeOn: readonly string[];
}

export interface Lightbox {
  readonly element: HTMLDialogElement;
  /** Show a copy of `svg`. Focus returns to `opener` when the dialog closes. */
  open(svg: SVGSVGElement, opener: HTMLElement | null, label: string): void;
  close(): void;
  /** Close the dialog, remove it from the page and stop listening for events. */
  destroy(): void;
}

const px = (value: string) => parseFloat(value) || 0;

/** Width and height inside an element's padding. */
function contentBox(el: HTMLElement) {
  const style = getComputedStyle(el);
  return {
    width: el.clientWidth - px(style.paddingLeft) - px(style.paddingRight),
    height: el.clientHeight - px(style.paddingTop) - px(style.paddingBottom),
  };
}

/**
 * Build the enlarged-view dialog and add it to the page.
 *
 * It is a native <dialog> opened with showModal(): the browser keeps focus
 * inside it, makes the rest of the page inert and closes it on Escape.
 */
export function createLightbox(doc: Document, config: LightboxConfig): Lightbox {
  const dialog = doc.createElement('dialog');
  dialog.className = 'mermaid-lightbox';
  const panel = doc.createElement('div');
  panel.className = 'mermaid-lightbox-panel';
  const closeButton = doc.createElement('button');
  closeButton.type = 'button';
  closeButton.className = 'mermaid-lightbox-close';
  closeButton.setAttribute('aria-label', config.text.close);
  closeButton.title = config.text.close;
  const inner = doc.createElement('div');
  inner.className = 'mermaid-lightbox-inner';
  panel.append(closeButton, inner);
  dialog.append(panel);
  doc.body.append(dialog);

  // The control that opened the dialog; focus returns to it on close.
  let opener: HTMLElement | null = null;

  /**
   * Size the copy to fill the space the dialog allows, within the scale
   * limits. The panel shrinks to fit the diagram, so measure the dialog and
   * subtract what the panel adds around the diagram: its padding, the close
   * button's row and the gap below it.
   */
  const sizeDiagram = () => {
    const svg = inner.querySelector<SVGSVGElement>(':scope > svg');
    const natural = svg && naturalSize(svg);
    if (!svg || !natural) return;
    const box = contentBox(dialog);
    const panelStyle = getComputedStyle(panel);
    const available = {
      width: box.width - px(panelStyle.paddingLeft) - px(panelStyle.paddingRight),
      height:
        box.height -
        px(panelStyle.paddingTop) -
        px(panelStyle.paddingBottom) -
        closeButton.offsetHeight -
        px(panelStyle.rowGap),
    };
    const scale = lightboxScale(natural, available, config.limits);
    svg.style.width = `${natural.width * scale}px`;
    svg.style.height = `${natural.height * scale}px`;
    svg.style.maxWidth = 'none';
  };

  const close = () => {
    if (dialog.open) dialog.close();
  };

  // Escape, the close button and the backdrop all end here. Browsers fire
  // `close` asynchronously, so skip a late one that lands after a reopen.
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    inner.replaceChildren();
    const returnTarget = opener;
    opener = null;
    returnTarget?.focus();
  });

  closeButton.addEventListener('click', close);

  // A click on the dialog itself is a click on the backdrop around the panel.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  const onResize = () => {
    if (dialog.open) sizeDiagram();
  };
  const view = doc.defaultView;
  view?.addEventListener('resize', onResize);
  for (const name of config.closeOn) doc.addEventListener(name, close);

  return {
    element: dialog,
    open(svg, from, label) {
      if (dialog.open) return;
      opener = from;
      inner.replaceChildren(cloneForLightbox(svg));
      dialog.setAttribute('aria-label', config.text.enlarged(label));
      dialog.showModal();
      sizeDiagram();
      inner.scrollTo?.(0, 0);
    },
    close,
    destroy() {
      opener = null;
      close();
      view?.removeEventListener('resize', onResize);
      for (const name of config.closeOn) doc.removeEventListener(name, close);
      dialog.remove();
    },
  };
}
