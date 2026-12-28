# payslip module: a month's salary receipt, worked out to the cent

For the AI agent of **another project**. Read only this folder. The design is in
[ADR-0061](../../../docs/adr/0061-recibos-de-sueldo.md); the rules it applies and their sources, in
[the analysis](../../../docs/analisis/recibos-de-sueldo.md). It knows nothing of the application, of its permissions,
of its activity log nor of email.

**Not usable on its own yet:** it works a whole ordinary month out. The pay agreed above the scale, the corrections, the tables and
the PDF come with the next cards of the plan.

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
  which form (`Form`). Each line says its base, its share and the
  source of its value. **Something missing is never a zero:** it answers either the lines or the ids of the values missing.
- `valueAt(values, month)`: every value has the months it counts for and its source (`DatedValue`); out of them, null.
- `heldBase(base, month, limits)`: a base between its least and its greatest. Both are renewed every month and only matter near
  them: an earlier month's will do while the base is far; close to one, that one is missing.
- `costGroups(lines)`: the receipt's summary. With the net, it is the whole cost.
- `commerceScale.ts`, `commerceConcepts.ts`, `commerceDues.ts`: the shop workers' agreement (CCT 130/75) and its dues as data.
  `employerProposals` is what comes proposed for a business; what has no proposal is missing until someone fills it in. A new pay scale is more
  `DatedValue`s. Another agreement is another set of files.

## What it leaves out

Extra hours of someone part time that do not reach the whole week are not told apart. A leave with pay needs no line: it
is paid as worked. Vacations, the yearly bonus, a final settlement and the income tax are not worked out here.

## Files

```
shared/   one function per file, named like it; tests next to them. publishedCases.ts and commerceMonth.ts: only for tests
```
