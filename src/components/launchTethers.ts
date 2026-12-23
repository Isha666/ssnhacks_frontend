import type { ABOUT_PILLARS } from '../content/event';

/** The launch still is 460 x 540 and fills this part of the 490 x 540 stage. */
export const STAGE = { width: 490, height: 540, rigWidth: 0.74, rigHeight: 0.9 } as const;
const STILL = { width: 460, height: 540 } as const;
const scale = Math.min((STAGE.width * STAGE.rigWidth) / STILL.width, (STAGE.height * STAGE.rigHeight) / STILL.height);

/** From a point in the still picture of the rocket to a point on the stage. */
export const onStage = (x: number, y: number) => ({
  x: Math.round((STAGE.width / 2 + (x - STILL.width / 2) * scale) * 10) / 10,
  y: Math.round((STAGE.height / 2 + (y - STILL.height / 2) * scale) * 10) / 10,
});

interface Tether {
  id: (typeof ABOUT_PILLARS)[number]['id'];
  /** Plugged into the vehicle, so it lets go at lift-off. The others stay on the pad. */
  vehicle: boolean;
  from: { x: number; y: number };
  plug: { x: number; y: number };
  d: string;
}

const hang = (from: Tether['from'], plug: Tether['plug'], slack: number) => {
  const reach = (plug.x - from.x) / 2;
  return `M${from.x} ${from.y}C${from.x + reach * 0.5} ${from.y + slack} ${plug.x - reach} ${plug.y + slack} ${plug.x} ${plug.y}`;
};

const tether = (id: Tether['id'], vehicle: boolean, from: Tether['from'], plug: Tether['plug'], slack: number): Tether => ({
  id, vehicle, from, plug, d: hang(from, plug, slack),
});

/** Each cable starts under its plate and ends on the hull collar or the pad's rim. */
export const TETHERS: Tether[] = [
  tether('collaborate', true, { x: 104, y: 122 }, onStage(184, 214), 46),
  tether('build', false, { x: 100, y: 388 }, onStage(112, 456), 26),
  tether('compete', true, { x: 400, y: 186 }, onStage(275, 214), 44),
];
