export type ParticipantDestination = 'register' | 'submit';
export function destination(value: string | null): ParticipantDestination {
  return value === 'submit' ? 'submit' : 'register';
}
export function loginHref(next: ParticipantDestination) {
  return `?next=${next}#login`;
}
export function returnFromLogin() {
  const url = new URL(window.location.href);
  const next = destination(url.searchParams.get('next'));
  url.search = '';
  url.hash = next;
  history.replaceState(null, '', url.href);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}
