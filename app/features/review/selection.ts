/** The review selection kept in every page and evidence link: `day` and `accounts` only. */
export function selectionQuery(search: string): string {
  const current = new URLSearchParams(search);
  const kept = new URLSearchParams();
  for (const key of ['day', 'accounts']) {
    const value = current.get(key);
    if (value) kept.set(key, value);
  }
  const query = kept.toString();
  return query ? `?${query}` : '';
}

export function selectionFrom(url: URL): { day: string | null; accounts: string | null } {
  return { day: url.searchParams.get('day'), accounts: url.searchParams.get('accounts') };
}
