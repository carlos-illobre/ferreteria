// A mock backend that keeps what changes while the app is open (a cancelled order is still cancelled when it is
// opened again).
export interface KeptMock<T> {
  // Made on first use, the same one afterwards.
  get: () => T;
  set: (value: T) => void;
}

export const keptMock = <T>(create: () => T): KeptMock<T> => {
  let kept: { value: T } | null = null;
  return {
    get: () => (kept ??= { value: create() }).value,
    set: (value) => {
      kept = { value };
    },
  };
};
