export interface KeptMock<T> {
  // Made on first use (so a ?case= read then still counts), the same one afterwards.
  get: () => T;
  set: (value: T) => void;
}

// A mock backend that keeps what changes while the app is open (a cancelled order is still cancelled
// when it is opened again). Replaces the `let x: T | null = null; x ??= …` of features/orders/api.ts
// (stored), features/invoices/api.ts (kept) and features/customers/api.ts (store).
export const keptMock = <T>(create: () => T): KeptMock<T> => {
  let kept: { value: T } | null = null;
  return {
    get: () => (kept ??= { value: create() }).value,
    set: (value) => {
      kept = { value };
    },
  };
};
