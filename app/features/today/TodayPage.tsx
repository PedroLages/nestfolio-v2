import { useBalanceText } from '../review/display.tsx';
import type { TodayView } from './today-view.server.ts';
import './today.css';

/** Today's headline (v4 "Porcelain ledger" statement panel). Renders server strings only. */
export function TodayPage({ view }: { view: TodayView }) {
  const { hero } = view;
  const balance = useBalanceText();
  return (
    <div className="today">
      <section className="statement" aria-labelledby="hero-h">
        <div className="statement__top">
          <p className="statement__eyebrow">
            <time dateTime={view.day.iso}>{view.day.long}</time>
            <span aria-hidden="true"> · </span>
            <span className="visually-hidden">, </span>
            <span>{view.scopeName}</span>
          </p>
          <span className="statement__badge"><span className="statement__badge-dot" aria-hidden="true" />{view.badge}</span>
        </div>

        {hero.kind === 'result' ? (
          <>
            <div className="statement__figures">
              <div>
                <h1 id="hero-h" className="statement__title">{hero.title}</h1>
                <p className="statement__gain" data-tone={hero.tone} data-testid="gain">{balance(hero.gain)}</p>
              </div>
              {hero.timeWeightedReturn ? (
                <p className="statement__return">
                  <span className="statement__return-value" data-tone={hero.tone} data-testid="time-weighted-return">{hero.timeWeightedReturn}</span>
                  <span className="statement__return-label">{hero.timeWeightedLabel}</span>
                </p>
              ) : null}
              <p className="statement__closing">
                <span className="statement__closing-label">Closing value</span>
                <span className="statement__closing-value" data-testid="closing-value">{balance(hero.closingValue)}</span>
              </p>
            </div>
            {hero.coverage ? <p className="statement__coverage">{hero.coverage}</p> : null}
            <p className="statement__story">{balance(hero.sentence)}</p>
            {hero.equation ? (
              <div className="sum" role="group" aria-labelledby="sum-h">
                <p id="sum-h" className="sum__heading">How it adds up</p>
                <div className="sum__terms">
                  {hero.equation.map(term => (
                    <div className="sum__term" key={term.label}>
                      {term.operator ? <span className="sum__op" aria-hidden="true">{term.operator}</span> : null}
                      {term.operatorWord ? <span className="visually-hidden">{term.operatorWord} </span> : null}
                      <span className="sum__label">{term.label}</span>
                      <span className="sum__value" data-tone={term.tone}>{balance(term.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div className="statement__figures">
              <div>
                <h1 id="hero-h" className="statement__title">{hero.title}</h1>
                {hero.closingValue ? <p className="statement__gain" data-tone="neutral" data-testid="closing-value">{balance(hero.closingValue)}</p> : null}
              </div>
            </div>
            {hero.kind === 'unavailable' && hero.coverage ? <p className="statement__coverage">{hero.coverage}</p> : null}
            <p className="statement__story">{balance(hero.sentence)}</p>
          </>
        )}
      </section>
    </div>
  );
}
