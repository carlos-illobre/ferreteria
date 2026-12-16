// Cases of what a payment pays of each purchase (RF-CC-05).
import { describe, expect, it } from "vitest";
import { imputePayment } from "./imputePayment";

const purchases = [
  { date: "01/12", debt: 300 },
  { date: "05/12", debt: 500 },
];

describe("imputePayment", () => {
  it.each([
    ["RF-CC-05: a partial payment goes to the oldest purchase first", 200, [200, 0]],
    ["RF-CC-05: what is left goes on to the next one", 600, [300, 300]],
    ["RF-CC-05: more than the debt pays it all", 1000, [300, 500]],
  ])("%s", (_, amount, paid) => {
    expect(imputePayment(purchases, amount).map((each) => each.paid)).toEqual(paid);
  });
});
