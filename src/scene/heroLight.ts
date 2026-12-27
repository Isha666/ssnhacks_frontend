// The backdrop runs before the props in the page frame loop. Share its last
// painted pulse so a lower frame rate never puts the city ahead of the light.
export const heroLight = { arrival: 0, simple: false };
