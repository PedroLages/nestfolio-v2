import { Fragment, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router';
import { useBalanceText, useBalancesHidden } from '../review/display.tsx';
import { HoldingChip } from '../today/HoldingChip.tsx';
import type { HoldingRow, HoldingsSortKey, HoldingsView } from './holdings-view.server.ts';
import './holdings.css';

type Kind = 'all' | 'stock' | 'etf';
const KINDS: [Kind, string][] = [
  ['all', 'All'],
  ['stock', 'Stocks'],
  ['etf', 'ETFs'],
];

/** Holdings as drawn on the v4 Holdings board. Renders server strings only. */
export function HoldingsPage({ view }: { view: HoldingsView }) {
  const balance = useBalanceText();
  const hidden = useBalancesHidden();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const [kind, setKind] = useState<Kind>('all');
  const [q, setQ] = useState(() => params.get('q') ?? '');
  const [sort, setSort] = useState<{ key: HoldingsSortKey; dir: 1 | -1 }>({ key: 'value', dir: -1 });
  const [open, setOpen] = useState<string | null>(null);
  const [more, setMore] = useState(false);
  const [highlight, setHighlight] = useState<string | null>(null);
  const jump = useRef<string | null>(null);

  const scopeHref = (slug: string) => {
    const next = new URLSearchParams(location.search);
    next.set('accounts', slug);
    next.delete('q');
    return `${location.pathname}?${next}`;
  };
  const query = q.trim().toLowerCase();
  const shown = view.rows
    .filter((r) => (kind === 'all' || r.kind === kind) && (!query || r.search.includes(query)))
    .sort((a, b) => (a.rank[sort.key] - b.rank[sort.key]) * sort.dir);
  const cashShown = view.cash && kind === 'all' && (!query || view.cash.search.includes(query));
  const filtered = Boolean(query) || kind !== 'all';
  const footer = query ? null : view.footers[kind];

  useEffect(() => {
    const target = jump.current;
    if (!target) return;
    jump.current = null;
    const row = document.getElementById('row-' + target);
    if (!row) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    row.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
    row.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus({ preventScroll: true });
  });

  function jumpTo(id: string) {
    if (id === 'MORE') {
      setMore((m) => !m);
      return;
    }
    jump.current = id;
    setKind('all');
    setQ('');
    setHighlight(id);
    setOpen(id === 'EUR' ? null : id);
  }
  function onKindKey(event: KeyboardEvent<HTMLDivElement>) {
    const i = KINDS.findIndex(([k]) => k === kind);
    const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: KINDS.length - 1 }[event.key];
    if (j === undefined) return;
    event.preventDefault();
    const next = KINDS[(j + KINDS.length) % KINDS.length][0];
    setKind(next);
    document.getElementById('kind-' + next)?.focus();
  }

  return (
    <div className="holdings">
      <div className="holdings__head">
        <div className="holdings__title">
          <p className="holdings__eyebrow">Holdings · {view.scopeName}</p>
          <h1 className="num holdings__total">{balance(view.total)}</h1>
          <p className="num holdings__sub">
            {view.subtitle.count} · closing prices <b>{view.subtitle.day}</b>
            {view.subtitle.fx && ` · ${view.subtitle.fx}`}
          </p>
          {view.coverage && (
            <p className="num holdings__coverage" role="note">
              <b>{view.coverage.across}</b> · {view.coverage.waiting}
            </p>
          )}
        </div>
        <nav aria-label="Accounts" className="holdings__scopes">
          {view.scopes.map((s) => (
            <Link key={s.slug} to={scopeHref(s.slug)} aria-current={s.selected ? 'true' : undefined} preventScrollReset>
              <span aria-hidden="true" className="holdings__tile">{s.mono}</span>
              <span>{s.label}</span>
            </Link>
          ))}
        </nav>
      </div>

      <section aria-label="Summary" className="holdings__cards">
        {view.cards.map((c) => (
          <div key={c.label} className="hcard">
            <p className="hcard__label">{c.label}</p>
            <p className="num hcard__value" data-tone={c.tone}>{balance(c.value)}</p>
            <p className="num hcard__note">{balance(c.note)}</p>
          </div>
        ))}
      </section>

      {view.allocationWaiting && (
        <section aria-labelledby="mix-h" className="card mix">
          <h2 id="mix-h">Where your money sits</h2>
          <p className="mix__note">{view.allocationWaiting}</p>
        </section>
      )}
      {view.allocation && (
        <section aria-labelledby="mix-h" className="card mix">
          <div className="mix__head">
            <h2 id="mix-h">Where your money sits</h2>
            <p className="num">Share of {balance(view.total)} · Select a holding to jump to it below</p>
          </div>
          <div className="mix__bar-wrap">
            <div role="group" aria-label={balance(view.allocation.aria)} className="mix__bar">
              {view.allocation.segments.map((s) => (
                <button
                  key={s.key}
                  type="button"
                  className={'mix__seg' + (s.labelSize ? ' lab-b' + s.labelSize : '')}
                  data-rank={s.rank}
                  data-on={highlight === s.key || (s.key === 'MORE' && more)}
                  style={{ flexGrow: s.flex }}
                  aria-label={s.aria}
                  aria-expanded={s.key === 'MORE' ? more : undefined}
                  aria-controls={s.key === 'MORE' && more ? 'mix-more' : undefined}
                  onClick={() => jumpTo(s.key)}
                  onMouseEnter={() => setHighlight(s.key)}
                  onMouseLeave={() => setHighlight(null)}
                >
                  {s.labelSize && (
                    <span aria-hidden="true" className="mix__lab num">
                      {s.label} <span>{s.pct}</span>
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div aria-hidden="true" className="num mix__bracket">
              <span style={{ width: `calc((100% - ${view.allocation.gaps}px) * ${view.allocation.topFraction} + 4px)` }} />
              <p>
                <b>Top {view.allocation.topCount}</b> · {view.allocation.topPct}
              </p>
            </div>
          </div>
          <div role="group" aria-label="Legend" className="num mix__legend">
            {view.allocation.segments.map((s) => (
              <button
                key={s.key}
                type="button"
                className="mix__lg"
                data-on={highlight === s.key}
                aria-label={s.aria}
                aria-expanded={s.key === 'MORE' ? more : undefined}
                onClick={() => jumpTo(s.key)}
                onMouseEnter={() => setHighlight(s.key)}
                onMouseLeave={() => setHighlight(null)}
              >
                <span aria-hidden="true" className="mix__sw" data-rank={s.rank} />
                <b>{s.label}</b>
                <span>{s.pct}</span>
                {s.key === 'MORE' && (
                  <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="chev" data-open={more}>
                    <path d="m3 4.5 3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
            ))}
          </div>
          {more && (
            <div id="mix-more" role="group" aria-label={`${view.allocation.more.length} more holdings`} className="num mix__more">
              {view.allocation.more.map((m) => (
                <button key={m.id} type="button" className="mix__lg" onClick={() => jumpTo(m.id)}>
                  <b>{m.symbol}</b>
                  <span>{m.pct}</span>
                </button>
              ))}
            </div>
          )}
          {view.allocation.negativeCash && <p className="num mix__note">{balance(view.allocation.negativeCash)}</p>}
          <div className="num mix__facts">
            {view.allocation.facts.map((f) => (
              <div key={f.text}>
                <p className="mix__fact-n">{f.figure}</p>
                <p className="mix__fact-l">{balance(f.text)}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="list-h" className="card positions">
        <div className="positions__head">
          <h2 id="list-h">Positions</h2>
          <div className="positions__tools">
            <div role="radiogroup" aria-label="Show" className="segmented segmented--soft" onKeyDown={onKindKey}>
              {KINDS.map(([k, label]) => (
                <button key={k} id={'kind-' + k} type="button" role="radio" aria-checked={kind === k} tabIndex={kind === k ? 0 : -1} onClick={() => setKind(k)}>
                  {label}
                </button>
              ))}
            </div>
            <label className="positions__search">
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="m10.5 10.5 3 3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span className="visually-hidden">Search holdings</span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or ticker" />
            </label>
          </div>
        </div>

        <div role="table" aria-label="Positions" aria-rowcount={shown.length + (cashShown ? 1 : 0) + 2}>
          <div role="rowgroup">
            <div role="row" className="hrow hrow--head">
              {view.columns.map((c) => {
                const on = sort.key === c.key;
                return (
                  <span key={c.key} role="columnheader" aria-sort={on ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'} className={c.cls}>
                    <button
                      type="button"
                      className="hrow__sort"
                      data-on={on}
                      onClick={() => setSort({ key: c.key, dir: on ? (-sort.dir as 1 | -1) : c.key === 'name' ? 1 : -1 })}
                    >
                      {c.label}
                      <span aria-hidden="true">{on ? (sort.dir > 0 ? '↑' : '↓') : ''}</span>
                    </button>
                  </span>
                );
              })}
            </div>
          </div>
          <div role="rowgroup">
            {shown.map((row) => (
              <Fragment key={row.id}>
                <Row row={row} open={open === row.id} lit={highlight === row.id || (highlight === 'MORE' && view.allocation?.more.some((m) => m.id === row.id))} onToggle={() => setOpen(open === row.id ? null : row.id)} />
                {open === row.id && row.panel && <Panel row={row} hidden={hidden} costBasis={view.costBasis} />}
              </Fragment>
            ))}
            {cashShown && view.cash && <Row row={view.cash} open={false} lit={highlight === 'EUR'} onToggle={() => {}} />}
            {!shown.length && !cashShown && (
              <div role="row">
                <p role="cell" className="positions__none">
                  Nothing matches “{q}”. Search by ticker (NVDA) or name (Nvidia).
                </p>
              </div>
            )}
          </div>
          <div role="rowgroup">
            <div role="row" className="hrow hrow--foot num">
              <span role="cell" className="c-hold">{filtered ? (footer ? 'Shown' : `${shown.length + (cashShown ? 1 : 0)} shown`) : (footer?.label ?? 'Total')}</span>
              <span role="cell" className="c-qty" />
              <span role="cell" className="c-price" />
              <span role="cell" className="c-value">{footer ? balance(footer.value) : ''}</span>
              <span role="cell" className="c-weight">{footer?.weight ?? ''}</span>
              <span role="cell" className="c-day" data-tone={footer?.dayTone}>{footer ? balance(footer.day) : ''}</span>
              <span role="cell" className="c-since" data-tone={footer?.sinceTone}>{footer ? balance(footer.since) : ''}</span>
            </div>
          </div>
        </div>
      </section>

      <footer className="num holdings__foot">
        {view.sources.map((s) => (
          <span key={s.mono}>
            <b>{s.mono}</b> {s.name} · {s.source}
          </span>
        ))}
        <span>{view.note}</span>
      </footer>
    </div>
  );
}

function Row({ row, open, lit, onToggle }: { row: HoldingRow; open: boolean; lit?: boolean; onToggle: () => void }) {
  const balance = useBalanceText();
  return (
    <div role="row" id={'row-' + row.id} className="hrow num" data-lit={lit}>
      <span role="cell" className="c-hold">
        <button
          type="button"
          className="hrow__hold"
          aria-expanded={row.isCash ? undefined : open}
          aria-controls={row.isCash ? undefined : 'panel-' + row.id}
          disabled={row.isCash}
          onClick={onToggle}
        >
          <span aria-hidden="true" className="hrow__chev">
            {!row.isCash && (
              <svg width="12" height="12" viewBox="0 0 12 12" data-open={open}>
                <path d="m4.5 3 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
          <HoldingChip mark={row} size={32} />
          <span className="hrow__names">
            <span className="hrow__line">
              <b className="hrow__ticker">{row.symbol}</b>
              {row.kind === 'etf' && !row.isCash && <span className="hrow__badge hrow__etf">ETF</span>}
              <span aria-hidden="true" className="hrow__tiles">
                {row.tiles.map((t) => (
                  <span key={t.mono} className="hrow__badge" title={t.name}>
                    {t.mono}
                  </span>
                ))}
              </span>
            </span>
            <span className="hrow__name">{row.name}</span>
          </span>
        </button>
      </span>
      <span role="cell" className="c-qty">{row.qty}</span>
      <span role="cell" className="c-price">
        <span>{row.price}</span>
        <small data-tone={row.priceTone}>{row.priceMove}</small>
      </span>
      <span role="cell" className="c-value">
        <span>{balance(row.value)}</span>
        {row.valueSub && <small>{row.valueSub}</small>}
      </span>
      <span role="cell" className="c-weight">
        {row.weight !== '—' && (
          <span aria-hidden="true" className="hrow__wbar">
            <span style={{ width: row.weightBar + '%' }} />
          </span>
        )}
        <span>{row.weight}</span>
      </span>
      <span role="cell" className="c-day" data-tone={row.dayTone}>{balance(row.day)}</span>
      <span role="cell" className="c-since">
        <span data-tone={row.sinceTone}>{balance(row.since)}</span>
        <small>{row.sinceSub}</small>
      </span>
    </div>
  );
}

function Panel({ row, hidden, costBasis }: { row: HoldingRow; hidden: boolean; costBasis: string }) {
  const balance = useBalanceText();
  const p = row.panel!;
  return (
    <div id={'panel-' + row.id} role="region" aria-label={p.label} className="hpanel pop">
      <div className="hpanel__col">
        <p className="hpanel__k">Held in</p>
        {p.heldIn.map((a) => (
          <div key={a.mono} className="num hpanel__acct">
            <span aria-hidden="true" className="hrow__badge hrow__badge--solid">{a.mono}</span>
            <span className="hpanel__fill">
              {a.name} <span>· {a.qty}</span>
            </span>
            <b>{balance(a.value)}</b>
          </div>
        ))}
        {p.contribution && <p className="num hpanel__line">{balance(p.contribution)}</p>}
        {p.formula && <p className="num hpanel__line">{hidden ? p.formulaHidden : p.formula}</p>}
        <p className="hpanel__muted">{p.listing}</p>
      </div>
      <div className="hpanel__col">
        <p className="hpanel__k">Evidence</p>
        {p.missing && (
          <p className="hpanel__missing" role="note">
            {p.missing}
          </p>
        )}
        <ul className="hpanel__evidence">
          {p.evidence.map((e) => (
            <li key={e} className="num">{e}</li>
          ))}
        </ul>
        {p.spark && (
          <>
            <p className="hpanel__k">Closing price · the closes on record</p>
            <svg viewBox="0 0 240 64" width="100%" height="64" role="img" aria-label={p.spark.aria} className="hpanel__spark">
              <polyline points={p.spark.points} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
              {p.spark.dots.map((d) => (
                <circle key={d.label} cx={d.x} cy={d.y} r="3.5" strokeWidth="1.6" />
              ))}
            </svg>
            <div className="num hpanel__dots">
              {p.spark.dots.map((d) => (
                <span key={d.label}>
                  {d.label} <b>{d.price}</b>
                </span>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="hpanel__col">
        <p className="hpanel__k">Total return</p>
        <p className="hpanel__muted">{costBasis}</p>
      </div>
    </div>
  );
}
