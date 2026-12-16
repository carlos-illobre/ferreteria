// What every request carries that lib cannot know by itself: the contract version the app was built with
// (X-Api-Version, ADR-0041 §3). The app sets it once at startup from src/shared/api-version.ts.
export const httpSettings = { apiVersion: 0 };
