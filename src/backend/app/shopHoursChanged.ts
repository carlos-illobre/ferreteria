// RF-CF-04, RF-CF-09, ADR-0048 §6: the shop's hours just changed. Administración saves them and the copies follow them,
// but a backend folder imports no other: the one that saves tells here, once its transaction commits, and whoever
// follows the hours listens at start (the copies' timer arms again). No timer: a plain call, in the same process.
type Listener = () => unknown;

// A set: a start that runs twice listens once.
const listeners = new Set<Listener>();

const listen = (listener: Listener): void => {
  listeners.add(listener);
};

const emit = (): void => {
  for (const listener of listeners) void listener();
};

export const shopHoursChanged = { listen, emit };
