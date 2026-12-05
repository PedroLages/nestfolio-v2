import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useBalanceText } from '../review/display.tsx';
import type { FieldHolding, TodayView } from './today-view.server.ts';
import { HoldingChip } from './HoldingChip.tsx';
import './contribution-field.css';

type Field = NonNullable<TodayView['field']>;
type Geo = { l: number; w: number; h: number; op: number };

/**
 * "What moved" as the v4 ContributionField board draws it: every holding a tile sized by what it
 * added or took away, gains right of the zero line and losses left. Widths and labels come from the
 * server; this component only places them and handles hover, focus, pinning and zoom.
 */
export function ContributionField({ field, compact = false }: { field: Field; compact?: boolean }) {
  const balance = useBalanceText();
  const track = useRef<HTMLDivElement>(null);
  const [tw, setTw] = useState(compact ? 326 : 1168);
  const [view, setView] = useState<'contrib' | 'cause'>('contrib');
  const [active, setActive] = useState<string | null>(null);
  const [pinned, setPinned] = useState<string | null>(null);
  const [zoom, setZoom] = useState<'gain' | 'loss' | null>(null);
  const [entered, setEntered] = useState(false);
  const [fold, setFold] = useState<'pre' | 'open' | 'fold' | 'rest'>('pre');
  const timers = useRef<number[]>([]);
  const folding = useRef(false);
  const reduced = useRef(false);

  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  function replay() {
    if (reduced.current || folding.current) return;
    folding.current = true;
    setFold('open');
    later(() => setFold('fold'), 50);
    later(() => {
      folding.current = false;
      setFold('rest');
    }, 1300);
  }
  useEffect(() => {
    reduced.current = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const observer = new ResizeObserver(([entry]) => {
      const w = Math.round(entry.contentRect.width);
      if (w > 0) setTw(w);
    });
    if (track.current) observer.observe(track.current);
    if (reduced.current) {
      setEntered(true);
      setFold('rest');
    } else {
      later(() => setEntered(true), 80);
      later(replay, 860);
    }
    return () => {
      observer.disconnect();
      timers.current.forEach(clearTimeout);
    };
  }, []);
  useEffect(() => {
    setZoom(null);
    setActive(null);
    setPinned(null);
  }, [field]);

  const groups = field.groups[compact ? 'compact' : 'wide'];
  const trackPx = view === 'cause' ? 148 : 96;
  const geo: Record<string, Geo> = {};
  const groupGeo: Record<'gain' | 'loss', Geo & { items: string[] }> = {
    gain: { l: 50, w: 0, h: 100, op: 0, items: [] },
    loss: { l: 50, w: 0, h: 100, op: 0, items: [] },
  };
  for (const key of ['gain', 'loss'] as const) {
    const items = field.holdings.filter((h) => h.side === key);
    const tail = view === 'contrib' ? groups[key]?.symbols ?? [] : [];
    let cum = 0;
    for (const h of items) {
      const w = view === 'contrib' ? h.width : h.causeWidth;
      geo[h.symbol] = { l: key === 'gain' ? 50 + cum : 50 - cum - w, w, h: view === 'contrib' ? 100 : h.causeHeight, op: tail.includes(h.symbol) ? 0 : 1 };
      cum += w;
    }
    if (tail.length) {
      const w = tail.reduce((s, t) => s + geo[t].w, 0);
      const start = cum - w;
      groupGeo[key] = { l: key === 'gain' ? 50 + start : 50 - start - w, w, h: 100, op: 1, items: tail };
    }
  }
  if (zoom && groups[zoom]) {
    for (const h of field.holdings) geo[h.symbol] = { ...geo[h.symbol], op: 0 };
    groupGeo.gain.op = 0;
    groupGeo.loss.op = 0;
    let cum = 4;
    for (const t of groups[zoom]!.symbols) {
      const w = groups[zoom]!.widths[t];
      geo[t] = { l: cum, w, h: 100, op: 1 };
      cum += w;
    }
  }
  if (!entered) {
    for (const k of Object.keys(geo)) geo[k] = { ...geo[k], l: 50, w: 0 };
    groupGeo.gain = { ...groupGeo.gain, l: 50, w: 0 };
    groupGeo.loss = { ...groupGeo.loss, l: 50, w: 0 };
  }

  const holding = (symbol: string) => field.holdings.find((h) => h.symbol === symbol)!;
  const geoOf = (id: string) => (id.startsWith('g:') ? groupGeo[id.slice(2) as 'gain' | 'loss'] : geo[id]);
  const groupOf = (symbol: string) => (['gain', 'loss'] as const).find((k) => groupGeo[k].op > 0 && groupGeo[k].items.includes(symbol));
  let anchor = active;
  if (anchor && anchor !== 'cancel' && !anchor.startsWith('g:') && geo[anchor]?.op === 0) {
    const k = groupOf(anchor);
    anchor = k ? 'g:' + k : null;
  }
  const order = [
    ...field.holdings.map((h) => ({ id: h.symbol, g: geo[h.symbol] })),
    ...(['gain', 'loss'] as const).map((k) => ({ id: 'g:' + k, g: groupGeo[k] })),
  ]
    .filter((x) => x.g.op > 0 && x.g.w > 0)
    .sort((a, b) => a.g.l - b.g.l)
    .map((x) => x.id);
  const firstGain = field.holdings.find((h) => h.side === 'gain')?.symbol;
  const tabId = anchor && order.includes(anchor) ? anchor : view === 'contrib' && firstGain && !zoom ? firstGain : order[0];

  function focusSeg(id: string) {
    track.current?.querySelector<HTMLButtonElement>(`[data-k="${id}"]`)?.focus();
  }
  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    const i = anchor ? order.indexOf(anchor) : -1;
    let next: string | null = null;
    if (event.key === 'ArrowRight') next = order[Math.min(order.length - 1, i < 0 ? 0 : i + 1)];
    else if (event.key === 'ArrowLeft') next = order[Math.max(0, i < 0 ? 0 : i - 1)];
    else if (event.key === 'Home') next = order[0];
    else if (event.key === 'End') next = order.at(-1)!;
    else if (event.key === 'Escape') {
      event.preventDefault();
      if (pinned) setPinned(null);
      else if (zoom) {
        const z = zoom;
        setZoom(null);
        setActive(null);
        later(() => focusSeg('g:' + z), 340);
      }
      return;
    }
    if (next) {
      event.preventDefault();
      setActive(next);
      focusSeg(next);
    }
  }
  const clear = () => setActive(pinned);

  const segment = (id: string) => {
    const isGroup = id.startsWith('g:');
    const g = geoOf(id);
    const key = isGroup ? (id.slice(2) as 'gain' | 'loss') : holding(id).side;
    const group = isGroup ? groups[key] : null;
    const on = anchor === id;
    const label = isGroup ? `+${g.w && group ? group.symbols.length : 0}` : id;
    const line2 = isGroup ? 'more' : view === 'contrib' ? balance(holding(id).amount) : holding(id).move;
    const pxW = (g.w / 100) * tw;
    const pxH = (g.h / 100) * trackPx;
    const tall = pxH >= 40;
    const showT = tall && pxW >= label.length * 7.4 + 20;
    const showA = showT && pxW >= line2.length * 7 + 20 && pxH >= 52;
    const showOut = !tall && g.op > 0 && pxW >= (label.length + line2.length + 1) * 7.2 + 8;
    return (
      <button
        key={id}
        type="button"
        className="cf-seg"
        data-k={id}
        data-side={key}
        data-on={on}
        data-dim={Boolean(anchor && !on && g.op > 0)}
        data-settled={entered}
        tabIndex={id === tabId ? 0 : -1}
        disabled={!(g.op > 0 && g.w > 0)}
        aria-label={isGroup ? balance(group?.aria ?? '') : balance(holding(id).aria)}
        style={{ left: g.l.toFixed(3) + '%', width: g.w.toFixed(3) + '%', height: g.h.toFixed(1) + '%', opacity: g.op > 0 ? (anchor && !on ? 0.38 : 1) : 0 }}
        onMouseEnter={() => setActive(id)}
        onMouseLeave={clear}
        onFocus={() => setActive(id)}
        onBlur={clear}
        onClick={() => {
          if (isGroup) {
            setZoom(key);
            setActive(null);
            setPinned(null);
          } else {
            setPinned((p) => (p === id ? null : id));
            setActive(id);
          }
        }}
      >
        <span className="cf-seg__tile" data-tall={tall}>
          {showT && <span className="cf-seg__t">{label}</span>}
          {showA && <span className="cf-seg__a num">{line2}</span>}
        </span>
        {showOut && (
          <span className="cf-seg__out num">
            <b>{label}</b> {line2}
          </span>
        )}
      </button>
    );
  };

  // Info card above the track
  let card: null | { x: number; mark?: FieldHolding; tk: string; name: string; amt: string; side: 'gain' | 'loss' | 'neutral'; l1: string; l2: string; l3: string; pinned: boolean } = null;
  const smallLoss = field.netIsGain;
  const showFold = view === 'contrib' && !zoom && field.hasOffset;
  if (anchor && entered) {
    if (anchor === 'cancel' && showFold) {
      card = {
        x: smallLoss ? 50 + field.offsetWidth / 2 : 50 - field.offsetWidth / 2,
        tk: 'Offset',
        name: smallLoss ? 'gains offset by losses' : 'losses offset by gains',
        amt: balance(field.offset),
        side: 'neutral',
        l1: balance(field.offsetCard),
        l2: balance(field.offsetNet),
        l3: compact ? 'Tap Net to watch them fold again.' : 'Hover Net to watch them fold again.',
        pinned: false,
      };
    } else if (anchor !== 'cancel') {
      const g = geoOf(anchor);
      if (g && g.op > 0 && g.w > 0) {
        if (anchor.startsWith('g:')) {
          const key = anchor.slice(2) as 'gain' | 'loss';
          const group = groups[key]!;
          card = { x: g.l + g.w / 2, tk: '+' + group.symbols.length, name: `smaller ${key === 'gain' ? 'gains' : 'losses'}`, amt: balance(group.sum), side: key, l1: group.symbols.join(' · '), l2: group.share, l3: 'Click or press Enter to zoom in', pinned: false };
        } else {
          const h = holding(anchor);
          card = { x: g.l + g.w / 2, mark: h, tk: h.symbol, name: h.name, amt: balance(h.amount), side: h.side, l1: h.share, l2: balance(h.open), l3: h.heldIn, pinned: pinned === anchor };
        }
      }
    }
  }
  const clampPx = (pct: number, half: number) => Math.min(Math.max((pct / 100) * tw, half), Math.max(half, tw - half));

  const offsetLeft = smallLoss ? 50 - field.offsetWidth : 50;
  const netLeft = smallLoss ? 50 + field.lossesWidth : 50 - field.lossesWidth;
  const netMid = clampPx(netLeft + field.netWidth / 2, 64);
  const showBr = view === 'contrib' && !zoom && field.netWidth > 0;
  const settledFold = fold !== 'pre' && fold !== 'open';
  const cancelMid = clampPx(smallLoss ? 50 + field.offsetWidth / 2 : 50 - field.offsetWidth / 2, 130);
  const losses = field.holdings.filter((h) => h.side === 'loss');
  const gains = field.holdings.filter((h) => h.side === 'gain');
  const inGroup = (symbol: string) => Boolean(anchor?.startsWith('g:') && groupGeo[anchor.slice(2) as 'gain' | 'loss'].items.includes(symbol));

  const row = (h: FieldHolding) => (
    <button
      key={h.symbol}
      type="button"
      className="cf-row num"
      data-on={anchor === h.symbol || inGroup(h.symbol) || active === h.symbol}
      onMouseEnter={() => setActive(h.symbol)}
      onMouseLeave={clear}
      onFocus={() => setActive(h.symbol)}
      onBlur={clear}
      onClick={() => {
        setPinned((p) => (p === h.symbol ? null : h.symbol));
        setActive(h.symbol);
      }}
    >
      <span className="cf-row__h">
        <HoldingChip mark={h} size={22} />
        <span className="cf-row__t">{h.symbol}</span>
      </span>
      <span className="cf-row__n">{h.name}</span>
      {!compact && <span className="cf-row__m">price {h.move}</span>}
      <b data-side={h.side}>{balance(h.amount)}</b>
    </button>
  );

  return (
    <section aria-labelledby={compact ? 'cf-h-compact' : 'cf-h'} className="cf card" data-compact={compact}>
      <div>
        <h2 id={compact ? 'cf-h-compact' : 'cf-h'}>
          What moved the <span className="num nowrap">{balance(field.net)}</span>
        </h2>
        <p className="cf__sub">
          {view === 'contrib'
            ? 'Every holding, sized by what it added or took away. The hatched strip at the zero line is where gains and losses offset each other as totals; what is left uncovered is the day’s net.'
            : 'Why each holding moved: width is the position at the open, height is the price move, so the area is the contribution.'}
        </p>
      </div>

      <div className="cf__controls">
        <div role="radiogroup" aria-label="Show" className="segmented">
          {(
            [
              ['contrib', 'By contribution'],
              ['cause', 'By cause'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={view === id}
              onClick={() => {
                setView(id);
                setZoom(null);
                setActive(null);
                setPinned(null);
                if (id === 'contrib') later(replay, 340);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="cf__fill" />
        {zoom && groups[zoom] && (
          <>
            <span className="num cf__zoom">{balance(groups[zoom]!.zoom)}</span>
            <button
              type="button"
              className="cf__unzoom"
              onClick={() => {
                const z = zoom;
                setZoom(null);
                setActive(null);
                later(() => focusSeg('g:' + z), 340);
              }}
            >
              <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3.5 5.5 8l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              All holdings
            </button>
          </>
        )}
      </div>

      <div className="cf__plot" data-compact={compact}>
        {compact && view === 'contrib' && !zoom && (
          <div className="num cf__totals" data-on={entered}>
            <div>
              <span>Losses <b data-side="loss">{balance(field.losses)}</b></span>
              <span>Gains <b data-side="gain">{balance(field.gains)}</b></span>
            </div>
            {field.hasOffset && (
              <div className="cf__totals-offset">
                <button type="button" className="num cf__cancel" aria-label={`${balance(field.offsetText)}, not any one holding. What's left uncovered is the day's net.`} data-on={showFold && settledFold} onMouseEnter={() => setActive('cancel')} onMouseLeave={clear} onFocus={() => setActive('cancel')} onBlur={clear} onClick={() => setActive('cancel')}>
                  <span><span aria-hidden="true" className="cf__hatch" />{balance(field.offsetText)}</span>
                </button>
              </div>
            )}
          </div>
        )}
        <div ref={track} role="group" aria-label="Contribution by holding. Left and right arrows move between holdings, Enter pins the details, Escape closes." className="cf__track" style={{ height: trackPx }} onKeyDown={onKey}>
          {!compact && view === 'contrib' && !zoom && (
            <>
              <span className="num cf__total" data-on={entered} style={{ left: (50 - field.lossesWidth).toFixed(3) + '%' }}>
                Losses <b data-side="loss">{balance(field.losses)}</b>
              </span>
              <span className="num cf__total cf__total--gain" data-on={entered} style={{ left: (50 + field.gainsWidth).toFixed(3) + '%' }}>
                Gains <b data-side="gain">{balance(field.gains)}</b>
              </span>
            </>
          )}
          <span aria-hidden="true" className="cf__spine" style={{ opacity: zoom ? 0 : 1 }} />
          {field.holdings.map((h) => segment(h.symbol))}
          {segment('g:gain')}
          {segment('g:loss')}
          {card && (
            <div className="cf-card" style={{ left: clampPx(card.x, 140) + 'px', pointerEvents: card.pinned ? 'auto' : 'none' }}>
              <div className="cf-card__head">
                {card.mark && <HoldingChip mark={card.mark} size={22} onInk />}
                <b>{card.tk}</b>
                <span>{card.name}</span>
              </div>
              <p className="num cf-card__amt" data-side={card.side}>{card.amt}</p>
              <p className="num">{card.l1}</p>
              <p className="num cf-card__sec">{card.l2}</p>
              <p className="cf-card__sec">{card.l3}</p>
              {card.pinned && <div className="cf-card__pin">Pinned · Esc to close</div>}
            </div>
          )}
        </div>
        {view === 'contrib' && (
          <div className="cf__under">
            <span
              aria-hidden="true"
              className="cf__ghost"
              data-active={active === 'cancel'}
              style={{
                left: offsetLeft.toFixed(3) + '%',
                width: field.offsetWidth.toFixed(3) + '%',
                transformOrigin: smallLoss ? 'right center' : 'left center',
                transform: fold === 'pre' || fold === 'open' ? 'scaleX(1)' : 'scaleX(-1)',
                opacity: showFold && fold !== 'pre' ? 1 : 0,
                transition: fold === 'open' ? 'none' : fold === 'fold' ? 'transform 560ms cubic-bezier(.65,0,.25,1)' : undefined,
              }}
            />
            {!compact && field.hasOffset && (
              <button type="button" className="num cf__cancel cf__cancel--abs" style={{ left: cancelMid + 'px', opacity: showFold && settledFold ? 1 : 0 }} aria-label={`${balance(field.offsetText)}, not any one holding. What's left uncovered is the day's net.`} onMouseEnter={() => setActive('cancel')} onMouseLeave={clear} onFocus={() => setActive('cancel')} onBlur={clear} onClick={() => setActive('cancel')}>
                <span>{balance(field.offsetText)}</span>
              </button>
            )}
            <span
              aria-hidden="true"
              className="cf__bracket"
              style={{
                left: netLeft.toFixed(3) + '%',
                width: field.netWidth.toFixed(3) + '%',
                transformOrigin: smallLoss ? 'left center' : 'right center',
                transform: fold === 'pre' || fold === 'open' ? 'scaleX(0)' : 'scaleX(1)',
                opacity: showBr ? 1 : 0,
                transition: fold === 'open' ? 'none' : fold === 'fold' ? 'transform 360ms cubic-bezier(.2,.8,.2,1) 520ms' : undefined,
              }}
            />
            <button type="button" className="num cf__net" aria-label={balance(field.netAria)} style={{ left: netMid + 'px', opacity: showBr && settledFold ? 1 : 0 }} onMouseEnter={replay} onFocus={replay} onClick={replay}>
              Net <b>{balance(field.net)}</b>
            </button>
          </div>
        )}
      </div>

      <div className="cf__key">
        {view === 'contrib' && !zoom && field.hasOffset && (
          <>
            <span className="cf__key-item"><span aria-hidden="true" className="cf__hatch cf__hatch--key" />{balance(field.offsetText)} (not any one holding)</span>
            <span className="cf__key-item"><span aria-hidden="true" className="cf__key-bracket" />Net: what's left uncovered</span>
          </>
        )}
        <span>
          {zoom
            ? 'Zoomed in so the small holdings can be read. Esc or “All holdings” goes back.'
            : compact
              ? view === 'contrib'
                ? 'Tap a block or a row for details; tap Net to replay the fold.'
                : 'Wide and flat: a big position that barely moved. Narrow and tall: a small one that moved a lot.'
              : view === 'contrib'
                ? '← → move between holdings · Enter pins the details · Esc closes · hover Net to replay how the losses offset the gains'
                : 'Wide and flat: a big position that barely moved. Narrow and tall: a small position that moved a lot.'}
        </span>
      </div>

      <div className="cf__lists" data-compact={compact}>
        <div>
          <h3 className="num">Losses <span data-side="loss">{balance(field.lossesPlain)}</span></h3>
          {losses.map(row)}
        </div>
        <div>
          <h3 className="num">Gains <span data-side="gain">{balance(field.gainsPlain)}</span></h3>
          {gains.map(row)}
        </div>
      </div>
    </section>
  );
}
