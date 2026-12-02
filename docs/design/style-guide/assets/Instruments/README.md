Instrument logos — the same files as Nestfolio's `public/assets/instruments`, matched to holdings by `app/lib/asset-marks.ts` (stocks by ticker + listing, ETFs by provider, crypto by ticker + name).

Show them through `AssetRow` / a 36px white disc with a 1px `border` ring; the disc stays white in both themes because the artwork is drawn for white. Logos marked `inset` in asset-marks.ts (Apple, AMD, Amazon, Broadcom, Alphabet, Microsoft, Netflix, NVIDIA, Micron, Palantir, Tesla, Coca-Cola, Sanofi, TotalEnergies, Procter & Gamble, Unilever, Stellar, Sui, NEAR) render at 26px inside the disc.

ETF providers: vanguard, ishares, invesco, spdr, schwab. Not included here because `.ico` can't be stored as an asset: amundi.ico, xtrackers.ico, air-liquide.ico — those fall back to ticker initials in previews.

Artwork is decorative: never use it to identify or merge investments.
