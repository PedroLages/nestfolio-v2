import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useBalanceText } from './display.tsx';
import type { selectionView } from './selection-view.server.ts';

type Options = ReturnType<typeof selectionView>;
const utc = (day: string) => new Date(day + 'T12:00:00Z');
const iso = (date: Date) => date.toISOString().slice(0, 10);
function shift(day: string, days: number) {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}
function monthStart(day: string, offset = 0) {
  const d = utc(day.slice(0, 7) + '-01');
  d.setUTCMonth(d.getUTCMonth() + offset);
  return iso(d);
}

export function SelectionControls({ options }: { options: Options }) {
  const location = useLocation();
  const navigate = useNavigate();
  const balance = useBalanceText();
  const dialog = useRef<HTMLDialogElement>(null);
  const [picker, setPicker] = useState<'day' | 'account'>('day');
  const [cursor, setCursor] = useState(options.day);
  const days = options.days;
  const index = days.findIndex((d) => d.day === options.day);
  const accounts = [{ slug: 'all', name: 'All accounts' }, ...options.accounts];
  const selected = accounts.findIndex((a) => a.slug === options.scope);
  function choose(day: string, scope: string) {
    dialog.current?.close();
    navigate({
      pathname: location.pathname,
      search: new URLSearchParams({ day, accounts: scope }).toString(),
    });
  }
  function step(direction: number) {
    const next = days[index + direction];
    if (next) choose(next.day, options.scope);
  }
  function open(which: typeof picker) {
    setPicker(which);
    setCursor(options.day);
    dialog.current?.showModal();
  }
  useEffect(() => {
    function keyboard(event: globalThis.KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        dialog.current?.open ||
        (event.target instanceof HTMLElement &&
          (event.target.isContentEditable || event.target.closest('input,textarea,select,dialog')))
      )
        return;
      if (event.key === '[' || event.key === ']') {
        event.preventDefault();
        choose(
          options.day,
          accounts[(selected + (event.key === '[' ? -1 : 1) + accounts.length) % accounts.length].slug,
        );
      }
    }
    const card = document.querySelector('.statement');
    let start: Touch | undefined;
    function begin(event: Event) {
      start = (event as TouchEvent).touches[0];
    }
    function end(event: Event) {
      const touch = (event as TouchEvent).changedTouches[0];
      if (!start || !touch) return;
      const dx = touch.clientX - start.clientX;
      if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(touch.clientY - start.clientY))
        step(dx < 0 ? 1 : -1);
      start = undefined;
    }
    window.addEventListener('keydown', keyboard);
    card?.addEventListener('touchstart', begin);
    card?.addEventListener('touchend', end);
    return () => {
      window.removeEventListener('keydown', keyboard);
      card?.removeEventListener('touchstart', begin);
      card?.removeEventListener('touchend', end);
    };
  });
  const first = monthStart(cursor);
  const start = shift(first, -((utc(first).getUTCDay() + 6) % 7));
  function gridKey(event: KeyboardEvent<HTMLButtonElement>, date: string) {
    const weekday = (utc(date).getUTCDay() + 6) % 7;
    const offsets: Record<string, number> = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: 7,
      ArrowUp: -7,
      Home: -weekday,
      End: 6 - weekday,
    };
    const next =
      event.key in offsets
        ? shift(date, offsets[event.key])
        : event.key === 'PageUp' || event.key === 'PageDown'
          ? monthStart(date, event.key === 'PageUp' ? -1 : 1)
          : null;
    if (!next) return;
    event.preventDefault();
    setCursor(next);
    requestAnimationFrame(() =>
      dialog.current?.querySelector<HTMLButtonElement>(`[data-day="${next}"]`)?.focus(),
    );
  }
  return (
    <section className="selection-controls" aria-label="Review selection">
      <button onClick={() => open('account')}>{accounts[selected]?.name ?? 'Selected accounts'}</button>
      <div
        role="group"
        aria-label="Reporting day"
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            step(event.key === 'ArrowLeft' ? -1 : 1);
          }
        }}
      >
        <button aria-label="Previous reporting day" disabled={!days[index - 1]} onClick={() => step(-1)}>
          ‹
        </button>
        <button onClick={() => open('day')} aria-label={`Choose reporting day, ${options.day}`}>
          {days[index]?.label}
        </button>
        <button aria-label="Next reporting day" disabled={!days[index + 1]} onClick={() => step(1)}>
          ›
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby="picker-heading">
        <h2 id="picker-heading">{picker === 'day' ? 'Reporting day' : 'Choose accounts'}</h2>
        {picker === 'account' ? (
          <div className="account-options">
            {accounts.map((a) => (
              <button
                key={a.slug}
                aria-pressed={a.slug === options.scope}
                onClick={() => choose(options.day, a.slug)}
              >
                {a.name}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="month-nav">
              <button aria-label="Previous month" onClick={() => setCursor(monthStart(first, -1))}>
                ‹
              </button>
              {utc(first).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
              <button aria-label="Next month" onClick={() => setCursor(monthStart(first, 1))}>
                ›
              </button>
            </div>
            <div className="calendar">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                <span key={d}>{d}</span>
              ))}
              {Array.from({ length: 42 }, (_, i) => {
                const date = shift(start, i);
                const option = days.find((d) => d.day === date);
                const waiting = options.pendingDays.includes(date);
                return (
                  <button
                    key={date}
                    data-day={date}
                    tabIndex={date === cursor ? 0 : -1}
                    aria-label={`${date}, ${option ? balance(option.result) : waiting ? 'Still closing' : 'No prices'}`}
                    aria-disabled={!option}
                    aria-pressed={date === options.day}
                    data-waiting={waiting || undefined}
                    onKeyDown={(e) => gridKey(e, date)}
                    onClick={() => option && choose(date, options.scope)}
                  >
                    {Number(date.slice(-2))}
                    <small>{option ? balance(option.result) : '—'}</small>
                  </button>
                );
              })}
            </div>
          </>
        )}
        <button onClick={() => dialog.current?.close()}>Close</button>
      </dialog>
    </section>
  );
}
