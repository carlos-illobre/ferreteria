// ADR-0030 §3: the events that are a state, by name: the open channel keeps the last one for who listens later. The app fills it
// (app/main.tsx). Any other event goes by and is not kept: a photo is hundreds of KB, and somebody's data (RNF-01).
export const stateEvents = new Set<string>();
