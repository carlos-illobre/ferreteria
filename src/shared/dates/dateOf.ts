// A day as a Date at noon in UTC: no time zone moves it to another day. The days the app works with are
// ISO strings («2026-12-14»): they compare as text and travel to the backend as they are.
export const dateOf = (iso: string): Date => new Date(`${iso}T12:00:00Z`);
