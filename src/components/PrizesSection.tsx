import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { PRIZE_CARDS } from '../content/event';

type PrizeCardId = (typeof PRIZE_CARDS)[number]['id'];

function PrizeDiamondIcon({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className="prize-diamond-svg" aria-hidden="true">
      <polygon
        points="16,2 28,16 16,30 4,16"
        fill="url(#prizeGemFill)"
        stroke="#ffe8a6"
        strokeWidth="1.25"
      />
      <polygon points="16,2 28,16 16,16" fill="#fff5cf" fillOpacity="0.48" />
      <polygon points="16,16 4,16 16,30" fill="#8b590f" fillOpacity="0.52" />
      {id === 'pool' && (
        <path d="M12.5 13.2h7v2.3a3.5 3.5 0 0 1-7 0Z" stroke="#fff9e6" strokeWidth="1.35" />
      )}
      {id === 'recognitions' && (
        <circle cx="16" cy="16" r="2.6" stroke="#fff9e6" strokeWidth="1.35" />
      )}
      {id === 'opportunities' && (
        <path
          d="M16 11.8v8.4M12.6 15.2 16 11.8l3.4 3.4"
          stroke="#fff9e6"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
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
          { opacity: 1, y: 0, duration: 0.54, ease: 'power3.out' },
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
          <div ref={ringRef} className="prizes-medal-enclosure">
            {/* Complete 360° Glassy Gold Medal Enclosure + Electric Current + Bottom Clasp & Ribbons */}
            <svg
              className="prizes-medal-svg"
              viewBox="0 0 840 905"
              fill="none"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="medalGlassDisc" cx="38%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#3b2609" stopOpacity="0.72" />
                  <stop offset="46%" stopColor="#1e1304" stopOpacity="0.86" />
                  <stop offset="86%" stopColor="#120b02" stopOpacity="0.93" />
                  <stop offset="100%" stopColor="#261705" stopOpacity="0.96" />
                </radialGradient>

                <linearGradient id="medalGlassSheen" x1="12%" y1="8%" x2="68%" y2="62%">
                  <stop offset="0%" stopColor="#fff3cb" stopOpacity="0.18" />
                  <stop offset="42%" stopColor="#f5c249" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#f5c249" stopOpacity="0" />
                </linearGradient>

                <linearGradient id="medalRim360" x1="10%" y1="8%" x2="90%" y2="92%">
                  <stop offset="0%" stopColor="#fff4cf" />
                  <stop offset="28%" stopColor="#f3bd45" />
                  <stop offset="56%" stopColor="#a76e17" />
                  <stop offset="80%" stopColor="#ffd772" />
                  <stop offset="100%" stopColor="#fff2c6" />
                </linearGradient>

                <linearGradient id="medalRimInner" x1="88%" y1="12%" x2="12%" y2="88%">
                  <stop offset="0%" stopColor="#ffe79e" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#b97d1c" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#fff0bd" stopOpacity="0.92" />
                </linearGradient>

                <linearGradient id="medalRibbonGold" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#d19326" />
                  <stop offset="45%" stopColor="#f7cc64" />
                  <stop offset="100%" stopColor="#6b4308" />
                </linearGradient>

                <linearGradient id="medalClaspMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3c9" />
                  <stop offset="50%" stopColor="#eeb43a" />
                  <stop offset="100%" stopColor="#7a4c0b" />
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

              {/* Sculpted Medal Pendant Clasp + Dual Ribbon Tails at Bottom (ties ring together as a Medal) */}
              <g className="medal-bottom-assembly">
                <polygon
                  points="366,818 416,818 396,892 346,878"
                  fill="url(#medalRibbonGold)"
                  stroke="#ffe49b"
                  strokeOpacity="0.65"
                  strokeWidth="1.4"
                />
                <polygon
                  points="474,818 424,818 444,892 494,878"
                  fill="url(#medalRibbonGold)"
                  stroke="#ffe49b"
                  strokeOpacity="0.65"
                  strokeWidth="1.4"
                />
                <polygon
                  points="360,796 480,796 468,822 372,822"
                  fill="url(#medalClaspMetal)"
                  stroke="#fff5d4"
                  strokeWidth="1.5"
                />
                <polygon
                  points="420,814 436,834 420,854 404,834"
                  fill="#291804"
                  stroke="#ffe69f"
                  strokeWidth="1.8"
                />
                <circle cx="420" cy="834" r="5" fill="#ffd257" />
              </g>

              {/* Glassy Circular Medal Disc Backing */}
              <circle cx="420" cy="420" r="369" fill="url(#medalGlassDisc)" />

              {/* Diagonal Glass Specular Crescent Highlight */}
              <path
                d="M 118 282 A 326 326 0 0 1 564 118 A 340 340 0 0 0 118 282 Z"
                fill="url(#medalGlassSheen)"
              />
              <ellipse
                cx="315"
                cy="245"
                rx="215"
                ry="155"
                transform="rotate(-24 315 245)"
                fill="url(#medalGlassSheen)"
              />

              {/* Subtle Inter-Tube Channel Glow */}
              <circle
                cx="420"
                cy="420"
                r="381"
                stroke="#f5ba3b"
                strokeOpacity="0.14"
                strokeWidth="20"
              />

              {/* Complete 360° Outer Calibration Tick Marks */}
              <circle
                cx="420"
                cy="420"
                r="404"
                stroke="#ffe18c"
                strokeOpacity="0.34"
                strokeWidth="1.8"
                strokeDasharray="2 10"
              />

              {/* Complete 360° Outer & Inner Metallic Tubes (zero invisible fade-out on right!) */}
              <circle cx="420" cy="420" r="392" stroke="url(#medalRim360)" strokeWidth="2.8" />
              <circle cx="420" cy="420" r="370" stroke="url(#medalRimInner)" strokeWidth="2.2" />
              <circle
                cx="420"
                cy="420"
                r="359"
                stroke="#ffe9ac"
                strokeOpacity="0.22"
                strokeWidth="1"
              />

              {/* Smooth Restrained Golden Current Flowing Between the Two Tubes Around All 360° */}
              <circle
                cx="420"
                cy="420"
                r="381"
                pathLength="1000"
                className="prize-current-aura"
              />
              <circle
                cx="420"
                cy="420"
                r="381"
                pathLength="1000"
                className="prize-current-arc-primary"
              />
            </svg>

            {/* Centered Inscribed Content Block (Strictly inside r=358 glass bezel — zero rim collision) */}
            <div className="prizes-medal-body">
              <div className="section-eyebrow eyebrow-gold prizes-eyebrow">
                <span className="eyebrow-line" aria-hidden="true" />
                Prizes &amp; Recognition
              </div>

              <h2 className="section-title prizes-title">
                Rewards for <span className="text-gold-accent">bold ideas.</span>
              </h2>

              <p className="section-subtitle prizes-lead">
                Exciting prizes, prestigious recognitions, and real opportunities to take your ideas
                further.
              </p>

              {/* Solid Gradient-Filled Total Prize Pool Plate */}
              <div className="prize-pool-plate">
                <div className="prize-pool-plate-fill">
                  <LaurelWing />
                  <div className="prize-pool-core">
                    <span className="prize-pool-kicker">TOTAL PRIZE POOL</span>
                    <strong className="prize-pool-amount">₹70,000</strong>
                  </div>
                  <LaurelWing flip />
                </div>
              </div>

              {/* Three Solid Gradient-Filled Chamfered Detail Cards */}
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
                      <span className="prize-detail-fill">
                        <PrizeDiamondIcon id={card.id} />
                        <span className="prize-detail-heading">{card.eyebrow}</span>
                        <span className="prize-detail-desc">{card.description}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Compact Chamfered Gradient Buttons Centered Inside the Medal */}
              <div className="section-actions prizes-actions-row">
                <a href="#tracks" className="btn-chamfer btn-chamfer--gold">
                  <span className="btn-chamfer-fill">
                    View Prize Details <span aria-hidden="true">↗</span>
                  </span>
                </a>
                <button type="button" className="btn-chamfer btn-chamfer--gold-outline">
                  <span className="btn-chamfer-fill">Past Winners</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Preserve Existing 3D ₹70,000 Stand — Recentered & Framed cleanly without side clipping */}
        <div className="section-visual">{visualSlot}</div>
      </div>
    </section>
  );
}
