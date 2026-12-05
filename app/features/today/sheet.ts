import { useRef, useState, type PointerEvent } from 'react';

/**
 * Swipe-down-to-close for a bottom sheet (Phone board). The drag starts on the sheet's grip or
 * header (never on a button), follows the finger 1:1, and closes past 80 px or a quick flick.
 */
export function useSheetDrag(onClose: () => void) {
  const start = useRef<{ y: number; t: number; id: number } | null>(null);
  const [dy, setDy] = useState(0);

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (!target.closest('[data-sheet-grip]') || target.closest('button')) return;
    start.current = { y: event.clientY, t: event.timeStamp, id: event.pointerId };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (start.current?.id !== event.pointerId) return;
    setDy(Math.max(0, event.clientY - start.current.y));
  }
  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const s = start.current;
    if (s?.id !== event.pointerId) return;
    start.current = null;
    const distance = event.clientY - s.y;
    const velocity = distance / Math.max(1, event.timeStamp - s.t);
    setDy(0);
    if (distance > 80 || (distance > 24 && velocity > 0.5)) onClose();
  }

  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    style: dy ? { transform: `translateY(${dy}px)`, transition: 'none' } : undefined,
  };
}
