import { createContext, useContext, useState, type ReactNode } from 'react';

type PreviewUser = { email: string; name: string };
type AuthState = { user: PreviewUser | null; registered: boolean; completeRegistration: () => void; signIn: () => void; signOut: () => void };
const PREVIEW_KEY = 'ssnhacks-participant-preview';
function readPreview() {
  try { return sessionStorage.getItem(PREVIEW_KEY); } catch { return null; }
}
function savePreview(value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(PREVIEW_KEY);
    else sessionStorage.setItem(PREVIEW_KEY, value);
  } catch { /* Preview also works when storage is disabled. */ }
}
const DEMO_USER = { name: 'Demo participant', email: 'participant@example.com' };
const Context = createContext<AuthState | null>(null);
/** UI preview only. Tab-scoped flags preserve the demo flow across refreshes. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PreviewUser | null>(() => readPreview() ? DEMO_USER : null);
  const [registered, setRegistered] = useState(() => readPreview() === 'registered');
  return <Context.Provider value={{
    user,
    registered,
    completeRegistration: () => { setRegistered(true); savePreview('registered'); },
    signIn: () => { setUser(DEMO_USER); savePreview(registered ? 'registered' : 'signed-in'); },
    signOut: () => { setUser(null); setRegistered(false); savePreview(null); },
  }}>{children}</Context.Provider>;
}
export function useAuth() {
  const context = useContext(Context);
  if (!context) throw new Error('AuthProvider is missing.');
  return context;
}
