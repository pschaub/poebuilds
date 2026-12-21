/** Ab dieser Strecke in Pixeln gilt eine Bewegung als Ziehen und nicht mehr als Klick. */
const THRESHOLD = 6;
/** Weiter rollt eine Reihe nach dem Loslassen nicht. */
const MAX_GLIDE = 600;

/**
 * Verschiebt eine Reihe durch Ziehen mit der Maus. Finger und Stift wischen schon von selbst.
 * Nach dem Ziehen öffnet das Loslassen keinen Link.
 */
export function dragScroll(row: HTMLElement): () => void {
  let start: { x: number; left: number } | undefined;
  let moved = false;
  let last = { x: 0, time: 0 };
  let speed = 0;

  const down = (e: PointerEvent) => {
    moved = false;
    if (e.pointerType !== 'mouse' || e.button) return;
    start = { x: e.clientX, left: row.scrollLeft };
    last = { x: e.clientX, time: e.timeStamp };
    speed = 0;
  };
  const move = (e: PointerEvent) => {
    if (!start) return;
    if (!moved && Math.abs(e.clientX - start.x) < THRESHOLD) return;
    moved = true;
    row.classList.add('dragging');
    row.scrollLeft = start.left + start.x - e.clientX;
    speed = (last.x - e.clientX) / Math.max(1, e.timeStamp - last.time);
    last = { x: e.clientX, time: e.timeStamp };
  };
  const up = (e: PointerEvent) => {
    if (!start) return;
    start = undefined;
    row.classList.remove('dragging');
    // Etwas Schwung, wenn die Maus beim Loslassen noch in Bewegung war.
    if (moved && e.timeStamp - last.time < 60) row.scrollBy({ left: Math.max(-MAX_GLIDE, Math.min(MAX_GLIDE, speed * 220)), behavior: 'smooth' });
  };
  const click = (e: MouseEvent) => {
    if (!moved) {
      (e.target as Element).closest<HTMLElement>('a, button')?.focus({ preventScroll: true });
      return;
    }
    moved = false;
    e.preventDefault();
    e.stopPropagation();
  };
  // Sonst zieht der Browser das Bild oder den Link selbst.
  const native = (e: Event) => e.preventDefault();

  // Drücken allein setzt keinen Fokus, sonst bekäme ihn auch beim Ziehen eine Kachel. Das übernimmt erst der Klick.
  const press = (e: MouseEvent) => { if (!e.button) e.preventDefault(); };

  row.addEventListener('pointerdown', down);
  row.addEventListener('mousedown', press);
  row.addEventListener('click', click, true);
  row.addEventListener('dragstart', native);
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  return () => {
    row.removeEventListener('pointerdown', down);
    row.removeEventListener('mousedown', press);
    row.removeEventListener('click', click, true);
    row.removeEventListener('dragstart', native);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', up);
  };
}
