import type { ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { loginHref, type ParticipantDestination } from './navigation';
export function AuthGate({ next, children }: { next: ParticipantDestination; children: ReactNode }) {
  const { user } = useAuth();
  if (user) return <>{children}</>;
  if (next === 'register') {
    return (
      <section className="form-card-mint registration-signin participant-gate" aria-labelledby="registration-preview-title">
        <h2 id="registration-preview-title" className="registration-sheet-title">A place for your team.</h2>
        <div className="registration-sheet-fields">
          <p>Sign in with Google to register your team for SSN HACKS.</p>
          <p className="registration-preview-details">Your team name, leader details, college and track will be filled in on the registration form.</p>
          <small>UI preview · no real account or data is created.</small>
        </div>
        <div className="form-submit-row">
          <a className="btn btn-mint" href={loginHref(next)}>Continue with Google <span aria-hidden="true">↗</span></a>
        </div>
      </section>
    );
  }
  return <div className="participant-gate">
    <span className="gate-symbol" aria-hidden="true">↗</span>
    <p className="gate-eyebrow">YOUR PARTICIPANT PASS</p>
    <h3>Your work. Your next step.</h3>
    <p>Sign in to submit your project with your registered team.</p>
    <a className="participant-gate-cta" href={loginHref(next)}>Continue with Google <span aria-hidden="true">↗</span></a>
    <small>UI preview · no real account or data is created.</small>
  </div>;
}
