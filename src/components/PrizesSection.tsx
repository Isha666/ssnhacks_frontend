import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { PRIZE_CARDS } from '../content/event';

type PrizeCardId = (typeof PRIZE_CARDS)[number]['id'];

function PrizeDiamondIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className="prize-diamond-svg" aria-hidden="true">
      <polygon
        points="16,2 27,16 16,30 5,16"
        fill="url(#prizeGemFill)"
        stroke="#ffe59b"
        strokeWidth="1.2"
      />
      <polygon points="16,2 27,16 16,16" fill="#fff3c7" fillOpacity="0.45" />
      <polygon points="16,16 5,16 16,30" fill="#9a6414" fillOpacity="0.45" />
      {id === 'pool' && (
        <path d="M12.5 13h7v2.4a3.5 3.5 0 0 1-7 0Z" stroke="#fff9e2" strokeWidth="1.3" />
      )}
      {id === 'recognitions' && (
        <circle cx="16" cy="16" r="2.6" stroke="#fff9e2" strokeWidth="1.3" />
      )}
      {id === 'opportunities' && (
        <path d="M16 11.8v8.4M12.6 15.2 16 11.8l3.4 3.4" stroke="#fff9e2" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function LaurelWing({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      className={`prize-laurel-svg ${flip ? 'is-flipped' : ''}`}
      viewBox="0 0 58 84"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M42 76C23 64 14 43 17 12"
        stroke="url(#prizeGoldLine)"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path d="M17 14C10 12 7 7 10 3C16 5 19 9 17 14Z" fill="url(#prizeGoldLeaf)" />
      <path d="M16 26C8 24 4 19 7 14C14 16 17 20 16 26Z" fill="url(#prizeGoldLeaf)" />
      <path d="M18 39C9 38 5 33 7 27C14 29 18 33 18 39Z" fill="url(#prizeGoldLeaf)" />
      <path d="M22 52C12 52 7 47 9 41C16 42 20 46 22 52Z" fill="url(#prizeGoldLeaf)" />
      <path d="M29 63C19 64 14 60 15 54C22 54 27 57 29 63Z" fill="url(#prizeGoldLeaf)" />
      <path d="M24 21C31 18 36 13 35 7C29 9 25 14 24 21Z" fill="url(#prizeGoldLeaf)" opacity="0.86" />
      <path d="M24 34C32 32 37 27 37 21C30 22 25 27 24 34Z" fill="url(#prizeGoldLeaf)" opacity="0.86" />
      <path d="M27 47C35 46 41 42 41 36C34 36 29 40 27 47Z" fill="url(#prizeGoldLeaf)" opacity="0.86" />
      <path d="M34 59C42 59 47 56 48 50C41 49 36 53 34 59Z" fill="url(#prizeGoldLeaf)" opacity="0.86" />
    </svg>
  );
}

export function PrizesSection({ visualSlot }: { visualSlot: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const colRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const [hoveredCard, setHoveredCard] = useState<PrizeCardId | null>(null);
  const [selectedCard, setSelectedCard] = useState<PrizeCardId | null>(null);
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  const activeCard = hoveredCard ?? selectedCard;

  useEffect(() => {
    const node = sectionRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        setInView(visible);
        if (visible) {
          setHasEntered(true);
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!hasEntered || !sectionRef.current) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const ctx = gsap.context(() => {
      if (ringRef.current) {
        gsap.fromTo(
          ringRef.current,
          { opacity: 0.25, y: 14 },
          { opacity: 1, y: 0, duration: 0.56, ease: 'power3.out' },
        );
      }

      const cards = PRIZE_CARDS.map((c) => colRefs.current[c.id]).filter(
        (el): el is HTMLButtonElement => Boolean(el),
      );

      gsap.fromTo(
        cards,
        { opacity: 0, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.08,
          ease: 'power2.out',
          delay: 0.12,
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [hasEntered]);

  const handleToggle = (id: PrizeCardId) => {
    setSelectedCard((current) => (current === id ? null : id));
  };

  return (
    <section
      id="prizes"
      ref={sectionRef}
      className={`section prizes-section ${inView ? 'is-in-view' : 'is-paused'} ${
        hasEntered ? 'has-entered' : ''
      } ${activeCard ? `prize-stage-${activeCard}` : ''}`}
    >
      <div className="section-grid prizes-grid">
        <div className="section-content prizes-content-col">
          <div ref={ringRef} className="prizes-orbital-enclosure">
            {/* Wide Architectural Dual-Tube Ring with Subtle Electric Current Flow Between Tubes */}
            <svg
              className="prizes-dual-tube-svg"
              viewBox="0 0 820 820"
              fill="none"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="prizeWideOrbFill" cx="44%" cy="50%" r="54%">
                  <stop offset="0%" stopColor="#1b1204" stopOpacity="0.45" />
                  <stop offset="72%" stopColor="#120b02" stopOpacity="0.58" />
                  <stop offset="100%" stopColor="#090501" stopOpacity="0" />
                </radialGradient>

                <linearGradient id="prizeTubeFadeRight" x1="6%" y1="50%" x2="96%" y2="50%">
                  <stop offset="0%" stopColor="#ffeaab" stopOpacity="0.95" />
                  <stop offset="38%" stopColor="#eab03b" stopOpacity="0.62" />
                  <stop offset="74%" stopColor="#b07619" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#704a0b" stopOpacity="0.1" />
                </linearGradient>

                <linearGradient id="prizeGoldLine" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff0bd" />
                  <stop offset="55%" stopColor="#f0b63e" />
                  <stop offset="100%" stopColor="#9d6412" />
                </linearGradient>

                <linearGradient id="prizeGoldLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffe89e" />
                  <stop offset="60%" stopColor="#ebb139" />
                  <stop offset="100%" stopColor="#965e10" />
                </linearGradient>

                <linearGradient id="prizeGemFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff4cb" />
                  <stop offset="50%" stopColor="#f4bb40" />
                  <stop offset="100%" stopColor="#915a10" />
                </linearGradient>
              </defs>

              <circle cx="410" cy="410" r="378" fill="url(#prizeWideOrbFill)" />

              {/* Outer fine tick calibration ring */}
              <circle
                cx="410"
                cy="410"
                r="398"
                stroke="#f8cd62"
                strokeOpacity="0.28"
                strokeWidth="1.6"
                strokeDasharray="1.8 10"
              />

              {/* Dual Concentric Structural Tubes */}
              <circle
                cx="410"
                cy="410"
                r="386"
                stroke="url(#prizeTubeFadeRight)"
                strokeWidth="2.4"
              />
              <circle
                cx="410"
                cy="410"
                r="364"
                stroke="url(#prizeTubeFadeRight)"
                strokeOpacity="0.78"
                strokeWidth="1.8"
              />

              {/* Restrained Smooth Electric Current Flowing Gently Between the Two Tubes (r = 375) */}
              <circle
                cx="410"
                cy="410"
                r="375"
                stroke="#f5ba3b"
                strokeOpacity="0.08"
                strokeWidth="16"
              />
              <circle
                cx="410"
                cy="410"
                r="375"
                pathLength="1000"
                className="prize-current-aura"
              />
              <circle
                cx="410"
                cy="410"
                r="375"
                pathLength="1000"
                className="prize-current-arc-primary"
              />
            </svg>

            <div className="prizes-circle-body">
              <div className="section-eyebrow eyebrow-gold prizes-eyebrow">
                <span className="eyebrow-line" aria-hidden="true" />
                Prizes &amp; Recognition
              </div>

              <h2 className="section-title prizes-title">
                Rewards for
                <br />
                <span className="text-gold-accent">bold ideas.</span>
              </h2>

              <p className="section-subtitle prizes-lead">
                Exciting prizes, prestigious recognitions, and real opportunities to take your ideas
                further.
              </p>

              {/* Editorial Clean Total Prize Pool Bracket (matches reference minimalism) */}
              <div className="prize-pool-showcase">
                <svg
                  className="prize-bracket-svg"
                  viewBox="0 0 520 116"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <polygon
                    points="22,6 498,6 514,26 514,90 498,110 22,110 6,90 6,26"
                    fill="rgba(22, 14, 4, 0.56)"
                    stroke="#f5c556"
                    strokeOpacity="0.46"
                    strokeWidth="1.2"
                  />
                  <line
                    x1="150"
                    y1="6"
                    x2="370"
                    y2="6"
                    stroke="#ffe599"
                    strokeOpacity="0.72"
                    strokeWidth="1.8"
                  />
                </svg>

                <div className="prize-pool-inner">
                  <LaurelWing />
                  <div className="prize-pool-core">
                    <span className="prize-pool-kicker">TOTAL PRIZE POOL</span>
                    <strong className="prize-pool-amount">₹70,000</strong>
                  </div>
                  <LaurelWing flip />
                </div>

                <div className="prize-badge-hashes" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
              </div>

              {/* Three Clean Open Columns Connected by Hairline Golden Curve */}
              <div className="prize-details-deck">
                <svg
                  className="prize-wave-connector-svg"
                  viewBox="0 0 560 40"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M 8 30 Q 92 6 184 22 T 374 20 T 552 26"
                    stroke="url(#prizeGoldLine)"
                    strokeOpacity="0.48"
                    strokeWidth="1.2"
                  />
                </svg>

                <div className="prize-columns-grid" role="list" aria-label="Prize highlights">
                  {PRIZE_CARDS.map((card) => {
                    const isActive = activeCard === card.id;

                    return (
                      <button
                        key={card.id}
                        ref={(el) => {
                          colRefs.current[card.id] = el;
                        }}
                        type="button"
                        role="listitem"
                        data-prize-card={card.id}
                        aria-pressed={selectedCard === card.id}
                        className={`prize-detail-item ${isActive ? 'is-active' : ''}`}
                        onMouseEnter={() => setHoveredCard(card.id)}
                        onMouseLeave={() => setHoveredCard(null)}
                        onFocus={() => setHoveredCard(card.id)}
                        onBlur={() => setHoveredCard(null)}
                        onClick={() => handleToggle(card.id)}
                      >
                        <PrizeDiamondIcon id={card.id} />
                        <span className="prize-detail-heading">{card.eyebrow}</span>
                        <p className="prize-detail-desc">{card.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Clean Angled CTAs with Complete Unclipped Chamfer Borders */}
              <div className="section-actions prizes-actions-row">
                <a href="#tracks" className="btn-chamfer btn-chamfer--gold">
                  <span className="btn-chamfer-fill">
                    View Prize Details <span aria-hidden="true">↗</span>
                  </span>
                </a>
                <button type="button" className="btn-chamfer btn-chamfer--gold-outline">
                  <span className="btn-chamfer-fill">Past Winners</span>
                </button>
                <div className="prizes-footer-rule" aria-hidden="true">
                  <span className="prizes-rule-line" />
                  <span className="prizes-rule-hashes">
                    <i />
                    <i />
                    <i />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Preserve Existing 3D ₹70,000 Hanging Stand */}
        <div className="section-visual">{visualSlot}</div>
      </div>
    </section>
  );
}
