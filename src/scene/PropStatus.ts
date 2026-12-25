import { createContext } from 'react';

export type PropState = 'ready' | 'failed';

/** Lets a prop inside the canvas tell its viewport when to drop the still image. */
export const PropStatus = createContext<(state: PropState) => void>(() => {});
