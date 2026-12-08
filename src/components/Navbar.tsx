import { useState } from 'react';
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
  const [menuOpen, setMenuOpen] = useState(false);

  const navigateTo = (href: string) => {
    setMenuOpen(false);
    const id = href.replace('#', '');
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <a
          href="#hero"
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

        <nav className="nav-links" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(item.href);
              }}
            >
              {item.label}
            </a>
          ))}
          <a
            href="#register"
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
          {NAV_ITEMS.map((item) => (
            <a
              key={item.href}
              href={item.href}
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
    </header>
  );
}
