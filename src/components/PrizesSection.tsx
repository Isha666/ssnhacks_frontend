import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { PRIZE_CARDS } from '../content/event';

type PrizeCardId = (typeof PRIZE_CARDS)[number]['id'];

const PRIZE_INDEX: Record<string, string> = {
  pool: '01',
  recognitions: '02',
  opportunities: '03',
};

function PrizeCrestGem({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 36 36" fill="none" className="prize-crest-gem-svg" aria-hidden="true">
      <polygon
        points="18,2 32,10 32,26 18,34 4,26 4,10"
        fill="url(#prizeGemDarkBevel)"
        stroke="#ffe8a6"
        strokeWidth="1.35"
      />
      <polygon
        points="18,5 28.5,11 28.5,25 18,31 7.5,25 7.5,11"
        fill="url(#prizeGemFill)"
      />
      <polygon points="18,5 28.5,11 18,18" fill="#fff7d6" fillOpacity="0.46" />
      {id === 'pool' && (
        <path
          d="M14 14.5h8v2.6a4 4 0 0 1-8 0Zm4 6.5v2.8m-2.5 0h5"
          stroke="#1d1103"
          strokeWidth="1.65"
          strokeLinecap="round"
        />
      )}
      {id === 'recognitions' && (
        <path
          d="M18 12.2l1.65 3.35 3.7.54-2.68 2.6.63 3.68-3.3-1.74-3.3 1.74.63-3.68-2.68-2.6 3.7-.54Z"
          fill="#1d1103"
        />
      )}
      {id === 'opportunities' && (
        <path
          d="M18 12.5v10.5M13.8 16.8 18 12.5l4.2 4.3"
          stroke="#1d1103"
          strokeWidth="1.8"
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
          duration: 0.44,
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
            {/* Shared SVG Gradients for Gems, Laurels & Medal Metal */}
            <svg width="0" height="0" className="prize-svg-defs" aria-hidden="true">
              <defs>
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
                  <stop offset="0%" stopColor="#fff6d4" />
                  <stop offset="52%" stopColor="#f4bb40" />
                  <stop offset="100%" stopColor="#a36812" />
                </linearGradient>
                <linearGradient id="prizeGemDarkBevel" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#8f5a10" />
                  <stop offset="100%" stopColor="#261603" />
                </linearGradient>
                <radialGradient id="medalGlassDisc" cx="38%" cy="30%" r="72%">
                  <stop offset="0%" stopColor="#422a0a" stopOpacity="0.74" />
                  <stop offset="46%" stopColor="#1e1304" stopOpacity="0.88" />
                  <stop offset="86%" stopColor="#100901" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#281805" stopOpacity="0.97" />
                </radialGradient>
                <linearGradient id="medalGlassSheen" x1="12%" y1="8%" x2="68%" y2="62%">
                  <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.2" />
                  <stop offset="42%" stopColor="#f5c249" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#f5c249" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="medalRim360" x1="10%" y1="8%" x2="90%" y2="92%">
                  <stop offset="0%" stopColor="#fff5d4" />
                  <stop offset="28%" stopColor="#f3bd45" />
                  <stop offset="56%" stopColor="#a76e17" />
                  <stop offset="80%" stopColor="#ffd772" />
                  <stop offset="100%" stopColor="#fff2c6" />
                </linearGradient>
                <linearGradient id="medalRimInner" x1="88%" y1="12%" x2="12%" y2="88%">
                  <stop offset="0%" stopColor="#ffe79e" stopOpacity="0.92" />
                  <stop offset="50%" stopColor="#b97d1c" stopOpacity="0.75" />
                  <stop offset="100%" stopColor="#fff0bd" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id="medalRibbonLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#7a4c09" />
                  <stop offset="24%" stopColor="#e2a634" />
                  <stop offset="58%" stopColor="#f7cc64" />
                  <stop offset="100%" stopColor="#4c2d03" />
                </linearGradient>
                <linearGradient id="medalRibbonRight" x1="100%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#6b4107" />
                  <stop offset="30%" stopColor="#cf9024" />
                  <stop offset="68%" stopColor="#f8d272" />
                  <stop offset="100%" stopColor="#3c2202" />
                </linearGradient>
                <linearGradient id="medalClaspMetal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff4cf" />
                  <stop offset="48%" stopColor="#eeb43a" />
                  <stop offset="100%" stopColor="#724608" />
                </linearGradient>
              </defs>
            </svg>

            {/* Desktop & Tablet Circular 360° Glassy Gold Medal + Ribbons */}
            <svg
              className="prizes-medal-svg prizes-medal-svg--desktop"
              viewBox="0 0 840 1055"
              fill="none"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                <path id="medalEngraveArc" d="M 134 264 A 318 318 0 0 1 706 264" />
              </defs>

              {/* Long Sculpted Woven Gold Medal Ribbons Hanging Cleanly Below the Medal */}
              <g className="medal-bottom-assembly">
                <polygon
                  points="336,818 504,818 476,884 364,884"
                  fill="#190e02"
                  fillOpacity="0.88"
                />
                <polygon
                  points="332,812 420,828 386,1042 332,1004 282,1034"
                  fill="url(#medalRibbonLeft)"
                  stroke="#ffe69f"
                  strokeOpacity="0.62"
                  strokeWidth="1.5"
                />
                <polyline
                  points="348,818 308,1018"
                  stroke="#fff0be"
                  strokeOpacity="0.52"
                  strokeWidth="2.2"
                />
                <polyline
                  points="398,826 364,1026"
                  stroke="#613b05"
                  strokeOpacity="0.6"
                  strokeWidth="2"
                />
                <polygon
                  points="508,812 420,828 454,1042 508,1004 558,1034"
                  fill="url(#medalRibbonRight)"
                  stroke="#ffe69f"
                  strokeOpacity="0.62"
                  strokeWidth="1.5"
                />
                <polyline
                  points="492,818 532,1018"
                  stroke="#fff0be"
                  strokeOpacity="0.52"
                  strokeWidth="2.2"
                />
                <polyline
                  points="442,826 476,1026"
                  stroke="#5e3804"
                  strokeOpacity="0.6"
                  strokeWidth="2"
                />
                <polygon
                  points="382,818 458,818 446,930 420,906 394,930"
                  fill="url(#medalClaspMetal)"
                  stroke="#fff4d1"
                  strokeOpacity="0.72"
                  strokeWidth="1.4"
                />
                <polygon
                  points="336,790 504,790 486,826 354,826"
                  fill="url(#medalClaspMetal)"
                  stroke="#fff7da"
                  strokeWidth="1.7"
                />
                <line
                  x1="354"
                  y1="808"
                  x2="486"
                  y2="808"
                  stroke="#613a05"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
                <polygon
                  points="420,804 442,832 420,860 398,832"
                  fill="#241503"
                  stroke="#ffe8a6"
                  strokeWidth="2"
                />
                <polygon points="420,813 433,832 420,851 407,832" fill="#ffd257" fillOpacity="0.88" />
                <circle cx="420" cy="832" r="4.5" fill="#fff9e2" />
              </g>

              <circle cx="420" cy="420" r="369" fill="url(#medalGlassDisc)" />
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

              <text className="medal-engrave-text" textAnchor="middle">
                <textPath href="#medalEngraveArc" startOffset="50%">
                  ★ SSN HACKS 1.0 • NATIONAL HACKATHON HONORS ★
                </textPath>
              </text>

              <circle
                cx="420"
                cy="420"
                r="381"
                stroke="#f5ba3b"
                strokeOpacity="0.14"
                strokeWidth="20"
              />
              <circle
                cx="420"
                cy="420"
                r="404"
                stroke="#ffe18c"
                strokeOpacity="0.34"
                strokeWidth="1.8"
                strokeDasharray="2 10"
              />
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

            {/* Mobile Vertical Elongated Medallion Frame (dual tubes + animated electric current + bottom ribbons!) */}
            <svg
              className="prizes-medal-svg prizes-medal-svg--mobile"
              viewBox="0 0 380 860"
              fill="none"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <g className="medal-bottom-assembly-mobile">
                <polygon
                  points="132,742 190,754 166,854 132,832 100,850"
                  fill="url(#medalRibbonLeft)"
                  stroke="#ffe69f"
                  strokeOpacity="0.62"
                  strokeWidth="1.2"
                />
                <polygon
                  points="248,742 190,754 214,854 248,832 280,850"
                  fill="url(#medalRibbonRight)"
                  stroke="#ffe69f"
                  strokeOpacity="0.62"
                  strokeWidth="1.2"
                />
                <polygon
                  points="138,732 242,732 232,756 148,756"
                  fill="url(#medalClaspMetal)"
                  stroke="#fff7da"
                  strokeWidth="1.4"
                />
                <polygon
                  points="190,740 206,760 190,780 174,760"
                  fill="#241503"
                  stroke="#ffe8a6"
                  strokeWidth="1.6"
                />
                <circle cx="190" cy="760" r="3.5" fill="#ffd257" />
              </g>

              {/* Vertical Stadium / Shield Medallion Body with Dual Perimeter Tubes & Electric Current */}
              <rect
                x="18"
                y="18"
                width="344"
                height="726"
                rx="132"
                fill="url(#medalGlassDisc)"
              />
              <rect
                x="13"
                y="13"
                width="354"
                height="736"
                rx="137"
                stroke="#f5ba3b"
                strokeOpacity="0.14"
                strokeWidth="14"
              />
              <rect
                x="8"
                y="8"
                width="364"
                height="746"
                rx="142"
                stroke="url(#medalRim360)"
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
              />
              <rect
                x="18"
                y="18"
                width="344"
                height="726"
                rx="132"
                stroke="url(#medalRimInner)"
                strokeWidth="1.8"
                vectorEffect="non-scaling-stroke"
              />

              {/* Animated Electric Current Flowing Between Both Mobile Tubes */}
              <rect
                x="13"
                y="13"
                width="354"
                height="736"
                rx="137"
                pathLength="1000"
                className="prize-current-aura"
              />
              <rect
                x="13"
                y="13"
                width="354"
                height="736"
                rx="137"
                pathLength="1000"
                className="prize-current-arc-primary"
              />
            </svg>

            {/* Interior Details */}
            <div className="prizes-medal-body">
              <span className="prizes-mobile-crest-tag" aria-hidden="true">
                ★ SSN HACKS 1.0 HONORS ★
              </span>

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

              {/* Sculpted Dimensional Shield Crest for ₹70,000 */}
              <div className="prize-mint-crest">
                <svg
                  className="prize-mint-crest-svg"
                  viewBox="0 0 420 112"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="crestOuterBevel" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fff4cf" />
                      <stop offset="48%" stopColor="#e5a934" />
                      <stop offset="100%" stopColor="#7a4c0a" />
                    </linearGradient>
                    <linearGradient id="crestInnerRecess" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#7a4e10" stopOpacity="0.65" />
                      <stop offset="48%" stopColor="#201303" stopOpacity="0.96" />
                      <stop offset="100%" stopColor="#4f3107" stopOpacity="0.88" />
                    </linearGradient>
                  </defs>

                  <polygon
                    points="26,22 118,10 210,4 302,10 394,22 412,56 394,90 302,102 210,108 118,102 26,90 8,56"
                    fill="url(#crestOuterBevel)"
                    fillOpacity="0.3"
                    stroke="url(#crestOuterBevel)"
                    strokeWidth="1.6"
                  />
                  <polygon
                    points="30,26 120,14 210,8 300,14 390,26 406,56 390,86 300,98 210,104 120,98 30,86 14,56"
                    fill="url(#crestInnerRecess)"
                    stroke="#ffe59b"
                    strokeOpacity="0.45"
                    strokeWidth="1"
                  />
                </svg>

                <span className="prize-crest-kicker">TOTAL PRIZE POOL</span>

                <div className="prize-mint-crest-core">
                  <LaurelWing />
                  <strong className="prize-pool-amount">₹70,000</strong>
                  <LaurelWing flip />
                </div>
              </div>

              {/* Three Sculpted Podium Honor Plaques */}
              <div className="prize-podium-grid" role="list" aria-label="Prize highlights">
                {PRIZE_CARDS.map((card, idx) => {
                  const isActive = activeCard === card.id;
                  const num = PRIZE_INDEX[card.id] ?? `0${idx + 1}`;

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
                      className={`prize-plaque-btn prize-plaque-btn--${card.id} ${
                        isActive ? 'is-active' : ''
                      }`}
                      onMouseEnter={() => setHoveredCard(card.id)}
                      onMouseLeave={() => setHoveredCard(null)}
                      onFocus={() => setHoveredCard(card.id)}
                      onBlur={() => setHoveredCard(null)}
                      onClick={() => handleToggle(card.id)}
                    >
                      <span className="prize-plaque-gem-wrap" aria-hidden="true">
                        <PrizeCrestGem id={card.id} />
                      </span>

                      <span className="prize-plaque-shell">
                        <span className="prize-plaque-fill">
                          <span className="prize-plaque-sheen" aria-hidden="true" />
                          <span className="prize-plaque-num">{num}</span>
                          <span className="prize-plaque-heading">{card.eyebrow}</span>
                          <span className="prize-plaque-desc">{card.description}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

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

        {/* Preserved 3D ₹70,000 Hanging Stand */}
        <div className="section-visual">{visualSlot}</div>
      </div>
    </section>
  );
}
