import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT_PILLARS } from '../content/event';

gsap.registerPlugin(ScrollTrigger);

type StageId = (typeof ABOUT_PILLARS)[number]['id'];

const STAGE_ORDER: Record<StageId, number> = {
  build: 0,
  collaborate: 1,
  compete: 2,
};

const STAGE_INDEX_LABEL: Record<StageId, string> = {
  build: '01',
  collaborate: '02',
  compete: '03',
};

const CONDUIT_NODE_COORDS: Record<StageId, { x: number; y: number; pathToLaunchpad: string }> = {
  build: {
    x: 116,
    y: 120,
    pathToLaunchpad: 'M 116 120 L 258 120 L 292 100 L 496 100 L 530 78 L 760 78 L 835 124 L 915 124',
  },
  collaborate: {
    x: 362,
    y: 100,
    pathToLaunchpad: 'M 362 100 L 496 100 L 530 78 L 760 78 L 835 124 L 915 124',
  },
  compete: {
    x: 604,
    y: 78,
    pathToLaunchpad: 'M 604 78 L 760 78 L 835 124 L 915 124',
  },
};

const MOBILE_NODE_Y: Record<StageId, { y: number; pathToLaunchpad: string }> = {
  build: { y: 42, pathToLaunchpad: 'M 14 42 L 14 316' },
  collaborate: { y: 124, pathToLaunchpad: 'M 14 124 L 14 316' },
  compete: { y: 206, pathToLaunchpad: 'M 14 206 L 14 316' },
};

function PillarIcon({ id, className }: { id: StageId; className?: string }) {
  if (id === 'build') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <path d="M8.5 7 3.5 12l5 5" />
        <path d="M15.5 7l5 5-5 5" />
        <path d="M13.5 5 10.5 19" />
      </svg>
    );
  }

  if (id === 'collaborate') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.95"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <circle cx="12" cy="8" r="2.6" />
        <path d="M7.6 18.5c0-2.4 1.95-4.1 4.4-4.1s4.4 1.7 4.4 4.1" />
        <circle cx="5.7" cy="10.2" r="2" />
        <path d="M2.6 18.5c0-1.7 1.3-3 3.1-3" />
        <circle cx="18.3" cy="10.2" r="2" />
        <path d="M21.4 18.5c0-1.7-1.3-3-3.1-3" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.95"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M7 4.5h10v4.8a5 5 0 0 1-10 0Z" />
      <path d="M7 6.3H4.6a1.9 1.9 0 0 0-1.9 1.9c0 1.85 1.35 3.1 3.7 3.2" />
      <path d="M17 6.3h2.4a1.9 1.9 0 0 1 1.9 1.9c0 1.85-1.35 3.1-3.7 3.2" />
      <path d="M12 14.3v4.2" />
      <path d="M8.5 19.5h7" />
    </svg>
  );
}

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const rollerRef = useRef<HTMLDivElement>(null);
  const panelRefs = useRef<Record<StageId, HTMLButtonElement | null>>({
    build: null,
    collaborate: null,
    compete: null,
  });
  const plateRefs = useRef<Record<StageId, HTMLButtonElement | null>>({
    build: null,
    collaborate: null,
    compete: null,
  });
  const rocketWrapRef = useRef<HTMLDivElement>(null);
  const rocketShipRef = useRef<SVGGElement>(null);
  const rocketPlumeRef = useRef<SVGGElement>(null);
  const rocketHaloRef = useRef<HTMLDivElement>(null);
  const rocketTethersRef = useRef<SVGSVGElement>(null);

  const [hoveredStage, setHoveredStage] = useState<StageId | null>(null);
  const [selectedStage, setSelectedStage] = useState<StageId | null>('collaborate');
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);

  const activeStage = hoveredStage ?? selectedStage;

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

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const frame = frameRef.current;
    if (!section || !frame) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const ctx = gsap.context(() => {
      const orderedPlates = ABOUT_PILLARS.map((pillar) => plateRefs.current[pillar.id]).filter(
        (el): el is HTMLButtonElement => Boolean(el),
      );
      const scrollBands = gsap.utils.toArray<HTMLElement>('[data-scroll-band]', frame);

      gsap.set(frame, {
        clipPath: 'inset(0% 0% 96% 0%)',
        y: -14,
        scaleY: 0.96,
        opacity: 0.85,
        transformOrigin: 'top center',
      });
      gsap.set(scrollBands, { opacity: 0.15, y: -12 });
      if (rollerRef.current) {
        gsap.set(rollerRef.current, { top: '4%', opacity: 1 });
      }
      if (rocketWrapRef.current) {
        gsap.set(rocketWrapRef.current, { y: 24, opacity: 0.45 });
      }
      gsap.set(orderedPlates, { scale: 0.88, opacity: 0.25 });

      /* Phase 1: Scroll INTO #about -> Unroll Paper Scroll & Ink/Reveal Contents */
      const enterTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 74%',
          end: 'top 14%',
          scrub: 0.45,
          invalidateOnRefresh: true,
        },
      });

      enterTl.to(frame, {
        clipPath: 'inset(0% 0% 0% 0%)',
        y: 0,
        scaleY: 1,
        opacity: 1,
        duration: 1,
        ease: 'none',
      });

      if (rollerRef.current) {
        enterTl.fromTo(
          rollerRef.current,
          { top: '3%', opacity: 1 },
          {
            top: '99%',
            duration: 0.9,
            ease: 'none',
            immediateRender: true,
          },
          0,
        );
        enterTl.to(
          rollerRef.current,
          {
            opacity: 0,
            duration: 0.12,
            ease: 'power1.out',
          },
          0.88,
        );
      }

      enterTl.to(
        scrollBands,
        {
          opacity: 1,
          y: 0,
          duration: 0.34,
          stagger: 0.16,
          ease: 'power2.out',
        },
        0.08,
      );

      if (rocketWrapRef.current) {
        enterTl.to(
          rocketWrapRef.current,
          {
            y: 0,
            opacity: 1,
            duration: 0.82,
            ease: 'power2.out',
          },
          0.16,
        );
      }

      enterTl.to(
        orderedPlates,
        {
          scale: 1,
          opacity: 1,
          duration: 0.65,
          stagger: 0.1,
          ease: 'power2.out',
        },
        0.25,
      );

      /* Phase 2: Scroll OUT OF #about -> Rocket Launches Upward & Exits Off-Screen */
      const launchTl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 18%',
          end: 'bottom 22%',
          scrub: 0.35,
          invalidateOnRefresh: true,
        },
      });

      if (rocketPlumeRef.current) {
        launchTl.to(
          rocketPlumeRef.current,
          {
            scaleY: 2.35,
            opacity: 1,
            transformOrigin: '230px 314px',
            duration: 0.5,
            ease: 'power1.in',
          },
          0,
        );
      }

      if (rocketShipRef.current) {
        launchTl.to(
          rocketShipRef.current,
          {
            y: -860,
            duration: 1,
            ease: 'power2.in',
          },
          0,
        );
        launchTl.to(
          rocketShipRef.current,
          {
            opacity: 0,
            duration: 0.18,
            ease: 'none',
          },
          0.82,
        );
      }

      if (rocketTethersRef.current) {
        launchTl.to(
          rocketTethersRef.current,
          {
            opacity: 0.18,
            duration: 0.45,
            ease: 'none',
          },
          0.08,
        );
      }

      if (rocketHaloRef.current) {
        launchTl.to(
          rocketHaloRef.current,
          {
            scale: 1.08,
            opacity: 0.42,
            duration: 0.65,
            ease: 'none',
          },
          0.12,
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const handleToggleSelect = (id: StageId) => {
    setSelectedStage((current) => (current === id ? null : id));
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      className={`content-section about-section ${inView ? 'is-in-view' : 'is-paused'} ${
        hasEntered ? 'has-entered' : ''
      } ${activeStage ? `stage-${activeStage}-active` : ''}`}
      aria-labelledby="about-heading"
    >
      <div className="section-grid about-grid">
        <div className="section-content about-content-col">
          <div className="about-scroll-stage">
            <div ref={frameRef} className="about-hex-enclosure">
              {/* Shared Never-Hidden SVG Gradients for Both Desktop & Mobile Hexagon Enclosures */}
            <svg width="0" height="0" className="prize-svg-defs" aria-hidden="true">
              <defs>
                <linearGradient id="hexFrameFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3c3274" stopOpacity="0.88" />
                  <stop offset="52%" stopColor="#201a48" stopOpacity="0.84" />
                  <stop offset="100%" stopColor="#322866" stopOpacity="0.90" />
                </linearGradient>
                <linearGradient id="hexFrameGloss" x1="0%" y1="0%" x2="80%" y2="75%">
                  <stop offset="0%" stopColor="#f4efff" stopOpacity="0.24" />
                  <stop offset="38%" stopColor="#c7b5ff" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#a68cff" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="hexFrameBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="48%" stopColor="#c2d4ff" stopOpacity="0.74" />
                  <stop offset="100%" stopColor="#f2ecff" stopOpacity="0.94" />
                </linearGradient>
              </defs>
            </svg>

            {/* Desktop Chamfered Hexagon Card — Cool Glossy Frosted Silver-Indigo Contrast Over GLSL */}
            <svg
              className="about-hex-frame-svg about-hex-frame-svg--desktop"
              viewBox="0 0 860 660"
              preserveAspectRatio="none"
              aria-hidden="true"
            >

              <polygon
                points="38,24 132,24 150,10 308,10 326,24 812,24 846,72 846,588 812,636 530,636 512,648 340,648 322,636 46,636 14,588 14,72"
                fill="url(#hexFrameFill)"
                stroke="url(#hexFrameBorder)"
                strokeWidth="1.8"
                vectorEffect="non-scaling-stroke"
              />
              <polygon
                points="38,24 132,24 150,10 308,10 326,24 620,24 280,340 14,380 14,72"
                fill="url(#hexFrameGloss)"
              />

              <path
                d="M 14 114 L 14 72 L 38 24 L 92 24"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.6"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M 764 636 L 812 636 L 846 588 L 846 540"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.6"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            {/* Mobile Compact Chamfered Hexagon SVG Card (floats compactly over GLSL background!) */}
            <svg
              className="about-hex-frame-svg about-hex-frame-svg--mobile"
              viewBox="0 0 360 560"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <polygon
                points="24,10 92,10 104,2 204,2 216,10 336,10 352,28 352,532 336,550 226,550 214,558 146,558 134,550 24,550 8,532 8,28"
                fill="url(#hexFrameFill)"
                stroke="url(#hexFrameBorder)"
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
              />
              <polygon
                points="24,10 92,10 104,2 204,2 216,10 310,10 140,220 8,260 8,28"
                fill="url(#hexFrameGloss)"
              />
              <path
                d="M 8 64 L 8 28 L 24 10 L 58 10"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M 302 550 L 336 550 L 352 532 L 352 496"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <div className="about-hex-inner">
              <div data-scroll-band="header">
                <div className="about-kicker-row">
                  <span className="section-eyebrow">ABOUT THE IMPOSSIBLE.</span>
                  <span className="about-hex-telemetry" aria-hidden="true">
                    SSN // BAY 01
                  </span>
                </div>

                <h2 id="about-heading" className="section-title">
                  A platform to develop, build and ship{' '}
                  <span className="text-accent">bold ideas.</span>
                </h2>
              </div>

              <p data-scroll-band="lead" className="section-lead about-lead">
                SSN HACKS is the{' '}
                <strong className="about-lead-highlight">
                  flagship hackathon of SSN College of Engineering
                </strong>{' '}
                — a <strong className="about-lead-highlight">24-hour launchbay</strong> for
                builders, designers and problem-solvers to turn concepts into live products.
              </p>

              <div data-scroll-band="assembly" className="about-assembly-line">
                {/* Mobile Vertical Conduit Spine (flows through cards directly down into Rocket stage) */}
                <svg
                  className="mobile-conduit-svg"
                  viewBox="0 0 28 320"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M 14 26 L 14 316" className="conduit-rail-bg" />
                  <path d="M 14 26 L 14 316" className="conduit-rail-idle" />

                  {activeStage && (
                    <>
                      <path
                        key={`m-glow-${activeStage}`}
                        d={MOBILE_NODE_Y[activeStage].pathToLaunchpad}
                        className="conduit-forward-glow"
                      />
                      <path
                        key={`m-core-${activeStage}`}
                        d={MOBILE_NODE_Y[activeStage].pathToLaunchpad}
                        className="conduit-forward-core"
                      />
                      <path
                        key={`m-pulse-${activeStage}`}
                        d={MOBILE_NODE_Y[activeStage].pathToLaunchpad}
                        className="conduit-forward-pulse"
                      />
                    </>
                  )}

                  {ABOUT_PILLARS.map((pillar) => {
                    const node = MOBILE_NODE_Y[pillar.id];
                    const isSource = activeStage === pillar.id;
                    const isLit =
                      activeStage !== null &&
                      STAGE_ORDER[pillar.id] >= STAGE_ORDER[activeStage];

                    return (
                      <g
                        key={pillar.id}
                        className={`conduit-node ${isSource ? 'is-source' : ''} ${
                          isLit ? 'is-lit' : ''
                        }`}
                      >
                        <line x1="14" y1={node.y} x2="27" y2={node.y} className="conduit-drop-stem" />
                        <circle cx="14" cy={node.y} r="6.5" className="conduit-node-halo" />
                        <circle cx="14" cy={node.y} r="3.2" className="conduit-node-core" />
                      </g>
                    );
                  })}
                </svg>

                <div className="about-panels-stepped" role="list" aria-label="Hackathon stages">
                  {ABOUT_PILLARS.map((pillar) => {
                    const isActive = activeStage === pillar.id;
                    const stepIndex = STAGE_ORDER[pillar.id];
                    const indexCode = STAGE_INDEX_LABEL[pillar.id];

                    return (
                      <button
                        key={pillar.id}
                        ref={(el) => {
                          panelRefs.current[pillar.id] = el;
                        }}
                        type="button"
                        role="listitem"
                        aria-pressed={selectedStage === pillar.id}
                        data-stage={pillar.id}
                        style={{ '--step-index': stepIndex } as React.CSSProperties}
                        className={`crystal-card-btn crystal-card-btn--${pillar.id} ${
                          isActive ? 'is-active' : ''
                        }`}
                        onMouseEnter={() => setHoveredStage(pillar.id)}
                        onMouseLeave={() => setHoveredStage(null)}
                        onFocus={() => setHoveredStage(pillar.id)}
                        onBlur={() => setHoveredStage(null)}
                        onClick={() => handleToggleSelect(pillar.id)}
                      >
                        <div className="crystal-card-tab">
                          <span className="crystal-card-tab-fill">
                            <span className="crystal-card-tab-icon">
                              <PillarIcon id={pillar.id} className="pillar-icon-svg" />
                            </span>
                            <span className="crystal-card-index">{indexCode}</span>
                          </span>
                        </div>

                        <div className="crystal-card-body">
                          <div className="crystal-card-fill">
                            <span className="crystal-card-edge-light" aria-hidden="true" />
                            <h3 className="crystal-card-title">{pillar.title}</h3>
                            <p className="crystal-card-copy">{pillar.description}</p>
                            <div className="crystal-card-ice-bars" aria-hidden="true">
                              <span />
                              <span />
                              <span />
                              <span />
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Desktop Forward Conduit Wire — Bridged Directly Into Rocket Launchpad Base! */}
                <svg
                  className="forward-conduit-svg"
                  viewBox="0 0 920 144"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="forwardWireBase" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#9d7eff" stopOpacity="0.34" />
                      <stop offset="60%" stopColor="#c7b2ff" stopOpacity="0.62" />
                      <stop offset="100%" stopColor="#b5ebff" stopOpacity="0.92" />
                    </linearGradient>
                  </defs>

                  <path
                    d="M 116 120 L 258 120 L 292 100 L 496 100 L 530 78 L 760 78 L 835 124 L 915 124"
                    className="conduit-rail-bg"
                  />

                  <path
                    d="M 116 120 L 258 120 L 292 100 L 496 100 L 530 78 L 760 78 L 835 124 L 915 124"
                    className="conduit-rail-idle"
                  />

                  {activeStage && (
                    <>
                      <path
                        key={`glow-${activeStage}`}
                        d={CONDUIT_NODE_COORDS[activeStage].pathToLaunchpad}
                        className="conduit-forward-glow"
                      />
                      <path
                        key={`core-${activeStage}`}
                        d={CONDUIT_NODE_COORDS[activeStage].pathToLaunchpad}
                        className="conduit-forward-core"
                      />
                      <path
                        key={`pulse-${activeStage}`}
                        d={CONDUIT_NODE_COORDS[activeStage].pathToLaunchpad}
                        className="conduit-forward-pulse"
                      />
                    </>
                  )}

                  {ABOUT_PILLARS.map((pillar) => {
                    const node = CONDUIT_NODE_COORDS[pillar.id];
                    const isNodeActive = activeStage === pillar.id;
                    const isDownstream =
                      activeStage !== null &&
                      STAGE_ORDER[pillar.id] >= STAGE_ORDER[activeStage];

                    return (
                      <g
                        key={pillar.id}
                        className={`conduit-node ${isNodeActive ? 'is-source' : ''} ${
                          isDownstream ? 'is-lit' : ''
                        }`}
                      >
                        <line
                          x1={node.x}
                          y1={node.y - 24}
                          x2={node.x}
                          y2={node.y}
                          className="conduit-drop-stem"
                        />
                        <circle cx={node.x} cy={node.y} r="9.5" className="conduit-node-halo" />
                        <circle cx={node.x} cy={node.y} r="4.2" className="conduit-node-core" />
                      </g>
                    );
                  })}

                  {/* Connector plug Docked on Launchpad Side */}
                  <circle cx="915" cy="124" r="7" fill="#b5ebff" fillOpacity="0.32" />
                  <circle cx="915" cy="124" r="3.5" fill="#ffffff" />
                </svg>
              </div>

              <div data-scroll-band="cta" className="section-cta-row about-cta-row">
                <a href="#brochure" className="btn-chamfer btn-chamfer--lavender">
                  <span className="btn-chamfer-fill">
                    <span>Explore SSN HACKS</span>
                    <span className="btn-angled-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </span>
                </a>
                <span className="about-sync-hint">
                  {activeStage
                    ? `Stage ${STAGE_INDEX_LABEL[activeStage]} linked to launchpad`
                    : 'Tap or hover any block to power rocket orbit'}
                </span>
              </div>
            </div>
            </div>

            {/* Physical 3D Paper Scroll Drum Roller Riding the Unrolling Bottom Lip */}
            <div ref={rollerRef} className="about-paper-roller" aria-hidden="true">
              <span className="paper-roller-shadow" />
              <span className="paper-roller-cap is-left" />
              <span className="paper-roller-drum" />
              <span className="paper-roller-cap is-right" />
            </div>
          </div>

          {/* Mobile Vertical Bridge Wire Linking Card Output Port Directly Down into Rocket Stage */}
          <svg
            className="about-mobile-umbilical-svg"
            viewBox="0 0 60 54"
            fill="none"
            aria-hidden="true"
          >
            <path d="M 30 0 L 30 52" className="conduit-rail-bg" />
            <path d="M 30 0 L 30 52" className="conduit-rail-idle" />
            {activeStage && (
              <>
                <path d="M 30 0 L 30 52" className="conduit-forward-glow" />
                <path d="M 30 0 L 30 52" className="conduit-forward-core" />
                <path d="M 30 0 L 30 52" className="conduit-forward-pulse" />
              </>
            )}
            <circle cx="30" cy="4" r="5" fill="#d9ccff" />
            <path d="M 22 40 L 30 50 L 38 40" className="conduit-arrow-head" />
          </svg>
        </div>

        <div className="section-visual about-rocket-stage">
          <div className="rocket-scene-shell">
            <div ref={rocketHaloRef} className="rocket-orbital-halo" aria-hidden="true">
              <span className="rocket-orbit-track" />
              <span className="rocket-orbit-sweep" />
            </div>

            {/* Orbital Tether Anchors Connecting All 3 Plates Directly Onto the Ring Around Rocket */}
            <svg
              ref={rocketTethersRef}
              className="rocket-orbit-tethers-svg"
              viewBox="0 0 490 540"
              fill="none"
              aria-hidden="true"
            >
              {/* Collaborate upper-left orbital arc -> rocket waist */}
              <path
                d="M 102 128 Q 148 168 190 212"
                className={`rocket-tether-line ${activeStage === 'collaborate' ? 'is-lit' : ''}`}
              />
              {/* Build lower-left orbital arc -> launchpad core */}
              <path
                d="M 96 384 Q 144 416 196 436"
                className={`rocket-tether-line ${activeStage === 'build' ? 'is-lit' : ''}`}
              />
              {/* Compete upper-right orbital arc -> rocket upper wing */}
              <path
                d="M 388 188 Q 344 218 294 238"
                className={`rocket-tether-line ${activeStage === 'compete' ? 'is-lit' : ''}`}
              />
              <circle cx="102" cy="128" r="4.5" className={`tether-dot ${activeStage === 'collaborate' ? 'is-lit' : ''}`} />
              <circle cx="96" cy="384" r="4.5" className={`tether-dot ${activeStage === 'build' ? 'is-lit' : ''}`} />
              <circle cx="388" cy="188" r="4.5" className={`tether-dot ${activeStage === 'compete' ? 'is-lit' : ''}`} />
            </svg>

            <div className="rocket-svg-rig" ref={rocketWrapRef}>
              <svg
                className="rocket-launch-svg"
                viewBox="0 0 460 540"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-label="SSN HACKS Launching Rocket Assembly"
              >
                <defs>
                  <linearGradient id="hullSilverLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="48%" stopColor="#dad2ff" />
                    <stop offset="100%" stopColor="#8f78cc" />
                  </linearGradient>
                  <linearGradient id="hullSilverRight" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#d4c6ff" />
                    <stop offset="55%" stopColor="#6f53b5" />
                    <stop offset="100%" stopColor="#2a1a52" />
                  </linearGradient>
                  <linearGradient id="hullCoreChamber" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#5b3ea8" />
                    <stop offset="50%" stopColor="#23144a" />
                    <stop offset="100%" stopColor="#462887" />
                  </linearGradient>
                  <linearGradient id="noseCap" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="65%" stopColor="#cdbaff" />
                    <stop offset="100%" stopColor="#6a4bb8" />
                  </linearGradient>
                  <linearGradient id="finLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ede4ff" />
                    <stop offset="100%" stopColor="#7559ba" />
                  </linearGradient>
                  <linearGradient id="finRight" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#9c80eb" />
                    <stop offset="100%" stopColor="#2e1c59" />
                  </linearGradient>
                  <linearGradient id="plumeCore" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="30%" stopColor="#cce8ff" />
                    <stop offset="72%" stopColor="#b088ff" stopOpacity="0.88" />
                    <stop offset="100%" stopColor="#8d68ff" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="plumeBeam" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#98d8ff" stopOpacity="0.92" />
                    <stop offset="65%" stopColor="#b898ff" stopOpacity="0.52" />
                    <stop offset="100%" stopColor="#8c68ff" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="padDeckTop" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#432a7d" />
                    <stop offset="50%" stopColor="#7353bd" />
                    <stop offset="100%" stopColor="#352063" />
                  </linearGradient>
                  <linearGradient id="padRimMetallic" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#2b194d" />
                    <stop offset="28%" stopColor="#dcd0ff" />
                    <stop offset="55%" stopColor="#9072d9" />
                    <stop offset="82%" stopColor="#e8dcff" />
                    <stop offset="100%" stopColor="#241442" />
                  </linearGradient>
                </defs>

                {/* Launchpad Pedestal */}
                <g className="rocket-launchpad-base">
                  <ellipse cx="230" cy="462" rx="166" ry="32" stroke="#a68dff" strokeOpacity="0.28" strokeWidth="1.2" />
                  <ellipse cx="230" cy="462" rx="134" ry="24" stroke="#c3e7ff" strokeOpacity="0.4" strokeWidth="1.4" strokeDasharray="18 8 6 8" />

                  <path
                    d="M 104 454 L 114 434 L 346 434 L 356 454 C 356 474 300 486 230 486 C 160 486 104 474 104 454 Z"
                    fill="url(#padRimMetallic)"
                    stroke="#cbb7ff"
                    strokeOpacity="0.55"
                    strokeWidth="1.3"
                  />

                  <ellipse
                    cx="230"
                    cy="434"
                    rx="116"
                    ry="23"
                    fill="url(#padDeckTop)"
                    stroke="#ede4ff"
                    strokeOpacity="0.65"
                    strokeWidth="1.4"
                  />
                  <ellipse
                    cx="230"
                    cy="434"
                    rx="82"
                    ry="15"
                    fill="#1d103c"
                    stroke="#c2abff"
                    strokeOpacity="0.72"
                    strokeWidth="1.4"
                  />
                  <ellipse
                    cx="230"
                    cy="434"
                    rx="46"
                    ry="9"
                    fill="#88cfff"
                    fillOpacity="0.28"
                    stroke="#e7f5ff"
                    strokeWidth="1.5"
                  />

                  <rect x="196" y="467" width="68" height="4" rx="2" fill="#a2e6ff" />
                  <rect x="150" y="462" width="24" height="3.5" rx="1.75" fill="#d3bdff" />
                  <rect x="286" y="462" width="24" height="3.5" rx="1.75" fill="#d3bdff" />

                  <g className="launchpad-circuit-traces">
                    <path d="M 164 434 L 164 388 L 182 370" />
                    <path d="M 192 430 L 192 362" />
                    <path d="M 268 430 L 268 362" />
                    <path d="M 296 434 L 296 388 L 278 370" />
                    <circle cx="182" cy="368" r="3" fill="#c7e8ff" />
                    <circle cx="192" cy="358" r="3" fill="#e5d7ff" />
                    <circle cx="268" cy="358" r="3" fill="#e5d7ff" />
                    <circle cx="278" cy="368" r="3" fill="#c7e8ff" />
                  </g>
                </g>

                {/* Rocket Vessel + Ignition Plume Group That Blasts Off Upward Upon Scroll Exit */}
                <g ref={rocketShipRef} className="rocket-vessel-launch">
                  <g ref={rocketPlumeRef} className="rocket-thruster-plume">
                    <polygon points="205,314 255,314 274,434 186,434" fill="url(#plumeBeam)" />
                    <polygon points="218,314 242,314 247,432 213,432" fill="url(#plumeCore)" />
                    <rect x="227" y="314" width="6" height="118" fill="#ffffff" fillOpacity="0.88" />
                  </g>

                  <g className="rocket-vessel-float">
                  <polygon
                    points="182,216 140,282 152,306 184,266"
                    fill="url(#finLeft)"
                    stroke="#f3edff"
                    strokeOpacity="0.85"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="278,216 320,282 308,306 276,266"
                    fill="url(#finRight)"
                    stroke="#cbb5ff"
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="230,240 218,304 242,304"
                    fill="#9b7cf0"
                    stroke="#f2ebff"
                    strokeOpacity="0.75"
                    strokeWidth="1.1"
                  />

                  <polygon
                    points="198,288 262,288 256,304 204,304"
                    fill="#321f5e"
                    stroke="#dccdff"
                    strokeOpacity="0.78"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="204,304 256,304 264,316 196,316"
                    fill="#a88ef5"
                    stroke="#ffffff"
                    strokeOpacity="0.82"
                    strokeWidth="1.2"
                  />

                  <polygon
                    points="230,52 178,128 176,256 202,290 230,290"
                    fill="url(#hullSilverLeft)"
                    stroke="#ffffff"
                    strokeOpacity="0.82"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="230,52 282,128 284,256 258,290 230,290"
                    fill="url(#hullSilverRight)"
                    stroke="#cdb9ff"
                    strokeOpacity="0.72"
                    strokeWidth="1.2"
                  />

                  <polygon
                    points="230,26 192,102 230,118"
                    fill="url(#noseCap)"
                    stroke="#ffffff"
                    strokeOpacity="0.92"
                    strokeWidth="1.3"
                  />
                  <polygon
                    points="230,26 268,102 230,118"
                    fill="#8766db"
                    stroke="#dfd2ff"
                    strokeOpacity="0.82"
                    strokeWidth="1.3"
                  />

                  <polygon
                    points="230,126 262,150 262,212 230,234 198,212 198,150"
                    fill="url(#hullCoreChamber)"
                    stroke="#e7dcff"
                    strokeWidth="1.8"
                  />
                  <polygon
                    points="230,136 254,155 254,207 230,224 206,207 206,155"
                    fill="none"
                    stroke="#9ee2ff"
                    strokeOpacity="0.58"
                    strokeWidth="1.1"
                  />

                  <path
                    d="M 222 169 L 212 180 L 222 191 M 238 169 L 248 180 L 238 191 M 233 165 L 227 195"
                    stroke="#ffffff"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  <line x1="202" y1="248" x2="220" y2="248" stroke="#c3e7ff" strokeWidth="2" />
                  <line x1="240" y1="248" x2="258" y2="248" stroke="#e4d6ff" strokeWidth="2" />
                  <line x1="230" y1="26" x2="230" y2="126" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1.1" />
                  </g>
                </g>
              </svg>
            </div>

            {/* Three Synchronized Pillar Plates Orbiting Around the Rocket on ALL Viewports! */}
            <div className="rocket-plates-orbit" aria-label="Orbiting hackathon pillar plates">
              {ABOUT_PILLARS.map((pillar) => {
                const isActive = activeStage === pillar.id;
                const indexCode = STAGE_INDEX_LABEL[pillar.id];

                return (
                  <button
                    key={pillar.id}
                    ref={(el) => {
                      plateRefs.current[pillar.id] = el;
                    }}
                    type="button"
                    data-plate={pillar.id}
                    aria-pressed={selectedStage === pillar.id}
                    aria-label={`${indexCode} ${pillar.title}`}
                    className={`orbit-pillar-plate orbit-pillar-plate--${pillar.id} ${
                      isActive ? 'is-active' : ''
                    }`}
                    onMouseEnter={() => setHoveredStage(pillar.id)}
                    onMouseLeave={() => setHoveredStage(null)}
                    onFocus={() => setHoveredStage(pillar.id)}
                    onBlur={() => setHoveredStage(null)}
                    onClick={() => handleToggleSelect(pillar.id)}
                  >
                    <span className="orbit-plate-fill">
                      <span className="orbit-plate-icon">
                        <span className="orbit-plate-icon-fill">
                          <PillarIcon id={pillar.id} className="orbit-plate-svg" />
                        </span>
                      </span>
                      <span className="orbit-plate-meta">
                        <span className="orbit-plate-num">{indexCode}</span>
                        <span className="orbit-plate-name">{pillar.title}</span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
