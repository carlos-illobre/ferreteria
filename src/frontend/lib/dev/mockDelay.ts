// A mock api.ts answer that takes a moment, as the backend will (the mockup's waits: reading a photo,
// saving). Replaces the `new Promise((resolve) => setTimeout(...))` in features/sales, admin, invoices,
// count, customers, expenses, receive, sell and login api.ts.
export function mockDelay(ms: number): Promise<void>;
export function mockDelay<T>(ms: number, value: T): Promise<T>;
export function mockDelay<T>(ms: number, value?: T): Promise<T | undefined> {
  return new Promise((resolve) => setTimeout(() => resolve(value), ms));
}
