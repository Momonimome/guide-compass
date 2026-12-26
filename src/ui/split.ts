/**
 * Splits an element's text into characters that can rise from behind a mask, and returns them.
 * Each word becomes a clipped box, so lines still break between words.
 *
 * The pieces are hidden from assistive technology. A heading keeps its name through
 * `aria-label`; any other element gets a visually hidden copy of its text, because
 * `aria-label` is not allowed there. Call it once the fonts are ready.
 */
export function split(el: HTMLElement): HTMLElement[] {
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  const isDecorative = el.closest('[aria-hidden="true"]') !== null;

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  const characters = nodes.flatMap(splitNode);

  if (!isDecorative) {
    if (/^H[1-6]$/.test(el.tagName)) {
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', text);
    } else {
      const copy = document.createElement('span');
      copy.className = 'vh';
      copy.textContent = text;
      el.prepend(copy);
    }
  }
  return characters;
}

function splitNode(node: Text): HTMLElement[] {
  if (!node.data.trim()) return [];
  const characters: HTMLElement[] = [];
  const pieces = node.data.split(/(\s+)/).map((part) => {
    if (!part.trim()) return part ? ' ' : '';
    const word = document.createElement('span');
    word.className = 'mask';
    word.setAttribute('aria-hidden', 'true');
    for (const char of part) {
      const el = document.createElement('span');
      el.className = 'ch';
      el.textContent = char;
      word.append(el);
      characters.push(el);
    }
    return word;
  });
  node.replaceWith(...pieces);
  return characters;
}
