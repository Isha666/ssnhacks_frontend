import { createPortal } from 'react-dom';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useAuth } from '../auth/AuthProvider';
import { EVENT_META } from '../content/event';

const NAV_ITEMS = [
  { href: '#about', label: 'About' },
  { href: '#brochure', label: 'Brochure' },
  { href: '#prizes', label: 'Prizes' },
  { href: '#tracks', label: 'Tracks' },
  { href: '#timeline', label: 'Timeline' },
  { href: '#submit', label: 'Submit' },
  { href: '#faq', label: 'FAQ' },
  { href: '#contact', label: 'Contact' },
];

export function Navbar() {
  const { user, signOut, registered } = useAuth();
  const navItems = NAV_ITEMS.filter(item => registered || item.href !== '#submit');
  const [menuOpen, setMenuOpen] = useState(false);

  const [activeSection, setActiveSection] = useState('#hero');
  const desktopNav = useRef<HTMLElement>(null);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > section[id]'));
    let frame = 0;
    const update = () => {
      frame = 0;
      const readingLine = window.innerHeight * 0.36;
      let active: HTMLElement | undefined = sections[0];
      for (const section of sections) {
        if (section.getBoundingClientRect().top > readingLine) break;
        active = section;
      }
      const root = document.documentElement;
      if (window.scrollY + window.innerHeight >= root.scrollHeight - 2)
        active = sections.at(-1);
      if (active) setActiveSection('#' + active.id);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const layout = new ResizeObserver(schedule);
    sections.forEach((section) => layout.observe(section));
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      layout.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [registered]);

  useLayoutEffect(() => {
    const nav = desktopNav.current;
    if (!nav) return;
    const positionIndicator = () => {
      const active = nav.querySelector<HTMLElement>('[aria-current="location"]');
      nav.style.setProperty('--nav-marker-opacity', active ? '1' : '0');
      if (active) {
        nav.style.setProperty('--nav-marker-x', active.offsetLeft + 'px');
        nav.style.setProperty('--nav-marker-width', active.offsetWidth + 'px');
      }
    };
    positionIndicator();
    const layout = new ResizeObserver(positionIndicator);
    layout.observe(nav);
    return () => layout.disconnect();
  }, [activeSection]);

  const navigateTo = (href: string) => {
    setMenuOpen(false);
    const id = href.replace('#', '');
    document.getElementById(id)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  };

  return createPortal(
    <header className="site-nav">
      <div className="site-nav-inner">
        <a
          href="#hero"
          aria-current={activeSection === '#hero' ? 'location' : undefined}
          className="nav-brand"
          onClick={(e) => {
            e.preventDefault();
            navigateTo('#hero');
          }}
        >
          <span className="nav-brand-mark" aria-hidden="true">
            ✦
          </span>
          <span className="nav-brand-name">{EVENT_META.name}</span>
          <span className="nav-brand-version">{EVENT_META.version}</span>
        </a>

        <nav ref={desktopNav} className="nav-links" aria-label="Primary">
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={activeSection === item.href ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(item.href);
              }}
            >
              {item.label}
            </a>
          ))}
          <a className="nav-pass-link" href="?next=register#login">{user ? 'My pass' : 'Sign in'}</a>
          <a
            href="#register"
            aria-current={activeSection === '#register' ? 'location' : undefined}
            className="nav-cta"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('#register');
            }}
          >
            Register
          </a>
        </nav>

        <div className="nav-mobile-actions">
          <a
            href="#register"
            aria-current={activeSection === '#register' ? 'location' : undefined}
            className="nav-cta"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('#register');
            }}
          >
            Register
          </a>
          <button
            type="button"
            className="nav-menu-toggle"
            aria-expanded={menuOpen}
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? '✕' : '☰'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav className="nav-mobile-drawer" aria-label="Mobile navigation">
          <a href="?next=register#login" onClick={() => setMenuOpen(false)}>Participant sign in</a>
          {user && <button onClick={signOut}>Sign out of preview</button>}
          {navItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              aria-current={activeSection === item.href ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(item.href);
              }}
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>,
    document.body,
  );
}
