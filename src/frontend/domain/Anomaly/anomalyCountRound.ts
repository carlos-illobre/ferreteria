// RF-AN-04 (S5 UI-5): which round of the menu's numbers is on: a new one starts when the account or its permissions
// change (app/menuCounts.ts). A screen counts only within the round it was opened in: a «Deshacer» of an earlier one
// never writes a number of a list the person may no longer see.
export const anomalyCountRound = { value: 0 };
