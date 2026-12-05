import { Fragment, useRef, useState, type PointerEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useBalanceText } from '../review/display.tsx';
import { AccountPicker, useScopeHref, useScopeKeys } from './AccountPicker.tsx';
import { ContributionField } from './ContributionField.tsx';
import { DayStepper, openCalendar } from './DayCalendar.tsx';
import { HoldingChip } from './HoldingChip.tsx';
import type { TodayView } from './today-view.server.ts';
import './today.css';

const Tick = () => (
  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
    <path d="m2.5 6.3 2.2 2.2 4.8-5" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" stroke="currentColor" />
  </svg>
);

/** Today as drawn on the v4 Today board. Renders server strings only. */
export function TodayPage({ view }: { view: TodayView }) {
  const balance = useBalanceText();
  const scopeHref = useScopeHref();
  const location = useLocation();
  const { hero, rest } = view;
  useScopeKeys(view.picker);
  const holdingsHref = location.pathname.replace(/today$/, 'holdings') + location.search;
  const dayHref = (day: string) => {
    const params = new URLSearchParams(location.search);
    params.set('day', day);
    return `${location.pathname}?${params}`;
  };
  const { calendar } = view;
  const swipe = useCardSwipe(calendar.prev && dayHref(calendar.prev.day), calendar.next && dayHref(calendar.next.day));

  return (
    <div className="today">
      <div className="today__chips">
        <DayStepper calendar={calendar} variant="chip" />
        <AccountPicker options={view.picker} scopeName={view.scopeName} variant="chip" monogram={view.scopeMono} dayShort={view.day.short} />
      </div>
      <div className="today__top">
        <section id="nf-hero" className="statement" aria-labelledby="hero-h" aria-roledescription="day card" style={swipe.style} {...swipe.handlers}>
          <div className="statement__top">
            <p className="statement__eyebrow">
              <button
                type="button"
                id="day-trigger-hero"
                className="scope-btn"
                aria-haspopup="dialog"
                aria-controls="cal-dialog"
                aria-label={`Day: ${view.day.long}. Open calendar`}
                onClick={() => openCalendar('day-trigger-hero')}
              >
                <span className="scope-btn__u">{view.day.long}</span>
                <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <span aria-hidden="true" className="statement__dot">·</span>
              <AccountPicker options={view.picker} scopeName={view.scopeName} dayShort={view.day.short} />
            </p>
            <span className="statement__badge" data-waiting={hero.badgeWaiting}>
              {!hero.badgeWaiting && <Tick />}
              {hero.badge}
            </span>
          </div>

          <div className="statement__figures">
            <div>
              <h1 id="hero-h" className="statement__title">{hero.title}</h1>
              <p className="statement__figure num" data-tone={hero.tone} data-testid={hero.kind === 'result' ? 'gain' : undefined}>
                {hero.arrow && <span aria-hidden="true" className="statement__arrow">{hero.arrow}</span>}
                {balance(hero.figure)}
              </p>
            </div>
            {hero.ret && (
              <div className="statement__return">
                <span className="num" data-tone={hero.tone} data-testid="time-weighted-return">{hero.ret}</span>
                <span className="statement__return-label" title="Modified Dietz: the market result divided by the opening value plus half of any money moved during the day">
                  {hero.retLabel}
                </span>
              </div>
            )}
          </div>
          {hero.coverage && (
            <div className="statement__coverage" role="note">
              {hero.coverage.supported && <p className="num"><b>{balance(hero.coverage.supported)}</b></p>}
              {hero.coverage.waiting && <p>{hero.coverage.waiting}</p>}
              {hero.coverage.reasons.map((reason) => <p key={reason}>{reason}</p>)}
            </div>
          )}
          <p className="statement__story">{balance(hero.story)}</p>
          {hero.baseNote && <p className="statement__base">{hero.baseNote}</p>}
          {hero.recon && hero.bar && (
            <div className="statement__sum">
              <div className="recon" role="group" aria-label="How it adds up">
                {hero.recon.map((term, i) => (
                  <Fragment key={term.label}>
                    {i > 0 && (
                      <span aria-hidden="true" className="recon__op num">
                        {term.operator}
                      </span>
                    )}
                    <div className="recon__cell">
                      <p className="recon__label">{term.label}</p>
                      <p className="recon__value num" data-tone={term.tone}>
                        {term.operatorWord && <span className="visually-hidden">{term.operatorWord} </span>}
                        {i > 0 && <span className="recon__op-in" aria-hidden="true">{term.operator} </span>}
                        <span data-testid={term.label === 'Closing value' ? 'closing-value' : undefined}>{balance(term.value)}</span>
                      </p>
                    </div>
                  </Fragment>
                ))}
              </div>
              <div className="statement__bar" aria-hidden="true">
                {hero.bar.map((seg) => (
                  <span key={seg.role} data-role={seg.role} data-gap={seg.gap} style={{ width: seg.width + '%' }} />
                ))}
              </div>
              <p className="statement__bar-note">{balance(hero.barNote ?? '')}</p>
            </div>
          )}
          <div className="statement__card-nav">
            {calendar.prev ? (
              <Link to={dayHref(calendar.prev.day)} aria-label={calendar.prev.label} preventScrollReset>
                ‹ {calendar.card.prevText}
              </Link>
            ) : (
              <span aria-disabled="true">{calendar.card.prevText}</span>
            )}
            <span aria-hidden="true" className="statement__dots">
              {calendar.card.dots.map((on, i) => (
                <span key={i} data-on={on} />
              ))}
            </span>
            {calendar.next ? (
              <Link to={dayHref(calendar.next.day)} aria-label={calendar.next.label} preventScrollReset>
                {calendar.card.nextText} ›
              </Link>
            ) : (
              <span aria-disabled="true" title={calendar.nextUnavailable}>
                {calendar.card.nextText} {calendar.card.nextText && '›'}
              </span>
            )}
          </div>
        </section>
        <p className="today__swipe-hint">Swipe the card for other days</p>

        <aside aria-labelledby="check-h" className="card rests">
          <div>
            <h2 id="check-h">{rest.title}</h2>
            <p className="card__sub">Nothing is estimated. If one of these were missing, the market result would wait.</p>
          </div>
          <ul className="rests__list">
            {rest.checks.map((check) => (
              <li key={check.title} data-ok={check.ok}>
                <span className="rests__tick">{check.ok ? <Tick /> : null}</span>
                <span>
                  <span className="rests__title">{check.title}</span>
                  <span className="rests__detail">{balance(check.detail)}</span>
                </span>
              </li>
            ))}
          </ul>
          {rest.closingNote && (
            <div className="rests__note">
              <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="10" cy="10" r="7.4" fill="none" strokeWidth="1.6" stroke="currentColor" />
                <path d="M10 5.8V10l2.8 1.8" fill="none" strokeWidth="1.6" strokeLinecap="round" stroke="currentColor" />
              </svg>
              <p>
                <b>{rest.closingNote.day}</b>
                {rest.closingNote.text}
              </p>
            </div>
          )}
        </aside>
      </div>

      {view.field && (
        <>
          <div className="cf-wide">
            <ContributionField field={view.field} />
          </div>
          <div className="cf-compact">
            <ContributionField field={view.field} compact />
          </div>
        </>
      )}
      {!view.field && view.day.isBase && (
        <section aria-labelledby="nd-h" className="card nothing">
          <span aria-hidden="true" className="nothing__icon">
            <svg width="20" height="20" viewBox="0 0 20 20">
              <rect x="3" y="4" width="14" height="13" rx="2.5" fill="none" strokeWidth="1.6" stroke="currentColor" />
              <path d="M3 8h14M7 2.5v3M13 2.5v3" strokeWidth="1.6" strokeLinecap="round" stroke="currentColor" />
            </svg>
          </span>
          <div>
            <h2 id="nd-h">Nothing moved yet on {view.day.short}</h2>
            <p>The starting day has no market result to break down. Contributions and holdings start from the next close.</p>
          </div>
        </section>
      )}

      <div className="today__top">
        <section aria-labelledby="chart-h" className="card chart">
          <div className="chart__head">
            <div>
              <h2 id="chart-h">Value against money invested</h2>
              <p className="card__sub">{view.chart.subtitle}</p>
            </div>
            <div className="chart__since">
              <p className="num" data-tone={view.chart.sinceTone}>{balance(view.chart.since)}</p>
              <p className="num card__sub">{view.chart.sinceReturn}</p>
            </div>
          </div>
          <svg viewBox="0 0 1000 260" preserveAspectRatio="none" role="img" aria-label={balance(view.chart.label)} className="chart__plot">
            {view.chart.grid.map((y) => (
              <rect key={y} x="0" y={y} width="1000" height="1" className="chart__grid" />
            ))}
            <path d={view.chart.fill} className="chart__fill" />
            <path d={view.chart.invested} className="chart__invested" vectorEffect="non-scaling-stroke" />
            <path d={view.chart.value} className="chart__value" vectorEffect="non-scaling-stroke" />
            <line x1={view.chart.mark} x2={view.chart.mark} y1="6" y2="254" className="chart__mark" vectorEffect="non-scaling-stroke" />
            {view.chart.flowMarks.map((d) => (
              <path key={d} d={d} className="chart__flow" />
            ))}
          </svg>
          <div className="chart__axis num">
            {view.chart.axis.map((a) => (
              <span key={a.label} data-minor={a.minor}>{a.label}</span>
            ))}
          </div>
          <div className="chart__legend">
            <span><span className="chart__key chart__key--value" />Closing value</span>
            <span><span className="chart__key chart__key--invested" />Money invested</span>
            <span><span className="chart__key chart__key--market" />Market result</span>
            <span>
              <svg width="10" height="9" viewBox="0 0 10 9" aria-hidden="true"><path d="M0 9 5 0l5 9Z" className="chart__flow" /></svg>
              Money you moved
            </span>
            <span className="card__sub">{view.chart.note}</span>
          </div>
        </section>

        <section aria-labelledby="acct-h" className="card accounts-card">
          <h2 id="acct-h">Accounts</h2>
          {view.accounts.map((a) => (
            <Link key={a.slug} to={scopeHref(a.target)} className="acct" aria-current={a.selected ? 'true' : undefined} preventScrollReset>
              <span className="acct__top">
                <span className="acct__who">
                  <span aria-hidden="true" className="mono-tile">{a.monogram}</span>
                  <span>
                    <b>{a.name}</b>
                    <span className="acct__source">{a.source}</span>
                  </span>
                </span>
                <span className="num acct__value">
                  <b>{balance(a.value)}</b>
                  <span data-tone={a.tone}>{balance(a.gain)}</span>
                </span>
              </span>
              <span aria-hidden="true" className="acct__share"><span style={{ width: a.share }} /></span>
              <span className="num acct__foot">
                <span>{a.share} of the total{balance(a.flowNote)}</span>
                <span className="acct__action">{a.action}</span>
              </span>
            </Link>
          ))}
          <div className="accounts-card__cash">
            <span>Cash across accounts</span>
            <b className="num">{balance(view.cash)}</b>
          </div>
        </section>
      </div>

      {view.movers.rows.length > 0 && <Movers view={view} holdingsHref={holdingsHref} />}
    </div>
  );
}

function Movers({ view, holdingsHref }: { view: TodayView; holdingsHref: string }) {
  const balance = useBalanceText();
  const [q, setQ] = useState('');
  const query = q.trim().toLowerCase();
  const match = (symbol: string, name: string) => !query || symbol.toLowerCase().includes(query) || name.toLowerCase().includes(query);
  const all = view.movers.rows.filter((r) => match(r.symbol, r.name));
  const cash = view.movers.cash && match('EUR', 'Cash') ? [view.movers.cash] : [];
  const rows = query ? [...all, ...cash] : all.slice(0, 5);
  const n = view.movers.total;
  return (
    <section aria-labelledby="hold-h" className="card movers">
      <div className="movers__head">
        <div>
          <h2 id="hold-h">{query ? 'Holdings' : 'Biggest movers today'}</h2>
          <p className="num card__sub">{query ? `${rows.length} of ${n} holdings and cash match` : `Top ${Math.min(5, n)} of ${n} holdings by contribution`}</p>
        </div>
        <label className="movers__search">
          <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="9" cy="9" r="5.5" fill="none" strokeWidth="1.6" stroke="currentColor" />
            <path d="m13.2 13.2 3.6 3.6" strokeWidth="1.6" strokeLinecap="round" stroke="currentColor" />
          </svg>
          <span className="visually-hidden">Search holdings</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or ticker" />
        </label>
      </div>
      <div className="movers__table" role="table" aria-labelledby="hold-h" aria-describedby="hold-note">
        <div role="row" className="movers__row movers__row--head">
          <span role="columnheader" className="c-h">Holding</span>
          <span role="columnheader" className="c-price">Price today</span>
          <span role="columnheader" className="c-v">Value</span>
          <span role="columnheader" className="c-weight">Weight</span>
          <span role="columnheader" className="c-g">Contribution</span>
        </div>
        {rows.map((r) => (
          <div role="row" className="movers__row num" key={r.symbol}>
            <span role="cell" className="c-h">
              <HoldingChip mark={r} size={36} />
              <span className="movers__name">
                <b>{r.name}</b>
                <span>
                  <span className="movers__ticker">{r.symbol}</span>
                  <span className="c-sub"> · {balance(r.accounts)}</span>
                </span>
              </span>
            </span>
            <span role="cell" className="c-price" data-tone={r.priceTone}>{r.price}</span>
            <span role="cell" className="c-v">{balance(r.value)}</span>
            <span role="cell" className="c-weight">
              <span aria-hidden="true" className="movers__bar"><span style={{ width: r.weightBar }} /></span>
              <span className="movers__w">{r.weight}</span>
            </span>
            <span role="cell" className="c-g" data-tone={r.tone}>{balance(r.contribution)}</span>
          </div>
        ))}
        {rows.length === 0 && <p className="movers__none">No holdings match “{q}”. Try a ticker like NVDA, or a name like Apple.</p>}
      </div>
      <div className="movers__foot">
        <p id="hold-note" className="num card__sub">
          {query
            ? `Weights include cash and add up to ${balance(view.movers.closing)}.`
            : `${n - Math.min(5, n)} more holdings and cash on Holdings. Weights include cash and add up to ${balance(view.movers.closing)}.`}
        </p>
        <Link to={q.trim() ? `${holdingsHref}${holdingsHref.includes('?') ? '&' : '?'}q=${encodeURIComponent(q.trim())}` : holdingsHref} className="movers__all">All holdings →</Link>
      </div>
    </section>
  );
}

/** Swipe the statement card sideways to the previous or next pickable day (phone widths only). */
function useCardSwipe(prevHref: string | null, nextHref: string | null) {
  const navigate = useNavigate();
  const start = useRef<{ x: number; y: number; id: number; horizontal: boolean | null } | null>(null);
  const [dx, setDx] = useState(0);
  const phone = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 599px)').matches;

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (!phone() || event.button !== 0 || (event.target as HTMLElement).closest('button, a, [role="listbox"]')) return;
    start.current = { x: event.clientX, y: event.clientY, id: event.pointerId, horizontal: null };
  }
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const s = start.current;
    if (s?.id !== event.pointerId) return;
    const mx = event.clientX - s.x;
    const my = event.clientY - s.y;
    if (s.horizontal === null && Math.hypot(mx, my) > 8) {
      s.horizontal = Math.abs(mx) > Math.abs(my);
      if (s.horizontal) event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!s.horizontal) return;
    // Rubber-band where there is no day to go to.
    const blocked = (mx > 0 && !prevHref) || (mx < 0 && !nextHref);
    setDx(blocked ? mx / 4 : mx);
  }
  function onPointerUp(event: PointerEvent<HTMLElement>) {
    const s = start.current;
    if (s?.id !== event.pointerId) return;
    start.current = null;
    const mx = event.clientX - s.x;
    setDx(0);
    if (!s.horizontal) return;
    if (mx > 60 && prevHref) navigate(prevHref, { preventScrollReset: true });
    else if (mx < -60 && nextHref) navigate(nextHref, { preventScrollReset: true });
  }

  return {
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    style: dx ? { transform: `translateX(${dx}px)`, transition: 'none' } : undefined,
  };
}
