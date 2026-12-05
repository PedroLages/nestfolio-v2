import { createContext, useContext, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useRouteLoaderData } from 'react-router';
import type { loader } from '../../root.tsx';
import { THEME_COOKIE, type Theme } from './theme.ts';

const BalancesHidden = createContext(false);
export function useBalanceText() {
  const hidden = useContext(BalancesHidden);
  return (value: string) => hidden ? value.replace(/([+−]?)€[\d,]+(?:\.\d+)?/g,
    (_, sign: string) => (sign === '+' ? '▲ ' : sign === '−' ? '▼ ' : '') + '••••') : value;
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
  function keyboard(event: KeyboardEvent<HTMLFieldSetElement>) {
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    const choice = event.key === 'Home' ? 'light' : 'system';
    select(choice);
    event.currentTarget.querySelector<HTMLInputElement>(`input[value="${choice}"]`)?.focus();
  }
  const controls = <div className="display-controls">
    <fieldset className="theme-choices" role="radiogroup" aria-label="Theme" onKeyDown={keyboard}>
      {(['light', 'dark', 'system'] as const).map(choice => <label key={choice}>
        <input type="radio" name="theme" value={choice} checked={theme === choice} onChange={() => select(choice)} />
        <span>{choice === 'system' ? 'Match system' : choice === 'light' ? 'Light' : 'Dark'}</span>
      </label>)}
    </fieldset>
    <button type="button" aria-pressed={hidden} onClick={() => {
      remember('nf-hide', hidden ? '0' : '1');
      setHidden(!hidden);
    }}>{hidden ? 'Show balances' : 'Hide balances'}</button>
  </div>;
  return <BalancesHidden.Provider value={hidden}>{children(controls)}</BalancesHidden.Provider>;
}
