import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EVENT_META, PRIZE_CARDS } from '../content/event';

export function PrizesSection({ visualSlot }: { visualSlot: ReactNode }) {
  const ticketRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activePrize = PRIZE_CARDS[activeIndex];
  const ticketTitles = ['Cash prizes', 'Recognition', 'Opportunities'];
  const ticketDescriptions = [
    'Cash prizes for the winning teams.',
    'Track winners and jury awards.',
    'Mentorship and industry exposure.',
  ];

  useEffect(() => {
    const ticket = ticketRef.current;
    if (!ticket) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        ticket.classList.add('ticket-visible');
        observer.disconnect();
      }
    }, { threshold: .15 });
    observer.observe(ticket);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="prizes" className="section prizes-section prize-ticket-section" aria-labelledby="prize-ticket-heading">
      <div className="section-grid ticket-layout">
        <div className="ticket-content">
          <div className="prize-ticket-wrap" ref={ticketRef}>
            <div className="ticket-sheet">
              <svg className="ticket-engraving" viewBox="0 0 700 300" preserveAspectRatio="none" aria-hidden="true">
                <path d="M32 14 H668 Q668 32 686 32 V268 Q668 268 668 286 H32 Q32 268 14 268 V32 Q32 32 32 14 Z" />
              </svg>
              <div className="ticket-main" id="ticket-highlight" role="tabpanel" aria-labelledby={`ticket-tab-${activePrize.id}`}>
                <span className="ticket-event">{EVENT_META.name} {EVENT_META.version}</span>
                <h2 className="ticket-title" id="prize-ticket-heading">{ticketTitles[activeIndex]}</h2>
                <p className="ticket-description" key={activePrize.id}>{ticketDescriptions[activeIndex]}</p>
              </div>
              <div className="ticket-perforation" aria-hidden="true" />
              <div className="ticket-options" role="tablist" aria-label="Prize highlights">
                {PRIZE_CARDS.map((prize, index) => (
                  <button
                    key={prize.id}
                    id={`ticket-tab-${prize.id}`}
                    type="button"
                    role="tab"
                    aria-selected={activeIndex === index}
                    aria-controls="ticket-highlight"
                    onClick={() => setActiveIndex(index)}
                    onKeyDown={(event) => {
                      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
                      event.preventDefault();
                      const nextIndex = (index + (event.key === 'ArrowRight' ? 1 : -1) + PRIZE_CARDS.length) % PRIZE_CARDS.length;
                      setActiveIndex(nextIndex);
                      document.getElementById(`ticket-tab-${PRIZE_CARDS[nextIndex].id}`)?.focus();
                    }}
                    tabIndex={activeIndex === index ? 0 : -1}
                  >
                    {ticketTitles[index]}
                    <span aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
        <div className="section-visual ticket-visual">{visualSlot}</div>
      </div>
    </section>
  );
}
