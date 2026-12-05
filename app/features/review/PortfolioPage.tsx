import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import type { reviewPage } from './review-page.server.ts';
import { useBalanceText } from './display.tsx';
import { TodayPage } from '../today/TodayPage.tsx';

type View = Awaited<ReturnType<typeof reviewPage>>;
type Position = View['portfolio']['positions'][number];
export function PortfolioPage({ view }: { view: View }) {
  const { portfolio: p, selection, detail } = view;
  const balance = useBalanceText();
  const loc = useLocation();
  const nav = useNavigate();
  const page = loc.pathname.split('/').at(-1);
  const [expanded, setExpanded] = useState(false);
  const [showOther, setShowOther] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [order, setOrder] = useState<{ field: keyof Position; desc: boolean }>({
    field: 'value',
    desc: true,
  });
  const modal = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const query = new URLSearchParams({ day: selection.day, accounts: selection.scope });
  const link = (target: string) => loc.pathname.replace(/[^/]+$/, target) + '?' + query;
  const evidence = (id: string) => '?' + new URLSearchParams({ ...Object.fromEntries(query), holding: id });
  useEffect(() => {
    if (detail && !modal.current?.open) modal.current?.showModal();
    else if (!detail && modal.current?.open) {
      modal.current.close();
      opener.current?.focus();
    }
  }, [detail]);
  function closeDetail() {
    if (loc.state?.fromHolding) nav(-1);
    else nav({ pathname: loc.pathname, search: query.toString() }, { replace: true });
  }
  function selectGroup(ids: string[]) {
    if (!ids.length) {
      nav(link('accounts'));
      return;
    }
    if (ids.length > 1) {
      setShowOther((value) => !value);
      return;
    }
    opener.current = document.activeElement as HTMLElement;
    setSearch('');
    setFilter('All');
    nav(evidence(ids[0]), { state: { fromHolding: true } });
  }
  function mark(row: Position) {
    return row.logo ? (
      <img alt="" src={'/holding-logos/' + row.logo} width="28" height="28" />
    ) : (
      <span className="monogram" aria-hidden="true">
        {row.symbol.slice(0, 2)}
      </span>
    );
  }
  function holding(row: Position) {
    return (
      <Link
        to={evidence(row.id)}
        state={{ fromHolding: true }}
        onClick={(e) => {
          opener.current = e.currentTarget;
        }}
      >
        {mark(row)} {row.name} <small>{row.symbol}</small>
      </Link>
    );
  }
  function metric(label: string, value: string) {
    return (
      <div key={label} className="review-metric">
        <small>{label}</small>
        <strong>{balance(value)}</strong>
      </div>
    );
  }
  const ranks = p.positions.filter((row) => row.gain !== '—');
  const sortValue = (row: Position) => {
    const value = String(row[order.field] ?? '');
    return ['value', 'gain', 'weight', 'quantity', 'since', 'dayMove', 'price'].includes(order.field)
      ? Number(value.replace('−', '-').replace(/[^\d.-]/g, ''))
      : value;
  };
  const sorted = p.positions
    .filter(
      (row) =>
        (filter === 'All' || row.kind === filter) &&
        (row.name + ' ' + row.symbol).toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) => {
      const x = sortValue(a),
        y = sortValue(b);
      return (x < y ? -1 : x > y ? 1 : 0) * (order.desc ? -1 : 1);
    });
  return (
    <>
      {page === 'today' && (
        <>
          <div className="today-pair">
            <TodayPage view={view.today} />
            <aside className="review-card coverage-check">
              <h2>What today’s numbers rest on</h2>
              <p>
                {selection.day} · {view.today.badge}
              </p>
              <dl className="evidence-list">
                <dt>Opening and closing positions</dt>
                <dd>
                  {p.positions.length} holdings across {p.accounts.length} selected accounts
                </dd>
                <dt>Prices and exchange rates</dt>
                <dd>{p.reasons.length ? p.reasons.join('; ') : 'Dated closing evidence is available.'}</dd>
                <dt>External cash flows</dt>
                <dd>
                  {view.today.hero.kind === 'result'
                    ? balance(view.today.hero.equation?.[1].value ?? 'See coverage')
                    : 'Gain awaits supporting evidence.'}
                </dd>
              </dl>
              {p.accounts.map((a) => (
                <div className="ledger-row" key={a.slug}>
                  <span>{a.name}</span>
                  <small>
                    {a.confirmed && a.confirmed >= selection.day
                      ? 'Confirmed through ' + selection.day
                      : 'Last confirmed ' + (a.confirmed ?? '—')}
                  </small>
                </div>
              ))}
              <Link to={link('accounts')}>Account sources</Link>
            </aside>
          </div>
          {p.reasons.length > 0 && (
            <aside className="review-card">
              <h2>Coverage</h2>
              {p.reasons.map((reason) => (
                <p key={reason}>{reason}</p>
              ))}
              <Link to={link('accounts')}>Open source evidence</Link>
            </aside>
          )}
          <section className="review-card">
            <h2>What moved</h2>
            {(expanded ? ranks : ranks.slice(0, 4)).map((row) => (
              <div className="ledger-row" key={row.id}>
                {holding(row)}
                <strong>{balance(row.gain)}</strong>
              </div>
            ))}
            {ranks.length > 4 && (
              <button aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
                {expanded
                  ? 'Show fewer holdings'
                  : `${ranks.length - 4} more holdings · ${balance(p.remainder)}`}
              </button>
            )}
          </section>
          <div className="today-pair">
            <section className="review-card">
              <h2>Value against money invested</h2>
              <p>
                {p.first} – {p.day} · {balance(p.market)} market result · {p.periodReturn}
              </p>
              <svg
                viewBox="0 0 600 130"
                className="value-chart"
                role="img"
                aria-label="Closing value and money invested over completed reporting days"
              >
                <path d={p.chart.principal} className="invested-line" />
                <path d={p.chart.value} className="value-line" />
              </svg>
              <p>Closing value · Money invested</p>
            </section>
            <section className="review-card">
              <h2>Accounts</h2>
              {p.accounts.map((a) => (
                <div className="ledger-row" key={a.slug}>
                  <Link
                    to={
                      loc.pathname.replace(/today$/, 'accounts') +
                      '?' +
                      new URLSearchParams({ day: selection.day, accounts: a.slug })
                    }
                  >
                    {a.name}
                  </Link>
                  <span>
                    {balance(a.value)} · {balance(a.day)}
                  </span>
                </div>
              ))}
            </section>
          </div>
        </>
      )}
      {page === 'holdings' && (
        <>
          <section className="page-intro">
            <h1>Holdings</h1>
            <strong className="page-total">{balance(p.closing)}</strong>
            <p>
              {p.positions.length} positions and cash · Closing prices {selection.day}
            </p>
            <div className="metric-grid">
              {metric('Invested', p.invested)}
              {metric('Cash', p.cash)}
              {metric('Day result', p.gain + ' · ' + p.dayReturn)}
              {metric('Since ' + p.first, p.market + ' · ' + p.periodReturn)}
            </div>
          </section>
          <section className="review-card">
            <h2>Where your money sits</h2>
            {p.allocation ? (
              <>
                <div className="allocation-segments" aria-label="Portfolio allocation">
                  {p.allocation.groups.map((g, index) => (
                    <button
                      key={g.label}
                      data-rank={index}
                      data-cash={g.label === 'Cash'}
                      style={{ flexGrow: parseFloat(g.weight) }}
                      aria-label={g.label + ', ' + g.weight + ', ' + balance(g.value)}
                      onClick={() => selectGroup(g.ids)}
                    >
                      {parseFloat(g.weight) >= 12 ? g.label + ' ' + g.weight : ''}
                    </button>
                  ))}
                </div>
                {p.allocation.concentration && (
                  <p>
                    Top {p.allocation.count} · {p.allocation.concentration}
                  </p>
                )}
                <div className="allocation-legend">
                  {p.allocation.groups.map((g, index) => (
                    <button key={g.label} onClick={() => selectGroup(g.ids)}>
                      <i data-rank={index} data-cash={g.label === 'Cash'} /> {g.label} {g.weight}
                    </button>
                  ))}
                </div>
                {showOther && (
                  <ul>
                    {p.allocation.groups
                      .find((g) => g.ids.length > 1)
                      ?.ids.map((id) => (
                        <li key={id}>{holding(p.positions.find((row) => row.id === id)!)}</li>
                      ))}
                  </ul>
                )}
                {p.allocation.negativeCash && (
                  <p>Cash is negative. Holdings add up to {p.allocation.negativeCash} of closing value.</p>
                )}
                <p>
                  {p.allocation.usd} priced in US dollars. A 1% move in USD/EUR is approximately{' '}
                  {balance(p.allocation.sensitivity)}.
                </p>
              </>
            ) : (
              <p>Allocation needs complete closing values.</p>
            )}
          </section>
          <section className="review-card">
            <h2>Positions</h2>
            <div className="review-filters">
              <label>
                Search holdings <input value={search} onChange={(e) => setSearch(e.target.value)} />
              </label>
              <label>
                Type{' '}
                <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                  <option>All</option>
                  <option value="stock">Stocks</option>
                  <option value="etf">ETFs</option>
                </select>
              </label>
            </div>
            <table>
              <thead>
                <tr>
                  {(
                    [
                      ['name', 'Holding'],
                      ['quantity', 'Quantity'],
                      ['price', 'Price'],
                      ['dayMove', 'Day move'],
                      ['value', 'Value'],
                      ['weight', 'Weight'],
                      ['gain', 'Day result'],
                      ['since', 'Since tracking'],
                    ] as const
                  ).map(([field, label]) => (
                    <th
                      key={field}
                      className={['name', 'value', 'gain'].includes(field) ? '' : 'wide'}
                      aria-sort={order.field === field ? (order.desc ? 'descending' : 'ascending') : 'none'}
                    >
                      <button
                        onClick={() =>
                          setOrder({ field, desc: order.field === field ? !order.desc : field !== 'name' })
                        }
                      >
                        {label}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((row) => (
                  <tr key={row.id}>
                    <td>{holding(row)}</td>
                    {(['quantity', 'price', 'dayMove', 'value', 'weight', 'gain', 'since'] as const).map(
                      (k) => (
                        <td className={k === 'value' || k === 'gain' ? '' : 'wide'} key={k}>
                          {balance(row[k])}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {!sorted.length && <p>No matching holdings.</p>}
          </section>
        </>
      )}
      {page === 'activity' && (
        <>
          <section className="page-intro">
            <h1>Activity</h1>
            <p>
              {p.first} – {p.day}
            </p>
            <h2 className="page-story">
              {balance(
                (p.moved.startsWith('−') ? 'You withdrew ' : 'You added ') +
                  p.moved.replace(/^[+−]/, '') +
                  '. The market ' +
                  (p.market.startsWith('−') ? 'lost ' : 'added ') +
                  p.market.replace(/^[+−]/, '') +
                  '.',
              )}
            </h2>
            <p>{balance(p.opening + ' → ' + p.closing)}</p>
          </section>
          <section className="review-card">
            <h2>Where the change came from</h2>
            <div className="activity-bridge">
              {p.bridge.map((row) => (
                <div className="bridge-row" key={row.day}>
                  <span>{row.day}</span>
                  <div className="bridge-axis">
                    {row.segments.map((seg) => (
                      <i key={seg.role} data-role={seg.role} style={{ left: seg.left, width: seg.width }} />
                    ))}
                  </div>
                  <b>
                    {balance(row.moved)} · {balance(row.market)}
                  </b>
                </div>
              ))}
            </div>
            <p>Money moved · Market gain ▲ · Market loss ▼</p>
          </section>
          <section className="review-card">
            <h2>Everything that happened</h2>
            <label>
              Show{' '}
              <select value={filter} onChange={(e) => setFilter(e.target.value)}>
                {['All', 'Money moved', 'Day results'].map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
            {p.activity
              .filter((row) => filter === 'All' || row.type === filter)
              .map((row) =>
                row.pending ? (
                  <p key={row.id}>{row.date} · Gain pending</p>
                ) : (
                  <details key={row.id} id={'event-' + row.id}>
                    <summary>
                      {row.date} · {row.label} <b>{balance(row.value)}</b>
                    </summary>
                    <p>
                      {row.account} · {row.source} · {row.reference}
                    </p>
                    <p>
                      {row.treatment} · {balance(row.cash)} · {balance(row.equation)}
                    </p>
                    {row.type === 'Money moved' && !loc.pathname.startsWith('/sample/') && (
                      <Link to={'/activity/' + row.id + '/classify?' + query}>
                        Review classification and revisions
                      </Link>
                    )}
                    {view.receipts[row.id] && (
                      <Link to={'/add-account?receipt=' + view.receipts[row.id]}>Import receipt</Link>
                    )}
                  </details>
                ),
              )}
          </section>
        </>
      )}
      {page === 'accounts' && (
        <>
          <section className="statement account-hero">
            <h1>Accounts</h1>
            <p>{p.day}</p>
            <h2>
              {balance(p.closing)} in {p.accounts.length} {p.accounts.length === 1 ? 'account' : 'accounts'}
            </h2>
            <aside className="needs-you">
              <h3>Needs you</h3>
              {p.reasons.length ? (
                p.reasons.map((reason) => <p key={reason}>{reason}</p>)
              ) : (
                <p>Nothing to resolve.</p>
              )}
            </aside>
            <div className="account-split" aria-label="Account share of closing value">
              {p.accounts.map((a) => (
                <span key={a.slug} title={a.name + ' ' + a.share} style={{ width: a.share }} />
              ))}
            </div>
          </section>
          <div className="account-cards">
            {p.accounts.map((a) => (
              <section className="review-card" key={a.slug}>
                <h2>{a.name}</h2>
                <p>
                  {a.source} · Confirmed through {a.confirmed ?? 'awaiting first data'}
                </p>
                {a.confirmed && a.confirmed < p.day && <p>Last confirmed close · {balance(a.lastValue)}</p>}
                <div className="metric-grid">
                  {metric('Closing value', a.value)}
                  {metric('Day result', a.day + ' · ' + a.dayReturn)}
                  {metric('Holdings', a.holdings)}
                  {metric('Cash', a.cash)}
                </div>
                <details>
                  <summary>Source and evidence</summary>
                  <p>
                    {balance(a.opening + ' + ' + a.moved + ' moved + ' + a.market + ' market = ' + a.value)}
                  </p>
                  {a.cashCloses.map((c) => (
                    <p key={c.date + c.currency}>
                      {c.date} · Closing cash · {balance(c.value)}
                    </p>
                  ))}
                  {a.references.map((r) => (
                    <p key={r.id}>
                      {r.date} · {r.reference} · {balance(r.value)}
                    </p>
                  ))}
                </details>
              </section>
            ))}
          </div>
          <section className="review-card">
            <h2>Side by side</h2>
            <table>
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Transfers</th>
                  <th>Money moved</th>
                  <th>Market</th>
                </tr>
              </thead>
              <tbody>
                {p.accounts.map((a) => (
                  <tr key={a.slug}>
                    <td>{a.name}</td>
                    <td>{balance(a.transfers)}</td>
                    <td>{balance(a.moved)}</td>
                    <td>{balance(a.market)}</td>
                  </tr>
                ))}
                <tr>
                  <th>Total</th>
                  <td>{balance(p.transferTotal)}</td>
                  <td>{balance(p.moved)}</td>
                  <td>{balance(p.market)}</td>
                </tr>
              </tbody>
            </table>
          </section>
        </>
      )}
      <dialog
        ref={modal}
        aria-label="Holding evidence"
        onCancel={(e) => {
          e.preventDefault();
          closeDetail();
        }}
      >
        {detail && (
          <>
            <h2>{detail.name}</h2>
            <p>
              {detail.listing} · {p.day}
            </p>
            <h3>Price and FX evidence</h3>
            <p>
              Price · {detail.price} · {detail.priceSource} {detail.priceDate}
            </p>
            <p>
              {detail.currency}/EUR · {detail.fx} · {detail.fxSource} {detail.fxDate}
            </p>
            <p>
              {detail.quantity} units · {balance(detail.value)}
            </p>
            {detail.accounts.map((a) => (
              <p key={a.name}>
                {a.name} · {a.quantity} units · {balance(a.gain)}
              </p>
            ))}
            <h3>Recent closes</h3>
            {detail.recent.map((r) => (
              <p key={r.day}>
                {r.day} · {r.price}
              </p>
            ))}
            <p>Cost basis has not been recorded.</p>
            <button onClick={closeDetail}>Back to review</button>
          </>
        )}
      </dialog>
    </>
  );
}
