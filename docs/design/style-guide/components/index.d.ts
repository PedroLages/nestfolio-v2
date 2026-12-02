import type * as React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** primary = the one main action; secondary (default); outline; ghost = toolbar; danger = destructive. */
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'md' | 'sm';
  /** 18px icon element placed before the label. */
  icon?: React.ReactNode;
  /** Async lifecycle. Requires loadingLabel and/or successLabel; the width never changes between states. */
  state?: 'idle' | 'loading' | 'success';
  loadingLabel?: React.ReactNode;
  successLabel?: React.ReactNode;
}
export declare function Button(props: ButtonProps): React.ReactElement;

export interface StatusPillProps {
  /** complete = green, warning = needs review (amber), neutral = unsupported / not applicable. */
  tone?: 'complete' | 'warning' | 'neutral' | 'negative' | 'info';
  className?: string;
  /** A short label naming the state, e.g. "Needs reconciliation". Never color alone. */
  children: React.ReactNode;
}
export declare function StatusPill(props: StatusPillProps): React.ReactElement;

export interface DeltaProps {
  /** Signed number; null/undefined renders an em dash with an accessible "unavailable" label. */
  value: number | null | undefined;
  kind?: 'percent' | 'amount';
  currency?: string;
  locale?: string;
  digits?: number;
  chip?: boolean;
  unavailableLabel?: string;
  className?: string;
}
export declare function Delta(props: DeltaProps): React.ReactElement;

export interface PanelProps {
  title?: React.ReactNode;
  titleAs?: 'h2' | 'h3';
  subtitle?: React.ReactNode;
  /** Local actions at the header's upper right (e.g. Hide amounts, Expand chart). */
  action?: React.ReactNode;
  /** One featured box per view: surface-alt with border-strong. Boxes never cast shadows. */
  raised?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}
export declare function Panel(props: PanelProps): React.ReactElement;

export interface StatTileProps {
  label: React.ReactNode;
  /** Pre-formatted figure. null shows an em dash and a neutral status. */
  value: React.ReactNode | null;
  /** Colors the value for signed amounts. */
  tone?: 'positive' | 'negative';
  /** Signed change shown as a chip in the footer. */
  delta?: number;
  deltaKind?: 'percent' | 'amount';
  /** Drop the box when the tile sits inside another box. */
  plain?: boolean;
  footnote?: React.ReactNode;
  unavailableReason?: string;
  className?: string;
}
export declare function StatTile(props: StatTileProps): React.ReactElement;

export interface AssetRowProps {
  name: React.ReactNode;
  symbol?: string;
  /** Secondary identity, e.g. "24 shares" or the asset class. */
  detail?: string;
  /** Pre-formatted market value, or null when unavailable (em dash). */
  value: React.ReactNode | null;
  /** Signed price change %, or null for unavailable. */
  change?: number | null;
  /** Instrument logo URL (Instruments asset group). Falls back to the ticker's first 3 letters. */
  logo?: string;
  /** Render the logo at 26px inside the 36px disc (the `inset` flag in app/lib/asset-marks.ts). */
  inset?: boolean;
  onClick?: () => void;
  className?: string;
}
export declare function AssetRow(props: AssetRowProps): React.ReactElement;

export interface FieldProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  /** Non-editable unit shown inline before the value (e.g. "€"). */
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
  numeric?: boolean;
}
export declare function Field(props: FieldProps): React.ReactElement;

export interface SegmentedControlProps {
  options: Array<{ value: string; label: React.ReactNode } | string>;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** Accessible group name, e.g. "Period". */
  label: string;
  className?: string;
}
export declare function SegmentedControl(props: SegmentedControlProps): React.ReactElement;

export interface NavItemProps {
  label: string;
  /** 20px Nestfolio line icon, inlined (stroke currentColor). */
  icon?: React.ReactNode;
  href?: string;
  onClick?: () => void;
  current?: boolean;
  count?: number | string;
  /** Compact sidebar: 36px icon-only square; label kept for assistive tech and as tooltip. */
  compact?: boolean;
  className?: string;
}
export declare function NavItem(props: NavItemProps): React.ReactElement;

export interface PortfolioPoint {
  /** Civil date, YYYY-MM-DD. */
  date: string;
  /** Portfolio value; null = missing valuation (leaves a gap). */
  value: number | null;
}
export interface PortfolioChartProps {
  data: PortfolioPoint[];
  /** Break-even value for the selected period (opening value plus net deposits). Defaults to the first valuation. */
  breakEven?: number;
  currency?: string;
  locale?: string;
  /** Plot height in px. Default 340 (310–390 desktop, 250 phones). */
  height?: number;
  /** Value axis side. Default 'right' (Dashboard convention). */
  axis?: 'right' | 'left';
  /** Called only when the user chooses "View this date" in a pinned inspection. Inspecting never changes the range by itself. */
  onViewDate?: (date: string) => void;
  /** One-time line reveal on first render. Default true; always off under reduced motion. Wire to the app's "Animate charts" setting. */
  animate?: boolean;
  legend?: boolean;
  label?: string;
  className?: string;
}
export declare function PortfolioChart(props: PortfolioChartProps): React.ReactElement;

export declare const format: {
  money(v: number, currency?: string, locale?: string, opts?: Intl.NumberFormatOptions): string;
  signedMoney(v: number, currency?: string, locale?: string): string;
  signedPct(v: number, digits?: number): string;
  civilDate(date: string, locale?: string, opts?: Intl.DateTimeFormatOptions): string;
};

declare global {
  interface Window {
    Nestfolio: {
      Button: typeof Button; StatusPill: typeof StatusPill; Delta: typeof Delta; Panel: typeof Panel; StatTile: typeof StatTile;
      AssetRow: typeof AssetRow; Field: typeof Field; SegmentedControl: typeof SegmentedControl; NavItem: typeof NavItem;
      PortfolioChart: typeof PortfolioChart; format: typeof format;
    };
  }
}
