import { useState, type KeyboardEvent, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router';
import { useBalanceText, useBalancesHidden } from '../review/display.tsx';
import type { ActivityItem, ActivityView, Icon } from './activity-view.server.ts';
import './activity.css';

type Kind = 'all' | 'cash' | 'result';

const ICONS: Record<Icon, ReactNode> = {
  in: <path d="M9 2.5v8.5M5.5 7.5 9 11l3.5-3.5M3 12.5v1.8c0 .7.5 1.2 1.2 1.2h9.6c.7 0 1.2-.5 1.2-1.2v-1.8" />,
  out: <path d="M9 11.5V3M5.5 6.5 9 3l3.5 3.5M3 12.5v1.8c0 .7.5 1.2 1.2 1.2h9.6c.7 0 1.2-.5 1.2-1.2v-1.8" />,
  transfer: <path d="M3 6h11.5M11.5 3l3 3-3 3M15 12H3.5M6.5 9l-3 3 3 3" />,
  result: <path d="M2.5 13.5 6.5 9l3 2.5 6-6.5M11.5 5h4v4" />,
  base: <path d="M4 16V2.5M4 3h9l-2 3 2 3H4" />,
  pending: (
    <>
      <circle cx="9" cy="9" r="6.5" />
      <path d="M9 5.5V9l2.5 1.5" />
    </>
  ),
  trade: (
    <>
      <path d="M3 9.5 8.5 4H14v5.5L8.5 15 3 9.5Z" />
      <circle cx="11.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
};

/** Activity as drawn on the v4 Activity board. Renders server strings only. */
export function ActivityPage({ view }: { view: ActivityView }) {
  const balance = useBalanceText();
  const hidden = useBalancesHidden();
  const location = useLocation();
  const [kind, setKind] = useState<Kind>('all');
  const firstResult = view.ledger.flatMap((d) => d.items).find((i) => i.id.startsWith('result-'));
  const [open, setOpen] = useState<string | null>(firstResult?.id ?? null);

  const scopeHref = (slug: string) => {
    const next = new URLSearchParams(location.search);
    next.set('accounts', slug);
    return `${location.pathname}?${next}`;
  };
  function pick(next: Kind) {
    setKind(next);
    setOpen(null);
  }
  function onKindKey(event: KeyboardEvent<HTMLDivElement>) {
    const keys = view.kinds.map((k) => k.key as Kind);
    const i = keys.indexOf(kind);
    const j = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: keys.length - 1 }[event.key];
    if (j === undefined) return;
    event.preventDefault();
    const next = keys[(j + keys.length) % keys.length];
    pick(next);
    document.getElementById('kind-' + next)?.focus();
  }
  const days = view.ledger
    .map((d) => ({ ...d, items: d.items.filter((i) => kind === 'all' || i.kind === kind) }))
    .filter((d) => d.items.length);

  return (
    <div className="activity">
      <div className="activity__head">
        <div className="activity__title">
          <p className="activity__eyebrow">{view.eyebrow}</p>
          <h1 className="num activity__hero">
            {view.hero.plainLine ? (
              balance(view.hero.plainLine)
            ) : (
              <>
                {view.hero.movedVerb} <span className="activity__moved">{balance(view.hero.moved)}</span>. The market {view.hero.marketVerb}{' '}
                <span className="nowrap" data-tone={view.hero.marketTone}>
                  {balance(view.hero.market)}
                </span>
                .
              </>
            )}
          </h1>
          <p className="num activity__note">
            {balance(view.heroNote)}
            {view.heroShare && !hidden && ` ${view.heroShare}`}
          </p>
        </div>
        <nav aria-label="Accounts" className="activity__scopes">
          {view.scopes.map((s) => (
            <Link key={s.slug} to={scopeHref(s.slug)} aria-current={s.selected ? 'true' : undefined} preventScrollReset>
              <span aria-hidden="true" className="activity__tile">{s.mono}</span>
              <span>
                {s.short}
                {s.slug === 'all' && <span className="hide-xs"> accounts</span>}
              </span>
            </Link>
          ))}
        </nav>
      </div>

      {view.empty ? (
        <section aria-labelledby="empty-h" className="card activity__empty">
          <span aria-hidden="true" className="activity__empty-icon">
            <svg width="20" height="20" viewBox="0 0 18 18">
              <path d="M3 4.5h12M3 9h12M3 13.5h7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <h2 id="empty-h">No activity yet</h2>
          <p>Connect a broker read-only or import a CSV. Deposits, transfers and trades land here, each counted the same way: money you moved is never a gain.</p>
          <p className="num activity__small">{balance(view.heroNote)}</p>
          <span className="activity__links">
            {view.emptyLinks.map((l) => (
              <Link key={l.label} to={l.href} className="btnlink" data-primary={l.primary}>
                {l.label}
              </Link>
            ))}
          </span>
        </section>
      ) : (
        <>
          <section aria-labelledby="bridge-h" className="card bridge">
            <div className="bridge__head">
              <h2 id="bridge-h">Where the change came from</h2>
              <div aria-hidden="true" className="bridge__legend">
                <span>
                  <i data-role="moved" />
                  Money you moved
                </span>
                <span>
                  <i data-role="gain" />
                  Market gain ▲
                </span>
                <span>
                  <i data-role="loss" />
                  Market loss ▼
                </span>
              </div>
            </div>
            <div role="list" aria-label="Change in value, by day" className="bridge__rows">
              {view.bars.map((b) => (
                <div key={b.label} role="listitem" aria-label={balance(b.aria)} className="num brow" data-total={b.total}>
                  <div className="brow__label">
                    <span>{b.label}</span>
                    <small>{b.sub}</small>
                  </div>
                  <div className="brow__track" aria-hidden="true">
                    <span className="brow__zero" style={{ left: view.zeroAt }} />
                    {b.segs.map((g, i) => (
                      <span key={i} className="brow__seg" data-role={g.role} style={{ left: g.left, width: g.width }} />
                    ))}
                  </div>
                  <div className="brow__figures">
                    <b>{balance(b.net)}</b>
                    <small>
                      <span className="activity__moved">{balance(b.moved)}</span> · <span data-tone={b.marketTone}>{balance(b.market)}</span>
                    </small>
                  </div>
                </div>
              ))}
            </div>
            <p className="num activity__small">{balance(view.bridgeFoot)}</p>
          </section>

          <div className="activity__layout">
            <section aria-labelledby="led-h" className="card ledger">
              <div className="ledger__head">
                <h2 id="led-h">Everything that happened</h2>
                <div role="radiogroup" aria-label="Show" className="segmented segmented--soft ledger__kinds" onKeyDown={onKindKey}>
                  {view.kinds.map((k) => (
                    <button
                      key={k.key}
                      id={'kind-' + k.key}
                      type="button"
                      role="radio"
                      aria-checked={kind === k.key}
                      aria-label={`${k.label}, ${k.count}`}
                      tabIndex={kind === k.key ? 0 : -1}
                      onClick={() => pick(k.key)}
                    >
                      <span className="k-long">{k.label}</span>
                      <span className="k-short" aria-hidden="true">
                        {k.short}
                      </span>
                      <span className="num ledger__count" aria-hidden="true">
                        {k.count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
              <ol className="ledger__days">
                {days.map((d) => (
                  <li key={d.day} className="ledger__day">
                    <div className="ledger__day-head">
                      <h3 className="num">
                        {d.name} <span>· {d.status}</span>
                      </h3>
                      <span className="num ledger__total">{balance(d.total)}</span>
                    </div>
                    <div className="ledger__items">
                      {d.items.map((item) => (
                        <Item key={item.id} item={item} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} />
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
              {!days.length && <p className="ledger__none">{view.noRowsText}</p>}
              <p className="ledger__before">{view.before}</p>
            </section>

            <aside className="activity__side">
              <section aria-labelledby="tot-h" className="card side-card">
                <h2 id="tot-h">{view.totalsTitle}</h2>
                {view.totals.map((t) => (
                  <div key={t.k} className="num totals__row">
                    <span className="totals__k">{t.k}</span>
                    <span className="totals__v" data-tone={t.tone}>
                      {balance(t.v)}
                    </span>
                    <small>{t.note}</small>
                    <small className="totals__side">{balance(t.side)}</small>
                  </div>
                ))}
              </section>

              <section aria-labelledby="cash-h" className="card side-card">
                <h2 id="cash-h">Cash after each close</h2>
                <div role="table" aria-label="Cash after each close" className="num cashgrid" style={{ ['--days' as string]: view.cashDays.length }}>
                  <div role="row" className="cashgrid__head">
                    {view.cashDays.map((d) => (
                      <span key={d} role="columnheader">
                        {d}
                      </span>
                    ))}
                  </div>
                  {view.cashRows.map((row) => (
                    <div key={row.mono} role="row" className="cashgrid__row">
                      <span role="rowheader" className="cashgrid__name">
                        <span aria-hidden="true" className="activity__tile">{row.mono}</span>
                        {row.name}
                      </span>
                      {row.cells.map((c, i) => (
                        <span key={i} role="cell" className="cashgrid__cell">
                          <span>{balance(c.value)}</span>
                          <small className="activity__moved">{c.moved ? balance(c.moved) : ' '}</small>
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
                <p className="activity__small">{balance(view.cashNote)}</p>
              </section>

              <section aria-labelledby="rule-h" className="card side-card">
                <h2 id="rule-h">How Nestfolio counts it</h2>
                <div className="rules">
                  <i aria-hidden="true" data-role="moved" />
                  <span>
                    <b>Money you moved</b> raises or lowers the balance. It's never a gain or a loss.
                  </span>
                  <i aria-hidden="true" data-role="gain" />
                  <span>
                    <b>Market result</b> is what prices and the USD/EUR rate did, and nothing else.
                  </span>
                  <i aria-hidden="true" data-role="internal" />
                  <span>
                    <b>Between your accounts</b> nets to zero when you view all accounts, so it's neither.
                  </span>
                </div>
              </section>
            </aside>
          </div>
        </>
      )}

      <footer className="num activity__foot">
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

function Item({ item, open, onToggle }: { item: ActivityItem; open: boolean; onToggle: () => void }) {
  const balance = useBalanceText();
  const fixed = !item.panel;
  const panelId = 'panel-' + item.id;
  return (
    <div className="litem">
      <button
        type="button"
        className="lbtn num"
        aria-expanded={fixed ? undefined : open}
        aria-controls={fixed || !open ? undefined : panelId}
        disabled={fixed}
        onClick={onToggle}
      >
        <span className="lbtn__chev" aria-hidden="true">
          {!fixed && (
            <svg width="12" height="12" viewBox="0 0 12 12" data-open={open}>
              <path d="m4.5 3 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
        <span aria-hidden="true" className="lbtn__tile" data-look={item.look}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {ICONS[item.icon]}
          </svg>
        </span>
        <span className="lbtn__text">
          <span className="lbtn__line">
            <b>{item.title}</b>
            {item.tag && (
              <span className="ltag ltag--wide" data-look={item.look}>
                {item.tag}
              </span>
            )}
          </span>
          <small>{item.sub}</small>
        </span>
        <span className="lbtn__figures">
          <b data-tone={item.amountTone}>{balance(item.amount)}</b>
          <small data-tone={item.noteTone}>{balance(item.note)}</small>
        </span>
        {item.tag && (
          <span className="ltag ltag--narrow" data-look={item.look}>
            {item.tag}
          </span>
        )}
      </button>
      {open && item.panel && (
        <div id={panelId} role="region" aria-label={item.panel.label} className="num lpanel">
          <dl className="lpanel__facts">
            {item.panel.facts.map((f, i) => (
              <div key={f.k + i}>
                <dt>{f.k}</dt>
                <dd data-tone={f.tone}>{balance(f.v)}</dd>
              </div>
            ))}
          </dl>
          <div className="lpanel__how">
            <p className="lpanel__k">{item.panel.howHead}</p>
            <p className="lpanel__text">{balance(item.panel.how)}</p>
            {item.panel.equation && <p className="lpanel__eq">{balance(item.panel.equation)}</p>}
            {item.panel.movers.length > 0 && (
              <div className="lpanel__movers">
                <p className="lpanel__k">Biggest moves that day</p>
                {item.panel.movers.map((m) => (
                  <div key={m.symbol}>
                    <b className="lpanel__sym">{m.symbol}</b>
                    <span>{m.pct}</span>
                    <b data-tone={m.tone}>{balance(m.value)}</b>
                  </div>
                ))}
              </div>
            )}
            {item.panel.links.length > 0 && (
              <span className="activity__links">
                {item.panel.links.map((l) => (
                  <Link key={l.href + l.label} to={l.href} className="btnlink" data-primary={l.primary}>
                    {l.label}
                    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                      <path d="m4.5 3 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </Link>
                ))}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
