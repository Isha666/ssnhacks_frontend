import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ABOUT_PILLARS } from '../content/event';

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
    y: 122,
    pathToLaunchpad: 'M 116 122 L 258 122 L 292 102 L 496 102 L 530 80 L 728 80 L 800 50',
  },
  collaborate: {
    x: 362,
    y: 102,
    pathToLaunchpad: 'M 362 102 L 496 102 L 530 80 L 728 80 L 800 50',
  },
  compete: {
    x: 604,
    y: 80,
    pathToLaunchpad: 'M 604 80 L 728 80 L 800 50',
  },
};

const MOBILE_NODE_Y: Record<StageId, { y: number; pathToLaunchpad: string }> = {
  build: { y: 68, pathToLaunchpad: 'M 16 68 L 16 426' },
  collaborate: { y: 204, pathToLaunchpad: 'M 16 204 L 16 426' },
  compete: { y: 340, pathToLaunchpad: 'M 16 340 L 16 426' },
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

  const [hoveredStage, setHoveredStage] = useState<StageId | null>(null);
  const [selectedStage, setSelectedStage] = useState<StageId | null>(null);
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

  useEffect(() => {
    if (!hasEntered || !sectionRef.current) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const ctx = gsap.context(() => {
      if (frameRef.current) {
        gsap.fromTo(
          frameRef.current,
          { opacity: 0.2, y: 16 },
          { opacity: 1, y: 0, duration: 0.54, ease: 'power3.out' },
        );
      }

      const orderedPanels = ABOUT_PILLARS.map((pillar) => panelRefs.current[pillar.id]).filter(
        (el): el is HTMLButtonElement => Boolean(el),
      );

      gsap.fromTo(
        orderedPanels,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.08,
          ease: 'power2.out',
          delay: 0.08,
        },
      );

      if (rocketWrapRef.current) {
        gsap.fromTo(
          rocketWrapRef.current,
          { y: 20, opacity: 0.25 },
          {
            y: 0,
            opacity: 1,
            duration: 0.62,
            ease: 'power3.out',
            delay: 0.1,
          },
        );
      }

      const orderedPlates = ABOUT_PILLARS.map((pillar) => plateRefs.current[pillar.id]).filter(
        (el): el is HTMLButtonElement => Boolean(el),
      );

      gsap.fromTo(
        orderedPlates,
        { scale: 0.9, opacity: 0 },
        {
          scale: 1,
          opacity: 1,
          duration: 0.48,
          stagger: 0.08,
          ease: 'power2.out',
          delay: 0.16,
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [hasEntered]);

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
          <div ref={frameRef} className="about-hex-enclosure">
            {/* Desktop Clean Architectural Chamfer Frame (non-scaling uniform border) */}
            <svg
              className="about-hex-frame-svg"
              viewBox="0 0 860 660"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="hexFrameFill" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#d2bcff" stopOpacity="0.22" />
                  <stop offset="48%" stopColor="#8b62ea" stopOpacity="0.10" />
                  <stop offset="100%" stopColor="#c4a6ff" stopOpacity="0.19" />
                </linearGradient>
                <linearGradient id="hexFrameGloss" x1="0%" y1="0%" x2="85%" y2="75%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.18" />
                  <stop offset="38%" stopColor="#dfd0ff" stopOpacity="0.06" />
                  <stop offset="100%" stopColor="#b597ff" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="hexFrameBorder" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
                  <stop offset="50%" stopColor="#c4a6ff" stopOpacity="0.62" />
                  <stop offset="100%" stopColor="#f4edff" stopOpacity="0.9" />
                </linearGradient>
              </defs>

              <polygon
                points="38,24 132,24 150,10 308,10 326,24 812,24 846,72 846,588 812,636 530,636 512,648 340,648 322,636 46,636 14,588 14,72"
                fill="url(#hexFrameFill)"
                stroke="url(#hexFrameBorder)"
                strokeWidth="1.6"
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
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d="M 764 636 L 812 636 L 846 588 L 846 540"
                fill="none"
                stroke="#ffffff"
                strokeWidth="2.4"
                vectorEffect="non-scaling-stroke"
              />
            </svg>

            <div className="about-hex-inner">
              <div className="about-kicker-row">
                <span className="section-eyebrow">ABOUT THE IMPOSSIBLE.</span>
                <span className="about-hex-telemetry" aria-hidden="true">
                  SSN // LAUNCH BAY 01
                </span>
              </div>

              <h2 id="about-heading" className="section-title">
                A platform to develop, build and ship{' '}
                <span className="text-accent">bold ideas.</span>
              </h2>

              <p className="section-lead about-lead">
                SSN HACKS is the{' '}
                <strong className="about-lead-highlight">
                  flagship hackathon of SSN College of Engineering
                </strong>{' '}
                — a <strong className="about-lead-highlight">24-hour launchbay</strong> for
                builders, designers and problem-solvers to turn concepts into live products.
              </p>

              <div className="about-assembly-line">
                {/* Mobile Vertical Conduit Rail (always visible alongside cards on <= 680px) */}
                <svg
                  className="mobile-conduit-svg"
                  viewBox="0 0 32 436"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d="M 16 44 L 16 426" className="conduit-rail-bg" />
                  <path d="M 16 44 L 16 426" className="conduit-rail-idle" />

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
                        <line x1="16" y1={node.y} x2="31" y2={node.y} className="conduit-drop-stem" />
                        <circle cx="16" cy={node.y} r="7.5" className="conduit-node-halo" />
                        <circle cx="16" cy={node.y} r="3.6" className="conduit-node-core" />
                      </g>
                    );
                  })}

                  <path d="M 9 416 L 16 428 L 23 416" className="conduit-arrow-head" />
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
                        {/* Layered 2-Polygon Tab (complete stroke along every angled side) */}
                        <div className="crystal-card-tab">
                          <span className="crystal-card-tab-fill">
                            <span className="crystal-card-tab-icon">
                              <PillarIcon id={pillar.id} className="pillar-icon-svg" />
                            </span>
                            <span className="crystal-card-index">{indexCode}</span>
                          </span>
                        </div>

                        {/* Layered 2-Polygon Body (complete stroke along all 6 sides) */}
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

                {/* Desktop Forward-Only Conduit Wire */}
                <svg
                  className="forward-conduit-svg"
                  viewBox="0 0 800 144"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="forwardWireBase" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#9d7eff" stopOpacity="0.34" />
                      <stop offset="60%" stopColor="#c7b2ff" stopOpacity="0.58" />
                      <stop offset="100%" stopColor="#e5f0ff" stopOpacity="0.88" />
                    </linearGradient>
                    <linearGradient id="forwardWireActive" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#ffffff" />
                      <stop offset="32%" stopColor="#d8bfff" />
                      <stop offset="100%" stopColor="#9be2ff" />
                    </linearGradient>
                  </defs>

                  <path
                    d="M 116 122 L 258 122 L 292 102 L 496 102 L 530 80 L 728 80 L 800 50"
                    className="conduit-rail-bg"
                  />

                  <path
                    d="M 116 122 L 258 122 L 292 102 L 496 102 L 530 80 L 728 80 L 800 50"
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

                  <path d="M 784 60 L 800 50 L 786 38" className="conduit-arrow-head" />
                </svg>
              </div>

              <div className="section-cta-row about-cta-row">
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
                    ? `Stage ${STAGE_INDEX_LABEL[activeStage]} illuminated on launch orbit`
                    : 'Tap or hover any block to route power to orbit'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="section-visual about-rocket-stage">
          <div className="rocket-scene-shell">
            <div className="rocket-orbital-halo" aria-hidden="true">
              <span className="rocket-orbit-track" />
              <span className="rocket-orbit-sweep" />
            </div>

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

                {/* Rocket Thruster Exhaust Plume */}
                <g className="rocket-thruster-plume">
                  <polygon points="205,314 255,314 274,434 186,434" fill="url(#plumeBeam)" />
                  <polygon points="218,314 242,314 247,432 213,432" fill="url(#plumeCore)" />
                  <rect x="227" y="314" width="6" height="118" fill="#ffffff" fillOpacity="0.88" />
                </g>

                {/* Faceted Launching Rocket */}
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
              </svg>
            </div>

            {/* Three Synchronized Pillar Plates (orbit cleanly clear on desktop, dock cleanly below on mobile) */}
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
