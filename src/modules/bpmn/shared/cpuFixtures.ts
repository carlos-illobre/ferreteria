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

// A fixed piece of work, the yardstick: 20.000 small records written as JSON and read back. A budget in yardsticks
// is the same on a slow runner and on a fast one; one yardstick takes about 7 ms on a developer's computer.
const records = Array.from({ length: 20_000 }, (_, n) => ({
  id: `Task_${n}`,
  name: `Tarea ${n}`,
  x: n,
  y: n * 2,
}));
const yardstickMs = (): number => fastestMs(() => JSON.parse(JSON.stringify(records)));

// How many yardsticks the work takes.
export const yardsticks = (run: () => void): number => fastestMs(run) / Math.max(yardstickMs(), 0.001);
