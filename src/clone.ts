/** Suffix added to every ID in the lightbox copy so it never clashes with the original. */
const ID_SUFFIX = '-lightbox';

/**
 * Shortest SVG ID that is renamed by replacing the string everywhere. A shorter
 * one (`d`, `svg`) is likely to occur inside unrelated attribute values, so it
 * is renamed like any other ID instead.
 */
const MIN_ROOT_ID_LENGTH = 4;

/** Attributes whose value is a space-separated list of IDs, without a `#`. */
const ID_LIST_ATTRIBUTES = [
  'aria-labelledby',
  'aria-describedby',
  'aria-details',
  'aria-controls',
  'aria-owns',
];

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const cssEscape = (id: string) =>
  typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(id) : id;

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
  const elements: Element[] = [clone, ...clone.querySelectorAll('*')];
  const styles = elements.filter((el) => el.localName === 'style');

  // Mermaid 11 builds its internal IDs from the SVG's ID, so renaming that
  // string everywhere renames those IDs and every reference to them in one
  // pass, including ones no pattern below would recognise.
  const rootId = svg.id;
  const renamedRoot = rootId.length >= MIN_ROOT_ID_LENGTH ? `${rootId}${ID_SUFFIX}` : null;
  if (renamedRoot) {
    const rename = (text: string) =>
      text.includes(rootId) ? text.split(rootId).join(renamedRoot) : text;
    for (const el of elements) {
      for (const attr of [...el.attributes]) {
        const value = rename(attr.value);
        if (value !== attr.value) el.setAttribute(attr.name, value);
      }
    }
    for (const style of styles) style.textContent = rename(style.textContent ?? '');
  }

  // Every other ID (all of them in Mermaid versions that don't prefix IDs) is
  // renamed by rewriting `#id` references in one pass over the copy.
  const others = elements.filter((el) => el.id && !(renamedRoot && el.id.includes(renamedRoot)));
  if (others.length > 0) {
    const renamed = new Map<string, string>();
    for (const { id } of others) {
      renamed.set(id, `${id}${ID_SUFFIX}`);
      // In a stylesheet an ID such as `1a` or `a.b` is written escaped.
      renamed.set(cssEscape(id), cssEscape(`${id}${ID_SUFFIX}`));
    }
    // Longest first and whole IDs only, so `#clip` never matches inside `#clipping`.
    const tokens = [...renamed.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
    const reference = new RegExp(`#(${tokens.join('|')})(?![\\w-])`, 'g');
    const rewrite = (text: string) =>
      text.includes('#') ? text.replace(reference, (_, id: string) => `#${renamed.get(id)}`) : text;

    for (const el of elements) {
      for (const attr of [...el.attributes]) {
        const value = rewrite(attr.value);
        if (value !== attr.value) el.setAttribute(attr.name, value);
      }
      for (const name of ID_LIST_ATTRIBUTES) {
        const list = el.getAttribute(name);
        if (!list) continue;
        const value = list.replace(/\S+/g, (id) => renamed.get(id) ?? id);
        if (value !== list) el.setAttribute(name, value);
      }
    }
    for (const style of styles) style.textContent = rewrite(style.textContent ?? '');
    for (const el of others) el.id = `${el.id}${ID_SUFFIX}`;
  }

  clone.style.removeProperty('max-width');
  clone.removeAttribute('width');
  return clone;
}
