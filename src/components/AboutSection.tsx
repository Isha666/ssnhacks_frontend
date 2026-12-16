import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ABOUT_PILLARS } from '../content/event';

type StageId = 'build' | 'collaborate' | 'compete';

const STAGE_ORDER: StageId[] = ['build', 'collaborate', 'compete'];

function PillarIcon({ id }: { id: StageId }) {
  if (id === 'build') {
    return (
      <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="10 8 4 14 10 20" />
        <polyline points="18 8 24 14 18 20" />
        <line x1="16" y1="6" x2="12" y2="22" />
      </svg>
    );
  }
  if (id === 'collaborate') {
    return (
      <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="14" cy="9.5" r="3" />
        <path d="M8.5 21.5c0-3 2.4-5 5.5-5s5.5 2 5.5 5" />
        <circle cx="6.2" cy="12" r="2.2" />
        <path d="M2.5 21.5c0-2.1 1.6-3.7 3.7-3.7" />
        <circle cx="21.8" cy="12" r="2.2" />
        <path d="M25.5 21.5c0-2.1-1.6-3.7-3.7-3.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5h10v6.5a5 5 0 0 1-10 0V5Z" />
      <path d="M9 7H5.5a2 2 0 0 0 0 4H9" />
      <path d="M19 7h3.5a2 2 0 0 1 0 4H19" />
      <path d="M14 16.5V21" />
      <path d="M9.5 22.5h9" />
    </svg>
  );
}

/**
 * Isometric symbol lying flat in perspective on each translucent ice slab.
 */
function IsoLayerGlyph({ id }: { id: StageId }) {
  if (id === 'build') {
    return (
      <g transform="scale(1.22, 0.64) rotate(-45)" stroke="#ffffff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="-7,-9 -16,0 -7,9" />
        <polyline points="7,-9 16,0 7,9" />
        <line x1="3" y1="-11" x2="-3" y2="11" />
      </g>
    );
  }
  if (id === 'collaborate') {
    return (
      <g transform="scale(1.2, 0.64) rotate(-45)" stroke="#ffffff" strokeWidth="2.3" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="0" cy="-7" r="4" />
        <path d="M-8,8 C-8,2 8,2 8,8" />
        <circle cx="-11" cy="-2" r="2.8" />
        <path d="M-16,9 C-16,5 -12,4 -10,4" />
        <circle cx="11" cy="-2" r="2.8" />
        <path d="M16,9 C16,5 12,4 10,4" />
      </g>
    );
  }
  return (
    <g transform="scale(1.22, 0.64) rotate(-45)" stroke="#ffffff" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M-8,-10 H8 V-1 C8,4 4.5,7 0,7 C-4.5,7 -8,4 -8,-1 Z" />
      <path d="M-8,-8 H-13 C-13,-3 -10,-2 -8,-2" />
      <path d="M8,-8 H13 C13,-3 10,-2 8,-2" />
      <line x1="0" y1="7" x2="0" y2="13" />
      <line x1="-6" y1="13" x2="6" y2="13" />
    </g>
  );
}

/**
 * 02 — About Section: "The Impossible Assembly"
 * Frosted-ice slanted blocks, glowing plasma current wire, and thick translucent
 * isometric assembly slabs anchored over a ribbed metallic pedestal.
 */
export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const layerRefs = useRef<Record<StageId, SVGGElement | null>>({
    build: null,
    collaborate: null,
    compete: null,
  });
  const panelRefs = useRef<Record<StageId, HTMLButtonElement | null>>({
    build: null,
    collaborate: null,
    compete: null,
  });

  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [activeStage, setActiveStage] = useState<StageId | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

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
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Entrance: reveal heading + slide slanted ice blocks sequentially + assemble->explode cube
  useEffect(() => {
    if (!hasEntered) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const panels = STAGE_ORDER.map((id) => panelRefs.current[id]).filter(Boolean);
    const buildLayer = layerRefs.current.build;
    const collabLayer = layerRefs.current.collaborate;
    const competeLayer = layerRefs.current.compete;

    if (reducedMotion || !buildLayer || !collabLayer || !competeLayer) {
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.fromTo(
        '.about-heading-reveal',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' },
        0,
      ).fromTo(
        panels,
        { opacity: 0, x: -20, y: 14 },
        { opacity: 1, x: 0, y: 0, duration: 0.5, stagger: 0.1, ease: 'power3.out' },
        0.12,
      );

      gsap.set(buildLayer, { y: -56, opacity: 0, scale: 0.94, transformOrigin: '230px 318px' });
      gsap.set(collabLayer, { y: 0, opacity: 0, scale: 0.94, transformOrigin: '230px 218px' });
      gsap.set(competeLayer, { y: 56, opacity: 0, scale: 0.94, transformOrigin: '230px 116px' });

      tl.to(
        [buildLayer, collabLayer, competeLayer],
        { opacity: 1, scale: 1, duration: 0.42, ease: 'power2.out' },
        0.16,
      )
        .to(buildLayer, { y: 0, duration: 0.8, ease: 'power3.out' }, 0.66)
        .to(collabLayer, { y: 0, duration: 0.8, ease: 'power3.out' }, 0.66)
        .to(competeLayer, { y: 0, duration: 0.8, ease: 'power3.out' }, 0.66);
    }, sectionRef);

    return () => ctx.revert();
  }, [hasEntered]);

  // Synchronized hover/tap elevation for active ice slab
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const liftMap: Record<StageId, number> = {
      build: activeStage === 'build' ? -10 : 0,
      collaborate: activeStage === 'collaborate' ? -11 : 0,
      compete: activeStage === 'compete' ? -12 : 0,
    };

    STAGE_ORDER.forEach((id) => {
      const layer = layerRefs.current[id];
      if (!layer) return;
      if (reducedMotion) {
        gsap.set(layer, { y: liftMap[id] });
      } else {
        gsap.to(layer, {
          y: liftMap[id],
          duration: 0.32,
          ease: 'power2.out',
          overwrite: 'auto',
        });
      }
    });
  }, [activeStage]);

  const handleSelectToggle = (id: StageId) => {
    setActiveStage((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="about"
      ref={sectionRef}
      className={`section about-section ${inView ? 'is-in-view' : 'is-paused'}`}
    >
      <div className="section-grid about-grid">
        {/* Left column: Clean editorial typography + 3 slanted frosted-ice blocks + glowing current wire */}
        <div className={`section-content about-content-col ${activeStage ? `stage-${activeStage}` : ''}`}>
          <div className="section-eyebrow eyebrow-lavender about-heading-reveal">
            <span className="eyebrow-line" aria-hidden="true" />
            About the Impossible.
          </div>

          <h2 className="section-title about-heading-reveal">
            A platform to develop,
            <br />
            build and ship <span className="accent-lavender">bold ideas.</span>
          </h2>

          <p className="about-lead about-heading-reveal">
            SSN HACKS is the flagship hackathon of SSN College of
            Engineering — a 24-hour platform for builders, designers and
            problem-solvers to push the boundaries of what&apos;s possible.
          </p>

          <div className="about-assembly-line">
            <div className="about-panels-stepped" role="group" aria-label="Hackathon assembly pillars">
              {ABOUT_PILLARS.map((item, idx) => {
                const id = item.id as StageId;
                const isActive = activeStage === id;
                const num = String(idx + 1).padStart(2, '0');
                return (
                  <button
                    key={item.id}
                    ref={(el) => {
                      panelRefs.current[id] = el;
                    }}
                    type="button"
                    aria-pressed={isActive}
                    className={`ice-block-btn ice-block-btn--${id} ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveStage(id)}
                    onMouseLeave={() => setActiveStage(null)}
                    onFocus={() => setActiveStage(id)}
                    onBlur={() => setActiveStage(null)}
                    onClick={() => handleSelectToggle(id)}
                  >
                    <span className="ice-block-shell" aria-hidden="true">
                      <span className="ice-block-bevel" />
                      <span className="ice-block-sheen" />
                    </span>

                    <span className="ice-block-inner">
                      <span className="ice-block-top">
                        <span className="ice-block-num">{num}</span>
                        <span className="ice-block-icon">
                          <PillarIcon id={id} />
                        </span>
                      </span>
                      <strong className="ice-block-title">{item.title}</strong>
                      <span className="ice-block-desc">{item.description}</span>
                      <span className="ice-block-vents" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Glowing stepped plasma wire running directly under the 3 ice blocks into the cube pedestal */}
            <svg
              className="assembly-wire-svg"
              viewBox="0 0 820 110"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="wireGlowGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#a78bfa" />
                  <stop offset="45%" stopColor="#e9d5ff" />
                  <stop offset="100%" stopColor="#ffffff" />
                </linearGradient>
                <radialGradient id="starSparkGrad">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="32%" stopColor="#e9d5ff" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Soft outer ambient aura sheath */}
              <path
                className="wire-aura"
                d="M 10 92 L 222 92 L 266 72 L 456 72 L 502 52 L 664 52 L 772 20 L 820 20"
              />
              {/* Metallic under-channel */}
              <path
                className="wire-track"
                d="M 10 92 L 222 92 L 266 72 L 456 72 L 502 52 L 664 52 L 772 20 L 820 20"
              />
              {/* Bright continuous energized core */}
              <path
                className={`wire-core ${activeStage ? 'is-active' : ''}`}
                d="M 10 92 L 222 92 L 266 72 L 456 72 L 502 52 L 664 52 L 772 20 L 820 20"
              />
              {/* Segment overlays for active block */}
              <path
                className={`wire-segment ${activeStage === 'build' ? 'is-lit' : ''}`}
                d="M 10 92 L 222 92 L 266 72"
              />
              <path
                className={`wire-segment ${activeStage === 'collaborate' ? 'is-lit' : ''}`}
                d="M 266 72 L 456 72 L 502 52"
              />
              <path
                className={`wire-segment ${activeStage === 'compete' ? 'is-lit' : ''}`}
                d="M 502 52 L 664 52 L 772 20 L 820 20"
              />
              {/* Traveling light pulse */}
              <path
                pathLength={100}
                className={`wire-pulse ${activeStage ? 'is-boosted' : ''}`}
                d="M 10 92 L 222 92 L 266 72 L 456 72 L 502 52 L 664 52 L 772 20 L 820 20"
              />

              {/* Three bright star-orb energy nodes beneath Build, Collaborate, and Compete */}
              <g className={`wire-orb ${activeStage === 'build' ? 'is-lit' : ''}`} transform="translate(128, 92)">
                <circle r="18" fill="url(#starSparkGrad)" />
                <ellipse rx="14" ry="2.2" fill="#ffffff" opacity="0.85" />
                <circle r="4.8" fill="#ffffff" />
              </g>
              <g className={`wire-orb ${activeStage === 'collaborate' ? 'is-lit' : ''}`} transform="translate(362, 72)">
                <circle r="18" fill="url(#starSparkGrad)" />
                <ellipse rx="14" ry="2.2" fill="#ffffff" opacity="0.85" />
                <circle r="4.8" fill="#ffffff" />
              </g>
              <g className={`wire-orb ${activeStage === 'compete' ? 'is-lit' : ''}`} transform="translate(585, 52)">
                <circle r="18" fill="url(#starSparkGrad)" />
                <ellipse rx="14" ry="2.2" fill="#ffffff" opacity="0.85" />
                <circle r="4.8" fill="#ffffff" />
              </g>
            </svg>
          </div>

          <div className="section-actions about-cta-row">
            <a href="#brochure" className="btn btn-lavender btn-angled">
              Learn More About SSN HACKS <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        {/* Right column: Thick Translucent Crystal Assembly Cube + Ribbed Metallic Pedestal */}
        <div className="section-visual about-cube-stage">
          <div className="assembly-cube-shell">
            <div className="assembly-orbit-ring assembly-orbit-outer" aria-hidden="true" />
            <div className="assembly-orbit-ring assembly-orbit-inner" aria-hidden="true" />

            <svg
              className="assembly-cube-svg"
              viewBox="0 0 460 480"
              role="img"
              aria-label="Exploded frosted-ice isometric assembly cube with Build, Collaborate, and Compete layers"
            >
              <defs>
                {/* Pedestal emitter flare + central light column */}
                <radialGradient id="pedestalEmitterGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                  <stop offset="32%" stopColor="#e9d5ff" stopOpacity="0.92" />
                  <stop offset="72%" stopColor="#8b5cf6" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#5b21b6" stopOpacity="0" />
                </radialGradient>

                <linearGradient id="coreBeamColumn" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="50%" stopColor="#d8b4fe" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#c4b5fd" stopOpacity="0.22" />
                </linearGradient>

                {/* Pedestal cylinder side + top concentric grooves */}
                <linearGradient id="pedestalSkirtGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#120d22" />
                  <stop offset="20%" stopColor="#5c4a8d" />
                  <stop offset="38%" stopColor="#e9d5ff" />
                  <stop offset="55%" stopColor="#261c42" />
                  <stop offset="80%" stopColor="#7c66b8" />
                  <stop offset="100%" stopColor="#140e26" />
                </linearGradient>
                <pattern id="pedestalRibs" width="10" height="40" patternUnits="userSpaceOnUse">
                  <rect width="4" height="40" fill="#ffffff" fillOpacity="0.09" />
                  <rect x="4" width="6" height="40" fill="#090514" fillOpacity="0.34" />
                </pattern>
                <linearGradient id="pedestalTopSurface" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#35265c" />
                  <stop offset="50%" stopColor="#17102c" />
                  <stop offset="100%" stopColor="#463375" />
                </linearGradient>

                {/* Ice Slab 1 (Foundation — Build): Deep amethyst + glowing internal magenta-violet center */}
                <radialGradient id="iceBuildTop" cx="50%" cy="62%" r="65%">
                  <stop offset="0%" stopColor="#d8b4fe" stopOpacity="0.92" />
                  <stop offset="46%" stopColor="#7c3aed" stopOpacity="0.82" />
                  <stop offset="100%" stopColor="#2e1065" stopOpacity="0.94" />
                </radialGradient>
                <linearGradient id="iceBuildLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#c084fc" stopOpacity="0.92" />
                  <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.96" />
                </linearGradient>
                <linearGradient id="iceBuildRight" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6d28d9" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#1e0b42" stopOpacity="0.98" />
                </linearGradient>

                {/* Ice Slab 2 (Middle — Collaborate): Translucent crystal violet so white glyph pops */}
                <radialGradient id="iceCollabTop" cx="50%" cy="54%" r="65%">
                  <stop offset="0%" stopColor="#8b6ae3" stopOpacity="0.88" />
                  <stop offset="52%" stopColor="#5b3aa8" stopOpacity="0.86" />
                  <stop offset="100%" stopColor="#2c175e" stopOpacity="0.95" />
                </radialGradient>
                <linearGradient id="iceCollabLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#6c4db5" stopOpacity="0.95" />
                </linearGradient>
                <linearGradient id="iceCollabRight" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#6e50b8" stopOpacity="0.94" />
                  <stop offset="100%" stopColor="#261350" stopOpacity="0.98" />
                </linearGradient>

                {/* Ice Slab 3 (Crown — Compete): Smoked lavender-silver crystal top with bright frosted rim */}
                <radialGradient id="iceCompeteTop" cx="48%" cy="48%" r="70%">
                  <stop offset="0%" stopColor="#6c59a1" stopOpacity="0.9" />
                  <stop offset="50%" stopColor="#463578" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#25194a" stopOpacity="0.95" />
                </radialGradient>
                <linearGradient id="iceCompeteLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
                  <stop offset="100%" stopColor="#947ed4" stopOpacity="0.94" />
                </linearGradient>
                <linearGradient id="iceCompeteRight" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#816ac4" stopOpacity="0.94" />
                  <stop offset="100%" stopColor="#2e1d5c" stopOpacity="0.98" />
                </linearGradient>

                <linearGradient id="arcWallGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#e9d5ff" stopOpacity="0.44" />
                  <stop offset="50%" stopColor="#a78bfa" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#4c1d95" stopOpacity="0.04" />
                </linearGradient>
              </defs>

              {/* Circular metallic ribbed pedestal base */}
              <g className="cube-pedestal">
                {/* Cylindrical skirt */}
                <path
                  d="M 80 412 L 80 434 A 150 42 0 0 0 380 434 L 380 412 Z"
                  fill="url(#pedestalSkirtGrad)"
                  stroke="#a78bfa"
                  strokeOpacity="0.6"
                  strokeWidth="1.4"
                />
                <path
                  d="M 80 412 L 80 434 A 150 42 0 0 0 380 434 L 380 412 Z"
                  fill="url(#pedestalRibs)"
                />
                {/* Top metallic disc with concentric glowing tracks */}
                <ellipse cx="230" cy="412" rx="150" ry="42" fill="url(#pedestalTopSurface)" stroke="#f3e8ff" strokeWidth="1.8" />
                <ellipse cx="230" cy="412" rx="122" ry="34" fill="none" stroke="#c4b5fd" strokeOpacity="0.58" strokeWidth="1.4" />
                <ellipse cx="230" cy="412" rx="84" ry="23" fill="none" stroke="#f5f3ff" strokeOpacity="0.82" strokeWidth="1.5" />
                <ellipse cx="230" cy="412" rx="44" ry="12" fill="none" stroke="#ffffff" strokeOpacity="0.9" strokeWidth="1.2" />
                {/* Emitter core hotspot */}
                <ellipse cx="230" cy="412" rx="54" ry="16" fill="url(#pedestalEmitterGlow)" />
              </g>

              {/* Translucent curved glass fins flanking the cube */}
              <path
                d="M 56 174 Q 36 226 58 268 L 92 246 Q 74 214 92 162 Z"
                fill="url(#arcWallGrad)"
                stroke="#e9d5ff"
                strokeOpacity="0.48"
                strokeWidth="1.1"
              />
              <path
                d="M 392 178 Q 418 242 384 320 L 352 298 Q 378 240 362 192 Z"
                fill="url(#arcWallGrad)"
                stroke="#e9d5ff"
                strokeOpacity="0.48"
                strokeWidth="1.1"
              />

              {/* Central vertical plasma beam uniting base & slabs */}
              <g className="cube-core-beam">
                <rect x="218" y="96" width="24" height="316" rx="12" fill="url(#coreBeamColumn)" opacity="0.45" />
                <line x1="230" y1="96" x2="230" y2="412" stroke="#ffffff" strokeWidth="3.6" strokeLinecap="round" opacity="0.92" />
              </g>

              {/* Layer 1 (Foundation): BUILD — chunky rounded-corner ice slab (26px thick bevel wall) */}
              <g
                ref={(el) => {
                  layerRefs.current.build = el;
                }}
                className={`cube-layer cube-layer--build ${activeStage === 'build' ? 'is-lit' : ''}`}
                onMouseEnter={() => setActiveStage('build')}
                onMouseLeave={() => setActiveStage(null)}
                onClick={() => handleSelectToggle('build')}
              >
                <g className="cube-layer-bob cube-layer-bob--build">
                  {/* Thick Left ice wall */}
                  <polygon points="118,320 230,374 230,400 118,346" fill="url(#iceBuildLeft)" stroke="#e9d5ff" strokeOpacity="0.65" strokeWidth="1.2" />
                  {/* Thick Right ice wall */}
                  <polygon points="342,320 230,374 230,400 342,346" fill="url(#iceBuildRight)" stroke="#a78bfa" strokeOpacity="0.55" strokeWidth="1.2" />
                  {/* Frosted ice top face */}
                  <polygon points="230,266 342,320 230,374 118,320" fill="url(#iceBuildTop)" stroke="#f5f3ff" strokeWidth="2" strokeLinejoin="round" />
                  {/* Inner crystalline bevel frame */}
                  <polygon points="230,275 325,320 230,365 135,320" fill="none" stroke="#ffffff" strokeOpacity="0.34" strokeWidth="1.1" />
                  <g transform="translate(230, 320)">
                    <IsoLayerGlyph id="build" />
                  </g>
                </g>
              </g>

              {/* Layer 2 (Middle): COLLABORATE */}
              <g
                ref={(el) => {
                  layerRefs.current.collaborate = el;
                }}
                className={`cube-layer cube-layer--collaborate ${activeStage === 'collaborate' ? 'is-lit' : ''}`}
                onMouseEnter={() => setActiveStage('collaborate')}
                onMouseLeave={() => setActiveStage(null)}
                onClick={() => handleSelectToggle('collaborate')}
              >
                <g className="cube-layer-bob cube-layer-bob--collaborate">
                  <polygon points="118,216 230,270 230,296 118,242" fill="url(#iceCollabLeft)" stroke="#f5f3ff" strokeOpacity="0.72" strokeWidth="1.2" />
                  <polygon points="342,216 230,270 230,296 342,242" fill="url(#iceCollabRight)" stroke="#c4b5fd" strokeOpacity="0.58" strokeWidth="1.2" />
                  <polygon points="230,162 342,216 230,270 118,216" fill="url(#iceCollabTop)" stroke="#ffffff" strokeWidth="2.1" strokeLinejoin="round" />
                  <polygon points="230,171 325,216 230,261 135,216" fill="none" stroke="#ffffff" strokeOpacity="0.4" strokeWidth="1.1" />
                  <g transform="translate(230, 216)">
                    <IsoLayerGlyph id="collaborate" />
                  </g>
                </g>
              </g>

              {/* Layer 3 (Crown): COMPETE */}
              <g
                ref={(el) => {
                  layerRefs.current.compete = el;
                }}
                className={`cube-layer cube-layer--compete ${activeStage === 'compete' ? 'is-lit' : ''}`}
                onMouseEnter={() => setActiveStage('compete')}
                onMouseLeave={() => setActiveStage(null)}
                onClick={() => handleSelectToggle('compete')}
              >
                <g className="cube-layer-bob cube-layer-bob--compete">
                  <polygon points="118,112 230,166 230,192 118,138" fill="url(#iceCompeteLeft)" stroke="#ffffff" strokeOpacity="0.86" strokeWidth="1.3" />
                  <polygon points="342,112 230,166 230,192 342,138" fill="url(#iceCompeteRight)" stroke="#ddd6fe" strokeOpacity="0.65" strokeWidth="1.2" />
                  <polygon points="230,58 342,112 230,166 118,112" fill="url(#iceCompeteTop)" stroke="#ffffff" strokeWidth="2.3" strokeLinejoin="round" />
                  <polygon points="230,67 325,112 230,157 135,112" fill="none" stroke="#ffffff" strokeOpacity="0.52" strokeWidth="1.2" />
                  <g transform="translate(230, 112)">
                    <IsoLayerGlyph id="compete" />
                  </g>
                </g>
              </g>
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
