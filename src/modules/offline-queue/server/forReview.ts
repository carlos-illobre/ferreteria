// Thrown when a person has to decide (ADR-0060 §5); each reason is a code the host puts into words. What was written is
// undone.
export class ForReview extends Error {
  constructor(readonly reasons: string[]) {
    super(`For review: ${reasons.join(", ")}`);
  }
}
