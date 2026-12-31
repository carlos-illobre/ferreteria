// RF-VE-16, ADR-0034 §4: every number of the likeness between a text written by hand and the catalog, with its reason.
// They start demanding: a wrong product chosen costs more than one more tap. Scores go from 0 to 1.
export const likenessRules = {
  // How good each way of finding a written word in a product is. A plural and an abbreviation of the list are the word itself.
  whole: 1,
  // «transp.» for «transparente»: an abbreviation is the beginning of a word.
  begins: 0.85,
  // «siliconna»: one letter is an ordinary slip of the hand or of the reading, but also another word.
  oneLetter: 0.7,
  // The beginning of a word that may be a whole one («lija» of «lijadora», «cano» of «canopla»): it is shown, never chosen.
  maybeBegins: 0.4,

  // Letters a word needs to look for one a letter away; under them nearly every word has a neighbour («cano», «cabo»).
  oneLetterFrom: 5,
  // And to choose by it, if both sound alike («adhezivo»); if they do not, only in the longest: «conector» and «colector» are both
  // real, «autoperforente» can only be one.
  sureOneLetterFrom: 7,
  sureAnyLetterFrom: 12,
  // Letters of a beginning; two only if it was written with its dot.
  beginsFrom: 3,
  // Letters of a word the catalog cut short to choose by it: «SILIC.» can only be one, «CAN.» may be many.
  sureCutFrom: 5,

  // A measure that contradicts the product's: «8x40» is not «8x50», however much the words agree.
  contradicted: 0.25,
  // One the product does not say at all, or a letter it does not have («llave T»): it may be, so it is shown, never chosen.
  unsaid: 0.7,
  // The most a number before another may be of things and not a size: the wires of a «cable 3 x 2,5», the poles of a «2 x 16».
  howManyMost: 5,
  // The product begins with a word nobody wrote: a «mecha» is not a «tornillo punta mecha».
  headless: 0.8,

  // What the words, and the measures, that the product has and the paper does not take away, at most: people write little.
  unwrittenWords: 0.1,
  unwrittenMeasures: 0.03,

  // To be chosen: this score, and this far from the second. Two products alike in all that was written differ, by what was
  // not, in up to unwrittenWords + unwrittenMeasures: under that nobody can say which one it is.
  chosenFrom: 0.7,
  chosenGap: 0.14,

  // To be shown: half of what was written, and no further from the best than this.
  shownFrom: 0.5,
  shownReach: 0.25,
  shownMost: 5,
  // The ones whose price is looked at, to order the ones shown.
  candidates: 20,

  // Between products that are alike as much: the noted price, then the ones that sell most. Together less than chosenGap, so they
  // order what is shown and never choose.
  nearPrice: 0.06,
  bestSeller: 0.03,
  // How near a noted price is near, in parts of one: shops round.
  priceReach: 0.03,
} as const;
