// RF-GE-12 (ADR-0041 §6): the version a page was built as, «v<major>.<build>», to see at a glance which one a device
// runs (the browser's tab, Configuración). The build number is the count of merges to main up to the commit, set when
// the image is built (imagen.yml, deploy/Dockerfile); a build without one (on a computer, the public demo) says «dev».
// The major is 0 while the shop has no production; at the launch it changes here, by hand, to 1.
export const majorVersion = 0;

export const versionLabel = (build: string | undefined): string =>
  `v${majorVersion}.${build !== undefined && /^[1-9][0-9]*$/.test(build) ? build : "dev"}`;
