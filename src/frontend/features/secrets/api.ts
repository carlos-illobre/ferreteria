// RF-CF-16 ADR-0049 §3: the secrets screen against the backend. Until T3 connects it (ADR-0046), it answers with the
// mock backend in every build: named one by one, so the build's demo switch (tools/vite/demoMocks.ts) can read them.
export { deleteSecret, getSecrets, saveSecret } from "./mocks/api";
