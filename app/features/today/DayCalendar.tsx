import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useBalancesHidden } from '../review/display.tsx';
import { useSheetDrag } from './sheet.ts';
import type { CalendarCell, TodayView } from './today-view.server.ts';

type Calendar = TodayView['calendar'];
const OPEN_EVENT = 'nestfolio-calendar';

/** Opens the day calendar from another trigger (the statement panel's date), returning focus to it on close. */
export function openCalendar(from: string) {
  window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { from } }));
}

function useDayHref() {
  const location = useLocation();
  return (day: string) => {
    const params = new URLSearchParams(location.search);
    params.set('day', day);
    return `${location.pathname}?${params}`;
  };
}

const Chevron = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
    <path d={d} fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
  </svg>
);
const LEFT = 'M10 3.5 5.5 8l4.5 4.5';
const RIGHT = 'm6 3.5 4.5 4.5L6 12.5';

/** The header's day stepper (v4 Today board): previous and next pickable day around the calendar trigger. */
export function DayStepper({ calendar, variant = 'header' }: { calendar: Calendar; variant?: 'header' | 'chip' }) {
  const navigate = useNavigate();
  const root = useRef<HTMLDivElement>(null);
  const triggerId = variant === 'chip' ? 'ph-day' : 'day-trigger';
  const href = useDayHref();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(triggerId);

  useEffect(() => {
    const listen = (e: Event) => {
      // Two steppers exist (header and phone chip); only the one on screen opens.
      if (!root.current?.offsetParent) return;
      const origin = (e as CustomEvent<{ from: string }>).detail.from;
      setFrom(origin);
      setOpen((o) => !o);
    };
    window.addEventListener(OPEN_EVENT, listen);
    return () => window.removeEventListener(OPEN_EVENT, listen);
  }, []);
  useEffect(() => setOpen(false), [calendar.day]);

  function onStepKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' && calendar.prev) {
      event.preventDefault();
      navigate(href(calendar.prev.day));
    } else if (event.key === 'ArrowRight' && calendar.next) {
      event.preventDefault();
      navigate(href(calendar.next.day));
    } else if (event.key === 'ArrowDown' && (event.target as HTMLElement).id === triggerId) {
      event.preventDefault();
      setFrom(triggerId);
      setOpen(true);
    }
  }

  return (
    <div className="day-stepper" data-variant={variant} ref={root}>
      <div role="group" aria-label="Day under review" className="day-stepper__group" onKeyDown={onStepKey}>
        {calendar.prev ? (
          <Link className="day-stepper__step" to={href(calendar.prev.day)} aria-label={calendar.prev.label} title={calendar.prev.title} preventScrollReset>
            <Chevron d={LEFT} />
          </Link>
        ) : (
          <button type="button" className="day-stepper__step" aria-disabled="true" aria-label={calendar.prevUnavailable} title={calendar.prevUnavailableTitle}>
            <Chevron d={LEFT} />
          </button>
        )}
        <button
          type="button"
          id={triggerId}
          className="day-stepper__day"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="cal-dialog"
          aria-label={`Day: ${calendar.long}. Open calendar`}
          onClick={() => {
            setFrom(triggerId);
            setOpen((o) => !o);
          }}
        >
          <span className="day-stepper__label">{calendar.short}</span>
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="chev" data-open={open}>
            <path d="m3 4.5 3 3 3-3" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
          </svg>
        </button>
        {calendar.next ? (
          <Link className="day-stepper__step" to={href(calendar.next.day)} aria-label={calendar.next.label} title={calendar.next.title} preventScrollReset>
            <Chevron d={RIGHT} />
          </Link>
        ) : (
          <button type="button" className="day-stepper__step" aria-disabled="true" aria-label={calendar.nextUnavailable} title={calendar.nextUnavailableTitle}>
            <Chevron d={RIGHT} />
          </button>
        )}
      </div>
      {open && <DayCalendar calendar={calendar} from={from} onClose={() => setOpen(false)} />}
    </div>
  );
}

function DayCalendar({ calendar, from, onClose }: { calendar: Calendar; from: string; onClose: () => void }) {
  const hidden = useBalancesHidden();
  const drag = useSheetDrag(() => close());
  const navigate = useNavigate();
  const href = useDayHref();
  const box = useRef<HTMLDivElement>(null);
  const cells = calendar.months.flatMap((m) => m.weeks.flat().filter((c): c is CalendarCell => c !== null));
  const [focus, setFocus] = useState(calendar.day);
  const monthIndex = Math.max(0, calendar.months.findIndex((m) => m.id === focus.slice(0, 7)));
  const month = calendar.months[monthIndex];
  const focused = cells.find((c) => c.day === focus) ?? cells[0];
  const first = cells[0].day;
  const last = cells.at(-1)!.day;

  function close() {
    onClose();
    requestAnimationFrame(() => document.getElementById(from)?.focus());
  }
  function pick(day: string) {
    onClose();
    navigate(href(day), { preventScrollReset: true });
    requestAnimationFrame(() => document.getElementById(from)?.focus());
  }
  useEffect(() => {
    box.current?.querySelector<HTMLElement>(`[id="cal-${focus}"]`)?.focus();
  }, [focus]);
  useEffect(() => {
    const down = (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (box.current?.contains(target) || target.closest('#day-trigger, #day-trigger-hero, #ph-day')) return;
      onClose();
    };
    document.addEventListener('pointerdown', down);
    return () => document.removeEventListener('pointerdown', down);
  }, [onClose]);

  const move = (day: string) => setFocus(day < first ? first : day > last ? last : day);
  const shiftDays = (day: string, n: number) => {
    const d = new Date(day + 'T12:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const shiftMonth = (day: string, dm: number) => {
    const target = calendar.months[monthIndex + dm];
    if (!target) return day;
    const length = target.weeks.flat().filter(Boolean).length;
    return `${target.id}-${String(Math.min(Number(day.slice(8)), length)).padStart(2, '0')}`;
  };

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const key = event.key;
    if (key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }
    if (key === 'Tab') {
      const focusable = Array.from(box.current?.querySelectorAll<HTMLButtonElement>('button') ?? []).filter((b) => b.tabIndex >= 0);
      const i = focusable.indexOf(document.activeElement as HTMLButtonElement);
      if (event.shiftKey && i <= 0) {
        event.preventDefault();
        focusable.at(-1)?.focus();
      } else if (!event.shiftKey && i === focusable.length - 1) {
        event.preventDefault();
        focusable[0]?.focus();
      }
      return;
    }
    if (!/^cal-\d/.test((event.target as HTMLElement).id)) return;
    const weekday = (new Date(focus + 'T12:00:00Z').getUTCDay() + 6) % 7;
    const offsets: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -weekday, End: 6 - weekday };
    if (key in offsets) {
      event.preventDefault();
      move(shiftDays(focus, offsets[key]));
    } else if (key === 'PageUp' || key === 'PageDown') {
      event.preventDefault();
      move(shiftMonth(focus, key === 'PageUp' ? -1 : 1));
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (focused.pickable) pick(focused.day);
    }
  }

  return (
    <>
    <button type="button" tabIndex={-1} aria-hidden="true" className="sheet-scrim" onClick={close} />
    <div id="cal-dialog" ref={box} role="dialog" aria-modal="true" aria-labelledby="cal-h" className="day-cal pop sheet" onKeyDown={onKey} style={drag.style} {...drag.handlers}>
      <span aria-hidden="true" className="sheet-grip" data-sheet-grip />
      <div className="day-cal__head" data-sheet-grip>
        <div className="day-cal__title">
          <h2 id="cal-h" aria-live="polite">{month.name}</h2>
          <p>Day results · {calendar.scopeName}</p>
        </div>
        <button
          type="button"
          className="day-cal__nav"
          aria-label="Previous month"
          aria-disabled={monthIndex === 0}
          title={monthIndex === 0 ? calendar.firstMonthTitle : calendar.months[monthIndex - 1].name.split(' ')[0]}
          onClick={() => monthIndex > 0 && setFocus(shiftMonth(focus, -1))}
        >
          <Chevron d={LEFT} />
        </button>
        <button
          type="button"
          className="day-cal__nav"
          aria-label="Next month"
          aria-disabled={monthIndex === calendar.months.length - 1}
          title={monthIndex === calendar.months.length - 1 ? calendar.lastMonthTitle : calendar.months[monthIndex + 1].name.split(' ')[0]}
          onClick={() => monthIndex < calendar.months.length - 1 && setFocus(shiftMonth(focus, 1))}
        >
          <Chevron d={RIGHT} />
        </button>
      </div>
      <div role="grid" aria-labelledby="cal-h" className="day-cal__grid">
        <div role="row" className="day-cal__row">
          {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d) => (
            <span role="columnheader" aria-label={d} key={d} className="day-cal__wd">
              {d.slice(0, 2)}
            </span>
          ))}
        </div>
        {month.weeks.map((week, w) => (
          <div role="row" className="day-cal__row" key={w}>
            {week.map((cell, i) => (
              <span role="gridcell" key={cell?.day ?? `x${w}-${i}`} aria-selected={cell?.day === calendar.day} className="day-cal__gridcell">
                {cell && (
                  <button
                    type="button"
                    id={'cal-' + cell.day}
                    className="cal-cell"
                    data-kind={cell.kind}
                    data-tone={cell.tone}
                    data-selected={cell.day === calendar.day}
                    tabIndex={cell.day === focus ? 0 : -1}
                    aria-disabled={!cell.pickable}
                    aria-label={(hidden ? cell.labelHidden : cell.label) + (cell.day === calendar.day ? ', selected' : '')}
                    title={cell.title || undefined}
                    onClick={() => {
                      setFocus(cell.day);
                      if (cell.pickable) pick(cell.day);
                    }}
                    onFocus={() => cell.day !== focus && setFocus(cell.day)}
                  >
                    <span className="cal-cell__n">{cell.n}</span>
                    <span className="cal-cell__sub">{hidden ? cell.subHidden : cell.sub}</span>
                  </button>
                )}
              </span>
            ))}
          </div>
        ))}
      </div>
      <p aria-live="polite" className="day-cal__note">
        <b>{hidden ? focused.noteHeadHidden : focused.noteHead}</b> {focused.noteBody}
      </p>
      <div className="day-cal__legend">
        <span>
          <span className="tone-gain">▲</span>gain <span className="tone-loss">▼</span>loss
        </span>
        <span>
          <span aria-hidden="true" className="day-cal__swatch day-cal__swatch--stripes" />
          no prices
        </span>
        <span>
          <span aria-hidden="true" className="day-cal__swatch day-cal__swatch--closing" />
          closing
        </span>
        <span className="day-cal__fill" />
        <button type="button" className="day-cal__latest" onClick={() => pick(calendar.latest)}>
          Latest closed day
        </button>
      </div>
      <p className="day-cal__keys">
        <span>
          <kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd> move
        </span>
        <span>
          <kbd>PgUp</kbd> <kbd>PgDn</kbd> month
        </span>
        <span>
          <kbd>Enter</kbd> open day
        </span>
        <span>
          <kbd>Esc</kbd> close
        </span>
      </p>
    </div>
    </>
  );
}
