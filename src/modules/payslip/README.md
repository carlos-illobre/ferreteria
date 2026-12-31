# payslip module: a month's salary receipt, worked out to the cent

For the AI agent of **another project**. Read only this folder. The design is in
[ADR-0061](../../../docs/adr/0061-recibos-de-sueldo.md); the rules it applies and their sources, in
[the analysis](../../../docs/analisis/recibos-de-sueldo.md). It knows nothing of the application, of its permissions,
of its activity log nor of email.

It has no pages nor routes: the host makes them over its operations.

## What it does

Every amount is a whole number of **cents**. A line is rounded once, to the nearest cent, half a cent up; a total adds
rounded lines and is never rounded again.

- `shareOf(base, part, whole)`: `base × part ÷ whole`, exact and rounded once: 11 % is `shareOf(base, 1100, 10000)`, a
  twelfth is `shareOf(base, 1, 12)`. A negative base (an absence) rounds like its opposite. It throws a `RangeError` rather than
  answer a number it cannot hold exactly.
- `totalsOf(lines)`: gross, deductions, net, what the business pays on top and the whole cost.
- `amountInWords(cents)`: the net in Spanish words, as the law asks for.
- `isTaxId(text)`: whether a CUIL or CUIT has 11 digits, a prefix ARCA gives and the right check digit.
- `calculate(facts)`: the lines of a month. The concepts are **data** (`Concept`): which others they are worked out on and in
  which form (`Form`). Each line says its base, its share and the
  source of its value. **Something missing is never a zero:** it answers either the lines, or the ids of the values
  missing (`missing`) or what cannot be true (`problems`: more absences than days, a date that does not exist, a correction with the
  other sign). With lines, `warnings` says when the net is under zero.
- `valueAt(values, month)`: every value has the months it counts for and its source (`DatedValue`); out of them, null.
- `heldBase(base, month, limits)`: a base between its least and its greatest. Both are renewed every month and only matter near
  them: an earlier month's will do while the base is far; close to one, that one is missing.
- `facts.corrections`: amounts written over a line, by concept. The line keeps what was worked out (`calculated`) and what depends
  on it follows what was written. The reason and who wrote it are kept by the caller.
- `agreedExtra(facts, agreed)`: what to add to the scale to reach the pay agreed, in hand or gross. `yearsAt` is the
  month whose years of seniority count: the one it was agreed, or this one to take new years in. **On account**, ask it again each month:
  it goes down when the scale goes up. **Voluntary**, ask it once, with the month it was agreed.
- `withIncomeTax(facts)`: `calculate`, plus the income tax line that waits for its amount from the pay the accountant says.
- `hasHighDeductions(lines, concepts)`: more than 20 % besides what the law orders (LCT art. 133).
- `costGroups(lines)`: the receipt's summary. With the net, it is the whole cost.
- `commerce*.ts`: the shop workers' agreement (CCT 130/75) as data: `commerceScale` (categories and sums), `commerceConcepts` (what
  is paid), `commerceTasks` (what it pays for some tasks), `commerceDues` and `commerceDueValues` (deductions and contributions).
  A new pay scale is more `DatedValue`s. Another agreement is another set of files.
- A stored datum keeps what it was confirmed for (`settingBasis`), so it is asked again when that changes.
- `CountingChoices` (`commerceChoices`): where law and agreement leave room. `proposedChoices` is a proposal **nobody confirmed**:
  the caller has to have it confirmed, and give the same one to `paidConcepts`, `dueConcepts` and `facts.partialMonth`. None has a
  default: what is forgotten does not compile.
- `SpecialTasks`: a null is a question nobody answered, and the month has no lines until someone does.
- `employerProposals`: what comes proposed for a business; what has no proposal is missing until someone fills it in.

- `settleMonth(record, asked)`: a month's facts from what is stored, the pay agreed, and what is `pending`. The draft is worked out
  with what is only proposed. `requireSettled` (`server/`) gives the
  lines, or refuses: with anything pending, an amount of the month missing, impossible facts or a net below zero. Approving and
  issuing go through it.
- `settings` and `proposeSetting`: every datum the accountant fills in, whose it is, what it takes and what comes proposed.
- `saveBusiness`, `saveLogo`, `saveEmployee`, `saveSetting`, `saveScale` (`server/`): they take the host's open transaction, who acts
  and when, and the version on the screen (`seen`); with another one, 409. `readBusinesses`, `readEmployees`,
  `settledMonthOf` and `listPending` read. The host tells the three that need it the first open month
  (`openFrom`, from `openFromOf` in the same transaction): the one after the last issued, of anyone the datum reaches. An earlier month is taken too when no receipt was issued between it and the next month the same thing is written for (`requireOpen`).
- **The receipts** (`server/`): `makeReceipts` leaves a worked out draft for everyone who works in a month and has none; `saveNews`,
  `saveAmounts`, `correctLine` and `recalculate` change it; `sendToReview`, `backToDraft`, `approveReceipt`, `issueReceipt`,
  `markSigned` and `voidReceipt` move it (`shared/receiptSteps.ts` has every step there is); `deleteDraft` and `deleteEmployee`
  take away what was never issued. Each takes the version on the screen (`seen`), and the ones that change it answer the new one. The
  lines are kept as they were seen (`worked`): approving and issuing work them out again and refuse if they are not the same
  (`payslip_outdated`).
- **Issuing** takes the next number of the business and the host's `today`, and keeps the sheet, the logo and the PDF. From then on
  only the signature and the voiding are written. It draws the PDF inside the host's transaction: if it fails, nothing is issued.
- Each line says its «Unidad» (`unitText`) and where it comes from (`howText`); `askedNews` and `askedAmounts`, what to ask of a month.
  `monthsToMake` (`server/`) is the months where somebody still waits for theirs.
- `readReceipts`, `readReceipt` and `readReceiptPdf` read them. `readReceipt` also says the number an approved one would take (`nextNumber`) and
  whether another can be made in the place of a voided one (`canMakeAnother`). `openFromOf` is the first month whose data may change; `firstOpenOf`,
  the one data are asked for. `listPending` asks for each employee's in their own.
- **The links** (`server/`, ADR-0063): `receiptToSend` checks an issued one that is about to be sent; `makeLink` keeps the hash of a token the host makes, and the last one of
  each receipt is the good one; `dropLink` takes away one whose mail did not go out; `openLink` answers the PDF to a phone of its own employee, the host having proved
  the phone, or null for anything else. `addPhone`, `removePhone` and `readPhones`: the public keys of an employee's phones. Another mail ends their links; another CUIL, their phones too.
- `sheetOf(facts, lines, heading)` (`server/`): the sheet from the worked lines. Use it: a sheet typed by hand can say another base.
- `renderPayslip(sheet, options)` (`server/`): the receipt as a PDF, one A4 sheet for each copy, or two when it has many lines.
  `PayslipSheet` brings the texts ready to read and the amounts in cents. It refuses figures that do not belong together (rows,
  totals, groups, the net in words) and a net below zero. The same data and hour give the same file. Nothing is cut; past what two
  sheets hold it throws a `RangeError`.
- `checkLogo(bytes)` (`server/`): null when it is a PNG of up to 600 px and 300 KB, whole and with the pixels it declares; if
  not, what is wrong. Call it before keeping a logo: `renderPayslip` does not look.

## What it leaves out

Vacations, the yearly bonus, a final settlement and the income tax are not worked out: in the months they may be paid (`commerceOnce`) their
line waits for its gross amount, and what is taxable of it pays its deductions and contributions; the bonus, under half of each limit. The cash shortage of cashiers and the
kilometres of drivers have a line, but their amount is asked. A leave with pay needs no line: it is paid as worked.

## Tables

`payslip_business`, `payslip_employee`, `payslip_setting` (rows only added), `payslip_scale`, `payslip_receipt`, `payslip_phone` and `payslip_link` (keep these two out of the backups). They hold personal data: tax ids,
names, salaries. The host decides who reads them, and keeps their values out of its logs.

## Libraries

- `server/`: `node:crypto`, `node:zlib`, `pdfkit`, `node:fs` (only the tests)

The tests run with `vitest`. The approved receipts they compare with are in `docs/ux/referencias/recibo-de-sueldo/`.

## Files

```
shared/   one function per file, named like it; tests next to them. publishedCases.ts, commerceMonth.ts and settledFixtures.ts: only for tests
server/   the operations, the PDF, one piece of the sheet per draw*.ts, and the logo's check. fonts/: Manrope (SIL OFL 1.1, OFL.txt).
          payslipFixtures.ts, payrollFixtures.ts, receiptFixtures.ts, approvedSheets.json and approvedLogo.png: only for tests, with invented data
```
