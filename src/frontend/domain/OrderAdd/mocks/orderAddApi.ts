// The mock backend (ADR-0046): what orderAddApi.ts exports, answered in memory for pnpm dev, the previews, the
// visual tests and the tests.
export const saveToOrder: (productId: string, key: string) => Promise<unknown> = async () => ({});
