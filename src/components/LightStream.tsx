import { useMemo } from 'react';

/**
 * Subtle ambient stardust motes floating along the 10-section GLSL silk stream.
 */
export function LightStream() {
  const particles = useMemo(
    () => [
      { cx: 1050, cy: 480, r: 2.2, color: '#8aefdf', opacity: 0.75 },
      { cx: 1120, cy: 1420, r: 2.3, color: '#d3bdf9', opacity: 0.8 },
      { cx: 340, cy: 2450, r: 2.2, color: '#f9a8d4', opacity: 0.8 },
      { cx: 1080, cy: 3450, r: 2.4, color: '#ffe2a0', opacity: 0.85 },
      { cx: 290, cy: 4450, r: 2.4, color: '#8aefdf', opacity: 0.85 },
      { cx: 1120, cy: 5450, r: 2.5, color: '#ff8070', opacity: 0.85 },
      { cx: 310, cy: 6450, r: 2.4, color: '#9af4cf', opacity: 0.85 },
      { cx: 1110, cy: 7450, r: 2.5, color: '#60a5fa', opacity: 0.85 },
      { cx: 310, cy: 8450, r: 2.3, color: '#edf1f6', opacity: 0.8 },
      { cx: 1110, cy: 9450, r: 2.6, color: '#a5b4fc', opacity: 0.85 },
    ],
    [],
  );

  return (
    <div className="light-stream-layer" aria-hidden="true">
      <svg
        className="light-stream-svg"
        viewBox="0 0 1440 10000"
        preserveAspectRatio="none"
      >
        {particles.map((p, idx) => (
          <circle
            key={idx}
            cx={p.cx}
            cy={p.cy}
            r={p.r}
            fill={p.color}
            opacity={p.opacity}
          />
        ))}
      </svg>
    </div>
  );
}
