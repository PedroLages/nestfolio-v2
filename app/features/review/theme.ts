export type Theme = 'light' | 'dark' | 'system';

export const THEME_COOKIE = 'nf-theme';

/** The persisted theme choice; anything unknown falls back to matching the system. */
export function themeFromCookie(header: string | null): Theme {
  const value = header?.split(/;\s*/).find(part => part.startsWith(`${THEME_COOKIE}=`))?.slice(THEME_COOKIE.length + 1);
  return value === 'light' || value === 'dark' ? value : 'system';
}
