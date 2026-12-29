// Visual tests (ADR-0016) RF-US-14: the ports of the second build, the GitHub Pages one (the public demo), next to
// the mocks build of the other screens.
const PORT = Number(process.env["VISUAL_PORT"] ?? 4321);

export const visualPort = PORT;
export const publicDemoPort = PORT + 1;
// CU-25: the third build, with what no published one has yet: selling without internet.
export const offlinePort = PORT + 2;
