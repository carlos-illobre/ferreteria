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

// A fixed piece of work in plain JavaScript, the yardstick: 20.000 small records built, turned into text and summed
// up again. Written here, so whatever slows the code under test (a slower machine, coverage counting every branch)
// slows it too, and a budget in yardsticks stays the same.
const yardstick = (): number => {
  let total = 0;
  for (let n = 0; n < 20_000; n += 1) {
    const record = { id: `Task_${n}`, name: `Tarea ${n}`, x: n, y: n * 2 };
    const text = `${record.id}|${record.name}|${record.x}|${record.y}`;
    for (const part of text.split("|")) total += part.length;
  }
  return total;
};

// How many yardsticks the work takes.
export const yardsticks = (run: () => void): number => fastestMs(run) / Math.max(fastestMs(yardstick), 0.001);
