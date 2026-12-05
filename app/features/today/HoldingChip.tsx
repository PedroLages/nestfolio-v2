import type { HoldingMark } from '../review/logos.ts';

/** A holding's logo on a white chip (both themes), or its letter monogram. */
export function HoldingChip({ mark, size, onInk = false }: { mark: HoldingMark; size: number; onInk?: boolean }) {
  return (
    <span aria-hidden="true" className="holding-chip" data-on-ink={onInk} style={{ width: size, height: size, fontSize: size >= 36 ? 14 : 11 }}>
      {mark.logo ? (
        <img src={mark.logo} alt="" style={{ padding: mark.pad, objectFit: mark.fit }} />
      ) : (
        <span>{mark.monogram}</span>
      )}
    </span>
  );
}
