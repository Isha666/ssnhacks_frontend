import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ABOUT_PILLARS, EVENT_META } from '../content/event';
import rocketStill from '../assets/models/rocket.webp?url';
import { BINDING_HOLES, LIT_EDGE, SHADE_EDGE, SHEET_OUTLINE, sheetOpenTop } from './manifestSheet';
import { TETHERS } from './launchTethers';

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
  const stageRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const rollerRef = useRef<HTMLDivElement>(null);
  const plateRefs = useRef<Record<StageId, HTMLButtonElement | null>>({
    build: null,
    collaborate: null,
    compete: null,
  });
  const rocketWrapRef = useRef<HTMLDivElement>(null);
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
    const stage = stageRef.current;
    const view = windowRef.current;
    const frame = frameRef.current;
    const roller = rollerRef.current;
    if (!section || !stage || !view || !frame || !roller) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) return;

    const ctx = gsap.context(() => {
      const orderedPlates = ABOUT_PILLARS.map((pillar) => plateRefs.current[pillar.id]).filter(
        (el): el is HTMLButtonElement => Boolean(el),
      );

      /* The window slides down while the sheet inside slides up by the same
         amount, so the sheet stands still and only its lower edge moves. Both
         are transforms: nothing is laid out or painted while scrolling. */
      const rolledUp = 96;
      gsap.set(view, { yPercent: -rolledUp });
      gsap.set(frame, { yPercent: rolledUp });
      gsap.set(roller, { y: () => (-rolledUp / 100) * stage.offsetHeight, scaleY: 1.45 });
      if (rocketWrapRef.current) {
        gsap.set(rocketWrapRef.current, { y: 24, opacity: 0.45 });
      }
      gsap.set(orderedPlates, { scale: 0.88, opacity: 0.25 });

      /* Unroll over the way in. The sheet is open, with its last line and the
         brochure link in view, before it reaches the middle of the screen. */
      const enterTl = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: 'top 90%',
          end: () => `top ${sheetOpenTop(window.innerHeight, stage.offsetHeight)}px`,
          scrub: 0.4,
          invalidateOnRefresh: true,
          onUpdate: (self) => stage.classList.toggle('is-open', self.progress > 0.995),
        },
      });

      enterTl.to(view, { yPercent: 0, duration: 1, ease: 'none' }, 0);
      enterTl.to(frame, { yPercent: 0, duration: 1, ease: 'none' }, 0);
      enterTl.to(roller, { y: 0, scaleY: 1, duration: 1, ease: 'none' }, 0);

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

      /* The two cables on the vehicle let go just before it lifts (BeamRocket). */
      if (rocketTethersRef.current) {
        gsap.to(rocketTethersRef.current.querySelectorAll('.tether--vehicle'), {
          opacity: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 18%',
            end: '+=12%',
            scrub: 0.2,
            invalidateOnRefresh: true,
          },
        });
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
          <div ref={stageRef} className="manifest-stage">
            <div ref={windowRef} className="manifest-window">
            <article ref={frameRef} className="launch-manifest" aria-label="SSN HACKS event introduction">
              <div className="manifest-paper" style={{ clipPath: SHEET_OUTLINE }} aria-hidden="true" />
              <svg className="manifest-sheet" viewBox="0 0 1000 800" preserveAspectRatio="none" aria-hidden="true">
                <path className="sheet-shade" d={SHADE_EDGE} />
                <path className="sheet-under" d={LIT_EDGE} />
                <path className="sheet-lit" d={LIT_EDGE} />
              </svg>
              <div className="manifest-binding" aria-hidden="true">
                {BINDING_HOLES.map(({ x, y }) => (
                  <span key={y} style={{ left: `${x}%`, top: `${y}%` }} />
                ))}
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
            </div>
            <div ref={rollerRef} className="paper-roll" aria-hidden="true">
              <span className="paper-roll-body" />
            </div>
          </div>
        </div>

        <div className="section-visual about-rocket-stage">
          <div className="rocket-scene-shell">

            {/* Cables from each plate to the vehicle or its pad (points: launchTethers.ts) */}
            <svg
              ref={rocketTethersRef}
              className="rocket-orbit-tethers-svg"
              viewBox="0 0 490 540"
              fill="none"
              aria-hidden="true"
            >
              {TETHERS.map(({ id, vehicle, d, plug }) => (
                <g
                  key={id}
                  className={`tether ${vehicle ? 'tether--vehicle' : ''} ${activeStage === id ? 'is-lit' : ''}`}
                >
                  <path className="tether-shade" d={d} />
                  <path className="tether-sheath" d={d} />
                  <path className="tether-shine" d={d} />
                  <circle className="tether-socket" cx={plug.x} cy={plug.y} r="5" />
                  <circle className="tether-pin" cx={plug.x} cy={plug.y} r="2.2" />
                </g>
              ))}
            </svg>

            <div className="rocket-svg-rig" ref={rocketWrapRef}>
              {/* The launch scene draws over this picture once it is ready (BeamRocket). */}
              <img
                className="rocket-still"
                src={rocketStill}
                width={460}
                height={540}
                loading="lazy"
                decoding="async"
                alt="SSN HACKS rocket standing on its launch pad"
              />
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
