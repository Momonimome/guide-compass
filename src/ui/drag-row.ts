/**
 * Lets a mouse drag a row that scrolls by itself, as a finger can. Such a row shows no
 * scrollbar, so a plain mouse would have no other way to move it.
 */
export function dragRow(row: HTMLElement) {
  let from: { x: number; scroll: number } | null = null;

  row.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if ((event.target as Element).closest('a, button')) return;
    from = { x: event.clientX, scroll: row.scrollLeft };
    row.setPointerCapture(event.pointerId);
    row.style.scrollSnapType = 'none'; // a mouse leaves the row exactly where it drops it
  });
  row.addEventListener('pointermove', ({ clientX }) => {
    if (from) row.scrollLeft = from.scroll - (clientX - from.x);
  });
  const drop = () => {
    from = null;
  };
  row.addEventListener('pointerup', drop);
  row.addEventListener('pointercancel', drop);
}
