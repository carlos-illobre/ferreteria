# payslip module: a month's salary receipt, worked out to the cent

For the AI agent of **another project**. Read only this folder. The design is in
[ADR-0061](../../../docs/adr/0061-recibos-de-sueldo.md); the rules it applies and their sources, in
[the analysis](../../../docs/analisis/recibos-de-sueldo.md). It knows nothing of the application, of its permissions,
of its activity log nor of email.

**Not usable on its own yet:** it holds the exact sums. What each concept pays, the agreement's values, the tables and the PDF
come with the next cards of the plan.

## What it does

Every amount is a whole number of **cents**. A line is rounded once, to the nearest cent, half a cent up; a total adds
rounded lines and is never rounded again.

- `shareOf(base, part, whole)`: `base × part ÷ whole`, exact and rounded once: 11 % is `shareOf(base, 1100, 10000)`, a
  twelfth is `shareOf(base, 1, 12)`. A negative base (an absence) rounds like its opposite. It throws a `RangeError` rather than
  answer a number it cannot hold exactly.
- `totalsOf(lines)`: gross, deductions, net, what the business pays on top and the whole cost.
- `amountInWords(cents)`: the net in Spanish words, as the law asks for.
- `isTaxId(text)`: whether a CUIL or CUIT has 11 digits and the right check digit.

## Files

```
shared/   one function per file, named like it; tests next to them. publishedCases.ts: worked examples, only for tests
```
