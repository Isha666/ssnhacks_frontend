import { createContext, useContext, useState, type ReactNode } from 'react';

type PreviewUser = { email: string; name: string };
type AuthState = { user: PreviewUser | null; signIn: () => void; signOut: () => void };
const Context = createContext<AuthState | null>(null);
/** UI preview only: no identity verification, credentials or persisted session. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PreviewUser | null>(null);
  return <Context.Provider value={{ user, signIn: () => setUser({ name: 'Demo participant', email: 'participant@example.com' }), signOut: () => setUser(null) }}>{children}</Context.Provider>;
}
export function useAuth() {
  const context = useContext(Context);
  if (!context) throw new Error('AuthProvider is missing.');
  return context;
}
