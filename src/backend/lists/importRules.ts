// ADR-0067 §5: from when a list that could be read leaves doubts. Technical numbers: they go together, and being wrong only asks a
// question more.
export const importRules = {
  // With fewer products, a share says nothing.
  fewest: 10,
  // The codes in force that go on in the new list: fewer, and it is another list, or part of it was not read.
  keptShare: 0.8,
  // Of the prices that change, how many may go down: more, and it looks like an old list.
  downShare: 0.5,
  // The usual change of a price, up or down, in a month or after several without a list.
  usualChange: 0.5,
  // How many products may change more than that.
  oddShare: 0.1,
};
