import type { ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { loginHref, type ParticipantDestination } from './navigation';
export function AuthGate({ next, children }: { next: ParticipantDestination; children: ReactNode }) {
  const { user } = useAuth();
  if (user) return <>{children}</>;
  return <div className="participant-gate">
    <span className="gate-symbol" aria-hidden="true">↗</span>
    <p className="gate-eyebrow">YOUR PARTICIPANT PASS</p>
    <h3>{next === 'submit' ? 'Your work. Your next step.' : 'A place for your team.'}</h3>
    <p>{next === 'submit' ? 'Sign in to submit your project with your registered team.' : 'Sign in with Google to register your team for SSN HACKS.'}</p>
    <a className="participant-gate-cta" href={loginHref(next)}>Continue with Google <span aria-hidden="true">↗</span></a>
    <small>UI preview · no real account or data is created.</small>
  </div>;
}
