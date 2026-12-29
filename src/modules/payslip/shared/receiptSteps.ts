// RF-RS-25 RF-RS-27 ADR-0061 §4: the states of a receipt and the steps between them. What is not here is refused.
export type ReceiptStatus = "draft" | "review" | "approved" | "issued" | "voided";

const steps = {
  // Anything changed after it was sent has to be looked at again.
  change: { draft: "draft", review: "review", approved: "review" },
  sendToReview: { draft: "review" },
  backToDraft: { review: "draft", approved: "draft" },
  approve: { review: "approved" },
  issue: { approved: "issued" },
  sign: { issued: "issued" },
  // It leaves the business, as it is.
  send: { issued: "issued" },
  void: { issued: "voided" },
  delete: { draft: "draft" },
} as const satisfies Record<string, Partial<Record<ReceiptStatus, ReceiptStatus>>>;

export type ReceiptStep = keyof typeof steps;

// Where a step leaves it; null when it cannot be done from there.
export const nextStatus = (step: ReceiptStep, from: ReceiptStatus): ReceiptStatus | null =>
  (steps[step] as Partial<Record<ReceiptStatus, ReceiptStatus>>)[from] ?? null;
