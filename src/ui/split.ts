/**
 * Small text splitter (words, then characters), run only after document.fonts.ready.
 * Each word becomes a mask with hidden overflow; characters rise inside it.
 * The pieces are aria-hidden. Headings keep their name through aria-label; other
 * elements get a visually hidden copy of their text, since aria-label is not allowed on them.
 */
export function split(el: HTMLElement): HTMLElement[] {
  if (el.dataset.split === '1') return Array.from(el.querySelectorAll<HTMLElement>('.ch'));
  el.dataset.split = '1';
  const label = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  const hidden = el.closest('[aria-hidden="true"]') !== null;

  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);

  for (const node of nodes) {
    const text = node.data;
    if (!text.trim()) continue;
    const frag = document.createDocumentFragment();
    for (const part of text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        frag.appendChild(document.createTextNode(' '));
        continue;
      }
      const mask = document.createElement('span');
      mask.className = 'mask';
      mask.setAttribute('aria-hidden', 'true');
      for (const c of part) {
        const ch = document.createElement('span');
        ch.className = 'ch';
        ch.textContent = c;
        mask.appendChild(ch);
      }
      frag.appendChild(mask);
    }
    node.replaceWith(frag);
  }

  if (!hidden && label) {
    if (/^H[1-6]$/.test(el.tagName)) {
      if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', label);
    } else {
      const sr = document.createElement('span');
      sr.className = 'vh';
      sr.textContent = label;
      el.prepend(sr);
    }
  }
  return Array.from(el.querySelectorAll<HTMLElement>('.ch'));
}
