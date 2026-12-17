// What every request carries that lib cannot know by itself: the contract version the app was built with
// (X-Api-Version, ADR-0041 §3), and how to sign in again when the session expired (RF-US-10): resolves true once
// the user is in again, so the request is repeated, or false when that request is not one to repeat. The app sets
// both once at startup.
export interface HttpSettings {
  apiVersion: number;
  signInAgain: ((path: string) => Promise<boolean>) | null;
}

export const httpSettings: HttpSettings = { apiVersion: 0, signInAgain: null };
