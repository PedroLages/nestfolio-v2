import { createContext, useContext, useId, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useRouteLoaderData } from 'react-router';
import type { loader } from '../../root.tsx';
import { THEME_COOKIE, type Theme } from './theme.ts';

const DisplayContext = createContext<{
  theme: Theme;
  hidden: boolean;
  select: (theme: Theme) => void;
  toggle: () => void;
} | null>(null);
const BalancesHidden = createContext(false);
export function useBalanceText() {
  const hidden = useContext(BalancesHidden);
  // As on the boards: every euro amount becomes "€ ••••••"; ▲/▼ and percentages stay visible.
  return (value: string) => (hidden ? value.replace(/[+−]?€[\d,]+(?:\.\d+)?/g, '€ ••••••') : value);
}
export function useBalancesHidden() {
  return useContext(BalancesHidden);
}

function remember(name: string, value: string) {
  document.cookie = `${name}=${value}; Path=/; SameSite=Lax; Max-Age=31536000`;
}

export function DisplayPreferences({ children }: { children: (controls: ReactNode) => ReactNode }) {
  const initial = useRouteLoaderData<typeof loader>('root');
  const [theme, setTheme] = useState<Theme>(initial?.theme ?? 'system');
  const [hidden, setHidden] = useState(initial?.hidden ?? false);
  function select(choice: Theme) {
    setTheme(choice);
    if (choice === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = choice;
    remember(THEME_COOKIE, choice);
  }
  function toggle() {
    remember('nf-hide', hidden ? '0' : '1');
    setHidden(!hidden);
  }
  return (
    <DisplayContext.Provider value={{ theme, hidden, select, toggle }}>
      <BalancesHidden.Provider value={hidden}>{children(<DisplayControls />)}</BalancesHidden.Provider>
    </DisplayContext.Provider>
  );
}

export function DisplayControls() {
  const group = useId();
  const preferences = useContext(DisplayContext);
  if (!preferences) return null;
  const { theme, hidden, select, toggle } = preferences;
  function keyboard(event: KeyboardEvent<HTMLFieldSetElement>) {
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const choice = event.key === 'Home' ? 'light' : 'system';
    select(choice);
    event.currentTarget.querySelector<HTMLInputElement>(`input[value="${choice}"]`)?.focus();
  }
  return (
    <div className="display-controls">
      <button type="button" className="hide-balances" aria-label={hidden ? 'Show balances' : 'Hide balances'} onClick={toggle}>
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M1.8 10S4.8 4.5 10 4.5 18.2 10 18.2 10 15.2 15.5 10 15.5 1.8 10 1.8 10Z" />
          <circle cx="10" cy="10" r="2.6" />
          {hidden && <path d="M3 17 17 3" strokeLinecap="round" />}
        </svg>
        {hidden ? 'Show' : 'Hide'}
      </button>
      <fieldset className="theme-choices" role="radiogroup" aria-label="Theme" onKeyDown={keyboard}>
        {(['light', 'dark', 'system'] as const).map((choice) => (
          <label key={choice}>
            <input
              type="radio"
              name={group}
              value={choice}
              checked={theme === choice}
              onChange={() => select(choice)}
            />
            <span>
              <svg
                aria-hidden="true"
                width="17"
                height="17"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
              >
                {choice === 'dark' ? (
                  <path d="M16.5 12.2a7 7 0 0 1-8.7-8.7 7 7 0 1 0 8.7 8.7Z" />
                ) : choice === 'light' ? (
                  <>
                    <circle cx="10" cy="10" r="3.3" />
                    <path d="M10 1v2m0 14v2M1 10h2m14 0h2M3.6 3.6l1.5 1.5m9.8 9.8 1.5 1.5M3.6 16.4l1.5-1.5m9.8-9.8 1.5-1.5" />
                  </>
                ) : (
                  <>
                    <circle cx="10" cy="10" r="7" />
                    <path fill="currentColor" d="M10 3a7 7 0 0 1 0 14Z" />
                  </>
                )}
              </svg>
              <i className="theme-label">
                {choice === 'system' ? 'Match system' : choice === 'light' ? 'Light' : 'Dark'}
              </i>
            </span>
          </label>
        ))}
      </fieldset>
    </div>
  );
}
