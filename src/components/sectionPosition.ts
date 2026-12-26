import { useEffect } from 'react';

const POSITION_KEY = 'ssnhacks-section-position';

export function useSectionPosition(login: boolean) {
  useEffect(() => {
    if (login) return;
    let live = true;
    let frame = 0;
    const previousRestoration = history.scrollRestoration;
    history.scrollRestoration = 'manual';
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    let saved: { id: string; offset: number } | null = null;
    try {
      const value = JSON.parse(sessionStorage.getItem(POSITION_KEY) || 'null');
      if (value && typeof value.id === 'string' && Number.isFinite(value.offset)) saved = value;
    } catch { /* Storage may be disabled. Direct section links still work. */ }
    const hash = location.hash.slice(1);
    const restoreSaved = navigation?.type === 'reload' && saved && (!hash || hash === saved.id);
    const id = restoreSaved ? saved!.id : hash;
    const observer = new MutationObserver(schedule);
    const move = () => {
      if (!live || !id) return;
      const target = document.getElementById(id) ?? (id === 'submit' ? document.getElementById('register') : null);
      if (!target) return;
      observer.disconnect();
      void document.fonts.ready.then(() => {
        if (!live) return;
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            if (!live) return;
            const offset = restoreSaved && target.id === saved!.id ? saved!.offset : 0;
            const nav = document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 64;
            window.scrollTo({ top: target.getBoundingClientRect().top + scrollY - nav + offset, behavior: 'instant' });
          });
        });
      });
    };
    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(move);
    }
    const save = () => {
      const line = innerHeight * .36;
      const sections = [...document.querySelectorAll<HTMLElement>('main > section[id]')];
      const current = sections.filter(section => section.getBoundingClientRect().top <= line).at(-1) ?? sections[0];
      if (!current) return;
      const nav = document.querySelector('.site-nav')?.getBoundingClientRect().height ?? 64;
      try {
        sessionStorage.setItem(POSITION_KEY, JSON.stringify({ id: current.id, offset: nav - current.getBoundingClientRect().top }));
      } catch { /* The page works without position persistence. */ }
    };
    observer.observe(document.getElementById('root')!, { childList: true, subtree: true });
    schedule();
    window.addEventListener('pagehide', save);
    return () => {
      live = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('pagehide', save);
      history.scrollRestoration = previousRestoration;
    };
  }, [login]);
}
