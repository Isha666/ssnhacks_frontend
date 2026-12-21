import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT_PILLARS, EVENT_META } from '../content/event';

gsap.registerPlugin(ScrollTrigger);

type StageId = (typeof ABOUT_PILLARS)[number]['id'];

const STAGE_INDEX_LABEL: Record<StageId, string> = {
  build: '01',
  collaborate: '02',
  compete: '03',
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

      gsap.set(frame, {
        clipPath: 'inset(0% 0% 96% 0%)',
        y: -14,
        opacity: 0.85,
        transformOrigin: 'top center',
      });
      if (rollerRef.current) gsap.set(rollerRef.current, { top: '4%', y: -14 });
      if (rocketWrapRef.current) {
        gsap.set(rocketWrapRef.current, { y: 24, opacity: 0.45 });
      }
      gsap.set(orderedPlates, { scale: 0.88, opacity: 0.25 });

      /* Unroll the whole sheet over roughly a viewport of travel, rather than
         finishing while the section is still entering the screen. Taller sheets
         get a proportionate range so phone layouts remain visibly scroll-driven. */
      const enterTl = gsap.timeline({
        scrollTrigger: {
          trigger: frame,
          start: () => window.innerWidth <= 680
            ? section.getBoundingClientRect().top + window.scrollY - window.innerHeight * .95
            : 'top 90%',
          end: () => window.innerWidth <= 680
            ? section.getBoundingClientRect().top + window.scrollY - 66
            : `+=${Math.max(window.innerHeight * 0.95, frame.offsetHeight * 0.9)}`,
          scrub: 0.55,
          invalidateOnRefresh: true,
        },
      });

      enterTl.to(frame, {
        clipPath: 'inset(0% 0% 0% 0%)',
        y: 0,
        opacity: 1,
        duration: 1,
        ease: 'none',
      });

      if (rollerRef.current) {
        enterTl.to(rollerRef.current, { top: '96%', y: 0, duration: 1, ease: 'none' }, 0);
      }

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

      // The shared beam journey now carries the vessel out of this launchpad.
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
          <div className="manifest-stage">
            <article ref={frameRef} className="launch-manifest" aria-label="SSN HACKS event introduction">
              <svg className="manifest-sheet" viewBox="0 0 1000 800" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="manifest-lavender" x1="0" y1="0" x2="1" y2=".85">
                    <stop stopColor="#d3b4f2" stopOpacity=".65" />
                    <stop offset=".25" stopColor="#a07cbd" stopOpacity=".38" />
                    <stop offset=".55" stopColor="#281633" stopOpacity=".72" />
                    <stop offset=".82" stopColor="#a575cb" stopOpacity=".45" />
                    <stop offset="1" stopColor="#e1baff" stopOpacity=".55" />
                  </linearGradient>
                  <linearGradient id="manifest-roll" x1="0" y1="0" x2="0" y2="1">
                    <stop stopColor="#be9ed7" stopOpacity=".12" />
                    <stop offset=".26" stopColor="#dec5f1" stopOpacity=".57" />
                    <stop offset=".46" stopColor="#9c7eb7" />
                    <stop offset=".78" stopColor="#543964" />
                    <stop offset="1" stopColor="#201529" />
                  </linearGradient>
                  <linearGradient id="manifest-roll-cap">
                    <stop stopColor="#241a2e" /><stop offset=".4" stopColor="#d0b7de" /><stop offset="1" stopColor="#48334f" />
                  </linearGradient>
                  <radialGradient id="manifest-edge-light" cx=".98" cy=".78" r=".7">
                    <stop stopColor="#e7c6ff" stopOpacity=".32" />
                    <stop offset=".38" stopColor="#b583dc" stopOpacity=".14" />
                    <stop offset=".85" stopColor="#8651a8" stopOpacity="0" />
                  </radialGradient>
                  <radialGradient id="manifest-sheen" cx=".12" cy=".1" r="1">
                    <stop stopColor="#f3e0ff" stopOpacity=".27" />
                    <stop offset=".65" stopColor="#c8a8ea" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <path d="M40 14 Q450 36 956 18 Q980 18 972 60 Q950 390 981 738 Q984 778 940 778 Q480 794 38 778 Q15 774 20 738 Q4 390 24 48 Q26 18 40 14Z" fill="#21172f" fillOpacity=".86" />
                <path d="M40 14 Q450 36 956 18 Q980 18 972 60 Q950 390 981 738 Q984 778 940 778 Q480 794 38 778 Q15 774 20 738 Q4 390 24 48 Q26 18 40 14Z" fill="url(#manifest-lavender)" stroke="#d8c6ed" strokeOpacity=".43" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                <path d="M40 14 Q450 36 956 18 Q980 18 972 60 Q950 390 981 738 Q984 778 940 778 Q480 794 38 778 Q15 774 20 738 Q4 390 24 48 Q26 18 40 14Z" fill="url(#manifest-sheen)" />
                <path d="M40 14 Q450 36 956 18 Q980 18 972 60 Q950 390 981 738 Q984 778 940 778 Q480 794 38 778 Q15 774 20 738 Q4 390 24 48 Q26 18 40 14Z" fill="url(#manifest-edge-light)" />
                <path d="M24 48 Q4 390 20 738" fill="none" stroke="#e9cfff" strokeOpacity=".4" strokeWidth="1.4" vectorEffect="non-scaling-stroke" />
                <path d="M22 736 Q490 760 979 738 L980 783 Q492 804 22 784Z" fill="url(#manifest-roll)" />
                <path d="M24 747 Q492 775 977 749" fill="none" stroke="#e6ccf5" strokeOpacity=".45" strokeWidth="1.2" vectorEffect="non-scaling-stroke" />
                <ellipse cx="23" cy="769" rx="10" ry="25" fill="url(#manifest-roll-cap)" stroke="#d4b9e2" strokeOpacity=".55" strokeWidth="1" vectorEffect="non-scaling-stroke" />
                <ellipse cx="979" cy="769" rx="9" ry="24" fill="url(#manifest-roll-cap)" stroke="#d4b9e2" strokeOpacity=".5" strokeWidth="1" vectorEffect="non-scaling-stroke" />
              </svg>
              <div className="manifest-binding" aria-hidden="true">
                {Array.from({ length: 14 }, (_, index) => {
                  // Follow the sheet's quadratic left edge; holes stay circular in CSS pixels.
                  const t = .97 - index * .90 / 13;
                  const x = 20 * (1 - t) ** 2 + 8 * t * (1 - t) + 24 * t ** 2 + 16;
                  const y = 738 * (1 - t) ** 2 + 780 * t * (1 - t) + 48 * t ** 2;
                  return <span key={index} style={{ left: `${x / 10}%`, top: `${y / 8}%` }} />;
                })}
              </div>
              <header className="manifest-masthead">
                <p>SSN HACKS <span>1.0</span></p>
                <span className="manifest-seal" aria-hidden="true">SSN<span>COLLEGE OF<br />ENGINEERING</span></span>
              </header>
              <h2 id="about-heading"><span className="manifest-heading-accent">A 24-hour</span><br /> national hackathon.</h2>
              <p className="manifest-description">SSN HACKS is organised by the Department of Computer Science &amp; Engineering and SSN Coding Club, bringing developers from across India together to solve real-world challenges.</p>
              <div className="manifest-format" aria-label="Event format">
                <section>
                  <h3>Online idea screening</h3>
                  <p>Teams of <strong>up to four members</strong> submit a <strong>PPT</strong> explaining their proposed solution.</p>
                </section>
                <section>
                  <h3>The finale at SSN</h3>
                  <p>The <strong>top 30 teams</strong> come to SSN for new problem statements across <strong>five technology tracks.</strong> Build and demonstrate a working solution in <strong>24 hours,</strong> with dedicated mentorship.</p>
                </section>
              </div>
              <footer className="manifest-footer">
                <p><span aria-hidden="true">↗</span><strong>{EVENT_META.dates}</strong></p>
                <p>{EVENT_META.venue}</p>
              </footer>
              <a href="#brochure" className="manifest-link">Read the event brochure <span aria-hidden="true">↗</span></a>

            </article>
            <div ref={rollerRef} className="about-paper-roller manifest-unroll-roller" aria-hidden="true">
              <span className="paper-roller-shadow" />
              <span className="paper-roller-cap" />
              <span className="paper-roller-drum" />
              <span className="paper-roller-cap" />
            </div>
          </div>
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
