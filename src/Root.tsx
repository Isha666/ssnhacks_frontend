import { lazy, Suspense, useEffect, useState } from 'react';
import { AuthProvider } from './auth/AuthProvider';
import './auth/participant.css';
const Website = lazy(() => {
  const page = import('./App');
  if (!location.hash || location.hash === '#hero') {
    // Words and the first picture come before the 3D code.
    void page.then(() => {
      void import('./scene/CanvasHost').catch(() => {});
      void import('./scene/HeroProp').catch(() => {});
    }, () => {});
  }
  return page;
});
const Login = lazy(() => import('./auth/LoginPage'));
export default function Root() {
  const [login, setLogin] = useState(() => location.hash === '#login');
  useEffect(() => {
    const update = () => setLogin(location.hash === '#login');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    if (login) return;
    // The site is lazy-mounted after login; wait for its target before restoring position.
    const id = location.hash.slice(1);
    if (!['register', 'submit', 'hero'].includes(id)) return;
    const move = () => {
      const target = document.getElementById(id);
      if (!target) return false;
      target.scrollIntoView({ block: 'start' });
      return true;
    };
    if (move()) return;
    const observer = new MutationObserver(() => { if (move()) observer.disconnect(); });
    observer.observe(document.getElementById('root')!, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [login]);
  return <AuthProvider><Suspense fallback={<div className="pass-loading" role="status">Opening SSN HACKS…</div>}>{login ? <Login/> : <Website/>}</Suspense></AuthProvider>;
}
