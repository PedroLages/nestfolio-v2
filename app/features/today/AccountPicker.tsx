import { useEffect, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useBalanceText } from '../review/display.tsx';
import type { TodayView } from './today-view.server.ts';
import { useSheetDrag } from './sheet.ts';

type Option = TodayView['picker'][number];

export function useScopeHref() {
  const location = useLocation();
  return (slug: string) => {
    const params = new URLSearchParams(location.search);
    params.set('accounts', slug);
    return `${location.pathname}?${params}`;
  };
}

/** `[` and `]` step through All accounts and each account (v4 Today board), anywhere but a text field. */
export function useScopeKeys(options: Option[]) {
  const navigate = useNavigate();
  const href = useScopeHref();
  useEffect(() => {
    function keyboard(event: globalThis.KeyboardEvent) {
      if (event.key !== '[' && event.key !== ']') return;
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || target.closest('input, textarea, select, [role="dialog"]'))) return;
      event.preventDefault();
      const i = options.findIndex((o) => o.selected);
      const next = options[(i + (event.key === ']' ? 1 : -1) + options.length) % options.length];
      navigate(href(next.slug), { preventScrollReset: true });
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });
}

export const AllIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <rect x="2" y="5" width="9" height="9" rx="2.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    <path d="M5 2.6h6.2A2.2 2.2 0 0 1 13.4 4.8V11" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

/** The statement panel's account control: a combobox opening the listbox drawn on the Today board. */
export function AccountPicker({
  options,
  scopeName,
  variant = 'inline',
  monogram = '',
  dayShort = '',
}: {
  options: Option[];
  scopeName: string;
  /** `chip`: the phone header's account chip (Phone board); `inline`: the statement panel's eyebrow. */
  variant?: 'inline' | 'chip';
  monogram?: string;
  dayShort?: string;
}) {
  const balance = useBalanceText();
  const navigate = useNavigate();
  const href = useScopeHref();
  const [open, setOpen] = useState(false);
  const drag = useSheetDrag(() => setOpen(false));
  const selected = Math.max(0, options.findIndex((o) => o.selected));
  const [active, setActive] = useState(selected);

  function choose(i: number) {
    setOpen(false);
    if (!options[i].selected) navigate(href(options[i].slug), { preventScrollReset: true });
  }
  function onKey(event: KeyboardEvent<HTMLButtonElement>) {
    const key = event.key;
    if (key === '[' || key === ']') return;
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(key)) {
        event.preventDefault();
        setActive(selected);
        setOpen(true);
      }
      return;
    }
    const n = options.length;
    if (key === 'ArrowDown') { event.preventDefault(); setActive(Math.min(active + 1, n - 1)); }
    else if (key === 'ArrowUp') { event.preventDefault(); setActive(Math.max(active - 1, 0)); }
    else if (key === 'Home') { event.preventDefault(); setActive(0); }
    else if (key === 'End') { event.preventDefault(); setActive(n - 1); }
    else if (key === 'Enter' || key === ' ') { event.preventDefault(); choose(active); }
    else if (key === 'Escape') { event.preventDefault(); setOpen(false); }
    else if (key === 'Tab') setOpen(false);
    else if (/^[a-z]$/i.test(key)) {
      for (let j = 1; j <= n; j++) {
        const c = (active + j) % n;
        if (options[c].name[0].toLowerCase() === key.toLowerCase()) { setActive(c); break; }
      }
    }
  }

  return (
    <>
      <button
        type="button"
        className={variant === 'chip' ? 'scope-chip' : 'scope-btn'}
        id={variant === 'chip' ? 'ph-acct' : undefined}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls="scope-list"
        aria-activedescendant={open ? 'scope-opt-' + options[active].slug : undefined}
        aria-label={`Accounts: ${scopeName}`}
        onClick={() => {
          setActive(selected);
          setOpen(!open);
        }}
        onKeyDown={onKey}
      >
        {variant === 'chip' && (
          <span aria-hidden="true" className="scope-chip__mono">
            {monogram}
          </span>
        )}
        <span className={variant === 'chip' ? 'scope-chip__name' : 'scope-btn__u'}>{scopeName}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="chev" data-open={open}>
          <path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <>
          <button type="button" tabIndex={-1} aria-hidden="true" className="scope-scrim" onClick={() => setOpen(false)} />
          <div className="scope-pop pop sheet" style={drag.style} {...drag.handlers}>
            <div data-sheet-grip className="sheet-head">
              <span aria-hidden="true" className="sheet-grip" />
              <p className="sheet-title">Accounts</p>
              <p className="sheet-sub">Values at the {dayShort} close</p>
            </div>
            <ul id="scope-list" role="listbox" aria-label="Accounts">
              {options.map((o, i) => (
                <li key={o.slug} role="presentation">
                  <div
                    id={'scope-opt-' + o.slug}
                    role="option"
                    aria-selected={o.selected}
                    className="scope-opt num"
                    data-active={i === active}
                    onClick={() => choose(i)}
                    onMouseEnter={() => setActive(i)}
                  >
                    <span aria-hidden="true" className="scope-opt__mono">
                      {o.slug === 'all' ? <AllIcon /> : o.monogram}
                    </span>
                    <span className="scope-opt__name">
                      <b>{o.name}</b>
                      <span>{o.source}</span>
                    </span>
                    <span className="scope-opt__value">
                      <b>{balance(o.value)}</b>
                      <span data-tone={o.tone}>{balance(o.gain)}</span>
                    </span>
                    <span aria-hidden="true" className="scope-opt__check" data-on={o.selected}>
                      <svg width="16" height="16" viewBox="0 0 16 16">
                        <path d="m3.5 8.4 2.9 2.9 6.1-6.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </span>
                  </div>
                  {o.slug === 'all' && <div role="presentation" aria-hidden="true" className="scope-sep" />}
                </li>
              ))}
            </ul>
            <p className="scope-keys">
              <span><kbd>↑</kbd> <kbd>↓</kbd> choose</span>
              <span><kbd>[</kbd> <kbd>]</kbd> switch without opening</span>
              <span><kbd>Esc</kbd> close</span>
            </p>
          </div>
        </>
      )}
    </>
  );
}
