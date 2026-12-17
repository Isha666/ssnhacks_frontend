import { useEffect, useRef, useState, type ReactNode } from 'react';
import { EVENT_META, PRIZE_CARDS } from '../content/event';

export function PrizesSection({ visualSlot }: { visualSlot: ReactNode }) {
  const ticketRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activePrize = PRIZE_CARDS[activeIndex];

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
          <h2 id="prize-ticket-heading">Prizes &amp; recognition</h2>
          <div className="prize-ticket-wrap" ref={ticketRef}>
            <div className="ticket-backing" aria-hidden="true" />
            <div className="ticket-sheet">
              <div className="ticket-main">
                <span className="ticket-event">{EVENT_META.name} {EVENT_META.version}</span>
                <strong className="ticket-amount">{EVENT_META.prizePool}</strong>
                <span className="ticket-pool-label">Total prize pool</span>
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
                    {index === 0 ? 'Cash prizes' : prize.eyebrow}
                    <span aria-hidden="true">↗</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="ticket-highlight" id="ticket-highlight" role="tabpanel" aria-labelledby={`ticket-tab-${activePrize.id}`}>
            <p>{activePrize.description}</p>
          </div>
          <a href="#tracks" className="ticket-explore">Explore the tracks <span aria-hidden="true">↗</span></a>
        </div>
        <div className="section-visual ticket-visual">{visualSlot}</div>
      </div>
    </section>
  );
}
