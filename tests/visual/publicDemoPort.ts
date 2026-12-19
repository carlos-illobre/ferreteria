// Visual tests (ADR-0016) RF-US-14: the port of the second build, the GitHub Pages one (the public demo), next to
// the mocks build of the other screens.
const PORT = Number(process.env["VISUAL_PORT"] ?? 4321);

export const visualPort = PORT;
export const publicDemoPort = PORT + 1;
