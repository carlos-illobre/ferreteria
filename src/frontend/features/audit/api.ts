// P-21 CU-21 ADR-0050 §9: Actividad against the backend. Until H9 connects it (ADR-0046), it answers with the mock
// backend in every build: named one by one, so the build's demo switch (tools/vite/demoMocks.ts) can read them.
export { checkActivity, getActivityChoices, getActivityEntry, listActivity } from "./mocks/api";
