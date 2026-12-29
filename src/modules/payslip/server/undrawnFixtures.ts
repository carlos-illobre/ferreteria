// Only for tests that are not about the PDF: a receipt issued without drawing it, which takes over a second with coverage. In place of the
// real one: vi.mock("./renderPayslip", () => import("./undrawnFixtures")).
export const renderPayslip = (): Promise<Buffer> => Promise.resolve(Buffer.from("%PDF, not drawn"));
