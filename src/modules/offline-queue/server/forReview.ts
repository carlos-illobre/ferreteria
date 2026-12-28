// A kind throws it when a person has to decide (ADR-0060 §5); reason is a code the host puts into words. What was
// written is undone.
export class ForReview extends Error {
  constructor(readonly reason: string) {
    super(`For review: ${reason}`);
  }
}
