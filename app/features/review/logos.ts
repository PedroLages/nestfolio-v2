/**
 * Holding logos the v4 boards draw (the `LOGO` map in Main and ContributionField): the file under
 * public/holding-logos and its inset, for marks that aren't full-bleed. Logo chips stay white in both
 * themes. Every other holding gets a letter monogram.
 */
const LOGOS: Record<string, { file: string; pad: string }> = {
  AAPL: { file: 'apple.png', pad: '20%' },
  MSFT: { file: 'microsoft.png', pad: '22%' },
  SPCX: { file: 'spacex.svg', pad: '0' },
  TSLA: { file: 'tesla.png', pad: '16%' },
  VOO: { file: 'vanguard.png', pad: '0' },
};

export type HoldingMark = { logo: string | null; pad: string; fit: 'cover' | 'contain'; monogram: string };

export function holdingMark(symbol: string): HoldingMark {
  const logo = LOGOS[symbol];
  return logo
    ? { logo: '/holding-logos/' + logo.file, pad: logo.pad, fit: logo.pad === '0' ? 'cover' : 'contain', monogram: symbol[0] }
    : { logo: null, pad: '0', fit: 'cover', monogram: symbol[0] };
}
