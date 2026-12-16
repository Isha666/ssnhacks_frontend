import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ABOUT_PILLARS } from '../content/event';

type StageId = 'build' | 'collaborate' | 'compete';

const STAGE_ORDER: StageId[] = ['build', 'collaborate', 'compete'];

function PillarIcon({ id }: { id: StageId }) {
  if (id === 'build') {
    return (
      <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="10 8 4 14 10 20" />
        <polyline points="18 8 24 14 18 20" />
        <line x1="16" y1="6" x2="12" y2="22" />
      </svg>
    );
  }
  if (id === 'collaborate') {
    return (
      <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="14" cy="9.5" r="3" />
        <path d="M8.5 21.5c0-3 2.4-5 5.5-5s5.5 2 5.5 5" />
        <circle cx="6.5" cy="12" r="2.2" />
        <path d="M2.8 21.5c0-2.1 1.6-3.7 3.7-3.7" />
        <circle cx="21.5" cy="12" r="2.2" />
        <path d="M25.2 21.5c0-2.1-1.6-3.7-3.7-3.7" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5h10v6.5a5 5 0 0 1-10 0V5Z" />
      <path d="M9 7H5.5a2 2 0 0 0 0 4H9" />
      <path d="M19 7h3.5a2 2 0 0 1 0 4H19" />
      <path d="M14 16.5V21" />
      <path d="M9.5 22.5h9" />
    </svg>
  );
}

/**
 * Isometric symbol projected flat onto the top diamond plane of each layer.
 */
function IsoLayerGlyph({ id }: { id: StageId }) {
  if (id === 'build') {
    return (
      <g transform="scale(1.18, 0.62) rotate(-45)" stroke="#ede9fe" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="-7,-9 -16,0 -7,9" />
        <polyline points="7,-9 16,0 7,9" />
        <line x1="3" y1="-11" x2="-3" y2="11" />
      </g>
    );
  }
  if (id === 'collaborate') {
    return (
      <g transform="scale(1.16, 0.62) rotate(-45)" stroke="#f5f3ff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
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
    <g transform="scale(1.18, 0.62) rotate(-45)" stroke="#ffffff" strokeWidth="2.3" fill="none" strokeLinecap="round" strokeLinejoin="round">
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
 * Lightweight CSS + inline SVG geometric assembly station synchronized with GSAP.
 * Zero Three.js, zero extra WebGL canvases, zero backdrop-filter.
 */
export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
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

  // Pause idle CSS animations cleanly whenever #about leaves the viewport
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
      { threshold: 0.14 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Entrance sequence: assemble cube briefly before separating into suspended layers
  useEffect(() => {
    if (!hasEntered) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const frame = frameRef.current;
    const panels = STAGE_ORDER.map((id) => panelRefs.current[id]).filter(Boolean);
    const buildLayer = layerRefs.current.build;
    const collabLayer = layerRefs.current.collaborate;
    const competeLayer = layerRefs.current.compete;

    if (reducedMotion || !frame || !buildLayer || !collabLayer || !competeLayer) {
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      tl.fromTo(
        frame,
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.52, ease: 'power2.out' },
        0,
      )
        .fromTo(
          '.about-heading-reveal',
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.48, stagger: 0.08, ease: 'power2.out' },
          0.08,
        )
        .fromTo(
          panels,
          { opacity: 0, x: -24, y: 16 },
          { opacity: 1, x: 0, y: 0, duration: 0.48, stagger: 0.1, ease: 'power3.out' },
          0.16,
        );

      // Brief assembled unified block state -> separate cleanly into exploded positions
      gsap.set(buildLayer, { y: -62, opacity: 0, scale: 0.94, transformOrigin: '230px 326px' });
      gsap.set(collabLayer, { y: 0, opacity: 0, scale: 0.94, transformOrigin: '230px 218px' });
      gsap.set(competeLayer, { y: 62, opacity: 0, scale: 0.94, transformOrigin: '230px 110px' });

      tl.to(
        [buildLayer, collabLayer, competeLayer],
        { opacity: 1, scale: 1, duration: 0.4, ease: 'power2.out' },
        0.18,
      )
        .to(buildLayer, { y: 0, duration: 0.85, ease: 'power3.out' }, 0.68)
        .to(collabLayer, { y: 0, duration: 0.85, ease: 'power3.out' }, 0.68)
        .to(competeLayer, { y: 0, duration: 0.85, ease: 'power3.out' }, 0.68);
    }, sectionRef);

    return () => ctx.revert();
  }, [hasEntered]);

  // Synchronized hover/tap elevation on active layer (separate from CSS idle levitation)
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const baseLift: Record<StageId, number> = {
      build: activeStage === 'build' ? -9 : 0,
      collaborate: activeStage === 'collaborate' ? -10 : 0,
      compete: activeStage === 'compete' ? -12 : 0,
    };

    STAGE_ORDER.forEach((id) => {
      const layer = layerRefs.current[id];
      if (!layer) return;
      if (reducedMotion) {
        gsap.set(layer, { y: baseLift[id] });
      } else {
        gsap.to(layer, {
          y: baseLift[id],
          duration: 0.34,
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
        {/* Left column: Asymmetric blueprint frame + ascending assembly panels */}
        <div
          ref={frameRef}
          className={`section-content about-blueprint-frame ${activeStage ? `stage-${activeStage}` : ''}`}
        >
          <svg
            className="about-blueprint-outline"
            viewBox="0 0 760 560"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              className="bp-border-path"
              d="M 2 34 L 34 2 L 690 2 M 758 84 L 758 526 L 726 558 L 230 558 M 2 490 L 2 34"
            />
            <path className="bp-tick-path" d="M 18 14 L 54 14 M 722 544 L 744 522" />
          </svg>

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
                    className={`assembly-panel assembly-panel--${id} ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveStage(id)}
                    onMouseLeave={() => setActiveStage(null)}
                    onFocus={() => setActiveStage(id)}
                    onBlur={() => setActiveStage(null)}
                    onClick={() => handleSelectToggle(id)}
                  >
                    <span className="assembly-panel-top">
                      <span className="assembly-panel-num">{num}</span>
                      <span className="assembly-panel-icon">
                        <PillarIcon id={id} />
                      </span>
                    </span>
                    <strong className="assembly-panel-title">{item.title}</strong>
                    <span className="assembly-panel-desc">{item.description}</span>
                    <span className="assembly-panel-vents" aria-hidden="true" />
                  </button>
                );
              })}
            </div>

            {/* Illuminated conduit connecting 01 Build -> 02 Collaborate -> 03 Compete -> Assembly Cube */}
            <svg
              className="assembly-conduit-svg"
              viewBox="0 0 740 84"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path
                className={`conduit-base ${activeStage === 'build' ? 'is-lit' : ''}`}
                d="M 22 68 L 195 68 L 222 50 L 395 50"
              />
              <path
                className={`conduit-base ${activeStage === 'collaborate' ? 'is-lit' : ''}`}
                d="M 222 50 L 420 50 L 448 32 L 605 32"
              />
              <path
                className={`conduit-base ${activeStage === 'compete' ? 'is-lit' : ''}`}
                d="M 448 32 L 615 32 L 668 14 L 740 14"
              />
              <path
                pathLength={100}
                className={`conduit-pulse ${activeStage ? 'is-boosted' : ''}`}
                d="M 22 68 L 195 68 L 222 50 L 420 50 L 448 32 L 615 32 L 668 14 L 740 14"
              />
              <circle cx="96" cy="68" r="4" className={`conduit-node ${activeStage === 'build' ? 'is-lit' : ''}`} />
              <circle cx="312" cy="50" r="4" className={`conduit-node ${activeStage === 'collaborate' ? 'is-lit' : ''}`} />
              <circle cx="534" cy="32" r="4" className={`conduit-node ${activeStage === 'compete' ? 'is-lit' : ''}`} />
            </svg>
          </div>

          <div className="section-actions about-cta-row">
            <a href="#brochure" className="btn btn-lavender btn-angled">
              Learn More About SSN HACKS <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        {/* Right column: Exploded Isometric Assembly Cube + Platform + Orbiting Ring */}
        <div className="section-visual about-cube-stage">
          <div className="assembly-cube-shell">
            <div className="assembly-orbit-ring assembly-orbit-outer" aria-hidden="true" />
            <div className="assembly-orbit-ring assembly-orbit-inner" aria-hidden="true" />

            <svg
              className="assembly-cube-svg"
              viewBox="0 0 460 475"
              role="img"
              aria-label="Exploded isometric assembly cube showing Build, Collaborate, and Compete layers"
            >
              <defs>
                <linearGradient id="coreBeamGrad" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0%" stopColor="#f5f3ff" stopOpacity="0.95" />
                  <stop offset="45%" stopColor="#c4b5fd" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.18" />
                </linearGradient>

                <linearGradient id="pedestalTopGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2f244c" />
                  <stop offset="50%" stopColor="#1c1532" />
                  <stop offset="100%" stopColor="#3c2d63" />
                </linearGradient>
                <linearGradient id="pedestalRimGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#7c68ad" />
                  <stop offset="35%" stopColor="#ede9fe" />
                  <stop offset="70%" stopColor="#a78bfa" />
                  <stop offset="100%" stopColor="#5b4988" />
                </linearGradient>

                <linearGradient id="slabBuildTop" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#7c56ce" stopOpacity="0.92" />
                  <stop offset="55%" stopColor="#4c2f91" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#2e1b5c" stopOpacity="0.94" />
                </linearGradient>
                <linearGradient id="slabBuildLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#3d2378" />
                </linearGradient>
                <linearGradient id="slabBuildRight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4c2c8e" />
                  <stop offset="100%" stopColor="#1e103f" />
                </linearGradient>

                <linearGradient id="slabCollabTop" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#c4b5fd" stopOpacity="0.86" />
                  <stop offset="52%" stopColor="#7e5fd1" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#4c328d" stopOpacity="0.92" />
                </linearGradient>
                <linearGradient id="slabCollabLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ddd6fe" />
                  <stop offset="100%" stopColor="#6c4db5" />
                </linearGradient>
                <linearGradient id="slabCollabRight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6e50b8" />
                  <stop offset="100%" stopColor="#2c1b59" />
                </linearGradient>

                <linearGradient id="slabCompeteTop" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#f5f3ff" stopOpacity="0.92" />
                  <stop offset="48%" stopColor="#b59cf2" stopOpacity="0.86" />
                  <stop offset="100%" stopColor="#6549ad" stopOpacity="0.9" />
                </linearGradient>
                <linearGradient id="slabCompeteLeft" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#9982d8" />
                </linearGradient>
                <linearGradient id="slabCompeteRight" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8970cc" />
                  <stop offset="100%" stopColor="#3e2a74" />
                </linearGradient>

                <linearGradient id="arcShieldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#d8ccf9" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#7c5cd0" stopOpacity="0.06" />
                </linearGradient>
              </defs>

              <g className="cube-pedestal">
                <ellipse cx="230" cy="422" rx="146" ry="42" fill="#120c24" stroke="url(#pedestalRimGrad)" strokeWidth="2.2" />
                <ellipse cx="230" cy="414" rx="146" ry="40" fill="url(#pedestalTopGrad)" stroke="#d8ccf9" strokeOpacity="0.65" strokeWidth="1.4" />
                <ellipse cx="230" cy="414" rx="112" ry="30" fill="none" stroke="#c4b5fd" strokeOpacity="0.55" strokeWidth="1.5" />
                <ellipse cx="230" cy="414" rx="68" ry="17" fill="none" stroke="#f5f3ff" strokeOpacity="0.72" strokeWidth="1.2" />
                <ellipse cx="230" cy="414" rx="22" ry="6" fill="#ede9fe" fillOpacity="0.88" />
              </g>

              <path
                d="M 64 166 Q 48 214 66 254 L 96 234 Q 82 200 96 154 Z"
                fill="url(#arcShieldGrad)"
                stroke="#d8ccf9"
                strokeOpacity="0.42"
                strokeWidth="1"
              />
              <path
                d="M 382 174 Q 402 240 374 314 L 348 296 Q 370 236 356 188 Z"
                fill="url(#arcShieldGrad)"
                stroke="#d8ccf9"
                strokeOpacity="0.42"
                strokeWidth="1"
              />

              <g className="cube-core-beam">
                <rect x="223" y="96" width="14" height="318" rx="7" fill="url(#coreBeamGrad)" opacity="0.34" />
                <line x1="230" y1="94" x2="230" y2="414" stroke="#f5f3ff" strokeWidth="3.2" strokeLinecap="round" opacity="0.85" />
              </g>

              {/* Layer 1 (Foundation): BUILD */}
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
                  <polygon points="126,326 230,374 230,392 126,344" fill="url(#slabBuildLeft)" stroke="#c4b5fd" strokeOpacity="0.5" strokeWidth="1" />
                  <polygon points="334,326 230,374 230,392 334,344" fill="url(#slabBuildRight)" stroke="#8b5cf6" strokeOpacity="0.45" strokeWidth="1" />
                  <polygon points="230,278 334,326 230,374 126,326" fill="url(#slabBuildTop)" stroke="#e9d5ff" strokeWidth="1.8" />
                  <polygon points="230,287 318,326 230,365 142,326" fill="none" stroke="#ffffff" strokeOpacity="0.24" strokeWidth="1" />
                  <g transform="translate(230, 326)">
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
                  <polygon points="126,218 230,266 230,284 126,236" fill="url(#slabCollabLeft)" stroke="#ede9fe" strokeOpacity="0.6" strokeWidth="1" />
                  <polygon points="334,218 230,266 230,284 334,236" fill="url(#slabCollabRight)" stroke="#a78bfa" strokeOpacity="0.5" strokeWidth="1" />
                  <polygon points="230,170 334,218 230,266 126,218" fill="url(#slabCollabTop)" stroke="#f3e8ff" strokeWidth="1.9" />
                  <polygon points="230,179 318,218 230,257 142,218" fill="none" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1" />
                  <g transform="translate(230, 218)">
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
                  <polygon points="126,110 230,158 230,176 126,128" fill="url(#slabCompeteLeft)" stroke="#ffffff" strokeOpacity="0.72" strokeWidth="1" />
                  <polygon points="334,110 230,158 230,176 334,128" fill="url(#slabCompeteRight)" stroke="#c4b5fd" strokeOpacity="0.55" strokeWidth="1" />
                  <polygon points="230,62 334,110 230,158 126,110" fill="url(#slabCompeteTop)" stroke="#ffffff" strokeWidth="2.1" />
                  <polygon points="230,71 318,110 230,149 142,110" fill="none" stroke="#ffffff" strokeOpacity="0.38" strokeWidth="1" />
                  <g transform="translate(230, 110)">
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
