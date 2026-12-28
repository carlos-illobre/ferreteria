// Tests only: the browser's locks, one at a time by name, in the order they were asked for (Node has none).
export const fakeLocks = (): LockManager => {
  const last = new Map<string, Promise<unknown>>();
  type Run = () => unknown;
  const request = (name: string, options: LockOptions | Run, run?: Run): Promise<unknown> => {
    const { signal } = typeof options === "function" ? {} : options;
    const before = last.get(name) ?? Promise.resolve();
    const given = signal
      ? Promise.race([
          before,
          new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("too long")))),
        ])
      : before;
    const turn = given.then(run ?? (options as Run));
    last.set(
      name,
      turn.catch(() => undefined),
    );
    return turn;
  };
  return { request } as unknown as LockManager;
};
