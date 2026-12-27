import { lazy, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { AuthGate } from './auth/AuthGate';
import { useTrackScroll } from './motion/useTrackScroll';
import { useAuth } from './auth/AuthProvider';
import { Navbar } from './components/Navbar';
import { FluidBackdrop } from './components/FluidBackdrop';
import { BeamRocket } from './components/BeamRocket';
import { MoonDock } from './components/MoonDock';
import { AboutSection } from './components/AboutSection';
import { PrizesSection } from './components/PrizesSection';
import {
  CONTACT,
  EVENT_META,
  FAQS,
  MILESTONES,
  SUBMISSION_STEPS,
  TRACKS,
} from './content/event';
import './components/materials.css';
import './components/cards/brochure.css';
import './components/cards/prizes.css';
import './components/cards/tracks.css';
import './components/cards/timeline.css';
import './components/cards/register.css';
import './components/cards/submit.css';
import './components/cards/faq.css';
import './components/cards/contact.css';
import { ViewportProp } from './scene/ViewportProp';
import { computeTimelineStep } from './motion/timelineScroll';

const HeroProp = lazy(() => import('./scene/HeroProp').then(m => ({ default: m.HeroProp })));
import heroStill from './assets/models/hero.webp?url';
import oracleStill from './assets/models/oracle.webp?url';
import prizeStill from './assets/models/prize.webp?url';
import printerStill from './assets/models/printer.webp?url';
import signalStill from './assets/models/signal.webp?url';
import uplinkStill from './assets/models/uplink.webp?url';
import timelineStill from './assets/models/timeline.webp?url';
import tracksStill from './assets/models/tracks.webp?url';

const PrizeProp = lazy(() =>
  import('./scene/PrizeProp').then((m) => ({ default: m.PrizeProp })),
);
const TracksProp = lazy(() =>
  import('./scene/TracksProp').then((m) => ({ default: m.TracksProp })),
);
const TimelineProp = lazy(() =>
  import('./scene/TimelineProp').then((m) => ({ default: m.TimelineProp })),
);
const RegistrationProp = lazy(() =>
  import('./scene/RegistrationProp').then((m) => ({
    default: m.RegistrationProp,
  })),
);
const UplinkProp = lazy(() =>
  import('./scene/UplinkProp').then((m) => ({ default: m.UplinkProp })),
);
const OracleProp = lazy(() =>
  import('./scene/OracleProp').then((m) => ({ default: m.OracleProp })),
);
const SignalProp = lazy(() =>
  import('./scene/SignalProp').then((m) => ({ default: m.SignalProp })),
);

function useCountdown(targetIso: string) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = Math.max(0, new Date(targetIso).getTime() - now);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  const istTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now);

  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    istTime,
  };
}

function TimelineCountdown() {
  const countdown = useCountdown(EVENT_META.eventStartAt);
  return (
    <>
      <div className="countdown-strip" aria-label="Event countdown">
        <div><strong>{countdown.days}</strong><span>Days</span></div>
        <span className="countdown-sep" aria-hidden="true">:</span>
        <div><strong>{countdown.hours}</strong><span>Hours</span></div>
        <span className="countdown-sep" aria-hidden="true">:</span>
        <div><strong>{countdown.minutes}</strong><span>Minutes</span></div>
        <span className="countdown-sep" aria-hidden="true">:</span>
        <div><strong>{countdown.seconds}</strong><span>Seconds</span></div>
      </div>
      <p className="ist-clock">
        LOCAL TIME <strong>{countdown.istTime}</strong> · ASIA/KOLKATA
      </p>
    </>
  );
}

function TrackIcon({ id }: { id: string }) {
  switch (id) {
    case 'ai-ml':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="m12 2 9 4.5-9 4.5-9-4.5L12 2Z" />
          <path d="m3 12 9 4.5 9-4.5" />
          <path d="m3 17.5 9 4.5 9-4.5" />
        </svg>
      );
    case 'dev-tools':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <polyline points="16 18 22 12 16 6" />
          <polyline points="8 6 2 12 8 18" />
          <line x1="14" x2="10" y1="4" y2="20" />
        </svg>
      );
    case 'web3':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M12 2 4 7v10l8 5 8-5V7l-8-5Z" />
          <path d="m4 7 8 5 8-5" />
          <path d="M12 22V12" />
        </svg>
      );
    case 'sustainability':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
          <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect width="20" height="12" x="2" y="6" rx="6" />
          <path d="M6 12h4" />
          <path d="M8 10v4" />
          <circle cx="15" cy="13" r="1" />
          <circle cx="18" cy="11" r="1" />
        </svg>
      );
  }
}

export function App() {
  const { user, signOut, registered, completeRegistration } = useAuth();
  const [heroFontReady, setHeroFontReady] = useState(false);
  useEffect(() => {
    let active = true;
    void document.fonts.load('800 1em "Hero Syne"').then(() => { if (active) setHeroFontReady(true); }, () => { if (active) setHeroFontReady(true); });
    return () => { active = false; };
  }, []);
  const [selectedTrackIndex, setSelectedTrackIndex] = useState(0);
  const tracksSectionRef = useRef<HTMLElement>(null);
  const tracksStageRef = useRef<HTMLDivElement>(null);
  const selectTrack = useTrackScroll(tracksSectionRef, tracksStageRef, TRACKS.length, setSelectedTrackIndex);
  const [brochureOpen, setBrochureOpen] = useState(false);
  const [activeMilestone, setActiveMilestone] = useState(0);
  const timelineSectionRef = useRef<HTMLElement>(null);
  const timelineStageRef = useRef<HTMLDivElement>(null);
  const regSubmitted = registered;
  const [printSequence, setPrintSequence] = useState(0);
  const [regTeam, setRegTeam] = useState('');
  const [submissionStep, setSubmissionStep] = useState(0);
  const [submittedBuild, setSubmittedBuild] = useState(false);
  const [openFaq, setOpenFaq] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const registrationForm = useRef<HTMLFormElement>(null);
  const brochureFolio = useRef<HTMLDivElement>(null);
  const heroFacts = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = heroFacts.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.classList.add('facts-visible');
        observer.disconnect();
      }
    }, { threshold: .2, rootMargin: '0px 0px -8% 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    const book = brochureFolio.current;
    if (!book) return;
    const page = book.querySelector<HTMLElement>('.folio-page')!;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = book.getBoundingClientRect().top;
      const progress = motion.matches ? 1 : Math.max(0, Math.min(1, (innerHeight * .88 - top) / (innerHeight * .6)));
      const eased = progress * progress * (3 - 2 * progress);
      book.style.setProperty('--book-open', String(eased));
      page.inert = eased < .82;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener('change', schedule);
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener('change', schedule);
    };
  }, []);

  useEffect(() => {
    const form = registrationForm.current;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!form || motion.matches || !('IntersectionObserver' in window)) return;

    let disposed = false;
    let stopAnimation: (() => void) | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void import('gsap').then(({ gsap }) => {
        if (disposed || motion.matches || form.matches(':focus-within')) return;
        const tween = gsap.fromTo(
          form,
          { '--rail-reveal': '12%' },
          { '--rail-reveal': '100%', duration: 0.38, ease: 'power2.out' },
        );
        stopAnimation = () => {
          tween.kill();
          form.style.removeProperty('--rail-reveal');
        };
      }).catch(() => {
        // The rails are visible by default if the optional animation fails.
      });
    }, { threshold: 0.2 });

    observer.observe(form);
    return () => {
      disposed = true;
      observer.disconnect();
      stopAnimation?.();
    };
  }, []);

  const timelineGrid = useRef<HTMLDivElement>(null);
  const timelineWire = useRef<SVGPathElement>(null);
  const timelineCharge = useRef<SVGPathElement>(null);
  const detailWire = useRef<SVGPathElement>(null);
  const detailCharge = useRef<SVGPathElement>(null);

  useLayoutEffect(() => {
    const grid = timelineGrid.current;
    if (!grid) return;
    const details = grid.querySelector<HTMLElement>('.milestone-btn.is-active .milestone-dot')!;
    const model = grid.querySelector<HTMLElement>('.timeline-viewport')!;
    let frame = 0;
    const measure = () => {
      const host = grid.getBoundingClientRect();
      const dial = grid.querySelector<HTMLElement>('.milestone-dial')!.getBoundingClientRect();
      const panel = grid.querySelector<HTMLElement>('.milestone-detail')!.getBoundingClientRect();
      const selected = details.getBoundingClientRect();
      const to = model.getBoundingClientRect();
      const stacked = window.innerWidth < 1000;
      const sx = (stacked ? selected.left : selected.left + selected.width * .5) - host.left;
      const sy = (stacked ? selected.top + selected.height * .5 : selected.top) - host.top;
      const py = panel.top - host.top;
      const crest = dial.top - host.top + 4;
      const inputX = to.left - host.left + to.width * .12;
      const outputX = to.left - host.left + to.width * .88;
      const modelY = to.top - host.top + to.height * .42;
      const leftLane = stacked ? 4 : to.left - host.left - 16;
      const rightLane = host.width - 4;
      const right = panel.right - host.left;
      const panelMid = py + panel.height * .5;
      const phone = window.innerWidth <= 680;
      const dotX = selected.left + selected.width / 2 - host.left;
      const dotY = selected.top - host.top;
      const laneY = dial.top - host.top - 4;
      const d = phone
        ? `M ${dotX} ${dotY} V ${laneY} H 4 V ${modelY} H ${inputX}`
        : stacked
        ? `M ${sx} ${sy} H 16 Q 4 ${sy} 4 ${sy + 12} V ${modelY - 12} Q 4 ${modelY} 16 ${modelY} H ${inputX}`
        : `M ${sx} ${sy} V ${crest + 10} Q ${sx} ${crest} ${sx + 10} ${crest} H ${leftLane - 10} Q ${leftLane} ${crest} ${leftLane} ${crest - 10} V ${modelY + 10} Q ${leftLane} ${modelY} ${leftLane + 10} ${modelY} H ${inputX}`;
      const detailPath = stacked
        ? `M ${outputX} ${modelY} H ${rightLane - 10} Q ${rightLane} ${modelY} ${rightLane} ${modelY - 10} V ${panelMid + 10} Q ${rightLane} ${panelMid} ${rightLane - 10} ${panelMid} H ${right}`
        : `M ${outputX} ${modelY} H ${rightLane - 10} Q ${rightLane} ${modelY} ${rightLane} ${modelY + 10} V ${panelMid - 10} Q ${rightLane} ${panelMid} ${rightLane - 10} ${panelMid} H ${right}`;
      timelineWire.current?.setAttribute('d', d);
      timelineCharge.current?.setAttribute('d', d);
      detailWire.current?.setAttribute('d', detailPath);
      detailCharge.current?.setAttribute('d', detailPath);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    [grid, details, model, grid.querySelector<HTMLElement>('.milestone-detail')!].forEach((node) => observer.observe(node));
    measure();
    document.fonts.ready.then(schedule);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [activeMilestone]);

  useEffect(() => {
    const section = timelineSectionRef.current;
    const stage = timelineStageRef.current;
    if (!section || !stage) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let sectionTop = 0, sectionHeight = 0, stageHeight = 0, pinTop = 64;
    const update = () => {
      frame = 0;
      if (motion.matches) return;
      const { index } = computeTimelineStep({
        sectionTop: sectionTop - window.scrollY, sectionHeight, stageHeight,
        viewportHeight: window.innerHeight, pinTop, count: MILESTONES.length,
      });
      setActiveMilestone(previous => previous === index ? previous : index);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const measure = () => {
      const rect = section.getBoundingClientRect();
      sectionTop = rect.top + window.scrollY;
      sectionHeight = rect.height;
      stageHeight = stage.offsetHeight;
      const parsedTop = parseFloat(getComputedStyle(stage).top);
      pinTop = Number.isFinite(parsedTop) ? parsedTop : 64;
      schedule();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(section);
    observer.observe(stage);
    observer.observe(document.documentElement);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    motion.addEventListener('change', measure);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      motion.removeEventListener('change', measure);
    };
  }, []);

  const selectMilestone = (next: number | ((current: number) => number)) => {
    const index = typeof next === 'function' ? next(activeMilestone) : next;
    setActiveMilestone(index);
    const section = timelineSectionRef.current;
    const stage = timelineStageRef.current;
    if (!section || !stage || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const parsedTop = parseFloat(getComputedStyle(stage).top);
    const pinTop = Number.isFinite(parsedTop) ? parsedTop : 64;
    const effectiveStage = pinTop < 0
      ? stage.offsetHeight
      : Math.max(stage.offsetHeight, Math.max(0, window.innerHeight - pinTop));
    const travel = Math.max(0, section.offsetHeight - effectiveStage);
    const position = (index + .5) / MILESTONES.length;
    window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - pinTop + travel * position, behavior: 'instant' });
  };



  const handleRegister = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    completeRegistration();
    setPrintSequence((sequence) => sequence + 1);
  };

  const handleSubmission = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!user) return;
    setSubmissionStep(3);
    setSubmittedBuild(true);
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <div className="page-shell">
      <FluidBackdrop />
      <Navbar />

      <main className="page-main">
        <BeamRocket />

        {/* 01 — Hero: The Impossible Factory */}
        <section id="hero" className="section section-hero">
          <div className="section-grid hero-grid">
            <div className="section-content">
              <h1 className={`hero-title hero-title-kinetic hero-title-stacked ${heroFontReady ? 'hero-font-ready' : ''}`} aria-label={`${EVENT_META.name} ${EVENT_META.version}`}>
                <span className="hero-title-top" aria-hidden="true">
                  <span className="hero-title-word">SSN</span>
                  <span className="hero-event-version">{EVENT_META.version}</span>
                </span>
                <span className="hero-title-main" aria-hidden="true">
                  <span className="hero-letter hero-hacks-word">HACKS</span>
                </span>
              </h1>

              <div className="hero-journey">
                <p className="hero-journey-heading">A national student hackathon.</p>
                <div className="hero-journey-stages">
                  <div className="hero-journey-stage">
                    <span className="hero-journey-tag">Online</span>
                    <strong>Pitch your idea</strong>
                  </div>
                  <svg className="hero-journey-link" viewBox="0 0 240 64" aria-hidden="true">
                    <path className="journey-track" d="M 4 46 C 80 60 140 0 230 24" />
                    <path className="journey-light" pathLength="1" d="M 4 46 C 80 60 140 0 230 24" />
                    <path className="journey-arrow" d="m 220 14 12 10-15 5" />
                    <path className="journey-arrow-phone" d="m 201 5 31 19-36 17" />
                  </svg>
                  <div className="hero-journey-stage">
                    <span className="hero-journey-tag">At SSN</span>
                    <strong>Build it in 24 hours</strong>
                  </div>
                </div>
              </div>

              <div ref={heroFacts} className="hero-event-ribbon" aria-label="Event details">
                <span className="hero-event-fact"><small>JANUARY 2027</small><strong>09—10</strong></span>
                <span className="hero-event-fact"><small>BUILD WINDOW</small><strong>24 <em>hours</em></strong></span>
                <span className="hero-event-fact"><small>SSN COLLEGE OF ENGINEERING</small><strong>Chennai</strong></span>
              </div>

              <div className="section-actions">
                <a href="#register" className="btn btn-lavender">
                  Register Now <span aria-hidden="true">↗</span>
                </a>
                <a href="#about" className="btn btn-ghost">
                  Explore the Event
                </a>
              </div>
            </div>

            <div className="hero-logo-stage">
              <div className="hero-construction-frame" aria-hidden="true" />
              <ViewportProp cameraPosition={[0, .1, 5.1]} fov={36} className="hero-chandelier" preload={() => import('./scene/HeroProp')} label="Chandelier and glass city woven into shape by a trail of light" poster={heroStill} first>
                <HeroProp />
              </ViewportProp>
            </div>
          </div>
        </section>

        {/* 02 — About: The Impossible Assembly */}
        <AboutSection />

        {/* 03 — Brochure */}
        <section id="brochure" className="section">
          <div className="section-grid brochure-grid">
            <div className="section-visual">
              <div
                className="brochure-folio"
                ref={brochureFolio}
                role="region"
                aria-label="Sponsorship brochure"
              >
                <div className="folio-cover">
                  <span className="folio-tag">SSN HACKS 1.0</span>
                  <div className="folio-crest" aria-hidden="true">
                    ✦
                  </div>
                  <span className="folio-date">{EVENT_META.dates}</span>
                </div>
                <div className="folio-page">
                  <span className="folio-eyebrow">SSN HACKS 1.0</span>
                  <h3>Sponsorship brochure</h3>
                  <button
                    type="button"
                    className="btn btn-rose"
                    onClick={() => setBrochureOpen(true)}
                  >
                    View Brochure ↗
                  </button>
                  <a
                    href={EVENT_META.brochureUrl}
                    download
                    className="folio-download-link"
                  >
                    Download PDF
                  </a>
                </div>
              </div>
            </div>

            <div className="section-content">
              <div className="section-eyebrow eyebrow-rose">
                <span className="eyebrow-line" aria-hidden="true" />
                Sponsorship Brochure
              </div>

              <h2 className="section-title">
                Partner with
                <br />
                SSN HACKS 1.0
              </h2>

              <p className="section-subtitle">
                Explore sponsorship opportunities, audience reach, branding
                benefits and more in our detailed brochure.
              </p>

              <div className="section-actions">
                <button
                  type="button"
                  className="btn btn-rose"
                  onClick={() => setBrochureOpen(true)}
                >
                  View Brochure <span aria-hidden="true">↗</span>
                </button>
                <a
                  href={EVENT_META.brochureUrl}
                  download
                  className="btn btn-ghost"
                >
                  Download PDF
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* 04 — Prizes: The Reward */}
        <PrizesSection
          visualSlot={
            <ViewportProp
              cameraPosition={[0, 0.12, 5.75]}
              fov={36}
              className="prize-viewport" preload={() => import('./scene/PrizeProp')}
              label="3D ₹70,000 silver and gold reward mechanism with orbiting coins"
              poster={prizeStill}
            >
              <PrizeProp />
            </ViewportProp>
          }
        />

        {/* 05 — Tracks: The Next Frontier */}
        <section id="tracks" ref={tracksSectionRef} className="section tracks-scroll-section">
          <div ref={tracksStageRef} className="tracks-sticky-stage">
          <div className="section-grid tracks-grid">
            <div className="section-visual tracks-left-col">
              <div className="section-eyebrow eyebrow-cyan">
                <span className="eyebrow-line" aria-hidden="true" />
                Explore the Tracks
              </div>

              <h2 className="section-title">
                Find your{' '}
                <br />
                next frontier.
              </h2>

              <p className="section-subtitle">
                Explore five technology tracks and choose your focus.
              </p>

              <ViewportProp
                cameraPosition={[0, 0.15, 5.8]}
                fov={38}
                className="tracks-viewport" preload={() => import('./scene/TracksProp')}
                label="3D five-capsule laboratory gallery"
                poster={tracksStill}
              >
                <TracksProp activeIndex={selectedTrackIndex} onPick={selectTrack} />
              </ViewportProp>

              <div className="section-actions">
                <button type="button" className="btn btn-cyan" onClick={() => selectTrack(0)}>
                  Explore All Tracks <span aria-hidden="true">↗</span>
                </button>
                <button type="button" className="btn btn-ghost">
                  Track Guidelines
                </button>
              </div>
            </div>

            <div className="tracks-cards-wrap" role="group" aria-label="Choose a technology track">
              <div className="compact-track-details" aria-live="polite">
                <h3>{TRACKS[selectedTrackIndex].title}</h3>
                <p>{TRACKS[selectedTrackIndex].description}</p>
              </div>
              {TRACKS.map((track, idx) => {
                const isActive = idx === selectedTrackIndex;
                return (
                  <button
                    key={track.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => selectTrack(idx)}
                    className={`glass-card track-card ${isActive ? 'is-active' : ''} ${
                      idx >= 3 ? 'track-card-wide' : ''
                    }`}
                  >
                    <div className="card-icon icon-cyan" aria-hidden="true">
                      <TrackIcon id={track.id} />
                    </div>
                    <h3 className="track-title">{track.title}</h3>
                    <p className="track-desc">{track.description}</p>
                    <span className="track-arrow-pill" aria-hidden="true">
                      →
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          </div>
        </section>

        {/* 06 — Timeline: The Time Engine */}
        <section
          id="timeline"
          ref={timelineSectionRef}
          className="section timeline-scroll-section"
          aria-labelledby="timeline-title"
        >
          <div className="timeline-sticky-stage" ref={timelineStageRef} style={{ '--timeline-scrub': activeMilestone / (MILESTONES.length - 1) } as CSSProperties}>
          <header className="timeline-heading">
            <div className="timeline-title-group">
              <h2 id="timeline-title" className="section-title">Event timeline</h2>
              <p>{EVENT_META.dates}</p>
            </div>
            <div className="timeline-scrub-track" aria-hidden="true">
              <span className="timeline-scrub-fill" />
            </div>
          </header>
          <div className="section-grid timeline-grid" ref={timelineGrid}>
            <svg key={activeMilestone} className="roller-current" aria-hidden="true">
              <path ref={detailWire} className="current-wire detail-wire" />
              <path ref={detailCharge} className="current-charge detail-charge" pathLength="1" />
              <path ref={timelineWire} className="current-wire" />
              <path ref={timelineCharge} className="current-charge" pathLength="1" />
            </svg>
            <div className="timeline-summary">
              <div key={activeMilestone} className="alarm-clock alarm-clock-active">
              <span className="alarm-bells" aria-hidden="true"><i /><i /></span>
              <span className="countdown-label">
                <span className="timer-status" aria-hidden="true" />
                <span>UNTIL WE BUILD</span>
                <span className="timer-date">{MILESTONES[activeMilestone].date.toUpperCase()}</span>
              </span>
              <div className="alarm-phase-badge">
                <span>STOP {String(activeMilestone + 1).padStart(2, '0')} / {String(MILESTONES.length).padStart(2, '0')}</span>
                <strong>{MILESTONES[activeMilestone].label}</strong>
              </div>
              <TimelineCountdown />
              </div>
              <p className="milestone-instruction">
                Scroll or tap a milestone to explore.
              </p>
            </div>
            <div
              className="section-content"
              style={{ '--milestone-progress': activeMilestone / (MILESTONES.length - 1) } as CSSProperties}
            >
              <div className="milestone-dial">
              <svg className="dial-scale" viewBox="0 0 1000 240" preserveAspectRatio="none" aria-hidden="true">
                <path d="M 0 172 Q 500 -65 1000 172" />
                {Array.from({ length: 61 }, (_, i) => {
                  const x = i / 60 * 1000;
                  const y = 172 - 474 * (x / 1000) * (1 - x / 1000);
                  return <line key={i} x1={x} x2={x} y1={y} y2={y - (i % 5 === 0 ? 16 : 8)} />;
                })}
              </svg>
              <svg className="dial-mobile-route" viewBox="0 0 600 440" preserveAspectRatio="none" aria-hidden="true">
                <path d="M 90 40 Q 230 200 90 360" />
                {Array.from({ length: 41 }, (_, i) => {
                  const t = i / 40;
                  const x = 90 + 280 * t * (1 - t);
                  const y = 40 + 320 * t;
                  return <line key={i} x1={x - (i % 5 === 0 ? 23 : 12)} x2={x - 3} y1={y} y2={y} />;
                })}
              </svg>
              <svg className="dial-phone-arc" viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M 50 52 Q 300 -12 550 52" />
                {Array.from({ length: 41 }, (_, index) => {
                  const t = index / 40;
                  const x = 50 + 500 * t;
                  const y = 52 - 128 * t * (1 - t);
                  return <line key={index} x1={x} x2={x} y1={y} y2={y - (index % 5 === 0 ? 8 : 4)} />;
                })}
              </svg>
              <ul
                className="milestones-rail"
                aria-label="Event milestones"
              >
                {MILESTONES.map((m, idx) => {
                  const isActive = idx === activeMilestone;
                  return (
                    <li key={m.id} style={{ '--phone-x': `${(idx + .5) / 6 * 100}%`, '--phone-y': `${52 - 128 * (idx / 5) * (1 - idx / 5)}px`, '--narrow-x': `${15 + 46.6667 * (idx / 5) * (1 - idx / 5)}%`, '--narrow-y': `${40 + idx * 64}px`, '--stop-x': `${8 + idx * 16.8}%`, '--stop-y': `${172 - 474 * ((8 + idx * 16.8) / 100) * (1 - (8 + idx * 16.8) / 100)}px` } as CSSProperties}>
                      <button
                        type="button"
                        aria-pressed={isActive}
                        aria-controls="milestone-details"
                        aria-label={m.label}
                        onClick={() => selectMilestone(idx)}
                        className={`milestone-btn ${isActive ? 'is-active' : ''}`}
                      >
                        <span className="milestone-dot" aria-hidden="true">{String(idx + 1).padStart(2, '0')}</span>
                        <span className="milestone-name">{m.label}</span>
                        <span className="milestone-phone-label" aria-hidden="true">{['PPT', 'Finalists', 'Start', 'Submit', 'Judging', 'Closing'][idx]}</span>
                        <span className="milestone-action" aria-hidden="true">{isActive ? 'Selected' : 'Select ↗'}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              </div>

              <div id="milestone-details" className="milestone-detail is-open" aria-live="polite">
                <span className="milestone-number" aria-hidden="true">{String(activeMilestone + 1).padStart(2, '0')}</span>
                <div key={activeMilestone} className="milestone-copy milestone-copy-open">
                  <h3>{MILESTONES[activeMilestone].label}</h3>
                  <p className="milestone-date-tag">{MILESTONES[activeMilestone].date}</p>
                  <p className="milestone-description">{MILESTONES[activeMilestone].description}</p>
                </div>
                <div className="milestone-controls">
                  <button type="button" className="btn btn-ghost"
                    disabled={activeMilestone === 0}
                    onClick={() => selectMilestone((index) => Math.max(0, index - 1))}>
                    ← Previous
                  </button>
                  <button type="button" className="btn btn-red"
                    disabled={activeMilestone === MILESTONES.length - 1}
                    onClick={() => selectMilestone((index) => Math.min(MILESTONES.length - 1, index + 1))}>
                    Next →
                  </button>
                </div>
              </div>
            </div>

            <div className="section-visual timeline-machine">
              <ViewportProp
                cameraPosition={[0, 0.15, 4.6]}
                fov={36}
                className="timeline-viewport" preload={() => import('./scene/TimelineProp')}
                label="3D crimson time engine with rotating calendar drums, clock, and tesseract"
                poster={timelineStill}
              >
                <TimelineProp activeMilestone={activeMilestone} />
              </ViewportProp>
              <button type="button" className="btn btn-ghost roller-control"
                onClick={() => selectMilestone((index) => (index + 1) % MILESTONES.length)}>
                Turn the rollers <span aria-hidden="true">↻</span>
              </button>
            </div>
          </div>
          </div>
        </section>

        {/* 07 — Registration */}
        <section id="register" className="section">
          <header className="register-header">
            <div className="section-eyebrow eyebrow-mint">
              <span className="eyebrow-line" aria-hidden="true" />
              Team Entry · Registration
            </div>
            <h2 className="section-title register-heading">Registration</h2>
          </header>
          <div className="section-grid register-grid">
            <div className="section-visual">
              <ViewportProp
                cameraPosition={[0, 0.25, 4.8]}
                fov={36}
                className="register-viewport" preload={() => import('./scene/RegistrationProp')}
                label="3D emerald ink reservoir and receipt printer"
                poster={printerStill}
              >
                <RegistrationProp printed={regSubmitted} printSequence={printSequence} />
              </ViewportProp>
            </div>

            <div className="section-content">
              <AuthGate next="register">
              <div className="participant-session"><span>Demo participant · UI preview</span><button type="button" onClick={signOut}>Sign out</button></div>
              <form
                ref={registrationForm}
                className="form-card-mint"
                onSubmit={handleRegister}
                aria-labelledby="registration-title"
              >
                <h2 id="registration-title" className="registration-sheet-title">
                  Team registration
                </h2>
                <div className="registration-sheet-fields">
                  <label className="form-field">
                    <span>Team name *</span>
                    <input
                      type="text"
                      required
                      value={regTeam}
                      onChange={(e) => setRegTeam(e.target.value)}
                      placeholder="e.g. Team Astra"
                    />
                  </label>

                  <div className="form-two-col">
                    <label className="form-field">
                      <span>Team leader name *</span>
                      <input type="text" required placeholder="Full name" />
                    </label>
                    <label className="form-field">
                      <span>Phone number *</span>
                      <input type="tel" required placeholder="+91 98765 43210" />
                    </label>
                  </div>

                  <div className="form-two-col">
                    <label className="form-field">
                      <span>Team leader email *</span>
                      <input type="email" required placeholder="name@example.com" />
                    </label>
                    <label className="form-field">
                      <span>College / Institution *</span>
                      <input type="text" required placeholder="Your institution" />
                    </label>
                  </div>

                  <div className="form-two-col">
                    <label className="form-field">
                      <span>Track *</span>
                      <select defaultValue={TRACKS[0].id}>
                        {TRACKS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.number} · {t.title}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="form-field">
                      <span>Members *</span>
                      <select defaultValue="3">
                        <option value="2">2 / 4 (Members)</option>
                        <option value="3">3 / 4 (Members)</option>
                        <option value="4">4 / 4 (Members)</option>
                      </select>
                    </label>
                  </div>
                </div>

                <div className="form-submit-row">
                  <button type="submit" className="btn btn-mint">
                    {regSubmitted ? 'Slip Printed ✓' : 'Register team →'}
                  </button>
                  {regSubmitted && (
                    <span className="mint-status" role="status">
                      Preview slip printed for {regTeam || 'your team'}. <a href="#submit">Go to Submission →</a>
                    </span>
                  )}
                </div>
              </form>
              </AuthGate>
            </div>
          </div>
        </section>

        {/* 08 — Submission: The Uplink */}
        {registered && <section id="submit" className="section">
          <div className="section-grid submit-grid">
            <div className="section-content">
              <div className="section-eyebrow eyebrow-turquoise">
                <span className="eyebrow-line" aria-hidden="true" />
                The Uplink · Submission
              </div>

              <h2 className="section-title">Submission</h2>
              <p className="section-subtitle">
                Sign in to submit your build and proof. Preview only.
              </p>

              <div className="submit-body-grid">
                <div className="submit-steps-list" role="group" aria-label="Submission steps">
                  {SUBMISSION_STEPS.map((step, idx) => {
                    const isLit = idx <= submissionStep;
                    return (
                      <button
                        key={step.id}
                        type="button"
                            onClick={() => setSubmissionStep(idx)}
                        className={`submit-step-btn ${isLit ? 'is-lit' : ''} ${idx === submissionStep ? 'is-current' : ''}`} aria-pressed={idx === submissionStep}
                      >
                        <span className="submit-step-badge">{step.num}</span>
                        <div>
                          <strong>{step.title}</strong>
                          <p>{step.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
                <p className="compact-submit-description">{SUBMISSION_STEPS[submissionStep]?.desc ?? SUBMISSION_STEPS.at(-1)?.desc}</p>

                <AuthGate next="submit">
                <form
                  className="glass-card form-card-turquoise"
                  onSubmit={handleSubmission}
                >
                  <span className="form-card-eyebrow eyebrow-tq">
                    SUBMISSION · PROJECT DETAILS
                  </span>

                  <div className="form-two-col">
                    <label className="form-field">
                      <span>Team name</span>
                      <input type="text" defaultValue="Team Astra" required />
                    </label>
                    <label className="form-field">
                      <span>Track</span>
                      <select defaultValue={TRACKS[0].id}>
                        {TRACKS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.number} · {t.title}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <label className="form-field">
                    <span>Project title *</span>
                    <input
                      type="text"
                      placeholder="e.g. Campus Assist AI"
                      required
                    />
                  </label>

                  <div className="dropzone-box">
                    <span>
                      Drag &amp; drop your build (ZIP, ≤ 2 GB) or click to
                      attach
                    </span>
                  </div>

                  <button type="submit" className="btn btn-turquoise">
                    {submittedBuild ? 'Preview complete ✓' : 'Preview submission →'}
                  </button>
                  <small>UI preview only. No project is uploaded or submitted.</small>
                </form>
                </AuthGate>
              </div>
            </div>

            <div className="section-visual">
              <ViewportProp
                cameraPosition={[0, 0.1, 5.05]}
                fov={36}
                className="submit-viewport" preload={() => import('./scene/UplinkProp')}
                label="3D blue uplink forge capsule with orbital gyroscope rings"
                poster={uplinkStill}
              >
                <UplinkProp step={submissionStep} />
              </ViewportProp>
            </div>
          </div>
        </section>}

        {/* 09 — FAQ: The Oracle */}
        <section id="faq" className="section">
          <div className="section-grid faq-grid">
            <div className="section-visual">
              <ViewportProp
                cameraPosition={[0, 0.1, 4.85]}
                fov={36}
                className="oracle-viewport" preload={() => import('./scene/OracleProp')}
                label="3D metallic silver armillary oracle crystal"
                poster={oracleStill}
              >
                <OracleProp activeFaq={openFaq} />
              </ViewportProp>
            </div>

            <div className="section-content">
              <div className="section-eyebrow eyebrow-silver">
                <span className="eyebrow-line" aria-hidden="true" />
                The Oracle · FAQ
              </div>

              <h2 className="section-title">Questions, answered.</h2>
              <p className="section-subtitle">
                Registration, eligibility, teams and event format.
              </p>

              <div className="faq-accordion">
                {FAQS.map((item, idx) => {
                  const isOpen = idx === openFaq;
                  return (
                    <div
                      key={item.question}
                      className={`glass-card faq-card ${isOpen ? 'is-open' : ''}`}
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="faq-trigger"
                      >
                        <span>{item.question}</span>
                        <span aria-hidden="true">{isOpen ? '⌃' : '⌄'}</span>
                      </button>
                      {isOpen && <p className="faq-answer">{item.answer}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 10 — Contact: The Signal */}
        <section id="contact" className="section">
          <div className="section-grid contact-grid">
            <div className="section-content">
              <div className="section-eyebrow eyebrow-blue">
                <span className="eyebrow-line" aria-hidden="true" />
                The Signal · Contact
              </div>

              <h2 className="section-title">
                Let&apos;s make
                <br />
                contact.
              </h2>

              <p className="section-subtitle">
                Have a question, a partnership idea or need more details? Write
                to us — we&apos;d love to hear from you.
              </p>

              <div className="contact-list">
                <div className="contact-item">
                  <span className="contact-icon" aria-hidden="true">
                    ✉
                  </span>
                  <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                  <button
                    type="button"
                    className="copy-pill"
                    onClick={handleCopyEmail}
                  >
                    {copiedEmail ? 'Copied ✓' : 'Copy'}
                  </button>
                </div>

                {CONTACT.organisers.map((org) => (
                  <div key={org.name} className="contact-item">
                    <span className="contact-icon" aria-hidden="true">
                      ☎
                    </span>
                    <span className="contact-name">{org.name}</span>
                    <strong>{org.phone}</strong>
                  </div>
                ))}

                <div className="contact-item">
                  <span className="contact-icon" aria-hidden="true">
                    ⌖
                  </span>
                  <strong>{CONTACT.venue}</strong>
                </div>
              </div>

              <div className="section-actions">
                <a href={`mailto:${CONTACT.email}`} className="btn btn-blue">
                  Email organisers <span aria-hidden="true">↗</span>
                </a>
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => setBrochureOpen(true)}
                >
                  View brochure
                </button>
              </div>
            </div>

            <div className="section-visual">
              <ViewportProp
                cameraPosition={[0, 0.2, 5.8]}
                fov={36}
                className="signal-viewport" preload={() => import('./scene/SignalProp')}
                label="3D electric blue infinity signal beacon"
                poster={signalStill}
              >
                <SignalProp sent={copiedEmail ? 1 : 0} />
              </ViewportProp>
            </div>
          </div>
        </section>
        <MoonDock />
      </main>

      <footer className="site-footer">
        <span>
          {EVENT_META.name} {EVENT_META.version} · ORGANISED BY {CONTACT.club.toUpperCase()}
        </span>
        <span>{EVENT_META.dates}</span>
      </footer>

      {brochureOpen && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Sponsorship Brochure"
        >
          <div className="modal-panel">
            <div className="modal-header">
              <strong>SSN Hacks 1.0 — Sponsorship Brochure</strong>
              <div className="modal-actions">
                <a
                  href={EVENT_META.brochureUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-ghost"
                >
                  Open Tab ↗
                </a>
                <button
                  type="button"
                  className="btn btn-rose"
                  onClick={() => setBrochureOpen(false)}
                >
                  Close
                </button>
              </div>
            </div>
            <iframe
              src={EVENT_META.brochureUrl}
              title="SSN Hacks 1.0 Sponsorship Brochure"
              className="modal-pdf"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
