// Speed in tests without the machine's speed (RF-PN-21): a runner twice as slow takes twice as long on every run, so
// a test compares two runs on the same machine instead of a run with a fixed number of milliseconds. CPU time, which
// other load barely changes, of the fastest of three runs after a warm-up one.
export const fastestMs = (run: () => void): number => {
  run();
  const times = [0, 1, 2].map(() => {
    const began = process.cpuUsage();
    run();
    const { user, system } = process.cpuUsage(began);
    return (user + system) / 1000;
  });
  return Math.min(...times);
};

// How much longer the work takes when its input is `times` times larger: about `times` when it grows linearly, about
// `times` squared when every step looks at all the steps before.
export const growth = (run: (size: number) => void, size: number, times = 4): number =>
  fastestMs(() => run(size * times)) /
  Math.max(
    fastestMs(() => run(size)),
    0.001,
  );
