// RF-AU-19 (S4 UI-13): the quick spans of Actividad's dates, by how many whole days before today they start. The
// screen asks them by name and the server counts them from its own business day.
export const activitySpans = { today: 0, yesterday: 1, week: 6, month: 29 } as const;

export type ActivitySpan = keyof typeof activitySpans;
