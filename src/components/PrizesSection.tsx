import { useEffect, useRef, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { PRIZE_CARDS } from '../content/event';

type PrizeCardId = (typeof PRIZE_CARDS)[number]['id'];

function PrizeMedallionIcon({ id }: { id: string }) {
  if (id === 'pool') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <path d="M7 4.5h10v4.8a5 5 0 0 1-10 0Z" />
        <path d="M7 6.3H4.6a1.9 1.9 0 0 0-1.9 1.9c0 1.85 1.35 3.1 3.7 3.2" />
        <path d="M17 6.3h2.4a1.9 1.9 0 0 1 1.9 1.9c0 1.85-1.35 3.1-3.7 3.2" />
        <path d="M12 14.3v4.2" />
        <path d="M8.5 19.5h7" />
      </svg>
    );
  }

  if (id === 'recognitions') {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
        <circle cx="12" cy="9" r="4.6" />
        <path d="M9.4 13.1 8 20.2l4-2.1 4 2.1-1.4-7.1" />
        <path d="M12 6.8v2.2l1.6 1" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
      <path d="M12 3.5c3.2 2.4 4.8 5.6 4.8 9.2l-2.4 2.4H9.6l-2.4-2.4c0-3.6 1.6-6.8 4.8-9.2Z" />
      <circle cx="12" cy="10" r="1.5" />
      <path d="M9.6 15.1 7 18.2l2.5.4M14.4 15.1 17 18.2l-2.5.4" />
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
        stroke="url(#prizeGoldStroke)"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path d="M17 14C10 12 7 7 10 3C16 5 19 9 17 14Z" fill="url(#prizeGoldLeaf)" />
      <path d="M16 26C8 24 4 19 7 14C14 16 17 20 16 26Z" fill="url(#prizeGoldLeaf)" />
      <path d="M18 39C9 38 5 33 7 27C14 29 18 33 18 39Z" fill="url(#prizeGoldLeaf)" />
      <path d="M22 52C12 52 7 47 9 41C16 42 20 46 22 52Z" fill="url(#prizeGoldLeaf)" />
      <path d="M29 63C19 64 14 60 15 54C22 54 27 57 29 63Z" fill="url(#prizeGoldLeaf)" />
      <path d="M24 21C31 18 36 13 35 7C29 9 25 14 24 21Z" fill="url(#prizeGoldLeaf)" opacity="0.88" />
      <path d="M24 34C32 32 37 27 37 21C30 22 25 27 24 34Z" fill="url(#prizeGoldLeaf)" opacity="0.88" />
      <path d="M27 47C35 46 41 42 41 36C34 36 29 40 27 47Z" fill="url(#prizeGoldLeaf)" opacity="0.88" />
      <path d="M34 59C42 59 47 56 48 50C41 49 36 53 34 59Z" fill="url(#prizeGoldLeaf)" opacity="0.88" />
    </svg>
  );
}

export function PrizesSection({ visualSlot }: { visualSlot: ReactNode }) {
  const sectionRef = useRef<HTMLElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const heroBadgeRef = useRef<HTMLDivElement>(null);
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
          { opacity: 0.2, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.58, ease: 'power3.out' },
        );
      }

      if (heroBadgeRef.current) {
        gsap.fromTo(
          heroBadgeRef.current,
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', delay: 0.1 },
        );
      }

      const cards = PRIZE_CARDS.map((c) => colRefs.current[c.id]).filter(
        (el): el is HTMLButtonElement => Boolean(el),
      );

      gsap.fromTo(
        cards,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.08,
          ease: 'power2.out',
          delay: 0.18,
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
            {/* Dual-Tube Circular Ring with Electric Current Running Between the Two Tubes */}
            <svg
              className="prizes-dual-tube-svg"
              viewBox="0 0 760 760"
              fill="none"
              preserveAspectRatio="xMidYMid meet"
              aria-hidden="true"
            >
              <defs>
                <radialGradient id="prizeOrbBg" cx="50%" cy="48%" r="52%">
                  <stop offset="0%" stopColor="#261906" stopOpacity="0.72" />
                  <stop offset="68%" stopColor="#140c03" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#090501" stopOpacity="0.92" />
                </radialGradient>

                <linearGradient id="prizeTubeOuter" x1="8%" y1="12%" x2="92%" y2="88%">
                  <stop offset="0%" stopColor="#fff4cf" stopOpacity="0.95" />
                  <stop offset="28%" stopColor="#f5c249" stopOpacity="0.82" />
                  <stop offset="62%" stopColor="#946214" stopOpacity="0.48" />
                  <stop offset="100%" stopColor="#ffe492" stopOpacity="0.92" />
                </linearGradient>

                <linearGradient id="prizeTubeInner" x1="92%" y1="12%" x2="8%" y2="88%">
                  <stop offset="0%" stopColor="#ffe699" stopOpacity="0.9" />
                  <stop offset="35%" stopColor="#df9f2b" stopOpacity="0.72" />
                  <stop offset="72%" stopColor="#6c450c" stopOpacity="0.42" />
                  <stop offset="100%" stopColor="#fff0bd" stopOpacity="0.88" />
                </linearGradient>

                <linearGradient id="prizeGoldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff3c9" />
                  <stop offset="50%" stopColor="#f7be42" />
                  <stop offset="100%" stopColor="#a86d16" />
                </linearGradient>

                <linearGradient id="prizeGoldLeaf" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffe89c" />
                  <stop offset="55%" stopColor="#efb238" />
                  <stop offset="100%" stopColor="#9d6412" />
                </linearGradient>
              </defs>

              {/* Subtle translucent warm dark circular enclosure backing */}
              <circle cx="380" cy="380" r="348" fill="url(#prizeOrbBg)" />

              {/* Inter-tube recessed plasma channel */}
              <circle
                cx="380"
                cy="380"
                r="348"
                stroke="#ffb938"
                strokeOpacity="0.16"
                strokeWidth="22"
              />

              {/* Tick marks along outer perimeter */}
              <circle
                cx="380"
                cy="380"
                r="371"
                stroke="#ffd772"
                strokeOpacity="0.34"
                strokeWidth="2"
                strokeDasharray="2 9"
              />

              {/* Two concentric structural metallic tubes */}
              <circle cx="380" cy="380" r="359" stroke="url(#prizeTubeOuter)" strokeWidth="2.8" />
              <circle cx="380" cy="380" r="337" stroke="url(#prizeTubeInner)" strokeWidth="2.4" />

              {/* Animated Electric Current Streams Flowing Between the Two Tubes (r = 348) */}
              <circle
                cx="380"
                cy="380"
                r="348"
                pathLength="1000"
                className="prize-current-aura"
              />
              <circle
                cx="380"
                cy="380"
                r="348"
                pathLength="1000"
                className="prize-current-arc-primary"
              />
              <circle
                cx="380"
                cy="380"
                r="348"
                pathLength="1000"
                className="prize-current-arc-secondary"
              />

              {/* Zigzag High-Voltage Electric Discharge Path Inside the Dual-Tube Channel */}
              <path
                d="M 380 28 L 415 36 L 452 34 L 486 52 L 522 54 L 550 82 L 585 90 L 606 124 L 638 140 L 650 176 L 678 202 L 682 240 L 704 272 L 698 310 L 716 346 L 704 380 L 716 416 L 698 452 L 704 490 L 680 520 L 676 558 L 646 584 L 634 622 L 600 640 L 580 672 L 542 680 L 516 708 L 478 708 L 446 728 L 408 720 L 380 732 L 344 720 L 308 728 L 274 708 L 238 708 L 210 680 L 174 672 L 152 638 L 120 620 L 108 584 L 78 558 L 74 520 L 52 488 L 58 450 L 40 416 L 52 380 L 40 344 L 58 310 L 52 270 L 76 238 L 80 200 L 110 176 L 122 138 L 156 122 L 176 88 L 214 80 L 240 52 L 278 52 L 310 32 L 346 38 Z"
                pathLength="1000"
                className="prize-electric-spark-wire"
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

              {/* 2D Hero Total Prize Pool Emblem (Crystal Spires + Ribbon Wave + Wreath Badge) */}
              <div ref={heroBadgeRef} className="prize-pool-hero-wrap">
                <svg
                  className="prize-hero-ribbon-svg"
                  viewBox="0 0 560 156"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="prizeRibbonWave" x1="0%" y1="50%" x2="100%" y2="50%">
                      <stop offset="0%" stopColor="#f5bc42" stopOpacity="0" />
                      <stop offset="22%" stopColor="#ffdc7a" stopOpacity="0.88" />
                      <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
                      <stop offset="78%" stopColor="#ffdc7a" stopOpacity="0.88" />
                      <stop offset="100%" stopColor="#f5bc42" stopOpacity="0" />
                    </linearGradient>
                    <linearGradient id="prizeCrystalFacetA" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fff7da" />
                      <stop offset="52%" stopColor="#f7be42" />
                      <stop offset="100%" stopColor="#7a4c0a" />
                    </linearGradient>
                    <linearGradient id="prizeCrystalFacetB" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ffe599" />
                      <stop offset="100%" stopColor="#4f2f04" />
                    </linearGradient>
                  </defs>

                  {/* Sweeping Golden Silk Wave Behind Total Prize Badge */}
                  <path
                    d="M 10 112 C 110 128 190 12 280 20 C 370 28 450 128 550 86"
                    stroke="url(#prizeRibbonWave)"
                    strokeWidth="2.2"
                  />
                  <path
                    d="M 22 124 C 138 72 225 148 330 132 C 415 118 475 72 544 102"
                    stroke="url(#prizeRibbonWave)"
                    strokeOpacity="0.65"
                    strokeWidth="1.5"
                  />

                  {/* Left Faceted Gold Crystal Spire */}
                  <g className="prize-crystal-cluster is-left">
                    <polygon
                      points="46,74 58,42 70,74 58,84"
                      fill="url(#prizeCrystalFacetA)"
                      stroke="#fff0be"
                      strokeWidth="1"
                    />
                    <polygon points="58,42 70,74 58,84" fill="url(#prizeCrystalFacetB)" />
                    <polygon
                      points="34,78 44,58 51,78"
                      fill="#f4bd46"
                      stroke="#ffe69c"
                      strokeWidth="0.9"
                    />
                  </g>

                  {/* Right Faceted Gold Crystal Spire Cluster */}
                  <g className="prize-crystal-cluster is-right">
                    <polygon
                      points="488,78 506,18 524,78 506,92"
                      fill="url(#prizeCrystalFacetA)"
                      stroke="#fff3cb"
                      strokeWidth="1.1"
                    />
                    <polygon points="506,18 524,78 506,92" fill="url(#prizeCrystalFacetB)" />
                    <polygon
                      points="472,78 484,46 494,78"
                      fill="#ffd369"
                      stroke="#fff0be"
                      strokeWidth="0.9"
                    />
                    <polygon
                      points="518,82 532,48 542,82"
                      fill="#c9851c"
                      stroke="#ffd878"
                      strokeWidth="0.9"
                    />
                  </g>
                </svg>

                <div className="prize-pool-badge">
                  <LaurelWing />
                  <div className="prize-pool-core">
                    <span className="prize-pool-kicker">TOTAL PRIZE POOL</span>
                    <strong className="prize-pool-amount">₹70,000</strong>
                  </div>
                  <LaurelWing flip />
                  <div className="prize-badge-hashes" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              </div>

              {/* Three Connected 2D Prize Detail Columns with Crystal-Leaf Medallions */}
              <div className="prize-details-deck">
                <svg
                  className="prize-wave-connector-svg"
                  viewBox="0 0 600 44"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M 10 34 Q 100 6 196 24 T 398 22 T 590 28"
                    stroke="url(#prizeGoldStroke)"
                    strokeOpacity="0.65"
                    strokeWidth="1.4"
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
                        <span className="prize-leaf-medallion" aria-hidden="true">
                          <PrizeMedallionIcon id={card.id} />
                        </span>
                        <span className="prize-detail-heading">{card.eyebrow}</span>
                        <span className="prize-detail-value-tag">{card.value}</span>
                        <p className="prize-detail-desc">{card.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Action Bar */}
              <div className="section-actions prizes-actions-row">
                <a href="#tracks" className="btn-gold-angled">
                  View Prize Details <span aria-hidden="true">↗</span>
                </a>
                <button type="button" className="btn-gold-outline-angled">
                  Past Winners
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

        {/* Keep Existing 3D ₹70,000 Metallic Stand Unchanged */}
        <div className="section-visual">{visualSlot}</div>
      </div>
    </section>
  );
}
