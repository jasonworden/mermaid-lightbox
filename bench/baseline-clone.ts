/**
 * The site's lightbox helper as it was before the site moved to this library,
 * kept as the baseline that `pnpm bench` compares `cloneForLightbox()` against.
 * Not part of the library; don't import it from `src/`.
 */

/**
 * Smallest scale the lightbox shows a diagram at. Mermaid draws labels at 16px,
 * so this keeps them at 12px or more; a diagram that would need to be smaller
 * to fit (a wide flowchart on a phone) scrolls instead.
 */
export const MIN_SCALE = 0.75;

/** Largest scale, so a small diagram fills the space without looking blown up. */
export const MAX_SCALE = 2;

/** Suffix added to every ID in the lightbox copy so it never clashes with the original. */
const ID_SUFFIX = '-lightbox';

interface Size {
  width: number;
  height: number;
}

/**
 * Scale that fits a diagram of `natural` size into `available` space, clamped
 * to [MIN_SCALE, MAX_SCALE].
 */
export function lightboxScale(natural: Size, available: Size): number {
  const fit = Math.min(available.width / natural.width, available.height / natural.height);
  if (!Number.isFinite(fit) || fit <= 0) return MIN_SCALE;
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, fit));
}

/** A diagram's natural size, from its viewBox. */
export function naturalSize(svg: SVGSVGElement): Size | null {
  const [, , width, height] = (svg.getAttribute('viewBox') ?? '').split(/[\s,]+/).map(Number);
  return width && height ? { width, height } : null;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Copy a rendered diagram for the lightbox.
 *
 * Mermaid scopes each diagram's CSS to its SVG's ID and links arrowheads by ID,
 * so a plain clone would put duplicate IDs on the page. Every ID in the copy
 * gets a suffix, and the references to it (styles, `url(#…)`, `href="#…"`,
 * `aria-labelledby`) are rewritten to match.
 *
 * Mermaid's inline `max-width` and `width="100%"` are removed too: they pin
 * the diagram to its natural size, which would stop the lightbox enlarging it.
 */
export function cloneForLightbox(svg: SVGSVGElement): SVGSVGElement {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const elements = [clone, ...clone.querySelectorAll('*')];
  const styles = [...clone.querySelectorAll('style')];

  const rewrite = (replace: (text: string) => string) => {
    for (const el of elements) {
      for (const attr of [...el.attributes]) {
        const value = replace(attr.value);
        if (value !== attr.value) el.setAttribute(attr.name, value);
      }
    }
    for (const style of styles) style.textContent = replace(style.textContent ?? '');
  };

  // Mermaid builds its internal IDs from the SVG's ID, so renaming that string
  // everywhere renames the IDs and every reference to them in one pass.
  const rootId = svg.id;
  const renamedRoot = rootId ? `${rootId}${ID_SUFFIX}` : null;
  if (rootId && renamedRoot) rewrite((text) => text.split(rootId).join(renamedRoot));

  // Rename any other IDs individually, matching whole IDs only (`#clip` must
  // not touch `#clipping`).
  for (const el of clone.querySelectorAll('[id]')) {
    if (renamedRoot && el.id.includes(renamedRoot)) continue;
    const id = el.id;
    const reference = new RegExp(`#${escapeRegExp(id)}(?![\\w-])`, 'g');
    rewrite((text) => text.replace(reference, `#${id}${ID_SUFFIX}`));
    el.id = `${id}${ID_SUFFIX}`;
  }

  clone.style.removeProperty('max-width');
  clone.removeAttribute('width');
  return clone;
}
