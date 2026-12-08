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

  return (
    <header className="site-nav">
      <div className="site-nav-inner">
        <a href="#hero" className="nav-brand" onClick={() => setMenuOpen(false)}>
          <span className="nav-brand-mark" aria-hidden="true">
            ✦
          </span>
          <span className="nav-brand-name">{EVENT_META.name}</span>
          <span className="nav-brand-version">{EVENT_META.version}</span>
        </a>

        <nav className="nav-links" aria-label="Primary">
          {NAV_ITEMS.map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
          <a href="#register" className="nav-cta">
            Register
          </a>
        </nav>

        <div className="nav-mobile-actions">
          <a href="#register" className="nav-cta">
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
              onClick={() => setMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
