# payslip module: a month's salary receipt, worked out to the cent

For the AI agent of **another project**. Read only this folder. The design is in
[ADR-0061](../../../docs/adr/0061-recibos-de-sueldo.md); the rules it applies and their sources, in
[the analysis](../../../docs/analisis/recibos-de-sueldo.md). It knows nothing of the application, of its permissions,
of its activity log nor of email.

**Not usable on its own yet:** it holds the exact sums and what is paid in an ordinary month. The deductions, what the business
pays, the tables and the PDF come with the next cards of the plan.

## What it does

Every amount is a whole number of **cents**. A line is rounded once, to the nearest cent, half a cent up; a total adds
rounded lines and is never rounded again.

- `shareOf(base, part, whole)`: `base × part ÷ whole`, exact and rounded once: 11 % is `shareOf(base, 1100, 10000)`, a
  twelfth is `shareOf(base, 1, 12)`. A negative base (an absence) rounds like its opposite. It throws a `RangeError` rather than
  answer a number it cannot hold exactly.
- `totalsOf(lines)`: gross, deductions, net, what the business pays on top and the whole cost.
- `amountInWords(cents)`: the net in Spanish words, as the law asks for.
- `isTaxId(text)`: whether a CUIL or CUIT has 11 digits and the right check digit.

- `calculate(facts)`: the lines of a month. The concepts are **data** (`Concept`): which others they are worked out on and in
  which form (`Form`: an amount of the month, a rate a year, by units, a part). Each line says its base, its share and the
  source of its value. **Something missing is never a zero:** it answers either the lines or the ids of the values missing.
- `valueAt(values, month)`: every value has the months it counts for and its source (`DatedValue`); out of them, null.
- `commerceScale.ts`, `commerceConcepts.ts`: the shop workers' agreement (CCT 130/75) as data. A new pay scale is more
  `DatedValue`s. Another agreement is another pair of files.

## What it leaves out

Extra hours of someone part time that do not reach the whole week are not told apart. A leave with pay needs no line: it
is paid as worked. Vacations, the yearly bonus, a final settlement and the income tax are not worked out here.

## Files

```
shared/   one function per file, named like it; tests next to them. publishedCases.ts and commerceMonth.ts: only for tests
```
