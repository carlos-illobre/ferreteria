// Tests only: the browser's locks (Node has none): one at a time by name, in the order they were asked for, or shared; and
// the ones held.
export const fakeLocks = (): LockManager => {
  const last = new Map<string, Promise<unknown>>();
  const held: { name: string }[] = [];
  type Run = () => unknown;
  const hold = async (name: string, run: Run): Promise<unknown> => {
    const lock = { name };
    held.push(lock);
    try {
      return await run();
    } finally {
      held.splice(held.indexOf(lock), 1);
    }
  };
  const request = (name: string, options: LockOptions | Run, run?: Run): Promise<unknown> => {
    if (typeof options !== "function") return hold(name, run as Run);
    const turn = (last.get(name) ?? Promise.resolve()).then(() => hold(name, options));
    last.set(
      name,
      turn.catch(() => undefined),
    );
    return turn;
  };
  return { request, query: async () => ({ held: [...held] }) } as unknown as LockManager;
};
