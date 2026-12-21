import { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { destination, returnFromLogin } from './navigation';
import './participant.css';

function GoogleMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.89-1.74 2.98-4.31 2.98-7.36Z"/><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.75-5.59-4.1H3.07v2.59A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.41 13.94a6 6 0 0 1 0-3.88V7.47H3.07a10 10 0 0 0 0 9.06l3.34-2.59Z"/><path fill="#EA4335" d="M12 5.96c1.47 0 2.79.5 3.83 1.5l2.87-2.87A9.62 9.62 0 0 0 12 2a10 10 0 0 0-8.93 5.47l3.34 2.59C7.2 7.71 9.4 5.96 12 5.96Z"/></svg>;
}
export default function LoginPage() {
  const { user, signIn } = useAuth();
  const [confirmDemo, setConfirmDemo] = useState(false);
  const next = destination(new URL(location.href).searchParams.get('next'));
  useEffect(() => {
    document.title = 'Participant pass · SSN HACKS 1.0';
    window.scrollTo(0, 0);
    return () => { document.title = 'SSN HACKS 1.0'; };
  }, [next]);
  useEffect(() => { if (user) returnFromLogin(); }, [user]);
  return <main className="participant-login">
    <div className="pass-ambient" aria-hidden="true">
      <svg className="pass-silk" viewBox="0 0 1440 1000" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="pass-pink-light"><stop stopColor="#5c39b3"/><stop offset=".45" stopColor="#f45dbd"/><stop offset=".7" stopColor="#bba0ff"/><stop offset="1" stopColor="#5435b0"/></linearGradient>
          <linearGradient id="pass-blue-light"><stop stopColor="#b867ee"/><stop offset=".5" stopColor="#648ff4"/><stop offset=".8" stopColor="#e398f2"/><stop offset="1" stopColor="#7b39d0"/></linearGradient>
        </defs>
        <g className="silk-flow" stroke="url(#pass-pink-light)">
          <path className="silk-halo" d="M-100 230 C190 300 200 -80 530 50 S1100 210 1510 -20"/>
          {Array.from({length:18},(_,i)=><path className="silk-fold" key={i} d={`M-100 ${190+i*4} C190 ${260+i*4} 200 ${-120+i*3} 530 ${10+i*4} S1100 ${170+i*3} 1510 ${-60+i*4}`}/>)}
          <path className="silk-edge" d="M-100 220 C190 290 200 -90 530 40 S1100 200 1510 -30"/>
        </g>
        <g className="silk-flow" stroke="url(#pass-blue-light)">
          <path className="silk-halo" d="M-100 750 C160 620 270 1040 650 940 S1120 700 1550 780"/>
          {Array.from({length:22},(_,i)=><path className="silk-fold" key={i} d={`M-100 ${700+i*4} C160 ${570+i*4} 270 ${990+i*3} 650 ${890+i*4} S1120 ${650+i*3} 1550 ${730+i*4}`}/>)}
          <path className="silk-edge" d="M-100 745 C160 615 270 1035 650 935 S1120 695 1550 775"/>
        </g>
      </svg>
    </div>
    <header className="pass-topbar"><a href="#hero" className="pass-brand">SSN HACKS <span>1.0</span></a><a href={`#${next}`} className="pass-back">← Back to event</a></header>
    <div className="pass-composition">
      <div className="pass-hanger">
        <div className="pass-lanyard" aria-hidden="true"><span>SSN HACKS · 1.0 · SSN HACKS</span></div>
        <section className="participant-pass" aria-labelledby="pass-title">
          <div className="pass-slot" aria-hidden="true"/>
          <div className="pass-card-top"><span>SSN HACKS <b>1.0</b></span><span className="pass-star" aria-hidden="true">✳</span></div>
          <p className="pass-label">PARTICIPANT ACCESS</p>
          <h1 id="pass-title">Your<br/>participant pass.</h1>
          <p className="pass-description">{next === 'submit' ? 'Sign in to continue to your project submission.' : 'Sign in to register your team and start your journey.'}</p>
          <button className="google-signin" onClick={() => setConfirmDemo(true)}><GoogleMark/><span>Continue with Google</span><span aria-hidden="true">↗</span></button>
          <p className="pass-account-note">New here? Your account is created when you sign in.</p>
          {confirmDemo && <div className="pass-demo-confirm" role="status"><p>This is a design preview. Google sign-in is not connected.</p><button onClick={signIn}>Preview signed-in state <span aria-hidden="true">→</span></button><button className="pass-demo-cancel" onClick={() => setConfirmDemo(false)}>Cancel</button></div>}
          <p className="pass-preview-note">DESIGN PREVIEW · NO REAL SIGN-IN</p>
          <div className="pass-perforation" aria-hidden="true"/>
          <footer className="pass-card-footer"><span>REGISTER<span>01</span></span><span>SUBMIT<span>02</span></span><span>BUILD<span>03</span></span></footer>
        </section>
      </div>
    </div>
    <footer className="pass-page-footer">A national student hackathon.<span>24 hours. Built together.</span></footer>
  </main>;
}
