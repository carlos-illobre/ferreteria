// What every request carries that lib cannot know by itself: the contract version the app was built with
// (X-Api-Version, ADR-0041 §3), and what the app does when the server no longer accepts it (RF-GE-04). The app
// sets both once at startup.
export const httpSettings = {
  apiVersion: 0,
  // Any request answered 426, a load or a save: the app shows «Hay una versión nueva».
  onOldVersion: (): void => undefined,
};
