import moon from '../assets/models/moon.webp?url';
import rocketStill from '../assets/models/rocket.webp?url';

/** The end of the rocket's trip: a small moon behind the footer, and the dock it lands on (see BeamRocket). */
export function MoonDock() {
  return (
    <div className="moon" aria-hidden="true">
      <img className="moon-surface" src={moon} width={2400} height={620} alt="" loading="lazy" decoding="async" />
      <div className="moon-dock">
        <img className="rocket-still" src={rocketStill} width={460} height={540} alt="" loading="lazy" decoding="async" />
      </div>
    </div>
  );
}
