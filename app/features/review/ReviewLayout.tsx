import { NavLink, Outlet } from 'react-router';
import { DisplayPreferences } from './display.tsx';
import './review.css';

type Props = {
  session: 'sample' | 'private';
  /** Query string carried by every review link: `day` and `accounts` (spec #15, URL state). */
  selection: string;
};

const pages = ['Today', 'Holdings', 'Activity', 'Accounts'].map(label => ({ to: label.toLowerCase(), label }));

/** The review shell shared by the sample and private workspaces. */
export function ReviewLayout({ session, selection }: Props) {
  const base = session === 'sample' ? '/sample' : '';
  return (
    <DisplayPreferences>{controls => <>
      <a className="skip-link" href="#review">Skip to the review</a>
      <header className="review-header">
        <div className="review-header__inner">
          <a className="brand" href={`${base}/today${selection}`}>
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <rect width="28" height="28" rx="8" className="brand__tile" />
              <path d="M8 19V10.5c1.6-2.3 3.4-1.6 5.6.8l4.8 6.6c1.8 2.2 3 1.5 3-1.1V9" fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="brand__mark" />
            </svg>
            <span>Nestfolio</span>
          </a>
          <nav aria-label="Primary" className="primary-nav">
            {pages.map(page => (
              <NavLink key={page.to} to={`${base}/${page.to}${selection}`} className="primary-nav__link">
                {page.label}
              </NavLink>
            ))}
          </nav>
          <div className="review-header__spacer" />
          {controls}
          {session === 'sample' ? <span className="sample-chip">Read-only sample</span> : null}
        </div>
      </header>
      {session === 'sample' ? (
        <div className="sample-banner" role="note">
          <p>
            <b>You’re looking at a read-only sample.</b> Prices are illustrative, not real market closes.
          </p>
        </div>
      ) : null}
      <main id="review" tabIndex={-1} className="review-main">
        <Outlet />
      </main>
    </>}</DisplayPreferences>
  );
}
