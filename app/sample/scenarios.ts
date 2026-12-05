/**
 * Scenario variants of the sample, for seeding deterministic workspaces in tests.
 *
 * Each scenario is a pure transform of the `portfolio` definition, named after the matching
 * scenario in tests/parity/daily-review/fixtures.js. Later tickets add theirs here (for example
 * `stale`, `quote`, `fx`, `flows`) and assert the v4 board figures against them.
 */
import { portfolioSample, type Sample } from './portfolio.ts';

const scenarios: Record<string, () => Sample> = {
  portfolio: portfolioSample,
  flows: () => {
    const sample = portfolioSample();
    sample.ledger.find(e=>e.kind==='deposit')!.kind = 'unclassified';
    return sample;
  },
  stale: () => {
    const sample = portfolioSample();
    sample.accounts.find(a => a.slug === 'retirement')!.confirmedThrough = '2026-12-01';
    return sample;
  },
  quote: () => {
    const sample = portfolioSample();
    sample.marketData.closes = sample.marketData.closes.filter(c => c.symbol !== 'AAPL' || c.day !== '2026-12-02');
    return sample;
  },
  fx: () => {
    const sample = portfolioSample();
    sample.marketData.fxRates = sample.marketData.fxRates.filter(r => r.day !== '2026-12-02');
    return sample;
  },
};

export const scenarioNames = Object.keys(scenarios);

export function scenario(name: string): Sample {
  const build = scenarios[name];
  if (!build) throw new Error(`Unknown sample scenario "${name}".`);
  return build();
}
