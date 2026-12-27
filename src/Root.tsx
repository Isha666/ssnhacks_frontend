import { deviceQuality } from './scene/deviceQuality';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AuthProvider } from './auth/AuthProvider';
import './auth/participant.css';
import { useSectionPosition } from './components/sectionPosition';
const Website = lazy(() => {
  const page = import('./App');
  if ((!location.hash || location.hash === '#hero') && deviceQuality(navigator) !== 'minimal') {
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
  useSectionPosition(login);
  return <AuthProvider><Suspense fallback={<div className="pass-loading" role="status">Opening SSN HACKS…</div>}>{login ? <Login/> : <Website/>}</Suspense></AuthProvider>;
}
